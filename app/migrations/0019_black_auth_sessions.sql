-- Separate one-time sign-in links for the private Black control room.
-- Customer magic-link requests cannot invalidate a Black admin link.
CREATE TABLE IF NOT EXISTS black_magic_links (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_black_magic_links_user ON black_magic_links(user_id);
CREATE INDEX IF NOT EXISTS idx_black_magic_links_expires ON black_magic_links(expires_at);
