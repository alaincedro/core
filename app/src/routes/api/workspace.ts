import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin, sessionToken, sha256 } from "@/lib/accounts.server";
import { EFFECTIVE_PLAN_SQL, findWorkspaceCapacityViolation } from "@/lib/plan-entitlements";
import { validWorkspaceData } from "@/lib/workspace-validation";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";

export const Route = createFileRoute("/api/workspace")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          // Resolve the verified session and workspace in one D1 query. This
          // removes the serial session lookup before the workspace lookup.
          const token = sessionToken(request);
          if (!token || token.length > 128) return json({ error: "Sign in required." }, 401);
          const tokenHash = await sha256(token);
          const now = Math.floor(Date.now() / 1000);
          const organizationId = new URL(request.url).searchParams.get("organizationId");
          const database = db();
          const row = organizationId
            ? await database
                .prepare(`SELECT u.id AS user_id, u.email, ${EFFECTIVE_PLAN_SQL} AS plan, u.email_verified, w.data_json, w.updated_at, w.version, m.user_id AS member_user_id, m.role AS member_role FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN organization_memberships m ON m.organization_id=? AND m.user_id=u.id LEFT JOIN organization_workspaces w ON w.organization_id=m.organization_id WHERE s.token_hash=? AND s.expires_at>? AND u.plan!='demo' AND u.email_verified=1`)
                .bind(organizationId, tokenHash, now)
                .first<{ user_id: string; email: string; plan: string; email_verified: number; data_json: string | null; updated_at: string | null; version: number | null; member_user_id: string | null; member_role: string | null }>()
            : await database
                .prepare(`SELECT u.id AS user_id, u.email, ${EFFECTIVE_PLAN_SQL} AS plan, u.email_verified, w.data_json, w.updated_at, w.version FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN workspaces w ON w.user_id=u.id WHERE s.token_hash=? AND s.expires_at>? AND u.plan!='demo' AND u.email_verified=1`)
                .bind(tokenHash, now)
                .first<{ user_id: string; email: string; plan: string; email_verified: number; data_json: string | null; updated_at: string | null; version: number | null }>();
          if (!row) return json({ error: "Sign in required." }, 401);
          if (organizationId && !("member_user_id" in row && row.member_user_id)) {
            return json({ error: "You do not have access to this organization." }, 403);
          }
          if (organizationId && !("member_role" in row && hasOrganizationCapability(row.member_role, "workspace.read"))) {
            return json({ error: "You do not have permission to read this organization workspace." }, 403);
          }
          let data: unknown = {};
          try {
            data = row.data_json ? JSON.parse(row.data_json) : {};
          } catch {
            return json({ error: "Workspace data could not be read." }, 500);
          }
          if (!data || typeof data !== "object" || Array.isArray(data)) {
            return json({ error: "Workspace data is invalid." }, 500);
          }
          return json({ data, updatedAt: row.updated_at || null, version: row.version ?? null });
        } catch {
          return json({ error: "Workspace service unavailable." }, 503);
        }
      },
      PUT: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          if (user.plan === "demo") {
            return json({ error: "The demo account does not have a private cloud workspace." }, 403);
          }
          const body = await readJson(request, 500_000);
          if (!body || !body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
            return json({ error: "Invalid workspace data." }, 400);
          }
          const data = body.data as Record<string, unknown>;
          if (!validWorkspaceData(data)) {
            return json(
              { error: "Workspace records are invalid or exceed supported limits." },
              400,
            );
          }
          const serialized = JSON.stringify(data);
          if (serialized.length > 450_000) {
            return json({ error: "Workspace is too large to save." }, 413);
          }
          if (!Object.prototype.hasOwnProperty.call(body, "expectedVersion")) {
            return json({ error: "Workspace version is required. Refresh and try again." }, 428);
          }
          const expectedVersion = body.expectedVersion;
          if (expectedVersion !== null && (typeof expectedVersion !== "number" || !Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) {
            return json({ error: "Invalid workspace version." }, 400);
          }
          const database = db();
          const organizationId = typeof body.organizationId === "string" ? body.organizationId : null;
          let organizationRole: string | null = null;
          if (organizationId) {
            const membership = await database
              .prepare("SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?")
              .bind(organizationId, user.id)
              .first<{ role: string }>();
            organizationRole = membership?.role ?? null;
            if (!hasOrganizationCapability(organizationRole, "workspace.write")) {
              return json({ error: "You do not have permission to update this organization workspace." }, 403);
            }
            return json({
              error: "Full organization workspace replacement now uses the explicit restore workflow. Refresh the workspace and try again.",
              code: "WORKSPACE_RESTORE_REQUIRED",
            }, 410);
          }
          const previousRow = organizationId
            ? await database.prepare("SELECT data_json FROM organization_workspaces WHERE organization_id=?").bind(organizationId).first<{ data_json: string }>()
            : await database.prepare("SELECT data_json FROM workspaces WHERE user_id=?").bind(user.id).first<{ data_json: string }>();
          let previousData: Record<string, unknown> = {};
          if (previousRow?.data_json) {
            try {
              const parsed = JSON.parse(previousRow.data_json) as unknown;
              if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                return json({ error: "Existing workspace data is invalid. Contact support before saving." }, 500);
              }
              previousData = parsed as Record<string, unknown>;
            } catch {
              return json({ error: "Existing workspace data could not be read. Contact support before saving." }, 500);
            }
          }
          let workspacePlan = user.plan;
          if (organizationId) {
            // Shared organization capacity follows the workspace owner’s
            // subscription so invited collaborators do not need separate Pro
            // subscriptions to work in an owner-funded Pro workspace.
            const owner = await database.prepare(
              "SELECT o.created_by AS owner_user_id FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=? WHERE o.id=?",
            ).bind(user.id, organizationId).first<{ owner_user_id: string }>();
            if (owner?.owner_user_id) {
              const ownerPlan = await database.prepare(
                `SELECT ${EFFECTIVE_PLAN_SQL} AS plan FROM users u WHERE u.id=?`,
              ).bind(owner.owner_user_id).first<{ plan: string }>();
              workspacePlan = ownerPlan?.plan || "free";
            }
          }
          const capacityViolation = findWorkspaceCapacityViolation(previousData, data, workspacePlan);
          if (capacityViolation) {
            const featureLabel = capacityViolation.feature.replace(/([A-Z])/g, " $1").toLowerCase();
            return json({
              error: `Your ${workspacePlan === "pro" ? "Pro" : "Free"} workspace has reached its ${featureLabel} capacity (${capacityViolation.limit}). Existing records remain available. Upgrade to Pro or remove an unused record to add more.`,
              code: "PLAN_CAPACITY_LIMIT",
              feature: capacityViolation.feature,
              current: capacityViolation.current,
              limit: capacityViolation.limit,
              plan: workspacePlan,
            }, 403);
          }
          const saved = organizationId
            ? expectedVersion === null
              ? await database
                  .prepare("INSERT INTO organization_workspaces (organization_id,data_json,updated_at,version) SELECT ?,?,datetime('now'),1 WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) ON CONFLICT(organization_id) DO NOTHING RETURNING version,updated_at")
                  .bind(organizationId, serialized, organizationId, user.id, organizationRole)
                  .first<{ version: number; updated_at: string }>()
              : await database
                  .prepare("UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) RETURNING version,updated_at")
                  .bind(serialized, organizationId, expectedVersion, organizationId, user.id, organizationRole)
                  .first<{ version: number; updated_at: string }>()
            : expectedVersion === null
              ? await database
                  .prepare("INSERT INTO workspaces (user_id,data_json,updated_at,version) VALUES (?,?,datetime('now'),1) ON CONFLICT(user_id) DO NOTHING RETURNING version,updated_at")
                  .bind(user.id, serialized)
                  .first<{ version: number; updated_at: string }>()
              : await database
                  .prepare("UPDATE workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE user_id=? AND version=? RETURNING version,updated_at")
                  .bind(serialized, user.id, expectedVersion)
                  .first<{ version: number; updated_at: string }>();
          if (!saved) {
            if (organizationId) {
              const stillMember = await database
                .prepare("SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?")
                .bind(organizationId, user.id)
                .first<{ role: string }>();
              if (!stillMember || stillMember.role !== organizationRole) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            }
            const current = organizationId
              ? await database
                  .prepare("SELECT version FROM organization_workspaces WHERE organization_id=?")
                  .bind(organizationId)
                  .first<{ version: number }>()
              : await database
                  .prepare("SELECT version FROM workspaces WHERE user_id=?")
                  .bind(user.id)
                  .first<{ version: number }>();
            return json({
              error: "This workspace changed elsewhere. Your local copy was not uploaded.",
              currentVersion: current?.version ?? null,
            }, 409);
          }
          return json({ ok: true, version: saved.version, updatedAt: saved.updated_at });
        } catch {
          return json({ error: "Workspace could not be saved." }, 503);
        }
      },
    },
  },
});
