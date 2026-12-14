import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const publishApi = readFileSync(new URL("../src/routes/api/pages.publish.ts", import.meta.url), "utf8");
const pagesApi = readFileSync(new URL("../src/routes/api/pages.ts", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/pages.public.ts", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");
const auth = readFileSync(new URL("../src/lib/accounts.server.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0026_page_publications.sql", import.meta.url), "utf8");

test("publishing requires same-origin authentication, the Pages publish capability and a rate limit", () => {
  assert.match(publishApi,/withSameOriginUser/);
  assert.match(publishApi,/consumeRateLimit/);
  assert.match(publishApi,/getOrganizationMembership/);
  assert.match(publishApi,/hasOrganizationCapability/);
  assert.match(publishApi, /pages\.publish/);
  assert.match(auth,/Sign in required\."\s*\}, 401\)/);
  assert.match(auth,/Request origin rejected\."\s*\}, 403\)/);
});

test("publish and unpublish reject malformed and extra fields with 400", () => {
  assert.match(publishApi,/hasOnlyKeys/);
  assert.match(publishApi,/Choose a valid Page to publish\."\s*\}, 400\)/);
  assert.match(publishApi,/Choose a valid Page to unpublish\."\s*\}, 400\)/);
});

test("Page access is scoped to the selected organization and hides foreign IDs", () => {
  assert.match(publishApi,/WHERE p\.id=\? AND p\.organization_id=\?/);
  assert.match(publishApi,/Page not found\."\s*\}, 404\)/);
  assert.match(pagesApi,/WHERE id=\? AND organization_id=\?/);
  assert.match(publishApi,/status !== "draft"/);
});

test("publishing snapshots saved content atomically and prevents stale concurrent writes", () => {
  assert.match(publishApi,/INSERT INTO page_publications/);
  assert.match(publishApi,/p\.version\+1/);
  assert.match(publishApi,/p\.version=\?/);
  assert.match(publishApi,/UPDATE pages SET status='published'/);
  assert.match(publishApi,/UPDATE page_routes SET is_published=1/);
  assert.match(publishApi,/UPDATE page_publications SET is_current=0/);
  assert.match(publishApi,/UPDATE pages SET status='draft'/);
  assert.match(publishApi,/UPDATE page_routes SET is_published=0/);
});

test("publication history is immutable and audit records are tenant-scoped", () => {
  assert.match(migration,/CREATE TABLE IF NOT EXISTS page_publications/);
  assert.match(migration,/UNIQUE \(page_id, page_version\)/);
  assert.match(migration,/idx_page_publications_current/);
  assert.match(migration,/CREATE TABLE IF NOT EXISTS page_audit_events/);
  assert.match(migration,/organization_id TEXT NOT NULL REFERENCES organizations/);
  assert.match(publishApi,/INSERT INTO page_audit_events/);
  assert.match(pagesApi,/UPDATE page_publications SET is_current=0/);
  assert.match(pagesApi,/DELETE FROM commerce_storefronts WHERE organization_id=.* AND EXISTS/);
  assert.match(pagesApi,/nextName !== page.name && page.status !== "draft"/);
});

test("public resolver serves only the current published snapshot and keeps Store Pages compatible", () => {
  assert.match(publicApi,/s\.is_current=1/);
  assert.match(publicApi,/p\.status='published'/);
  assert.match(publicApi,/s\.slug=p\.slug/);
  assert.match(publicApi,/p\.page_type!='store'/);
  assert.match(publicApi,/page_type='store'/);
  assert.doesNotMatch(publicApi,/SELECT \*/);
});

test("Pages workspace exposes publish, live preview and unpublish actions", () => {
  assert.match(workspace,/api\/pages\/publish/);
  assert.match(workspace,/setPagePublished\(page,true\)/);
  assert.match(workspace,/setPagePublished\(page,false\)/);
  assert.match(workspace,/View live/);
  assert.match(workspace,/Publish/);
  assert.match(workspace,/Unpublish/);
});

test("publish and unpublish recheck the actor's current role inside each database mutation", () => {
  assert.match(publishApi, /INSERT INTO page_publications[\\s\\S]*organization_memberships/);
  assert.match(publishApi, /UPDATE pages SET status='published'.*organization_memberships/);
  assert.match(publishApi, /UPDATE page_routes SET is_published=1.*organization_memberships/);
  assert.match(publishApi, /UPDATE pages SET status='draft'.*organization_memberships/);
  assert.match(publishApi, /UPDATE page_routes SET is_published=0.*organization_memberships/);
  assert.match(publishApi, /UPDATE page_publications SET is_current=0.*organization_memberships/);
});
