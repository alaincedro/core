import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isConfiguredProPrice } from "../src/lib/plan-entitlements.ts";

const accounts = readFileSync(new URL("../src/lib/accounts.server.ts", import.meta.url), "utf8");
const processor = readFileSync(new URL("../src/lib/billing-processor.server.ts", import.meta.url), "utf8");
const entitlementPolicy = readFileSync(new URL("../src/lib/plan-entitlements.ts", import.meta.url), "utf8");
const checkout = readFileSync(new URL("../src/routes/api/billing.checkout.ts", import.meta.url), "utf8");
const status = readFileSync(new URL("../src/routes/api/system.status.ts", import.meta.url), "utf8");
const billingStatus = readFileSync(new URL("../src/routes/api/billing.status.ts", import.meta.url), "utf8");
const billingPortal = readFileSync(new URL("../src/routes/api/billing.portal.ts", import.meta.url), "utf8");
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


test("paid access is derived from any active or trialing Pro subscription", () => {
  assert.match(entitlementPolicy, /active_pro\.status IN \('active', 'trialing'\)/);
  assert.match(accounts, /\$\{EFFECTIVE_PLAN_SQL\} AS plan/);
  const currentUserSource = accounts.slice(accounts.indexOf("export async function currentUser"), accounts.indexOf("type AuthenticatedUser"));
  assert.match(currentUserSource, /\$\{EFFECTIVE_PLAN_SQL\} AS plan/);
  assert.match(processor, /WHERE user_id=\? AND plan='pro' AND status IN \('active','trialing'\)/);
  assert.match(processor, /\.bind\(userId, userId\)/);
});

test("checkout consumes the server-resolved Pro entitlement", () => {
  assert.match(checkout, /hasProEntitlement\(user\.plan\)/);
});


test("Paddle grants new Pro entitlements only for configured Pro price IDs", () => {
  assert.match(processor, /isConfiguredProPrice\(priceId, env\.PADDLE_PRICE_PRO_MONTHLY, env\.PADDLE_PRICE_PRO_YEARLY\)/);
  assert.match(entitlementPolicy, /priceId === monthlyPriceId \|\| priceId === yearlyPriceId/);
  assert.match(processor, /hasConfiguredProPrices/);
  assert.match(processor, /prior\?\.plan === "pro"/);
});


test("configured Paddle Pro price recognition is exact and fails closed", () => {
  assert.equal(isConfiguredProPrice("pri_pro_monthly", "pri_pro_monthly", "pri_pro_yearly"), true);
  assert.equal(isConfiguredProPrice("pri_pro_yearly", "pri_pro_monthly", "pri_pro_yearly"), true);
  assert.equal(isConfiguredProPrice("pri_other", "pri_pro_monthly", "pri_pro_yearly"), false);
  assert.equal(isConfiguredProPrice("pri_pro_monthly", undefined, undefined), false);
  assert.equal(isConfiguredProPrice(null, "pri_pro_monthly", "pri_pro_yearly"), false);
});


test("billing status and management portal only select CORE Pro subscriptions", () => {
  assert.match(billingStatus, /WHERE user_id=\? AND plan='pro'/);
  assert.match(billingPortal, /WHERE user_id=\? AND plan='pro'/);
});


test("billing portal session creation is rate limited", () => {
  assert.match(billingPortal, /consumeRateLimit\(request, "billing-portal", 5\)/);
});
