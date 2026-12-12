import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Core V5 semantic tokens are the active product design system", () => {
  const css = read("src/styles.css");
  for (const token of ["--core-obsidian-void: #090A0C", "--core-warm-alabaster: #F8F8F6", "--core-elevated-slate: #14161B", "--core-hairline-stone: #E2E1DC", "--core-emerald-signal: #059669", "--core-emerald-hover: #047857", "--core-font-sans: \"Archivo\""]) {
    assert.ok(css.includes(token), `Missing Core V5 token: ${token}`);
  }
  assert.ok(css.includes('font-family: var(--core-font-sans)'));
});

test("only the approved canonical Core SVG geometry is used for brand marks", () => {
  const component = read("src/components/brand-logo.tsx");
  assert.ok(component.includes("/core-logo-light.svg"));
  assert.ok(component.includes("/core-logo-dark.svg"));
  assert.ok(component.includes("/core-symbol.svg"));
  assert.ok(component.includes("/core-symbol-dark.svg"));
  assert.ok(!component.includes("linearGradient"));
  assert.ok(!component.includes("<path"));
  for (const file of ["core-logo-light.svg", "core-logo-dark.svg", "core-logo-mono-black.svg", "core-symbol.svg", "core-symbol-dark.svg", "core-app-icon.svg"]) {
    const svg = read(`public/${file}`);
    if (file === "core-logo-mono-black.svg") assert.ok(svg.includes('fill="#090A0C"'));
    else assert.ok(svg.includes("#059669"), `${file} must retain the Emerald nucleus`);
    assert.ok(svg.includes("viewBox="), `${file} must preserve vector geometry`);
  }
});

test("application metadata and installed app use the approved Core V5 identity", () => {
  const metadata = read("src/app-meta.json");
  const manifest = read("public/site.webmanifest");
  assert.ok(metadata.includes("Everything runs from the Core."));
  assert.ok(manifest.includes("#F8F8F6"));
  assert.ok(manifest.includes("/core-app-icon.svg"));
  assert.ok(read("public/favicon.svg").includes("#059669"));
  assert.ok(read("public/core-cover.svg").includes("Everything runs"));
  assert.ok(!read("public/core-cover.svg").includes("linearGradient"));
});
