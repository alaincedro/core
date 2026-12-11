-- Secure, expiring client-facing proposal links.
-- Only SHA-256 token hashes are stored; the raw bearer token is returned once to the workspace owner.
CREATE TABLE IF NOT EXISTS shared_proposals (
  token_hash TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  proposal_id INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at INTEGER NOT NULL,
  viewed_at TEXT,
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  response_status TEXT CHECK (response_status IN ('accepted', 'declined')),
  responded_at TEXT,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_shared_proposals_org_proposal
  ON shared_proposals(organization_id, proposal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_shared_proposals_expiry
  ON shared_proposals(expires_at);
