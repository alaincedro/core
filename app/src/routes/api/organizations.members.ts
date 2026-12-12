import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin } from "@/lib/accounts.server";

type Membership = { role: "owner" | "admin" | "member" };
type MemberRow = { user_id: string; email: string; role: "owner" | "admin" | "member"; created_at: string };

// @ts-expect-error This file route is registered when the route tree is generated during build.
export const Route = createFileRoute("/api/organizations/members")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const organizationId = new URL(request.url).searchParams.get("organizationId");
          if (!organizationId) return json({ error: "Organization is required." }, 400);
          const database = db();
          const viewer = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, user.id).first<Membership>();
          if (!viewer) return json({ error: "You do not have access to this organization." }, 403);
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
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 3_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const userId = typeof body?.userId === "string" ? body.userId : "";
          const role = body?.role === "admin" || body?.role === "member" ? body.role : "";
          if (!organizationId || !userId || !role) return json({ error: "Member and role are required." }, 400);
          const database = db();
          const actor = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, user.id).first<Membership>();
          if (!actor || !["owner", "admin"].includes(actor.role)) {
            return json({ error: "Only organization owners and admins can change member roles." }, 403);
          }
          const target = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, userId).first<Membership>();
          if (!target) return json({ error: "Organization member not found." }, 404);
          if (target.role === "owner") return json({ error: "The organization owner role cannot be changed here." }, 403);
          if (role === "admin" && actor.role !== "owner") {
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
        } catch {
          return json({ error: "Member role could not be updated." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          const body = await readJson(request, 3_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const userId = typeof body?.userId === "string" ? body.userId : "";
          if (!organizationId || !userId) return json({ error: "Member is required." }, 400);
          if (userId === user.id) return json({ error: "You cannot remove yourself from this screen." }, 400);
          const database = db();
          const actor = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, user.id).first<Membership>();
          if (!actor || !["owner", "admin"].includes(actor.role)) {
            return json({ error: "Only organization owners and admins can remove members." }, 403);
          }
          const target = await database.prepare(
            "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
          ).bind(organizationId, userId).first<Membership>();
          if (!target) return json({ error: "Organization member not found." }, 404);
          if (target.role === "owner") return json({ error: "The organization owner cannot be removed." }, 403);
          if (actor.role === "admin" && target.role !== "member") {
            return json({ error: "Admins can only remove regular members." }, 403);
          }
          const removed = await database.prepare(
            "DELETE FROM organization_memberships WHERE organization_id=? AND user_id=? AND role!='owner' AND EXISTS (SELECT 1 FROM organization_memberships actor WHERE actor.organization_id=? AND actor.user_id=? AND actor.role IN ('owner','admin') AND (actor.role='owner' OR organization_memberships.role='member'))",
          ).bind(organizationId, userId, organizationId, user.id).run();
          if (!removed.meta.changes) {
            return json({ error: "Your permissions or the target member's role changed. Refresh and try again." }, 409);
          }
          return json({ ok: true, userId });
        } catch {
          return json({ error: "Member could not be removed." }, 503);
        }
      },
    },
  },
});
