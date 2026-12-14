import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createPageSection, parsePageContent } from "../src/lib/pages-content.ts";

const api = readFileSync(new URL("../src/routes/api/pages.ts", import.meta.url), "utf8");
const publicApi = readFileSync(new URL("../src/routes/api/pages.public.ts", import.meta.url), "utf8");
const publicRoute = readFileSync(new URL("../src/routes/$shop.tsx", import.meta.url), "utf8");
const publicComponent = readFileSync(new URL("../src/components/public-page.tsx", import.meta.url), "utf8");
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

test("Page content parser rejects unknown root, section and nested fields", () => {
  assert.equal(parsePageContent({schemaVersion:1,sections:[],isAdmin:true}),null);
  assert.equal(parsePageContent({schemaVersion:1,sections:[{id:"x",type:"text",heading:"A",body:"B",script:"alert(1)"}]}),null);
  assert.equal(parsePageContent({schemaVersion:1,sections:[{id:"x",type:"services",heading:"A",items:[{title:"A",description:"B",url:"javascript:alert(1)"}]}]}),null);
});

test("Page content parser strips unsafe navigation schemes and bounds text fields", () => {
  const parsed=parsePageContent({schemaVersion:1,sections:[{id:"hero",type:"hero",title:"x".repeat(300),subtitle:"ok",buttonLabel:"Open",buttonUrl:"javascript:alert(1)"}]});
  assert.equal(parsed?.sections[0]?.type,"hero");
  if(parsed?.sections[0]?.type==="hero"){
    assert.equal(parsed.sections[0].title.length,120);
    assert.equal(parsed.sections[0].buttonUrl,"");
  }
});

test("Pages API enforces authentication, ownership, strict request keys and rate limits", () => {
  assert.match(api,/withSignedInUser/);
  assert.match(api,/withSameOriginUser/);
  assert.match(api,/WHERE id=\? AND organization_id=\?/);
  assert.match(api,/hasOnlyKeys/);
  assert.match(api,/consumeRateLimit/);
  assert.match(api,/Page not found/);
  assert.match(api,/return json\(\{ error: "Choose a valid Page update\." \}, 400\)/);
});

test("Public Pages endpoint only returns published home routes and a safe DTO", () => {
  assert.match(publicApi,/p\.status='published'/);
  assert.match(publicApi,/r\.is_published=1/);
  assert.match(publicApi,/r\.is_home=1/);
  assert.match(publicApi,/consumeRateLimit/);
  assert.match(publicApi,/params\.size !== 1/);
  assert.match(publicApi,/kind: "page"/);
  assert.match(publicApi,/kind: "store"/);
  assert.doesNotMatch(publicApi,/SELECT \*/);
});

test("Public route resolves ordinary Pages and preserves Store Page rendering", () => {
  assert.match(publicRoute,/PublicPage slug=\{shop\}/);
  assert.match(publicComponent,/api\/pages\/public/);
  assert.match(publicComponent,/PublicStorefront shop=\{slug\}/);
  assert.match(publicComponent,/PageContentRenderer/);
});

test("Pages workspace exposes the private structured editor and preview", () => {
  assert.match(workspace,/LazyPageEditor/);
  assert.match(workspace,/Edit content/);
  assert.match(editor,/Private preview/);
  assert.match(editor,/Save draft/);
  assert.match(editor,/Add a section/);
  assert.match(editor,/Search appearance/);
  assert.match(editor,/SEARCH PREVIEW/);
  assert.match(editor,/LIVE PREVIEW/);
  assert.match(editor,/Updates as you edit/);
  assert.match(editor,/previewDevice/);
  assert.match(editor,/aria-label="Preview size"/);
  assert.match(editor,/Desktop/);
  assert.match(editor,/Tablet/);
  assert.match(editor,/Mobile/);
  assert.match(editor,/lg:grid-cols-\[minmax\(0,1fr\)_minmax\(320px,0\.85fr\)\]/);
  assert.match(renderer,/function PageSectionView/);
});
