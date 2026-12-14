import { createFileRoute } from "@tanstack/react-router";
import { db, json } from "@/lib/accounts.server";

type PublicProduct = {
  id: number; name: string; description: string; category: string;
  kind: string; price: number; currency: string; createdAt: string;
};
type OrganizationRow = { id: string; name: string; data_json: string; slug: string | null };
const fileRequiredKinds = new Set(["Download", "Template", "Audio & video", "Software"]);

export const Route = createFileRoute("/api/storefront")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const params = new URL(request.url).searchParams;
          const shop = (params.get("shop") || "").trim().toLowerCase();
          const requestedOrganizationId = params.get("organizationId") || "";
          if (!shop && !/^org_[a-zA-Z0-9]{8,80}$/.test(requestedOrganizationId)) return json({ error: "A valid shop address is required." }, 400);
          let row: OrganizationRow | null = null;
          if (shop) {
            row = await db().prepare(
              "SELECT o.id,o.name,w.data_json,p.slug FROM pages p JOIN organizations o ON o.id=p.organization_id JOIN organization_workspaces w ON w.organization_id=o.id WHERE p.slug=? COLLATE NOCASE AND p.page_type='store' AND p.status='published'",
            ).bind(shop).first<OrganizationRow>();
            if (!row) {
              // Read-only fallback for a workspace not yet backfilled; Pages remains canonical.
              row = await db().prepare(
                "SELECT o.id,o.name,w.data_json,s.slug FROM commerce_storefronts s JOIN organizations o ON o.id=s.organization_id JOIN organization_workspaces w ON w.organization_id=o.id WHERE s.slug=? COLLATE NOCASE AND NOT EXISTS (SELECT 1 FROM pages p WHERE p.organization_id=o.id AND p.page_type='store')",
              ).bind(shop).first<OrganizationRow>();
            }
          } else {
            row = await db().prepare(
              "SELECT o.id,o.name,w.data_json,p.slug FROM pages p JOIN organizations o ON o.id=p.organization_id JOIN organization_workspaces w ON w.organization_id=o.id WHERE p.organization_id=? AND p.page_type='store' AND p.status='published'",
            ).bind(requestedOrganizationId).first<OrganizationRow>();
            if (!row) {
              row = await db().prepare(
                "SELECT o.id,o.name,w.data_json,s.slug FROM commerce_storefronts s JOIN organizations o ON o.id=s.organization_id JOIN organization_workspaces w ON w.organization_id=o.id WHERE o.id=? AND NOT EXISTS (SELECT 1 FROM pages p WHERE p.organization_id=o.id AND p.page_type='store')",
              ).bind(requestedOrganizationId).first<OrganizationRow>();
            }
          }
          const organizationId = row?.id || "";
          if (!row) return json({ error: "This storefront is not available." }, 404);
          const data = JSON.parse(row.data_json) as { digitalProducts?: unknown };
          const products = Array.isArray(data.digitalProducts) ? data.digitalProducts : [];
          const published = products.filter((item): item is Record<string, unknown> =>
            Boolean(item) && typeof item === "object" && !Array.isArray(item) &&
            item.status === "Published" && Number.isSafeInteger(item.id) &&
            typeof item.name === "string" && item.name.trim().length > 0 &&
            typeof item.kind === "string" && typeof item.currency === "string" &&
            typeof item.price === "number" && Number.isFinite(item.price) && item.price >= 0
          );
          const readyProducts: PublicProduct[] = [];
          for (const item of published) {
            const id = Number(item.id);
            if (fileRequiredKinds.has(String(item.kind))) {
              const file = await db().prepare(
                "SELECT 1 AS present FROM commerce_product_files WHERE organization_id=? AND product_id=?",
              ).bind(organizationId, id).first<{ present: number }>();
              if (!file) continue;
            }
            readyProducts.push({
              id, name: String(item.name).slice(0, 200),
              description: typeof item.description === "string" ? item.description.slice(0, 3000) : "",
              category: typeof item.category === "string" ? item.category.slice(0, 80) : "",
              kind: String(item.kind).slice(0, 40), price: Number(item.price),
              currency: String(item.currency).slice(0, 3),
              createdAt: typeof item.createdAt === "string" ? item.createdAt : "",
            });
          }
          return json({ store: { name: row.name, slug: row.slug || "" }, products: readyProducts }, 200, {
            "Cache-Control": "public, max-age=60, s-maxage=60",
          });
        } catch {
          return json({ error: "This storefront could not be loaded." }, 503);
        }
      },
    },
  },
});
