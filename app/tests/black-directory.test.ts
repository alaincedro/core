import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const black = readFileSync(new URL("../src/routes/black.tsx", import.meta.url), "utf8");
import {
  BLACK_DIRECTORY_PAGE_SIZE,
  buildDirectoryPagination,
  normalizeDirectorySearch,
  parseDirectoryPage,
} from "../src/lib/black-directory.ts";

test("parses only positive integer directory pages and clamps extreme values", () => {
  assert.equal(parseDirectoryPage(null), 1);
  assert.equal(parseDirectoryPage(""), 1);
  assert.equal(parseDirectoryPage("0"), 1);
  assert.equal(parseDirectoryPage("-2"), 1);
  assert.equal(parseDirectoryPage("2.5"), 1);
  assert.equal(parseDirectoryPage("3"), 3);
  assert.equal(parseDirectoryPage("999999999"), 100_000);
});

test("normalizes directory search text and bounds its length", () => {
  assert.equal(normalizeDirectorySearch(null), "");
  assert.equal(normalizeDirectorySearch("  owner@crt.rw  "), "owner@crt.rw");
  assert.equal(normalizeDirectorySearch("x".repeat(200)).length, 120);
});

test("builds correct pagination for empty, partial and multi-page directories", () => {
  assert.deepEqual(buildDirectoryPagination(1, 0), {
    page: 1, pageSize: BLACK_DIRECTORY_PAGE_SIZE, total: 0, totalPages: 1,
  });
  assert.deepEqual(buildDirectoryPagination(1, 12), {
    page: 1, pageSize: BLACK_DIRECTORY_PAGE_SIZE, total: 12, totalPages: 1,
  });
  assert.deepEqual(buildDirectoryPagination(2, 51), {
    page: 2, pageSize: BLACK_DIRECTORY_PAGE_SIZE, total: 51, totalPages: 2,
  });
  assert.equal(buildDirectoryPagination(8, 51).page, 2);
  assert.deepEqual(buildDirectoryPagination(4, null), {
    page: 1, pageSize: BLACK_DIRECTORY_PAGE_SIZE, total: null, totalPages: null,
  });
});


test("Black Admin reports the Pro entitlement readiness gate separately from Paddle configuration", () => {
  assert.match(black, /proEntitlementsReady/);
  assert.match(black, /label="Pro entitlements"/);
});
