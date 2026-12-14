import { createFileRoute } from "@tanstack/react-router";
import { db, json, readJson, requireBlackUser, sameOrigin } from "@/lib/accounts.server";

const organizationTypes = new Set(["business", "agency", "nonprofit", "education", "public-sector", "team", "personal"]);

export const Route = createFileRoute("/api/black/directory")({
  server: {
    handlers: {
      PATCH: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const actor = await requireBlackUser(request);
          if (actor instanceof Response) return actor;
          const body = await readJson(request, 4_000);
          const action = typeof body?.action === "string" ? body.action : "";
          const database = db();
          const now = Math.floor(Date.now() / 1000);
          const audit = (eventType: string, entityType: string, entityId: string, metadata: Record<string, unknown>) =>
            database.prepare(
              "INSERT INTO platform_audit_events (id,occurred_at,actor_user_id,actor_email,event_type,entity_type,entity_id,metadata_json) VALUES (?,?,?,?,?,?,?,?)",
            ).bind("aud_" + crypto.randomUUID().replace(/-/g, ""), now, actor.id, actor.email, eventType, entityType, entityId, JSON.stringify(metadata));

          if (action === "revokeAccountSessions") {
            const userId = typeof body?.userId === "string" ? body.userId : "";
            if (!/^[a-zA-Z0-9_-]{1,128}$/.test(userId)) return json({ error: "Choose a valid account." }, 400);
            const target = await database.prepare("SELECT id,email FROM users WHERE id=? AND plan!='demo'")
              .bind(userId).first<{ id: string; email: string }>();
            if (!target) return json({ error: "Account not found." }, 404);
            const result = await database.batch([
              database.prepare("DELETE FROM sessions WHERE user_id=?").bind(userId),
              audit("black.account.sessions_revoked", "account", userId, { email: target.email }),
            ]);
            return json({ revokedSessions: result[0]?.meta?.changes ?? 0, accountId: userId });
          }

          if (action === "updateOrganization") {
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const name = typeof body?.name === "string" ? body.name.trim() : "";
            const type = typeof body?.type === "string" ? body.type : "";
            const industry = typeof body?.industry === "string" ? body.industry.trim() : "";
            if (!/^org_[a-zA-Z0-9]{8,80}$/.test(organizationId) || name.length < 2 || name.length > 80 ||
              !organizationTypes.has(type) || industry.length > 80) {
              return json({ error: "Enter a valid organization name, type and industry." }, 400);
            }
            const existing = await database.prepare(
              "SELECT id,name,organization_type,industry,is_personal FROM organizations WHERE id=?",
            ).bind(organizationId).first<{ id: string; name: string; organization_type: string; industry: string | null; is_personal: number }>();
            if (!existing) return json({ error: "Organization not found." }, 404);
            if ((existing.is_personal === 1 && type !== "personal") || (existing.is_personal !== 1 && type === "personal")) {
              return json({ error: "The organization type cannot cross the personal-workspace boundary." }, 409);
            }
            const result = await database.batch([
              database.prepare("UPDATE organizations SET name=?,organization_type=?,industry=? WHERE id=? AND name=? AND organization_type=?")
                .bind(name, type, industry || null, organizationId, existing.name, existing.organization_type),
              audit("black.organization.updated", "organization", organizationId, {
                previousName: existing.name, name, previousType: existing.organization_type, type,
              }),
            ]);
            if (!result[0]?.meta?.changes) return json({ error: "Organization changed elsewhere. Refresh and try again." }, 409);
            return json({ updated: true, organizationId, name, type, industry: industry || null });
          }
          return json({ error: "Choose a supported administration action." }, 400);
        } catch {
          return json({ error: "The platform directory change could not be completed." }, 503);
        }
      },
    },
  },
});
