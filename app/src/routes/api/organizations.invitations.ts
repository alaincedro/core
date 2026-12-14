import { createFileRoute } from "@tanstack/react-router";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { withSameOriginUser, db, getOrganizationMembership, requireOrganizationAccess, isValidEmail, json, normalizeEmail, randomToken, readJson, readOrganizationRequest, sendAccountEmail, sha256 } from "@/lib/accounts.server";

type InvitationRow = {
  id: string;
  email: string;
  role: "admin" | "member";
  expires_at: number;
  created_at: string;
};

const htmlEscapes: Record<string, string> = {
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
};
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => htmlEscapes[character] || character);

export const Route = createFileRoute("/api/organizations/invitations")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const access = await requireOrganizationAccess(request, {
            notMemberMessage: "Only organization owners and admins can manage invitations.",
          });
          if (access instanceof Response) return access;
          const { organizationId, membership } = access;
          if (!hasOrganizationCapability(membership.role, "invitations.manage")) {
            return json({ error: "Only organization owners and admins can manage invitations." }, 403);
          }
          const result = await db().prepare(
            "SELECT id,email,role,expires_at,created_at FROM organization_invitations WHERE organization_id=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>? ORDER BY created_at DESC",
          ).bind(organizationId, Math.floor(Date.now() / 1000)).all<InvitationRow>();
          return json({ invitations: result.results || [] });
        } catch {
          return json({ error: "Invitations could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const { body, organizationId } = await readOrganizationRequest(request, 4_000);
            const email = normalizeEmail(body?.email);
            const role = body?.role === "admin" ? "admin" : body?.role === "member" ? "member" : "";
            if (!organizationId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !role) {
              return json({ error: "Enter a valid email address and invitation role." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "invitations.manage")) {
              return json({ error: "Only organization owners and admins can invite people." }, 403);
            }
            if (role === "admin" && !hasOrganizationCapability(membership.role, "invitations.invite_admin")) {
              return json({ error: "Only the organization owner can invite an admin." }, 403);
            }
            const organization = await db().prepare(
              "SELECT name FROM organizations WHERE id=?",
            ).bind(organizationId).first<{ name: string }>();
            if (!organization) return json({ error: "Organization not found." }, 404);
            const existingUser = await db().prepare(
              "SELECT u.id FROM users u JOIN organization_memberships m ON m.user_id=u.id WHERE m.organization_id=? AND lower(u.email)=?",
            ).bind(organizationId, email).first<{ id: string }>();
            if (existingUser) return json({ error: "This person is already a member of the organization." }, 409);
            const now = Math.floor(Date.now() / 1000);
            await db().prepare(
              "UPDATE organization_invitations SET revoked_at=datetime('now') WHERE organization_id=? AND email=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at<=?",
            ).bind(organizationId, email, now).run();
            const pending = await db().prepare(
              "SELECT id FROM organization_invitations WHERE organization_id=? AND email=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>?",
            ).bind(organizationId, email, now).first<{ id: string }>();
            if (pending) return json({ error: "There is already an active invitation for this email address." }, 409);

            const token = randomToken();
            const tokenHash = await sha256(token);
            const id = `inv_${crypto.randomUUID().replace(/-/g, "")}`;
            const expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
            const inserted = await db().prepare(
              "INSERT INTO organization_invitations (id,organization_id,email,role,token_hash,invited_by,expires_at) SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM organization_memberships actor WHERE actor.organization_id=? AND actor.user_id=? AND actor.role IN ('owner','admin') AND (?!='admin' OR actor.role='owner'))",
            ).bind(id, organizationId, email, role, tokenHash, user.id, expiresAt, organizationId, user.id, role).run();
            if (!inserted.meta.changes) {
              return json({ error: "Your organization permissions changed. Refresh and try again." }, 403);
            }

            const inviteUrl = new URL("/accept-invitation", request.url);
            inviteUrl.searchParams.set("token", token);
            const emailSent = await sendAccountEmail(
              email,
              `Invitation to join ${organization.name} on Core`,
              `<p>You have been invited to join <strong>${escapeHtml(organization.name)}</strong> on Core as an ${role === "admin" ? "administrator" : "member"}.</p><p><a href="${escapeHtml(inviteUrl.toString())}">Accept invitation</a></p><p>This invitation expires in seven days and can only be accepted by the invited email address after signing in.</p>`,
            );
            return json({
              invitation: { id, email, role, expiresAt },
              inviteUrl: inviteUrl.toString(),
              emailSent,
            }, 201);
          });
        } catch {
          return json({ error: "Invitation could not be created." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 2_000);
            const invitationId = typeof body?.invitationId === "string" ? body.invitationId : "";
            if (!invitationId) return json({ error: "Invitation is required." }, 400);
            const invitation = await db().prepare(
              "SELECT organization_id FROM organization_invitations WHERE id=? AND accepted_at IS NULL AND revoked_at IS NULL",
            ).bind(invitationId).first<{ organization_id: string }>();
            if (!invitation) return json({ error: "Pending invitation not found." }, 404);
            const membership = await getOrganizationMembership(invitation.organization_id, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "invitations.manage")) {
              return json({ error: "Only organization owners and admins can revoke invitations." }, 403);
            }
            const revoked = await db().prepare(
              "UPDATE organization_invitations SET revoked_at=datetime('now') WHERE id=? AND accepted_at IS NULL AND revoked_at IS NULL AND EXISTS (SELECT 1 FROM organization_memberships actor WHERE actor.organization_id=organization_invitations.organization_id AND actor.user_id=? AND actor.role IN ('owner','admin'))",
            ).bind(invitationId, user.id).run();
            if (!revoked.meta.changes) {
              return json({ error: "Your organization permissions changed. Refresh and try again." }, 409);
            }
            return json({ ok: true });
          });
        } catch {
          return json({ error: "Invitation could not be revoked." }, 503);
        }
      },
    },
  },
});
