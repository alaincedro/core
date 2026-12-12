import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const component = readFileSync(new URL("../src/components/data-table.tsx", import.meta.url), "utf8");

test("DataTable exposes accessible sorting state and disables non-sortable columns", () => {
  assert.match(component, /aria-sort=/);
  assert.match(component, /disabled=\{column\.sortable === false\}/);
  assert.match(component, /aria-label=\{column\.sortable === false \? column\.label :/);
});

test("DataTable never allows every column to be hidden", () => {
  assert.match(component, /visibleColumns\.length === 1/);
  assert.match(component, /disabled=\{!hidden\.includes\(column\.key\) && visibleColumns\.length === 1\}/);
});

test("DataTable keeps search, result counts, row density and horizontal overflow available", () => {
  assert.match(component, /type="search"/);
  assert.match(component, /\{filteredRows\.length\} of \{rows\.length\} records/);
  assert.match(component, /setDensity/);
  assert.match(component, /overflow-x-auto/);
});

test("Lead Pipeline table distinguishes empty workspaces and stages visually", () => {
  const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(workspace, /No enquiries yet\. Add your first lead/);
  assert.match(workspace, /row\.stage === "Won"/);
  assert.match(workspace, /row\.stage === "Lost"/);
});
