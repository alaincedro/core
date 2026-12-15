import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { hasOrganizationCapability } from "../src/lib/organization-capabilities.ts";
import {
  diffWorkspaceMutation,
  mergeWorkspaceMutation,
  resolveWorkspaceMutationCapabilities,
  resolveWorkspaceMutationReadCapabilities,
} from "../src/lib/organization-workspace-mutations.ts";

test("workspace mutation registry maps each canonical collection to one capability domain", () => {
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ clients: [] }), ["crm.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ leads: [], clients: [] }), ["crm.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ savedProposals: [] }), ["proposals.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ projects: [], tasks: [] }), ["delivery.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ expenses: [], paymentRecords: [] }), ["finance.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ digitalProducts: [] }), ["commerce.catalog.write"]);
  assert.deepEqual(resolveWorkspaceMutationCapabilities({ currency: "USD", proposal: {} }), ["workspace.preferences.write", "proposals.write"]);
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
    workspaceSchemaVersion: 2,
    projectFinancials: [],
    scopeChanges: [],
    scopeChangeFinancials: [],
    timeEntries: [],
    timeEntryCosts: [],
  });
  assert.deepEqual(current.leads, [{ id: 2, name: "Existing lead" }]);
});

test("workspace mutation endpoint enforces membership, capabilities, merged validation and atomic version/role checks", () => {
  const route = readFileSync(new URL("../src/routes/api/workspace.mutations.ts", import.meta.url), "utf8");
  assert.match(route, /getOrganizationMembership\(organizationId, user\.id\)/);
  assert.match(route, /hasOrganizationCapability\(membership\.role, "workspace\.read"\)/);
  assert.match(route, /requiredCapabilities\.every\(\(capability\) => hasOrganizationCapability/);
  assert.match(route, /resolveWorkspaceMutationCapabilities\(changes, currentData\)/);
  assert.match(route, /resolveWorkspaceMutationReadCapabilities\(changes, currentData\)/);
  assert.match(route, /mergeWorkspaceMutation\(currentData, changes/);
  assert.match(route, /validNormalizedWorkspaceFinancials\(merged\)/);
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


test("redacted CRM relationships are restored from canonical records during visible-domain mutations", () => {
  const current = {
    clients: [{ id: 1, name: "Private client" }],
    projects: [{ id: 3, name: "Project", client: "Private client", clientId: 1 }],
    savedProposals: [{ id: 5, client: "Private client", clientId: 1, leadId: 9, projectId: 3 }],
    proposal: { client: "Private client", leadId: "9" },
  };
  const merged = mergeWorkspaceMutation(current, {
    projects: [{ id: 3, name: "Updated project", client: "Restricted client" }, { id: 4, name: "New project", client: "New customer", clientId: 77 }],
    savedProposals: [{ id: 5, client: "Updated proposal", leadId: null }, { id: 6, client: "New proposal", clientId: 88, leadId: 99, projectId: 77 }],
    proposal: { client: "Updated draft", leadId: "" },
  }, { canReadCrm: false, canReadDelivery: false });

  assert.deepEqual(merged.projects, [
    { id: 3, name: "Updated project", client: "Private client", clientId: 1 },
    { id: 4, name: "New project", client: "New customer" },
  ]);
  assert.deepEqual(merged.savedProposals, [
    { id: 5, client: "Updated proposal", clientId: 1, leadId: 9, projectId: 3 },
    { id: 6, client: "New proposal", leadId: null },
  ]);
  assert.deepEqual(merged.proposal, { client: "Updated draft", leadId: "9" });
  assert.deepEqual(current.projects, [{ id: 3, name: "Project", client: "Private client", clientId: 1 }]);
});

test("partial workspace projections are not cached and Delivery screens are capability-gated", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(app.includes('section === "Projects" && canReadDelivery'));
  assert.ok(app.includes('section === "Tasks" && canReadDelivery'));
  assert.ok(app.includes('section === "Time & Profit" && canReadDelivery'));
  assert.ok(app.includes('canReadFinance && ` · ${money(entry.hourlyCostRate ?? hourlyFloor, currency)}/hr cost rate`'));
  assert.ok(app.includes('...(canReadFinance ? { hourlyCostRate: hourlyFloor } : {})'));
  assert.ok(app.includes("LazyFinanceOnlyProjectLedger"));
  assert.ok(app.includes("setProjectFinancials={setProjectFinancials}"));
  assert.ok(app.includes("setPaymentRecords={setPaymentRecords}"));
  const financeLedger = readFileSync(new URL("../src/components/finance-only-project-ledger.tsx", import.meta.url), "utf8");
  assert.ok(financeLedger.includes("const recordFinancePayment"));
  assert.ok(financeLedger.includes("const updateFinanceProject"));
  assert.ok(financeLedger.includes("setPaymentRecords"));
  assert.ok(financeLedger.includes("Restricted project #"));
  assert.ok(app.includes("...(canReadFinance ? { value: Number(newProject.value)"));
  assert.ok(app.includes("...(canReadFinance ? { fee: Number(scopeChangeInput.fee) || 0 } : {})"));
  assert.ok(app.includes("canReadFinance && p.paymentDue"));
  assert.ok(app.includes("canReadFinance && <div className=\"text-xs text-[var(--core-color-text-secondary)]\">Received"));
  assert.ok(app.includes("entry.endedAt && canReadFinance"));
  assert.ok(app.includes('section === "Scope Control" && canReadDelivery'));
  assert.ok(app.includes('section === "History" && canReadHistory'));
  assert.ok(app.includes('section === "Leads" && canReadCrm'));
  assert.ok(app.includes('section === "Clients" && canReadCrm'));
  assert.ok(app.includes('section === "Proposals" && canReadProposals'));
  assert.ok(app.includes('section === "Pricing" && canReadFinance'));
  assert.ok(app.includes('section === "Pricing" && !canReadFinance'));
  assert.ok(app.includes('section === "Expenses"'));
  assert.ok(app.includes("allowedWorkspaceSections === null"));
  assert.ok(app.includes("allowedWorkspaceSections.includes(candidate)"));
  assert.ok(app.includes("Partial projections are never written to the offline recovery cache"));
  assert.ok(app.includes("if (account && workspaceAccessRef.current !== true)"));
  assert.ok(app.includes("account && activeOrganizationId && allowedWorkspaceSections === null"));
  assert.ok(app.includes("scopeChangeFinancials: canReadFinance ? (canReadDelivery ? scopeChanges.map"));
  assert.ok(app.includes("timeEntryCosts: canReadFinance ? (canReadDelivery ? timeEntries.map"));
  assert.ok(app.includes("Verifying workspace access"));
  assert.ok(app.includes("No organization access"));
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  assert.ok(menu.includes("allowedSections"));
  assert.ok(menu.includes("group.items.filter"));
  assert.ok(app.includes("allowedSections={allowedWorkspaceSections ?? undefined}"));
});

test("workspace mutation endpoint preserves redacted CRM references using current canonical records", () => {
  const route = readFileSync(new URL("../src/routes/api/workspace.mutations.ts", import.meta.url), "utf8");
  assert.match(route, /canReadCrm: hasOrganizationCapability\(membership\.role, "crm\.read"\)/);
  assert.match(route, /mergeWorkspaceMutation\(currentData, changes as WorkspaceMutationChanges/);
});


test("legacy financial fields inside Delivery patches require Finance read and write", () => {
  const changes = {
    projects: [{ id: 2, value: 1200, paid: 200, paymentDue: "2026-12-31" }],
    scopeChanges: [{ id: 6, fee: 150 }],
    timeEntries: [{ id: 5, hourlyCostRate: 40 }],
  };
  assert.deepEqual(resolveWorkspaceMutationCapabilities(changes), ["delivery.write", "finance.write"]);
  assert.deepEqual(resolveWorkspaceMutationReadCapabilities(changes), ["delivery.read", "finance.read"]);
});

test("deleting Delivery records with financial dependencies requires Finance access", () => {
  const current = {
    projects: [{ id: 2, name: "Project" }],
    projectFinancials: [{ id: 2, value: 1000, paid: 100 }],
    scopeChanges: [{ id: 6, projectId: 2 }],
    scopeChangeFinancials: [{ id: 6, projectId: 2, fee: 100 }],
    timeEntries: [{ id: 5, projectId: 2 }],
    timeEntryCosts: [{ id: 5, projectId: 2, hourlyCostRate: 35 }],
  };
  const changes = { projects: [], scopeChanges: [], timeEntries: [] };
  assert.deepEqual(resolveWorkspaceMutationCapabilities(changes, current), ["delivery.write", "finance.write"]);
  assert.deepEqual(resolveWorkspaceMutationReadCapabilities(changes, current), ["delivery.read", "finance.read"]);
  const merged = mergeWorkspaceMutation(current, changes, { canReadCrm: true, canReadDelivery: true });
  assert.deepEqual(merged.projectFinancials, []);
  assert.deepEqual(merged.scopeChangeFinancials, []);
  assert.deepEqual(merged.timeEntryCosts, []);
});

test("new Delivery records receive zero-value Finance records without requiring a client-supplied amount", () => {
  const merged = mergeWorkspaceMutation(
    { workspaceSchemaVersion: 2, projects: [], projectFinancials: [], scopeChanges: [], scopeChangeFinancials: [], timeEntries: [], timeEntryCosts: [] },
    {
      projects: [{ id: 20, name: "New project", client: "Client", status: "In progress", due: "" }],
      scopeChanges: [{ id: 21, projectId: 20, title: "Change", description: "Work", hours: 2, status: "Proposed", clientApprovalReference: "", createdAt: "2026-12-10T08:00:00.000Z" }],
    },
  );
  assert.deepEqual(merged.projectFinancials, [{ id: 20, value: 0, paid: 0, paymentDue: "" }]);
  assert.deepEqual(merged.scopeChangeFinancials, [{ id: 21, projectId: 20, fee: 0 }]);
});



test("editing scope changes preserves matching Finance records and creates defaults only for new records", () => {
  const current = {
    projects: [{ id: 2, name: "Project", status: "In progress", due: "" }],
    projectFinancials: [{ id: 2, value: 1000, paid: 200 }],
    scopeChanges: [
      { id: 6, projectId: 2, title: "First change", status: "Proposed" },
      { id: 7, projectId: 2, title: "Second change", status: "Proposed" },
    ],
    scopeChangeFinancials: [
      { id: 6, projectId: 2, fee: 100 },
      { id: 7, projectId: 2, fee: 200 },
    ],
    timeEntries: [],
    timeEntryCosts: [],
  };

  const edited = mergeWorkspaceMutation(current, {
    scopeChanges: [{ id: 6, projectId: 2, title: "Updated first change", status: "Proposed" }],
  });
  assert.deepEqual(edited.scopeChangeFinancials, [{ id: 6, projectId: 2, fee: 100 }]);

  const withNewChange = mergeWorkspaceMutation(edited, {
    scopeChanges: [
      { id: 6, projectId: 2, title: "Updated first change", status: "Proposed" },
      { id: 8, projectId: 2, title: "New change", status: "Proposed" },
    ],
  });
  assert.deepEqual(withNewChange.scopeChangeFinancials, [
    { id: 6, projectId: 2, fee: 100 },
    { id: 8, projectId: 2, fee: 0 },
  ]);
  assert.deepEqual(current.scopeChangeFinancials, [
    { id: 6, projectId: 2, fee: 100 },
    { id: 7, projectId: 2, fee: 200 },
  ]);
});

test("Delivery and Finance mutations preserve the other domain's normalized records", () => {
  const current = {
    projects: [{ id: 2, name: "Project", status: "In progress", due: "" }],
    projectFinancials: [{ id: 2, value: 1000, paid: 200 }],
    scopeChanges: [],
    scopeChangeFinancials: [],
    timeEntries: [],
    timeEntryCosts: [],
  };
  const deliveryChanges = { projects: [{ id: 2, name: "Updated project", status: "In progress", due: "" }] };
  assert.deepEqual(resolveWorkspaceMutationCapabilities(deliveryChanges, current), ["delivery.write"]);
  assert.deepEqual(resolveWorkspaceMutationReadCapabilities(deliveryChanges, current), ["delivery.read"]);
  const deliveryMerged = mergeWorkspaceMutation(current, deliveryChanges, { canReadCrm: true, canReadDelivery: true });
  assert.deepEqual(deliveryMerged.projectFinancials, current.projectFinancials);

  const financeChanges = { projectFinancials: [{ id: 2, value: 1500, paid: 200 }] };
  assert.deepEqual(resolveWorkspaceMutationCapabilities(financeChanges, current), ["finance.write"]);
  assert.deepEqual(resolveWorkspaceMutationReadCapabilities(financeChanges, current), ["finance.read"]);
  const financeMerged = mergeWorkspaceMutation(current, financeChanges, { canReadCrm: true, canReadDelivery: false });
  assert.deepEqual(financeMerged.projects, current.projects);
  assert.deepEqual(financeMerged.projectFinancials, financeChanges.projectFinancials);
});


test("Finance-only ledger is read-only unless the server grants finance.write", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const ledger = readFileSync(new URL("../src/components/finance-only-project-ledger.tsx", import.meta.url), "utf8");
  assert.ok(app.includes("allowedWorkspaceCapabilities"));
  assert.equal((app.match(/setAllowedWorkspaceSections\(null\)/g) || []).length, (app.match(/setAllowedWorkspaceCapabilities\(null\)/g) || []).length);
  assert.ok(app.includes('canWriteCapability("finance.write")'));
  assert.ok(app.includes("canWriteFinance={canWriteFinance}"));
  assert.ok(ledger.includes("canWriteFinance: boolean"));
  assert.ok(ledger.includes("if (!canWriteFinance) return false;"));
  assert.ok(ledger.includes("if (!canWriteFinance || financePaymentLockRef.current) return false;"));
  assert.ok(ledger.includes("{canWriteFinance && (() => {"));
  assert.ok(ledger.includes("{canWriteFinance && project.outstanding > 0"));
  assert.ok(ledger.includes("You have read-only Finance access."));
});


test("Finance and workspace preference write capabilities gate Pricing and Expenses controls", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(app.includes('canWriteCapability("finance.write")'));
  assert.ok(app.includes('canWriteCapability("workspace.preferences.write")'));
  assert.ok(app.includes('canWriteCapability("proposals.write")'));
  assert.ok(app.includes("if (!canWriteFinance) return;"));
  assert.ok(app.includes("disabled={!canWriteFinance}"));
  assert.ok(app.includes("disabled={!canWriteWorkspacePreferences}"));
  assert.ok(app.includes("{canWriteFinance && <button"));
  assert.ok(app.includes("{canWriteProposals && <button"));
  assert.ok(app.includes("You have read-only Finance access."));
});





test("Time tracking mutations require delivery.write in the workspace UI and handlers", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(app.includes('canWriteCapability("delivery.write")'));
  assert.ok(app.includes("function startTimer() {\n    if (!canWriteDelivery) return;"));
  assert.ok(app.includes("function stopTimer() {\n    if (!canWriteDelivery || !activeTimer) return;"));
  assert.ok(app.includes("disabled={!projects.length}"));
  assert.ok(app.includes("<fieldset disabled={!canWriteDelivery}"));
  assert.ok(app.includes("{entry.endedAt && ("));
  assert.ok(app.includes("disabled={!canWriteDelivery}"));
});


test("Finance-only search and notifications use safe restricted project references", () => {
  const app = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(app.includes("...(!canReadDelivery && canReadFinance ? projectFinancials.filter"));
  assert.ok(app.includes('detail: "Restricted project #" + project.id + " · " + money(Math.max(0, project.value - project.paid), currency) + " outstanding"'));
  assert.ok(app.includes('target: "Expenses"'));
  assert.ok(app.includes("...(canReadFinance ? paymentRecords.map"));
  assert.ok(app.includes('"Restricted project #" + item.projectId'));
  assert.ok(app.includes('canReadDelivery ? "Projects" as const : "Expenses" as const'));
  assert.ok(app.includes('project.client + " · " + project.name + " · " + money(Math.max(0, getProjectValue(project) - project.paid), currency) + " outstanding"'));
});
