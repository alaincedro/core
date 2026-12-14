import test from "node:test";
import assert from "node:assert/strict";
import { buildMyDayActions, countOverdueLeadFollowUps, getMyDayQueueTarget } from "../src/lib/my-day.ts";

const formatMoney = (amount: number) => `$${amount.toFixed(2)}`;
const getProjectValue = (project: { value: number }) => project.value;

test("prioritizes approvals, overdue tasks, due-today work and overdue payments", () => {
  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks: [
      { id: 1, title: "Late edit", projectId: 10, due: "2026-12-10", done: false },
      { id: 2, title: "Today's review", projectId: 10, due: "2026-12-11", done: false },
      { id: 3, title: "Finished task", projectId: 10, due: "2026-12-09", done: true },
    ],
    projects: [
      { id: 10, name: "Campaign", client: "Acme", status: "Active", value: 900, paid: 400, due: "2026-12-14", paymentDue: "2026-12-09" },
    ],
    scopeChanges: [
      { id: 20, projectId: 10, title: "Extra cut", status: "Proposed" },
      { id: 21, projectId: 10, title: "Approved change", status: "Approved" },
    ],
    getProjectValue,
    formatMoney,
  });

  assert.deepEqual(
    actions.map((action) => action.eyebrow),
    ["CLIENT APPROVAL", "OVERDUE TASK", "DUE TODAY", "PAYMENT FOLLOW-UP", "UPCOMING DEADLINE"],
  );
  assert.equal(actions[0]?.target, "Scope Control");
  assert.equal(actions[1]?.taskId, 1);
  assert.equal(actions[2]?.taskId, 2);
  assert.equal(actions[3]?.title, "$500.00 outstanding");
});

test("excludes completed tasks and fully paid balances but retains collections due", () => {
  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks: [{ id: 1, title: "Done", projectId: null, due: "2026-12-10", done: true }],
    projects: [
      { id: 1, name: "Finished", client: "A", status: "Completed", value: 100, paid: 0, due: "2026-12-12" },
      { id: 2, name: "Paid", client: "B", status: "Active", value: 100, paid: 100, due: "" },
    ],
    scopeChanges: [{ id: 1, projectId: 2, title: "Declined", status: "Declined" }],
    getProjectValue,
    formatMoney,
  });

  assert.deepEqual(actions.map((action) => action.key), ["balance-1"]);
});

test("keeps the queue short and preserves priority order", () => {
  const tasks = Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    title: `Overdue ${index + 1}`,
    projectId: null,
    due: "2026-12-10",
    done: false,
  }));

  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks,
    projects: [],
    scopeChanges: [],
    getProjectValue,
    formatMoney,
  });

  assert.equal(actions.length, 8);
  assert.equal(actions[0]?.key, "task-1");
  assert.equal(actions[7]?.key, "task-8");
});

test("orders tasks by urgency and dates, and deadlines by nearest date without mutating records", () => {
  const tasks = [
    { id: 4, title: "Low urgency", projectId: null, due: "2026-12-12", done: false, priority: "Low" as const },
    { id: 3, title: "Urgent task", projectId: null, due: "2026-12-10", done: false, priority: "Urgent" as const },
    { id: 2, title: "High task", projectId: null, due: "2026-12-09", done: false, priority: "High" as const },
    { id: 1, title: "Normal task", projectId: null, due: "2026-12-08", done: false, priority: "Normal" as const },
  ];
  const originalTaskOrder = tasks.map((task) => task.id);
  const projects = [
    { id: 3, name: "Later deadline", client: "C", status: "Active", value: 500, paid: 0, due: "2026-12-17", paymentDue: "2026-12-10" },
    { id: 2, name: "Earlier deadline", client: "B", status: "Active", value: 300, paid: 0, due: "2026-12-12", paymentDue: "2026-12-09" },
    { id: 1, name: "No payment date", client: "A", status: "Active", value: 100, paid: 0, due: "2026-12-13" },
  ];

  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks,
    projects,
    scopeChanges: [],
    getProjectValue,
    formatMoney,
  });

  assert.deepEqual(
    actions.filter((action) => action.eyebrow === "OVERDUE TASK").map((action) => action.taskId),
    [3, 2, 1],
  );
  assert.deepEqual(
    actions.filter((action) => action.eyebrow === "PAYMENT FOLLOW-UP").map((action) => action.key),
    ["payment-2", "payment-3"],
  );
  assert.deepEqual(
    actions.filter((action) => action.eyebrow === "UPCOMING DEADLINE").map((action) => action.key),
    ["deadline-2", "deadline-1", "deadline-3"],
  );
  assert.deepEqual(tasks.map((task) => task.id), originalTaskOrder);
});

test("puts urgent undated work before lower-priority future tasks", () => {
  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks: [
      { id: 1, title: "Later normal task", projectId: null, due: "2026-12-15", done: false, priority: "Normal" },
      { id: 2, title: "Urgent without date", projectId: null, due: "", done: false, priority: "Urgent" },
    ],
    projects: [],
    scopeChanges: [],
    getProjectValue,
    formatMoney,
  });

  assert.deepEqual(actions.map((action) => action.taskId), [2, 1]);
});

test("includes the recorded next action in lead follow-up priorities", () => {
  const actions = buildMyDayActions({
    today: "2026-12-11", weekEnd: "2026-12-18", tasks: [],
    leads: [{ id: 4, name: "Priority lead", status: "Qualified", source: "Referral", nextFollowUp: "2026-12-10", nextAction: "Send the project brief" }],
    projects: [], scopeChanges: [], getProjectValue, formatMoney,
  });
  assert.match(actions[0]?.detail || "", /Next action: Send the project brief/);
});

test("counts only active leads with follow-up dates before today", () => {
  const leads = [
    { id: 1, name: "Overdue", status: "New", source: "Website", nextFollowUp: "2026-12-10" },
    { id: 2, name: "Due today", status: "Qualified", source: "Referral", nextFollowUp: "2026-12-11" },
    { id: 3, name: "Won", status: "Won", source: "Website", nextFollowUp: "2026-12-09" },
    { id: 4, name: "Lost", status: "Lost", source: "Website", nextFollowUp: "2026-12-09" },
    { id: 5, name: "Unscheduled", status: "New", source: "Website", nextFollowUp: "" },
  ];
  assert.equal(countOverdueLeadFollowUps(leads, "2026-12-11"), 1);
  assert.equal(countOverdueLeadFollowUps([], "2026-12-11"), 0);
});

test("My Day queue shortcut opens the first visible priority instead of always opening Tasks", () => {
  assert.equal(getMyDayQueueTarget([{ key: "lead", eyebrow: "LEAD FOLLOW-UP", title: "Follow up", detail: "", target: "Leads", label: "Open", tone: "attention" }]), "Leads");
  assert.equal(getMyDayQueueTarget([{ key: "scope", eyebrow: "CLIENT APPROVAL", title: "Approve", detail: "", target: "Scope Control", label: "Review", tone: "attention" }]), "Scope Control");
  assert.equal(getMyDayQueueTarget([{ key: "payment", eyebrow: "PAYMENT FOLLOW-UP", title: "Collect", detail: "", target: "Projects", label: "Review", tone: "attention" }]), "Projects");
  assert.equal(getMyDayQueueTarget([]), null);
});

test("includes overdue and upcoming lead follow-ups in the same capped queue", () => {
  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks: [],
    leads: [
      { id: 2, name: "Upcoming lead", status: "Qualified", source: "Referral", nextFollowUp: "2026-12-15" },
      { id: 1, name: "Overdue lead", status: "New", source: "Website", nextFollowUp: "2026-12-09" },
      { id: 3, name: "Won lead", status: "Won", source: "Referral", nextFollowUp: "2026-12-10" },
    ],
    projects: [],
    scopeChanges: [],
    getProjectValue,
    formatMoney,
  });
  assert.deepEqual(actions.map((action) => action.key), ["lead-overdue-1", "lead-upcoming-2"]);
  assert.equal(actions[0]?.target, "Leads");
  assert.equal(actions[0]?.tone, "attention");
  assert.equal(actions[1]?.tone, "today");
});

test("My Day keeps the combined lead and task queue capped at eight priorities", () => {
  const leads = Array.from({ length: 10 }, (_, index) => ({
    id: index + 1,
    name: `Lead ${index + 1}`,
    status: "New",
    source: "Website",
    nextFollowUp: "2026-12-10",
  }));
  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks: Array.from({ length: 10 }, (_, index) => ({
      id: index + 1, title: `Task ${index + 1}`, projectId: null, due: "2026-12-10", done: false,
    })),
    leads,
    projects: [],
    scopeChanges: [],
    getProjectValue,
    formatMoney,
  });
  assert.equal(actions.length, 8);
  assert.ok(actions.every((action) => action.target === "Leads"));
});


test("Finance-only My Day shows overdue and open balances without Delivery names", () => {
  const actions = buildMyDayActions({
    today: "2026-12-11",
    weekEnd: "2026-12-18",
    tasks: [],
    projects: [],
    financeOnlyProjects: [
      { id: 7, value: 900, paid: 400, paymentDue: "2026-12-09" },
      { id: 8, value: 500, paid: 200, paymentDue: "2026-12-15" },
      { id: 9, value: 100, paid: 100, paymentDue: "2026-12-08" },
    ],
    scopeChanges: [],
    getProjectValue,
    formatMoney,
  });
  assert.deepEqual(actions.map((action) => action.key), ["finance-payment-7", "finance-balance-8"]);
  assert.equal(actions[0]?.target, "Expenses");
  assert.match(actions[0]?.detail || "", /Restricted project #7/);
  assert.doesNotMatch(JSON.stringify(actions), /Confidential Client|Project name|Launch/);
  assert.equal(actions[1]?.target, "Expenses");
});
