import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, createSession, db, hashPassword, json, readJson, sameOrigin, sessionCookie, verifyPassword } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/login")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  if (!(await consumeRateLimit(request, "password-login", 8))) return json({ error: "Too many sign-in attempts. Try again later." }, 429);
  const body = await readJson(request, 4_000);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !password || password.length > 128) return json({ error: "Email or password is incorrect." }, 401);
  try {
    const user = await db().prepare("SELECT id,password_hash,email_verified,plan FROM users WHERE email=? AND plan!='demo'").bind(email).first<{ id: string; password_hash: string; email_verified: number; plan: string }>();
    if (!user) {
      await hashPassword(password);
      return json({ error: "Email or password is incorrect." }, 401);
    }
    if (!(await verifyPassword(password, user.password_hash))) return json({ error: "Email or password is incorrect." }, 401);
    if (!user.email_verified) return json({ error: "Verify your email address using the link we sent before signing in." }, 403);
    const session = await createSession(user.id);
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(session) });
  } catch { return json({ error: "Sign-in is temporarily unavailable." }, 503); }
} } } });
