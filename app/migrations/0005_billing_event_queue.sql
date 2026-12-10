-- Durable inbox for Paddle webhooks. Payloads are deleted after successful processing;
-- only the compact billing_events id/type log is retained.
CREATE TABLE IF NOT EXISTS billing_event_queue (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  received_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_billing_event_queue_received
  ON billing_event_queue(received_at);
