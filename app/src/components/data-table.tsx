import { useEffect, useMemo, useState, type ReactNode } from "react";

import { filterAndSortRows, type DataTableColumn } from "@/lib/data-table-model";
import { toCsv } from "@/lib/csv-export";
export type { DataTableColumn } from "@/lib/data-table-model";
type DataTableProps<T> = {
  rows: T[];
  columns: DataTableColumn<T>[];
  getRowKey: (row: T) => string | number;
  searchPlaceholder?: string;
  emptyMessage?: string;
  ariaLabel: string;
  preferenceKey?: string;
  exportFilename?: string;
};

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  searchPlaceholder = "Search records…",
  emptyMessage = "No records match this view.",
  ariaLabel,
  preferenceKey,
  exportFilename = "records.csv",
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" }>({
    key: columns[0]?.key || "",
    direction: "asc",
  });
  const [hidden, setHidden] = useState<string[]>([]);
  const [density, setDensity] = useState<"compact" | "comfortable">("comfortable");
  const [loadedPreferenceKey, setLoadedPreferenceKey] = useState<string | null>(null);
  const columnSignature = columns.map((column) => column.key).join("|");
  const preferenceIdentity = (preferenceKey || "") + ":" + columnSignature;

  useEffect(() => {
    const columnKeys = columnSignature.split("|").filter(Boolean);
    setQuery("");
    setPage(0);
    setHidden([]);
    setSort({ key: columnKeys[0] || "", direction: "asc" });
    setDensity("comfortable");
    if (!preferenceKey) {
      setLoadedPreferenceKey(preferenceIdentity);
      return;
    }
    setLoadedPreferenceKey(null);
    try {
      const stored = window.localStorage.getItem("core:data-table:" + preferenceKey);
      if (stored) {
        const parsed = JSON.parse(stored) as {
          hidden?: unknown;
          sort?: { key?: unknown; direction?: unknown };
          density?: unknown;
        };
        const allowedKeys = new Set(columnKeys);
        if (Array.isArray(parsed.hidden)) {
          const validHidden = parsed.hidden.filter((key): key is string => typeof key === "string" && allowedKeys.has(key));
          setHidden(validHidden.length >= allowedKeys.size
            ? validHidden.slice(0, Math.max(0, allowedKeys.size - 1))
            : validHidden);
        }
        if (parsed.sort && typeof parsed.sort.key === "string" && allowedKeys.has(parsed.sort.key) &&
            (parsed.sort.direction === "asc" || parsed.sort.direction === "desc")) {
          setSort({ key: parsed.sort.key, direction: parsed.sort.direction });
        }
        if (parsed.density === "compact" || parsed.density === "comfortable") {
          setDensity(parsed.density);
        }
      }
    } catch {
      // Preferences are optional. A malformed or unavailable local setting must not block the table.
    }
    setLoadedPreferenceKey(preferenceIdentity);
  }, [preferenceIdentity, preferenceKey]);

  useEffect(() => {
    if (!preferenceKey || loadedPreferenceKey !== preferenceIdentity) return;
    try {
      window.localStorage.setItem("core:data-table:" + preferenceKey, JSON.stringify({ hidden, sort, density }));
    } catch {
      // The table remains fully usable when browser storage is unavailable.
    }
  }, [density, hidden, loadedPreferenceKey, preferenceIdentity, preferenceKey, sort]);

  const visibleColumns = columns.filter((column) => !hidden.includes(column.key));
  const filteredRows = useMemo(
    () => filterAndSortRows(rows, columns, query, sort),
    [columns, query, rows, sort],
  );
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const pageRows = filteredRows.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  return (
    <section className="min-w-0" aria-label={ariaLabel}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="min-w-[12rem] flex-1">
          <span className="sr-only">Search {ariaLabel.toLocaleLowerCase()}</span>
          <input
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(0); }}
            placeholder={searchPlaceholder}
            className="fos-field"
            type="search"
          />
        </label>
        <details className="relative">
          <summary className="cursor-pointer list-none rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#475569] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
            Columns
          </summary>
          <div className="absolute right-0 z-20 mt-2 max-h-64 w-52 overflow-y-auto rounded-xl border border-[#E2E1DC] bg-white p-3 shadow-xl">
            {columns.map((column) => (
              <label key={column.key} className="flex items-center gap-2 py-1.5 text-xs text-[#475569]">
                <input
                  type="checkbox"
                  checked={!hidden.includes(column.key)}
                  disabled={!hidden.includes(column.key) && visibleColumns.length === 1}
                  aria-label={`Show ${column.label} column`}
                  onChange={(event) => {
                    setHidden((current) => event.target.checked
                      ? current.filter((key) => key !== column.key)
                      : [...current, column.key]);
                    if (!event.target.checked && sort.key === column.key) {
                      const nextVisible = columns.find((candidate) => candidate.key !== column.key && !hidden.includes(candidate.key));
                      setSort({ key: nextVisible?.key || "", direction: "asc" });
                    }
                  }}
                />
                {column.label}
              </label>
            ))}
          </div>
        </details>
        <button
          type="button"
          disabled={!filteredRows.length}
          onClick={() => {
            const csv = "\uFEFF" + toCsv(
              visibleColumns.map((column) => column.label),
              filteredRows.map((row) => visibleColumns.map((column) => column.getValue(row))),
            );
            const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = exportFilename;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
          className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F8F8F6] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Export CSV
        </button>
        <button
          type="button"
          onClick={() => setDensity((current) => current === "compact" ? "comfortable" : "compact")}
          className="rounded-lg border border-[#E2E1DC] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#F8F8F6]"
          aria-label={density === "compact" ? "Use comfortable row spacing" : "Use compact row spacing"}
        >
          {density === "compact" ? "Comfortable rows" : "Compact rows"}
        </button>
        <span className="ml-auto text-xs text-[#62635F]" aria-live="polite">
          {filteredRows.length} of {rows.length} records
        </span>
      </div>
      <div className="max-w-full overflow-x-auto rounded-xl border border-[#E2E1DC]">
        <table className="w-full min-w-[42rem] border-collapse text-left text-xs" aria-label={ariaLabel}>
          <thead className="sticky top-0 bg-[#F8F8F6] text-[#62635F]">
            <tr>
              {visibleColumns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={sort.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                  className="whitespace-nowrap border-b border-[#E2E1DC] px-3 py-3 font-semibold"
                >
                  <button
                    type="button"
                    disabled={column.sortable === false}
                    onClick={() => { setPage(0); setSort((current) => ({
                      key: column.key,
                      direction: current.key === column.key && current.direction === "asc" ? "desc" : "asc",
                    })); }}
                    className="inline-flex items-center gap-1 text-left hover:text-[#047857] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:hover:text-inherit"
                    aria-label={column.sortable === false ? column.label : `Sort by ${column.label}`}
                  >
                    {column.label}
                    {sort.key === column.key ? <span aria-hidden="true">{sort.direction === "asc" ? "↑" : "↓"}</span> : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={getRowKey(row)} className="border-b border-[#EEEDE9] last:border-0 hover:bg-[#FAFAF8]">
                {visibleColumns.map((column) => (
                  <td key={column.key} className={`align-middle px-3 ${density === "compact" ? "py-2" : "py-3"} text-[#30332F]`}>
                    {column.render ? column.render(row) : String(column.getValue(row) ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
            {!filteredRows.length && (
              <tr>
                <td colSpan={Math.max(1, visibleColumns.length)} className="px-4 py-10 text-center text-[#62635F]">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filteredRows.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#62635F]">
          <p aria-live="polite">
            Showing {currentPage * pageSize + 1}–{Math.min((currentPage + 1) * pageSize, filteredRows.length)} of {filteredRows.length} matching records
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              Rows per page
              <select
                value={pageSize}
                onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }}
                className="rounded-lg border border-[#E2E1DC] bg-white px-2 py-2 text-xs text-[#30332F]"
                aria-label="Rows per page"
              >
                {[25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
            <button type="button" disabled={currentPage === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 font-semibold disabled:opacity-40">Previous</button>
            <span>Page {currentPage + 1} of {pageCount}</span>
            <button type="button" disabled={currentPage + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} className="rounded-lg border border-[#E2E1DC] px-3 py-2 font-semibold disabled:opacity-40">Next</button>
          </div>
        </div>
      )}
    </section>
  );
}
