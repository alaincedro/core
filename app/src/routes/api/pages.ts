import { createFileRoute } from "@tanstack/react-router";
import {
  db,
  getOrganizationMembership,
  json,
  readJson,
  readOrganizationRequest,
  withSameOriginUser,
  withSignedInUser,
} from "@/lib/accounts.server";
import { isValidPageSlug, normalizePageSlug, PAGE_TYPES, type PageType } from "@/lib/pages";

const validOrganizationId = (value: string) => /^org_[a-zA-Z0-9]{8,80}$/.test(value);
const validPageId = (value: string) => /^page_[a-f0-9-]{32,36}$/i.test(value);

type PageRow = {
  id: string;
  name: string;
  slug: string;
  page_type: PageType;
  status: "draft" | "published" | "archived" | "suspended";
  is_discoverable: number;
  version: number;
  created_at: string;
  updated_at: string;
};

export const Route = createFileRoute("/api/pages")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            const organizationId = new URL(request.url).searchParams.get("organizationId") || "";
            if (!validOrganizationId(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership) return json({ error: "You do not have access to this workspace." }, 403);
            const result = await db().prepare(
              "SELECT id,name,slug,page_type,status,is_discoverable,version,created_at,updated_at FROM pages WHERE organization_id=? ORDER BY updated_at DESC",
            ).bind(organizationId).all<PageRow>();
            return json({ pages: result.results || [], canManage: ["owner", "admin"].includes(membership.role) });
          });
        } catch { return json({ error: "Pages could not be loaded." }, 503); }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 4_000);
            const name = typeof body?.name === "string" ? body.name.trim() : "";
            const pageType = typeof body?.pageType === "string" ? body.pageType as PageType : "business";
            const slug = normalizePageSlug(typeof body?.slug === "string" && body.slug.trim() ? body.slug : name);
            if (!validOrganizationId(organizationId) || name.length < 2 || name.length > 120 ||
              !PAGE_TYPES.includes(pageType) || !isValidPageSlug(slug)) {
              return json({ error: "Enter a page name and a valid, available CORE username." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can create Pages." }, 403);
            const pageId = "page_" + crypto.randomUUID().replace(/-/g, "");
            const routeId = "proute_" + crypto.randomUUID().replace(/-/g, "");
            try {
              await db().batch([
                db().prepare(
                  "INSERT INTO pages (id,organization_id,created_by,name,slug,page_type,status,is_discoverable,content_json,theme_json,settings_json,schema_version,version) VALUES (?,?,?,?,?,?,'draft',0,'{}','{}','{}',1,1)",
                ).bind(pageId, organizationId, user.id, name, slug, pageType),
                db().prepare(
                  "INSERT INTO page_routes (id,page_id,path,title,content_json,is_home,is_published) VALUES (?,?,'/',?,'{}',1,0)",
                ).bind(routeId, pageId, name),
              ]);
            } catch {
              return json({ error: pageType === "store" ? "This workspace already has a Store Page or the username is taken." : "That username is already in use. Choose another." }, 409);
            }
            return json({ page: { id: pageId, name, slug, page_type: pageType, status: "draft", is_discoverable: 0, version: 1 } }, 201);
          });
        } catch { return json({ error: "The Page could not be created." }, 503); }
      },
      PATCH: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 4_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body?.pageId === "string" ? body.pageId : "";
            const name = typeof body?.name === "string" ? body.name.trim() : "";
            const requestedSlug = typeof body?.slug === "string" ? body.slug.trim() : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId) ||
              (name && (name.length < 2 || name.length > 120))) return json({ error: "Choose a valid Page update." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can edit Pages." }, 403);
            const page = await db().prepare(
              "SELECT id,name,slug,page_type,status FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{id:string;name:string;slug:string;page_type:PageType;status:string}>();
            if (!page) return json({ error: "Page not found." }, 404);
            const nextName = name || page.name;
            const nextSlug = requestedSlug ? normalizePageSlug(requestedSlug) : page.slug;
            if (!isValidPageSlug(nextSlug)) return json({ error: "Use 3–30 lowercase letters, numbers and single hyphens for the Page username." }, 400);
            if (nextSlug !== page.slug && page.status !== "draft") return json({ error: "Unpublish this Page before changing its username. Published URL redirects will be managed by Pages." }, 409);
            try {
              const statements = [
                db().prepare(
                  "UPDATE pages SET name=?,slug=?,updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=?",
                ).bind(nextName, nextSlug, pageId, organizationId),
                db().prepare(
                  "UPDATE page_routes SET title=?,updated_at=datetime('now') WHERE page_id=? AND is_home=1",
                ).bind(nextName, pageId),
              ];
              if (page.page_type === "store" && nextSlug !== page.slug) {
                statements.push(db().prepare(
                  "INSERT INTO commerce_storefronts (organization_id,slug) VALUES (?,?) ON CONFLICT(organization_id) DO UPDATE SET slug=excluded.slug,updated_at=datetime('now')",
                ).bind(organizationId, nextSlug));
              }
              await db().batch(statements);
            } catch { return json({ error: "That username is already in use. Choose another." }, 409); }
            return json({ updated: true, page: { ...page, name: nextName, slug: nextSlug } });
          });
        } catch { return json({ error: "The Page could not be updated." }, 503); }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 2_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body?.pageId === "string" ? body.pageId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) return json({ error: "Choose a valid Page." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can archive Pages." }, 403);
            const page = await db().prepare(
              "SELECT id,page_type FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{id:string;page_type:PageType}>();
            if (!page) return json({ error: "Page not found." }, 404);
            const statements = [
              db().prepare(
                "UPDATE pages SET status='archived',is_discoverable=0,published_at=NULL,updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=?",
              ).bind(pageId, organizationId),
              db().prepare(
                "UPDATE page_routes SET is_published=0,updated_at=datetime('now') WHERE page_id=?",
              ).bind(pageId),
            ];
            if (page.page_type === "store") statements.push(
              db().prepare("DELETE FROM commerce_storefronts WHERE organization_id=?").bind(organizationId),
            );
            await db().batch(statements);
            return json({ archived: true });
          });
        } catch { return json({ error: "The Page could not be archived." }, 503); }
      },
    },
  },
});
