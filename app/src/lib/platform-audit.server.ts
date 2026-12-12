import { db } from "@/lib/accounts.server";

type AuditInput = {
  actorUserId?: string | null;
  actorEmail: string;
  eventType: string;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
};

// Audit writes are best-effort: an audit storage fault must not interrupt a valid auth flow.
export async function recordPlatformAudit(input: AuditInput) {
  try {
    const metadata = JSON.stringify(input.metadata ?? {});
    await db().prepare(
      "INSERT INTO platform_audit_events (id,occurred_at,actor_user_id,actor_email,event_type,entity_type,entity_id,metadata_json) VALUES (?,?,?,?,?,?,?,?)",
    ).bind(
      crypto.randomUUID(),
      Math.floor(Date.now() / 1000),
      input.actorUserId ?? null,
      input.actorEmail.trim().toLowerCase(),
      input.eventType,
      input.entityType ?? null,
      input.entityId ?? null,
      metadata,
    ).run();
  } catch (error) {
    console.error("Platform audit event could not be recorded", error);
  }
}
