import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, createSession, db, hashPassword, json, readJson, sameOrigin, sessionCookie, verifyPassword } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/register")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  return json({ error: "New account registration is currently closed. Ask an organization administrator for an invitation." }, 403);
  if (!(await consumeRateLimit(request, "register", 4))) return json({ error: "Too many registration attempts. Try again later." }, 429);
  const body = await readJson(request, 4_000);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Enter a valid email address." }, 400);
  if (password.length < 14 || password.length > 128) return json({ error: "Use a passphrase of at least 14 characters." }, 400);
  try {
    const existing = await db().prepare("SELECT id,password_hash FROM users WHERE email=? AND plan!='demo'").bind(email).first<{ id: string; password_hash: string }>();
    if (existing) {
      if (!(await verifyPassword(password, existing.password_hash))) return json({ error: "An account already uses this email. Sign in or reset its password." }, 409);
      const session = await createSession(existing.id);
      return json({ ok: true, existing: true, message: "Your account is ready. Opening your workspace…" }, 200, { "Set-Cookie": sessionCookie(session) });
    }
    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    await db().prepare("INSERT INTO users (id,email,password_hash,email_verified,plan) VALUES (?,?,?,0,'free')").bind(id, email, passwordHash).run();
    const session = await createSession(id);
    return json({ ok: true, message: "Your account is ready. You can use your workspace now. Confirm your email later to enable password recovery." }, 201, { "Set-Cookie": sessionCookie(session) });
  } catch {
    return json({ error: "Account registration is temporarily unavailable. Please try again." }, 503);
  }
} } } });