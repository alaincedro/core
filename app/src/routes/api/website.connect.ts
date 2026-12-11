import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, currentUser, db, json, readJson, sameOrigin, sha256 } from "@/lib/accounts.server";

type FormRow = {
  id: string; public_id: string; organization_id: string; name: string;
  website_domain: string; verification_token: string; verified_at: string | null;
  is_active: number; created_at: string;
};
type SubmissionRow = {
  id: string; form_id: string; contact_name: string; email: string; company: string;
  phone: string; message: string; source_url: string; consent_given: number;
  status: string; client_id: number | null; created_at: string; form_name: string;
};
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const normalizeDomain = (value: string) => value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
const validDomain = (value: string) => value.length <= 253 && /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value);
async function membership(organizationId: string, userId: string) {
  return db().prepare("SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?")
    .bind(organizationId, userId).first<{ role: string }>();
}
async function verifyDomain(domain: string, token: string) {
  try {
    const name = "_core-verify." + domain;
    const response = await fetch("https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(name) + "&type=TXT", {
      headers: { Accept: "application/dns-json" },
    });
    if (!response.ok) return false;
    const data = await response.json() as { Answer?: { data?: string }[] };
    return (data.Answer || []).some((answer) =>
      (answer.data || "").replace(/^"|"$/g, "").replace(/""/g, '"') === "core-verification=" + token,
    );
  } catch { return false; }
}

// @ts-expect-error The generated route tree is refreshed during the build.
export const Route = createFileRoute("/api/website/connect")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const organizationId = new URL(request.url).searchParams.get("organizationId") || "";
          if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) || !(await membership(organizationId, user.id))) {
            return json({ error: "Choose a workspace you belong to." }, 403);
          }
          const [forms, submissions] = await Promise.all([
            db().prepare("SELECT id,public_id,organization_id,name,website_domain,verified_at,is_active,created_at FROM website_forms WHERE organization_id=? ORDER BY created_at DESC")
              .bind(organizationId).all<Omit<FormRow, "verification_token">>(),
            db().prepare("SELECT s.id,s.form_id,s.contact_name,s.email,s.company,s.phone,s.message,s.source_url,s.consent_given,s.status,s.client_id,s.created_at,f.name AS form_name FROM website_submissions s JOIN website_forms f ON f.id=s.form_id WHERE s.organization_id=? ORDER BY s.created_at DESC LIMIT 200")
              .bind(organizationId).all<SubmissionRow>(),
          ]);
          return json({ forms: forms.results || [], submissions: submissions.results || [] });
        } catch { return json({ error: "Website connections could not be loaded." }, 503); }
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 4_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const name = typeof body?.name === "string" ? body.name.trim() : "";
          const domain = typeof body?.domain === "string" ? normalizeDomain(body.domain) : "";
          if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) || name.length < 2 || name.length > 80 || !validDomain(domain)) {
            return json({ error: "Enter a connection name and a valid website domain." }, 400);
          }
          const role = await membership(organizationId, user.id);
          if (!role || !["owner", "admin"].includes(role.role)) return json({ error: "Only workspace owners and admins can connect websites." }, 403);
          const existing = await db().prepare("SELECT id FROM website_forms WHERE organization_id=? AND website_domain=?")
            .bind(organizationId, domain).first<{ id: string }>();
          if (existing) return json({ error: "This website is already connected to this workspace." }, 409);
          const id = "wcf_" + crypto.randomUUID().replace(/-/g, "");
          const publicId = "wcp_" + crypto.randomUUID().replace(/-/g, "");
          const token = Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");
          await db().prepare("INSERT INTO website_forms (id,public_id,organization_id,name,website_domain,verification_token) VALUES (?,?,?,?,?,?)")
            .bind(id, publicId, organizationId, name, domain, token).run();
          return json({ form: { id, publicId, name, domain, verificationToken: token, verified: false } }, 201);
        } catch { return json({ error: "The website connection could not be created." }, 503); }
      },
      PATCH: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 4_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const formId = typeof body?.formId === "string" ? body.formId : "";
          const action = body?.action;
          const role = await membership(organizationId, user.id);
          if (!role || !["owner", "admin"].includes(role.role)) return json({ error: "Only workspace owners and admins can manage website connections." }, 403);
          const form = await db().prepare("SELECT id,website_domain,verification_token,verified_at FROM website_forms WHERE id=? AND organization_id=?")
            .bind(formId, organizationId).first<{ id: string; website_domain: string; verification_token: string; verified_at: string | null }>();
          if (!form) return json({ error: "Website connection not found." }, 404);
          if (action === "verify") {
            if (!(await verifyDomain(form.website_domain, form.verification_token))) {
              return json({ error: "The verification TXT record was not found yet. Check the record and try again." }, 422);
            }
            await db().prepare("UPDATE website_forms SET verified_at=COALESCE(verified_at,datetime('now')),updated_at=datetime('now') WHERE id=? AND organization_id=?")
              .bind(formId, organizationId).run();
            return json({ verified: true });
          }
          if (action === "toggle") {
            const active = body?.active === true ? 1 : 0;
            await db().prepare("UPDATE website_forms SET is_active=?,updated_at=datetime('now') WHERE id=? AND organization_id=?")
              .bind(active, formId, organizationId).run();
            return json({ updated: true, active: active === 1 });
          }
          return json({ error: "Choose a supported connection action." }, 400);
        } catch { return json({ error: "The website connection could not be updated." }, 503); }
      },
    },
  },
});
