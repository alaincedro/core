/** Accepts "2026-12-24" (a calendar day) or a full timestamp. */
function parse(value: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value);
}

/** "24 Dec", or "24 Dec 2025" when the year is not the current one. */
export function formatDate(value: string | null | undefined, fallback = "—", now = new Date()): string {
  if (!value) return fallback;
  const date = parse(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}
