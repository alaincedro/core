import { emailHtml } from "@/lib/email-template";
import { createFileRoute } from "@tanstack/react-router";
import {
  db,
  findUserByEmail,
  issueEmailToken,
  issueMagicLink,
  json,
  readRateLimitedEmail,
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
        const email = await readRateLimitedEmail(
          request,
          "magic-link",
          "Too many attempts. Try again later.",
          "Enter a valid email address.",
        );
        if (email instanceof Response) return email;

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
              emailHtml({ title: "Verify your admin email", paragraphs: ["Confirm that you own this address to open the private CORE administration console."], action: { label: "Verify email", url: link }, footnote: "This link works once and expires in 24 hours. If you did not ask for it, ignore this email." }),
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
            emailHtml({ title: "Sign in to Black", paragraphs: ["Open the private CORE administration console."], action: { label: "Open Black", url: link }, footnote: "This link works once and expires in 15 minutes. If you did not ask for it, ignore this email." }),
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
