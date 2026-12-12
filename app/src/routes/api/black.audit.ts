import { createFileRoute } from "@tanstack/react-router";
import { currentBlackUser, db, json } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

export const Route = createFileRoute("/api/black/audit")({
  server: { handlers: {
    GET: async ({ request }) => {
      try {
        const user = await currentBlackUser(request);
        const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv).BLACK_OWNER_EMAIL?.trim().toLowerCase();
        if (!ownerEmail || !user || user.email_verified !== 1 || user.email.toLowerCase() !== ownerEmail) {
          return json({ error: "Not found." }, 404);
        }
        const params = new URL(request.url).searchParams;
        const rawPage = Number(params.get("page") || 1);
        const page = Number.isFinite(rawPage) ? Math.max(1, Math.min(10_000, Math.floor(rawPage))) : 1;
        const pageSize = 25;
        const eventType = (params.get("eventType") || "").trim().slice(0, 80);
        const where = eventType ? "WHERE event_type=?" : "";
        const countQuery = db().prepare(`SELECT COUNT(*) AS count FROM platform_audit_events ${where}`);
        const count = await (eventType ? countQuery.bind(eventType) : countQuery).first<{count:number}>();
        const listQuery = db().prepare(
          `SELECT id,occurred_at AS occurredAt,actor_email AS actorEmail,event_type AS eventType,entity_type AS entityType,entity_id AS entityId,metadata_json AS metadataJson FROM platform_audit_events ${where} ORDER BY occurred_at DESC,id DESC LIMIT ? OFFSET ?`,
        );
        const rows = await (eventType ? listQuery.bind(eventType,pageSize,(page-1)*pageSize) : listQuery.bind(pageSize,(page-1)*pageSize)).all<{
          id:string; occurredAt:number; actorEmail:string; eventType:string; entityType:string|null; entityId:string|null; metadataJson:string;
        }>();
        return json({ events: rows.results ?? [], page, pageSize, total: count?.count ?? 0, totalPages: Math.ceil((count?.count ?? 0)/pageSize) });
      } catch (error) {
        console.error("Black audit history unavailable", error);
        return json({ error: "Audit history is temporarily unavailable." }, 503);
      }
    },
  }},
});
