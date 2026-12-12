import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workflow = readFileSync(new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");
const pushTrigger = workflow.slice(workflow.indexOf("  push:"), workflow.indexOf("\n\npermissions:"));

test("production deploys ignore app test-only changes", () => {
  assert.match(pushTrigger, /paths:[\s\S]*- "app\/\*\*"[\s\S]*- "!app\/tests\/\*\*"/);
  assert.doesNotMatch(pushTrigger, /\.github\/workflows\/deploy-cloudflare\.yml/);
  assert.match(workflow, /workflow_dispatch:/);
});
