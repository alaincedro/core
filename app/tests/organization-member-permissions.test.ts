import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const route = readFileSync(
  new URL("../src/routes/api/organizations.members.ts", import.meta.url),
  "utf8",
);

test("member role changes re-check actor permissions inside the atomic update", () => {
  assert.match(route, /UPDATE organization_memberships SET role=\?[\s\S]*?EXISTS \(SELECT 1 FROM organization_memberships actor/);
  assert.match(route, /actor\.organization_id=\? AND actor\.user_id=\? AND actor\.role IN \('owner','admin'\)/);
  assert.match(route, /\?\s*!=\s*'admin' OR actor\.role='owner'/);
  assert.match(route, /actor\.role='owner' OR organization_memberships\.role='member'/);
  assert.match(route, /if \(!updated\.meta\.changes\)/);
});

test("member removal re-checks actor permissions and target role in the delete statement", () => {
  assert.match(route, /DELETE FROM organization_memberships WHERE organization_id=\? AND user_id IN \(/);
  assert.match(route, /targets\.role!='owner' AND \(\?='owner' OR targets\.role='member'\)\)=\?/);
  assert.match(route, /EXISTS \(SELECT 1 FROM organization_memberships actor/);
  assert.match(route, /if \(removed\.meta\.changes !== userIds\.length\)/);
});

test("the owner cannot be demoted or removed and admins cannot manage other admins", () => {
  assert.match(route, /target\.role === "owner"/);
  assert.match(route, /actor\.role === "admin" && target\.role !== "member"/);
  assert.match(route, /organization_memberships\.role='member'/);
});
