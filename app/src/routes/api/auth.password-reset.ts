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
    const row = await db().prepare("SELECT user_id FROM email_tokens WHERE token_hash=? AND purpose='reset' AND expires_at>?").bind(tokenHash, Math.floor(Date.now() / 1000)).first<{ user_id: string }>();
    if (!row) return json({ error: "This password reset link is invalid or expired." }, 400);
    const passwordHash = await hashPassword(password);
    await db().prepare("UPDATE users SET password_hash=? WHERE id=? AND email_verified=1").bind(passwordHash, row.user_id).run();
    await db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='reset'").bind(row.user_id).run();
    await db().prepare("DELETE FROM sessions WHERE user_id=?").bind(row.user_id).run();
    const session = await createSession(row.user_id);
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(session) });
  } catch { return json({ error: "Password reset is temporarily unavailable." }, 503); }
} } } });
