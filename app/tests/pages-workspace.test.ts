import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { isValidPageSlug, normalizePageSlug } from "../src/lib/pages.ts";

const pagesApi = readFileSync(new URL("../src/routes/api/pages.ts", import.meta.url), "utf8");
const pagesUi = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
const storefrontShopApi = readFileSync(new URL("../src/routes/api/storefront.shop.ts", import.meta.url), "utf8");

test("Page usernames normalize safely and reject reserved or malformed routes", () => {
  assert.equal(normalizePageSlug("Oil Shop"), "oil-shop");
  assert.equal(normalizePageSlug("Café Studio"), "cafe-studio");
  assert.equal(isValidPageSlug("oil-shop"), true);
  assert.equal(isValidPageSlug("sh"), false);
  assert.equal(isValidPageSlug("two--words"), false);
  assert.equal(isValidPageSlug("shops"), false);
  assert.equal(isValidPageSlug("api"), false);
});

test("Pages API scopes listing and mutations to an authorized workspace", () => {
  assert.match(pagesApi, /withSignedInUser/);
  assert.match(pagesApi, /getOrganizationMembership/);
  assert.match(pagesApi, /withSameOriginUser/);
  assert.match(pagesApi, /Only workspace owners and admins can create Pages/);
  assert.match(pagesApi, /Only workspace owners and admins can edit Pages/);
  assert.match(pagesApi, /INSERT INTO page_routes/);
});

test("archiving a Page preserves its canonical business records", () => {
  assert.match(pagesApi, /UPDATE pages SET status='archived'/);
  assert.match(pagesApi, /UPDATE page_routes SET is_published=0/);
  assert.doesNotMatch(pagesApi, /DELETE FROM pages/);
  assert.match(pagesApi, /DELETE FROM commerce_storefronts/);
});

test("Pages workspace owns Page creation and Store Page address controls", () => {
  assert.match(workspace, /label: "Pages", target: "Pages"/);
  assert.match(workspace, /section === "Pages"/);
  assert.match(pagesUi, /Create a new Page/);
  assert.match(pagesUi, /Publish Store Page/);
  assert.match(pagesUi, /Open integrations/);
  assert.match(pagesUi, /setPagePublished\(page,true\)/);
  assert.match(pagesUi, /setPagePublished\(page,false\)/);
  assert.match(pagesUi, /View live/);
  assert.match(pagesUi, /Unpublish/);
  assert.match(storefrontShopApi, /INSERT INTO pages/);
});

test("Pages workspace does not imply custom-domain hosting is already live", () => {
  assert.match(pagesUi, /Custom-domain connection is part of the Pages rollout/);
});

test("Page creation, editing and archiving recheck the current role inside every write", () => {
  assert.ok(pagesApi.includes("INSERT INTO pages"));
  assert.ok(pagesApi.includes("INSERT INTO page_routes"));
  assert.ok(pagesApi.includes("UPDATE pages SET name="));
  assert.ok(pagesApi.includes("UPDATE page_routes SET content_json="));
  assert.ok(pagesApi.includes("UPDATE page_routes SET seo_title="));
  assert.ok(pagesApi.includes("UPDATE pages SET status='archived'"));
  assert.ok(pagesApi.includes("WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)"));
  assert.ok(pagesApi.split("m.role=?").length - 1 >= 7);
});
