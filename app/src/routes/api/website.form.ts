import { createFileRoute } from "@tanstack/react-router";
import { db, json } from "@/lib/accounts.server";

// @ts-expect-error The generated route tree is refreshed during the build.
export const Route = createFileRoute("/api/website/form")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const publicId = new URL(request.url).searchParams.get("formId") || "";
          if (!/^wcp_[a-f0-9]{32}$/.test(publicId)) return json({ error: "This form link is invalid." }, 400);
          const form = await db().prepare(
            "SELECT name,website_domain,is_active,verified_at FROM website_forms WHERE public_id=?",
          ).bind(publicId).first<{ name: string; website_domain: string; is_active: number; verified_at: string | null }>();
          if (!form || !form.is_active || !form.verified_at) return json({ error: "This form is not available." }, 404);
          return json({ form: { name: form.name, websiteDomain: form.website_domain, publicId } }, 200, {
            "Cache-Control": "public, max-age=60, s-maxage=60",
          });
        } catch { return json({ error: "This form could not be loaded." }, 503); }
      },
    },
  },
});
