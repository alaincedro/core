import { createFileRoute } from "@tanstack/react-router";
import { db, json } from "@/lib/accounts.server";
import { readOrganizationWorkspaceWriteBody, requireOrganizationWorkspaceWriter } from "@/lib/organization-workspace-access.server";
import { getWorkspaceCapacityCheck, workspaceCapacityError } from "@/lib/organization-workspace-capacity.server";
import { hasFullOrganizationWorkspaceReadAccess, hasOrganizationCapability } from "@/lib/organization-capabilities";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { normalizeWorkspaceFinancials, validNormalizedWorkspaceFinancials } from "@/lib/workspace-financial-normalization";

type RestoreReason = "device-migration" | "conflict-resolution";

export const Route = createFileRoute("/api/workspace/restore")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const access = await requireOrganizationWorkspaceWriter(request);
          if (access instanceof Response) return access;
          const { user } = access;

          const bodyOrResponse = await readOrganizationWorkspaceWriteBody(
            request,
            ["organizationId", "expectedVersion", "data", "restoreReason"],
            "Choose valid workspace restore details.",
          );
          if (bodyOrResponse instanceof Response) return bodyOrResponse;
          const body = bodyOrResponse;
          const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
          const restoreReason = body.restoreReason as RestoreReason;
          if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid organization." }, 400);
          if (restoreReason !== "device-migration" && restoreReason !== "conflict-resolution") {
            return json({ error: "Choose a supported workspace restore reason." }, 400);
          }
          // Device migration is insert-only; only an explicitly confirmed conflict restore may replace a versioned snapshot.
          const expectedVersion = body.expectedVersion;
          if (restoreReason === "device-migration" && expectedVersion !== null) {
            return json({ error: "Initial device migration must not replace an existing workspace." }, 400);
          }
          if (restoreReason === "conflict-resolution" &&
            (typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) {
            return json({ error: "A valid current workspace version is required. Refresh and try again." }, 428);
          }

          const rawData = body.data as Record<string, unknown> | null;
          if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) {
            return json({ error: "Workspace records are invalid or exceed supported limits." }, 400);
          }
          const data = normalizeWorkspaceFinancials(rawData);
          if (!validWorkspaceData(data) || !validNormalizedWorkspaceFinancials(data)) {
            return json({ error: "Workspace records are invalid or exceed supported limits." }, 400);
          }
          const serialized = JSON.stringify(data);
          if (serialized.length > 450_000) return json({ error: "Workspace is too large to restore." }, 413);

          const database = db();
          const membership = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, user.id).first<{ role: string }>();
          if (
            !hasOrganizationCapability(membership?.role, "workspace.restore") ||
            !hasFullOrganizationWorkspaceReadAccess(membership?.role)
          ) {
            return json({ error: "A complete workspace restore requires access to every organization workspace domain." }, 403);
          }
          const organizationRole = membership?.role ?? "";

          const current = await database.prepare(
            "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
          ).bind(organizationId).first<{ data_json: string; version: number }>();
          if (restoreReason === "device-migration" && current) {
            return json({
              error: "A cloud workspace already exists. Your device copy was not uploaded.",
              currentVersion: current.version,
            }, 409);
          }
          if (restoreReason === "conflict-resolution" && !current) {
            return json({ error: "The cloud workspace no longer exists. Refresh before restoring your device copy." }, 409);
          }
          if (current && restoreReason === "conflict-resolution" && current.version !== expectedVersion) {
            return json({
              error: "The workspace changed again. Your device copy was not restored.",
              currentVersion: current.version,
            }, 409);
          }

          let previousData: Record<string, unknown> = {};
          if (current?.data_json) {
            try {
              const parsed: unknown = JSON.parse(current.data_json);
              if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                return json({ error: "Existing workspace data is invalid. Contact support before restoring." }, 500);
              }
              previousData = normalizeWorkspaceFinancials(parsed as Record<string, unknown>);
              if (!validWorkspaceData(previousData) || !validNormalizedWorkspaceFinancials(previousData)) return json({ error: "Existing workspace data is invalid. Contact support before restoring." }, 500);
            } catch {
              return json({ error: "Existing workspace data could not be read. Contact support before restoring." }, 500);
            }
          }

          const capacityError = workspaceCapacityError(
            await getWorkspaceCapacityCheck(database, user, organizationId, previousData, data),
          );
          if (capacityError) return capacityError;

          const saved = restoreReason === "device-migration"
            ? await database.prepare(
                "INSERT INTO organization_workspaces (organization_id,data_json,updated_at,version) SELECT ?,?,datetime('now'),1 WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) ON CONFLICT(organization_id) DO NOTHING RETURNING version,updated_at",
              ).bind(organizationId, serialized, organizationId, user.id, organizationRole)
                .first<{ version: number; updated_at: string }>()
            : await database.prepare(
                "UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) RETURNING version,updated_at",
              ).bind(serialized, organizationId, expectedVersion, organizationId, user.id, organizationRole)
                .first<{ version: number; updated_at: string }>();

          if (!saved) {
            const latestMembership = await database.prepare(
              "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
            ).bind(organizationId, user.id).first<{ role: string }>();
            if (!latestMembership || latestMembership.role !== organizationRole ||
              !hasOrganizationCapability(latestMembership.role, "workspace.restore")) {
              return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            }
            const latest = await database.prepare(
              "SELECT version FROM organization_workspaces WHERE organization_id=?",
            ).bind(organizationId).first<{ version: number }>();
            return json({
              error: "The workspace changed before the restore completed. Your device copy was not uploaded.",
              currentVersion: latest?.version ?? null,
            }, 409);
          }

          return json({ ok: true, version: saved.version, updatedAt: saved.updated_at, restored: true });
        } catch {
          return json({ error: "The organization workspace could not be restored." }, 503);
        }
      },
    },
  },
});
