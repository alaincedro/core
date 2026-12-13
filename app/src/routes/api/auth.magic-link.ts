import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  db,
  findUserByEmail,
  issueEmailToken,
  issueMagicLink,
  json,
  readValidatedEmail,
  sameOrigin,
  sendAccountEmail,
} from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { recordPlatformAudit } from "@/lib/platform-audit.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

export const Route = createFileRoute("/api/auth/magic-link")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "magic-link", 5)))
          return json({ error: "Too many attempts. Try again later." }, 429);

        const body = await readJson(request, 2_000);
        const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
          return json({ error: "Enter a valid email address." }, 400);

        try {
          const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv)
            .BLACK_OWNER_EMAIL?.trim().toLowerCase();
          const user = await findUserByEmail(email);

          // Preserve passwordless sign-in for regular verified accounts. Only the
          // configured Black owner may use this endpoint to trigger first-time verification.
          if (!user || user.plan === "demo") {
            return json({
              ok: true,
              message: "If this email belongs to a verified account, a sign-in link has been sent.",
            });
          }

          if (!user.email_verified && ownerEmail && email === ownerEmail) {
            const token = await issueEmailToken(user.id, "verify", 24 * 60 * 60);
            const link = `${new URL(request.url).origin}/account?verify=${encodeURIComponent(token)}&next=%2Fblack`;
            const sent = await sendAccountEmail(
              email,
              "Verify your Core admin email",
              `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033;line-height:1.6"><h1>Verify your admin email</h1><p>Confirm ownership of this email address to activate secure access to the Core platform console.</p><p><a href="${link}" style="display:inline-block;background:#172033;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Verify email and open Black</a></p><p>This one-time link expires in 24 hours. If you did not request it, ignore this email.</p></div>`,
            );
            if (!sent) {
              await db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose='verify'").bind(user.id).run();
              return json({ error: "We could not send the verification email. Email delivery is not configured or is temporarily unavailable." }, 503);
            }
            await recordPlatformAudit({ actorUserId: user.id, actorEmail: email, eventType: "owner.email_verification_link_sent", metadata: { channel: "email" } });
            return json({ ok: true, message: "A verification link has been sent to the platform-owner inbox. Verify once, and Black will open automatically." });
          }

          if (!user.email_verified) {
            return json({ ok: true, message: "If this email belongs to a verified account, a sign-in link has been sent." });
          }

          const token = await issueMagicLink(user.id);
          const link = `${new URL(request.url).origin}/account?magic=${encodeURIComponent(token)}&next=%2Fblack`;
          const sent = await sendAccountEmail(
            email,
            "Your Core Black admin sign-in link",
            `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171a16;line-height:1.6"><h1>Sign in to Core Black</h1><p>Use this one-time link to securely open the private platform administration console.</p><p><a href="${link}" style="display:inline-block;background:#172033;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Open Black admin</a></p><p>This link expires in 15 minutes. It can only be used once. If you did not request it, ignore this email.</p></div>`,
          );
          if (!sent) {
            await db().prepare("DELETE FROM magic_links WHERE user_id=?").bind(user.id).run();
            return json({ error: "We could not send the sign-in email. Email delivery is not configured or is temporarily unavailable." }, 503);
          }
          if (ownerEmail && email === ownerEmail) await recordPlatformAudit({ actorUserId: user.id, actorEmail: email, eventType: "owner.sign_in_link_sent", metadata: { channel: "email" } });
          return json({ ok: true, message: "A secure sign-in link has been sent to the platform-owner inbox. Check your email." });
        } catch {
          return json({ error: "Secure email sign-in is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
