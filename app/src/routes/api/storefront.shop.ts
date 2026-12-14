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
            const row = await db().prepare("SELECT slug,updated_at FROM commerce_storefronts WHERE organization_id=?").bind(organizationId).first<{slug:string;updated_at:string}>();
            return json({ storefront: row ? { slug: row.slug, url: "/" + row.slug, updatedAt: row.updated_at } : null });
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
            try {
              await db().prepare("INSERT INTO commerce_storefronts (organization_id,slug) VALUES (?,?) ON CONFLICT(organization_id) DO UPDATE SET slug=excluded.slug,updated_at=datetime('now')").bind(organizationId, slug).run();
            } catch { return json({ error: "That shop address is already in use. Choose another username." }, 409); }
            return json({ storefront: { slug, url: "/" + slug } });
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
            if (!membership || membership.role !== "owner") return json({ error: "Only the workspace owner can remove the public shop address." }, 403);
            await db().prepare("DELETE FROM commerce_storefronts WHERE organization_id=?").bind(organizationId).run();
            return json({ removed: true });
          });
        } catch { return json({ error: "The shop address could not be removed." }, 503); }
      },
    },
  },
});
