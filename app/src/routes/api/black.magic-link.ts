import { createFileRoute } from "@tanstack/react-router";
import { consumeRateLimit, db, findUserByEmail, issueBlackMagicLink, issueEmailToken, json, readValidatedEmail, sameOrigin, sendAccountEmail } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { recordPlatformAudit } from "@/lib/platform-audit.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

export const Route = createFileRoute("/api/black/magic-link")({
  server: { handlers: { POST: async ({ request }) => {
    if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
    if (!(await consumeRateLimit(request, "black-magic-link", 5))) return json({ error: "Too many attempts. Try again later." }, 429);
    const body = await readJson(request, 2_000);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Enter a valid email address." }, 400);
    try {
      const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv).BLACK_OWNER_EMAIL?.trim().toLowerCase();
      const user = await findUserByEmail(email);
      const generic = { ok: true, message: "If this is the configured platform-owner email, a secure sign-in link will be sent." };
      if (!ownerEmail || email !== ownerEmail || !user || user.plan === "demo") return json(generic);
      if (!user.email_verified) {
        const token = await issueEmailToken(user.id, "verify", 24 * 60 * 60);
        const link = `${new URL(request.url).origin}/black?verify=${encodeURIComponent(token)}`;
        const sent = await sendAccountEmail(email, "Verify your Core Black admin email", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033;line-height:1.6"><h1>Verify your admin email</h1><p>Confirm ownership of this address to activate the private Core platform console.</p><p><a href="${link}">Verify email and open Black</a></p><p>This one-time link expires in 24 hours.</p></div>`);
        if (!sent) { await db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='verify'").bind(user.id).run(); return json({ error: "We could not send the verification email. Email delivery is unavailable." }, 503); }
        await recordPlatformAudit({ actorUserId: user.id, actorEmail: email, eventType: "owner.email_verification_link_sent", metadata: { channel: "black_email" } });
        return json({ ok: true, message: "A verification link has been sent to the platform-owner inbox." });
      }
      const token = await issueBlackMagicLink(user.id);
      const link = `${new URL(request.url).origin}/black?magic=${encodeURIComponent(token)}`;
      const sent = await sendAccountEmail(email, "Your Core Black admin sign-in link", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033;line-height:1.6"><h1>Sign in to Core Black</h1><p>Use this one-time link to open the private platform administration console.</p><p><a href="${link}">Open Black admin</a></p><p>This link expires in 15 minutes and can only be used once.</p></div>`);
      if (!sent) { await db().prepare("DELETE FROM black_magic_links WHERE user_id=?").bind(user.id).run(); return json({ error: "We could not send the sign-in email. Email delivery is unavailable." }, 503); }
      await recordPlatformAudit({ actorUserId: user.id, actorEmail: email, eventType: "owner.sign_in_link_sent", metadata: { channel: "black_email" } });
      return json({ ok: true, message: "A secure Black sign-in link has been sent to the platform-owner inbox." });
    } catch { return json({ error: "Secure Black sign-in is temporarily unavailable." }, 503); }
  } } }
});
