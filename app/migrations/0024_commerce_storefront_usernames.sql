-- Stable, human-readable public shop addresses.
CREATE TABLE IF NOT EXISTS commerce_storefronts (
  organization_id TEXT PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_commerce_storefronts_slug ON commerce_storefronts(slug COLLATE NOCASE);
