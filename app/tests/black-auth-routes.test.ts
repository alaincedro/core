import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("Black data APIs use one shared fail-closed owner authorization check", () => {
  const authorization = source("../src/lib/black-auth.ts");
  const accountHelpers = source("../src/lib/accounts.server.ts");
  assert.match(authorization, /user\.email_verified === 1/);
  assert.match(authorization, /user\.plan !== "demo"/);
  assert.match(authorization, /user\.email\.trim\(\)\.toLowerCase\(\) === ownerEmail/);
  assert.match(accountHelpers, /export async function requireBlackUser\(request: Request\)/);
  assert.match(accountHelpers, /currentBlackUser\(request\)/);
  assert.match(accountHelpers, /json\(\{ error: "Not found\." \}, 404\)/);

  for (const route of [
    "../src/routes/api/black.overview.ts",
    "../src/routes/api/black.audit.ts",
    "../src/routes/api/black.releases.ts",
  ]) {
    const code = source(route);
    assert.match(code, /requireBlackUser\(request\)/, route);
    assert.match(code, /instanceof Response/, route);
  }
});

test("Black sign-in and verification mutations enforce same-origin and rate limits", () => {
  for (const route of [
    "../src/routes/api/black.magic-link.ts",
    "../src/routes/api/black.consume-link.ts",
    "../src/routes/api/black.verify-email.ts",
  ]) {
    const code = source(route);
    assert.match(code, /if \(!sameOrigin\(request\)\)/, route);
    assert.match(code, /readRateLimitedEmail|consumeRateLimit\(request, "black-/, route);
  }
});

test("Black logout only consumes and clears the dedicated Black session cookie", () => {
  const code = source("../src/routes/api/black.logout.ts");
  assert.match(code, /core_black_session=/);
  assert.match(code, /clearBlackSessionCookie\(\)/);
  assert.doesNotMatch(code, /fos_session=/);
  assert.match(code, /sameOrigin\(request\)/);
});
