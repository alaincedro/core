import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const blackDashboard = readFileSync(
  new URL("../src/routes/black.tsx", import.meta.url),
  "utf8",
);

test("Black dashboard logo stays inside the Black control room", () => {
  assert.match(blackDashboard, /<a href="\/black"[^>]*aria-label="Black dashboard home"[^>]*>\s*<BrandLogo/);
  assert.doesNotMatch(blackDashboard, /<a href="\/"[^>]*aria-label="Core home"[^>]*>\s*<BrandLogo/);
});
