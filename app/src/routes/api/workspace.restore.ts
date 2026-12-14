import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin } from "@/lib/accounts.server";
import { EFFECTIVE_PLAN_SQL, findWorkspaceCapacityViolation } from "@/lib/plan-entitlements";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { validWorkspaceData } from "@/lib/workspace-validation";

type RestoreReason = "device-migration" | "conflict-resolution";

export const Route = createFileRoute("/api/workspace/restore")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          if (user.plan === "demo") return json({ error: "The demo account does not have a private cloud workspace." }, 403);

          const body = await readJson(request, 500_000);
          if (!body || Object.keys(body).some((key) => !["organizationId", "expectedVersion", "data", "restoreReason"].includes(key))) {
            return json({ error: "Choose valid workspace restore details." }, 400);
          }
          const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
          const restoreReason = body.restoreReason as RestoreReason;
          if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid organization." }, 400);
          if (restoreReason !== "device-migration" && restoreReason !== "conflict-resolution") {
            return json({ error: "Choose a supported workspace restore reason." }, 400);
          }
          const expectedVersion = body.expectedVersion;
          if (restoreReason === "device-migration" && expectedVersion !== null) {
            return json({ error: "Initial device migration must not replace an existing workspace." }, 400);
          }
          if (restoreReason === "conflict-resolution" &&
            (typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) {
            return json({ error: "A valid current workspace version is required. Refresh and try again." }, 428);
          }

          const data = body.data as Record<string, unknown> | null;
          if (!data || typeof data !== "object" || Array.isArray(data) || !validWorkspaceData(data)) {
            return json({ error: "Workspace records are invalid or exceed supported limits." }, 400);
          }
          const serialized = JSON.stringify(data);
          if (serialized.length > 450_000) return json({ error: "Workspace is too large to restore." }, 413);

          const database = db();
          const membership = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, user.id).first<{ role: string }>();
          if (!hasOrganizationCapability(membership?.role, "workspace.restore")) {
            return json({ error: "You do not have permission to restore this organization workspace." }, 403);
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
              if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !validWorkspaceData(parsed as Record<string, unknown>)) {
                return json({ error: "Existing workspace data is invalid. Contact support before restoring." }, 500);
              }
              previousData = parsed as Record<string, unknown>;
            } catch {
              return json({ error: "Existing workspace data could not be read. Contact support before restoring." }, 500);
            }
          }

          let workspacePlan = user.plan;
          const owner = await database.prepare(
            "SELECT o.created_by AS owner_user_id FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=? WHERE o.id=?",
          ).bind(user.id, organizationId).first<{ owner_user_id: string }>();
          if (owner?.owner_user_id) {
            const ownerPlan = await database.prepare(
              `SELECT ${EFFECTIVE_PLAN_SQL} AS plan FROM users u WHERE u.id=?`,
            ).bind(owner.owner_user_id).first<{ plan: string }>();
            workspacePlan = ownerPlan?.plan || "free";
          }
          const capacityViolation = findWorkspaceCapacityViolation(previousData, data, workspacePlan);
          if (capacityViolation) {
            const featureLabel = capacityViolation.feature.replace(/([A-Z])/g, " $1").toLowerCase();
            return json({
              error: `Your ${workspacePlan === "pro" ? "Pro" : "Free"} workspace has reached its ${featureLabel} capacity (${capacityViolation.limit}). Existing records remain available. Remove unused records before restoring this backup.`,
              code: "PLAN_CAPACITY_LIMIT",
              feature: capacityViolation.feature,
              current: capacityViolation.current,
              limit: capacityViolation.limit,
              plan: workspacePlan,
            }, 403);
          }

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
