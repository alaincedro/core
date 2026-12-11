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
          const row = await db()
            .prepare("SELECT data_json, updated_at, version FROM workspaces WHERE user_id=?")
            .bind(user.id)
            .first<{ data_json: string; updated_at: string; version: number }>();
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
          if (expectedVersion !== null && (!Number.isSafeInteger(expectedVersion) || expectedVersion < 1)) {
            return json({ error: "Invalid workspace version." }, 400);
          }
          const database = db();
          const result = expectedVersion === null
            ? await database
                .prepare("INSERT INTO workspaces (user_id,data_json,updated_at,version) VALUES (?,?,datetime('now'),1) ON CONFLICT(user_id) DO NOTHING")
                .bind(user.id, serialized)
                .run()
            : await database
                .prepare("UPDATE workspaces SET data_json=?,updated_at=datetime('now'),version=version+1 WHERE user_id=? AND version=?")
                .bind(serialized, user.id, expectedVersion)
                .run();
          if (!result.meta.changes) {
            const current = await database
              .prepare("SELECT version FROM workspaces WHERE user_id=?")
              .bind(user.id)
              .first<{ version: number }>();
            return json({
              error: "This workspace changed elsewhere. Your local copy was not uploaded.",
              currentVersion: current?.version ?? null,
            }, 409);
          }
          const saved = await database
            .prepare("SELECT version,updated_at FROM workspaces WHERE user_id=?")
            .bind(user.id)
            .first<{ version: number; updated_at: string }>();
          return json({ ok: true, version: saved?.version ?? null, updatedAt: saved?.updated_at ?? null });
        } catch {
          return json({ error: "Workspace could not be saved." }, 503);
        }
      },
    },
  },
});
