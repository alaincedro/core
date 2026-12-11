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
            users, verified, unverified, workspaces, sessions, recent, plans,
            accounts, organizations, organizationCount,
          ] = await Promise.all([
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo'").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=1").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=0").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM organization_workspaces ow JOIN organizations o ON o.id=ow.organization_id JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'").first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? AND u.plan!='demo'").bind(now).first<{ count: number }>(),
            database.prepare("SELECT COUNT(*) AS count FROM users WHERE created_at >= datetime('now','-7 days') AND plan!='demo'").first<{ count: number }>(),
            database.prepare("SELECT plan, COUNT(*) AS count FROM users WHERE plan!='demo' GROUP BY plan ORDER BY plan").all<{ plan: string; count: number }>(),
            database.prepare(
              "SELECT u.id,u.email,u.email_verified AS emailVerified,u.plan,u.created_at AS createdAt,ow.updated_at AS workspaceUpdatedAt,(SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id AND s.expires_at>?) AS activeSessions,(SELECT COUNT(*) FROM organization_memberships m WHERE m.user_id=u.id) AS organizationCount FROM users u LEFT JOIN organizations o ON o.created_by=u.id AND o.is_personal=1 LEFT JOIN organization_workspaces ow ON ow.organization_id=o.id WHERE u.plan!='demo' ORDER BY u.created_at DESC LIMIT 100",
            ).bind(now).all<{
              id: string; email: string; emailVerified: number; plan: string; createdAt: string;
              workspaceUpdatedAt: string | null; activeSessions: number; organizationCount: number;
            }>(),
            database.prepare(
              "SELECT o.id,o.name,o.organization_type AS type,o.created_at AS createdAt,u.email AS ownerEmail,(SELECT COUNT(*) FROM organization_memberships m WHERE m.organization_id=o.id) AS members,ow.updated_at AS workspaceUpdatedAt FROM organizations o JOIN users u ON u.id=o.created_by LEFT JOIN organization_workspaces ow ON ow.organization_id=o.id WHERE u.plan!='demo' ORDER BY o.created_at DESC LIMIT 100",
            ).all<{
              id: string; name: string; type: string; createdAt: string; ownerEmail: string;
              members: number; workspaceUpdatedAt: string | null;
            }>(),
            database.prepare("SELECT COUNT(*) AS count FROM organizations o JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'").first<{ count: number }>(),
          ]);

          // Invitation storage is an optional administrative capability. A missing
          // or temporarily unavailable invitation table must never make the
          // account directory, organization directory, inventory or guide fail.
          let pendingInvitationCount: number | null = null;
          try {
            const pending = await database.prepare(
              "SELECT COUNT(*) AS count FROM account_invitations WHERE accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?",
            ).bind(now).first<{ count: number }>();
            pendingInvitationCount = pending?.count ?? 0;
          } catch (invitationError) {
            console.error("Black overview: invitation metric unavailable", invitationError);
          }

          return json({
            generatedAt: new Date().toISOString(),
            metrics: {
              totalAccounts: users?.count ?? 0,
              verifiedAccounts: verified?.count ?? 0,
              unverifiedAccounts: unverified?.count ?? 0,
              privateWorkspaces: workspaces?.count ?? 0,
              activeSessions: sessions?.count ?? 0,
              newAccountsLast7Days: recent?.count ?? 0,
              totalOrganizations: organizationCount?.count ?? 0,
              pendingInvitations: pendingInvitationCount,
            },
            plans: plans.results ?? [],
            accounts: accounts.results ?? [],
            organizations: organizations.results ?? [],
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
