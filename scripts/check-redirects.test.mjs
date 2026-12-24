import assert from "node:assert/strict";
import test from "node:test";
import { checkAddress, traceRedirects } from "./check-redirects.mjs";

const site = (pages) => async (url) => {
  const [status, location] = pages[url] ?? [200];
  return new Response(null, { status, headers: location ? { location } : {} });
};

test("a normal http to https redirect passes", async () => {
  const result = await traceRedirects("http://a.test/", site({ "http://a.test/": [301, "https://a.test/"] }));
  assert.equal(result.problem, null);
  assert.deepEqual(result.path, ["http://a.test/", "https://a.test/"]);
});

test("a page that redirects to itself is a loop", async () => {
  const result = await traceRedirects("https://a.test/", site({ "https://a.test/": [301, "https://a.test/"] }));
  assert.match(result.problem, /endless loop/);
});

test("two addresses that redirect to each other are a loop", async () => {
  const result = await traceRedirects("https://a.test/", site({ "https://a.test/": [301, "https://www.a.test/"], "https://www.a.test/": [302, "https://a.test/"] }));
  assert.match(result.problem, /endless loop/);
});

test("redirects that never repeat still stop", async () => {
  let count = 0;
  const result = await traceRedirects("https://a.test/", async () => new Response(null, { status: 302, headers: { location: `/${count += 1}` } }));
  assert.match(result.problem, /more than 3 times/);
});

test("a relative redirect is followed on the same website", async () => {
  const result = await traceRedirects("https://a.test/app/", site({ "https://a.test/app/": [307, "/app"] }));
  assert.equal(result.path.at(-1), "https://a.test/app");
});

test("a single dropped connection is retried, a dead website is reported", async () => {
  let calls = 0;
  const flaky = async () => { calls += 1; if (calls === 1) throw new TypeError("fetch failed"); return new Response(null, { status: 200 }); };
  assert.equal((await checkAddress("https://a.test/", { request: flaky, pause: 0 })).problem, null);
  const dead = async () => { throw new TypeError("fetch failed"); };
  assert.match((await checkAddress("https://a.test/", { request: dead, pause: 0 })).problem, /cannot be opened/);
});
