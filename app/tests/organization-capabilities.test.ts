import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ORGANIZATION_CAPABILITIES,
  ORGANIZATION_ROLE_CAPABILITIES,
  canManageOrganizationMember,
  hasOrganizationCapability,
  isOrganizationCapability,
  isOrganizationRole,
} from "../src/lib/organization-capabilities.ts";

test("all defined capabilities have an explicit owner policy", () => {
  for (const capability of ORGANIZATION_CAPABILITIES) {
    const expected = !capability.startsWith("network.");
    assert.equal(hasOrganizationCapability("owner", capability), expected, capability);
  }
  assert.equal(ORGANIZATION_ROLE_CAPABILITIES.owner.includes("workspace.write"), true);
});

test("member compatibility preserves existing shared workspace and ordinary collaboration behavior", () => {
  for (const capability of [
    "organization.read",
    "members.read",
    "workspace.read",
    "workspace.write",
    "proposals.read",
    "proposals.write",
    "proposals.share.create",
    "proposals.share.revoke",
    "pages.read",
    "commerce.files.read",
    "commerce.files.write",
    "commerce.files.delete",
    "orders.read",
    "website.connections.read",
  ] as const) {
    assert.equal(hasOrganizationCapability("member", capability), true, capability);
  }
});

test("admin compatibility preserves elevated management while reserving owner-only actions", () => {
  for (const capability of [
    "members.manage",
    "invitations.manage",
    "pages.manage",
    "pages.publish",
    "domains.manage",
    "orders.manage",
    "shop.manage",
    "website.connections.manage",
    "website.credentials.manage",
    "payments.connections.read",
  ] as const) {
    assert.equal(hasOrganizationCapability("admin", capability), true, capability);
  }
  for (const capability of [
    "members.grant_admin",
    "invitations.invite_admin",
    "shop.unpublish",
    "payments.activate",
    "payments.connections.manage",
    "network.links.manage",
    "network.grants.manage",
  ] as const) {
    assert.equal(hasOrganizationCapability("admin", capability), false, capability);
  }
});

test("unknown roles and capabilities fail closed", () => {
  assert.equal(isOrganizationRole("owner"), true);
  assert.equal(isOrganizationRole("superuser"), false);
  assert.equal(isOrganizationCapability("workspace.write"), true);
  assert.equal(isOrganizationCapability("workspace.admin"), false);
  assert.equal(hasOrganizationCapability("superuser", "workspace.read"), false);
  assert.equal(hasOrganizationCapability("member", "network.grants.manage"), false);
  assert.equal(hasOrganizationCapability("owner", "network.grants.manage"), false);
});

test("member management preserves owner and admin hierarchy constraints", () => {
  assert.equal(canManageOrganizationMember("owner", "member", "admin"), true);
  assert.equal(canManageOrganizationMember("owner", "admin", "member"), true);
  assert.equal(canManageOrganizationMember("owner", "owner", "member"), false);
  assert.equal(canManageOrganizationMember("admin", "member", "member"), true);
  assert.equal(canManageOrganizationMember("admin", "member", "admin"), false);
  assert.equal(canManageOrganizationMember("admin", "admin", "member"), false);
  assert.equal(canManageOrganizationMember("member", "member", "member"), false);
});
