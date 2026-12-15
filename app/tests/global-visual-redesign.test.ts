import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("CORE light and dark themes use one balanced semantic palette", () => {
  const css = read("src/styles.css");
  for (const token of [
    "--core-color-canvas", "--core-color-surface", "--core-color-surface-raised",
    "--core-color-surface-muted", "--core-color-text-primary", "--core-color-text-secondary",
    "--core-color-border-default", "--core-color-accent", "--core-color-accent-subtle",
    "--core-color-success-bg", "--core-color-warning-bg", "--core-color-danger-bg",
    "--core-color-info-bg", "--core-color-success-border", "--core-color-warning-border",
  ]) assert.ok(css.includes(token), `Missing semantic palette token: ${token}`);
  assert.match(css, /\[data-theme="default-dark"\]\s*\{/);
  assert.match(css, /--core-color-canvas: #101713/);
  assert.ok(css.includes("--core-color-accent: var(--core-emerald-signal)"));
  assert.ok(css.includes("--core-color-accent: var(--core-emerald-signal)"));
  assert.match(css, /--core-menu-shadow/);
  assert.match(css, /data-radix-dropdown-menu-content/);
  assert.match(css, /data-radix-select-content/);
  assert.match(css, /\[role="menuitem"\]/);
});

test("CORE workspace header has a dedicated two-level responsive design", () => {
  const route = read("src/routes/app.lazy.tsx");
  const css = read("src/styles.css");
  assert.match(route, /<header className="core-workspace-header/);
  assert.match(route, /className="core-workspace-header__context/);
  assert.match(css, /\.core-workspace-header>div\.workspace-primary-nav-shell/);
  assert.match(css, /\.core-workspace-header__context/);
  assert.match(css, /@media\(max-width:639px\)/);
});

test("CORE menus and pickers share branded surfaces and interaction sizing", () => {
  const dropdown = read("src/components/ui/dropdown-menu.tsx");
  const select = read("src/components/ui/select.tsx");
  const popover = read("src/components/ui/popover.tsx");
  const command = read("src/components/ui/command.tsx");
  const context = read("src/components/ui/context-menu.tsx");
  const tooltip = read("src/components/ui/tooltip.tsx");
  assert.match(dropdown, /rounded-xl/);
  assert.match(dropdown, /py-2\.5/);
  assert.match(select, /core-control/);
  assert.match(select, /rounded-xl/);
  assert.match(popover, /rounded-xl/);
  assert.match(command, /rounded-xl/);
  assert.match(context, /rounded-lg/);
  assert.match(tooltip, /core-color-text-inverse/);
});
