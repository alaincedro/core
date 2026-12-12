export const BLACK_DIRECTORY_PAGE_SIZE = 50;
const MAX_DIRECTORY_PAGE = 100_000;
const MAX_DIRECTORY_SEARCH_LENGTH = 120;

export type DirectoryPagination = {
  page: number;
  pageSize: number;
  total: number | null;
  totalPages: number | null;
};

export function parseDirectoryPage(value: string | null): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0
    ? Math.min(parsed, MAX_DIRECTORY_PAGE)
    : 1;
}

export function normalizeDirectorySearch(value: string | null): string {
  return (value || "").trim().slice(0, MAX_DIRECTORY_SEARCH_LENGTH);
}

export function buildDirectoryPagination(requestedPage: number, total: number | null): DirectoryPagination {
  const totalPages = total === null
    ? null
    : Math.max(1, Math.ceil(total / BLACK_DIRECTORY_PAGE_SIZE));
  return {
    page: Math.min(requestedPage, totalPages ?? 1),
    pageSize: BLACK_DIRECTORY_PAGE_SIZE,
    total,
    totalPages,
  };
}
