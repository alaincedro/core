import { createFileRoute } from "@tanstack/react-router";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import {
  consumeRateLimit,
  db,
  getOrganizationMembership,
  json,
  readJson,
  readOrganizationRequest,
  withSameOriginUser,
  withSignedInUser,
} from "@/lib/accounts.server";
import { isValidPageSlug, normalizePageSlug, PAGE_TYPES, type PageType } from "@/lib/pages";
import { createPageTemplate, defaultPageTemplateForType, isPageTemplateId, PAGE_TEMPLATES, parsePageContent } from "@/lib/pages-content";

const validOrganizationId = (value: string) => /^org_[a-zA-Z0-9]{8,80}$/.test(value);
const validPageId = (value: string) => /^page_[a-f0-9-]{32,36}$/i.test(value);
const hasOnlyKeys = (value: Record<string, unknown>, allowed: readonly string[]) =>
  Object.keys(value).every(key => allowed.includes(key));

type PageRow = {
  id:string; name:string; slug:string; page_type:PageType;
  status:"draft"|"published"|"archived"|"suspended";
  is_discoverable:number; version:number; created_at:string; updated_at:string;
  content_json:string;
  seo_title:string;
  seo_description:string;
};

export const Route = createFileRoute("/api/pages")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            if (!(await consumeRateLimit(request, "pages-read", 100))) return json({ error: "Too many requests. Try again later." }, 429);
            const params = new URL(request.url).searchParams;
            if (params.size !== 1 || !params.has("organizationId")) return json({ error: "Choose a valid workspace." }, 400);
            const organizationId = params.get("organizationId") || "";
            if (!validOrganizationId(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.read")) return json({ error: "You do not have permission to view Pages in this workspace." }, 403);
            const result = await db().prepare(
              "SELECT p.id,p.name,p.slug,p.page_type,p.status,p.is_discoverable,p.version,p.created_at,p.updated_at,COALESCE(r.content_json,'{}') AS content_json,COALESCE(r.seo_title,'') AS seo_title,COALESCE(r.seo_description,'') AS seo_description FROM pages p LEFT JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 WHERE p.organization_id=? ORDER BY p.updated_at DESC LIMIT 100",
            ).bind(organizationId).all<PageRow>();
            return json({ pages: result.results || [], canManage: hasOrganizationCapability(membership.role, "pages.manage") });
          });
        } catch { return json({ error: "Pages could not be loaded." }, 503); }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            if (!(await consumeRateLimit(request, "pages-create", 20))) return json({ error: "Too many requests. Try again later." }, 429);
            const { body, organizationId } = await readOrganizationRequest(request, 4_000);
            if (!body || !hasOnlyKeys(body, ["organizationId","name","slug","pageType","templateId"])) return json({ error: "Choose a valid Page." }, 400);
            const name = typeof body.name === "string" ? body.name.trim() : "";
            const pageType = typeof body.pageType === "string" ? body.pageType as PageType : "business";
            const slug = normalizePageSlug(typeof body.slug === "string" && body.slug.trim() ? body.slug : name);
            const templateId = body.templateId === undefined ? defaultPageTemplateForType(pageType) : body.templateId;
            if (!validOrganizationId(organizationId) || name.length < 2 || name.length > 120 ||
              ("pageType" in body && (typeof body.pageType !== "string" || !PAGE_TYPES.includes(pageType))) ||
              ("slug" in body && typeof body.slug !== "string") ||
              !PAGE_TYPES.includes(pageType) || !isValidPageSlug(slug) || !isPageTemplateId(templateId) ||
              !PAGE_TEMPLATES.some(template=>template.id===templateId && template.pageTypes.includes(pageType as "business"|"personal"|"portfolio"|"booking"|"landing"|"organization"))) {
              return json({ error: "Enter a page name and a valid, available CORE username." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.manage")) return json({ error: "Only workspace owners and admins can create Pages." }, 403);
            const pageId = "page_" + crypto.randomUUID().replace(/-/g, "");
            const routeId = "proute_" + crypto.randomUUID().replace(/-/g, "");
            const initialContent = JSON.stringify(createPageTemplate(templateId));
            try {
              const results = await db().batch([
                db().prepare(
                  "INSERT INTO pages (id,organization_id,created_by,name,slug,page_type,status,is_discoverable,content_json,theme_json,settings_json,schema_version,version) SELECT ?,?,?,?,?,?,'draft',0,'{}','{}','{}',1,1 WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                ).bind(pageId, organizationId, user.id, name, slug, pageType, organizationId, user.id, membership.role),
                db().prepare(
                  "INSERT INTO page_routes (id,page_id,path,title,content_json,is_home,is_published) SELECT ?,?,'/',?,?,1,0 WHERE EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND m.user_id=? AND m.role=?)",
                ).bind(routeId, pageId, name, initialContent, pageId, organizationId, user.id, membership.role),
              ]);
              if (!(results[0]?.meta?.changes)) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
            } catch {
              return json({ error: pageType === "store" ? "This workspace already has a Store Page or the username is taken." : "That username is already in use. Choose another." }, 409);
            }
            return json({ page: { id: pageId, name, slug, page_type: pageType, status: "draft", is_discoverable: 0, version: 1, content_json: initialContent } }, 201);
          });
        } catch { return json({ error: "The Page could not be created." }, 503); }
      },
      PATCH: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            if (!(await consumeRateLimit(request, "pages-update", 20))) return json({ error: "Too many requests. Try again later." }, 429);
            const body = await readJson(request, 50_000);
            if (!body || !hasOnlyKeys(body, ["organizationId","pageId","name","slug","content","seoTitle","seoDescription"]) ||
              !("name" in body || "slug" in body || "content" in body || "seoTitle" in body || "seoDescription" in body)) return json({ error: "Choose a valid Page update." }, 400);
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            const name = typeof body.name === "string" ? body.name.trim() : "";
            const requestedSlug = typeof body.slug === "string" ? body.slug.trim() : "";
            const hasContent = body.content !== undefined;
            const content = hasContent ? parsePageContent(body.content) : null;
            const hasSeoTitle = "seoTitle" in body;
            const hasSeoDescription = "seoDescription" in body;
            const seoTitle = typeof body.seoTitle === "string" ? body.seoTitle.trim() : "";
            const seoDescription = typeof body.seoDescription === "string" ? body.seoDescription.trim() : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId) ||
              (name && (name.length < 2 || name.length > 120)) ||
              ("name" in body && !name) || ("slug" in body && !requestedSlug) ||
              (hasSeoTitle && (typeof body.seoTitle !== "string" || body.seoTitle.length > 120)) ||
              (hasSeoDescription && (typeof body.seoDescription !== "string" || body.seoDescription.length > 300))) return json({ error: "Choose a valid Page update." }, 400);
            if (hasContent && !content) return json({ error: "Page content is invalid. Review the section fields and try again." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.manage")) return json({ error: "Only workspace owners and admins can edit Pages." }, 403);
            const page = await db().prepare(
              "SELECT p.id,p.name,p.slug,p.page_type,p.status,COALESCE(r.seo_title,'') AS seo_title,COALESCE(r.seo_description,'') AS seo_description FROM pages p LEFT JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 WHERE p.id=? AND p.organization_id=?",
            ).bind(pageId, organizationId).first<{id:string;name:string;slug:string;page_type:PageType;status:string;seo_title:string;seo_description:string}>();
            if (!page) return json({ error: "Page not found." }, 404);
            const nextName = name || page.name;
            const nextSlug = requestedSlug ? normalizePageSlug(requestedSlug) : page.slug;
            const nextSeoTitle = hasSeoTitle ? seoTitle : page.seo_title;
            const nextSeoDescription = hasSeoDescription ? seoDescription : page.seo_description;
            if (nextName !== page.name && page.status !== "draft") return json({ error: "Unpublish this Page before changing its name." }, 409);
            if (!isValidPageSlug(nextSlug)) return json({ error: "Use 3–30 lowercase letters, numbers and single hyphens for the Page username." }, 400);
            if (nextSlug !== page.slug && page.status !== "draft") return json({ error: "Unpublish this Page before changing its username. Published URL redirects will be managed by Pages." }, 409);
            if (hasContent && page.status !== "draft") return json({ error: "Unpublish this Page before editing its content." }, 409);
            if ((hasSeoTitle || hasSeoDescription) && page.status !== "draft") return json({ error: "Unpublish this Page before changing its search appearance." }, 409);
            if (nextName === page.name && nextSlug === page.slug && nextSeoTitle === page.seo_title && nextSeoDescription === page.seo_description && !content) {
              return json({ updated: true, page: { ...page, name: nextName, slug: nextSlug } });
            }
            try {
              const statements = [
                db().prepare(
                  "UPDATE pages SET name=?,slug=?,updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
                ).bind(nextName, nextSlug, pageId, organizationId, organizationId, user.id, membership.role),
                db().prepare(
                  "UPDATE page_routes SET title=?,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND m.user_id=? AND m.role=?)",
                ).bind(nextName, pageId, pageId, organizationId, user.id, membership.role),
              ];
              if (content) statements.push(db().prepare(
                "UPDATE page_routes SET content_json=?,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND m.user_id=? AND m.role=?)",
              ).bind(JSON.stringify(content), pageId, pageId, organizationId, user.id, membership.role));
              if (hasSeoTitle || hasSeoDescription) statements.push(db().prepare(
                "UPDATE page_routes SET seo_title=?,seo_description=?,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND m.user_id=? AND m.role=?)",
              ).bind(nextSeoTitle, nextSeoDescription, pageId, pageId, organizationId, user.id, membership.role));
              if (page.page_type === "store" && nextSlug !== page.slug) {
                statements.push(db().prepare(
                  "INSERT INTO commerce_storefronts (organization_id,slug) SELECT ?,? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) ON CONFLICT(organization_id) DO UPDATE SET slug=excluded.slug,updated_at=datetime('now')",
                ).bind(organizationId, nextSlug, organizationId, user.id, membership.role));
              }
              const results = await db().batch(statements);
              if (!(results[0]?.meta?.changes)) {
                const currentRole = await getOrganizationMembership(organizationId, user.id);
                if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "pages.manage")) {
                  return json({ error: "Your organization access changed. Refresh and try again." }, 403);
                }
                return json({ error: "The Page changed before it could be updated. Refresh and try again." }, 409);
              }
            } catch { return json({ error: "That username is already in use. Choose another." }, 409); }
            return json({ updated: true, page: { ...page, name: nextName, slug: nextSlug, seo_title: nextSeoTitle, seo_description: nextSeoDescription, content_json: content ? JSON.stringify(content) : undefined } });
          });
        } catch { return json({ error: "The Page could not be updated." }, 503); }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            if (!(await consumeRateLimit(request, "pages-archive", 20))) return json({ error: "Too many requests. Try again later." }, 429);
            const body = await readJson(request, 2_000);
            if (!body || !hasOnlyKeys(body, ["organizationId","pageId"])) return json({ error: "Choose a valid Page." }, 400);
            const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
            const pageId = typeof body.pageId === "string" ? body.pageId : "";
            if (!validOrganizationId(organizationId) || !validPageId(pageId)) return json({ error: "Choose a valid Page." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "pages.manage")) return json({ error: "Only workspace owners and admins can archive Pages." }, 403);
            const page = await db().prepare(
              "SELECT id,page_type,status,version FROM pages WHERE id=? AND organization_id=?",
            ).bind(pageId, organizationId).first<{id:string;page_type:PageType;status:string;version:number}>();
            if (!page) return json({ error: "Page not found." }, 404);
            if (page.status === "archived") return json({ error: "This Page is already archived." }, 409);
            const nextVersion = page.version + 1;
            const auditId = "paudit_" + crypto.randomUUID().replace(/-/g, "");
            const statements = [
              db().prepare(
                "UPDATE pages SET status='archived',is_discoverable=0,published_at=NULL,updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND version=? AND status=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(pageId, organizationId, page.version, page.status, organizationId, user.id, membership.role),
              db().prepare(
                "UPDATE page_routes SET is_published=0,updated_at=datetime('now') WHERE page_id=? AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND p.status='archived' AND p.version=? AND m.user_id=? AND m.role=?)",
              ).bind(pageId, pageId, organizationId, nextVersion, user.id, membership.role),
              db().prepare(
                "UPDATE page_publications SET is_current=0 WHERE page_id=? AND is_current=1 AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND p.status='archived' AND p.version=? AND m.user_id=? AND m.role=?)",
              ).bind(pageId, pageId, organizationId, nextVersion, user.id, membership.role),
              db().prepare(
                "INSERT INTO page_audit_events (id,organization_id,page_id,actor_user_id,event_type,metadata_json,occurred_at) SELECT ?,?,?,?,'archived','{}',unixepoch() WHERE EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND p.status='archived' AND p.version=? AND m.user_id=? AND m.role=?)",
              ).bind(auditId, organizationId, pageId, user.id, pageId, organizationId, nextVersion, user.id, membership.role),
            ];
            if (page.page_type === "store") statements.push(
              db().prepare("DELETE FROM commerce_storefronts WHERE organization_id=? AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND p.status='archived' AND p.version=? AND m.user_id=? AND m.role=?)").bind(organizationId, pageId, organizationId, nextVersion, user.id, membership.role),
            );
            const results = await db().batch(statements);
            if (!(results[0]?.meta?.changes)) return json({ error: "The Page changed before it could be archived. Refresh and try again." }, 409);
            return json({ archived: true });
          });
        } catch { return json({ error: "The Page could not be archived." }, 503); }
      },
    },
  },
});
