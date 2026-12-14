import { createFileRoute } from "@tanstack/react-router";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import {
  consumeRateLimit,
  db,
  getOrganizationMembership,
  json,
  readJson,
  withSameOriginUser,
} from "@/lib/accounts.server";
import { isValidPageSlug } from "@/lib/pages";
import { hasPublishablePageContent, parsePageContent } from "@/lib/pages-content";

const validOrganizationId = (value: string) => /^org_[a-zA-Z0-9]{8,80}$/.test(value);
const validPageId = (value: string) => /^page_[a-f0-9-]{32,36}$/i.test(value);
const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every(key => allowed.includes(key));

type PageForPublication = {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  page_type: string;
  status: string;
  version: number;
  content_json: string;
  seo_title: string;
  seo_description: string;
};


export const Route = createFileRoute("/api/pages/publish")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            if (!(await consumeRateLimit(request, "pages-publish", 20))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 2_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId"])) {
              return json({ error: "Choose a valid Page to publish." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) {
              return json({ error: "Choose a valid Page to publish." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.publish")) {
              return json({ error: "Only workspace owners and admins can publish Pages." }, 403);
            }

            const page = await db().prepare(
              "SELECT p.id,p.organization_id,p.name,p.slug,p.page_type,p.status,p.version,r.content_json,r.seo_title,r.seo_description FROM pages p JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 WHERE p.id=? AND p.organization_id=?",
            ).bind(pageId, organizationId).first<PageForPublication>();
            if (!page) return json({ error: "Page not found." }, 404);
            if (page.page_type === "store") return json({ error: "Publish Store Pages from the Store Page controls." }, 409);
            if (page.status !== "draft") return json({ error: "Only a saved draft can be published. Refresh the Page status and try again." }, 409);
            if (!isValidPageSlug(page.slug)) return json({ error: "Choose a valid CORE username before publishing." }, 400);

            const content = parsePageContent(page.content_json);
            if (!content || !hasPublishablePageContent(content)) {
              return json({ error: "Add at least one section with meaningful content before publishing." }, 400);
            }

            const database = db();
            const publicationId = "pub_" + crypto.randomUUID().replace(/-/g, "");
            const auditId = "paudit_" + crypto.randomUUID().replace(/-/g, "");
            const snapshotVersion = page.version + 1;
            const statements = await database.batch([
              database.prepare(
                "INSERT INTO page_publications (id,organization_id,page_id,page_version,slug,page_type,name,seo_title,seo_description,content_json,published_by,is_current) SELECT ?,p.organization_id,p.id,p.version+1,p.slug,p.page_type,p.name,COALESCE(r.seo_title,''),COALESCE(r.seo_description,''),?,?,1 FROM pages p JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 WHERE p.id=? AND p.organization_id=? AND p.status='draft' AND p.version=? AND p.page_type!='store' AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=p.organization_id AND user_id=? AND role=?)",
              ).bind(publicationId, JSON.stringify(content), user.id, pageId, organizationId, page.version, user.id, membership.role),
              database.prepare(
                "UPDATE pages SET status='published',is_discoverable=0,published_at=datetime('now'),updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND status='draft' AND version=? AND EXISTS (SELECT 1 FROM page_publications s WHERE s.page_id=? AND s.page_version=?+1 AND s.is_current=1) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(pageId, organizationId, page.version, pageId, page.version, organizationId, user.id, membership.role),
              database.prepare(
                "UPDATE page_routes SET is_published=1,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM pages p WHERE p.id=? AND p.organization_id=? AND p.status='published') AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(pageId, pageId, organizationId, organizationId, user.id, membership.role),
              database.prepare(
                "INSERT INTO page_audit_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) SELECT ?,?,?,?,'published',?,unixepoch() WHERE EXISTS (SELECT 1 FROM pages WHERE id=? AND organization_id=? AND status='published' AND version=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(auditId, organizationId, pageId, user.id, JSON.stringify({slug:page.slug,version:snapshotVersion}), pageId, organizationId, snapshotVersion, organizationId, user.id, membership.role),
            ]);
            if (!(statements[1]?.meta?.changes)) {
              return json({ error: "The Page changed before it could be published. Refresh and try again." }, 409);
            }
            return json({ published: true, page: { id: page.id, name: page.name, slug: page.slug, status: "published", version: snapshotVersion, url: "/" + page.slug } });
          });
        } catch {
          return json({ error: "The Page could not be published." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            if (!(await consumeRateLimit(request, "pages-unpublish", 20))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 2_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId"])) {
              return json({ error: "Choose a valid Page to unpublish." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) {
              return json({ error: "Choose a valid Page to unpublish." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.publish")) {
              return json({ error: "Only workspace owners and admins can unpublish Pages." }, 403);
            }
            const page = await db().prepare(
              "SELECT id,version,page_type,status FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{id:string;version:number;page_type:string;status:string}>();
            if (!page) return json({ error: "Page not found." }, 404);
            if (page.page_type === "store") return json({ error: "Manage Store Page publication from the Store Page controls." }, 409);
            if (page.status !== "published") return json({ error: "This Page is not currently published." }, 409);

            const database = db();
            const auditId = "paudit_" + crypto.randomUUID().replace(/-/g, "");
            const nextVersion = page.version + 1;
            const results = await database.batch([
              database.prepare(
                "UPDATE pages SET status='draft',is_discoverable=0,published_at=NULL,updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND status='published' AND version=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(pageId, organizationId, page.version, organizationId, user.id, membership.role),
              database.prepare(
                "UPDATE page_routes SET is_published=0,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM pages p WHERE p.id=? AND p.organization_id=? AND p.status='draft' AND p.version=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=p.organization_id AND user_id=? AND role=?)",
              ).bind(pageId, pageId, organizationId, nextVersion, user.id, membership.role),
              database.prepare(
                "UPDATE page_publications SET is_current=0 WHERE page_id=? AND is_current=1 AND EXISTS (SELECT 1 FROM pages p WHERE p.id=? AND p.organization_id=? AND p.status='draft' AND p.version=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=p.organization_id AND user_id=? AND role=?)",
              ).bind(pageId, pageId, organizationId, nextVersion, user.id, membership.role),
              database.prepare(
                "INSERT INTO page_audit_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) SELECT ?,?,?,?,'unpublished',?,unixepoch() WHERE EXISTS (SELECT 1 FROM pages WHERE id=? AND organization_id=? AND status='draft' AND version=?) AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(auditId, organizationId, pageId, user.id, JSON.stringify({version:page.version}), pageId, organizationId, nextVersion, organizationId, user.id, membership.role),
            ]);
            if (!(results[0]?.meta?.changes)) {
              return json({ error: "The Page changed before it could be unpublished. Refresh and try again." }, 409);
            }
            return json({ unpublished: true, page: { id: page.id, status: "draft", version: nextVersion } });
          });
        } catch {
          return json({ error: "The Page could not be unpublished." }, 503);
        }
      },
    },
  },
});
