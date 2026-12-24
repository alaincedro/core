import assert from "node:assert/strict";
import test from "node:test";
import { isValidEmail, normalizeEmail } from "../src/lib/email.ts";

test("ordinary addresses are accepted", () => {
  for (const email of ["maria@example.com", "bob.smith@mail.co.uk", "s@s.rw", "first+tag@core.crt.rw"]) {
    assert.equal(isValidEmail(email), true, email);
  }
});

test("malformed addresses are rejected", () => {
  for (const email of ["", "maria", "maria@", "@example.com", "maria@example", "a b@example.com", "a@b@c.com", `${"a".repeat(250)}@b.co`, null, 42]) {
    assert.equal(isValidEmail(email), false, String(email));
  }
});

test("addresses are trimmed and lower-cased", () => {
  assert.equal(normalizeEmail("  Maria@Example.COM "), "maria@example.com");
  assert.equal(normalizeEmail(undefined), "");
});
