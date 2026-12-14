import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

test("password reset invalidates customer and Black sessions and all outstanding sign-in links", () => {
  const route = source("../src/routes/api/auth.password-reset.ts");
  assert.match(route, /if \(!sameOrigin\(request\)\)/);
  assert.match(route, /consumeRateLimit\(request, "password-reset", 5\)/);
  assert.match(route, /DELETE FROM email_tokens WHERE token_hash=\? AND purpose='reset' AND expires_at>\? RETURNING user_id/);
  assert.match(route, /DELETE FROM magic_links WHERE user_id=\?/);
  assert.match(route, /DELETE FROM black_magic_links WHERE user_id=\?/);
  assert.match(route, /DELETE FROM sessions WHERE user_id=\?/);
  assert.match(route, /await db\(\)\.batch\(\[/);
  assert.ok(route.indexOf("DELETE FROM sessions WHERE user_id=?") < route.indexOf("createSession(consumed.user_id)"));
});

test("account deletion refuses to cascade a pending customer payment attempt", () => {
  const route = source("../src/routes/api/auth.delete.ts");
  assert.match(route, /commerce_payment_attempts a JOIN organizations o/);
  assert.match(route, /o\.is_personal=1 AND a\.status='pending'/);
  assert.match(route, /Resolve or allow the pending customer payment to finish before deleting this account/);
  assert.ok(route.indexOf("if (pendingPaymentAttempt)") < route.indexOf("await database.batch(["));
  assert.match(route, /This account still owns an organization/);
  assert.match(route, /Other people still belong to this personal workspace/);
});
