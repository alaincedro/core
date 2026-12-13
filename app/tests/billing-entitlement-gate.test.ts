import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const checkout = readFileSync(new URL("../src/routes/api/billing.checkout.ts", import.meta.url), "utf8");
const status = readFileSync(new URL("../src/routes/api/system.status.ts", import.meta.url), "utf8");
const pricing = readFileSync(new URL("../src/routes/index.tsx", import.meta.url), "utf8");
const pricingPlans = readFileSync(new URL("../src/components/pricing-plans.tsx", import.meta.url), "utf8");

test("paid checkout requires server-side Pro entitlement readiness", () => {
  assert.match(checkout, /CORE_PRO_ENTITLEMENTS_READY !== "true"/);
  assert.match(status, /CORE_PRO_ENTITLEMENTS_READY === "true"/);
  assert.match(status, /proEntitlementsReady &&/);
});

test("public pricing does not claim cloud sync is exclusive to Pro", () => {
  assert.match(pricing, /<PricingPlans/);
  assert.match(pricingPlans, /Proposed · not available to buy/);
  assert.match(pricingPlans, /not live checkout prices or purchase offers/);
  assert.doesNotMatch(pricingPlans, /Account-based cloud workspace and sync/);
});

test("account page refreshes its displayed plan from authoritative billing status", () => {
  const account = readFileSync(new URL("../src/routes/account.tsx", import.meta.url), "utf8");
  assert.match(account, /setAccount\(\(current\) => current \? \{ \.\.\.current, plan: billing\.plan \} : current\)/);
  assert.match(account, /Subscription status:/);
  assert.match(account, /Current billing period ends/);
});
