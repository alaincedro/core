import assert from "node:assert/strict";
import { test } from "node:test";
import { createPageTemplate, PAGE_TEMPLATES, parsePageContent } from "../src/lib/pages-content.ts";

test("every Page starter template produces valid editable structured content", () => {
  for (const template of PAGE_TEMPLATES) {
    const content = createPageTemplate(template.id);
    assert.ok(content.sections.length >= 3, template.id + " should start with useful sections");
    assert.ok(content.sections.length <= 20, template.id + " must respect the editor section limit");
    assert.ok(parsePageContent(content), template.id + " should pass the strict content parser");
    assert.equal(new Set(content.sections.map(section => section.id)).size, content.sections.length);
  }
});

test("Page starter templates stay within their declared page types", () => {
  assert.ok(PAGE_TEMPLATES.some(template => template.id === "business" && template.pageTypes.includes("business")));
  assert.ok(PAGE_TEMPLATES.some(template => template.id === "personal" && template.pageTypes.includes("personal")));
  assert.ok(PAGE_TEMPLATES.some(template => template.id === "portfolio" && template.pageTypes.includes("portfolio")));
  assert.ok(PAGE_TEMPLATES.some(template => template.id === "booking" && template.pageTypes.includes("booking")));
  assert.ok(PAGE_TEMPLATES.some(template => template.id === "landing" && template.pageTypes.includes("landing")));
  assert.ok(PAGE_TEMPLATES.some(template => template.id === "organization" && template.pageTypes.includes("organization")));
});
