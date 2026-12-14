import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createPageSection, parsePageContent } from "../src/lib/pages-content.ts";

const api = readFileSync(new URL("../src/routes/api/pages.ts", import.meta.url), "utf8");
const editor = readFileSync(new URL("../src/components/page-editor.tsx", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/pages-workspace.tsx", import.meta.url), "utf8");
const renderer = readFileSync(new URL("../src/components/page-content-renderer.tsx", import.meta.url), "utf8");

test("Page content parser accepts supported structured sections", () => {
  const hero=createPageSection("hero");
  const parsed=parsePageContent({schemaVersion:1,sections:[hero]});
  assert.equal(parsed?.sections.length,1);
  assert.equal(parsed?.sections[0]?.type,"hero");
});

test("Page content parser rejects unknown blocks, duplicate IDs and oversized section lists", () => {
  assert.equal(parsePageContent({schemaVersion:1,sections:[{id:"x",type:"script",code:"alert(1)"}]}),null);
  assert.equal(parsePageContent({schemaVersion:1,sections:[{id:"same",type:"text",heading:"A",body:"B"},{id:"same",type:"text",heading:"C",body:"D"}]}),null);
  assert.equal(parsePageContent({schemaVersion:1,sections:Array.from({length:21},(_,i)=>({id:"s"+i,type:"text",heading:"h",body:"b"}))}),null);
});

test("Page content parser strips unsafe navigation schemes and bounds text fields", () => {
  const parsed=parsePageContent({schemaVersion:1,sections:[{id:"hero",type:"hero",title:"x".repeat(300),subtitle:"ok",buttonLabel:"Open",buttonUrl:"javascript:alert(1)"}]});
  assert.equal(parsed?.sections[0]?.type,"hero");
  if(parsed?.sections[0]?.type==="hero"){
    assert.equal(parsed.sections[0].title.length,120);
    assert.equal(parsed.sections[0].buttonUrl,"");
  }
});

test("Page API only saves draft content to the private home route", () => {
  assert.match(api,/parsePageContent/);
  assert.match(api,/page.status !== "draft"/);
  assert.match(api,/UPDATE page_routes SET content_json/);
  assert.match(api,/Only workspace owners and admins can edit Pages/);
});

test("Pages workspace exposes the private structured editor and preview", () => {
  assert.match(workspace,/LazyPageEditor/);
  assert.match(workspace,/Edit content/);
  assert.match(editor,/Private preview/);
  assert.match(editor,/Save draft/);
  assert.match(editor,/Add a section/);
  assert.match(renderer,/function PageSectionView/);
});
