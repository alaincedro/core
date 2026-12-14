import { createFileRoute } from "@tanstack/react-router";
import { db, getOrganizationMembership, json, readJson, requireOrganizationAccess, sameOrigin } from "@/lib/accounts.server";

const reserved = new Set(["api", "app", "account", "black", "about", "product", "products", "pricing", "pay", "payment-return", "store", "resources", "solutions", "robots.txt", "sitemap.xml"]);
const validSlug = (value: string) => /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/.test(value) && !reserved.has(value);

export const Route = createFileRoute("/api/storefront/shop")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const access = await requireOrganizationAccess(request, {
          organizationRequiredMessage: "Choose a valid workspace.",
          notMemberMessage: "You do not have access to this workspace.",
          isValidOrganizationId: (value) => /^org_[a-zA-Z0-9]{8,80}$/.test(value),
        });
        if (access instanceof Response) return access;
        const membership = await getOrganizationMembership(access.organizationId, access.user.id);
        if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can manage the shop address." }, 403);
        const row = await db().prepare("SELECT slug,updated_at FROM commerce_storefronts WHERE organization_id=?").bind(access.organizationId).first<{slug:string;updated_at:string}>();
        return json({ storefront: row ? { slug: row.slug, url: "/" + row.slug, updatedAt: row.updated_at } : null });
      },
      PUT: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const body = await readJson(request, 2_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const slug = typeof body?.slug === "string" ? body.slug.trim().toLowerCase() : "";
          if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId)) return json({ error: "Choose a valid workspace." }, 400);
          if (!validSlug(slug)) return json({ error: "Use 3–30 characters: lowercase letters, numbers and single hyphens. Avoid reserved addresses." }, 400);
          const access = await requireOrganizationAccess(request, {
            organizationRequiredMessage: "Choose a valid workspace.",
            notMemberMessage: "You do not have access to this workspace.",
            isValidOrganizationId: (value) => value === organizationId,
          });
          if (access instanceof Response) return access;
          const membership = await getOrganizationMembership(organizationId, access.user.id);
          if (!membership || !["owner", "admin"].includes(membership.role)) return json({ error: "Only workspace owners and admins can change the shop address." }, 403);
          try {
            await db().prepare(
              "INSERT INTO commerce_storefronts (organization_id,slug) VALUES (?,?) ON CONFLICT(organization_id) DO UPDATE SET slug=excluded.slug,updated_at=datetime('now')",
            ).bind(organizationId, slug).run();
          } catch {
            return json({ error: "That shop address is already in use. Choose another username." }, 409);
          }
          return json({ storefront: { slug, url: "/" + slug } });
        } catch {
          return json({ error: "The shop address could not be saved." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const body = await readJson(request, 1_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const access = await requireOrganizationAccess(request, {
            organizationRequiredMessage: "Choose a valid workspace.",
            notMemberMessage: "You do not have access to this workspace.",
            isValidOrganizationId: (value) => value === organizationId && /^org_[a-zA-Z0-9]{8,80}$/.test(value),
          });
          if (access instanceof Response) return access;
          const membership = await getOrganizationMembership(organizationId, access.user.id);
          if (!membership || membership.role !== "owner") return json({ error: "Only the workspace owner can remove the public shop address." }, 403);
          await db().prepare("DELETE FROM commerce_storefronts WHERE organization_id=?").bind(organizationId).run();
          return json({ removed: true });
        } catch {
          return json({ error: "The shop address could not be removed." }, 503);
        }
      },
    },
  },
});
