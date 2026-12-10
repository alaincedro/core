import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { verifyPaddleSignature } from "../src/lib/paddle-signature.ts";

const secret = "pdl_ntfset_test_secret";
const makeHeader = (body: Uint8Array, timestamp: number) => {
  const prefix = Buffer.from(`${timestamp}:`);
  const signature = createHmac("sha256", secret)
    .update(Buffer.concat([prefix, Buffer.from(body)]))
    .digest("hex");
  return `ts=${timestamp};h1=${signature}`;
};

test("accepts a valid Paddle HMAC signature over the exact raw request bytes", async () => {
  const body = new TextEncoder().encode('{"event_id":"evt_test"}');
  const now = Date.now();
  const header = makeHeader(body, Math.floor(now / 1000));
  assert.equal(await verifyPaddleSignature(body, header, secret, now), true);
});

test("rejects a modified payload and malformed signatures", async () => {
  const body = new TextEncoder().encode('{"event_id":"evt_test"}');
  const now = Date.now();
  const header = makeHeader(body, Math.floor(now / 1000));
  const modified = new TextEncoder().encode('{"event_id":"evt_other"}');
  assert.equal(await verifyPaddleSignature(modified, header, secret, now), false);
  assert.equal(await verifyPaddleSignature(body, "ts=1;h1=bad", secret, now), false);
  assert.equal(await verifyPaddleSignature(body, null, secret, now), false);
});

test("rejects stale webhook signatures outside the five-second tolerance", async () => {
  const body = new TextEncoder().encode('{"event_id":"evt_test"}');
  const now = Date.now();
  const staleHeader = makeHeader(body, Math.floor(now / 1000) - 30);
  assert.equal(await verifyPaddleSignature(body, staleHeader, secret, now), false);
});

test("checkout redirect validation only accepts the approved HTTPS payment page", async () => {
  const { isAllowedPaddleCheckoutUrl } = await import("../src/lib/paddle-checkout.ts");
  const paymentLink = "https://freelancer-os-toolkit.higgsfield.app/pay";
  assert.equal(
    isAllowedPaddleCheckoutUrl(
      "https://freelancer-os-toolkit.higgsfield.app/pay?_ptxn=txn_123",
      paymentLink,
    ),
    true,
  );
  assert.equal(
    isAllowedPaddleCheckoutUrl("https://evil.example/pay?_ptxn=txn_123", paymentLink),
    false,
  );
  assert.equal(
    isAllowedPaddleCheckoutUrl(
      "http://freelancer-os-toolkit.higgsfield.app/pay?_ptxn=txn_123",
      paymentLink,
    ),
    false,
  );
  assert.equal(
    isAllowedPaddleCheckoutUrl("https://freelancer-os-toolkit.higgsfield.app/pay", paymentLink),
    false,
  );
});

test("Paddle client tokens must match the configured environment", async () => {
  const { isPaddleClientTokenForEnvironment } = await import("../src/lib/paddle-checkout.ts");
  assert.equal(isPaddleClientTokenForEnvironment("live_abc", "live"), true);
  assert.equal(isPaddleClientTokenForEnvironment("test_abc", "sandbox"), true);
  assert.equal(isPaddleClientTokenForEnvironment("test_abc", "live"), false);
  assert.equal(isPaddleClientTokenForEnvironment("live_abc", "sandbox"), false);
  assert.equal(isPaddleClientTokenForEnvironment(undefined, "live"), false);
});

test("default payment link must be HTTPS, use /pay and match the deployed origin", async () => {
  const { isValidPaddleDefaultPaymentLink } = await import("../src/lib/paddle-checkout.ts");
  assert.equal(
    isValidPaddleDefaultPaymentLink(
      "https://freelancer-os-toolkit.higgsfield.app/pay",
      "https://freelancer-os-toolkit.higgsfield.app",
    ),
    true,
  );
  assert.equal(
    isValidPaddleDefaultPaymentLink("http://freelancer-os-toolkit.higgsfield.app/pay"),
    false,
  );
  assert.equal(
    isValidPaddleDefaultPaymentLink("https://freelancer-os-toolkit.higgsfield.app/"),
    false,
  );
  assert.equal(
    isValidPaddleDefaultPaymentLink(
      "https://other.example/pay",
      "https://freelancer-os-toolkit.higgsfield.app",
    ),
    false,
  );
});
