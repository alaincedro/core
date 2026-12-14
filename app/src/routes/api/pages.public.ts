import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, json } from "@/lib/accounts.server";
import { isValidPageSlug } from "@/lib/pages";
import { parsePageContent } from "@/lib/pages-content";

type PublicPageRow = {
  page_type: string;
  name: string | null;
  slug: string | null;
  content_json: string | null;
};

export const Route = createFileRoute("/api/pages/public")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          if (!(await consumeRateLimit(request, "public-page-read", 100))) {
            return json({ error: "Too many requests. Try again later." }, 429);
          }
          const params = new URL(request.url).searchParams;
          if (params.size !== 1 || !params.has("slug")) {
            return json({ error: "A valid Page address is required." }, 400);
          }
          const slug = (params.get("slug") || "").trim().toLowerCase();
          if (!isValidPageSlug(slug)) return json({ error: "This Page is not available." }, 404);

          const row = await db().prepare(
            "SELECT p.page_type,pub.name,pub.slug,pub.content_json FROM pages p JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 AND r.is_published=1 LEFT JOIN page_publications pub ON pub.id=p.current_publication_id AND pub.page_id=p.id WHERE p.status='published' AND ((p.page_type='store' AND p.slug=? COLLATE NOCASE) OR (p.page_type<>'store' AND pub.slug=? COLLATE NOCASE)) LIMIT 1",
          ).bind(slug, slug).first<PublicPageRow>();
          if (!row) return json({ error: "This Page is not available." }, 404);

          if (row.page_type === "store") {
            return json({ kind: "store" }, 200, {
              "Cache-Control": "public, max-age=60, s-maxage=60",
            });
          }
          if (!row.name || !row.slug || !row.content_json) {
            return json({ error: "This Page is not available." }, 404);
          }
          const content = parsePageContent(row.content_json);
          if (!content) return json({ error: "This Page is not available." }, 404);

          return json({
            kind: "page",
            page: {
              name: row.name.slice(0, 120),
              slug: row.slug,
              pageType: row.page_type,
              content,
            },
          }, 200, {
            "Cache-Control": "public, max-age=60, s-maxage=60",
          });
        } catch {
          return json({ error: "This Page could not be loaded." }, 503);
        }
      },
    },
  },
});
