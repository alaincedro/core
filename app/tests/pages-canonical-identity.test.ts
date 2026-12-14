import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const migration = readFileSync(new URL("../migrations/0025_core_pages_foundation.sql", import.meta.url), "utf8");
const shopSettings = readFileSync(new URL("../src/routes/api/storefront.shop.ts", import.meta.url), "utf8");
const storefrontApi = readFileSync(new URL("../src/routes/api/storefront.ts", import.meta.url), "utf8");
const directoryApi = readFileSync(new URL("../src/routes/api/storefront.search.ts", import.meta.url), "utf8");
const ordersApi = readFileSync(new URL("../src/routes/api/storefront.orders.ts", import.meta.url), "utf8");

test("Pages foundation backfills existing shop usernames without destructive changes", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS pages/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS page_routes/);
  assert.match(migration, /slug TEXT NOT NULL UNIQUE COLLATE NOCASE/);
  assert.match(migration, /FROM commerce_storefronts s\s+JOIN organizations o/);
  assert.match(migration, /WHERE p\.page_type = 'store'/);
  assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM commerce_storefronts|ALTER TABLE commerce_storefronts/i);
});

test("shop identity management writes Pages and mirrors the legacy table during rollback window", () => {
  assert.match(shopSettings, /FROM pages WHERE organization_id=\? AND page_type='store'/);
  assert.match(shopSettings, /INSERT INTO pages/);
  assert.match(shopSettings, /INSERT INTO commerce_storefronts/);
  assert.match(shopSettings, /UPDATE pages SET status='draft'/);
  assert.match(shopSettings, /DELETE FROM commerce_storefronts/);
});

test("public Storefront reads use published Page records and retain a migration fallback", () => {
  assert.match(storefrontApi, /FROM pages p/);
  assert.match(storefrontApi, /p\.status='published'/);
  assert.match(storefrontApi, /FROM commerce_storefronts s/);
  assert.match(storefrontApi, /NOT EXISTS \(SELECT 1 FROM pages/);
});

test("shop directory only exposes published and explicitly discoverable Store Pages", () => {
  assert.match(directoryApi, /FROM pages p/);
  assert.match(directoryApi, /p\.page_type='store'/);
  assert.match(directoryApi, /p\.status='published'/);
  assert.match(directoryApi, /p\.is_discoverable=1/);
});

test("public order requests resolve a published Store Page before legacy fallback", () => {
  assert.match(ordersApi, /FROM pages WHERE slug=\? COLLATE NOCASE AND page_type='store' AND status='published'/);
  assert.match(ordersApi, /FROM commerce_storefronts s WHERE s\.slug=\?/);
  assert.match(ordersApi, /INSERT INTO commerce_orders/);
});
