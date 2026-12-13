import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const route = readFileSync(
  new URL("../src/routes/api/auth.delete.ts", import.meta.url),
  "utf8",
);
const migration = readFileSync(
  new URL("../migrations/0020_invitation_issuer_set_null.sql", import.meta.url),
  "utf8",
);
const accounts = readFileSync(
  new URL("../src/lib/accounts.server.ts", import.meta.url),
  "utf8",
);

test("account deletion blocks owned organizations and shared personal workspaces, not historical invitations", () => {
  assert.match(route, /organizations WHERE created_by=\? AND is_personal=0/);
  assert.match(route, /m\.user_id!=\?/);
  assert.doesNotMatch(route, /FROM account_invitations WHERE invited_by=/);
  assert.doesNotMatch(route, /FROM organization_invitations i JOIN organizations o/);
  assert.match(route, /return json\([\s\S]*?\}, 409\)/);
});

test("account deletion revokes pending invitations before deleting the issuer", () => {
  const revokeAccountInvitations = route.indexOf(
    "UPDATE account_invitations SET revoked_at=datetime('now')",
  );
  const revokeOrganizationInvitations = route.indexOf(
    "UPDATE organization_invitations SET revoked_at=datetime('now')",
  );
  const deleteUser = route.indexOf('DELETE FROM users WHERE id=?');
  assert.notEqual(revokeAccountInvitations, -1);
  assert.notEqual(revokeOrganizationInvitations, -1);
  assert.notEqual(deleteUser, -1);
  assert.ok(revokeAccountInvitations < deleteUser);
  assert.ok(revokeOrganizationInvitations < deleteUser);
  assert.match(route, /await database\.batch\(\[/);
});

test("invitation history survives issuer deletion with a nullable issuer reference", () => {
  assert.ok(migration.startsWith("-- allow-destructive"), "Reviewed table rebuild must remain explicitly approved");
  assert.equal((migration.match(/invited_by TEXT REFERENCES users\(id\) ON DELETE SET NULL/g) || []).length, 2);
  assert.match(migration, /INSERT INTO account_invitations_new[\s\S]*FROM account_invitations/);
  assert.match(migration, /INSERT INTO organization_invitations_new[\s\S]*FROM organization_invitations/);
  assert.match(migration, /CREATE UNIQUE INDEX idx_account_invitations_one_pending_email/);
  assert.match(migration, /CREATE UNIQUE INDEX idx_org_invitations_one_pending_email/);
});

test("account deletion removes an unshared personal organization before deleting its owner", () => {
  const deletePersonalOrganization = route.indexOf(
    'DELETE FROM organizations WHERE created_by=? AND is_personal=1',
  );
  const deleteUser = route.indexOf('DELETE FROM users WHERE id=?');
  assert.notEqual(deletePersonalOrganization, -1);
  assert.notEqual(deleteUser, -1);
  assert.ok(deletePersonalOrganization < deleteUser);
  assert.match(route, /NOT EXISTS \(SELECT 1 FROM organization_memberships/);
});

test("account deletion keeps same-origin and explicit confirmation safeguards", () => {
  assert.match(route, /requireSameOriginUser\(request\)/);
  assert.match(accounts, /export async function requireSameOriginUser[\s\S]*?if \(!sameOrigin\(request\)\)/);
  assert.match(accounts, /export async function requireSignedInUser[\s\S]*?currentUser\(request\)/);
  assert.match(route, /body\?\.confirm !== "DELETE"/);
});
