import { emailHtml } from "@/lib/email-template";
import { createFileRoute } from "@tanstack/react-router";
import { db, findUserByEmail, issueEmailToken, json, readRateLimitedEmail, sameOrigin, sendAccountEmail } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/password-reset-request")({ server: { handlers: { POST: async ({ request }) => {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  const email = await readRateLimitedEmail(
    request,
    "password-reset-request",
    "Too many requests. Try again later.",
    "Enter a valid email address.",
  );
  if (email instanceof Response) return email;
  try {
    const user = await findUserByEmail(email);
    if (user?.email_verified && user.plan !== "demo") {
      const token = await issueEmailToken(user.id, "reset", 20 * 60);
      const link = `${new URL(request.url).origin}/account?reset=${encodeURIComponent(token)}`;
      const sent = await sendAccountEmail(email, "Reset your CORE password", emailHtml({ title: "Reset your password", paragraphs: ["Choose a new password for your CORE account."], action: { label: "Reset password", url: link }, footnote: "This link expires in 20 minutes. If you did not ask for it, ignore this email." }));
      if (!sent) { await db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='reset'").bind(user.id).run(); return json({ error: "Password recovery email is temporarily unavailable." }, 503); }
    }
    return json({ ok: true, message: "If a verified account uses that address, password recovery instructions will arrive shortly." });
  } catch { return json({ error: "Password recovery is temporarily unavailable." }, 503); }
} } } });
