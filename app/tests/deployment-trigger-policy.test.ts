import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workflow = readFileSync(new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");
const pushTrigger = workflow.slice(workflow.indexOf("  push:"), workflow.indexOf("\n\npermissions:"));

test("production deploys ignore app test-only changes", () => {
  assert.match(pushTrigger, /paths:[\s\S]*- "app\/\*\*"[\s\S]*- "!app\/tests\/\*\*"/);
  assert.match(pushTrigger, /- "\.github\/workflows\/deploy-cloudflare\.yml"/);
  assert.match(workflow, /workflow_dispatch:/);
});


test("production deploy requires and synchronizes the email delivery secret without exposing it", () => {
  const preflight = workflow.indexOf("name: Require production email delivery secret");
  const migrations = workflow.indexOf("name: Apply D1 schema migrations");
  const deploy = workflow.indexOf("name: Deploy production Worker");
  const sync = workflow.indexOf("name: Synchronize email delivery secret");
  assert.ok(preflight >= 0 && migrations > preflight);
  assert.ok(sync > deploy);
  assert.match(workflow, /RESEND_API_KEY: \\?\$\{\{ secrets\.RESEND_API_KEY \}\}/);
  assert.match(workflow, /wrangler@4 secret put RESEND_API_KEY/);
  assert.match(workflow, /RESEND_API_KEY is required for production email verification/);
});
