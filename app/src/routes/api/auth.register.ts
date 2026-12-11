import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  db,
  hashPassword,
  issueEmailToken,
  json,
  readJson,
  sameOrigin,
  sendAccountEmail,
} from "@/lib/accounts.server";

function validEmail(value: string) {
  return value.length <= 254 && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value);
}

async function sendVerification(request: Request, email: string, userId: string) {
  const token = await issueEmailToken(userId, "verify", 24 * 60 * 60);
  const link = new URL("/account?verify=" + encodeURIComponent(token), request.url).toString();
  return sendAccountEmail(
    email,
    "Verify your Core account",
    `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#172033;line-height:1.6"><h1>Welcome to Core</h1><p>Confirm your email address to activate your workspace.</p><p><a href="${link}" style="display:inline-block;background:#4968E8;color:#fff;padding:14px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Verify email and open Core</a></p><p>This one-time link expires in 24 hours. If you did not create this account, you can ignore this email.</p></div>`,
  );
}

export const Route = createFileRoute("/api/auth/register")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          if (!(await consumeRateLimit(request, "public-register", 5))) {
            return json({ error: "Too many attempts. Try again later." }, 429);
          }
          const body = await readJson(request, 4_000);
          const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
          const password = typeof body?.password === "string" ? body.password : "";
          if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
          if (password.length < 14 || password.length > 128) {
            return json({ error: "Use a passphrase of at least 14 characters." }, 400);
          }

          const database = db();
          const existing = await database.prepare(
            "SELECT id,email_verified,plan FROM users WHERE email=?",
          ).bind(email).first<{ id: string; email_verified: number; plan: string }>();
          if (existing) {
            if (!existing.email_verified && existing.plan !== "demo") {
              const sent = await sendVerification(request, email, existing.id);
              if (!sent) return json({ error: "Email verification is temporarily unavailable. Please try again later." }, 503);
            }
            return json({
              ok: true,
              verificationRequired: true,
              message: "If this address can be registered, a verification link has been sent. Check your inbox and spam folder.",
            }, 202);
          }

          const env = (await import("@/lib/bindings.server")).bindings();
          if (!env.DB || !env.RESEND_API_KEY || !env.MAIL_FROM) {
            return json({ error: "Account creation is temporarily unavailable. Please try again later." }, 503);
          }

          const userId = `usr_${crypto.randomUUID().replace(/-/g, "")}`;
          const organizationId = `org_${crypto.randomUUID().replace(/-/g, "")}`;
          const membershipId = `mem_${crypto.randomUUID().replace(/-/g, "")}`;
          const passwordHash = await hashPassword(password);
          await database.batch([
            database.prepare("INSERT INTO users (id,email,password_hash,email_verified,plan) VALUES (?,?,?,0,'free')")
              .bind(userId, email, passwordHash),
            database.prepare("INSERT INTO organizations (id,name,organization_type,created_by,is_personal) VALUES (?, 'Personal workspace', 'personal', ?, 1)")
              .bind(organizationId, userId),
            database.prepare("INSERT INTO organization_memberships (id,organization_id,user_id,role) VALUES (?,?,?,'owner')")
              .bind(membershipId, organizationId, userId),
            database.prepare("INSERT INTO organization_workspaces (organization_id,data_json,version) VALUES (?,?,1)")
              .bind(organizationId, JSON.stringify({
                clients: [], leads: [], savedProposals: [], projects: [], expenses: [], tasks: [],
                timeEntries: [], scopeChanges: [], paymentRecords: [], notificationReadIds: [],
                mutedNotificationCategories: [], currency: "USD",
                rateInputs: { monthlyPay: "4200", expenses: "650", hours: "90", projectHours: "24", contingency: "15", targetMargin: "20" },
                proposal: { client: "", project: "", deliverables: "", timeline: "", amount: "", terms: "", leadId: "" },
              })),
          ]);

          const sent = await sendVerification(request, email, userId);
          if (!sent) {
            await database.batch([
              database.prepare("DELETE FROM organizations WHERE id=? AND created_by=?").bind(organizationId, userId),
              database.prepare("DELETE FROM users WHERE id=? AND email_verified=0").bind(userId),
            ]);
            return json({ error: "We could not send your verification email. Your account was not activated. Please try again." }, 503);
          }

          return json({
            ok: true,
            verificationRequired: true,
            message: "Your workspace is ready. Verify your email using the link we just sent, then sign in.",
          }, 201);
        } catch (error) {
          const message = error instanceof Error && error.message.includes("UNIQUE")
            ? "If this address can be registered, a verification link has been sent. Check your inbox and spam folder."
            : "Account creation is temporarily unavailable. Please try again later.";
          return json({ error: message }, 503);
        }
      },
    },
  },
});
