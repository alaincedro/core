import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const route = readFileSync(
  new URL("../src/routes/api/organizations.invitations.accept.ts", import.meta.url),
  "utf8",
);
const invitationRoute = readFileSync(
  new URL("../src/routes/api/organizations.invitations.ts", import.meta.url),
  "utf8",
);

test("membership creation is bound to the exact successful invitation acceptance attempt", () => {
  assert.match(route, /const acceptedAt = new Date\(\)\.toISOString\(\)/);
  assert.match(route, /SET accepted_at=\?,accepted_by=\?/);
  assert.match(route, /accepted_at=\?["']/);
  assert.match(route, /bind\(acceptedAt, user\.id, tokenHash/);
  assert.match(route, /user\.id, tokenHash, user\.id, acceptedAt/);
  assert.doesNotMatch(route, /accepted_by=\? AND accepted_at IS NOT NULL/);
});


test("invitation creation rechecks inviter role inside the insert statement", () => {
  assert.match(invitationRoute, /INSERT INTO organization_invitations.*SELECT.*WHERE EXISTS/);
  assert.match(invitationRoute, /actor\.organization_id=\? AND actor\.user_id=\? AND actor\.role IN \('owner','admin'\)/);
  assert.match(invitationRoute, /\?!='admin' OR actor\.role='owner'/);
  assert.match(invitationRoute, /if \(!inserted\.meta\.changes\)/);
});

test("invitation revocation rechecks inviter role inside the update statement", () => {
  assert.match(invitationRoute, /UPDATE organization_invitations SET revoked_at=.*AND EXISTS/);
  assert.match(invitationRoute, /actor\.organization_id=organization_invitations\.organization_id AND actor\.user_id=\?/);
  assert.match(invitationRoute, /if \(!revoked\.meta\.changes\)/);
});
