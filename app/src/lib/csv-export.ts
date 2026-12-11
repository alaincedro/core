export type CsvValue = string | number | boolean | null | undefined;

function csvCell(value: CsvValue): string {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = /^[\s]*[=+\-@]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function toCsv(headers: string[], rows: CsvValue[][]): string {
  const lines = [headers.map(csvCell).join(","), ...rows.map((row) =>
    headers.map((_, index) => csvCell(row[index])).join(","),
  )];
  return lines.join("\r\n") + "\r\n";
}
