import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  createSession,
  db,
  hashPassword,
  json,
  readJson,
  sameOrigin,
  sessionCookie,
  sha256,
} from "@/lib/accounts.server";

// @ts-expect-error This file route is registered when the route tree is generated during build.
export const Route = createFileRoute("/api/auth/accept-account-invitation")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "accept-account-invitation", 5))) {
          return json({ error: "Too many attempts. Request a fresh invitation later." }, 429);
        }
        const body = await readJson(request, 4_000);
        const token = typeof body?.token === "string" ? body.token : "";
        const password = typeof body?.password === "string" ? body.password : "";
        if (token.length < 30 || token.length > 128) {
          return json({ error: "This invitation is invalid or expired." }, 400);
        }
        if (password.length < 14 || password.length > 128) {
          return json({ error: "Use a passphrase of at least 14 characters." }, 400);
        }

        try {
          const tokenHash = await sha256(token);
          const passwordHash = await hashPassword(password);
          const userId = `usr_${crypto.randomUUID().replace(/-/g, "")}`;
          const organizationId = `org_${crypto.randomUUID().replace(/-/g, "")}`;
          const membershipId = `mem_${crypto.randomUUID().replace(/-/g, "")}`;
          const database = db();
          const results = await database.batch([
            database.prepare(
              "UPDATE account_invitations SET accepted_at=datetime('now') WHERE token_hash=? AND expires_at>? AND accepted_at IS NULL AND revoked_at IS NULL AND NOT EXISTS (SELECT 1 FROM users WHERE lower(email)=lower(account_invitations.email)) RETURNING email",
            ).bind(tokenHash, Math.floor(Date.now() / 1000)),
            database.prepare(
              "INSERT INTO users (id,email,password_hash,email_verified,plan) SELECT ?,email,?,1,'free' FROM account_invitations WHERE token_hash=? AND accepted_at IS NOT NULL AND accepted_by IS NULL RETURNING id",
            ).bind(userId, passwordHash, tokenHash),
            database.prepare(
              "UPDATE account_invitations SET accepted_by=? WHERE token_hash=? AND accepted_at IS NOT NULL AND accepted_by IS NULL AND EXISTS (SELECT 1 FROM users WHERE id=? AND lower(email)=lower(account_invitations.email))",
            ).bind(userId, tokenHash, userId),
            database.prepare(
              "INSERT INTO organizations (id,name,organization_type,created_by,is_personal) SELECT ?, 'Personal workspace', 'personal', ?, 1 WHERE EXISTS (SELECT 1 FROM users WHERE id=?)",
            ).bind(organizationId, userId, userId),
            database.prepare(
              "INSERT INTO organization_memberships (id,organization_id,user_id,role) SELECT ?,?,?,'owner' WHERE EXISTS (SELECT 1 FROM users WHERE id=?)",
            ).bind(membershipId, organizationId, userId, userId),
            database.prepare(
              "INSERT INTO organization_workspaces (organization_id,data_json,version) SELECT ?,?,1 WHERE EXISTS (SELECT 1 FROM users WHERE id=?)",
            ).bind(organizationId, JSON.stringify({ clients: [], leads: [], savedProposals: [], projects: [], expenses: [], tasks: [], timeEntries: [], scopeChanges: [], paymentRecords: [], notificationReadIds: [], mutedNotificationCategories: [], currency: "USD", rateInputs: { monthlyPay: "4200", expenses: "650", hours: "90", projectHours: "24", contingency: "15", targetMargin: "20" }, proposal: { client: "", clientEmail: "", project: "", deliverables: "", timeline: "", amount: "", terms: "", leadId: "" } }), userId),
          ]);
          const created = results[1]?.results?.[0] as { id: string } | undefined;
          if (!created) return json({ error: "This invitation is invalid, expired, already used, or the email already has an account." }, 400);
          const session = await createSession(userId);
          return json({ ok: true }, 201, { "Set-Cookie": sessionCookie(session) });
        } catch {
          return json({ error: "Your account could not be created. Please request a new invitation." }, 503);
        }
      },
    },
  },
});
