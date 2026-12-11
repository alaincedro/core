import test from "node:test";
import assert from "node:assert/strict";
import { buildMyDayActions } from "../src/lib/my-day.ts";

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
