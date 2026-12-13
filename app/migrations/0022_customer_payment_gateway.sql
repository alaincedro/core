-- Customer payment processing is separate from CORE Pro subscription billing.
-- Credentials are encrypted by the application before they are stored here.
-- No card numbers, CVVs or other payment credentials are stored in these tables.

CREATE TABLE IF NOT EXISTS commerce_payment_connections (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('flutterwave')),
  encrypted_secret_key TEXT NOT NULL,
  secret_key_iv TEXT NOT NULL,
  encrypted_webhook_hash TEXT NOT NULL,
  webhook_hash_iv TEXT NOT NULL,
  environment TEXT NOT NULL CHECK (environment IN ('sandbox','live')),
  status TEXT NOT NULL DEFAULT 'disabled' CHECK (status IN ('disabled','active')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS commerce_payment_attempts (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  order_id TEXT NOT NULL REFERENCES commerce_orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('flutterwave')),
  tx_ref TEXT NOT NULL UNIQUE,
  provider_transaction_id TEXT,
  checkout_url TEXT,
  amount REAL NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL CHECK (length(currency) = 3),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','reversed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  verified_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_commerce_payment_provider_transaction
  ON commerce_payment_attempts (provider, provider_transaction_id)
  WHERE provider_transaction_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_commerce_payment_attempts_order
  ON commerce_payment_attempts (organization_id, order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS commerce_payment_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provider TEXT NOT NULL CHECK (provider IN ('flutterwave')),
  event_id TEXT NOT NULL,
  payload_sha256 TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT,
  UNIQUE (provider, event_id)
);
