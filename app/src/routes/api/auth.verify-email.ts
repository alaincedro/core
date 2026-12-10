import { createFileRoute } from "@tanstack/react-router";
import { createSession, db, json, readJson, sameOrigin, sessionCookie, sha256 } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/verify-email")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  const body = await readJson(request, 2_000);
  const token = typeof body?.token === "string" ? body.token : "";
  if (token.length < 30 || token.length > 128) return json({ error: "This verification link is invalid or expired." }, 400);
  try {
    const tokenHash = await sha256(token);
    const row = await db().prepare("SELECT user_id FROM email_tokens WHERE token_hash=? AND purpose='verify' AND expires_at>?").bind(tokenHash, Math.floor(Date.now() / 1000)).first<{ user_id: string }>();
    if (!row) return json({ error: "This verification link is invalid or expired." }, 400);
    await db().prepare("UPDATE users SET email_verified=1 WHERE id=?").bind(row.user_id).run();
    await db().prepare("DELETE FROM email_tokens WHERE token_hash=?").bind(tokenHash).run();
    const session = await createSession(row.user_id);
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(session) });
  } catch { return json({ error: "Email verification is temporarily unavailable." }, 503); }
} } } });
