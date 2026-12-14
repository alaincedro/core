import { createFileRoute } from "@tanstack/react-router";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { withSameOriginUser, db, getOrganizationMembership, requireOrganizationAccess, json, readJson, } from "@/lib/accounts.server";

type MemberRow = { user_id: string; email: string; role: "owner" | "admin" | "member"; created_at: string };

export const Route = createFileRoute("/api/organizations/members")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const access = await requireOrganizationAccess(request, {
            notMemberMessage: "You do not have access to this organization.",
          });
          if (access instanceof Response) return access;
          const { organizationId, membership: viewer } = access;
          if (!hasOrganizationCapability(viewer.role, "members.read")) return json({ error: "You do not have permission to view organization members." }, 403);
          const database = db();
          const result = await database.prepare(
            "SELECT m.user_id,u.email,m.role,m.created_at FROM organization_memberships m JOIN users u ON u.id=m.user_id WHERE m.organization_id=? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,u.email COLLATE NOCASE",
          ).bind(organizationId).all<MemberRow>();
          return json({
            viewerRole: viewer.role,
            members: (result.results || []).map((member) => ({
              userId: member.user_id,
              email: member.email,
              role: member.role,
              joinedAt: member.created_at,
            })),
          });
        } catch {
          return json({ error: "Organization members could not be loaded." }, 503);
        }
      },
      PATCH: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 3_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const userId = typeof body?.userId === "string" ? body.userId : "";
            const role = body?.role === "admin" || body?.role === "member" ? body.role : "";
            if (!organizationId || !userId || !role) return json({ error: "Member and role are required." }, 400);
            const database = db();
            const actor = await getOrganizationMembership(organizationId, user.id);
            if (!actor || !hasOrganizationCapability(actor.role, "members.manage")) {
              return json({ error: "Only organization owners and admins can change member roles." }, 403);
            }
            const target = await getOrganizationMembership(organizationId, userId);
            if (!target) return json({ error: "Organization member not found." }, 404);
            if (target.role === "owner") return json({ error: "The organization owner role cannot be changed here." }, 403);
            if (role === "admin" && !hasOrganizationCapability(actor.role, "members.grant_admin")) {
              return json({ error: "Only the organization owner can grant admin access." }, 403);
            }
            if (actor.role === "admin" && target.role !== "member") {
              return json({ error: "Admins can only manage regular members." }, 403);
            }
            const updated = await database.prepare(
              "UPDATE organization_memberships SET role=? WHERE organization_id=? AND user_id=? AND role!='owner' AND EXISTS (SELECT 1 FROM organization_memberships actor WHERE actor.organization_id=? AND actor.user_id=? AND actor.role IN ('owner','admin') AND (?!='admin' OR actor.role='owner') AND (actor.role='owner' OR organization_memberships.role='member'))",
            ).bind(role, organizationId, userId, organizationId, user.id, role).run();
            if (!updated.meta.changes) {
              return json({ error: "Your permissions or the target member's role changed. Refresh and try again." }, 409);
            }
            return json({ ok: true, userId, role });
          });
        } catch {
          return json({ error: "Member role could not be updated." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 3_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const rawIds = Array.isArray(body?.userIds) ? body.userIds : [body?.userId];
            if (!organizationId || !rawIds.length || rawIds.length > 100 ||
              !rawIds.every((value) => typeof value === "string" && value.length > 0 && value.length <= 128)) {
              return json({ error: "Choose between 1 and 100 valid members." }, 400);
            }
            const userIds = [...new Set(rawIds as string[])];
            if (userIds.includes(user.id)) return json({ error: "You cannot remove yourself from this screen." }, 400);
            const database = db();
            const actor = await getOrganizationMembership(organizationId, user.id);
            if (!actor || !hasOrganizationCapability(actor.role, "members.manage")) {
              return json({ error: "Only organization owners and admins can remove members." }, 403);
            }
            const placeholders = userIds.map(() => "?").join(",");
            const targets = await database.prepare(
              "SELECT user_id,role FROM organization_memberships WHERE organization_id=? AND user_id IN (" + placeholders + ")",
            ).bind(organizationId, ...userIds).all<{ user_id: string; role: string }>();
            if ((targets.results || []).length !== userIds.length) return json({ error: "One or more members no longer belong to this organization. Refresh and try again." }, 409);
            if ((targets.results || []).some((target) => target.role === "owner")) return json({ error: "The organization owner cannot be removed." }, 403);
            if (actor.role === "admin" && (targets.results || []).some((target) => target.role !== "member")) {
              return json({ error: "Admins can only remove regular members." }, 403);
            }
            const removed = await database.prepare(
              "DELETE FROM organization_memberships WHERE organization_id=? AND user_id IN (" + placeholders + ") AND role!='owner' AND (SELECT COUNT(*) FROM organization_memberships targets WHERE targets.organization_id=? AND targets.user_id IN (" + placeholders + ") AND targets.role!='owner' AND (?='owner' OR targets.role='member'))=? AND EXISTS (SELECT 1 FROM organization_memberships actor WHERE actor.organization_id=? AND actor.user_id=? AND actor.role IN ('owner','admin') AND (actor.role='owner' OR organization_memberships.role='member'))",
            ).bind(organizationId, ...userIds, organizationId, ...userIds, actor.role, userIds.length, organizationId, user.id).run();
            if (removed.meta.changes !== userIds.length) {
              return json({ error: "Your permissions or a target member's role changed. Refresh and try again." }, 409);
            }
            return json({ ok: true, userIds, removed: removed.meta.changes });
          });
        } catch {
          return json({ error: "Member could not be removed." }, 503);
        }
      },
    },
  },
});
