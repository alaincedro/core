import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const api = readFileSync(new URL("../src/routes/api/pages.history.ts", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0026_page_publications.sql", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/pages.public.ts", import.meta.url), "utf8");

test("publication history requires authenticated page-management capability", () => {
  assert.match(api, /withSignedInUser/);
  assert.match(api, /withSameOriginUser/);
  assert.match(api, /getOrganizationMembership\(organizationId, user.id\)/);
  assert.match(api, /hasOrganizationCapability/);
  assert.match(api, /pages\.manage/);
  assert.match(api, /Only workspace owners and admins can restore Page versions/);
  assert.match(api, /You cannot view this Page's publication history/);
});

test("history and restore requests reject malformed and extra fields", () => {
  assert.match(api, /params\.size !== 2/);
  assert.match(api, /hasOnlyKeys/);
  assert.match(api, /Choose a valid Page version to restore/);
  assert.match(api, /\}, 400\)/);
});

test("history and restore lookups enforce page and tenant ownership", () => {
  assert.match(api, /WHERE id=\? AND organization_id=\? AND page_type<>'store'/);
  assert.match(api, /WHERE id=\? AND page_id=\? AND organization_id=\?/);
  assert.match(api, /Page not found/);
  assert.match(api, /Publication not found/);
});

test("restoring creates a new current immutable snapshot with optimistic version checks", () => {
  assert.match(api, /UPDATE pages SET status='published'/);
  assert.match(api, /version=\?/);
  assert.match(api, /UPDATE page_publications SET is_current=0/);
  assert.match(api, /INSERT INTO page_publications/);
  assert.match(api, /restoredFromVersion/);
  assert.match(api, /UPDATE page_routes SET content_json=/);
  assert.match(api, /UPDATE page_routes SET content_json=.*seo_title=/);
  assert.match(migration, /UNIQUE \(page_id, page_version\)/);
  assert.match(migration, /idx_page_publications_current/);
});

test("restored publication is the only public version served", () => {
  assert.match(publicApi, /s\.is_current=1/);
  assert.match(publicApi, /p\.version=s\.page_version/);
  assert.match(publicApi, /p\.status='published'/);
});

test("workspace lets owners inspect versions and restore an older version", () => {
  assert.match(workspace, /api\/pages\/history/);
  assert.match(workspace, /Published versions/);
  assert.match(workspace, /Restore/);
  assert.match(workspace, /restorePublication\(page,item\.id,item\.page_version\)/);
  assert.match(workspace, /item\.is_current/);
});

test("Page restoration rechecks the actor's current role inside every database mutation", () => {
  assert.match(api, /UPDATE pages SET status='published'[\\s\\S]*organization_memberships/);
  assert.match(api, /UPDATE page_publications SET is_current=0[\\s\\S]*organization_memberships/);
  assert.match(api, /INSERT INTO page_publications[\\s\\S]*organization_memberships/);
  assert.match(api, /UPDATE page_routes SET content_json=[\\s\\S]*organization_memberships/);
  assert.match(api, /INSERT INTO page_audit_events[\\s\\S]*organization_memberships/);
});
