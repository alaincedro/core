import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { currentUser, db, json } from "@/lib/accounts.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

export const Route = createFileRoute("/api/black/overview" as never)({
  server: { handlers: { GET: async ({ request }) => {
    try {
      const user = await currentUser(request);
      const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv).BLACK_OWNER_EMAIL?.trim().toLowerCase();
      if (!ownerEmail || !user || user.email.toLowerCase() !== ownerEmail) {
        return json({ error: "Not found." }, 404);
      }
      const database = db();
      const [users, verified, workspaces, sessions, recent, plans] = await Promise.all([
        database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo'").first<{count:number}>(),
        database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=1").first<{count:number}>(),
        database.prepare("SELECT COUNT(*) AS count FROM workspaces").first<{count:number}>(),
        database.prepare("SELECT COUNT(*) AS count FROM sessions WHERE expires_at>?").bind(Math.floor(Date.now()/1000)).first<{count:number}>(),
        database.prepare("SELECT COUNT(*) AS count FROM users WHERE created_at >= datetime('now','-7 days') AND plan!='demo'").first<{count:number}>(),
        database.prepare("SELECT plan, COUNT(*) AS count FROM users WHERE plan!='demo' GROUP BY plan ORDER BY plan").all<{plan:string;count:number}>(),
      ]);
      return json({
        generatedAt: new Date().toISOString(),
        metrics: {
          totalAccounts: users?.count ?? 0,
          verifiedAccounts: verified?.count ?? 0,
          privateWorkspaces: workspaces?.count ?? 0,
          activeSessions: sessions?.count ?? 0,
          newAccountsLast7Days: recent?.count ?? 0,
        },
        plans: plans.results ?? [],
      });
    } catch {
      return json({ error: "Black is temporarily unavailable." }, 503);
    }
  } } },
});
