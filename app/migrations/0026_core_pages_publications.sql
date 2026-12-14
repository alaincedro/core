-- Immutable CORE Pages publications and an append-only lifecycle event trail.
ALTER TABLE pages ADD COLUMN current_publication_id TEXT;

CREATE TABLE IF NOT EXISTS page_publications (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  version INTEGER NOT NULL CHECK (version >= 1),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 120),
  slug TEXT NOT NULL CHECK (length(slug) BETWEEN 3 AND 30),
  page_type TEXT NOT NULL CHECK (page_type IN ('business','personal','portfolio','booking','landing','organization')),
  content_json TEXT NOT NULL,
  published_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (page_id, version)
);

CREATE INDEX IF NOT EXISTS idx_page_publications_page_version
  ON page_publications (page_id, version DESC);
CREATE INDEX IF NOT EXISTS idx_page_publications_public_slug
  ON page_publications (slug COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS page_publication_events (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('published','unpublished','restored')),
  publication_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_page_publication_events_page_created
  ON page_publication_events (page_id, created_at DESC);

CREATE TRIGGER IF NOT EXISTS page_publications_immutable_update
BEFORE UPDATE ON page_publications
BEGIN
  SELECT RAISE(ABORT, 'Page publications are immutable');
END;

CREATE TRIGGER IF NOT EXISTS page_publication_events_immutable_update
BEFORE UPDATE ON page_publication_events
BEGIN
  SELECT RAISE(ABORT, 'Page publication events are immutable');
END;
