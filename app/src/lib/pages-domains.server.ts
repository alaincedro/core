import { consumeRateLimit, db, getOrganizationMembership, json, readJson } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { parsePageContent, type PageContent } from "@/lib/pages-content";
import { normalizeCustomHostname } from "@/lib/pages-domains";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
export { normalizeCustomHostname } from "@/lib/pages-domains";

const CLOUDFLARE_API = "https://api.cloudflare.com/client/v4";

export type CloudflareValidationRecord = {
  txt_name: string;
  txt_value: string;
};
export type CloudflareHostnameState = {
  id: string;
  hostname: string;
  status: string;
  ssl?: {
    status?: string;
    validation_records?: CloudflareValidationRecord[];
  };
  ownership_verification?: {
    name?: string;
    type?: string;
    value?: string;
  };
};

export type PageDomainDto = {
  id: string;
  hostname: string;
  status: "pending" | "active" | "failed" | "removed";
  cloudflareStatus: string;
  sslStatus: string;
  dnsStatus: "pending" | "verified";
  cnameTarget: string;
  ownershipTxtRecord: { name: string; value: string } | null;
  certificateTxtRecords: CloudflareValidationRecord[];
  createdAt: string;
  lastCheckedAt: string | null;
};

export type CustomDomainPage =
  | { kind: "pending" }
  | { kind: "unavailable" }
  | { kind: "store"; name: string; slug: string; canonicalUrl: string }
  | {
      kind: "page";
      canonicalUrl: string;
      page: {
        name: string;
        slug: string;
        pageType: string;
        seoTitle: string;
        seoDescription: string;
        content: PageContent;
      };
    };



export async function authorizePageDomainRequest(
  request: Request,
  user: { id: string },
  source: "query" | "body",
  allowedKeys: readonly string[],
  rateLimitKey: string,
  rateLimit: number,
  bodyLimit = 4_000,
): Promise<
  | { response: Response }
  | { organizationId: string; pageId: string; values: Record<string, unknown>; membershipRole: string }
> {
  if (!(await consumeRateLimit(request, rateLimitKey, rateLimit))) {
    return { response: json({ error: "Too many requests. Try again later." }, 429) };
  }
  let values: Record<string, unknown>;
  if (source === "query") {
    const params = new URL(request.url).searchParams;
    if (params.size !== allowedKeys.length || allowedKeys.some(key => !params.has(key))) {
      return { response: json({ error: "Choose a valid Page domain." }, 400) };
    }
    values = Object.fromEntries(params.entries());
  } else {
    const body = await readJson(request, bodyLimit);
    if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some(key => !allowedKeys.includes(key))) {
      return { response: json({ error: "Choose a valid Page domain." }, 400) };
    }
    values = body;
  }
  const organizationId = typeof values.organizationId === "string" ? values.organizationId : "";
  const pageId = typeof values.pageId === "string" ? values.pageId : "";
  if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) ||
    !/^page_[a-f0-9-]{32,36}$/i.test(pageId)) {
    return { response: json({ error: "Choose a valid Page domain." }, 400) };
  }
  const membership = await getOrganizationMembership(organizationId, user.id);
  if (!membership || !hasOrganizationCapability(membership.role, "domains.manage")) {
    return { response: json({ error: "Only workspace owners and admins can manage Page domains." }, 403) };
  }
  return { organizationId, pageId, values, membershipRole: membership.role };
}

function normalizeCnameTarget(value: string | undefined): string | null {
  if (!value) return null;
  const candidate = value.trim().toLowerCase();
  if (!candidate || candidate.length > 253 || /\s/.test(candidate) ||
    candidate.includes("/") || candidate.includes("@") || candidate.includes("?") ||
    candidate.includes("#") || candidate.includes(":") || candidate.includes("*") ||
    candidate.includes("\\")) return null;
  try {
    const hostname = new URL("https://" + candidate).hostname.toLowerCase();
    if (hostname !== candidate || hostname === "crt.rw" || hostname === "core.crt.rw" ||
      !hostname.endsWith(".crt.rw") || hostname.includes(":") ||
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) return null;
    return hostname;
  } catch {
    return null;
  }
}

export function getPagesCloudflareCredentials() {
  const env = bindings();
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim();
  const zoneId = env.CLOUDFLARE_ZONE_ID?.trim();
  if (!apiToken || !zoneId || !/^[a-f0-9]{32}$/i.test(zoneId)) return null;
  return { apiToken, zoneId };
}

export function getPagesCloudflareConfig() {
  const env = bindings();
  const credentials = getPagesCloudflareCredentials();
  const cnameTarget = normalizeCnameTarget(env.PAGES_CNAME_TARGET);
  if (!credentials || !cnameTarget || env.PAGES_SAAS_READY !== "true") return null;
  return { ...credentials, cnameTarget };
}

function parseCloudflareHostnameState(value: unknown): CloudflareHostnameState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || row.id.length < 1 || row.id.length > 128 ||
    typeof row.hostname !== "string" || row.hostname.length > 253 ||
    typeof row.status !== "string" || row.status.length > 80) return null;
  let ssl: CloudflareHostnameState["ssl"];
  if (row.ssl !== undefined && row.ssl !== null) {
    if (typeof row.ssl !== "object" || Array.isArray(row.ssl)) return null;
    const sslRow = row.ssl as Record<string, unknown>;
    if (sslRow.status !== undefined && typeof sslRow.status !== "string") return null;
    const records = Array.isArray(sslRow.validation_records)
      ? sslRow.validation_records.flatMap(record => {
          if (!record || typeof record !== "object" || Array.isArray(record)) return [];
          const item = record as Record<string, unknown>;
          if (typeof item.txt_name !== "string" || typeof item.txt_value !== "string" ||
            item.txt_name.length > 255 || item.txt_value.length > 500) return [];
          return [{ txt_name: item.txt_name, txt_value: item.txt_value }];
        }).slice(0, 4)
      : [];
    ssl = {
      status: typeof sslRow.status === "string" ? sslRow.status.slice(0, 80) : undefined,
      validation_records: records,
    };
  }
  let ownership_verification: CloudflareHostnameState["ownership_verification"];
  if (row.ownership_verification !== undefined && row.ownership_verification !== null) {
    if (typeof row.ownership_verification !== "object" || Array.isArray(row.ownership_verification)) return null;
    const ownership = row.ownership_verification as Record<string, unknown>;
    ownership_verification = {
      name: typeof ownership.name === "string" ? ownership.name.slice(0, 255) : undefined,
      type: typeof ownership.type === "string" ? ownership.type.slice(0, 16) : undefined,
      value: typeof ownership.value === "string" ? ownership.value.slice(0, 500) : undefined,
    };
  }
  return {
    id: row.id,
    hostname: row.hostname.toLowerCase(),
    status: row.status.slice(0, 80),
    ssl,
    ownership_verification,
  };
}

async function cloudflareRequest<T>(
  config: { apiToken: string; zoneId: string },
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(CLOUDFLARE_API + "/zones/" + config.zoneId + "/custom_hostnames" + path, {
    ...init,
    signal: init.signal || AbortSignal.timeout(10_000),
    headers: {
      Authorization: "Bearer " + config.apiToken,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const payload = await response.json() as {
    success?: boolean;
    result?: T;
  };
  if (!response.ok || payload.success !== true || payload.result === undefined || payload.result === null) {
    throw new Error("Cloudflare custom hostname request failed.");
  }
  return payload.result;
}

export async function createCloudflareHostname(
  config: { apiToken: string; zoneId: string; cnameTarget: string },
  hostname: string,
  pageId: string,
): Promise<CloudflareHostnameState> {
  const createdRaw = await cloudflareRequest<unknown>(config, "", {
    method: "POST",
    body: JSON.stringify({
      hostname,
      custom_metadata: { core_page_id: pageId },
      ssl: {
        method: "txt",
        type: "dv",
        bundle_method: "ubiquitous",
        settings: { min_tls_version: "1.2", http2: "on", tls_1_3: "on" },
      },
    }),
  });
  const created = parseCloudflareHostnameState(createdRaw);
  if (!created) throw new Error("Cloudflare returned an invalid hostname record.");
  try {
    const refreshed = parseCloudflareHostnameState(
      await cloudflareRequest<unknown>(config, "/" + encodeURIComponent(created.id)),
    );
    return refreshed || created;
  } catch {
    return created;
  }
}

export async function refreshCloudflareHostname(
  config: { apiToken: string; zoneId: string },
  cloudflareHostnameId: string,
): Promise<CloudflareHostnameState> {
  const result = parseCloudflareHostnameState(
    await cloudflareRequest<unknown>(config, "/" + encodeURIComponent(cloudflareHostnameId)),
  );
  if (!result) throw new Error("Cloudflare returned an invalid hostname record.");
  return result;
}

export async function deleteCloudflareHostname(
  config: { apiToken: string; zoneId: string },
  cloudflareHostnameId: string,
): Promise<void> {
  const response = await fetch(CLOUDFLARE_API + "/zones/" + config.zoneId + "/custom_hostnames/" + encodeURIComponent(cloudflareHostnameId), {
    method: "DELETE",
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: "Bearer " + config.apiToken },
  });
  if (response.status === 404 || response.status === 204) return;
  const payload = await response.json() as { success?: boolean };
  if (!response.ok || payload.success !== true) throw new Error("Cloudflare hostname removal failed.");
}

export async function verifyPageDomainDns(hostname: string, cnameTarget: string): Promise<boolean> {
  try {
    const url = new URL("https://cloudflare-dns.com/dns-query");
    url.searchParams.set("name", hostname);
    url.searchParams.set("type", "CNAME");
    const response = await fetch(url, {
      headers: { Accept: "application/dns-json" },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return false;
    const payload = await response.json() as {
      Answer?: { type?: number; data?: string }[];
    };
    return Array.isArray(payload.Answer) && payload.Answer.some(answer =>
      answer.type === 5 && typeof answer.data === "string" &&
      answer.data.trim().toLowerCase().replace(/\.$/, "") === cnameTarget.toLowerCase(),
    );
  } catch {
    return false;
  }
}

export function getCloudflareHostnameState(state: CloudflareHostnameState) {
  const sslStatus = state.ssl?.status || "pending_validation";
  const cloudflareStatus = state.status || "pending";
  const ownership = state.ownership_verification;
  const records = Array.isArray(state.ssl?.validation_records)
    ? state.ssl.validation_records
        .filter(record => typeof record.txt_name === "string" && typeof record.txt_value === "string")
        .map(record => ({ txt_name: record.txt_name.slice(0, 255), txt_value: record.txt_value.slice(0, 500) }))
        .slice(0, 4)
    : [];
  const failed = ["blocked", "deleted", "pending_blocked", "test_blocked", "test_failed"].includes(cloudflareStatus) || ["timed_out", "validation_timed_out"].includes(sslStatus);
  return {
    status: failed ? "failed" as const : cloudflareStatus === "active" && sslStatus === "active" ? "active" as const : "pending" as const,
    cloudflareStatus: cloudflareStatus.slice(0, 80),
    sslStatus: sslStatus.slice(0, 80),
    ownershipTxtName: typeof ownership?.name === "string" ? ownership.name.slice(0, 255) : null,
    ownershipTxtValue: typeof ownership?.value === "string" ? ownership.value.slice(0, 500) : null,
    certificateRecords: records,
  };
}

export async function resolveCustomDomainPage(hostname: string): Promise<CustomDomainPage | null> {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host === "core.crt.rw" || host === "localhost" || host === "127.0.0.1") return null;
  const row = await db().prepare(
    "SELECT d.status AS domain_status,d.ssl_status,d.dns_status,p.status AS page_status,p.page_type,p.name,p.slug,r.is_published,s.name AS snapshot_name,s.slug AS snapshot_slug,s.page_type AS snapshot_type,s.content_json,s.seo_title,s.seo_description FROM page_domains d JOIN pages p ON p.id=d.page_id AND p.organization_id=d.organization_id LEFT JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 LEFT JOIN page_publications s ON s.page_id=p.id AND s.organization_id=p.organization_id AND s.is_current=1 AND s.page_version=p.version WHERE d.hostname=? COLLATE NOCASE AND d.status<>'removed' LIMIT 1",
  ).bind(host).first<{
    domain_status: string;
    ssl_status: string;
    dns_status: string;
    page_status: string;
    page_type: string;
    name: string;
    slug: string;
    is_published: number | null;
    snapshot_name: string | null;
    snapshot_slug: string | null;
    snapshot_type: string | null;
    content_json: string | null;
    seo_title: string | null;
    seo_description: string | null;
  }>();
  if (!row) return null;
  if (!getPagesCloudflareConfig()) return { kind: "unavailable" };
  if (row.domain_status === "failed") return { kind: "unavailable" };
  if (row.domain_status !== "active" || row.ssl_status !== "active" || row.dns_status !== "verified") return { kind: "pending" };
  if (row.page_status !== "published") return { kind: "unavailable" };
  const canonicalUrl = "https://" + host + "/";
  if (row.page_type === "store") {
    return row.is_published === 1
      ? { kind: "store", name: row.name.slice(0, 120), slug: row.slug, canonicalUrl }
      : { kind: "unavailable" };
  }
  if (!row.snapshot_name || !row.snapshot_slug || !row.content_json ||
    row.snapshot_type !== row.page_type || row.snapshot_slug !== row.slug) return { kind: "unavailable" };
  const content = parsePageContent(row.content_json);
  if (!content) return { kind: "unavailable" };
  return {
    kind: "page",
    canonicalUrl,
    page: {
      name: row.snapshot_name.slice(0, 120),
      slug: row.snapshot_slug,
      pageType: row.snapshot_type,
      seoTitle: (row.seo_title || "").slice(0, 120),
      seoDescription: (row.seo_description || "").slice(0, 300),
      content,
    },
  };
}
