import { createFileRoute } from "@tanstack/react-router";
import { db, getOrganizationMembership, json, readJson, withSameOriginUser, withSignedInUser } from "@/lib/accounts.server";
import { isValidPageSlug, normalizePageSlug } from "@/lib/pages";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";

export const Route = createFileRoute("/api/storefront/shop")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            const organizationId = new URL(request.url).searchParams.get("organizationId") || "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!hasOrganizationCapability(membership?.role, "shop.manage")) return json({ error: "Only workspace owners and admins can manage the shop address." }, 403);
            const row = await db().prepare(
              "SELECT slug,updated_at,status,is_discoverable FROM pages WHERE organization_id=? AND page_type='store'",
            ).bind(organizationId).first<{slug:string;updated_at:string;status:string;is_discoverable:number}>();
            if (row) return json({ storefront: { slug: row.slug, url: "/" + row.slug, updatedAt: row.updated_at, published: row.status === "published", discoverable: Boolean(row.is_discoverable) } });
            // Temporary read fallback protects a partially migrated workspace.
            const legacy = await db().prepare("SELECT slug,updated_at FROM commerce_storefronts WHERE organization_id=?")
              .bind(organizationId).first<{slug:string;updated_at:string}>();
            return json({ storefront: legacy ? { slug: legacy.slug, url: "/" + legacy.slug, updatedAt: legacy.updated_at, published: true, discoverable: true } : null });
          });
        } catch { return json({ error: "Shop settings could not be loaded." }, 503); }
      },
      PUT: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 2_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const slug = typeof body?.slug === "string" ? normalizePageSlug(body.slug) : "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            if (!isValidPageSlug(slug)) return json({ error: "Use 3–30 characters: lowercase letters, numbers and single hyphens. Avoid reserved addresses." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "shop.manage")) return json({ error: "Only workspace owners and admins can change the shop address." }, 403);
            const database = db();
            const existing = await database.prepare(
              "SELECT id FROM pages WHERE organization_id=? AND page_type='store'",
            ).bind(organizationId).first<{id:string}>();
            const pageId = existing?.id || "page_" + crypto.randomUUID().replace(/-/g, "");
            const routeId = "proute_" + crypto.randomUUID().replace(/-/g, "");
            const statements = existing ? [
              database.prepare(
                "UPDATE pages SET slug=?,status='published',is_discoverable=1,published_at=COALESCE(published_at,datetime('now')),updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND page_type='store' AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
              ).bind(slug, pageId, organizationId, organizationId, user.id, membership.role),
            ] : [
              database.prepare(
                "INSERT INTO pages (id,organization_id,created_by,name,slug,page_type,status,is_discoverable,content_json,theme_json,settings_json,schema_version,version,published_at) SELECT ?,o.id,?,o.name,?,'store','published',1,'{}','{}','{}',1,1,datetime('now') FROM organizations o WHERE o.id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=o.id AND user_id=? AND role=?)",
              ).bind(pageId, user.id, slug, organizationId, user.id, membership.role),
            ];
            statements.push(
              database.prepare(
                "INSERT OR IGNORE INTO page_routes (id,page_id,path,title,content_json,is_home,is_published) SELECT ?,p.id,'/',p.name,'{}',1,1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND m.user_id=? AND m.role=?",
              ).bind(routeId, pageId, user.id, membership.role),
              database.prepare(
                "UPDATE page_routes SET is_published=1,updated_at=datetime('now') WHERE page_id=? AND is_home=1 AND EXISTS (SELECT 1 FROM pages p JOIN organization_memberships m ON m.organization_id=p.organization_id WHERE p.id=? AND p.organization_id=? AND m.user_id=? AND m.role=?)",
              ).bind(pageId, pageId, organizationId, user.id, membership.role),
              // Keep the old table mirrored during the rollback/compatibility window.
              database.prepare(
                "INSERT INTO commerce_storefronts (organization_id,slug) SELECT ?,? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) ON CONFLICT(organization_id) DO UPDATE SET slug=excluded.slug,updated_at=datetime('now')",
              ).bind(organizationId, slug, organizationId, user.id, membership.role),
            );
            try {
              const results = await database.batch(statements);
              if (!results[0]?.meta?.changes) {
                const currentRole = await getOrganizationMembership(organizationId, user.id);
                if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "shop.manage")) {
                  return json({ error: "Your organization access changed. Refresh and try again." }, 403);
                }
                return json({ error: "The shop page could not be saved. Refresh and try again." }, 409);
              }
            } catch { return json({ error: "That shop address is already in use. Choose another username." }, 409); }
            return json({ storefront: { slug, url: "/" + slug, published: true, discoverable: true } });
          });
        } catch { return json({ error: "The shop address could not be saved." }, 503); }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 1_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "shop.unpublish")) return json({ error: "Only the workspace owner can unpublish the public shop page." }, 403);
            const database = db();
            const results = await database.batch([
              database.prepare("UPDATE pages SET status='draft',is_discoverable=0,published_at=NULL,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND page_type='store' AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)").bind(organizationId, organizationId, user.id, membership.role),
              database.prepare("UPDATE page_routes SET is_published=0,updated_at=datetime('now') WHERE page_id IN (SELECT id FROM pages WHERE organization_id=? AND page_type='store') AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)").bind(organizationId, organizationId, user.id, membership.role),
              database.prepare("DELETE FROM commerce_storefronts WHERE organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)").bind(organizationId, organizationId, user.id, membership.role),
            ]);
            if (!results[0]?.meta?.changes) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "shop.unpublish")) return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              // A missing Store Page is an idempotent unpublish; all statements remain membership-guarded.

            }
            return json({ removed: true, unpublished: true });
          });
        } catch { return json({ error: "The shop page could not be unpublished." }, 503); }
      },
    },
  },
});
