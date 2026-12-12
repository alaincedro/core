import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const landing = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");

test("Core landing page explains its value in concrete customer language", () => {
  assert.match(landing, /Run your work/);
  assert.match(landing, /Not around it/);
  assert.match(landing, /customer conversation to the proposal, project, tasks and business records/);
  assert.match(landing, /Create your workspace/);
  assert.ok(landing.includes("var(--core-color-accent)"));
  assert.ok(landing.includes("var(--core-color-text-primary)"));
  assert.match(landing, /From first conversation/);
});

test("Core landing page provides responsive product discovery and clear capability boundaries", () => {
  assert.match(landing, /aria-label="Main navigation"/);
  assert.match(landing, /aria-label="Mobile main navigation"/);
  assert.match(landing, /href="\/resources"/);
  assert.match(landing, /Does Core process card payments\?/);
  assert.match(landing, /They do not certify a tax invoice/);
});
