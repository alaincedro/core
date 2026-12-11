import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, json, readJson, sha256 } from "@/lib/accounts.server";

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const headersFor = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Core-Submission-Key",
  "Vary": "Origin",
});
const normalizeDomain = (value: string) => value.toLowerCase().replace(/^www\./, "");
// @ts-expect-error The generated route tree is refreshed during the build.
export const Route = createFileRoute("/api/website/submit")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": request.headers.get("origin") || "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-Core-Submission-Key",
        "Access-Control-Max-Age": "600",
      } }),
      POST: async ({ request }) => {
        const origin = request.headers.get("origin") || "";
        let originUrl: URL;
        try { originUrl = new URL(origin); } catch { return json({ error: "A valid website origin is required." }, 403); }
        if (!["https:", "http:"].includes(originUrl.protocol) || originUrl.username || originUrl.password) {
          return json({ error: "A valid website origin is required." }, 403);
        }
        const respond = (payload: unknown, status = 200) => json(payload, status, headersFor(origin));
        try {
          if (!(await consumeRateLimit(request, "website-submission", 12))) return respond({ error: "Too many enquiries. Please try again later." }, 429);
          const body = await readJson(request, 8_000);
          const publicId = typeof body?.formId === "string" ? body.formId : "";
          const name = typeof body?.name === "string" ? body.name.trim() : "";
          const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
          const company = typeof body?.company === "string" ? body.company.trim() : "";
          const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
          const message = typeof body?.message === "string" ? body.message.trim() : "";
          const sourceUrl = typeof body?.sourceUrl === "string" ? body.sourceUrl.trim() : "";
          const consent = body?.consent === true;
          const hostedForm = body?.hostedForm === true;
          const honeypot = typeof body?.website === "string" ? body.website.trim() : "";
          const idempotencyKey = request.headers.get("x-core-submission-key") || "";
          if (!/^wcp_[a-f0-9]{32}$/.test(publicId) || honeypot) return respond({ error: "This enquiry could not be accepted." }, 400);
          const form = await db().prepare("SELECT id,organization_id,website_domain,is_active,verified_at FROM website_forms WHERE public_id=?")
            .bind(publicId).first<{ id: string; organization_id: string; website_domain: string; is_active: number; verified_at: string | null }>();
          const hostedOnCore = hostedForm && originUrl.hostname === new URL(request.url).hostname;
          if (!form || !form.is_active || !form.verified_at || (normalizeDomain(originUrl.hostname) !== normalizeDomain(form.website_domain) && !hostedOnCore)) {
            return respond({ error: "This website connection is not active or verified." }, 403);
          }
          if (name.length < 2 || name.length > 120 || (email && (!validEmail(email) || email.length > 254)) ||
              company.length > 120 || phone.length > 40 || message.length < 2 || message.length > 3000 ||
              (sourceUrl && sourceUrl.length > 1000) || !consent ||
              (idempotencyKey && !/^[a-zA-Z0-9_-]{12,100}$/.test(idempotencyKey))) {
            return respond({ error: "Enter a name, message and valid contact details, and confirm the privacy consent." }, 400);
          }
          if (sourceUrl) {
            try {
              const parsed = new URL(sourceUrl);
              if (normalizeDomain(parsed.hostname) !== normalizeDomain(form.website_domain)) return respond({ error: "The source page must belong to the connected website." }, 400);
            } catch { return respond({ error: "Enter a valid source page URL." }, 400); }
          }
          const ip = request.headers.get("cf-connecting-ip") || "unknown";
          const ipHash = await sha256("website:" + ip);
          if (idempotencyKey) {
            const previous = await db().prepare("SELECT id FROM website_submissions WHERE form_id=? AND idempotency_key=?")
              .bind(form.id, idempotencyKey).first<{ id: string }>();
            if (previous) return respond({ accepted: true, duplicate: true }, 200);
          }
          const id = "wcs_" + crypto.randomUUID().replace(/-/g, "");
          await db().prepare("INSERT INTO website_submissions (id,organization_id,form_id,contact_name,email,company,phone,message,source_url,consent_given,ip_hash,idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
            .bind(id, form.organization_id, form.id, name, email, company, phone, message, sourceUrl, 1, ipHash, idempotencyKey || null).run();
          return respond({ accepted: true }, 201);
        } catch { return respond({ error: "Your enquiry could not be submitted. Please try again." }, 503); }
      },
    },
  },
});
