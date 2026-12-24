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
  /** Opens a record. The first column becomes its button and the whole row is clickable. */
  onOpen?: (row: T) => void;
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
  onOpen,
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
          <summary className="fos-secondary-button min-h-10 list-none">View</summary>
          <div className="absolute right-0 z-20 mt-1 max-h-80 w-56 overflow-y-auto rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-3 shadow-[var(--core-menu-shadow)]">
            <label className="flex items-center gap-2 border-b border-[var(--core-color-border-default)] pb-2.5 text-sm">
              <input type="checkbox" checked={density === "compact"} onChange={(event) => setDensity(event.target.checked ? "compact" : "comfortable")} />
              Compact rows
            </label>
            <p className="pb-1 pt-2.5 text-xs text-[var(--core-color-text-muted)]">Columns</p>
            {columns.map((column) => (
              <label key={column.key} className="flex items-center gap-2 py-1.5 text-sm">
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
          className="fos-secondary-button min-h-10"
        >
          Export
        </button>
        <span className={query ? "text-xs text-[var(--core-color-text-secondary)]" : "sr-only"} aria-live="polite">{filteredRows.length} of {rows.length}</span>
      </div>
      <div className="fos-card max-w-full overflow-x-auto">
        <table className="w-full min-w-[42rem] border-collapse text-left text-sm" aria-label={ariaLabel}>
          <thead className="sticky top-0 bg-[var(--core-color-surface)] text-xs text-[var(--core-color-text-secondary)]">
            <tr>
              {visibleColumns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={sort.key === column.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                  className="whitespace-nowrap border-b border-[var(--core-color-border-default)] px-3 py-3 font-semibold"
                >
                  <button
                    type="button"
                    disabled={column.sortable === false}
                    onClick={() => { setPage(0); setSort((current) => ({
                      key: column.key,
                      direction: current.key === column.key && current.direction === "asc" ? "desc" : "asc",
                    })); }}
                    className="inline-flex items-center gap-1 text-left hover:text-[var(--core-color-accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:hover:text-inherit"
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
              <tr
                key={getRowKey(row)}
                onClick={onOpen ? (event) => { if (!(event.target as HTMLElement).closest("button, a, input, select")) onOpen(row); } : undefined}
                className={`border-b border-[var(--core-color-border-subtle)] last:border-0 hover:bg-[var(--core-color-canvas)] ${onOpen ? "cursor-pointer" : ""}`}
              >
                {visibleColumns.map((column, index) => (
                  <td key={column.key} className={`align-middle px-3 ${density === "compact" ? "py-2" : "py-3"} text-[var(--core-color-text-primary)]`}>
                    {onOpen && index === 0
                      ? <button type="button" onClick={() => onOpen(row)} className="text-left font-semibold hover:underline">{column.render ? column.render(row) : String(column.getValue(row) ?? "—")}</button>
                      : column.render ? column.render(row) : String(column.getValue(row) || "—")}
                  </td>
                ))}
              </tr>
            ))}
            {!filteredRows.length && (
              <tr>
                <td colSpan={Math.max(1, visibleColumns.length)} className="px-4 py-10 text-center text-[var(--core-color-text-secondary)]">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filteredRows.length > 25 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--core-color-text-secondary)]">
          <p aria-live="polite">
            Showing {currentPage * pageSize + 1}–{Math.min((currentPage + 1) * pageSize, filteredRows.length)} of {filteredRows.length} matching records
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              Rows per page
              <select
                value={pageSize}
                onChange={(event) => { setPageSize(Number(event.target.value)); setPage(0); }}
                className="rounded-lg border border-[var(--core-color-border-default)] bg-white px-2 py-2 text-xs text-[var(--core-color-text-primary)]"
                aria-label="Rows per page"
              >
                {[25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
            <button type="button" disabled={currentPage === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="fos-secondary-button min-h-9">Previous</button>
            <span>Page {currentPage + 1} of {pageCount}</span>
            <button type="button" disabled={currentPage + 1 >= pageCount} onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))} className="fos-secondary-button min-h-9">Next</button>
          </div>
        </div>
      )}
    </section>
  );
}
