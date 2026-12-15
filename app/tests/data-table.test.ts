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
  const leadTable = readFileSync(new URL("../src/components/lead-pipeline-table.tsx", import.meta.url), "utf8");
  assert.match(leadTable, /No enquiries yet\. Add your first lead/);
  assert.match(leadTable, /row\.stage === "Won"/);
  assert.match(leadTable, /row\.stage === "Lost"/);
});

test("table model filters records case-insensitively across searchable columns", async () => {
  const { filterAndSortRows } = await import("../src/lib/data-table-model.ts");
  const rows = [
    { id: 1, name: "Acme Studio", amount: 200, internal: "secret" },
    { id: 2, name: "Northstar", amount: 100, internal: "Acme hidden" },
    { id: 3, name: "ACME Works", amount: 300, internal: "private" },
  ];
  const columns = [
    { key: "name", label: "Name", getValue: (row: typeof rows[number]) => row.name },
    { key: "amount", label: "Amount", getValue: (row: typeof rows[number]) => row.amount },
    { key: "internal", label: "Internal", getValue: (row: typeof rows[number]) => row.internal, searchable: false },
  ];
  const result = filterAndSortRows(rows, columns, " acme ", { key: "name", direction: "asc" });
  assert.deepEqual(result.map((row: typeof rows[number]) => row.id), [1, 3]);
});

test("table model sorts numeric values and preserves stable order for ties", async () => {
  const { filterAndSortRows } = await import("../src/lib/data-table-model.ts");
  const rows = [
    { id: "first", amount: 10 },
    { id: "second", amount: 5 },
    { id: "third", amount: 10 },
  ];
  const columns = [{ key: "amount", label: "Amount", getValue: (row: typeof rows[number]) => row.amount }];
  assert.deepEqual(
    filterAndSortRows(rows, columns, "", { key: "amount", direction: "asc" }).map((row: typeof rows[number]) => row.id),
    ["second", "first", "third"],
  );
  assert.deepEqual(
    filterAndSortRows(rows, columns, "", { key: "amount", direction: "desc" }).map((row: typeof rows[number]) => row.id),
    ["first", "third", "second"],
  );
});

test("table model leaves row order unchanged when the selected column is not sortable", async () => {
  const { filterAndSortRows } = await import("../src/lib/data-table-model.ts");
  const rows = [{ id: 1, label: "Z" }, { id: 2, label: "A" }];
  const columns = [{ key: "label", label: "Label", getValue: (row: typeof rows[number]) => row.label, sortable: false }];
  assert.deepEqual(filterAndSortRows(rows, columns, "", { key: "label", direction: "asc" }), rows);
});

test("DataTable persists view preferences per named view and tolerates unavailable storage", () => {
  assert.match(component, /preferenceKey\?: string/);
  assert.match(component, /core:data-table:/);
  assert.match(component, /localStorage\.getItem/);
  assert.match(component, /localStorage\.setItem/);
  assert.match(component, /loadedPreferenceKey !== preferenceIdentity/);
  assert.match(component, /setHidden\(\[\]\)/);
  assert.match(component, /setQuery\(""\)/);
  assert.match(component, /setPage\(0\)/);
  assert.match(component, /setDensity\("comfortable"\)/);
  assert.match(component, /A malformed or unavailable local setting must not block the table/);
  const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(workspace, /preferenceKey=\{"lead-pipeline-" \+ account\?\.id \+ "-" \+ activeOrganizationId\}/);
});

test("DataTable exports the current filtered rows and visible columns through the safe CSV serializer", () => {
  assert.match(component, /import \{ toCsv \} from "\@\/lib\/csv-export"/);
  assert.match(component, /visibleColumns\.map\(\(column\) => column\.label\)/);
  assert.match(component, /filteredRows\.map\(\(row\) => visibleColumns\.map/);
  assert.match(component, /download = exportFilename/);
  assert.match(component, /disabled=\{!filteredRows\.length\}/);
  const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const leadTable = readFileSync(new URL("../src/components/lead-pipeline-table.tsx", import.meta.url), "utf8");
  assert.match(leadTable, /exportFilename="leads\.csv"/);
});

test("DataTable paginates large result sets and resets to the first page after search or sorting", () => {
  assert.match(component, /const \[pageSize, setPageSize\] = useState\(25\)/);
  assert.match(component, /const pageRows = filteredRows\.slice/);
  assert.match(component, /setPage\(0\)/);
  assert.match(component, /Rows per page/);
  assert.match(component, /Page \{currentPage \+ 1\} of \{pageCount\}/);
  assert.match(component, /disabled=\{currentPage === 0\}/);
  assert.match(component, /disabled=\{currentPage \+ 1 >= pageCount\}/);
});


test("Client directory offers a searchable spreadsheet-style view and preserves the detailed profile workflow", () => {
  const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const clientTable = readFileSync(new URL("../src/components/client-directory-table.tsx", import.meta.url), "utf8");
  assert.match(workspace, /LazyClientDirectoryTable/);
  assert.match(workspace, /preferenceKey=\{"client-directory-" \+ account\?\.id \+ "-" \+ activeOrganizationId\}/);
  assert.match(workspace, /onOpenProfile=\{\(id\) => setSelectedClientId\(id\)\}/);
  assert.match(clientTable, /useState<"table" \| "cards">\("table"\)/);
  assert.match(clientTable, /aria-label="Client directory view"/);
  assert.match(clientTable, /ariaLabel="Client directory records"/);
  assert.match(clientTable, /exportFilename="clients\.csv"/);
  assert.match(clientTable, /Open profile/);
});

test("Project tracker offers a searchable table while preserving the detailed project cards", () => {
  const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const projectTable = readFileSync(new URL("../src/components/project-tracker-table.tsx", import.meta.url), "utf8");
  assert.match(workspace, /LazyProjectTrackerTable/);
  assert.match(workspace, /preferenceKey=\{"project-tracker-" \+ account\?\.id \+ "-" \+ activeOrganizationId\}/);
  assert.match(projectTable, /aria-label="Project tracker view"/);
  assert.match(projectTable, /ariaLabel="Project tracker records"/);
  assert.match(projectTable, /exportFilename="projects\.csv"/);
  assert.match(projectTable, /Project cards/);
  assert.match(projectTable, /canReadFinance \?/);
  assert.match(projectTable, /tasksDone/);
  assert.match(projectTable, /milestonesDone/);
});
