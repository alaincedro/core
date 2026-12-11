import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin } from "@/lib/accounts.server";
import { validWorkspaceData } from "@/lib/workspace-validation";

export const Route = createFileRoute("/api/workspace")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          if (user.plan === "demo") {
            return json({ error: "The demo account does not have a private cloud workspace." }, 403);
          }
          const organizationId = new URL(request.url).searchParams.get("organizationId");
          let row: { data_json: string; updated_at: string; version: number } | null;
          if (organizationId) {
            const membership = await db()
              .prepare("SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?")
              .bind(organizationId, user.id)
              .first<{ role: string }>();
            if (!membership) return json({ error: "You do not have access to this organization." }, 403);
            row = await db()
              .prepare("SELECT data_json, updated_at, version FROM organization_workspaces WHERE organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=?)")
              .bind(organizationId, organizationId, user.id)
              .first<{ data_json: string; updated_at: string; version: number }>();
            if (!row) {
              const stillMember = await db()
                .prepare("SELECT 1 AS allowed FROM organization_memberships WHERE organization_id=? AND user_id=?")
                .bind(organizationId, user.id)
                .first<{ allowed: number }>();
              if (!stillMember) return json({ error: "You do not have access to this organization." }, 403);
            }
          } else {
            row = await db()
              .prepare("SELECT data_json, updated_at, version FROM workspaces WHERE user_id=?")
              .bind(user.id)
              .first<{ data_json: string; updated_at: string; version: number }>();
          }
          let data: unknown = {};
          try {
            data = row ? JSON.parse(row.data_json) : {};
          } catch {
            return json({ error: "Workspace data could not be read." }, 500);
          }
          if (!data || typeof data !== "object" || Array.isArray(data)) {
            return json({ error: "Workspace data is invalid." }, 500);
          }
          return json({ data, updatedAt: row?.updated_at || null, version: row?.version ?? null });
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
          if (organizationId) {
            const membership = await database
              .prepare("SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?")
              .bind(organizationId, user.id)
              .first<{ role: string }>();
            if (!membership) return json({ error: "You do not have access to this organization." }, 403);
          }
          const saved = organizationId
            ? expectedVersion === null
              ? await database
                  .prepare("INSERT INTO organization_workspaces (organization_id,data_json,updated_at,version) SELECT ?,?,datetime('now'),1 WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=?) ON CONFLICT(organization_id) DO NOTHING RETURNING version,updated_at")
                  .bind(organizationId, serialized, organizationId, user.id)
                  .first<{ version: number; updated_at: string }>()
              : await database
                  .prepare("UPDATE organization_workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=?) RETURNING version,updated_at")
                  .bind(serialized, organizationId, expectedVersion, organizationId, user.id)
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
                .prepare("SELECT 1 AS allowed FROM organization_memberships WHERE organization_id=? AND user_id=?")
                .bind(organizationId, user.id)
                .first<{ allowed: number }>();
              if (!stillMember) return json({ error: "You do not have access to this organization." }, 403);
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
