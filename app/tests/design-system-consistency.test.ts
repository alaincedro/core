import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("CORE shared UI primitives follow one control, surface, and overlay system", () => {
  const css = read("src/styles.css");
  const button = read("src/components/ui/button.tsx");
  const card = read("src/components/ui/card.tsx");
  const input = read("src/components/ui/input.tsx");
  const textarea = read("src/components/ui/textarea.tsx");
  const select = read("src/components/ui/select.tsx");
  const dialog = read("src/components/ui/dialog.tsx");
  const table = read("src/components/ui/table.tsx");
  const badge = read("src/components/ui/badge.tsx");
  const label = read("src/components/ui/label.tsx");
  const alert = read("src/components/ui/alert.tsx");
  for (const token of ["--core-control-height: 2.75rem", "--core-radius-control: 0.75rem", "--core-radius-surface: 1rem", "--core-content-width: 90rem", "--core-section-gap: clamp"]) {
    assert.ok(css.includes(token), `Missing shared design token: ${token}`);
  }
  assert.match(button, /rounded-xl/);
  assert.match(button, /h-11 px-4/);
  assert.match(card, /rounded-2xl border border-border/);
  assert.match(input, /core-control/);
  assert.match(textarea, /core-control/);
  assert.match(select, /core-control/);
  assert.match(dialog, /rounded-2xl/);
  assert.match(dialog, /var\(--core-color-overlay\)/);
  assert.match(table, /core-table/);
  assert.match(table, /px-4 py-3/);
  assert.match(badge, /rounded-full/);
  assert.match(label, /text-\[13px\]/);
  assert.match(alert, /rounded-xl/);
  assert.match(css, /\.core-page-stack/);
  assert.match(css, /\.core-surface/);
});
