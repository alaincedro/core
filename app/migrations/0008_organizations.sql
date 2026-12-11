-- Universal organization foundation.
-- Existing accounts receive a personal organization; their current workspace data is copied
-- without deleting or changing the legacy user-scoped workspace.
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 80),
  organization_type TEXT NOT NULL DEFAULT 'business',
  industry TEXT,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  is_personal INTEGER NOT NULL DEFAULT 0 CHECK (is_personal IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_organizations_one_personal_per_owner
  ON organizations(created_by) WHERE is_personal = 1;

CREATE TABLE IF NOT EXISTS organization_memberships (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_organization_memberships_user
  ON organization_memberships(user_id, organization_id);

CREATE TABLE IF NOT EXISTS organization_workspaces (
  organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  data_json TEXT NOT NULL DEFAULT '{}',
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Backfill one personal organization and owner membership for every existing account.
INSERT OR IGNORE INTO organizations (id, name, organization_type, created_by, is_personal)
SELECT 'org_' || lower(hex(randomblob(16))), 'Personal workspace', 'personal', id, 1
FROM users;

INSERT OR IGNORE INTO organization_memberships (id, organization_id, user_id, role)
SELECT 'mem_' || lower(hex(randomblob(16))), id, created_by, 'owner'
FROM organizations
WHERE is_personal = 1;

-- Copy existing workspace snapshots into the organization layer. Keep legacy rows intact
-- until the application has completed a separately tested cutover.
INSERT OR IGNORE INTO organization_workspaces (organization_id, data_json, version, updated_at)
SELECT o.id, w.data_json, COALESCE(w.version, 1), COALESCE(w.updated_at, datetime('now'))
FROM workspaces w
JOIN organizations o ON o.created_by = w.user_id AND o.is_personal = 1;
