import { createFileRoute } from "@tanstack/react-router";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import {
  consumeRateLimit,
  db,
  getOrganizationMembership,
  json,
  readJson,
  withSameOriginUser,
  withSignedInUser,
} from "@/lib/accounts.server";
import { hasPublishablePageContent, parsePageContent } from "@/lib/pages-content";

const validOrganizationId = (value: string) => /^org_[a-zA-Z0-9]{8,80}$/.test(value);
const validPageId = (value: string) => /^page_[a-f0-9-]{32,36}$/i.test(value);
const validPublicationId = (value: string) => /^pub_[a-f0-9]{32}$/i.test(value);
const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every(key => allowed.includes(key));

type HistoryRow = {
  id: string;
  page_version: number;
  name: string;
  slug: string;
  seo_title: string;
  seo_description: string;
  published_at: string;
  is_current: number;
};
type PageRow = {
  id: string;
  name: string;
  slug: string;
  page_type: string;
  status: string;
  version: number;
};


export const Route = createFileRoute("/api/pages/history")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async user => {
            if (!(await consumeRateLimit(request, "pages-history-read", 100))) {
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
            if (!membership || !hasOrganizationCapability(membership.role, "pages.manage")) {
              return json({ error: "You cannot view this Page's publication history." }, 403);
            }
            const page = await db().prepare(
              "SELECT id FROM pages WHERE id=? AND organization_id=? AND page_type<>'store'",
            ).bind(pageId, organizationId).first<{ id: string }>();
            if (!page) return json({ error: "Page not found." }, 404);
            const result = await db().prepare(
              "SELECT id,page_version,name,slug,seo_title,seo_description,published_at,is_current FROM page_publications WHERE page_id=? AND organization_id=? ORDER BY page_version DESC LIMIT 20",
            ).bind(pageId, organizationId).all<HistoryRow>();
            return json({ publications: result.results || [] });
          });
        } catch {
          return json({ error: "Publication history could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async user => {
            if (!(await consumeRateLimit(request, "pages-history-restore", 20))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 4_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId", "publicationId"])) {
              return json({ error: "Choose a valid Page version to restore." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            const publicationId = typeof body.publicationId === "string" ? body.publicationId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId) || !validPublicationId(publicationId)) {
              return json({ error: "Choose a valid Page version to restore." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.manage")) {
              return json({ error: "Only workspace owners and admins can restore Page versions." }, 403);
            }
            const page = await db().prepare(
              "SELECT id,name,slug,page_type,status,version FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<PageRow>();
            if (!page) return json({ error: "Page not found." }, 404);
            if (page.page_type === "store") return json({ error: "Store Page versions are managed by Commerce." }, 409);
            if (page.status !== "draft" && page.status !== "published") {
              return json({ error: "This Page cannot be restored." }, 409);
            }

            const previous = await db().prepare(
              "SELECT id,page_version,content_json,seo_title,seo_description,is_current FROM page_publications WHERE id=? AND page_id=? AND organization_id=?",
            ).bind(publicationId, pageId, organizationId).first<{
              id: string;
              page_version: number;
              content_json: string;
              seo_title: string;
              seo_description: string;
              is_current: number;
            }>();
            if (!previous) return json({ error: "Publication not found." }, 404);
            if (previous.is_current && page.status === "published") {
              return json({ error: "This version is already live." }, 409);
            }
            const content = parsePageContent(previous.content_json);
            if (!content || !hasPublishablePageContent(content)) {
              return json({ error: "This saved version cannot be restored." }, 409);
            }

            const database = db();
            const publicationIdNext = "pub_" + crypto.randomUUID().replace(/-/g, "");
            const auditId = "paudit_" + crypto.randomUUID().replace(/-/g, "");
            const nextVersion = page.version + 1;
            const results = await database.batch([
              database.prepare(
                "UPDATE pages SET status='published',is_discoverable=0,published_at=COALESCE(published_at,datetime('now')),updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND status IN ('draft','published') AND version=? AND page_type<>'store' AND EXISTS (SELECT 1 FROM page_publications old WHERE old.id=? AND old.page_id=? AND old.organization_id=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(pageId, organizationId, page.version, publicationId, pageId, organizationId, organizationId, user.id, membership.role),
              database.prepare(
                "UPDATE page_publications SET is_current=0 WHERE page_id=? AND organization_id=? AND is_current=1 AND EXISTS (SELECT 1 FROM pages p WHERE p.id=? AND p.organization_id=? AND p.status='published' AND p.version=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(pageId, organizationId, pageId, organizationId, nextVersion, organizationId, user.id, membership.role),
              database.prepare(
                "INSERT INTO page_publications (id,organization_id,page_id,page_version,slug,page_type,name,seo_title,seo_description,content_json,published_by,is_current) SELECT ?,p.organization_id,p.id,p.version,p.slug,p.page_type,p.name,?,?,old.content_json,?,1 FROM pages p JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 JOIN page_publications old ON old.id=? AND old.page_id=p.id AND old.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND p.status='published' AND p.version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=p.organization_id AND user_id=? AND role=?)",
              ).bind(publicationIdNext, previous.seo_title, previous.seo_description, user.id, publicationId, pageId, organizationId, nextVersion, user.id, membership.role),
              database.prepare(
                "UPDATE page_routes SET content_json=(SELECT content_json FROM page_publications WHERE id=? AND page_id=? AND organization_id=?),seo_title=?,seo_description=?,is_published=1,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM page_publications s WHERE s.id=? AND s.page_id=? AND s.organization_id=? AND s.is_current=1 AND s.page_version=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(publicationIdNext, pageId, organizationId, previous.seo_title, previous.seo_description, pageId, publicationIdNext, pageId, organizationId, nextVersion, organizationId, user.id, membership.role),
              database.prepare(
                "INSERT INTO page_audit_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) SELECT ?,?,?,?,'published',?,unixepoch() WHERE EXISTS (SELECT 1 FROM page_publications s WHERE s.id=? AND s.page_id=? AND s.organization_id=? AND s.is_current=1) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(auditId, organizationId, pageId, user.id, JSON.stringify({ restoredFromVersion: previous.page_version, publicationId: publicationIdNext, version: nextVersion }), publicationIdNext, pageId, organizationId, organizationId, user.id, membership.role),
            ]);
            if (!(results[0]?.meta?.changes)) {
              return json({ error: "The Page changed before this version could be restored. Refresh and try again." }, 409);
            }
            return json({
              restored: true,
              page: { id: pageId, name: page.name, slug: page.slug, status: "published", version: nextVersion, url: "/" + page.slug },
            });
          });
        } catch {
          return json({ error: "The Page version could not be restored." }, 503);
        }
      },
    },
  },
});
