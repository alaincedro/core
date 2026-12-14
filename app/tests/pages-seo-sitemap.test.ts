import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const pagesApi = readFileSync(new URL("../src/routes/api/pages.ts", import.meta.url), "utf8");
const sitemap = readFileSync(new URL("../src/routes/sitemap[.]xml.ts", import.meta.url), "utf8");
const editor = readFileSync(new URL("../src/components/page-editor.tsx", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/pages.public.ts", import.meta.url), "utf8");
const publicPage = readFileSync(new URL("../src/components/public-page.tsx", import.meta.url), "utf8");

test("SEO metadata updates are strict, bounded and draft-only", () => {
  assert.match(pagesApi,/"seoTitle","seoDescription"/);
  assert.match(pagesApi,/body\.seoTitle\.length > 120/);
  assert.match(pagesApi,/body\.seoDescription\.length > 300/);
  assert.match(pagesApi,/Unpublish this Page before changing its search appearance/);
  assert.match(pagesApi,/seo_title=\?,seo_description=\?/);
  assert.match(pagesApi,/COALESCE\(r\.seo_title,''\) AS seo_title/);
});

test("Page editor provides search title, description and a live snippet preview", () => {
  assert.match(editor,/Search appearance/);
  assert.match(editor,/maxLength=\{120\}/);
  assert.match(editor,/maxLength=\{300\}/);
  assert.match(editor,/SEARCH PREVIEW/);
  assert.match(editor,/onSave\(safe,seoTitle\.trim\(\),seoDescription\.trim\(\)\)/);
  assert.match(workspace,/initialSeoTitle=\{page\.seo_title/);
  assert.match(workspace,/seoTitle,seoDescription/);
});

test("XML sitemap includes only published Page snapshots and published Store Pages", () => {
  assert.match(sitemap,/FROM pages p LEFT JOIN page_publications s/);
  assert.match(sitemap,/p\.status='published'/);
  assert.match(sitemap,/s\.is_current=1/);
  assert.match(sitemap,/s\.page_version=p\.version/);
  assert.match(sitemap,/p\.page_type='store'/);
  assert.match(sitemap,/r\.is_published=1/);
  assert.match(sitemap,/https:\/\/core\.crt\.rw/);
  assert.match(sitemap,/xmlEscape/);
  assert.doesNotMatch(sitemap,/SELECT \*/);
});

test("Public Page response applies search and social metadata", () => {
  assert.match(publicApi,/seoTitle:/);
  assert.match(publicApi,/seoDescription:/);
  assert.match(publicPage,/document\.title = result\.page\.seoTitle/);
  assert.match(publicPage,/og:title/);
  assert.match(publicPage,/og:description/);
});
