import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin, sha256 } from "@/lib/accounts.server";

async function membership(organizationId: string, userId: string) {
  return db().prepare("SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?")
    .bind(organizationId, userId).first<{ role: string }>();
}

// @ts-expect-error The generated route tree is refreshed during the build.
export const Route = createFileRoute("/api/website/credentials")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const url = new URL(request.url);
          const organizationId = url.searchParams.get("organizationId") || "";
          const formId = url.searchParams.get("formId") || "";
          const role = await membership(organizationId, user.id);
          if (!role) return json({ error: "Choose a workspace you belong to." }, 403);
          if (!["owner", "admin"].includes(role.role)) return json({ keys: [] });
          const form = await db().prepare("SELECT id FROM website_forms WHERE id=? AND organization_id=?")
            .bind(formId, organizationId).first<{ id: string }>();
          if (!form) return json({ error: "Website connection not found." }, 404);
          const result = await db().prepare(
            "SELECT id,name,token_prefix,token_last_four,created_at,last_used_at,revoked_at FROM website_api_keys WHERE form_id=? ORDER BY created_at DESC",
          ).bind(formId).all();
          return json({ keys: result.results || [] });
        } catch { return json({ error: "API credentials could not be loaded." }, 503); }
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 4_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const formId = typeof body?.formId === "string" ? body.formId : "";
          const name = typeof body?.name === "string" ? body.name.trim() : "Server integration";
          if (name.length < 2 || name.length > 80) return json({ error: "Enter a credential name between 2 and 80 characters." }, 400);
          const role = await membership(organizationId, user.id);
          if (!role || !["owner", "admin"].includes(role.role)) return json({ error: "Only workspace owners and admins can create website API keys." }, 403);
          const form = await db().prepare("SELECT id,verified_at,is_active FROM website_forms WHERE id=? AND organization_id=?")
            .bind(formId, organizationId).first<{ id: string; verified_at: string | null; is_active: number }>();
          if (!form || !form.verified_at || !form.is_active) return json({ error: "Verify and activate this website before creating an API key." }, 422);
          const id = "wck_" + crypto.randomUUID().replace(/-/g, "");
          const token = "core_live_" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
          const hash = await sha256(token);
          await db().prepare("INSERT INTO website_api_keys (id,organization_id,form_id,name,token_hash,token_prefix,token_last_four) VALUES (?,?,?,?,?,?,?)")
            .bind(id, organizationId, formId, name, hash, token.slice(0, 14), token.slice(-4)).run();
          return json({ key: { id, name, token, tokenPrefix: token.slice(0, 14), lastFour: token.slice(-4) } }, 201);
        } catch { return json({ error: "The API credential could not be created." }, 503); }
      },
      DELETE: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 4_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const keyId = typeof body?.keyId === "string" ? body.keyId : "";
          const role = await membership(organizationId, user.id);
          if (!role || !["owner", "admin"].includes(role.role)) return json({ error: "Only workspace owners and admins can revoke website API keys." }, 403);
          const result = await db().prepare(
            "UPDATE website_api_keys SET revoked_at=COALESCE(revoked_at,datetime('now')) WHERE id=? AND organization_id=? AND revoked_at IS NULL",
          ).bind(keyId, organizationId).run();
          if (!result.meta.changes) return json({ error: "Active API key not found." }, 404);
          return json({ revoked: true });
        } catch { return json({ error: "The API credential could not be revoked." }, 503); }
      },
    },
  },
});
