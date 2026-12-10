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
            .prepare("SELECT data_json, updated_at FROM workspaces WHERE user_id=?")
            .bind(user.id)
            .first<{ data_json: string; updated_at: string }>();
          let data: unknown = {};
          try {
            data = row ? JSON.parse(row.data_json) : {};
          } catch {
            return json({ error: "Workspace data could not be read." }, 500);
          }
          if (!data || typeof data !== "object" || Array.isArray(data)) {
            return json({ error: "Workspace data is invalid." }, 500);
          }
          return json({ data, updatedAt: row?.updated_at || null });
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
          await db()
            .prepare(
              "INSERT INTO workspaces (user_id,data_json,updated_at) VALUES (?,?,datetime('now')) ON CONFLICT(user_id) DO UPDATE SET data_json=excluded.data_json,updated_at=datetime('now')",
            )
            .bind(user.id, serialized)
            .run();
          return json({ ok: true });
        } catch {
          return json({ error: "Workspace could not be saved." }, 503);
        }
      },
    },
  },
});
