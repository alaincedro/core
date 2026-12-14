import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { findWorkspaceCapacityViolation, isConfiguredProPrice, WORKSPACE_CAPACITY_LIMITS } from "../src/lib/plan-entitlements.ts";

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
  assert.match(pricingPlans, /Ready · payment gateway connection pending/);
  assert.match(pricingPlans, /monthlyPlanEnabled/);
  assert.match(pricingPlans, /Payment gateway connection pending/);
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


test("Free and Pro capacity limits are explicit and Pro expands the same workspace records", () => {
  assert.equal(WORKSPACE_CAPACITY_LIMITS.free.clients, 25);
  assert.equal(WORKSPACE_CAPACITY_LIMITS.pro.clients, 500);
  assert.equal(WORKSPACE_CAPACITY_LIMITS.free.activeProjects, 5);
  assert.equal(WORKSPACE_CAPACITY_LIMITS.pro.activeProjects, 500);
  const empty = { clients: [], leads: [], projects: [], tasks: [], savedProposals: [], expenses: [], timeEntries: [], scopeChanges: [], paymentRecords: [], digitalProducts: [] };
  const freeAtLimit = { ...empty, clients: Array.from({ length: 25 }, (_, id) => ({ id })) };
  const freeOverLimit = { ...empty, clients: Array.from({ length: 26 }, (_, id) => ({ id })) };
  assert.deepEqual(findWorkspaceCapacityViolation(empty, freeOverLimit, "free"), { feature: "clients", current: 26, limit: 25 });
  assert.equal(findWorkspaceCapacityViolation(empty, freeAtLimit, "free"), null);
  assert.equal(findWorkspaceCapacityViolation(empty, freeOverLimit, "pro"), null);
});

test("capacity enforcement preserves existing over-limit data on downgrade without allowing further growth", () => {
  const existing = { clients: Array.from({ length: 40 }, (_, id) => ({ id })) };
  const unchanged = { clients: Array.from({ length: 40 }, (_, id) => ({ id })) };
  const reduced = { clients: Array.from({ length: 35 }, (_, id) => ({ id })) };
  const increased = { clients: Array.from({ length: 41 }, (_, id) => ({ id })) };
  assert.equal(findWorkspaceCapacityViolation(existing, unchanged, "free"), null);
  assert.equal(findWorkspaceCapacityViolation(existing, reduced, "free"), null);
  assert.deepEqual(findWorkspaceCapacityViolation(existing, increased, "free"), { feature: "clients", current: 41, limit: 25 });
});

test("workspace writes enforce server-side capacity before saving", () => {
  const workspace = readFileSync(new URL("../src/routes/api/workspace.ts", import.meta.url), "utf8");
  const capacity = readFileSync(new URL("../src/lib/organization-workspace-capacity.server.ts", import.meta.url), "utf8");
  assert.match(workspace, /getWorkspaceCapacityCheck\(database, user, organizationId, previousData, data\)/);
  assert.match(capacity, /findWorkspaceCapacityViolation\(previousData, nextData, workspacePlan\)/);
  assert.match(capacity, /o\.created_by AS owner_user_id/);
  assert.match(capacity, /workspacePlan = ownerPlan\?\.plan \|\| "free"/);
  assert.match(workspace, /PLAN_CAPACITY_LIMIT/);
  assert.match(workspace, /Existing records remain available/);
});


test("deployment marks the implemented Pro entitlement policy ready without enabling Paddle checkout", () => {
  const deployment = readFileSync(new URL("../../.github/workflows/deploy-cloudflare.yml", import.meta.url), "utf8");
  assert.match(deployment, /CORE_PRO_ENTITLEMENTS_READY = "true"/);
  assert.match(checkout, /!env\.PADDLE_API_KEY/);
  assert.match(checkout, /if \(!interval\)/);
  assert.match(checkout, /!priceId/);
  assert.match(checkout, /isValidPaddleDefaultPaymentLink\(/);
  assert.match(checkout, /!isPaddleClientTokenForEnvironment\(/);
  assert.match(status, /const paddleConfigured = Boolean/);
  assert.match(status, /proEntitlementsReady/);
  assert.match(deployment, /\.proEntitlementsReady == true/);
});


test("every Free and Pro record ceiling is enforced by the shared capacity policy", () => {
  const fields: Record<string, string> = {
    clients: "clients", leads: "leads", activeProjects: "projects", tasks: "tasks",
    proposals: "savedProposals", expenses: "expenses", timeEntries: "timeEntries",
    scopeChanges: "scopeChanges", paymentRecords: "paymentRecords", digitalProducts: "digitalProducts",
  };
  for (const plan of ["free", "pro"] as const) {
    for (const [feature, limit] of Object.entries(WORKSPACE_CAPACITY_LIMITS[plan])) {
      const field = fields[feature];
      assert.ok(field, `missing data field mapping for ${feature}`);
      const record = feature === "activeProjects" ? { status: "In Progress" } : { id: "record" };
      const previous = { [field]: [] };
      const next = { [field]: Array.from({ length: limit + 1 }, () => record) };
      assert.deepEqual(
        findWorkspaceCapacityViolation(previous, next, plan),
        { feature, current: limit + 1, limit },
        `${plan} ${feature} limit must be enforced`,
      );
    }
  }
});

test("completed projects do not consume active-project capacity", () => {
  const completed = { projects: Array.from({ length: 8 }, (_, id) => ({ id, status: "Completed" })) };
  const active = { projects: Array.from({ length: 6 }, (_, id) => ({ id, status: "In Progress" })) };
  assert.equal(findWorkspaceCapacityViolation({}, completed, "free"), null);
  assert.deepEqual(findWorkspaceCapacityViolation({}, active, "free"), {
    feature: "activeProjects", current: 6, limit: WORKSPACE_CAPACITY_LIMITS.free.activeProjects,
  });
});

test("existing over-limit workspaces remain reducible across every record category", () => {
  const fields: Record<string, string> = {
    clients: "clients", leads: "leads", activeProjects: "projects", tasks: "tasks",
    proposals: "savedProposals", expenses: "expenses", timeEntries: "timeEntries",
    scopeChanges: "scopeChanges", paymentRecords: "paymentRecords", digitalProducts: "digitalProducts",
  };
  for (const [feature, limit] of Object.entries(WORKSPACE_CAPACITY_LIMITS.free)) {
    const field = fields[feature];
    const makeRecords = (count: number) => Array.from({ length: count }, (_, id) =>
      feature === "activeProjects" ? { id, status: "In Progress" } : { id },
    );
    const previous = { [field]: makeRecords(limit + 2) };
    const unchanged = { [field]: makeRecords(limit + 2) };
    const reduced = { [field]: makeRecords(limit + 1) };
    assert.equal(findWorkspaceCapacityViolation(previous, unchanged, "free"), null, feature);
    assert.equal(findWorkspaceCapacityViolation(previous, reduced, "free"), null, feature);
  }
});
