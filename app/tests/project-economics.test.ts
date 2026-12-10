import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculatePricing,
  calculateProjectContribution,
  formatDuration,
  safeNonNegative,
} from "../src/lib/project-economics.ts";

test("pricing quote includes overhead, contingency and target gross margin", () => {
  const result = calculatePricing({
    monthlyIncomeTarget: 4200,
    monthlyOverhead: 650,
    billableHours: 90,
    projectHours: 24,
    contingencyPercent: 15,
    targetMarginPercent: 20,
  });
  assert.equal(Number(result.loadedHourlyCost.toFixed(2)), 53.89);
  assert.equal(Number(result.projectCostWithBuffer.toFixed(2)), 1487.33);
  assert.equal(Number(result.suggestedQuote.toFixed(2)), 1859.17);
});

test("pricing safely clamps negative inputs and caps gross margin at 90 percent", () => {
  const result = calculatePricing({
    monthlyIncomeTarget: -500,
    monthlyOverhead: 900,
    billableHours: 30,
    projectHours: -12,
    contingencyPercent: -10,
    targetMarginPercent: 120,
  });
  assert.equal(result.monthlyCosts, 900);
  assert.equal(result.projectCostWithBuffer, 0);
  assert.equal(result.targetMarginPercent, 90);
  assert.equal(result.suggestedQuote, 0);
  assert.equal(safeNonNegative(Number.NaN), 0);
});

test("zero billable hours never creates an infinite or invalid quote", () => {
  const result = calculatePricing({
    monthlyIncomeTarget: 5000,
    monthlyOverhead: 1000,
    billableHours: 0,
    projectHours: 20,
    contingencyPercent: 10,
    targetMarginPercent: 25,
  });
  assert.equal(result.loadedHourlyCost, 0);
  assert.equal(result.suggestedQuote, 0);
  assert.ok(Number.isFinite(result.suggestedQuote));
});

test("project contribution respects saved historical rates and falls back for legacy sessions", () => {
  const result = calculateProjectContribution({
    projectValue: 500,
    directCosts: 30,
    fallbackHourlyCostRate: 60,
    timeEntries: [{ seconds: 3600, hourlyCostRate: 50 }, { seconds: 7200 }],
  });
  assert.equal(result.trackedHours, 3);
  assert.equal(result.labourCost, 170);
  assert.equal(result.totalCost, 200);
  assert.equal(result.contribution, 300);
  assert.equal(result.contributionMargin, 60);
});

test("project contribution handles empty work, negative duration and zero revenue", () => {
  const result = calculateProjectContribution({
    projectValue: 0,
    directCosts: -25,
    fallbackHourlyCostRate: 80,
    timeEntries: [{ seconds: -60 }, { seconds: 0, hourlyCostRate: -100 }],
  });
  assert.equal(result.trackedSeconds, 0);
  assert.equal(result.labourCost, 0);
  assert.equal(result.directCosts, 0);
  assert.equal(result.contribution, 0);
  assert.equal(result.contributionMargin, 0);
});

test("short time sessions remain visible in the timer display", () => {
  assert.equal(formatDuration(2), "0m 02s");
  assert.equal(formatDuration(185), "3m 05s");
  assert.equal(formatDuration(3660), "1h 01m");
});
