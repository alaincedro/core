import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { currentUser, db, json } from "@/lib/accounts.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

async function safeFirst<T>(label: string, query: Promise<T | null>): Promise<T | null> {
  try {
    return await query;
  } catch (error) {
    console.error(`Black overview metric unavailable: ${label}`, error);
    return null;
  }
}

async function safeAll<T>(label: string, query: Promise<{ results?: T[] }>): Promise<{ items: T[]; available: boolean }> {
  try {
    const result = await query;
    return { items: result.results ?? [], available: true };
  } catch (error) {
    console.error(`Black overview list unavailable: ${label}`, error);
    return { items: [], available: false };
  }
}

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
            users, verified, unverified, workspaces, sessions, recent, plansResult,
            accountsResult, organizationsResult, organizationCount,
          ] = await Promise.all([
            safeFirst("total accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo'").first<{ count: number }>()),
            safeFirst("verified accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=1").first<{ count: number }>()),
            safeFirst("unverified accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=0").first<{ count: number }>()),
            safeFirst("organization workspaces", database.prepare("SELECT COUNT(*) AS count FROM organization_workspaces ow JOIN organizations o ON o.id=ow.organization_id JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'").first<{ count: number }>()),
            safeFirst("active sessions", database.prepare("SELECT COUNT(*) AS count FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? AND u.plan!='demo'").bind(now).first<{ count: number }>()),
            safeFirst("new accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE created_at >= datetime('now','-7 days') AND plan!='demo'").first<{ count: number }>()),
            safeAll("plan distribution", database.prepare("SELECT plan, COUNT(*) AS count FROM users WHERE plan!='demo' GROUP BY plan ORDER BY plan").all<{ plan: string; count: number }>()),
            safeAll("account directory", database.prepare(
              "SELECT u.id,u.email,u.email_verified AS emailVerified,u.plan,u.created_at AS createdAt,ow.updated_at AS workspaceUpdatedAt,(SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id AND s.expires_at>?) AS activeSessions,(SELECT COUNT(*) FROM organization_memberships m WHERE m.user_id=u.id) AS organizationCount FROM users u LEFT JOIN organizations o ON o.created_by=u.id AND o.is_personal=1 LEFT JOIN organization_workspaces ow ON ow.organization_id=o.id WHERE u.plan!='demo' ORDER BY u.created_at DESC LIMIT 100",
            ).bind(now).all<{
              id: string; email: string; emailVerified: number; plan: string; createdAt: string;
              workspaceUpdatedAt: string | null; activeSessions: number; organizationCount: number;
            }>()),
            safeAll("organization directory", database.prepare(
              "SELECT o.id,o.name,o.organization_type AS type,o.created_at AS createdAt,u.email AS ownerEmail,(SELECT COUNT(*) FROM organization_memberships m WHERE m.organization_id=o.id) AS members,ow.updated_at AS workspaceUpdatedAt FROM organizations o JOIN users u ON u.id=o.created_by LEFT JOIN organization_workspaces ow ON ow.organization_id=o.id WHERE u.plan!='demo' ORDER BY o.created_at DESC LIMIT 100",
            ).all<{
              id: string; name: string; type: string; createdAt: string; ownerEmail: string;
              members: number; workspaceUpdatedAt: string | null;
            }>()),
            safeFirst("organization count", database.prepare("SELECT COUNT(*) AS count FROM organizations o JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'").first<{ count: number }>()),
          ]);


          return json({
            generatedAt: new Date().toISOString(),
            metrics: {
              totalAccounts: users?.count ?? null,
              verifiedAccounts: verified?.count ?? null,
              unverifiedAccounts: unverified?.count ?? null,
              privateWorkspaces: workspaces?.count ?? null,
              activeSessions: sessions?.count ?? null,
              newAccountsLast7Days: recent?.count ?? null,
              totalOrganizations: organizationCount?.count ?? null,
            },
            plans: plansResult.items,
            accounts: accountsResult.items,
            organizations: organizationsResult.items,
            directoryStatus: {
              accountsAvailable: accountsResult.available,
              organizationsAvailable: organizationsResult.available,
              plansAvailable: plansResult.available,
            },
          });
        } catch (error) {
          // Keep implementation details out of the response, but retain the
          // exception in Worker logs so production failures can be diagnosed.
          console.error("Black overview request failed", error);
          return json({ error: "Black is temporarily unavailable. Check the Worker logs for the Black overview failure." }, 503);
        }
      },
    },
  },
});
