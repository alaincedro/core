import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  currentUser,
  db,
  json,
  randomToken,
  readJson,
  sameOrigin,
  sendAccountEmail,
  sha256,
} from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";

type OwnerEnv = { BLACK_OWNER_EMAIL?: string };
type Invitation = { id: string; email: string; expires_at: number; created_at: string };

async function owner(request: Request) {
  const user = await currentUser(request);
  const email = (bindings() as ReturnType<typeof bindings> & OwnerEnv)
    .BLACK_OWNER_EMAIL?.trim().toLowerCase();
  return user && user.email_verified === 1 && email && user.email.toLowerCase() === email
    ? user
    : null;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] || character);

// @ts-expect-error This file route is registered when the route tree is generated during build.
export const Route = createFileRoute("/api/black/invitations")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          if (!(await owner(request))) return json({ error: "Not found." }, 404);
          const rows = await db().prepare(
            "SELECT id,email,expires_at,created_at FROM account_invitations WHERE accepted_at IS NULL AND revoked_at IS NULL AND expires_at>? ORDER BY created_at DESC LIMIT 100",
          ).bind(Math.floor(Date.now() / 1000)).all<Invitation>();
          return json({ invitations: rows.results || [] });
        } catch {
          return json({ error: "Invitations could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await owner(request);
          if (!user) return json({ error: "Not found." }, 404);
          if (!(await consumeRateLimit(request, "black-account-invite", 8))) {
            return json({ error: "Too many invitations. Try again later." }, 429);
          }
          const body = await readJson(request, 2_000);
          const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
            return json({ error: "Enter a valid email address." }, 400);
          }
          const database = db();
          const existing = await database.prepare(
            "SELECT id FROM users WHERE lower(email)=?",
          ).bind(email).first<{ id: string }>();
          if (existing) return json({ error: "An account already exists for this email address." }, 409);
          const now = Math.floor(Date.now() / 1000);
          await database.prepare(
            "UPDATE account_invitations SET revoked_at=datetime('now') WHERE lower(email)=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at<=?",
          ).bind(email, now).run();
          const pending = await database.prepare(
            "SELECT id FROM account_invitations WHERE lower(email)=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?",
          ).bind(email, now).first<{ id: string }>();
          if (pending) return json({ error: "An active invitation already exists for this email address." }, 409);

          const token = randomToken();
          const tokenHash = await sha256(token);
          const id = `ainv_${crypto.randomUUID().replace(/-/g, "")}`;
          const expiresAt = now + 7 * 24 * 60 * 60;
          await database.prepare(
            "INSERT INTO account_invitations (id,email,token_hash,invited_by,expires_at) VALUES (?,?,?,?,?)",
          ).bind(id, email, tokenHash, user.id, expiresAt).run();

          const inviteUrl = new URL("/accept-account-invitation", request.url);
          inviteUrl.searchParams.set("token", token);
          const emailSent = await sendAccountEmail(
            email,
            "Your invitation to Core",
            `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033"><h1>You're invited to Core</h1><p>An account has been reserved for this email address. Accept the invitation and create your own secure password to open your private workspace.</p><p><a href="${escapeHtml(inviteUrl.toString())}" style="display:inline-block;background:#4968E8;color:#FFFFFF;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Accept invitation</a></p><p>This single-use invitation expires in seven days. If you did not expect it, ignore this email.</p></div>`,
          );
          return json({ invitation: { id, email, expiresAt }, inviteUrl: emailSent ? null : inviteUrl.toString(), emailSent }, 201);
        } catch {
          return json({ error: "Invitation could not be created." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          if (!(await owner(request))) return json({ error: "Not found." }, 404);
          const body = await readJson(request, 2_000);
          const id = typeof body?.invitationId === "string" ? body.invitationId : "";
          if (!id) return json({ error: "Invitation is required." }, 400);
          const result = await db().prepare(
            "UPDATE account_invitations SET revoked_at=datetime('now') WHERE id=? AND accepted_at IS NULL AND revoked_at IS NULL",
          ).bind(id).run();
          if (!result.meta.changes) return json({ error: "Pending invitation not found." }, 404);
          return json({ ok: true });
        } catch {
          return json({ error: "Invitation could not be revoked." }, 503);
        }
      },
    },
  },
});
