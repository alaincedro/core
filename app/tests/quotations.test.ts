import assert from "node:assert/strict";
import { test } from "node:test";
import { calculateQuotationTotals } from "../src/lib/quotations.ts";

test("quotation totals apply line quantities, discount and tax in order", () => {
  const result = calculateQuotationTotals([
    { description: "Photography", quantity: "2", unitPrice: "150000" },
    { description: "Editing", quantity: "1", unitPrice: "80000" },
  ], "10", "18");
  assert.equal(result.valid, true);
  assert.equal(result.subtotal, 380000);
  assert.equal(result.discountAmount, 38000);
  assert.equal(result.taxAmount, 61560);
  assert.equal(result.total, 403560);
});

test("quotation totals ignore blank rows and safely clamp percentage inputs", () => {
  const result = calculateQuotationTotals([
    { description: "  ", quantity: "1", unitPrice: "100" },
    { description: "Design", quantity: 3, unitPrice: 25 },
  ], 140, -5);
  assert.equal(result.valid, true);
  assert.equal(result.lineItems.length, 1);
  assert.equal(result.subtotal, 75);
  assert.equal(result.discountPercent, 100);
  assert.equal(result.discountAmount, 75);
  assert.equal(result.taxPercent, 0);
  assert.equal(result.total, 0);
});

test("quotation rejects missing descriptions, zero quantities and invalid prices", () => {
  assert.equal(calculateQuotationTotals([{ description: "", quantity: 1, unitPrice: 20 }]).valid, false);
  assert.equal(calculateQuotationTotals([{ description: "Item", quantity: 0, unitPrice: 20 }]).valid, false);
  assert.equal(calculateQuotationTotals([{ description: "Item", quantity: 1, unitPrice: -20 }]).valid, false);
  assert.equal(calculateQuotationTotals([{ description: "Item", quantity: "x", unitPrice: 20 }]).valid, false);
});

test("quotation currency totals are rounded to two decimal places", () => {
  const result = calculateQuotationTotals([{ description: "Service", quantity: 3, unitPrice: 0.335 }], 0, 5);
  assert.equal(result.subtotal, 1.01);
  assert.equal(result.taxAmount, 0.05);
  assert.equal(result.total, 1.06);
});

test("zero-decimal currencies round each quotation line to whole units", () => {
  const result = calculateQuotationTotals([
    { description: "Service", quantity: 3, unitPrice: 0.335 },
  ], 0, 5, 0);
  assert.equal(result.subtotal, 1);
  assert.equal(result.taxAmount, 0);
  assert.equal(result.total, 1);
});
