import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import {
  buildWorkspaceSectionUrl,
  getAvailableWorkspaceSections,
  getWorkspaceSection,
  isWorkspaceSectionAvailable,
  resolveWorkspaceSection,
} from "../src/lib/workspace-navigation.ts";

test("workspace section is restored from the current URL after a refresh", () => {
  assert.equal(getWorkspaceSection("?section=Leads"), "Leads");
  assert.equal(getWorkspaceSection("?section=Time+%26+Profit"), "Time & Profit");
  assert.equal(getWorkspaceSection("?section=Guides"), "Guides");
  assert.equal(getWorkspaceSection("?section=Guided+Setup"), "Guided Setup");
  assert.equal(getWorkspaceSection("?section=Pages"), "Pages");
  assert.equal(getWorkspaceSection("?section=Data+Management"), "Data Management");
  assert.equal(getWorkspaceSection(""), "Today");
});

test("unknown or malformed workspace sections safely fall back to My Day", () => {
  assert.equal(resolveWorkspaceSection("not-a-section"), "Today");
  assert.equal(resolveWorkspaceSection("Overview"), "Overview");
  assert.equal(resolveWorkspaceSection("Scope Control"), "Scope Control");
  assert.equal(resolveWorkspaceSection("Expenses"), "Expenses");
  assert.equal(resolveWorkspaceSection("Website Connect"), "Website Connect");
  assert.equal(resolveWorkspaceSection("Guides"), "Guides");
  assert.equal(resolveWorkspaceSection("Guided Setup"), "Guided Setup");
  assert.equal(resolveWorkspaceSection("Pages"), "Pages");
  assert.equal(resolveWorkspaceSection("Data Management"), "Data Management");
  assert.equal(getWorkspaceSection("?section=__proto__"), "Today");
});

test("changing workspace sections preserves the current route and unrelated URL state", () => {
  assert.equal(
    buildWorkspaceSectionUrl("https://core.crt.rw/app?organizationId=org_123#workspace-content", "Leads"),
    "/app?organizationId=org_123&section=Leads#workspace-content",
  );
  assert.equal(
    buildWorkspaceSectionUrl("https://core.crt.rw/app?organizationId=org_123&section=Leads", "Today"),
    "/app?organizationId=org_123",
  );
});

test("workspace dashboard reads and updates the active section without navigating away", () => {
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(route, /setSectionState\(getWorkspaceSection\(window\.location\.search\)\)/);
  assert.match(route, /window\.history\.replaceState/);
  assert.match(route, /setSectionState\(resolved\)/);
  assert.match(route, /buildWorkspaceSectionUrl\(window\.location\.href, resolved\)/);
});


test("workspace sections follow domain read capabilities and full-access restore policy", () => {
  const financeOnly = ["finance.read"];
  assert.equal(isWorkspaceSectionAvailable("Time & Profit", financeOnly), false);
  assert.equal(isWorkspaceSectionAvailable("Pricing", financeOnly), true);
  assert.equal(isWorkspaceSectionAvailable("Expenses", financeOnly), true);
  assert.equal(isWorkspaceSectionAvailable("Projects", financeOnly), false);
  assert.equal(isWorkspaceSectionAvailable("Tasks", financeOnly), false);
  assert.equal(isWorkspaceSectionAvailable("Leads", financeOnly), false);
  assert.equal(isWorkspaceSectionAvailable("Organization Map", financeOnly), false);
  assert.equal(isWorkspaceSectionAvailable("Guides", financeOnly), true);
  assert.equal(isWorkspaceSectionAvailable("Guided Setup", ["workspace.read"]), true);
  assert.equal(isWorkspaceSectionAvailable("Guided Setup", financeOnly), false);
  assert.equal(isWorkspaceSectionAvailable("Data Management", financeOnly, false), false);
  assert.equal(isWorkspaceSectionAvailable("Data Management", financeOnly, true), true);
  assert.deepEqual(getAvailableWorkspaceSections(financeOnly).filter((section) => ["Projects", "Tasks", "Expenses", "Pricing", "Time & Profit"].includes(section)), ["Pricing", "Expenses"]);
});

test("mixed workspace sections remain available only when at least one represented domain is readable", () => {
  assert.equal(isWorkspaceSectionAvailable("Today", ["finance.read"]), true);
  assert.equal(isWorkspaceSectionAvailable("Overview", ["delivery.read"]), true);
  assert.equal(isWorkspaceSectionAvailable("History", ["proposals.read"]), true);
  assert.equal(isWorkspaceSectionAvailable("History", ["commerce.catalog.read"]), false);
  assert.equal(isWorkspaceSectionAvailable("Commerce", ["orders.read"]), true);
  assert.equal(isWorkspaceSectionAvailable("Commerce", ["finance.read"]), false);
});
