/** Build a consistent cursor-paginated response from either backend cursor field. */
export function buildCursorPage<T>(
  items: T[],
  cursor: string | number | null | undefined,
): { items: T[]; cursor?: string | number } {
  return { items, ...(cursor != null ? { cursor } : {}) }
}

/** Shared observability fields for cursor-paginated list operations. */
export function cursorPageAttributes(result: { items: unknown[]; cursor?: string | number }) {
  return { item_count: result.items.length, has_cursor: result.cursor !== undefined }
}
