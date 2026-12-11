import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { currentUser, db, json } from "@/lib/accounts.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

export const Route = createFileRoute("/api/black/overview")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv)
            .BLACK_OWNER_EMAIL?.trim().toLowerCase();
          if (!ownerEmail || !user || user.email_verified !== 1 || user.email.toLowerCase() !== ownerEmail) {
            return json({ error: "Not found." }, 404);
          }

          const database = db();
          const now = Math.floor(Date.now() / 1000);
          const [
            users,
            verified,
            unverified,
            workspaces,
            sessions,
            recent,
            plans,
            accounts,
          ] = await Promise.all([
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo'").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=1").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=0").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM workspaces w JOIN users u ON u.id=w.user_id WHERE u.plan!='demo'").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? AND u.plan!='demo'").bind(now).first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE created_at >= datetime('now','-7 days') AND plan!='demo'").first<{ count: number }>(),
            database.prepare("SELECT plan, COUNT(*) AS count FROM users WHERE plan!='demo' GROUP BY plan ORDER BY plan").all<{ plan: string; count: number }>(),
            database.prepare(
              "SELECT u.id, u.email, u.email_verified AS emailVerified, u.plan, u.created_at AS createdAt, w.updated_at AS workspaceUpdatedAt, (SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id AND s.expires_at>?) AS activeSessions FROM users u LEFT JOIN workspaces w ON w.user_id=u.id WHERE u.plan!='demo' ORDER BY u.created_at DESC LIMIT 50",
            ).bind(now).all<{
              id: string;
              email: string;
              emailVerified: number;
              plan: string;
              createdAt: string;
              workspaceUpdatedAt: string | null;
              activeSessions: number;
            }>(),
          ]);

          return json({
            generatedAt: new Date().toISOString(),
            metrics: {
              totalAccounts: users?.count ?? 0,
              verifiedAccounts: verified?.count ?? 0,
              unverifiedAccounts: unverified?.count ?? 0,
              privateWorkspaces: workspaces?.count ?? 0,
              activeSessions: sessions?.count ?? 0,
              newAccountsLast7Days: recent?.count ?? 0,
            },
            plans: plans.results ?? [],
            accounts: accounts.results ?? [],
          });
        } catch {
          return json({ error: "Black is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
