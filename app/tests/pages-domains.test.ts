import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const migration = readFileSync(new URL("../migrations/0027_page_domains.sql", import.meta.url), "utf8");
const api = readFileSync(new URL("../src/routes/api/pages.domains.ts", import.meta.url), "utf8");
const domainService = readFileSync(new URL("../src/lib/pages-domains.server.ts", import.meta.url), "utf8");
const hostnameValidation = readFileSync(new URL("../src/lib/pages-domains.ts", import.meta.url), "utf8");
const domainFunction = readFileSync(new URL("../src/lib/pages-domains.functions.ts", import.meta.url), "utf8");
const rootRoute = readFileSync(new URL("../src/routes/__root.tsx", import.meta.url), "utf8");
const indexRoute = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/pages.public.ts", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../src/routes/sitemap[.]xml.ts", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");
const bindings = readFileSync(new URL("../src/lib/bindings.server.ts", import.meta.url), "utf8");

test("custom domain records are unique, tenant scoped and auditable", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS page_domains/);
  assert.match(migration, /dns_status TEXT NOT NULL/);
  assert.match(migration, /UNIQUE INDEX IF NOT EXISTS idx_page_domains_unique_hostname/);
  assert.match(migration, /UNIQUE INDEX IF NOT EXISTS idx_page_domains_one_per_page/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS page_domain_events/);
  assert.match(api, /WHERE page_id=\? AND organization_id=\?/);
  assert.match(api, /WHERE hostname=\? COLLATE NOCASE AND status<>'removed'/);
});

test("domain management requires auth, owner/admin role, strict payloads and rate limits", () => {
  assert.match(api, /withSignedInUser/);
  assert.match(api, /withSameOriginUser/);
  assert.match(domainService, /getOrganizationMembership\(organizationId, user.id\)/);
  assert.match(domainService, /allowedKeys\.includes\(key\)/);
  assert.match(domainService, /consumeRateLimit/);
  assert.match(domainService, /Only workspace owners and admins can manage Page domains/);
  assert.match(api, /Page not found/);
  assert.match(api, /page.status !== "published"/);
  assert.match(api, /Enter a valid domain name/);
});

test("hostname validation rejects URL syntax, IPs, local names and CORE-owned domains", () => {
  assert.match(hostnameValidation, /normalizeCustomHostname/);
  assert.match(hostnameValidation, /hostname\.endsWith\("\.crt\.rw"\)/);
  assert.match(hostnameValidation, /hostname\.includes\(":"\)/);
  assert.match(hostnameValidation, /hostname\.endsWith\("\.localhost"\)/);
  assert.match(hostnameValidation, /hostname\.endsWith\("\.internal"\)/);
});

test("hostname normalization accepts public hostnames and rejects unsafe inputs", async () => {
  const { normalizeCustomHostname } = await import("../src/lib/pages-domains.ts");
  assert.equal(normalizeCustomHostname("WWW.Example.com"), "www.example.com");
  assert.equal(normalizeCustomHostname("example.com"), "example.com");
  assert.equal(normalizeCustomHostname("https://example.com"), null);
  assert.equal(normalizeCustomHostname("example.com/path"), null);
  assert.equal(normalizeCustomHostname("example.com:443"), null);
  assert.equal(normalizeCustomHostname("user@example.com"), null);
  assert.equal(normalizeCustomHostname("127.0.0.1"), null);
  assert.equal(normalizeCustomHostname("[::1]"), null);
  assert.equal(normalizeCustomHostname("localhost"), null);
  assert.equal(normalizeCustomHostname("service.internal"), null);
  assert.equal(normalizeCustomHostname("service.crt.rw"), null);
  assert.equal(normalizeCustomHostname("*.example.com"), null);
  assert.equal(normalizeCustomHostname("bad..example.com"), null);
});

test("Cloudflare calls use a fixed API origin and TXT ownership/certificate validation", () => {
  assert.match(domainService, /https:\/\/api\.cloudflare\.com\/client\/v4/);
  assert.match(domainService, /Authorization: "Bearer " \+ config\.apiToken/);
  assert.match(domainService, /method: "txt"/);
  assert.match(domainService, /type: "dv"/);
  assert.match(domainService, /PAGES_SAAS_READY !== "true"/);
  assert.doesNotMatch(domainService, /fetch\(\s*hostname/);
  assert.match(bindings, /CLOUDFLARE_API_TOKEN\?: string/);
  assert.match(bindings, /PAGES_SAAS_READY\?: string/);
});

test("custom host resolution requires active domain, active SSL and a current published snapshot", () => {
  assert.match(domainService, /d\.status AS domain_status/);
  assert.match(domainService, /row\.domain_status !== "active" \|\| row\.ssl_status !== "active" \|\| row\.dns_status !== "verified"/);
  assert.match(domainService, /cloudflare-dns\.com\/dns-query/);
  assert.match(domainService, /answer\.type === 5/);
  assert.match(api, /verifyPageDomainDns/);
  assert.match(domainService, /row\.page_status !== "published"/);
  assert.match(domainService, /s\.is_current=1 AND s\.page_version=p\.version/);
  assert.match(domainFunction, /getRequest\(\)/);
  assert.match(domainFunction, /new URL\(request\.url\)\.hostname/);
});

test("custom domain pages render at the hostname root and block other application routes", () => {
  assert.match(rootRoute, /beforeLoad: async/);
  assert.match(rootRoute, /location\.pathname !== "\/"/);
  assert.match(rootRoute, /throw notFound\(\)/);
  assert.match(indexRoute, /CustomDomainPageView/);
  assert.match(indexRoute, /customPage\.canonicalUrl/);
});

test("CORE-hosted Page URLs expose active custom-domain canonical URLs", () => {
  assert.match(publicApi, /d\.hostname AS custom_hostname/);
  assert.match(publicApi, /d\.status='active' AND d\.ssl_status='active' AND d\.dns_status='verified'/);
  assert.match(publicApi, /canonicalUrl:/);
  assert.match(sitemap, /resolveCustomDomainPage/);
  assert.match(sitemap, /canonicalUrl/);
});


test("domain setup provides accessible copy actions for DNS records and a live-domain link", () => {
  assert.match(workspace, /navigator\.clipboard\.writeText\(value\)/);
  assert.match(workspace, /renderCopyableRecord\("CNAME target"/);
  assert.match(workspace, /domain ownership TXT value/);
  assert.match(workspace, /certificate TXT value/);
  assert.match(workspace, /aria-label=\{"Copy "\+label\}/);
  assert.match(workspace, /Open live domain/);
  assert.match(workspace, /rel="noreferrer"/);
});

test("Pages workspace supports domain setup for Store and non-Store Pages", () => {
  assert.match(workspace, /Custom domain settings/);
  assert.match(workspace, /renderDomainPanel\(page\)/);
  assert.match(workspace, /renderDomainPanel\(shopPage\)/);
  assert.match(workspace, /Refresh status/);
  assert.match(workspace, /Disconnect/);
  assert.match(workspace, /domain\.dnsStatus/);
});

test("Store Page canonical URLs require an active hostname, verified DNS and the published home route", () => {
  assert.ok(publicApi.includes("JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 AND r.is_published=1 LEFT JOIN page_domains d ON d.page_id=p.id AND d.organization_id=p.organization_id AND d.status='active' AND d.ssl_status='active' AND d.dns_status='verified' WHERE p.slug=? COLLATE NOCASE AND p.page_type='store' AND p.status='published'"));
});


test("custom-domain create and refresh writes recheck the current organization role", () => {
  assert.ok(domainService.includes("membershipRole: membership.role"));
  assert.ok(api.includes("INSERT INTO page_domains") && api.includes("organization_memberships"));
  assert.ok(api.includes("UPDATE page_domains SET status=") && api.includes("AND role=?"));
  assert.ok(api.includes("INSERT INTO page_domain_events") && api.includes("m.role=?"));
  assert.ok(api.includes("Your organization access changed. Refresh and try again."));
});

test("custom-domain removal revalidates access before Cloudflare deletion and persists confirmed completion", () => {
  assert.ok(api.includes("currentMembership.role !== membershipRole"));
  assert.ok(api.includes('hasOrganizationCapability(currentMembership.role, "domains.manage")'));
  assert.ok(api.includes("await deleteCloudflareHostname(credentials, domain.cloudflare_hostname_id)"));
  assert.ok(api.includes("cloudflare_hostname_id=? AND status<>'removed'"));
  assert.ok(api.includes("Cloudflare deletion has succeeded. Persisting that result is completion"));
});
