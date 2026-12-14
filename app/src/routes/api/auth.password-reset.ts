import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, createSession, db, hashPassword, json, readJson, sameOrigin, sessionCookie, sha256 } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/password-reset")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  if (!(await consumeRateLimit(request, "password-reset", 5))) return json({ error: "Too many attempts. Try again later." }, 429);
  const body = await readJson(request, 4_000);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (token.length < 30 || token.length > 128) return json({ error: "This password reset link is invalid or expired." }, 400);
  if (password.length < 14 || password.length > 128) return json({ error: "Use a passphrase of at least 14 characters." }, 400);
  try {
    const tokenHash = await sha256(token);
    const now = Math.floor(Date.now() / 1000);
    const passwordHash = await hashPassword(password);

    // Consume the token atomically. A SELECT followed by DELETE permits two
    // concurrent requests to both pass validation and reset the same account.
    const consumed = await db()
      .prepare("DELETE FROM email_tokens WHERE token_hash=? AND purpose='reset' AND expires_at>? RETURNING user_id")
      .bind(tokenHash, now)
      .first<{ user_id: string }>();
    if (!consumed) return json({ error: "This password reset link is invalid or expired." }, 400);

    const updated = await db()
      .prepare("UPDATE users SET password_hash=? WHERE id=? AND email_verified=1")
      .bind(passwordHash, consumed.user_id)
      .run();
    if (!updated.meta.changes) return json({ error: "This password reset link is invalid or expired." }, 400);

    // Revoke every outstanding sign-in path after a credential reset. Black and
    // customer sessions share the sessions table but use separate cookies; both
    // customer and Black one-time links must also be invalidated.
    await db().batch([
      db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='reset'").bind(consumed.user_id),
      db().prepare("DELETE FROM magic_links WHERE user_id=?").bind(consumed.user_id),
      db().prepare("DELETE FROM black_magic_links WHERE user_id=?").bind(consumed.user_id),
      db().prepare("DELETE FROM sessions WHERE user_id=?").bind(consumed.user_id),
    ]);
    const session = await createSession(consumed.user_id);
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(session) });
  } catch { return json({ error: "Password reset is temporarily unavailable." }, 503); }
} } } });
