-- allow-destructive
-- Preserve invitation audit history without permanently blocking account deletion.
-- Outstanding links issued by a deleted account are revoked by the deletion flow;
-- inviter references on historical rows become NULL rather than restricting deletion.

CREATE TABLE account_invitations_new (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  expires_at INTEGER NOT NULL,
  accepted_at TEXT,
  accepted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO account_invitations_new
  (id,email,token_hash,invited_by,expires_at,accepted_at,accepted_by,revoked_at,created_at)
SELECT
  id,email,token_hash,invited_by,expires_at,accepted_at,accepted_by,revoked_at,created_at
FROM account_invitations;

DROP TABLE account_invitations;
ALTER TABLE account_invitations_new RENAME TO account_invitations;

CREATE INDEX idx_account_invitations_pending
  ON account_invitations(email, expires_at);

CREATE UNIQUE INDEX idx_account_invitations_one_pending_email
  ON account_invitations(lower(email))
  WHERE accepted_at IS NULL AND revoked_at IS NULL;

CREATE TABLE organization_invitations_new (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member')),
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  expires_at INTEGER NOT NULL,
  accepted_at TEXT,
  accepted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO organization_invitations_new
  (id,organization_id,email,role,token_hash,invited_by,expires_at,accepted_at,accepted_by,revoked_at,created_at)
SELECT
  id,organization_id,email,role,token_hash,invited_by,expires_at,accepted_at,accepted_by,revoked_at,created_at
FROM organization_invitations;

DROP TABLE organization_invitations;
ALTER TABLE organization_invitations_new RENAME TO organization_invitations;

CREATE INDEX idx_org_invitations_pending
  ON organization_invitations(organization_id, email, expires_at);

CREATE UNIQUE INDEX idx_org_invitations_one_pending_email
  ON organization_invitations(organization_id, email)
  WHERE accepted_at IS NULL AND revoked_at IS NULL;
