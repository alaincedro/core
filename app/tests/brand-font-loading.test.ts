import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = readFileSync(new URL("../src/routes/__root.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

test("Core loads only the required Archivo brand family from Google Fonts", () => {
  assert.match(root, /family=Archivo:wdth,wght@75..125,400..800&display=swap/);
  assert.doesNotMatch(root, /fonts\.googleapis\.com[^"]*JetBrains\+Mono/);
  assert.match(styles, /--core-font-sans:\s*"Archivo"/);
});

test("Core financial metrics use tabular numerals without a remote mono font dependency", () => {
  assert.match(styles, /font-variant-numeric:\s*tabular-nums/);
});
