import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, hashPassword, issueEmailToken, json, readJson, sameOrigin, sendAccountEmail } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/register")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  if (!(await consumeRateLimit(request, "register", 4))) return json({ error: "Too many registration attempts. Try again later." }, 429);
  const body = await readJson(request, 4_000);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Enter a valid email address." }, 400);
  if (password.length < 14 || password.length > 128) return json({ error: "Use a passphrase of at least 14 characters." }, 400);
  try {
    const existing = await db().prepare("SELECT id,email_verified,plan FROM users WHERE email=?").bind(email).first<{ id: string; email_verified: number; plan: string }>();
    if (existing) {
      if (!existing.email_verified && existing.plan !== "demo") {
        const pendingToken = await issueEmailToken(existing.id, "verify");
        const pendingLink = `${new URL(request.url).origin}/account?verify=${encodeURIComponent(pendingToken)}`;
        await sendAccountEmail(email, "Verify your Freelancer OS account", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1B2A41"><h1>Verify your email</h1><p>Confirm this email address to activate your Freelancer OS account.</p><p><a href="${pendingLink}" style="display:inline-block;background:#4968E8;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Verify email and open workspace</a></p><p>This link expires in 30 minutes.</p></div>`);
      }
      return json({ ok: true, message: "If this address can be registered, a verification email will arrive shortly. If you already have an account, sign in instead." });
    }
    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(password);
    await db().prepare("INSERT INTO users (id,email,password_hash,email_verified,plan) VALUES (?,?,?,0,'free')").bind(id, email, passwordHash).run();
    const token = await issueEmailToken(id, "verify");
    const link = `${new URL(request.url).origin}/account?verify=${encodeURIComponent(token)}`;
    const sent = await sendAccountEmail(email, "Verify your Freelancer OS account", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1B2A41"><h1>Verify your email</h1><p>Confirm this email address to activate your Freelancer OS account.</p><p><a href="${link}" style="display:inline-block;background:#4968E8;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Verify email and open workspace</a></p><p>This link expires in 30 minutes. If you did not create this account, ignore this message.</p></div>`);
    if (!sent) {
      await db().prepare("DELETE FROM users WHERE id=?").bind(id).run();
      return json({ error: "Email verification is not configured. Please try again later." }, 503);
    }
    return json({ ok: true, message: "Account created. Check your email and verify your address to activate your private workspace." }, 201);
  } catch {
    return json({ error: "Account registration is temporarily unavailable." }, 503);
  }
} } } });
