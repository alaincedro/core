-- Verified production release records from the signed GitHub Actions deployment workflow.
CREATE TABLE IF NOT EXISTS platform_release_events (
  id TEXT PRIMARY KEY,
  github_run_id TEXT NOT NULL,
  run_number INTEGER NOT NULL,
  run_attempt INTEGER NOT NULL DEFAULT 1,
  workflow_name TEXT NOT NULL,
  repository TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  branch_name TEXT NOT NULL,
  environment TEXT NOT NULL,
  conclusion TEXT NOT NULL,
  deployed_at INTEGER NOT NULL,
  run_url TEXT NOT NULL,
  UNIQUE (github_run_id, run_attempt)
);
CREATE INDEX IF NOT EXISTS idx_platform_release_events_deployed
  ON platform_release_events (deployed_at DESC, github_run_id DESC);
