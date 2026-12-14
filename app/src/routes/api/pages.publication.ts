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
import { parsePageContent } from "@/lib/pages-content";

const validOrganizationId = (value: string) => /^org_[a-zA-Z0-9]{8,80}$/.test(value);
const validPageId = (value: string) => /^page_[a-f0-9-]{32,36}$/i.test(value);
const validPublicationId = (value: string) => /^pub_[a-f0-9]{32}$/i.test(value);
const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every(key => allowed.includes(key));

type PageRow = {
  id: string;
  name: string;
  slug: string;
  page_type: string;
  status: string;
  version: number;
  content_json: string;
};
type PublicationRow = {
  id: string;
  version: number;
  name: string;
  slug: string;
  created_at: string;
};

export const Route = createFileRoute("/api/pages/publication")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async user => {
            if (!(await consumeRateLimit(request, "pages-publication-history", 100))) {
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
              return json({ error: "You cannot manage this Page." }, 403);
            }
            const page = await db().prepare(
              "SELECT id FROM pages WHERE id=? AND organization_id=? AND page_type<>'store'",
            ).bind(pageId, organizationId).first<{ id: string }>();
            if (!page) return json({ error: "Page not found." }, 404);
            const result = await db().prepare(
              "SELECT id,version,name,slug,created_at FROM page_publications WHERE page_id=? AND organization_id=? ORDER BY version DESC LIMIT 20",
            ).bind(pageId, organizationId).all<PublicationRow>();
            return json({ publications: result.results || [] });
          });
        } catch {
          return json({ error: "Publication history could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async user => {
            if (!(await consumeRateLimit(request, "pages-publication-write", 20))) {
              return json({ error: "Too many requests. Try again later." }, 429);
            }
            const body = await readJson(request, 4_000);
            if (!body || !hasOnlyKeys(body, ["organizationId", "pageId", "action", "publicationId"])) {
              return json({ error: "Choose a valid publication action." }, 400);
            }
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            const action = body.action;
            const publicationId = typeof body.publicationId === "string" ? body.publicationId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId) ||
              !["publish", "unpublish", "restore"].includes(String(action)) ||
              (action === "restore" && !validPublicationId(publicationId)) ||
              (action !== "restore" && "publicationId" in body)) {
              return json({ error: "Choose a valid publication action." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) {
              return json({ error: "Only workspace owners and admins can publish Pages." }, 403);
            }
            const page = await db().prepare(
              "SELECT p.id,p.name,p.slug,p.page_type,p.status,p.version,r.content_json FROM pages p JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 WHERE p.id=? AND p.organization_id=?",
            ).bind(pageId, organizationId).first<PageRow>();
            if (!page || page.page_type === "store") return json({ error: "Page not found." }, 404);
            if (page.status === "archived" || page.status === "suspended") {
              return json({ error: "This Page cannot be published." }, 409);
            }

            const database = db();
            if (action === "unpublish") {
              if (page.status !== "published") return json({ error: "This Page is not currently published." }, 409);
              await database.batch([
                database.prepare(
                  "UPDATE pages SET status='draft',is_discoverable=0,published_at=NULL,current_publication_id=NULL,updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND status='published' AND page_type<>'store'",
                ).bind(pageId, organizationId),
                database.prepare(
                  "UPDATE page_routes SET is_published=0,updated_at=datetime('now') WHERE page_id=? AND is_home=1",
                ).bind(pageId),
                database.prepare(
                  "INSERT INTO page_publication_events (id,page_id,organization_id,actor_user_id,event_type,publication_id) VALUES (?,?,?,?, 'unpublished',NULL)",
                ).bind("pevent_" + crypto.randomUUID().replace(/-/g, ""), pageId, organizationId, user.id),
              ]);
              return json({ unpublished: true, status: "draft" });
            }

            let content = parsePageContent(page.content_json);
            if (action === "restore") {
              const previous = await database.prepare(
                "SELECT content_json FROM page_publications WHERE id=? AND page_id=? AND organization_id=?",
              ).bind(publicationId, pageId, organizationId).first<{ content_json: string }>();
              if (!previous) return json({ error: "Publication not found." }, 404);
              content = parsePageContent(previous.content_json);
            }
            if (!content || content.sections.length === 0) {
              return json({ error: "Add at least one valid section before publishing this Page." }, 400);
            }

            const nextVersion = page.version + 1;
            const nextPublicationId = "pub_" + crypto.randomUUID().replace(/-/g, "");
            const eventId = "pevent_" + crypto.randomUUID().replace(/-/g, "");
            const contentJson = JSON.stringify(content);
            await database.batch([
              database.prepare(
                "INSERT INTO page_publications (id,page_id,organization_id,version,name,slug,page_type,content_json,published_by) VALUES (?,?,?,?,?,?,?,?,?)",
              ).bind(nextPublicationId, pageId, organizationId, nextVersion, page.name, page.slug, page.page_type, contentJson, user.id),
              database.prepare(
                "UPDATE page_routes SET content_json=?,is_published=1,updated_at=datetime('now') WHERE page_id=? AND is_home=1",
              ).bind(contentJson, pageId),
              database.prepare(
                "UPDATE pages SET status='published',current_publication_id=?,published_at=COALESCE(published_at,datetime('now')),updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND page_type<>'store'",
              ).bind(nextPublicationId, pageId, organizationId),
              database.prepare(
                "INSERT INTO page_publication_events (id,page_id,organization_id,actor_user_id,event_type,publication_id) VALUES (?,?,?,?,?,?)",
              ).bind(eventId, pageId, organizationId, user.id, action === "restore" ? "restored" : "published", nextPublicationId),
            ]);
            return json({
              published: true,
              restored: action === "restore",
              publication: { id: nextPublicationId, version: nextVersion },
            });
          });
        } catch {
          return json({ error: "The publication action could not be completed." }, 503);
        }
      },
    },
  },
});
