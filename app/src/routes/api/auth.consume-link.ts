import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, createSession, db, json, readJson, sameOrigin, sessionCookie, sha256 } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/consume-link")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "consume-magic-link", 10))) {
          return json({ error: "Too many attempts. Try again later." }, 429);
        }
        const body = await readJson(request);
        const token = typeof body?.token === "string" ? body.token : "";
        if (token.length < 30 || token.length > 128) {
          return json({ error: "This sign-in link is invalid or expired." }, 400);
        }

        try {
          const hash = await sha256(token);
          const now = Math.floor(Date.now() / 1000);
          // DELETE ... RETURNING makes the one-time token claim atomic under concurrency.
          const consumed = await db()
            .prepare("DELETE FROM magic_links WHERE token_hash=? AND expires_at>? RETURNING user_id")
            .bind(hash, now)
            .first<{ user_id: string }>();
          if (!consumed) return json({ error: "This sign-in link is invalid or expired." }, 400);

          const updated = await db()
            .prepare("UPDATE users SET email_verified=1 WHERE id=? AND plan!='demo'")
            .bind(consumed.user_id)
            .run();
          if (!updated.meta.changes) {
            return json({ error: "This sign-in link is invalid or expired." }, 400);
          }

          const session = await createSession(consumed.user_id);
          return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(session) });
        } catch {
          return json({ error: "Secure sign-in is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
