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


test("customer sessions require verified, non-demo accounts at every entry point", () => {
  const accounts = source("../src/lib/accounts.server.ts");
  const login = source("../src/routes/api/auth.login.ts");
  const consumeLink = source("../src/routes/api/auth.consume-link.ts");
  const verifyEmail = source("../src/routes/api/auth.verify-email.ts");
  const register = source("../src/routes/api/auth.register.ts");
  const invitation = source("../src/routes/api/auth.accept-account-invitation.ts");
  const magicLink = source("../src/routes/api/auth.magic-link.ts");

  const currentUser = accounts.slice(
    accounts.indexOf("export async function currentUser"),
    accounts.indexOf("type AuthenticatedUser"),
  );
  assert.match(currentUser, /s\.expires_at>\?/);
  assert.match(currentUser, /u\.plan!='demo'/);
  assert.match(currentUser, /u\.email_verified=1/);

  assert.match(login, /if \(!user\.email_verified\)/);
  assert.match(consumeLink, /users\.email_verified=1 AND users\.plan!='demo'/);
  assert.match(verifyEmail, /UPDATE users SET email_verified=1/);
  assert.ok(verifyEmail.indexOf("UPDATE users SET email_verified=1") < verifyEmail.indexOf("createSession(consumed.user_id)"));
  assert.match(register, /email_verified,plan\) VALUES \(\?,\?,\?,0,'free'\)/);
  assert.doesNotMatch(register, /createSession\(/);
  assert.match(invitation, /SELECT \?,email,\?,1,'free'/);
  assert.match(magicLink, /if \(!user\.email_verified\)/);
});

test("customer session creation paths require verification or a verified invitation", () => {
  const consumeLink = source("../src/routes/api/auth.consume-link.ts");
  const verifyEmail = source("../src/routes/api/auth.verify-email.ts");
  const invitation = source("../src/routes/api/auth.accept-account-invitation.ts");
  assert.match(consumeLink, /EXISTS \(SELECT 1 FROM users WHERE users\.id=magic_links\.user_id AND users\.email_verified=1/);
  assert.match(verifyEmail, /UPDATE users SET email_verified=1 WHERE id=\?/);
  assert.match(invitation, /INSERT INTO users \(id,email,password_hash,email_verified,plan\).*1,'free'/s);
});


test("Black directory mutations require the verified owner and same-origin requests", () => {
  const route = source("../src/routes/api/black.directory.ts");
  assert.match(route, /if \(!sameOrigin\(request\)\)/);
  assert.match(route, /requireBlackUser\(request\)/);
  assert.match(route, /DELETE FROM sessions WHERE user_id=\?/);
  assert.match(route, /black\.account\.sessions_revoked/);
  assert.match(route, /black\.organization\.updated/);
  assert.match(route, /personal-workspace boundary/);
  assert.doesNotMatch(route, /DELETE FROM users/);
  assert.doesNotMatch(route, /UPDATE users SET plan/);
});

test("Black organization directory includes editable industry metadata", () => {
  const overview = source("../src/routes/api/black.overview.ts");
  assert.match(overview, /o\.industry/);
});
