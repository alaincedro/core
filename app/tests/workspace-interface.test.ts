import assert from "node:assert/strict";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { formatDate } from "../src/lib/format-date.ts";
import { completedSteps, parseLearningProgress, toggleLearningStep } from "../src/lib/learning-progress.ts";
import { getAvailableWorkspaceSections, resolveWorkspaceSection } from "../src/lib/workspace-navigation.ts";
import { WORKSPACE_HELP_MENU, WORKSPACE_MENU, filterMenu } from "../src/lib/workspace-menu.ts";

// These tests render the real components, so they check what people get rather than how the file is written.
const vite = await createServer({
  configFile: false,
  appType: "custom",
  logLevel: "error",
  root: fileURLToPath(new URL("..", import.meta.url)),
  resolve: { alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) } },
  esbuild: { jsx: "automatic" },
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
after(() => vite.close());

async function render(file: string, name: string, props: Record<string, unknown>) {
  const module = await vite.ssrLoadModule(`/src/components/${file}.tsx`);
  return renderToStaticMarkup(createElement(module[name], props));
}
const noop = () => {};
const menuItems = [...WORKSPACE_MENU.flatMap((group) => group.items), ...WORKSPACE_HELP_MENU];
const sidebar = (allowedSections: string[] | null, collapsed = false) => render("workspace-sidebar", "WorkspaceSidebar", {
  section: "Leads", allowedSections, organizationName: "Acme", accountEmail: "a@example.test", collapsed,
  onNavigate: noop, onOpenOrganizations: noop, onToggle: noop,
});

test("every menu entry opens a real section, once, under its own name", () => {
  for (const item of menuItems) assert.equal(resolveWorkspaceSection(item.target), item.target);
  assert.equal(new Set(menuItems.map((item) => item.target)).size, menuItems.length);
  assert.equal(new Set(menuItems.map((item) => item.label)).size, menuItems.length);
});

test("a full-access member can reach every section from the menu", () => {
  const sections = getAvailableWorkspaceSections(["crm.read", "delivery.read", "finance.read", "proposals.read", "commerce.catalog.read", "orders.read", "workspace.read", "pages.read", "integrations.read"], true);
  for (const section of sections) assert.ok(menuItems.some((item) => item.target === section), `${section} is not in the menu`);
});

test("the sidebar shows only permitted sections and marks the current one", async () => {
  const html = await sidebar(["Today", "Leads"]);
  assert.match(html, /aria-current="page"[^>]*>.*?Leads/);
  assert.equal(html.match(/aria-current="page"/g)?.length, 1);
  assert.match(html, /My Day/);
  assert.match(html, /<a href="\/app"/);
  for (const hidden of ["Expenses", "Projects", "Data &amp; backups", "Money"]) assert.doesNotMatch(html, new RegExp(hidden));
  assert.deepEqual(filterMenu([]), { groups: [], help: [] });
});

test("the collapsed sidebar keeps an accessible name for every item", async () => {
  const html = await sidebar(null, true);
  for (const item of menuItems) assert.ok(html.includes(`aria-label="${item.label.replace("&", "&amp;")}"`), `${item.label} has no name`);
});

test("search lists results inline, never in a dialog, and says when nothing matches", async () => {
  const props = { onQueryChange: noop, onSelect: noop, results: [] };
  const html = await render("workspace-search", "WorkspaceSearch", { ...props, query: "" });
  assert.match(html, /role="combobox"/);
  assert.match(html, /aria-expanded="false"/);
  assert.match(html, /role="listbox"/);
  assert.doesNotMatch(html, /<dialog|role="dialog"|aria-modal/);
});

test("tables offer a filter, open records by name and explain an empty list", async () => {
  const lead = { id: 1, name: "Ada", email: "ada@example.test", company: "Acme", source: "Website", value: 0, nextFollowUp: "", status: "Won" };
  const props = { preferenceKey: "test", currency: "USD", formatMoney: String, onOpen: noop };
  const filled = await render("lead-pipeline-table", "LeadPipelineTable", { ...props, leads: [lead] });
  assert.match(filled, /type="search"/);
  assert.match(filled, /<button[^>]*>Ada<\/button>/);
  assert.match(filled, /Won/);
  assert.match(filled, /overflow-x-auto/);
  assert.match(await render("lead-pipeline-table", "LeadPipelineTable", { ...props, leads: [] }), /No leads yet/);
});

test("project amounts are left out for members without finance access", async () => {
  const project = { id: 1, name: "Rollout", client: "Acme", status: "Active", value: 98765, paid: 0, due: "2026-12-31" };
  const props = { projects: [project], tasks: [], today: "2026-12-24", preferenceKey: "test", currency: "USD", getProjectValue: (item: typeof project) => item.value, formatMoney: (amount: number) => `$${amount}`, onOpen: noop };
  assert.match(await render("project-tracker-table", "ProjectTrackerTable", { ...props, canReadFinance: true }), /98765/);
  assert.doesNotMatch(await render("project-tracker-table", "ProjectTrackerTable", { ...props, canReadFinance: false }), /98765/);
});

test("Learn CORE lists only guides for sections the member can open", async () => {
  const all = await render("workspace-guide-center", "WorkspaceGuideCenter", { allowedSections: null, onNavigate: noop });
  const limited = await render("workspace-guide-center", "WorkspaceGuideCenter", { allowedSections: ["Today", "Guides"], onNavigate: noop });
  assert.match(all, /Capture and qualify leads/);
  assert.doesNotMatch(limited, /Capture and qualify leads/);
});

test("learning progress survives a reload and ignores damaged or outdated data", () => {
  let progress = toggleLearningStep({}, "Use My Day", 1);
  progress = toggleLearningStep(progress, "Use My Day", 0);
  progress = parseLearningProgress(JSON.stringify(progress));
  assert.deepEqual(completedSteps(progress, "Use My Day", 3), [0, 1]);
  assert.deepEqual(completedSteps(progress, "Use My Day", 1), [0]);
  assert.deepEqual(toggleLearningStep(progress, "Use My Day", 0), { "Use My Day": [1] });
  for (const damaged of [null, "", "{", "[]", "null", '{"a":"b"}']) assert.deepEqual(parseLearningProgress(damaged), {});
});

test("dates read the same everywhere and never show Invalid Date", () => {
  const now = new Date("2026-12-24T12:00:00");
  assert.match(formatDate("2026-12-24", "—", now), /24/);
  assert.doesNotMatch(formatDate("2026-12-24", "—", now), /2026/);
  assert.match(formatDate("2027-01-05", "—", now), /2027/);
  assert.equal(formatDate("", "—", now), "—");
  assert.equal(formatDate("soon", "Not set", now), "Not set");
});
