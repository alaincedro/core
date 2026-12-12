-- Append-only platform-owner audit events. Never store customer workspace content or secrets.
CREATE TABLE IF NOT EXISTS platform_audit_events (
  id TEXT PRIMARY KEY,
  occurred_at INTEGER NOT NULL,
  actor_user_id TEXT,
  actor_email TEXT NOT NULL,
  event_type TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_platform_audit_events_time
  ON platform_audit_events (occurred_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_platform_audit_events_type_time
  ON platform_audit_events (event_type, occurred_at DESC);
