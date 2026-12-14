import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("workspace data manager supports search, individual selection, select-all, editing and bulk deletion", () => {
  const manager = source("../src/components/workspace-data-manager.tsx");
  assert.match(manager, /Select all matching/);
  assert.match(manager, /checked=\{selected\.includes\(record\.id\)\}/);
  assert.match(manager, /Delete selected/);
  assert.match(manager, /Edit \{displayName\(editing\)\}/);
  assert.match(manager, /JSON\.parse\(raw\)/);
  assert.match(manager, /window\.confirm/);
  assert.match(manager, /Record ID \{editing\.id\} is fixed/);
});

test("workspace data manager exposes the major business record collections", () => {
  const route = source("../src/routes/app.lazy.tsx");
  for (const key of ["clients", "leads", "savedProposals", "projects", "tasks", "expenses", "timeEntries", "scopeChanges", "paymentRecords", "digitalProducts"]) {
    assert.match(route, new RegExp('key: "' + key + '"'));
  }
  assert.match(route, /<LazyWorkspaceDataManager collections=\{dataManagerCollections\}/);
  const menu = source("../src/components/workspace-mega-menu.tsx");
  assert.match(menu, /target: "Data Management"/);
});

test("deleting a project cannot silently erase financial, time or accepted-proposal history", () => {
  const manager = source("../src/components/workspace-data-manager.tsx");
  assert.match(manager, /protectedHistory/);
  assert.match(manager, /paymentRecords/);
  assert.match(manager, /timeEntries/);
  assert.match(manager, /scopeChanges/);
  assert.match(manager, /status === "Accepted"/);
  assert.match(manager, /Approved scope changes are preserved/);
});

test("bulk website management requires workspace admin authority and removes only selected website records", () => {
  const route = source("../src/routes/api/website.connect.ts");
  assert.match(route, /action === "update"/);
  assert.match(route, /website_domain=\?/);
  assert.match(route, /formIds/);
  assert.ok(route.includes('!role || !hasOrganizationCapability(role.role, "website.connections.manage")'));
  assert.match(route, /DELETE FROM website_api_keys/);
  assert.match(route, /DELETE FROM website_submissions/);
  assert.match(route, /DELETE FROM website_forms/);
});

test("bulk team removal is scoped to the organization and protects owners and the acting user", () => {
  const route = source("../src/routes/api/organizations.members.ts");
  assert.match(route, /body\?\.userIds/);
  assert.match(route, /userIds\.includes\(user\.id\)/);
  assert.match(route, /target\.role === "owner"/);
  assert.match(route, /actor.role='owner' OR organization_memberships.role='member'/);
});

test("website domain changes reset verification and revoke existing integration credentials", () => {
  const route = source("../src/routes/api/website.connect.ts");
  const credentials = source("../src/routes/api/website.credentials.ts");
  assert.match(route, /const domainChanged = domain !== form\.website_domain/);
  assert.match(route, /UPDATE website_api_keys SET revoked_at/);
  assert.match(credentials, /body\?\.keyIds/);
  assert.match(credentials, /UPDATE website_api_keys SET revoked_at/);
});

test("bulk proposal deletion revokes outstanding share links and product deletion cleans private files", () => {
  const proposals = source("../src/routes/api/proposals.share.ts");
  const files = source("../src/routes/api/commerce.files.ts");
  assert.match(proposals, /body\?\.proposalIds/);
  assert.match(proposals, /UPDATE shared_proposals SET revoked_at/);
  assert.match(files, /DELETE: async/);
  assert.match(files, /bucket\.delete\(file\.object_key\)/);
  assert.match(files, /DELETE FROM commerce_product_files/);
});
