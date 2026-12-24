import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { emailHtml } from "../src/lib/email-template.ts";

test("emails escape customer text and carry the link as a button and as text", () => {
  const url = "https://core.crt.rw/proposal/abc?a=1&b=2";
  const html = emailHtml({ title: "<b>Hi</b>", paragraphs: ['"A" & <script>'], action: { label: "Open", url }, footnote: "Expires soon." });
  assert.doesNotMatch(html, /<script>|<b>Hi/);
  assert.match(html, /&lt;b&gt;Hi&lt;\/b&gt;/);
  assert.equal(html.split("https://core.crt.rw/proposal/abc?a=1&amp;b=2").length - 1, 2);
});

test("every email uses the shared template", () => {
  const folder = new URL("../src/routes/api/", import.meta.url);
  for (const name of readdirSync(folder)) {
    const source = readFileSync(new URL(name, folder), "utf8");
    if (source.includes("await sendAccountEmail(") || source.includes("return sendAccountEmail(")) assert.match(source, /emailHtml\(/, name);
    assert.doesNotMatch(source, /<div style=/, name);
  }
});
