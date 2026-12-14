import { createFileRoute } from "@tanstack/react-router";
import { withSameOriginUser, clearSessionCookie, db, json, readJson, } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            if (user.plan === "demo") return json({ error: "The demo account cannot be deleted." }, 403);

            const body = await readJson(request, 2_000);
            if (body?.confirm !== "DELETE") return json({ error: "Confirmation required." }, 400);

            const database = db();
            const [ownedOrganization, sharedPersonalWorkspace, pendingPaymentAttempt] = await Promise.all([
              database.prepare(
                "SELECT id FROM organizations WHERE created_by=? AND is_personal=0 LIMIT 1",
              ).bind(user.id).first<{ id: string }>(),
              database.prepare(
                "SELECT m.user_id FROM organization_memberships m JOIN organizations o ON o.id=m.organization_id WHERE o.created_by=? AND o.is_personal=1 AND m.user_id!=? LIMIT 1",
              ).bind(user.id, user.id).first<{ user_id: string }>(),
              database.prepare(
                "SELECT a.id FROM commerce_payment_attempts a JOIN organizations o ON o.id=a.organization_id WHERE o.created_by=? AND o.is_personal=1 AND a.status='pending' LIMIT 1",
              ).bind(user.id).first<{ id: string }>(),
            ]);

            if (ownedOrganization) {
              return json({
                error: "This account still owns an organization. Transfer organization ownership before deleting the account.",
              }, 409);
            }
            if (sharedPersonalWorkspace) {
              return json({
                error: "Other people still belong to this personal workspace. Remove them or transfer the workspace before deleting the account.",
              }, 409);
            }
            if (pendingPaymentAttempt) {
              return json({
                error: "Resolve or allow the pending customer payment to finish before deleting this account. This protects payment reconciliation.",
              }, 409);
            }

            // Delete the personal organization first so its restrictive owner foreign key
            // cannot strand an otherwise deletable account. D1 batches are transactional.
            await database.batch([
              // Preserve invitation audit history while cancelling any links that
              // have not yet been accepted. The migration makes invited_by nullable
              // with ON DELETE SET NULL so deleting the issuer cannot strand the account.
              database.prepare(
                "UPDATE account_invitations SET revoked_at=datetime('now') WHERE invited_by=? AND accepted_at IS NULL AND revoked_at IS NULL",
              ).bind(user.id),
              database.prepare(
                "UPDATE organization_invitations SET revoked_at=datetime('now') WHERE invited_by=? AND accepted_at IS NULL AND revoked_at IS NULL",
              ).bind(user.id),
              database.prepare(
                "DELETE FROM organizations WHERE created_by=? AND is_personal=1 AND NOT EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=organizations.id AND user_id!=?)",
              ).bind(user.id, user.id),
              database.prepare("DELETE FROM sessions WHERE user_id=?").bind(user.id),
              database.prepare("DELETE FROM email_tokens WHERE user_id=?").bind(user.id),
              database.prepare("DELETE FROM magic_links WHERE user_id=?").bind(user.id),
              database.prepare("DELETE FROM black_magic_links WHERE user_id=?").bind(user.id),
              database.prepare("DELETE FROM workspaces WHERE user_id=?").bind(user.id),
              database.prepare("DELETE FROM users WHERE id=?").bind(user.id),
            ]);

            return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie() });
          });
        } catch {
          return json({ error: "Account could not be deleted safely. No account data was intentionally removed." }, 503);
        }
      },
    },
  },
});
