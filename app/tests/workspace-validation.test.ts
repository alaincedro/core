import assert from "node:assert/strict";
import { test } from "node:test";
import { validWorkspaceData, validWorkspaceReadProjection } from "../src/lib/workspace-validation.ts";
import { normalizeWorkspaceFinancials, validNormalizedWorkspaceFinancials } from "../src/lib/workspace-financial-normalization.ts";
import { CURRENCIES } from "../src/lib/currencies.ts";

test("workspace read projections reject malformed optional Finance collections", () => {
  const valid = { clients: [], projects: [], expenses: [], projectFinancials: [], scopeChangeFinancials: [], timeEntryCosts: [], scopeChangeApprovalStates: [], timeEntryCostSummaries: [] };
  assert.equal(validWorkspaceReadProjection(valid), true);
  assert.equal(validWorkspaceReadProjection({ ...valid, projectFinancials: {} }), false);
  assert.equal(validWorkspaceReadProjection({ ...valid, scopeChangeApprovalStates: null }), false);
  assert.equal(validWorkspaceReadProjection({ ...valid, timeEntryCostSummaries: "invalid" }), false);
  assert.equal(validWorkspaceReadProjection({ ...valid, projectFinancials: [{ id: 1, value: "bad", paid: 0 }] }), false);
  assert.equal(validWorkspaceReadProjection({ ...valid, scopeChangeApprovalStates: [{ id: 1, approved: "yes" }] }), false);
  assert.equal(validWorkspaceReadProjection({ ...valid, approvedScopeChangeFeeTotals: [{ projectId: 2, feeTotal: -1 }] }), false);
  assert.equal(validWorkspaceReadProjection({ ...valid, timeEntryCostSummaries: [{ projectId: 2, costAmount: -1 }] }), false);
});

const validWorkspace = () => ({
  clients: [{ id: 1, name: "Client", email: "client@example.com", company: "Studio" }],
  projects: [
    {
      id: 2,
      name: "Brand film",
      client: "Client",
      status: "In progress",
      value: 1_000,
      paid: 200,
      due: "2026-12-31",
      estimatedHours: 20,
      scopeSummary: "One film",
      includedRevisions: 2,
      usedRevisions: 1,
    },
  ],
  expenses: [{ id: 3, label: "Travel", amount: 50, projectId: 2 }],
  tasks: [{ id: 4, title: "Edit film", projectId: 2, due: "2026-12-20", done: false }],
  timeEntries: [
    {
      id: 5,
      projectId: 2,
      description: "Editing",
      startedAt: "2026-12-10T08:00:00.000Z",
      endedAt: "2026-12-10T10:00:00.000Z",
      hourlyCostRate: 35,
    },
  ],
  scopeChanges: [
    {
      id: 6,
      projectId: 2,
      title: "Extra cut",
      description: "One additional cut",
      fee: 100,
      hours: 3,
      status: "Approved",
      clientApprovalReference: "Approval email · 10 Dec 2026",
      createdAt: "2026-12-10T08:00:00.000Z",
      approvedAt: "2026-12-10T09:00:00.000Z",
    },
  ],
  currency: "USD",
  rateInputs: {
    monthlyPay: "4200",
    expenses: "650",
    hours: "90",
    projectHours: "24",
    contingency: "15",
    targetMargin: "20",
  },
  proposal: {
    client: "Client",
    project: "Film",
    deliverables: "One film",
    timeline: "2 weeks",
    amount: "1000",
    terms: "50% deposit",
  },
});


test("accepts a valid lead pipeline alongside existing workspace records", () => {
  const data = {
    ...validWorkspace(),
    leads: [{
      id: 9,
      name: "Prospective client",
      email: "prospect@example.com",
      company: "New Studio",
      source: "Referral",
      value: 2_500,
      nextFollowUp: "2026-12-18",
      status: "Qualified",
    }],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("accepts optional lead next-action and contact-history metadata", () => {
  const data = {
    ...validWorkspace(),
    leads: [{ id: 12, name: "Tracked prospect", email: "", company: "", source: "Event", value: 500, nextFollowUp: "2026-12-18", nextAction: "Arrange a discovery call", createdAt: "2026-12-10T08:00:00.000Z", lastContactedAt: "2026-12-12T09:00:00.000Z", status: "Qualified" }],
  };
  assert.equal(validWorkspaceData(data), true);
  data.leads[0].nextAction = "x".repeat(501);
  assert.equal(validWorkspaceData(data), false);
  data.leads[0].nextAction = "Valid action";
  data.leads[0].lastContactedAt = "not-a-date";
  assert.equal(validWorkspaceData(data), false);
});

test("accepts legacy workspaces without a lead collection", () => {
  assert.equal(validWorkspaceData(validWorkspace()), true);
});

test("accepts website-origin leads with a stable source reference and original contact details", () => {
  const data = {
    ...validWorkspace(),
    leads: [{ id: 11, name: "Website prospect", email: "prospect@example.com", company: "Prospect Studio", source: "Website", value: 0, nextFollowUp: "", status: "New", sourceSubmissionId: "wcs_1234567890abcdef", phone: "+250700000000", sourceMessage: "Please contact us about a project." }],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects malformed website-origin lead references and oversized source messages", () => {
  const invalidReference = { ...validWorkspace(), leads: [{ id: 11, name: "Prospect", email: "", company: "", source: "Website", value: 0, nextFollowUp: "", status: "New", sourceSubmissionId: "submission-123" }] };
  assert.equal(validWorkspaceData(invalidReference), false);
  const oversizedMessage = { ...validWorkspace(), leads: [{ id: 11, name: "Prospect", email: "", company: "", source: "Website", value: 0, nextFollowUp: "", status: "New", sourceSubmissionId: "wcs_1234567890abcdef", sourceMessage: "x".repeat(4_001) }] };
  assert.equal(validWorkspaceData(oversizedMessage), false);
});

test("rejects malformed lead records and duplicate lead identifiers", () => {
  const malformed = {
    ...validWorkspace(),
    leads: [{
      id: 9,
      name: "",
      email: "prospect@example.com",
      company: "",
      source: "Referral",
      value: 2_500,
      nextFollowUp: "",
      status: "Qualified",
    }],
  };
  assert.equal(validWorkspaceData(malformed), false);
  const duplicate = {
    ...validWorkspace(),
    leads: [
      { id: 9, name: "One", email: "", company: "", source: "Website", value: 0, nextFollowUp: "", status: "New" },
      { id: 9, name: "Two", email: "", company: "", source: "Event", value: 0, nextFollowUp: "", status: "New" },
    ],
  };
  assert.equal(validWorkspaceData(duplicate), false);
});

test("accepts a saved proposal linked to an existing lead and project", () => {
  const data = {
    ...validWorkspace(),
    leads: [{ id: 9, name: "Prospect", email: "prospect@example.com", company: "Studio", source: "Referral", value: 1_500, nextFollowUp: "", status: "Won" }],
    savedProposals: [{
      id: 10, leadId: 9, client: "Studio", clientEmail: "prospect@example.com", clientCompany: "Studio", contactName: "Prospect",
      project: "Brand campaign", deliverables: "Campaign assets", timeline: "3 weeks", amount: 1_500, terms: "50% upfront", currency: "USD",
      status: "Accepted", createdAt: "2026-12-10T08:00:00.000Z", acceptedAt: "2026-12-10T09:00:00.000Z", projectId: 2,
    }],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects accepted proposals without a linked project", () => {
  const data = {
    ...validWorkspace(),
    savedProposals: [{
      id: 10, leadId: null, client: "Client", clientEmail: "", clientCompany: "", contactName: "Client",
      project: "Brand campaign", deliverables: "Campaign assets", timeline: "", amount: 1_500, terms: "", currency: "USD",
      status: "Accepted", createdAt: "2026-12-10T08:00:00.000Z", acceptedAt: "2026-12-10T09:00:00.000Z", projectId: 999,
    }],
  };
  assert.equal(validWorkspaceData(data), false);
});

test("accepts legacy workspaces without saved proposal records", () => {
  assert.equal(validWorkspaceData(validWorkspace()), true);
});
test("accepts a valid workspace with project, time and approved scope records", () => {
  assert.equal(validWorkspaceData(validWorkspace()), true);
});

test("accepts a legacy workspace without newer optional collections or fields", () => {
  const legacy = {
    clients: [{ id: 1, name: "Client", email: "", company: "" }],
    projects: [
      {
        id: 2,
        name: "Project",
        client: "Client",
        status: "Discovery",
        value: 500,
        paid: 0,
        due: "",
      },
    ],
    expenses: [],
    rateInputs: {
      monthlyPay: "1000",
      expenses: "100",
      hours: "80",
      projectHours: "10",
      contingency: "10",
    },
  };
  assert.equal(validWorkspaceData(legacy), true);
});

test("rejects duplicate record identifiers", () => {
  const data = validWorkspace();
  data.clients.push({ ...data.clients[0] });
  assert.equal(validWorkspaceData(data), false);
});

test("rejects dangling project references", () => {
  const data = validWorkspace();
  data.expenses[0].projectId = 999;
  assert.equal(validWorkspaceData(data), false);
});

test("rejects more than one active timer", () => {
  const data = validWorkspace();
  data.timeEntries.push({
    id: 7,
    projectId: 2,
    description: "Second timer",
    startedAt: "2026-12-10T11:00:00.000Z",
    endedAt: null,
    hourlyCostRate: 35,
  });
  data.timeEntries[0].endedAt = null;
  assert.equal(validWorkspaceData(data), false);
});

test("rejects an approved change without documented client approval", () => {
  const data = validWorkspace();
  data.scopeChanges[0].clientApprovalReference = "";
  assert.equal(validWorkspaceData(data), false);
});

test("accepts payment history linked to an existing project", () => {
  const data = validWorkspace();
  data.paymentRecords = [{ id: 8, projectId: 2, amount: 100, date: "2026-12-10", method: "Bank transfer", note: "TX-123" }];
  data.projects[0].paymentDue = "2026-12-15";
  assert.equal(validWorkspaceData(data), true);
});

test("rejects payment history with invalid amounts or missing projects", () => {
  const invalidAmount = validWorkspace();
  invalidAmount.paymentRecords = [{ id: 8, projectId: 2, amount: 0, date: "2026-12-10", method: "Cash", note: "" }];
  assert.equal(validWorkspaceData(invalidAmount), false);
  const missingProject = validWorkspace();
  missingProject.paymentRecords = [{ id: 8, projectId: 999, amount: 100, date: "2026-12-10", method: "Cash", note: "" }];
  assert.equal(validWorkspaceData(missingProject), false);
});

test("rejects payments that exceed the base project value plus approved changes", () => {
  const data = validWorkspace();
  data.projects[0].paid = 1_101;
  assert.equal(validWorkspaceData(data), false);
});

test("rejects unsupported currencies and malformed time sessions", () => {
  const unsupported = validWorkspace();
  unsupported.currency = "ABC";
  assert.equal(validWorkspaceData(unsupported), false);
  const malformed = validWorkspace();
  malformed.timeEntries[0].endedAt = "not-a-date";
  assert.equal(validWorkspaceData(malformed), false);
});

test("all advertised currency codes are supported by the runtime formatter", () => {
  assert.equal(CURRENCIES.length, 34);
  for (const currency of CURRENCIES) {
    assert.doesNotThrow(() =>
      new Intl.NumberFormat("en-US", { style: "currency", currency }).format(1234.56),
    );
  }
});


test("accepts persisted notification read state and category preferences", () => {
  const data = {
    ...validWorkspace(),
    notificationReadIds: ["task-due-4-2026-12-20", "proposal-accepted-10-2026-12-10T09:00:00.000Z"],
    mutedNotificationCategories: ["Finance", "Sales"],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects malformed notification state and unsupported categories", () => {
  const malformedIds = { ...validWorkspace(), notificationReadIds: [42] };
  assert.equal(validWorkspaceData(malformedIds), false);
  const unsupportedCategory = { ...validWorkspace(), mutedNotificationCategories: ["Security"] };
  assert.equal(validWorkspaceData(unsupportedCategory), false);
});


test("accepts customer profile notes and phone details", () => {
  const base = validWorkspace();
  const data = {
    ...base,
    clients: base.clients.map((client) => ({ ...client, phone: "+250 700 000 000", notes: "Prefers email contact. Review quarterly." })),
  };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects customer profile fields beyond supported limits", () => {
  const base = validWorkspace();
  const tooLongPhone = { ...base, clients: base.clients.map((client) => ({ ...client, phone: "1".repeat(41) })) };
  assert.equal(validWorkspaceData(tooLongPhone), false);
  const tooLongNotes = { ...base, clients: base.clients.map((client) => ({ ...client, notes: "x".repeat(10_001) })) };
  assert.equal(validWorkspaceData(tooLongNotes), false);
});


test("accepts project milestones and ordered task dependencies", () => {
  const base = validWorkspace();
  const data = {
    ...base,
    projects: base.projects.map((project) => ({ ...project, milestones: [{ id: 20, title: "First review", due: "2026-12-15", done: false }] })),
    tasks: [
      { ...base.tasks[0], priority: "High" },
      { id: 7, title: "Publish final files", projectId: 2, due: "2026-12-22", done: false, priority: "Urgent", dependsOnTaskId: 4 },
    ],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects malformed milestones and invalid or cyclic task dependencies", () => {
  const base = validWorkspace();
  const malformedMilestone = {
    ...base,
    projects: base.projects.map((project) => ({ ...project, milestones: [{ id: 20, title: "Review", due: "", done: "yes" }] })),
  };
  assert.equal(validWorkspaceData(malformedMilestone), false);

  const missingDependency = {
    ...base,
    tasks: [{ ...base.tasks[0], dependsOnTaskId: 99 }],
  };
  assert.equal(validWorkspaceData(missingDependency), false);

  const cyclicDependencies = {
    ...base,
    tasks: [
      { ...base.tasks[0], dependsOnTaskId: 7 },
      { id: 7, title: "Publish", projectId: 2, due: "", done: false, dependsOnTaskId: 4 },
    ],
  };
  assert.equal(validWorkspaceData(cyclicDependencies), false);
});


test("accepts recurring tasks with supported frequencies", () => {
  const base = validWorkspace();
  const data = { ...base, tasks: [{ ...base.tasks[0], recurrence: "Weekly", priority: "Urgent" }] };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects unsupported recurring task frequencies", () => {
  const base = validWorkspace();
  const data = { ...base, tasks: [{ ...base.tasks[0], recurrence: "Daily" }] };
  assert.equal(validWorkspaceData(data), false);
});


test("accepts digital product catalog records", () => {
  const data = {
    ...validWorkspace(),
    digitalProducts: [{
      id: 20,
      name: "Brand identity starter kit",
      description: "A downloadable brand identity resource pack.",
      category: "Design resources",
      kind: "Template",
      price: 29,
      currency: "USD",
      status: "Ready",
      createdAt: "2026-12-11T12:00:00.000Z",
    }],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("accepts legacy workspaces without a digital product catalog", () => {
  assert.equal(validWorkspaceData(validWorkspace()), true);
});

test("rejects malformed digital products and duplicate product identifiers", () => {
  const malformed = {
    ...validWorkspace(),
    digitalProducts: [{
      id: 20,
      name: "",
      description: "A resource",
      category: "Design",
      kind: "Unknown",
      price: -10,
      currency: "USD",
      status: "Published",
      createdAt: "not-a-date",
    }],
  };
  assert.equal(validWorkspaceData(malformed), false);

  const duplicate = {
    ...validWorkspace(),
    digitalProducts: [
      { id: 20, name: "One", description: "", category: "", kind: "Download", price: 0, currency: "USD", status: "Draft", createdAt: "2026-12-11T12:00:00.000Z" },
      { id: 20, name: "Two", description: "", category: "", kind: "Download", price: 0, currency: "USD", status: "Draft", createdAt: "2026-12-11T12:00:00.000Z" },
    ],
  };
  assert.equal(validWorkspaceData(duplicate), false);
});

test("accepts private file metadata on digital products", () => {
  const data = {
    ...validWorkspace(),
    digitalProducts: [{
      id: 20, name: "Brand kit", description: "", category: "Design", kind: "Template",
      price: 29, currency: "USD", status: "Draft", createdAt: "2026-12-11T12:00:00.000Z",
      file: { name: "brand-kit.zip", contentType: "application/zip", sizeBytes: 1024 },
    }],
  };
  assert.equal(validWorkspaceData(data), true);
});

test("rejects invalid private file metadata on digital products", () => {
  const data = {
    ...validWorkspace(),
    digitalProducts: [{
      id: 20, name: "Brand kit", description: "", category: "Design", kind: "Template",
      price: 29, currency: "USD", status: "Draft", createdAt: "2026-12-11T12:00:00.000Z",
      file: { name: "", contentType: "application/zip", sizeBytes: 30 * 1024 * 1024 },
    }],
  };
  assert.equal(validWorkspaceData(data), false);
});

test("projected workspace validation accepts redacted cross-domain references without weakening canonical validation", () => {
  const projection = {
    clients: [],
    leads: [],
    savedProposals: [{
      id: 1, client: "A client", clientEmail: "client@example.test", clientCompany: "",
      contactName: "", project: "A project", deliverables: "Work", timeline: "",
      amount: 100, terms: "", currency: "USD", status: "Accepted",
      createdAt: "2026-12-01T00:00:00.000Z", acceptedAt: "2026-12-02T00:00:00.000Z",
    }],
    projects: [],
    expenses: [],
    tasks: [],
    timeEntries: [],
    scopeChanges: [],
    paymentRecords: [],
    digitalProducts: [],
    notificationReadIds: [],
    mutedNotificationCategories: [],
  };
  assert.equal(validWorkspaceReadProjection(projection), true);
  assert.equal(validWorkspaceData(projection), false);
  assert.equal(validWorkspaceReadProjection({ ...projection, projects: null }), false);
});


test("normalizes legacy Delivery financial fields into separate Finance collections without changing values", () => {
  const legacy = validWorkspace();
  const normalized = normalizeWorkspaceFinancials(legacy);
  assert.equal(normalized.workspaceSchemaVersion, 2);
  assert.deepEqual(normalized.projects, [{
    id: 2, name: "Brand film", client: "Client", status: "In progress",
    due: "2026-12-31", estimatedHours: 20, scopeSummary: "One film",
    includedRevisions: 2, usedRevisions: 1,
  }]);
  assert.deepEqual(normalized.projectFinancials, [{ id: 2, value: 1_000, paid: 200 }]);
  assert.deepEqual(normalized.scopeChangeFinancials, [{ id: 6, projectId: 2, fee: 100 }]);
  assert.deepEqual(normalized.timeEntryCosts, [{ id: 5, projectId: 2, hourlyCostRate: 35 }]);
  assert.equal("fee" in (normalized.scopeChanges as Record<string, unknown>[])[0], false);
  assert.equal("hourlyCostRate" in (normalized.timeEntries as Record<string, unknown>[])[0], false);
  assert.equal(validWorkspaceData(normalized), true);
  assert.equal(validNormalizedWorkspaceFinancials(normalized), true);
  assert.deepEqual(normalizeWorkspaceFinancials(normalized), normalized);
});

test("normalized Finance values remain authoritative when a projected Delivery write omits hidden fields", () => {
  const normalized = normalizeWorkspaceFinancials(validWorkspace());
  const next = normalizeWorkspaceFinancials({
    ...normalized,
    projects: [{ ...(normalized.projects as Record<string, unknown>[])[0], name: "Updated delivery name" }],
    scopeChanges: [{ ...(normalized.scopeChanges as Record<string, unknown>[])[0], hours: 4 }],
    timeEntries: [{ ...(normalized.timeEntries as Record<string, unknown>[])[0], description: "Updated time note" }],
  });
  assert.equal((next.projectFinancials as Record<string, unknown>[])[0].value, 1_000);
  assert.equal((next.projectFinancials as Record<string, unknown>[])[0].paid, 200);
  assert.equal((next.scopeChangeFinancials as Record<string, unknown>[])[0].fee, 100);
  assert.equal((next.timeEntryCosts as Record<string, unknown>[])[0].hourlyCostRate, 35);
});


test("normalized Finance collections reject fields owned by Delivery or other domains", () => {
  const normalized = normalizeWorkspaceFinancials(validWorkspace());
  const projectFinancials = normalized.projectFinancials as Record<string, unknown>[];
  const scopeChangeFinancials = normalized.scopeChangeFinancials as Record<string, unknown>[];
  const timeEntryCosts = normalized.timeEntryCosts as Record<string, unknown>[];
  assert.equal(validNormalizedWorkspaceFinancials({ ...normalized, projectFinancials: [{ ...projectFinancials[0], clientNotes: "private" }] }), false);
  assert.equal(validNormalizedWorkspaceFinancials({ ...normalized, scopeChangeFinancials: [{ ...scopeChangeFinancials[0], description: "delivery detail" }] }), false);
  assert.equal(validNormalizedWorkspaceFinancials({ ...normalized, timeEntryCosts: [{ ...timeEntryCosts[0], description: "delivery detail" }] }), false);
});

test("normalized workspaces reject missing project financial records and incomplete legacy values", () => {
  const normalized = normalizeWorkspaceFinancials(validWorkspace());
  assert.equal(validNormalizedWorkspaceFinancials({ ...normalized, projectFinancials: [] }), false);
  const legacy = validWorkspace();
  legacy.projects[0].value = undefined as never;
  legacy.projects[0].paid = undefined as never;
  assert.equal(validNormalizedWorkspaceFinancials(normalizeWorkspaceFinancials(legacy)), false);
});
