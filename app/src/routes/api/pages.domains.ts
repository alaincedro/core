import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  db,
  getOrganizationMembership,
  json,
  readJson,
  withSameOriginUser,
  withSignedInUser,
} from "@/lib/accounts.server";
import {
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

const validOrganizationId = (value: string) => /^org_[a-zA-Z0-9]{8,80}$/.test(value);
const validPageId = (value: string) => /^page_[a-f0-9-]{32,36}$/i.test(value);
const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every(key => allowed.includes(key));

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

export const Route = createFileRoute("/api/pages/domains")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async user => {
            if (!(await consumeRateLimit(request, "pages-domain-read", 100))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const params = new URL(request.url).searchParams;
            if (params.size !== 2 || !params.has("organizationId") || !params.has("pageId")) {
              return json({ error: "Choose a valid Page." }, 400);
            }
            const organizationId = params.get("organizationId") || "";
            const pageId = params.get("pageId") || "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) {
              return json({ error: "Choose a valid Page." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) {
              return json({ error: "Only workspace owners and admins can manage Page domains." }, 403);
            }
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
            if (!(await consumeRateLimit(request, "pages-domain-create", 5))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 4_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId", "hostname"])) {
              return json({ error: "Enter a valid custom domain." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            const hostname = typeof body.hostname === "string" ? normalizeCustomHostname(body.hostname) : null;
            if (!validOrganizationId(organizationId) || !validPageId(pageId) || !hostname) {
              return json({ error: "Enter a valid domain name, such as www.example.com." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) {
              return json({ error: "Only workspace owners and admins can connect Page domains." }, 403);
            }
            const page = await db().prepare(
              "SELECT id,status,page_type FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{ id: string; status: string; page_type: string }>();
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
              await db().batch([
                db().prepare(
                  "INSERT INTO page_domains (id,organization_id,page_id,hostname,cloudflare_hostname_id,status,cloudflare_status,ssl_status,dns_status,cname_target,ownership_txt_name,ownership_txt_value,ssl_validation_records_json,created_by,last_checked_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'))",
                ).bind(domainId, organizationId, pageId, hostname, cloudflareState.id, domainStatus, state.cloudflareStatus, state.sslStatus, dnsVerified ? "verified" : "pending", config.cnameTarget, state.ownershipTxtName, state.ownershipTxtValue, JSON.stringify(state.certificateRecords), user.id),
                db().prepare(
                  "INSERT INTO page_domain_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) VALUES (?,?,?,?,'connected',?,unixepoch())",
                ).bind(eventId, organizationId, pageId, user.id, JSON.stringify({ hostname, status: domainStatus, dnsStatus: dnsVerified ? "verified" : "pending" })),
              ]);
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
            if (!(await consumeRateLimit(request, "pages-domain-refresh", 20))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 2_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId"])) {
              return json({ error: "Choose a valid Page domain." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) {
              return json({ error: "Choose a valid Page domain." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) {
              return json({ error: "Only workspace owners and admins can refresh Page domains." }, 403);
            }
            const domain = await getPageDomain(pageId, organizationId);
            if (!domain) return json({ error: "Page domain not found." }, 404);
            const credentials = getPagesCloudflareCredentials();
            if (!credentials) return json({ error: "Cloudflare domain management is not configured for this CORE environment." }, 503);
            let cloudflareState;
            try {
              cloudflareState = await refreshCloudflareHostname(credentials, domain.cloudflare_hostname_id);
            } catch {
              return json({ error: "Cloudflare domain status could not be refreshed." }, 502);
            }
            const state = getCloudflareHostnameState(cloudflareState);
            const dnsVerified = await verifyPageDomainDns(domain.hostname, domain.cname_target);
            const domainStatus = state.status === "failed" ? "failed" : state.status === "active" && dnsVerified ? "active" : "pending";
            const eventId = "pdevent_" + crypto.randomUUID().replace(/-/g, "");
            await db().batch([
              db().prepare(
                "UPDATE page_domains SET status=?,cloudflare_status=?,ssl_status=?,dns_status=?,ownership_txt_name=?,ownership_txt_value=?,ssl_validation_records_json=?,updated_at=datetime('now'),last_checked_at=datetime('now') WHERE id=? AND page_id=? AND organization_id=?",
              ).bind(domainStatus, state.cloudflareStatus, state.sslStatus, dnsVerified ? "verified" : "pending", state.ownershipTxtName, state.ownershipTxtValue, JSON.stringify(state.certificateRecords), domain.id, pageId, organizationId),
              db().prepare(
                "INSERT INTO page_domain_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) VALUES (?,?,?,?,'refreshed',?,unixepoch())",
              ).bind(eventId, organizationId, pageId, user.id, JSON.stringify({ hostname: domain.hostname, status: domainStatus, sslStatus: state.sslStatus, dnsStatus: dnsVerified ? "verified" : "pending" })),
            ]);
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
            if (!(await consumeRateLimit(request, "pages-domain-remove", 5))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 2_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId"])) {
              return json({ error: "Choose a valid Page domain." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) {
              return json({ error: "Choose a valid Page domain." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) {
              return json({ error: "Only workspace owners and admins can remove Page domains." }, 403);
            }
            const domain = await getPageDomain(pageId, organizationId);
            if (!domain) return json({ error: "Page domain not found." }, 404);
            const credentials = getPagesCloudflareCredentials();
            if (!credentials) return json({ error: "Cloudflare domain management is not configured for this CORE environment." }, 503);
            try {
              await deleteCloudflareHostname(credentials, domain.cloudflare_hostname_id);
            } catch {
              return json({ error: "Cloudflare could not remove the custom domain. It remains connected until removal succeeds." }, 502);
            }
            const eventId = "pdevent_" + crypto.randomUUID().replace(/-/g, "");
            await db().batch([
              db().prepare(
                "UPDATE page_domains SET status='removed',updated_at=datetime('now'),removed_at=datetime('now') WHERE id=? AND page_id=? AND organization_id=?",
              ).bind(domain.id, pageId, organizationId),
              db().prepare(
                "INSERT INTO page_domain_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) VALUES (?,?,?,?,'removed',?,unixepoch())",
              ).bind(eventId, organizationId, pageId, user.id, JSON.stringify({ hostname: domain.hostname })),
            ]);
            return json({ removed: true });
          });
        } catch {
          return json({ error: "The custom domain could not be removed." }, 503);
        }
      },
    },
  },
});
