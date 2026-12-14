-- Immutable publication snapshots and tenant-scoped Page lifecycle audit history.
CREATE TABLE IF NOT EXISTS page_publications (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE RESTRICT,
  page_version INTEGER NOT NULL CHECK (page_version >= 1),
  slug TEXT NOT NULL,
  page_type TEXT NOT NULL CHECK (page_type IN ('business','personal','portfolio','booking','landing','organization')),
  name TEXT NOT NULL,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL,
  published_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  is_current INTEGER NOT NULL DEFAULT 1 CHECK (is_current IN (0,1)),
  UNIQUE (page_id, page_version)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_page_publications_current
  ON page_publications (page_id) WHERE is_current = 1;
CREATE INDEX IF NOT EXISTS idx_page_publications_public_slug
  ON page_publications (slug, is_current, published_at DESC);

CREATE TABLE IF NOT EXISTS page_audit_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE RESTRICT,
  actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('published','unpublished','archived')),
  metadata_json TEXT NOT NULL DEFAULT '{}',
  occurred_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_page_audit_organization_time
  ON page_audit_events (organization_id, occurred_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_page_audit_page_time
  ON page_audit_events (page_id, occurred_at DESC, id DESC);
