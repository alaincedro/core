import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFinanceOnlyProjectSummaries } from "../src/lib/finance-only-workspace-summary.ts";

test("Finance-only summaries include approved fees and derived labour costs without Delivery details", () => {
  const result = buildFinanceOnlyProjectSummaries(
    [{ id: 2, value: 1000, paid: 300, paymentDue: "2026-12-31" }],
    [{ projectId: 2, feeTotal: 100 }],
    [
      { projectId: 2, costAmount: 120 },
      { projectId: 2, costAmount: 60 },
    ],
  );

  assert.deepEqual(result, [{
    id: 2,
    baseValue: 1000,
    approvedScopeChangeFees: 100,
    value: 1100,
    paid: 300,
    outstanding: 800,
    paymentDue: "2026-12-31",
    labourCost: 180,
  }]);
  const serialized = JSON.stringify(result);
  for (const hidden of ["Project name", "client", "description", "startedAt", "endedAt"]) {
    assert.equal(serialized.includes(hidden), false, hidden);
  }
});

test("Finance-only summaries do not invent projects or expose unapproved scope fees", () => {
  const result = buildFinanceOnlyProjectSummaries(
    [{ id: 9, value: 500, paid: 500 }],
    [],
    [],
  );
  assert.deepEqual(result, [{
    id: 9,
    baseValue: 500,
    approvedScopeChangeFees: 0,
    value: 500,
    paid: 500,
    outstanding: 0,
    paymentDue: "",
    labourCost: 0,
  }]);
});
