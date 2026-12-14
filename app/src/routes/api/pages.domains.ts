import { createFileRoute } from "@tanstack/react-router";
import {
  db,
  getOrganizationMembership,
  json,
  withSameOriginUser,
  withSignedInUser,
} from "@/lib/accounts.server";
import {
  authorizePageDomainRequest,
  createCloudflareHostname,
  deleteCloudflareHostname,
  getCloudflareHostnameState,
  getPagesCloudflareConfig,
  getPagesCloudflareCredentials,
  normalizeCustomHostname,
  refreshCloudflareHostname,
  verifyPageDomainDns,
  type PageDomainDto,
} from "@/lib/pages-domains.server";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";

type DomainRow = {
  id: string;
  hostname: string;
  status: "pending" | "active" | "failed" | "removed";
  cloudflare_status: string;
  ssl_status: string;
  dns_status: "pending" | "verified";
  cname_target: string;
  ownership_txt_name: string | null;
  ownership_txt_value: string | null;
  ssl_validation_records_json: string;
  created_at: string;
  last_checked_at: string | null;
  cloudflare_hostname_id: string;
};

function toDomainDto(row: DomainRow): PageDomainDto {
  let certificateTxtRecords: { txt_name: string; txt_value: string }[] = [];
  try {
    const records = JSON.parse(row.ssl_validation_records_json);
    if (Array.isArray(records)) {
      certificateTxtRecords = records.filter(record =>
        record && typeof record.txt_name === "string" && typeof record.txt_value === "string",
      ).slice(0, 4);
    }
  } catch {
    certificateTxtRecords = [];
  }
  return {
    id: row.id,
    hostname: row.hostname,
    status: row.status,
    cloudflareStatus: row.cloudflare_status,
    sslStatus: row.ssl_status,
    dnsStatus: row.dns_status,
    cnameTarget: row.cname_target,
    ownershipTxtRecord: row.ownership_txt_name && row.ownership_txt_value
      ? { name: row.ownership_txt_name, value: row.ownership_txt_value }
      : null,
    certificateTxtRecords,
    createdAt: row.created_at,
    lastCheckedAt: row.last_checked_at,
  };
}

async function getPageDomain(pageId: string, organizationId: string) {
  return db().prepare(
    "SELECT id,hostname,status,cloudflare_status,ssl_status,dns_status,cname_target,ownership_txt_name,ownership_txt_value,ssl_validation_records_json,created_at,last_checked_at,cloudflare_hostname_id FROM page_domains WHERE page_id=? AND organization_id=? AND status<>'removed' LIMIT 1",
  ).bind(pageId, organizationId).first<DomainRow>();
}

async function getAuthorizedPageDomain(
  request: Request,
  user: { id: string },
  rateLimitKey: string,
  rateLimit: number,
  unavailableMessage: string,
) {
  const context = await authorizePageDomainRequest(
    request, user, "body", ["organizationId", "pageId"], rateLimitKey, rateLimit, 2_000,
  );
  if ("response" in context) return context;
  const { organizationId, pageId } = context;
  const domain = await getPageDomain(pageId, organizationId);
  if (!domain) return { response: json({ error: "Page domain not found." }, 404) };
  const credentials = getPagesCloudflareCredentials();
  if (!credentials) return { response: json({ error: unavailableMessage }, 503) };
  return { organizationId, pageId, domain, credentials, membershipRole: context.membershipRole };
}

export const Route = createFileRoute("/api/pages/domains")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async user => {
            const context = await authorizePageDomainRequest(
              request, user, "query", ["organizationId", "pageId"], "pages-domain-read", 100,
            );
            if ("response" in context) return context.response;
            const { organizationId, pageId } = context;
            const page = await db().prepare(
              "SELECT id FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{ id: string }>();
            if (!page) return json({ error: "Page not found." }, 404);
            const config = getPagesCloudflareConfig();
            const domain = await getPageDomain(pageId, organizationId);
            return json({
              configured: Boolean(config),
              cnameTarget: config?.cnameTarget || null,
              domain: domain ? toDomainDto(domain) : null,
            });
          });
        } catch {
          return json({ error: "Page domain settings could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async user => {
            const context = await authorizePageDomainRequest(
              request, user, "body", ["organizationId", "pageId", "hostname"], "pages-domain-create", 5, 4_000,
            );
            if ("response" in context) return context.response;
            const { organizationId, pageId, values, membershipRole } = context;
            const hostname = typeof values.hostname === "string" ? normalizeCustomHostname(values.hostname) : null;
            if (!hostname) return json({ error: "Enter a valid domain name, such as www.example.com." }, 400);

            const page = await db().prepare(
              "SELECT id,status FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{ id: string; status: string }>();
            if (!page) return json({ error: "Page not found." }, 404);
            if (page.status !== "published") {
              return json({ error: "Publish this Page before connecting a custom domain." }, 409);
            }
            const config = getPagesCloudflareConfig();
            if (!config) {
              return json({ error: "Custom-domain hosting is not configured for this CORE environment yet." }, 503);
            }
            const existing = await getPageDomain(pageId, organizationId);
            if (existing) return json({ error: "This Page already has a custom domain. Remove it before connecting another." }, 409);
            const hostnameOwner = await db().prepare(
              "SELECT id FROM page_domains WHERE hostname=? COLLATE NOCASE AND status<>'removed' LIMIT 1",
            ).bind(hostname).first<{ id: string }>();
            if (hostnameOwner) return json({ error: "This domain is already connected to another Page." }, 409);

            let cloudflareState;
            try {
              cloudflareState = await createCloudflareHostname(config, hostname, pageId);
            } catch {
              return json({ error: "Cloudflare could not start domain verification. Check the domain and try again." }, 502);
            }
            if (cloudflareState.hostname.toLowerCase() !== hostname) {
              try { await deleteCloudflareHostname(config, cloudflareState.id); } catch { /* best-effort orphan cleanup */ }
              return json({ error: "Cloudflare returned an unexpected domain identity." }, 502);
            }
            const state = getCloudflareHostnameState(cloudflareState);
            const dnsVerified = await verifyPageDomainDns(hostname, config.cnameTarget);
            const domainStatus = state.status === "failed" ? "failed" : state.status === "active" && dnsVerified ? "active" : "pending";
            const domainId = "pdom_" + crypto.randomUUID().replace(/-/g, "");
            const eventId = "pdevent_" + crypto.randomUUID().replace(/-/g, "");
            try {
              const results = await db().batch([
                db().prepare(
                  "INSERT INTO page_domains (id,organization_id,page_id,hostname,cloudflare_hostname_id,status,cloudflare_status,ssl_status,dns_status,cname_target,ownership_txt_name,ownership_txt_value,ssl_validation_records_json,created_by,last_checked_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now') WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                ).bind(domainId, organizationId, pageId, hostname, cloudflareState.id, domainStatus, state.cloudflareStatus, state.sslStatus, dnsVerified ? "verified" : "pending", config.cnameTarget, state.ownershipTxtName, state.ownershipTxtValue, JSON.stringify(state.certificateRecords), user.id, organizationId, user.id, membershipRole),
                db().prepare(
                  "INSERT INTO page_domain_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) SELECT ?,?,?,?,'connected',?,unixepoch() WHERE EXISTS (SELECT 1 FROM page_domains d JOIN organization_memberships m ON m.organization_id=d.organization_id WHERE d.id=? AND d.organization_id=? AND m.user_id=? AND m.role=?)",
                ).bind(eventId, organizationId, pageId, user.id, JSON.stringify({ hostname, status: domainStatus, dnsStatus: dnsVerified ? "verified" : "pending" }), domainId, organizationId, user.id, membershipRole),
              ]);
              if (!results[0]?.meta?.changes || !results[1]?.meta?.changes) {
                await db().prepare("DELETE FROM page_domains WHERE id=? AND organization_id=? AND cloudflare_hostname_id=?")
                  .bind(domainId, organizationId, cloudflareState.id).run();
                try { await deleteCloudflareHostname(config, cloudflareState.id); } catch { /* best-effort orphan cleanup */ }
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
            } catch {
              try { await deleteCloudflareHostname(config, cloudflareState.id); } catch { /* best-effort orphan cleanup */ }
              return json({ error: "This domain or Page already has a connection. Refresh and try again." }, 409);
            }
            const saved = await getPageDomain(pageId, organizationId);
            return json({ domain: saved ? toDomainDto(saved) : null }, 201);
          });
        } catch {
          return json({ error: "The custom domain could not be connected." }, 503);
        }
      },
      PATCH: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async user => {
            const context = await getAuthorizedPageDomain(
              request, user, "pages-domain-refresh", 20,
              "Cloudflare domain management is not configured for this CORE environment.",
            );
            if ("response" in context) return context.response;
            const { organizationId, pageId, domain, credentials, membershipRole } = context;
            let cloudflareState;
            try {
              cloudflareState = await refreshCloudflareHostname(credentials, domain.cloudflare_hostname_id);
            } catch {
              return json({ error: "Cloudflare domain status could not be refreshed." }, 502);
            }
            if (cloudflareState.hostname.toLowerCase() !== domain.hostname.toLowerCase()) {
              return json({ error: "Cloudflare returned an unexpected domain identity." }, 502);
            }
            const state = getCloudflareHostnameState(cloudflareState);
            const dnsVerified = await verifyPageDomainDns(domain.hostname, domain.cname_target);
            const domainStatus = state.status === "failed" ? "failed" : state.status === "active" && dnsVerified ? "active" : "pending";
            const eventId = "pdevent_" + crypto.randomUUID().replace(/-/g, "");
            const results = await db().batch([
              db().prepare(
                "UPDATE page_domains SET status=?,cloudflare_status=?,ssl_status=?,dns_status=?,ownership_txt_name=?,ownership_txt_value=?,ssl_validation_records_json=?,updated_at=datetime('now'),last_checked_at=datetime('now') WHERE id=? AND page_id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(domainStatus, state.cloudflareStatus, state.sslStatus, dnsVerified ? "verified" : "pending", state.ownershipTxtName, state.ownershipTxtValue, JSON.stringify(state.certificateRecords), domain.id, pageId, organizationId, organizationId, user.id, membershipRole),
              db().prepare(
                "INSERT INTO page_domain_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) SELECT ?,?,?,?,'refreshed',?,unixepoch() WHERE EXISTS (SELECT 1 FROM page_domains d JOIN organization_memberships m ON m.organization_id=d.organization_id WHERE d.id=? AND d.organization_id=? AND m.user_id=? AND m.role=?)",
              ).bind(eventId, organizationId, pageId, user.id, JSON.stringify({ hostname: domain.hostname, status: domainStatus, sslStatus: state.sslStatus, dnsStatus: dnsVerified ? "verified" : "pending" }), domain.id, organizationId, user.id, membershipRole),
            ]);
            if (!results[0]?.meta?.changes) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            const saved = await getPageDomain(pageId, organizationId);
            return json({ domain: saved ? toDomainDto(saved) : null }, 200);
          });
        } catch {
          return json({ error: "The custom domain status could not be refreshed." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async user => {
            const context = await getAuthorizedPageDomain(
              request, user, "pages-domain-remove", 5,
              "Cloudflare domain management is not configured for this CORE environment.",
            );
            if ("response" in context) return context.response;
            const { organizationId, pageId, domain, credentials, membershipRole } = context;
            const currentMembership = await getOrganizationMembership(organizationId, user.id);
            if (!currentMembership || currentMembership.role !== membershipRole || !hasOrganizationCapability(currentMembership.role, "domains.manage")) {
              return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            }
            try {
              await deleteCloudflareHostname(credentials, domain.cloudflare_hostname_id);
            } catch {
              return json({ error: "Cloudflare could not remove the custom domain. It remains connected until removal succeeds." }, 502);
            }
            const eventId = "pdevent_" + crypto.randomUUID().replace(/-/g, "");
            // Cloudflare deletion has succeeded. Persisting that result is completion of this already-authorized operation,
            // so it must finish even if membership is revoked during the external request.
            const removed = await db().prepare(
              "UPDATE page_domains SET status='removed',updated_at=datetime('now'),removed_at=datetime('now') WHERE id=? AND page_id=? AND organization_id=? AND cloudflare_hostname_id=? AND status<>'removed'",
            ).bind(domain.id, pageId, organizationId, domain.cloudflare_hostname_id).run();
            if (!removed.meta.changes) return json({ error: "The domain record changed while removal was completing. Refresh and review its status." }, 409);
            await db().prepare(
              "INSERT INTO page_domain_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) VALUES (?,?,?,?,'removed',?,unixepoch())",
            ).bind(eventId, organizationId, pageId, user.id, JSON.stringify({ hostname: domain.hostname })).run();
            return json({ removed: true });
          });
        } catch {
          return json({ error: "The custom domain could not be removed." }, 503);
        }
      },
    },
  },
});
