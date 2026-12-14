import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hasOrganizationCapability } from "../src/lib/organization-capabilities.ts";
import {
  diffWorkspaceMutation,
  mergeWorkspaceMutation,
  resolveWorkspaceMutationCapabilities,
} from "../src/lib/organization-workspace-mutations.ts";

test("workspace mutation registry maps each canonical collection to one capability domain", () => {
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ clients: [] }), ["crm.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ leads: [], clients: [] }), ["crm.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ savedProposals: [] }), ["proposals.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ projects: [], tasks: [] }), ["delivery.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ expenses: [], paymentRecords: [] }), ["finance.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ digitalProducts: [] }), ["commerce.catalog.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ currency: "USD", proposal: {} }), ["workspace.preferences.write"]);
});

test("unknown, empty and non-object workspace mutations fail closed", () => {
  assert.equal(resolveWorkspaceMutationCapabilities({}), null);
  assert.equal(resolveWorkspaceMutationCapabilities({ organizationId: "org_123" }), null);
  assert.equal(resolveWorkspaceMutationCapabilities({ clients: [], isOwner: true }), null);
  assert.equal(resolveWorkspaceMutationCapabilities([]), null);
  assert.equal(resolveWorkspaceMutationCapabilities(null), null);
  assert.equal(resolveWorkspaceMutationCapabilities("clients"), null);
});

test("module capability compatibility preserves existing workspace member access", () => {
  for (const capability of [
    "crm.write",
    "proposals.write",
    "delivery.write",
    "finance.write",
    "commerce.catalog.write",
    "workspace.preferences.write",
    "workspace.restore",
  ] as const) {
    assert.equal(hasOrganizationCapability("owner", capability), true, capability);
    assert.equal(hasOrganizationCapability("admin", capability), true, capability);
    assert.equal(hasOrganizationCapability("member", capability), true, capability);
    assert.equal(hasOrganizationCapability("unknown", capability), false, capability);
  }
});

test("workspace mutation merge changes only explicitly named keys", () => {
  const current = {
    clients: [{ id: 1, name: "Existing client" }],
    leads: [{ id: 2, name: "Existing lead" }],
    projects: [{ id: 3, name: "Existing project" }],
    currency: "USD",
  };
  const merged = mergeWorkspaceMutation(current, {
    leads: [{ id: 4, name: "Updated lead" }],
    currency: "RWF",
  });
  assert.deepEqual(merged, {
    clients: current.clients,
    leads: [{ id: 4, name: "Updated lead" }],
    projects: current.projects,
    currency: "RWF",
  });
  assert.deepEqual(current.leads, [{ id: 2, name: "Existing lead" }]);
});

test("workspace mutation endpoint enforces membership, capabilities, merged validation and atomic version/role checks", () => {
  const route = readFileSync(new URL("../src/routes/api/workspace.mutations.ts", import.meta.url), "utf8");
  assert.match(route, /getOrganizationMembership\(organizationId, user\.id\)/);
  assert.match(route, /requiredCapabilities\.every\(\(capability\) => hasOrganizationCapability/);
  assert.match(route, /mergeWorkspaceMutation\(currentData, changes/);
  assert.match(route, /validWorkspaceData\(merged\)/);
  assert.match(route, /WHERE organization_id=\? AND version=\?/);
  assert.match(route, /AND role=\?\) RETURNING version,updated_at/);
  assert.match(route, /currentVersion: current\.version/);
});

test("workspace autosave diff includes only changed canonical keys", () => {
  const baseline = {
    clients: [{ id: 1, name: "Client" }],
    leads: [{ id: 2, name: "Lead" }],
    projects: [],
    tasks: [],
    currency: "USD",
  };
  const current = {
    ...baseline,
    leads: [{ id: 2, name: "Updated lead" }],
    currency: "RWF",
    unrelatedUiState: true,
  };
  assert.deepEqual(diffWorkspaceMutation(baseline, current), {
    leads: [{ id: 2, name: "Updated lead" }],
    currency: "RWF",
  });
});

test("order-to-client workspace mutation is role-bound and returns the advanced workspace version", () => {
  const route = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");
  assert.match(route, /AND EXISTS \(SELECT 1 FROM organization_memberships WHERE organization_id=\? AND user_id=\? AND role=\?\)/);
  assert.match(route, /workspaceVersion: workspace\.version \+ 1/);
});

test("legacy and direct snapshot writers recheck the actor's current membership role atomically", () => {
  const legacyWorkspace = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  const website = readFileSync(new URL("../src/routes/api/website.connect.ts", import.meta.url), "utf8");
  const proposalShare = readFileSync(new URL("../src/routes/api/proposals.share.ts", import.meta.url), "utf8");
  assert.match(legacyWorkspace, /AND role=\?\) RETURNING version,updated_at/);
  assert.match(legacyWorkspace, /stillMember\.role !== organizationRole/);
  assert.match(website, /AND role=\?\) RETURNING version/);
  assert.match(proposalShare, /AND role=\?\)"/);
});

test("explicit workspace restore is versioned, role-bound and separated from ordinary autosave", () => {
  const restore = readFileSync(new URL("../src/routes/api/workspace.restore.ts", import.meta.url), "utf8");
  const legacy = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  assert.match(restore, /hasOrganizationCapability\(membership\?\.role, "workspace\.restore"\)/);
  assert.match(restore, /restoreReason === "device-migration"/);
  assert.match(restore, /restoreReason === "conflict-resolution"/);
  assert.match(restore, /AND role=\?\) RETURNING version,updated_at/);
  assert.match(legacy, /WORKSPACE_RESTORE_REQUIRED/);
});

test("all workspace write paths share the same owner-plan capacity policy", () => {
  const mutation = readFileSync(new URL("../src/routes/api/workspace.mutations.ts", import.meta.url), "utf8");
  const restore = readFileSync(new URL("../src/routes/api/workspace.restore.ts", import.meta.url), "utf8");
  const legacy = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  const capacity = readFileSync(new URL("../src/lib/organization-workspace-capacity.server.ts", import.meta.url), "utf8");
  assert.match(mutation, /getWorkspaceCapacityCheck\(database, user, organizationId, currentData, merged\)/);
  assert.match(restore, /getWorkspaceCapacityCheck\(database, user, organizationId, previousData, data\)/);
  assert.match(legacy, /getWorkspaceCapacityCheck\(database, user, organizationId, previousData, data\)/);
  assert.match(capacity, /findWorkspaceCapacityViolation\(previousData, nextData, workspacePlan\)/);
});

test("commerce order mutations recheck the actor's current organization role atomically", () => {
  const route = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");
  assert.ok(route.includes("UPDATE commerce_orders SET client_id=?,updated_at=datetime('now') WHERE id=? AND organization_id=? AND client_id IS NULL AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)"));
  assert.ok(route.includes("UPDATE commerce_orders SET payment_status=COALESCE(?,payment_status),payment_reference=CASE WHEN ? IS NULL THEN payment_reference ELSE ? END,fulfillment_status=COALESCE(?,fulfillment_status),updated_at=datetime('now') WHERE id=? AND organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)"));
});


test("Website Connect management rechecks current membership for every connection and enquiry mutation", () => {
  const website = readFileSync(new URL("../src/routes/api/website.connect.ts", import.meta.url), "utf8");
  assert.ok(website.includes("INSERT INTO website_forms") && website.includes("organization_memberships"));
  assert.ok(website.includes("UPDATE website_forms SET name=") && website.includes("AND role=?"));
  assert.ok(website.includes("UPDATE website_api_keys SET revoked_at=") && website.includes("AND role=?"));
  assert.ok(website.includes("UPDATE website_forms SET verified_at=") && website.includes("AND role=?"));
  assert.ok(website.includes("UPDATE website_submissions SET client_id=") && website.includes("AND role=?"));
  assert.ok(website.includes("UPDATE website_forms SET is_active=") && website.includes("AND role=?"));
  assert.ok(website.includes("DELETE FROM website_api_keys") && website.includes("AND role=?"));
  assert.ok(website.includes("DELETE FROM website_submissions") && website.includes("AND role=?"));
  assert.ok(website.includes("DELETE FROM website_forms") && website.includes("AND role=?"));
  assert.match(website, /organization_workspaces SET data_json=.*AND role=\?\) RETURNING version/);
});
