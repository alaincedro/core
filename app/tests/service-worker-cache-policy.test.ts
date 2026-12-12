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
