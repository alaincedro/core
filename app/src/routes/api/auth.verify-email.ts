import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, createSession, db, json, readJson, sameOrigin, sessionCookie, sha256 } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { recordPlatformAudit } from "@/lib/platform-audit.server";

export const Route = createFileRoute("/api/auth/verify-email")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "verify-email", 10))) {
          return json({ error: "Too many attempts. Try again later." }, 429);
        }
        const body = await readJson(request, 2_000);
        const token = typeof body?.token === "string" ? body.token : "";
        if (token.length < 30 || token.length > 128) {
          return json({ error: "This verification link is invalid or expired." }, 400);
        }

        try {
          const tokenHash = await sha256(token);
          const now = Math.floor(Date.now() / 1000);
          // Claim the verification token once; a parallel request cannot reuse it.
          const consumed = await db()
            .prepare("DELETE FROM email_tokens WHERE token_hash=? AND purpose='verify' AND expires_at>? RETURNING user_id")
            .bind(tokenHash, now)
            .first<{ user_id: string }>();
          if (!consumed) {
            return json({ error: "This verification link is invalid or expired." }, 400);
          }

          const updated = await db()
            .prepare("UPDATE users SET email_verified=1 WHERE id=? AND plan!='demo'")
            .bind(consumed.user_id)
            .run();
          if (!updated.meta.changes) {
            return json({ error: "This verification link is invalid or expired." }, 400);
          }

          const session = await createSession(consumed.user_id);
          const ownerEmail = (bindings() as ReturnType<typeof bindings> & { BLACK_OWNER_EMAIL?: string }).BLACK_OWNER_EMAIL?.trim().toLowerCase();
          const actor = await db().prepare("SELECT email FROM users WHERE id=?").bind(consumed.user_id).first<{ email: string }>();
          if (ownerEmail && actor?.email.toLowerCase() === ownerEmail) await recordPlatformAudit({ actorUserId: consumed.user_id, actorEmail: actor.email, eventType: "owner.email_verified", metadata: { method: "email_link" } });
          return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(session) });
        } catch {
          return json({ error: "Email verification is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
