import assert from "node:assert/strict";
import { test } from "node:test";
import { buildQuotationInvoiceHtml } from "../src/lib/quotation-invoice.ts";

test("quotation invoice preserves line items and monetary totals", () => {
  const html = buildQuotationInvoiceHtml({
    client: "A Client",
    clientEmail: "client@example.com",
    project: "Photo production",
    quoteNumber: "QT-2026-123456",
    currency: "RWF",
    lineItems: [{ description: "Photography", quantity: 2, unitPrice: 100000, total: 200000 }],
    subtotal: 200000,
    discountAmount: 10000,
    taxAmount: 34200,
    amount: 224200,
    terms: "50% deposit before production",
  }, "INV-2026-123456", "2026-12-11T10:00:00.000Z");
  assert.match(html, /DRAFT · NOT PAID/);
  assert.match(html, /INV-2026-123456/);
  assert.match(html, /QT-2026-123456/);
  assert.match(html, /Photography/);
  assert.match(html, /224,200/);
  assert.match(html, /50% deposit before production/);
});

test("quotation invoice escapes client-controlled content", () => {
  const html = buildQuotationInvoiceHtml({
    client: "<script>alert(1)</script>",
    project: "Project & service",
    currency: "USD",
    lineItems: [{ description: "<img src=x>", quantity: 1, unitPrice: 10, total: 10 }],
    subtotal: 10,
    amount: 10,
  }, "INV-2026-000001", "2026-12-11T10:00:00.000Z");
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("&lt;img"));
  assert.ok(html.includes("Project &amp; service"));
});
