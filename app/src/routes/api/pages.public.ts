import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, json } from "@/lib/accounts.server";
import { isValidPageSlug } from "@/lib/pages";
import { parsePageContent } from "@/lib/pages-content";
import { getPagesCloudflareConfig } from "@/lib/pages-domains.server";

type PublishedPageRow = {
  name: string;
  slug: string;
  page_type: string;
  content_json: string;
  seo_title: string;
  seo_description: string;
  custom_hostname: string | null;
};

type PublishedStoreRow = { slug: string; custom_hostname: string | null };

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

          const customDomainsEnabled = Boolean(getPagesCloudflareConfig());
          const published = await db().prepare(
            "SELECT s.name,s.slug,s.page_type,s.content_json,s.seo_title,s.seo_description,d.hostname AS custom_hostname FROM page_publications s JOIN pages p ON p.id=s.page_id AND p.organization_id=s.organization_id LEFT JOIN page_domains d ON d.page_id=p.id AND d.organization_id=p.organization_id AND d.status='active' AND d.ssl_status='active' AND d.dns_status='verified' WHERE s.slug=? COLLATE NOCASE AND s.slug=p.slug AND s.page_type=p.page_type AND s.is_current=1 AND p.status='published' AND p.version=s.page_version AND p.page_type!='store' LIMIT 1",
          ).bind(slug).first<PublishedPageRow>();
          if (published) {
            const content = parsePageContent(published.content_json);
            if (!content) return json({ error: "This Page is not available." }, 404);
            return json({
              kind: "page",
              page: {
                name: published.name.slice(0, 120),
                slug: published.slug,
                pageType: published.page_type,
                seoTitle: published.seo_title.slice(0, 120),
                seoDescription: published.seo_description.slice(0, 300),
                content,
              },
              canonicalUrl: customDomainsEnabled && published.custom_hostname ? "https://" + published.custom_hostname + "/" : null,
            }, 200, {
              "Cache-Control": "public, max-age=60, s-maxage=60",
            });
          }

          // Store Pages continue to use the existing Commerce-backed storefront renderer.
          const store = await db().prepare(
            "SELECT p.slug,d.hostname AS custom_hostname FROM pages p JOIN page_routes r ON r.page_id=p.id AND r.is_home=1 AND r.is_published=1 LEFT JOIN page_domains d ON d.page_id=p.id AND d.organization_id=p.organization_id AND d.status='active' AND d.ssl_status='active' AND d.dns_status='verified' WHERE p.slug=? COLLATE NOCASE AND p.page_type='store' AND p.status='published' LIMIT 1",
          ).bind(slug).first<PublishedStoreRow>();
          if (store) {
            return json({ kind: "store", canonicalUrl: customDomainsEnabled && store.custom_hostname ? "https://" + store.custom_hostname + "/" : null }, 200, {
              "Cache-Control": "public, max-age=60, s-maxage=60",
            });
          }
          return json({ error: "This Page is not available." }, 404);
        } catch {
          return json({ error: "This Page could not be loaded." }, 503);
        }
      },
    },
  },
});
