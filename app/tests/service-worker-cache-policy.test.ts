import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const serviceWorker = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");

test("Black admin navigation is treated as private", () => {
  assert.ok(serviceWorker.includes("url.pathname === '/black' || url.pathname.startsWith('/black/')"));
  assert.ok(serviceWorker.includes("cache: isPrivate ? 'no-store' : 'default'"));
});

test("only the public homepage receives navigation caching", () => {
  assert.ok(serviceWorker.includes("const isPublicHome = url.pathname === '/' && !url.search"));
  assert.ok(serviceWorker.includes("if (isPublicHome)"));
  assert.ok(serviceWorker.includes("cache.put(request, response.clone())"));
});

test("navigation refreshes never substitute the offline page for the requested route", () => {
  assert.ok(serviceWorker.includes("event.respondWith(fetch(request, { cache: isPrivate ? 'no-store' : 'default' }))"));
  assert.ok(serviceWorker.includes("return await refresh;"));
  assert.ok(!serviceWorker.includes("cache.match(OFFLINE_URL)"));
  assert.ok(!serviceWorker.includes("const OFFLINE_URL"));
  assert.ok(serviceWorker.includes("return await refresh;"));
  assert.ok(serviceWorker.includes("if (cached) return cached;"));
  assert.ok(serviceWorker.indexOf("return await refresh;") < serviceWorker.indexOf("if (cached) return cached;"));
});
