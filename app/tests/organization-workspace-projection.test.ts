import assert from "node:assert/strict";
import { test } from "node:test";
import {
  projectOrganizationWorkspace,
  type WorkspaceReadCapability,
} from "../src/lib/organization-workspace-projection.ts";

const canonical = () => ({
  clients: [{ id: 1, name: "Confidential Client", email: "private@example.test", company: "Private Co", notes: "private notes" }],
  leads: [{ id: 9, name: "Confidential Lead", email: "lead@example.test", company: "Private Co", source: "Referral", value: 5000, nextFollowUp: "", status: "New", clientId: 1 }],
  savedProposals: [{ id: 10, client: "Confidential Client", clientEmail: "private@example.test", clientCompany: "Private Co", contactName: "Private Contact", project: "Launch", deliverables: "Work", timeline: "4 weeks", amount: 5000, terms: "", currency: "USD", status: "Draft", createdAt: "2026-12-01T00:00:00.000Z", leadId: 9, clientId: 1 }],
  projects: [{ id: 2, name: "Launch", client: "Confidential Client", clientId: 1, status: "In progress", value: 5000, paid: 1000, due: "2026-12-30" }],
  expenses: [{ id: 3, label: "Confidential expense", amount: 250, projectId: 2 }],
  tasks: [{ id: 4, title: "Private delivery task", done: false, due: "", projectId: 2 }],
  timeEntries: [{ id: 5, projectId: 2, description: "Private time note", startedAt: "2026-12-01T10:00:00.000Z", endedAt: "2026-12-01T12:00:00.000Z", hourlyCostRate: 60 }],
  scopeChanges: [{ id: 6, projectId: 2, title: "Private scope change", description: "Private detail", fee: 100, hours: 2, status: "Proposed", clientApprovalReference: "", createdAt: "2026-12-01T00:00:00.000Z" }],
  paymentRecords: [{ id: 7, projectId: 2, amount: 500, date: "2026-12-01", method: "Bank", note: "Private payment" }],
  digitalProducts: [{ id: 8, name: "Private product", description: "Secret catalogue item", category: "Digital", kind: "Download", price: 10, currency: "USD", status: "Draft", createdAt: "2026-12-01T00:00:00.000Z" }],
  notificationReadIds: ["private-notification-id"],
  mutedNotificationCategories: ["Finance"],
  currency: "USD",
  rateInputs: { monthlyPay: 1000, expenses: 200, hours: 160, projectHours: 20, contingency: 10 },
  proposal: { client: "Confidential Client", project: "Launch", deliverables: "Work", timeline: "4 weeks", amount: "5000", terms: "", leadId: "9" },
  futureUnclassifiedSecret: "must never leave the canonical snapshot",
});

const allCapabilities = new Set<WorkspaceReadCapability>([
  "crm.read", "proposals.read", "delivery.read", "finance.read",
  "commerce.catalog.read", "workspace.preferences.read",
]);
const decide = (capabilities: Set<WorkspaceReadCapability>) =>
  (capability: WorkspaceReadCapability) => capabilities.has(capability);

test("full compatibility read policy preserves all classified workspace collections", () => {
  const source = canonical();
  const result = projectOrganizationWorkspace(source, decide(allCapabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.data.clients && (result.data.clients as unknown[]).length, 1);
  assert.equal(result.data.projects && (result.data.projects as unknown[]).length, 1);
  assert.equal(result.data.paymentRecords && (result.data.paymentRecords as unknown[]).length, 1);
  assert.equal(result.data.digitalProducts && (result.data.digitalProducts as unknown[]).length, 1);
  assert.equal("futureUnclassifiedSecret" in result.data, false);
  assert.notEqual(result.data.projects, source.projects);
});

test("CRM denial removes CRM collections and redacts denormalized project client details", () => {
  const capabilities = new Set(allCapabilities);
  capabilities.delete("crm.read");
  capabilities.delete("proposals.read");
  const result = projectOrganizationWorkspace(canonical(), decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.data.clients, []);
  assert.deepEqual(result.data.leads, []);
  assert.deepEqual(result.data.savedProposals, []);
  const project = (result.data.projects as Record<string, unknown>[])[0];
  assert.equal(project.client, "Restricted client");
  assert.equal("clientId" in project, false);
  const serialized = JSON.stringify(result.data);
  assert.equal(serialized.includes("private@example.test"), false);
  assert.equal(serialized.includes("Confidential Client"), false);
  assert.equal(serialized.includes("Confidential Lead"), false);
});

test("proposal access does not expose CRM record identifiers when CRM is hidden", () => {
  const capabilities = new Set(allCapabilities);
  capabilities.delete("crm.read");
  const result = projectOrganizationWorkspace(canonical(), decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const proposal = (result.data.savedProposals as Record<string, unknown>[])[0];
  assert.equal("clientId" in proposal, false);
  assert.equal(proposal.leadId, null);
  assert.equal((result.data.proposal as Record<string, unknown>).leadId, "");
});

test("Delivery-only projection omits every Finance field and collection", () => {
  const capabilities = new Set(allCapabilities);
  capabilities.delete("finance.read");
  const result = projectOrganizationWorkspace(canonical(), decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const project = (result.data.projects as Record<string, unknown>[])[0];
  const scopeChange = (result.data.scopeChanges as Record<string, unknown>[])[0];
  const timeEntry = (result.data.timeEntries as Record<string, unknown>[])[0];
  for (const key of ["value", "paid", "paymentDue"]) assert.equal(key in project, false);
  assert.equal("fee" in scopeChange, false);
  assert.equal("hourlyCostRate" in timeEntry, false);
  for (const key of ["projectFinancials", "scopeChangeFinancials", "timeEntryCosts", "expenses", "paymentRecords"]) {
    assert.deepEqual(result.data[key], [], key);
  }
  assert.equal("rateInputs" in result.data, false);
});

test("Finance-only projection exposes financial collections without Delivery or CRM details", () => {
  const capabilities = new Set(allCapabilities);
  capabilities.delete("delivery.read");
  capabilities.delete("crm.read");
  capabilities.delete("proposals.read");
  capabilities.delete("workspace.preferences.read");
  const result = projectOrganizationWorkspace(canonical(), decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  for (const key of ["projects", "tasks", "scopeChanges", "timeEntries"]) {
    assert.deepEqual(result.data[key], [], key);
  }
  assert.equal((result.data.projectFinancials as unknown[]).length, 1);
  assert.equal((result.data.scopeChangeFinancials as unknown[]).length, 1);
  assert.equal((result.data.timeEntryCosts as unknown[]).length, 1);
  const projectFinance = (result.data.projectFinancials as Record<string, unknown>[])[0];
  const scopeFinance = (result.data.scopeChangeFinancials as Record<string, unknown>[])[0];
  const timeCost = (result.data.timeEntryCosts as Record<string, unknown>[])[0];
  const payment = (result.data.paymentRecords as Record<string, unknown>[])[0];
  assert.equal(projectFinance.id, 2);
  assert.equal(projectFinance.value, 5000);
  assert.equal("name" in projectFinance, false);
  assert.equal("description" in scopeFinance, false);
  assert.equal("description" in timeCost, false);
  assert.equal("note" in payment, false);
  assert.equal("rateInputs" in result.data, true);
  assert.equal(result.data.currency, "USD");
  assert.deepEqual(result.data.scopeChangeApprovalStates, [{ id: 6, approved: false }]);
  assert.deepEqual(result.data.timeEntryCostSummaries, [{ id: 5, projectId: 2, costAmount: 120 }]);
  const serialized = JSON.stringify(result.data);
  for (const privateValue of ["Launch", "Confidential Client", "Private time note", "Private scope change", "Private payment", "Private Co"]) {
    assert.equal(serialized.includes(privateValue), false, privateValue);
  }
});

test("Finance projection exposes only derived scope approval and time-cost summaries", () => {
  const source = canonical();
  source.scopeChanges[0].status = "Approved";
  source.scopeChanges[0].clientApprovalReference = "approved-reference";
  source.scopeChanges[0].approvedAt = "2026-12-02T10:00:00.000Z";
  const capabilities = new Set<WorkspaceReadCapability>(["finance.read"]);
  const result = projectOrganizationWorkspace(source, decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.data.scopeChangeApprovalStates, [{ id: 6, approved: true }]);
  assert.deepEqual(result.data.timeEntryCostSummaries, [{ id: 5, projectId: 2, costAmount: 120 }]);
  const serialized = JSON.stringify({
    scopeChangeApprovalStates: result.data.scopeChangeApprovalStates,
    timeEntryCostSummaries: result.data.timeEntryCostSummaries,
  });
  for (const hidden of ["Private scope change", "Private detail", "approved-reference", "Private time note", "2026-12-01T10:00:00.000Z"]) {
    assert.equal(serialized.includes(hidden), false, hidden);
  }
});

test("when both Delivery and Finance are denied, their records and references are omitted", () => {
  const capabilities = new Set(allCapabilities);
  capabilities.delete("delivery.read");
  capabilities.delete("finance.read");
  const result = projectOrganizationWorkspace(canonical(), decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  for (const key of ["projects", "tasks", "scopeChanges", "expenses", "timeEntries", "paymentRecords"]) {
    assert.deepEqual(result.data[key], [], key);
  }
  assert.equal("rateInputs" in result.data, false);
  const proposal = (result.data.savedProposals as Record<string, unknown>[])[0];
  assert.equal("projectId" in proposal, false);
});

test("Commerce and workspace preferences are independently projected", () => {
  const capabilities = new Set(allCapabilities);
  capabilities.delete("commerce.catalog.read");
  capabilities.delete("workspace.preferences.read");
  capabilities.delete("finance.read");
  const result = projectOrganizationWorkspace(canonical(), decide(capabilities));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.data.digitalProducts, []);
  assert.deepEqual(result.data.notificationReadIds, []);
  assert.deepEqual(result.data.mutedNotificationCategories, []);
  assert.equal("currency" in result.data, false);
});

test("projection never mutates the canonical snapshot", () => {
  const source = canonical();
  const before = JSON.stringify(source);
  const capabilities = new Set(allCapabilities);
  capabilities.delete("crm.read");
  projectOrganizationWorkspace(source, decide(capabilities));
  assert.equal(JSON.stringify(source), before);
});


test("full workspace projection normalizes Finance fields and keeps a rehydrated compatibility view", () => {
  const result = projectOrganizationWorkspace(canonical(), () => true);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.data.projectFinancials, [{ id: 2, value: 5000, paid: 1000 }]);
  assert.equal((result.data.projects as Record<string, unknown>[])[0].value, 5000);
  assert.equal((result.data.projects as Record<string, unknown>[])[0].paid, 1000);
  assert.equal((result.data.scopeChanges as Record<string, unknown>[])[0].fee, 100);
  assert.equal((result.data.timeEntries as Record<string, unknown>[])[0].hourlyCostRate, 60);
  assert.equal("value" in (result.data.projects as Record<string, unknown>[])[0], true);
  assert.equal("fee" in (result.data.scopeChanges as Record<string, unknown>[])[0], true);
});


test("workspace projection keeps normalized Finance collections in the returned snapshot", () => {
  const result = projectOrganizationWorkspace(canonical(), () => true);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.ok(Array.isArray(result.data.projectFinancials));
  assert.ok(Array.isArray(result.data.scopeChangeFinancials));
  assert.ok(Array.isArray(result.data.timeEntryCosts));
});
