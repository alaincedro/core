import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, json, readJson, sha256 } from "@/lib/accounts.server";

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const normalizeDomain = (value: string) => value.toLowerCase().replace(/^www\./, "");

// @ts-expect-error The generated route tree is refreshed during the build.
export const Route = createFileRoute("/api/website/v1/submissions")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const authorization = request.headers.get("authorization") || "";
          const match = authorization.match(/^Bearer (core_live_[a-f0-9]{64})$/);
          if (!match) return json({ error: "A valid Core API bearer token is required." }, 401);
          const tokenHash = await sha256(match[1]);
          const key = await db().prepare(
            "SELECT k.id,k.form_id,k.organization_id,f.website_domain,f.is_active,f.verified_at FROM website_api_keys k JOIN website_forms f ON f.id=k.form_id WHERE k.token_hash=? AND k.revoked_at IS NULL",
          ).bind(tokenHash).first<{ id: string; form_id: string; organization_id: string; website_domain: string; is_active: number; verified_at: string | null }>();
          if (!key || !key.is_active || !key.verified_at) return json({ error: "This API credential is invalid, revoked or inactive." }, 401);
          if (!(await consumeRateLimit(request, "website-api:" + key.id, 60))) return json({ error: "API rate limit reached. Retry later." }, 429);
          const body = await readJson(request, 8_000);
          const name = typeof body?.name === "string" ? body.name.trim() : "";
          const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
          const company = typeof body?.company === "string" ? body.company.trim() : "";
          const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
          const message = typeof body?.message === "string" ? body.message.trim() : "";
          const sourceUrl = typeof body?.sourceUrl === "string" ? body.sourceUrl.trim() : "";
          const consent = body?.consent === true;
          const idempotencyKey = request.headers.get("idempotency-key") || "";
          if (name.length < 2 || name.length > 120 || (email && (!validEmail(email) || email.length > 254)) ||
              company.length > 120 || phone.length > 40 || message.length < 2 || message.length > 3000 ||
              (sourceUrl && sourceUrl.length > 1000) || !consent ||
              (idempotencyKey && !/^[a-zA-Z0-9_-]{12,100}$/.test(idempotencyKey))) {
            return json({ error: "Enter a name, message and valid contact details, and confirm privacy consent." }, 400);
          }
          if (sourceUrl) {
            try {
              const parsed = new URL(sourceUrl);
              if (!["https:", "http:"].includes(parsed.protocol) || normalizeDomain(parsed.hostname) !== normalizeDomain(key.website_domain)) {
                return json({ error: "The source page must belong to the connected website." }, 400);
              }
            } catch { return json({ error: "Enter a valid source page URL." }, 400); }
          }
          const ip = request.headers.get("cf-connecting-ip") || "server-integration";
          const ipHash = await sha256("website-api:" + ip);
          if (idempotencyKey) {
            const previous = await db().prepare("SELECT id FROM website_submissions WHERE form_id=? AND idempotency_key=?")
              .bind(key.form_id, idempotencyKey).first<{ id: string }>();
            if (previous) {
              await db().prepare("UPDATE website_api_keys SET last_used_at=datetime('now') WHERE id=?").bind(key.id).run();
              return json({ accepted: true, duplicate: true }, 200);
            }
          }
          const id = "wcs_" + crypto.randomUUID().replace(/-/g, "");
          const inserted = await db().prepare(
            "INSERT OR IGNORE INTO website_submissions (id,organization_id,form_id,contact_name,email,company,phone,message,source_url,consent_given,ip_hash,idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
          ).bind(id, key.organization_id, key.form_id, name, email, company, phone, message, sourceUrl, 1, ipHash, idempotencyKey || null).run();
          if (!inserted.meta.changes) {
            if (idempotencyKey) {
              const duplicate = await db().prepare("SELECT id FROM website_submissions WHERE form_id=? AND idempotency_key=?")
                .bind(key.form_id, idempotencyKey).first<{ id: string }>();
              if (duplicate) return json({ accepted: true, duplicate: true }, 200);
            }
            return json({ error: "The enquiry could not be saved." }, 503);
          }
          await db().prepare("UPDATE website_api_keys SET last_used_at=datetime('now') WHERE id=?").bind(key.id).run();
          return json({ accepted: true, id }, 201);
        } catch { return json({ error: "The enquiry could not be accepted. Check the request and retry." }, 503); }
      },
    },
  },
});
