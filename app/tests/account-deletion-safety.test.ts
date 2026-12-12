import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const route = readFileSync(
  new URL("../src/routes/api/auth.delete.ts", import.meta.url),
  "utf8",
);

test("account deletion refuses to orphan organizations and invitation records", () => {
  assert.match(route, /organizations WHERE created_by=\? AND is_personal=0/);
  assert.match(route, /FROM account_invitations WHERE invited_by=\?/);
  assert.match(route, /organization_invitations i JOIN organizations o/);
  assert.match(route, /m\.user_id!=\?/);
  assert.match(route, /return json\([\s\S]*?\}, 409\)/);
});

test("account deletion removes an unshared personal organization before deleting its owner", () => {
  const deletePersonalOrganization = route.indexOf(
    'DELETE FROM organizations WHERE created_by=? AND is_personal=1',
  );
  const deleteUser = route.indexOf('DELETE FROM users WHERE id=?');
  assert.notEqual(deletePersonalOrganization, -1);
  assert.notEqual(deleteUser, -1);
  assert.ok(deletePersonalOrganization < deleteUser);
  assert.match(route, /await database\.batch\(\[/);
  assert.match(route, /NOT EXISTS \(SELECT 1 FROM organization_memberships/);
});

test("account deletion keeps the existing same-origin and explicit confirmation safeguards", () => {
  assert.match(route, /if \(!sameOrigin\(request\)\)/);
  assert.match(route, /body\?\.confirm !== "DELETE"/);
});
