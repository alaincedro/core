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


test("workspace navigation exposes a dedicated setup and guides destination", () => {
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  const guideCenter = readFileSync(new URL("../src/components/workspace-guide-center.tsx", import.meta.url), "utf8");
  assert.match(route, /<LazyWorkspaceMegaMenu section=\{section\}/);
  assert.ok(route.includes("allowedSections={allowedWorkspaceSections ?? undefined}"));
  assert.match(route, /section === "Guides"/);
  assert.match(route, /section === "Pages"/);
  assert.match(route, /<LazyPagesWorkspace/);
  assert.match(route, /section === "Data Management"/);
  assert.match(menu, /Data management/);
  assert.match(menu, /title: "Customers"/);
  assert.match(menu, /Management overview/);
  assert.match(menu, /title: "Projects"/);
  assert.match(guideCenter, /Guided Setup/);
  assert.match(guideCenter, /How-to guides/);
  assert.match(guideCenter, /Manage your CORE plan/);
  assert.match(guideCenter, /Manage website forms and API access/);
  assert.match(guideCenter, /Confirm order payment and fulfilment/);
  assert.match(guideCenter, /canSetup/);
  assert.match(route, /canSetup=\{Boolean\(account && account\.plan !== "demo"\)\}/);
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

test("workspace navigation supports a compact icon rail without changing permission filtering", () => {
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(menu, /collapsed = false/);
  assert.match(menu, /aria-label={collapsed \? item\.label : undefined}/);
  assert.match(menu, /title={collapsed \? item\.label : item\.description}/);
  assert.match(menu, /allowedSections \? group\.items\.filter/);
  assert.match(route, /core:workspace-sidebar-collapsed/);
  assert.match(route, /setSidebarCollapsed\(\(collapsed\) => !collapsed\)/);
  assert.match(route, /collapsed={sidebarCollapsed}/);
  assert.match(route, /BrandLogo compact={sidebarCollapsed}/);
  assert.match(route, /event\.key === "\\\\"/);
});

test("workspace navigation uses top-level areas with a contextual side submenu", () => {
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(menu, /export function WorkspacePrimaryNav/);
  assert.match(menu, /aria-label="Primary workspace areas"/);
  assert.match(menu, /aria-current={selected \? "page" : undefined}/);
  assert.match(menu, /export function WorkspaceMegaMenu/);
  assert.match(menu, /aria-label={\x60\$\{selectedGroup\.title\} submenu\x60}/);
  assert.match(menu, /const selectedGroup = visibleGroups\.find/);
  assert.match(menu, /title: "Finance"/);
  assert.match(menu, /title: "Commerce"/);
  assert.match(menu, /title: "Websites"/);
  assert.match(menu, /title: "Organization"/);
  assert.match(menu, /title: "Tools"/);
  assert.match(route, /<LazyWorkspacePrimaryNav section={section}/);
  assert.match(route, /<LazyWorkspaceMegaMenu section={section}/);
  assert.match(route, /allowedSections={allowedWorkspaceSections \?\? undefined}/);
  assert.match(route, /mobile-workspace-nav fixed inset-x-0 bottom-0/);
});

test("workspace navigation menu filters inaccessible destinations", () => {
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  assert.match(menu, /allowedSections/);
  assert.match(menu, /Organization Map/);
  assert.match(menu, /item\.target/);
  assert.match(menu, /filter\(\(group\) => group\.items\.length > 0\)/);
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.ok(route.includes("setAllowedWorkspaceSections(Array.isArray(cloud.access?.availableSections)"));
  assert.ok(route.includes("allowedWorkspaceSections.includes(candidate)"));
  assert.ok(route.includes("allowedSections={allowedWorkspaceSections ?? undefined}"));
});


test("primary workspace areas open an accessible permission-filtered mega menu instead of navigating immediately", () => {
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  assert.match(menu, /const \[openGroup, setOpenGroup\] = useState<string \| null>\(null\)/);
  assert.match(menu, /aria-haspopup="true"/);
  assert.match(menu, /aria-expanded=\{expanded\}/);
  assert.match(menu, /workspace-mega-menu-panel/);
  assert.match(menu, /setOpenGroup\(\(current\) => current === group\.title \? null : group\.title\)/);
  assert.match(menu, /event\.key === "Escape"/);
  assert.match(menu, /document\.addEventListener\("pointerdown"/);
  assert.match(menu, /allowedSections \? group\.items\.filter/);
  assert.match(menu, /navigateTo\(item\.target\)/);
  assert.match(menu, /Access is based on your organization permissions/);
});

test("mega menu styling respects reduced-motion preferences and keyboard focus", () => {
  const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(styles, /\.workspace-mega-menu-panel/);
  assert.match(styles, /prefers-reduced-motion:reduce\).*workspace-mega-menu-panel/);
  assert.match(styles, /workspace-mega-menu-panel button:focus-visible/);
});


test("workspace mega menu opens on hover, switches between areas, and closes when pointer leaves", () => {
  const menu = readFileSync(new URL("../src/components/workspace-mega-menu.tsx", import.meta.url), "utf8");
  assert.match(menu, /onMouseEnter=\{\(\) => setOpenGroup\(group\.title\)\}/);
  assert.match(menu, /onMouseLeave=\{\(\) => setOpenGroup\(null\)\}/);
  assert.match(menu, /onFocus=\{\(\) => setOpenGroup\(group\.title\)\}/);
  assert.match(menu, /top-full/);
});
