-- Custom hostnames for published CORE Pages, provisioned through Cloudflare for SaaS.
CREATE TABLE IF NOT EXISTS page_domains (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  hostname TEXT NOT NULL COLLATE NOCASE,
  cloudflare_hostname_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','failed','removed')),
  cloudflare_status TEXT NOT NULL DEFAULT 'pending',
  ssl_status TEXT NOT NULL DEFAULT 'pending_validation',
  dns_status TEXT NOT NULL DEFAULT 'pending' CHECK (dns_status IN ('pending','verified')),
  cname_target TEXT NOT NULL,
  ownership_txt_name TEXT,
  ownership_txt_value TEXT,
  ssl_validation_records_json TEXT NOT NULL DEFAULT '[]',
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_checked_at TEXT,
  removed_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_page_domains_unique_hostname
  ON page_domains (hostname COLLATE NOCASE) WHERE status <> 'removed';
CREATE UNIQUE INDEX IF NOT EXISTS idx_page_domains_one_per_page
  ON page_domains (page_id) WHERE status <> 'removed';
CREATE INDEX IF NOT EXISTS idx_page_domains_host_status
  ON page_domains (hostname COLLATE NOCASE, status, ssl_status);

CREATE TABLE IF NOT EXISTS page_domain_events (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  page_id TEXT NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('connected','refreshed','removed','failed')),
  metadata_json TEXT NOT NULL DEFAULT '{}',
  occurred_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_page_domain_events_page_time
  ON page_domain_events (page_id, occurred_at DESC, id DESC);
