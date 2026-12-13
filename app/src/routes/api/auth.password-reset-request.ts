import { createFileRoute } from "@tanstack/react-router";
import { db, findUserByEmail, issueEmailToken, json, readRateLimitedEmail, sameOrigin, sendAccountEmail } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/password-reset-request")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  const emailResult = await readRateLimitedEmail(request, "password-reset-request", 5);
  if (!emailResult.ok) {
    return emailResult.reason === "rate_limited"
      ? json({ error: "Too many requests. Try again later." }, 429)
      : json({ error: "Enter a valid email address." }, 400);
  }
  const email = emailResult.email;
  try {
    const user = await findUserByEmail(email);
    if (user?.email_verified && user.plan !== "demo") {
      const token = await issueEmailToken(user.id, "reset", 20 * 60);
      const link = `${new URL(request.url).origin}/account?reset=${encodeURIComponent(token)}`;
      const sent = await sendAccountEmail(email, "Reset your Core password", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1B2A41"><h1>Reset your password</h1><p>Use the secure link below to choose a new password.</p><p><a href="${link}" style="display:inline-block;background:#4968E8;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Reset password</a></p><p>This link expires in 20 minutes. If you did not request this, ignore this email.</p></div>`);
      if (!sent) { await db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='reset'").bind(user.id).run(); return json({ error: "Password recovery email is temporarily unavailable." }, 503); }
    }
    return json({ ok: true, message: "If a verified account uses that address, password recovery instructions will arrive shortly." });
  } catch { return json({ error: "Password recovery is temporarily unavailable." }, 503); }
} } } });
