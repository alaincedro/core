import { createFileRoute } from "@tanstack/react-router";
import { db, json } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/storefront/search")({
  server: { handlers: { GET: async ({ request }) => {
    try {
      const raw = new URL(request.url).searchParams.get("q") || "";
      const query = raw.trim().replace(/[^a-z0-9 -]/gi, "").slice(0, 60);
      if (raw.trim() && query.length < 2) return json({ shops: [] });
      const pattern = query ? "%" + query + "%" : "%";
      const result = await db().prepare(
        "SELECT p.slug,o.name AS name FROM pages p JOIN organizations o ON o.id=p.organization_id WHERE p.page_type='store' AND p.status='published' AND p.is_discoverable=1 AND (? = '%' OR lower(o.name) LIKE lower(?) OR lower(p.slug) LIKE lower(?)) ORDER BY p.updated_at DESC LIMIT 40",
      ).bind(pattern, pattern, pattern).all<{slug:string;name:string}>();
      return json({ shops: (result.results || []).map(shop => ({ name: shop.name, slug: shop.slug, url: "/" + shop.slug })) }, 200, {
        "Cache-Control": "public, max-age=30, s-maxage=30",
      });
    } catch { return json({ error: "Shops could not be searched." }, 503); }
  } } },
});
