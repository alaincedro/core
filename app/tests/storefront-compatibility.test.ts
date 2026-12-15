import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const shared = readFileSync(new URL("../src/components/public-storefront.tsx", import.meta.url), "utf8");
const publicPage = readFileSync(new URL("../src/components/public-page.tsx", import.meta.url), "utf8");
const usernameRoute = readFileSync(new URL("../src/routes/$shop.tsx", import.meta.url), "utf8");
const legacyRoute = readFileSync(new URL("../src/routes/store.tsx", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/storefront.ts", import.meta.url), "utf8");
const orderApi = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");

test("username and legacy storefront routes use one shared renderer", () => {
  assert.match(usernameRoute, /PublicPage slug=\{shop\}/);
  assert.match(publicPage, /PublicStorefront shop=\{slug\}/);
  assert.match(publicPage, /PageContentRenderer/);
  assert.match(legacyRoute, /PublicStorefront organizationId=\{organizationId\}/);
  assert.doesNotMatch(legacyRoute, /products\.map|<article/);
  assert.match(shared, /Product categories/);
  assert.match(shared, /Search this shop/);
});

test("legacy organization-ID storefront resolves and redirects to its username when available", () => {
  assert.match(legacyRoute, /redirectLegacyToUsername/);
  assert.match(shared, /redirectLegacyToUsername && !shop && data\.store\?\.slug/);
  assert.match(shared, /window\.location\.replace\("\/" \+ data\.store\.slug\)/);
  assert.match(publicApi, /FROM commerce_storefronts s/);
  assert.match(publicApi, /NOT EXISTS \(SELECT 1 FROM pages/);
});

test("shared storefront preserves public order-request payloads for both URL forms", () => {
  assert.match(shared, /const source = shop \? \{shop\} : \{organizationId\}/);
  assert.match(shared, /JSON\.stringify\(\{\.\.\.source,productId:product\.id,\.\.\.form\}\)/);
  assert.match(orderApi, /requestedOrganizationId/);
  assert.match(orderApi, /body\?\.shop/);
  assert.match(orderApi, /INSERT INTO commerce_orders/);
});

test("storefront remains an order-request flow and does not claim public checkout", () => {
  assert.match(shared, /No payment is taken on this page/);
  assert.match(shared, /Submit order request/);
});


test("public storefront search joins the owning organization before filtering by organization name", () => {
  const searchApi = readFileSync(new URL("../src/routes/api/storefront.search.ts", import.meta.url), "utf8");
  assert.match(searchApi, /FROM pages p JOIN organizations o ON o\.id=p\.organization_id/);
  assert.match(searchApi, /lower\(o\.name\) LIKE lower\(\?\)/);
  assert.match(searchApi, /lower\(p\.slug\) LIKE lower\(\?\)/);
});
