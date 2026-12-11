-- Private, email-bound invitations for new Core accounts.
-- Public registration remains disabled; only the verified platform owner can issue these.
CREATE TABLE IF NOT EXISTS account_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  expires_at INTEGER NOT NULL,
  accepted_at TEXT,
  accepted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_account_invitations_pending
  ON account_invitations(email, expires_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_account_invitations_one_pending_email
  ON account_invitations(lower(email))
  WHERE accepted_at IS NULL AND revoked_at IS NULL;
