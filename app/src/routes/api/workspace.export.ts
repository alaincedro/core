import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/workspace/export")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const row = await db()
            .prepare("SELECT data_json, updated_at FROM workspaces WHERE user_id=?")
            .bind(user.id)
            .first<{ data_json: string; updated_at: string }>();
          let workspace: unknown = {};
          try {
            workspace = row ? JSON.parse(row.data_json) : {};
          } catch {
            return json({ error: "Workspace data could not be read." }, 500);
          }
          const payload = JSON.stringify(
            {
              account: { email: user.email, plan: user.plan },
              workspace,
              exportedAt: new Date().toISOString(),
            },
            null,
            2,
          );
          return new Response(payload, {
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Content-Disposition": 'attachment; filename="freelancer-os-data-export.json"',
              "Cache-Control": "no-store",
            },
          });
        } catch {
          return json({ error: "Workspace export is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
