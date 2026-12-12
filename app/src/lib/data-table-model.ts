import type { ReactNode } from "react";

export type DataTableColumn<T> = {
  key: string;
  label: string;
  getValue: (row: T) => string | number | null | undefined;
  render?: (row: T) => ReactNode;
  searchable?: boolean;
  sortable?: boolean;
};

export type DataTableSort = { key: string; direction: "asc" | "desc" };

export function filterAndSortRows<T>(
  rows: T[],
  columns: DataTableColumn<T>[],
  query: string,
  sort: DataTableSort,
): T[] {
  const needle = query.trim().toLocaleLowerCase();
  const filtered = rows.filter((row) =>
    !needle || columns.some((column) => {
      if (column.searchable === false) return false;
      return String(column.getValue(row) ?? "").toLocaleLowerCase().includes(needle);
    }),
  );
  const activeColumn = columns.find((column) => column.key === sort.key);
  if (!activeColumn || activeColumn.sortable === false) return filtered;

  return filtered
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      const a = activeColumn.getValue(left.row);
      const b = activeColumn.getValue(right.row);
      const comparison = typeof a === "number" && typeof b === "number"
        ? a - b
        : String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return (sort.direction === "asc" ? comparison : -comparison) || left.index - right.index;
    })
    .map(({ row }) => row);
}
