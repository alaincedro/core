import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("primary workspace surfaces use semantic CORE palette tokens", () => {
  const files = [
    "src/routes/app.lazy.tsx",
    "src/components/client-directory-table.tsx",
    "src/components/project-tracker-table.tsx",
    "src/components/lead-pipeline-table.tsx",
    "src/components/lead-pipeline-board.tsx",
    "src/components/organization-map.tsx",
    "src/components/workspace-data-manager.tsx",
    "src/components/workspace-guide-center.tsx",
  ];
  const legacyPalette = /#(?:62635F|E2E1DC|059669|F8F8F6|090A0C|047857|65758B|F0F0EC|E6F4EF|176B4A|D7E9E0|F0F8F3|68736B|17211B|17231D|18211B|59645C|59635B)\b/i;
  for (const file of files) {
    let source = read(file);
    if (file === "src/routes/app.lazy.tsx") {
      source = source.replace(/const content = `[^]*?`;\\s*const printWindow/, "");
      source = source.replace(/const html = `[^]*?`;\\s*const url = URL\\.createObjectURL\\(new Blob\\(\\[html\\]/, "");
    }
    assert.doesNotMatch(source, legacyPalette, `${file} should use semantic design tokens`);
  }
});

test("CORE semantic palette aliases are available in both light and dark themes", () => {
  const css = read("src/styles.css");
  for (const token of ["--core-color-canvas", "--core-color-surface-muted", "--core-color-text-primary", "--core-color-text-secondary", "--core-color-border-default", "--core-color-accent", "--core-color-accent-hover", "--core-color-accent-subtle"]) {
    assert.ok(css.includes(token), `Missing semantic token: ${token}`);
    assert.ok(css.includes(`--core-color-${token.split("--core-color-")[1]}`));
  }
  assert.match(css, /\[data-theme="default-dark"\]/);
});
