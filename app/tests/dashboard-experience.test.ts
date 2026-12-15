import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

test("My Day keeps daily priorities central and onboarding compact", () => {
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(route, /Your day, at a glance\./);
  assert.match(route, /What needs your attention/);
  assert.match(route, /Getting started progress/);
  assert.match(route, /Move something forward\./);
  assert.match(route, /Open Personal Onboarding/);
  assert.match(route, /getMyDayQueueTarget\(actions\)/);
  assert.match(route, /value: String\(actions\.length\)/);
  assert.doesNotMatch(route, /A HEALTHY DAILY LOOP/);
  assert.doesNotMatch(route, /Open Personal Onboarding/);
});

test("My Day onboarding steps remain optional navigation, not a gate", () => {
  const route = readFileSync(new URL("../src/routes/app.lazy.tsx", import.meta.url), "utf8");
  assert.match(route, /Follow these in any order/);
  assert.match(route, /onClick=\{\(\) => setSection\(step\.target\)\}/);
});
