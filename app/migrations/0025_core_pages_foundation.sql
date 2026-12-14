-- CORE Pages foundation.
-- Pages become the canonical online-presence identity. Existing shop usernames
-- are backfilled without removing the legacy storefront table or changing Commerce data.

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 2 AND 120),
  slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
  page_type TEXT NOT NULL CHECK (page_type IN ('business','personal','store','portfolio','booking','landing','organization')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived','suspended')),
  is_discoverable INTEGER NOT NULL DEFAULT 0 CHECK (is_discoverable IN (0,1)),
  summary TEXT NOT NULL DEFAULT '',
  content_json TEXT NOT NULL DEFAULT '{}',
  theme_json TEXT NOT NULL DEFAULT '{}',
  settings_json TEXT NOT NULL DEFAULT '{}',
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pages_organization_updated
  ON pages (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_pages_public_directory
  ON pages (page_type, status, is_discoverable, updated_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pages_one_store_per_organization
  ON pages (organization_id) WHERE page_type = 'store';

CREATE TABLE IF NOT EXISTS page_routes (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  path TEXT NOT NULL,
  title TEXT NOT NULL,
  content_json TEXT NOT NULL DEFAULT '{}',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  is_home INTEGER NOT NULL DEFAULT 0 CHECK (is_home IN (0,1)),
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (page_id, path)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_page_routes_one_home
  ON page_routes (page_id) WHERE is_home = 1;
CREATE INDEX IF NOT EXISTS idx_page_routes_page_published
  ON page_routes (page_id, is_published, path);

-- Backfill every existing public shop as a published Store Page. The existing
-- shop username is copied into the single canonical Pages slug registry.
INSERT OR IGNORE INTO pages (
  id, organization_id, created_by, name, slug, page_type, status,
  is_discoverable, content_json, theme_json, settings_json,
  schema_version, version, published_at, created_at, updated_at
)
SELECT
  'page_' || lower(hex(randomblob(16))),
  s.organization_id,
  o.created_by,
  o.name,
  s.slug,
  'store',
  'published',
  1,
  '{"schemaVersion":1,"sections":[]}',
  '{}',
  '{}',
  1,
  1,
  s.created_at,
  s.created_at,
  s.updated_at
FROM commerce_storefronts s
JOIN organizations o ON o.id = s.organization_id;

-- Give every backfilled Store Page a root route. Its catalogue remains owned
-- by Commerce and is rendered through the Store capability, not copied here.
INSERT OR IGNORE INTO page_routes (
  id, page_id, path, title, content_json, is_home, is_published, created_at, updated_at
)
SELECT
  'proute_' || lower(hex(randomblob(16))),
  p.id,
  '/',
  p.name,
  '{"schemaVersion":1,"sections":[]}',
  1,
  1,
  p.created_at,
  p.updated_at
FROM pages p
WHERE p.page_type = 'store';
