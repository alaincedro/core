import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { currentBlackUser, db, json } from "@/lib/accounts.server";
import { BLACK_DIRECTORY_PAGE_SIZE, buildDirectoryPagination, normalizeDirectorySearch, parseDirectoryPage } from "@/lib/black-directory";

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
          const user = await currentBlackUser(request);
          const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv)
            .BLACK_OWNER_EMAIL?.trim().toLowerCase();
          if (!ownerEmail || !user || user.email_verified !== 1 || user.email.toLowerCase() !== ownerEmail) {
            return json({ error: "Not found." }, 404);
          }

          const params = new URL(request.url).searchParams;
          const requestedAccountsPage = parseDirectoryPage(params.get("accountsPage"));
          const requestedOrganizationsPage = parseDirectoryPage(params.get("organizationsPage"));
          const accountSearch = normalizeDirectorySearch(params.get("accountSearch"));
          const organizationSearch = normalizeDirectorySearch(params.get("organizationSearch"));
          const accountPattern = `%${accountSearch}%`;
          const organizationPattern = `%${organizationSearch}%`;
          const accountSearchClause = accountSearch
            ? " AND (LOWER(u.email) LIKE LOWER(?) OR LOWER(u.plan) LIKE LOWER(?))"
            : "";
          const organizationSearchClause = organizationSearch
            ? " AND (LOWER(o.name) LIKE LOWER(?) OR LOWER(u.email) LIKE LOWER(?) OR LOWER(o.organization_type) LIKE LOWER(?))"
            : "";
          const accountSearchBindings = accountSearch ? [accountPattern, accountPattern] : [];
          const organizationSearchBindings = organizationSearch
            ? [organizationPattern, organizationPattern, organizationPattern]
            : [];

          const database = db();
          const now = Math.floor(Date.now() / 1000);
          const [
            users, verified, unverified, workspaces, sessions, recent, plansResult,
            accountCountResult, organizationDirectoryCountResult, organizationCount,
          ] = await Promise.all([
            safeFirst("total accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo'").first<{ count: number }>()),
            safeFirst("verified accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=1").first<{ count: number }>()),
            safeFirst("unverified accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE plan!='demo' AND email_verified=0").first<{ count: number }>()),
            safeFirst("organization workspaces", database.prepare("SELECT COUNT(*) AS count FROM organization_workspaces ow JOIN organizations o ON o.id=ow.organization_id JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'").first<{ count: number }>()),
            safeFirst("active sessions", database.prepare("SELECT COUNT(*) AS count FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.expires_at>? AND u.plan!='demo'").bind(now).first<{ count: number }>()),
            safeFirst("new accounts", database.prepare("SELECT COUNT(*) AS count FROM users WHERE created_at >= datetime('now','-7 days') AND plan!='demo'").first<{ count: number }>()),
            safeAll("plan distribution", database.prepare("SELECT plan, COUNT(*) AS count FROM users WHERE plan!='demo' GROUP BY plan ORDER BY plan").all<{ plan: string; count: number }>()),
            safeFirst("account directory count", database.prepare(
              `SELECT COUNT(*) AS count FROM users u WHERE u.plan!='demo'${accountSearchClause}`,
            ).bind(...accountSearchBindings).first<{ count: number }>()),
            safeFirst("organization directory count", database.prepare(
              `SELECT COUNT(*) AS count FROM organizations o JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'${organizationSearchClause}`,
            ).bind(...organizationSearchBindings).first<{ count: number }>()),
            safeFirst("organization count", database.prepare("SELECT COUNT(*) AS count FROM organizations o JOIN users u ON u.id=o.created_by WHERE u.plan!='demo'").first<{ count: number }>()),
          ]);

          const accountCount = accountCountResult?.count ?? null;
          const organizationDirectoryCount = organizationDirectoryCountResult?.count ?? null;
          const accountsPagination = buildDirectoryPagination(requestedAccountsPage, accountCount);
          const organizationsPagination = buildDirectoryPagination(requestedOrganizationsPage, organizationDirectoryCount);
          const accountsPage = accountsPagination.page;
          const organizationsPage = organizationsPagination.page;
          const accountOffset = (accountsPage - 1) * BLACK_DIRECTORY_PAGE_SIZE;
          const organizationOffset = (organizationsPage - 1) * BLACK_DIRECTORY_PAGE_SIZE;

          const [accountsResult, organizationsResult] = await Promise.all([
            safeAll("account directory", database.prepare(
              `SELECT u.id,u.email,u.email_verified AS emailVerified,u.plan,u.created_at AS createdAt,ow.updated_at AS workspaceUpdatedAt,(SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id AND s.expires_at>?) AS activeSessions,(SELECT COUNT(*) FROM organization_memberships m WHERE m.user_id=u.id) AS organizationCount FROM users u LEFT JOIN organizations o ON o.created_by=u.id AND o.is_personal=1 LEFT JOIN organization_workspaces ow ON ow.organization_id=o.id WHERE u.plan!='demo'${accountSearchClause} ORDER BY u.created_at DESC,u.id DESC LIMIT ? OFFSET ?`,
            ).bind(now, ...accountSearchBindings, BLACK_DIRECTORY_PAGE_SIZE, accountOffset).all<{
              id: string; email: string; emailVerified: number; plan: string; createdAt: string;
              workspaceUpdatedAt: string | null; activeSessions: number; organizationCount: number;
            }>()),
            safeAll("organization directory", database.prepare(
              `SELECT o.id,o.name,o.organization_type AS type,o.created_at AS createdAt,u.email AS ownerEmail,(SELECT COUNT(*) FROM organization_memberships m WHERE m.organization_id=o.id) AS members,ow.updated_at AS workspaceUpdatedAt FROM organizations o JOIN users u ON u.id=o.created_by LEFT JOIN organization_workspaces ow ON ow.organization_id=o.id WHERE u.plan!='demo'${organizationSearchClause} ORDER BY o.created_at DESC,o.id DESC LIMIT ? OFFSET ?`,
            ).bind(...organizationSearchBindings, BLACK_DIRECTORY_PAGE_SIZE, organizationOffset).all<{
              id: string; name: string; type: string; createdAt: string; ownerEmail: string;
              members: number; workspaceUpdatedAt: string | null;
            }>()),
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
            directoryPagination: {
              accounts: accountsPagination,
              organizations: organizationsPagination,
            },
            directoryStatus: {
              accountsAvailable: accountsResult.available && accountCountResult !== null,
              organizationsAvailable: organizationsResult.available && organizationDirectoryCountResult !== null,
              plansAvailable: plansResult.available,
            },
          });
        } catch (error) {
          console.error("Black overview request failed", error);
          return json({ error: "Black is temporarily unavailable. Check the Worker logs for the Black overview failure." }, 503);
        }
      },
    },
  },
});
