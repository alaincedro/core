import { createFileRoute } from "@tanstack/react-router";
import { db, getOrganizationMembership, json, readJson, withSameOriginUser, withSignedInUser } from "@/lib/accounts.server";

const reserved = new Set(["api", "app", "account", "black", "about", "product", "products", "pricing", "pay", "payment-return", "store", "shops", "resources", "solutions", "robots.txt", "sitemap.xml"]);
const validSlug = (value: string) => value.length >= 3 && value.length <= 30 && /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){1,28}[a-z0-9]$/.test(value) && !reserved.has(value);

export const Route = createFileRoute("/api/storefront/shop")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            const organizationId = new URL(request.url).searchParams.get("organizationId") || "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can manage the shop address." }, 403);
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
            const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
            if (!validSlug(slug)) return json({ error: "Use 3–30 characters: lowercase letters, numbers and single hyphens. Avoid reserved addresses." }, 400);
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can change the shop address." }, 403);
            const database = db();
            const existing = await database.prepare(
              "SELECT id FROM pages WHERE organization_id=? AND page_type='store'",
            ).bind(organizationId).first<{id:string}>();
            const pageId = existing?.id || "page_" + crypto.randomUUID().replace(/-/g, "");
            const routeId = "proute_" + crypto.randomUUID().replace(/-/g, "");
            const statements = existing ? [
              database.prepare(
                "UPDATE pages SET slug=?,status='published',is_discoverable=1,published_at=COALESCE(published_at,datetime('now')),updated_at=datetime('now'),version=version+1 WHERE id=? AND organization_id=? AND page_type='store'",
              ).bind(slug, pageId, organizationId),
            ] : [
              database.prepare(
                "INSERT INTO pages (id,organization_id,created_by,name,slug,page_type,status,is_discoverable,content_json,theme_json,settings_json,schema_version,version,published_at) SELECT ?,o.id,?,o.name,?,'store','published',1,'{"schemaVersion":1,"sections":[]}','{}','{}',1,1,datetime('now') FROM organizations o WHERE o.id=?",
              ).bind(pageId, user.id, slug, organizationId),
            ];
            statements.push(
              database.prepare(
                "INSERT OR IGNORE INTO page_routes (id,page_id,path,title,content_json,is_home,is_published) SELECT ?,p.id,'/',p.name,'{"schemaVersion":1,"sections":[]}',1,1 FROM pages p WHERE p.id=?",
              ).bind(routeId, pageId),
              database.prepare(
                "UPDATE page_routes SET is_published=1,updated_at=datetime('now') WHERE page_id=? AND is_home=1",
              ).bind(pageId),
              // Keep the old table mirrored during the rollback/compatibility window.
              database.prepare(
                "INSERT INTO commerce_storefronts (organization_id,slug) VALUES (?,?) ON CONFLICT(organization_id) DO UPDATE SET slug=excluded.slug,updated_at=datetime('now')",
              ).bind(organizationId, slug),
            );
            try {
              const results = await database.batch(statements);
              if (!results[0]?.meta?.changes) return json({ error: "The shop page could not be saved. Refresh and try again." }, 409);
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
            if (!membership || membership.role !== "owner") return json({ error: "Only the workspace owner can unpublish the public shop page." }, 403);
            const database = db();
            await database.batch([
              database.prepare("UPDATE pages SET status='draft',is_discoverable=0,published_at=NULL,updated_at=datetime('now'),version=version+1 WHERE organization_id=? AND page_type='store'").bind(organizationId),
              database.prepare("UPDATE page_routes SET is_published=0,updated_at=datetime('now') WHERE page_id IN (SELECT id FROM pages WHERE organization_id=? AND page_type='store')").bind(organizationId),
              database.prepare("DELETE FROM commerce_storefronts WHERE organization_id=?").bind(organizationId),
            ]);
            return json({ removed: true, unpublished: true });
          });
        } catch { return json({ error: "The shop page could not be unpublished." }, 503); }
      },
    },
  },
});
