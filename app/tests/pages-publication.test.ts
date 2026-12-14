import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const migration = readFileSync(new URL("../migrations/0026_core_pages_publications.sql", import.meta.url), "utf8");
const api = readFileSync(new URL("../src/routes/api/pages.publication.ts", import.meta.url), "utf8");
const pagesApi = readFileSync(new URL("../src/routes/api/pages.ts", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/pages.public.ts", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");

test("publication snapshots and lifecycle events are immutable", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS page_publications/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS page_publication_events/);
  assert.match(migration, /BEFORE UPDATE ON page_publications/);
  assert.match(migration, /BEFORE UPDATE ON page_publication_events/);
  assert.match(migration, /current_publication_id/);
});

test("publication API scopes history and restore lookups to page and workspace", () => {
  assert.match(api, /WHERE id=\? AND page_id=\? AND organization_id=\?/);
  assert.match(api, /WHERE page_id=\? AND organization_id=\?/);
  assert.match(api, /getOrganizationMembership\(organizationId, user.id\)/);
});

test("publication API requires auth, owner/admin role, strict payloads and rate limits", () => {
  assert.match(api, /withSignedInUser/);
  assert.match(api, /withSameOriginUser/);
  assert.match(api, /hasOnlyKeys/);
  assert.match(api, /consumeRateLimit/);
  assert.match(api, /LIMIT 20/);
  assert.match(api, /return json\(\{ error: "Page not found\." \}, 404\)/);
  assert.match(api, /return json\(\{ error: "Only workspace owners and admins can publish Pages\." \}, 403\)/);
  assert.match(api, /return json\(\{ error: "Choose a valid publication action\." \}, 400\)/);
});

test("public resolver exposes only the active published snapshot", () => {
  assert.match(publicApi, /p\.current_publication_id/);
  assert.match(publicApi, /page_publications pub/);
  assert.match(publicApi, /pub\.slug/);
  assert.match(publicApi, /p\.status='published'/);
  assert.match(publicApi, /r\.is_published=1/);
  assert.doesNotMatch(publicApi, /SELECT \*/);
});

test("editing a live Page changes only the working copy until explicit publish", () => {
  assert.doesNotMatch(pagesApi, /Unpublish this Page before editing its content/);
  assert.match(workspace, /Publish updates/);
  assert.match(workspace, /publicationAction\(page,"unpublish"\)/);
  assert.match(workspace, /publicationAction\(page,"restore",item\.id\)/);
  assert.match(workspace, /immutable published version/);
});
