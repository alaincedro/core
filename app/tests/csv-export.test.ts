import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/lib/csv-export.ts";

test("serializes CSV values with quotes, commas and line breaks", () => {
  assert.equal(
    toCsv(["Name", "Notes"], [["Studio, Ltd", 'Said "approved"\nnext line']]),
    '"Name","Notes"\r\n"Studio, Ltd","Said ""approved""\nnext line"\r\n',
  );
});

test("neutralizes spreadsheet formula cells", () => {
  const csv = toCsv(["Name", "Amount", "Formula"], [["=HYPERLINK(\"https://example.com\")", 120, "  +SUM(A1:A2)"]]);
  assert.equal(csv, '"Name","Amount","Formula"\r\n"\'=HYPERLINK(""https://example.com"")","120","\'  +SUM(A1:A2)"\r\n');
});

test("fills missing cells and safely serializes null values", () => {
  assert.equal(toCsv(["A", "B", "C"], [[null, undefined, false]]), '"A","B","C"\r\n"","","false"\r\n');
});
