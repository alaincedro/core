export const PAGE_TYPES = [
  "business",
  "personal",
  "store",
  "portfolio",
  "booking",
  "landing",
  "organization",
] as const;

export type PageType = (typeof PAGE_TYPES)[number];

export const RESERVED_PAGE_SLUGS = new Set([
  "api", "app", "account", "auth", "login", "signup", "register",
  "black", "about", "product", "products", "pricing", "pay",
  "payment-return", "store", "shops", "resources", "solutions",
  "accept-account-invitation", "accept-invitation", "proposal",
  "robots.txt", "sitemap.xml", "favicon.ico",
]);

export function normalizePageSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
}

export function isValidPageSlug(value: string): boolean {
  return value.length >= 3 &&
    value.length <= 30 &&
    /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){1,28}[a-z0-9]$/.test(value) &&
    !RESERVED_PAGE_SLUGS.has(value);
}
