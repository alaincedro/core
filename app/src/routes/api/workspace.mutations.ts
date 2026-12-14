import { createFileRoute } from "@tanstack/react-router";
import { db, getOrganizationMembership, json } from "@/lib/accounts.server";
import { readOrganizationWorkspaceWriteBody, requireOrganizationWorkspaceWriter } from "@/lib/organization-workspace-access.server";
import { getWorkspaceCapacityCheck, workspaceCapacityError } from "@/lib/organization-workspace-capacity.server";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import {
  mergeWorkspaceMutation,
  resolveWorkspaceMutationCapabilities,
  resolveWorkspaceMutationReadCapabilities,
  type WorkspaceMutationChanges,
} from "@/lib/organization-workspace-mutations";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { validNormalizedWorkspaceFinancials } from "@/lib/workspace-financial-normalization";

export const Route = createFileRoute("/api/workspace/mutations")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const access = await requireOrganizationWorkspaceWriter(request);
          if (access instanceof Response) return access;
          const { user } = access;

          const bodyOrResponse = await readOrganizationWorkspaceWriteBody(
            request,
            ["organizationId", "expectedVersion", "changes"],
            "Choose valid workspace changes.",
          );
          if (bodyOrResponse instanceof Response) return bodyOrResponse;
          const body = bodyOrResponse;

          const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
          const expectedVersion = body.expectedVersion;
          if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) {
            return json({ error: "Choose a valid organization." }, 400);
          }
          if (typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1) {
            return json({ error: "A valid workspace version is required. Refresh and try again." }, 428);
          }

          const changes = body.changes;
          const initialCapabilities = resolveWorkspaceMutationCapabilities(changes);
          const initialReadCapabilities = resolveWorkspaceMutationReadCapabilities(changes);
          if (!initialCapabilities || !initialReadCapabilities || !changes || typeof changes !== "object" || Array.isArray(changes)) {
            return json({ error: "Choose one or more supported workspace changes." }, 400);
          }

          const membership = await getOrganizationMembership(organizationId, user.id);
          if (!membership) return json({ error: "You do not have access to this organization." }, 403);
          if (!hasOrganizationCapability(membership.role, "workspace.read")) {
            return json({ error: "You do not have permission to read this workspace." }, 403);
          }

          const database = db();
          const current = await database.prepare(
            "SELECT data_json,version FROM organization_workspaces WHERE organization_id=?",
          ).bind(organizationId).first<{ data_json: string; version: number }>();
          if (!current) return json({ error: "Organization workspace not found." }, 404);
          if (current.version !== expectedVersion) {
            return json({
              error: "This workspace changed elsewhere. Your local changes were not uploaded.",
              currentVersion: current.version,
            }, 409);
          }

          let currentData: Record<string, unknown>;
          try {
            const parsed: unknown = JSON.parse(current.data_json);
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
              return json({ error: "Existing workspace data is invalid. Contact support before saving." }, 500);
            }
            currentData = parsed as Record<string, unknown>;
          } catch {
            return json({ error: "Existing workspace data could not be read. Contact support before saving." }, 500);
          }

          const requiredCapabilities = resolveWorkspaceMutationCapabilities(changes, currentData);
          const requiredReadCapabilities = resolveWorkspaceMutationReadCapabilities(changes, currentData);
          if (!requiredCapabilities || !requiredReadCapabilities) {
            return json({ error: "Choose one or more supported workspace changes." }, 400);
          }
          if (
            !requiredCapabilities.every((capability) => hasOrganizationCapability(membership.role, capability)) ||
            !requiredReadCapabilities.every((capability) => hasOrganizationCapability(membership.role, capability))
          ) {
            return json({ error: "You do not have permission to view and update one or more selected workspace areas." }, 403);
          }

          const merged = mergeWorkspaceMutation(currentData, changes as WorkspaceMutationChanges, {
            canReadCrm: hasOrganizationCapability(membership.role, "crm.read"),
            canReadDelivery: hasOrganizationCapability(membership.role, "delivery.read"),
          });
          if (!validWorkspaceData(merged) || !validNormalizedWorkspaceFinancials(merged)) {
            return json({ error: "Workspace changes are invalid or break existing record relationships." }, 400);
          }
          const capacityError = workspaceCapacityError(
            await getWorkspaceCapacityCheck(database, user, organizationId, currentData, merged),
          );
          if (capacityError) return capacityError;
          const serialized = JSON.stringify(merged);
          if (serialized.length > 450_000) {
            return json({ error: "Workspace is too large to save." }, 413);
          }

          const saved = await database.prepare(
            "UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) RETURNING version,updated_at",
          ).bind(serialized, organizationId, expectedVersion, organizationId, user.id, membership.role)
            .first<{ version: number; updated_at: string }>();

          if (!saved) {
            const stillAuthorized = await database.prepare(
              "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
            ).bind(organizationId, user.id).first<{ role: string }>();
            if (!stillAuthorized || stillAuthorized.role !== membership.role) {
              return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            }
            const latest = await database.prepare(
              "SELECT version FROM organization_workspaces WHERE organization_id=?",
            ).bind(organizationId).first<{ version: number }>();
            return json({
              error: "This workspace changed elsewhere. Your local changes were not uploaded.",
              currentVersion: latest?.version ?? null,
            }, 409);
          }

          return json({ ok: true, version: saved.version, updatedAt: saved.updated_at });
        } catch {
          return json({ error: "Workspace changes could not be saved." }, 503);
        }
      },
    },
  },
});
