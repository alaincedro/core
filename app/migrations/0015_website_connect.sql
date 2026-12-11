CREATE TABLE IF NOT EXISTS website_forms (
  id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  website_domain TEXT NOT NULL,
  verification_token TEXT NOT NULL,
  verified_at TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (organization_id, website_domain)
);

CREATE INDEX IF NOT EXISTS idx_website_forms_org
  ON website_forms (organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS website_submissions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  form_id TEXT NOT NULL REFERENCES website_forms(id) ON DELETE CASCADE,
  contact_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  consent_given INTEGER NOT NULL DEFAULT 0 CHECK (consent_given IN (0,1)),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','linked','archived')),
  client_id INTEGER,
  ip_hash TEXT NOT NULL,
  idempotency_key TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_website_submissions_org_created
  ON website_submissions (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_website_submissions_form_created
  ON website_submissions (form_id, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_website_submissions_idempotency
  ON website_submissions (form_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
