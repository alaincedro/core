import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const route = readFileSync(
  new URL("../src/routes/api/organizations.invitations.accept.ts", import.meta.url),
  "utf8",
);

test("membership creation is bound to the exact successful invitation acceptance attempt", () => {
  assert.match(route, /const acceptedAt = new Date\(\)\.toISOString\(\)/);
  assert.match(route, /SET accepted_at=\?,accepted_by=\?/);
  assert.match(route, /accepted_at=\?["']/);
  assert.match(route, /bind\(acceptedAt, user\.id, tokenHash/);
  assert.match(route, /user\.id, tokenHash, user\.id, acceptedAt/);
  assert.doesNotMatch(route, /accepted_by=\? AND accepted_at IS NOT NULL/);
});
