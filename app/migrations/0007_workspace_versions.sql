-- Optimistic concurrency for private workspace snapshots.
-- Existing workspaces begin at version 1; every accepted write increments it.
ALTER TABLE workspaces ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
