import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  db,
  findUserByEmail,
  issueMagicLink,
  json,
  readJson,
  sameOrigin,
  sendAccountEmail,
} from "@/lib/accounts.server";
export const Route = createFileRoute("/api/auth/magic-link")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "magic-link", 5)))
          return json({ error: "Too many attempts. Try again later." }, 429);
        const body = await readJson(request);
        const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
          return json({ error: "Enter a valid email address." }, 400);
        const user = await findUserByEmail(email);
        if (!user)
          return json({
            ok: true,
            message:
              "If this email belongs to an existing account, a sign-in link has been sent. New account registration is currently closed.",
          });
        const token = await issueMagicLink(user.id);
        const link = `${new URL(request.url).origin}/account?magic=${encodeURIComponent(token)}`;
        const sent = await sendAccountEmail(
          email,
          "Your Freelancer OS sign-in link",
          `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#171a16"><h1>Sign in to Freelancer OS</h1><p>Use the secure link below to access your private workspace.</p><p><a href="${link}" style="display:inline-block;background:#4968E8;color:#FFFFFF;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Continue to Freelancer OS</a></p><p>This one-time link expires in 15 minutes. If you did not request it, ignore this email.</p></div>`,
        );
        if (!sent) {
          await db().prepare("DELETE FROM magic_links WHERE user_id=?").bind(user.id).run();
          return json({ error: "Secure email sign-in is not configured yet." }, 503);
        }
        return json({
          ok: true,
          message: "If this email can receive a sign-in link, one has been sent. Check your inbox.",
        });
      },
    },
  },
});
