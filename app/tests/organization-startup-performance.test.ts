import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const route = readFileSync(new URL("../src/routes/api/organizations.ts", import.meta.url), "utf8");
const getHandler = route.slice(route.indexOf("GET: async"), route.indexOf("POST: async"));

test("personal organization bootstrap uses one ordered D1 batch", () => {
  assert.match(getHandler, /await database\.batch\(\[/);
  assert.match(getHandler, /INSERT OR IGNORE INTO organizations/);
  assert.match(getHandler, /INSERT OR IGNORE INTO organization_memberships/);
  assert.match(getHandler, /INSERT OR IGNORE INTO organization_workspaces/);
  assert.doesNotMatch(getHandler, /\)\s*\.run\(\);/);
});

test("organization list is queried after bootstrap completes", () => {
  assert.ok(getHandler.indexOf("await database.batch([") < getHandler.indexOf("SELECT o.id,o.name"));
});
