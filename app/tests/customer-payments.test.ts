import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createFlutterwaveCheckout,
  isMatchingSuccessfulCustomerPayment,
  readFlutterwaveWebhookEvent,
  verifyFlutterwaveWebhookSignature,
  verifyFlutterwaveTransaction,
} from "../src/lib/customer-payments.server.ts";

test("customer payment matching requires exact reference, amount, currency and successful status", () => {
  const expected = { txRef: "core_order_123", amount: 2500, currency: "RWF" };
  assert.equal(isMatchingSuccessfulCustomerPayment({
    id: "9001", txRef: expected.txRef, status: "successful", amount: 2500, currency: "RWF",
  }, expected), true);
  assert.equal(isMatchingSuccessfulCustomerPayment({
    id: "9001", txRef: expected.txRef, status: "successful", amount: 2501, currency: "RWF",
  }, expected), false);
  assert.equal(isMatchingSuccessfulCustomerPayment({
    id: "9001", txRef: "another-order", status: "successful", amount: 2500, currency: "RWF",
  }, expected), false);
  assert.equal(isMatchingSuccessfulCustomerPayment({
    id: "9001", txRef: expected.txRef, status: "pending", amount: 2500, currency: "RWF",
  }, expected), false);
});

test("Flutterwave webhook signature comparison fails closed", () => {
  assert.equal(verifyFlutterwaveWebhookSignature("secret-hash", "secret-hash"), true);
  assert.equal(verifyFlutterwaveWebhookSignature("wrong-hash", "secret-hash"), false);
  assert.equal(verifyFlutterwaveWebhookSignature(null, "secret-hash"), false);
  assert.equal(verifyFlutterwaveWebhookSignature("secret-hash", undefined), false);
});

test("webhook event parser accepts only completed events with transaction identity", () => {
  assert.deepEqual(readFlutterwaveWebhookEvent({
    event: "charge.completed", data: { id: 12345, tx_ref: "core_order_123" },
  }), { id: "12345", txRef: "core_order_123" });
  assert.equal(readFlutterwaveWebhookEvent({ event: "transfer.completed", data: { id: 1, tx_ref: "x" } }), null);
  assert.equal(readFlutterwaveWebhookEvent({ event: "charge.completed", data: { id: 1 } }), null);
});

test("checkout uses server-owned payment details and rejects untrusted provider redirect URLs", async () => {
  let sentBody: Record<string, unknown> | null = null;
  const checkoutUrl = await createFlutterwaveCheckout({
    secretKey: "server-secret",
    txRef: "core_order_123",
    amount: 2500,
    currency: "RWF",
    redirectUrl: "https://core.crt.rw/payment-return",
    customer: { name: "Example Customer", email: "customer@example.com" },
    description: "Order 123",
  }, async (_input, init) => {
    sentBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    return new Response(JSON.stringify({
      status: "success",
      data: { link: "https://checkout.flutterwave.com/v3/hosted/pay/example" },
    }), { status: 200 });
  });
  assert.equal(checkoutUrl, "https://checkout.flutterwave.com/v3/hosted/pay/example");
  assert.equal(sentBody?.amount, 2500);
  assert.equal(sentBody?.currency, "RWF");
  assert.equal(sentBody?.tx_ref, "core_order_123");

  await assert.rejects(() => createFlutterwaveCheckout({
    secretKey: "server-secret",
    txRef: "core_order_124",
    amount: 2500,
    currency: "RWF",
    redirectUrl: "https://core.crt.rw/payment-return",
    customer: { name: "Example Customer", email: "customer@example.com" },
    description: "Order 124",
  }, async () => new Response(JSON.stringify({
    status: "success", data: { link: "https://evil.example/collect" },
  }), { status: 200 })), /untrusted checkout destination/);
});

test("transaction verification normalizes provider response but does not mark it paid itself", async () => {
  const transaction = await verifyFlutterwaveTransaction({
    secretKey: "server-secret", transactionId: "12345",
  }, async () => new Response(JSON.stringify({
    status: "success",
    data: { id: 12345, tx_ref: "core_order_123", status: "successful", amount: "2500", currency: "RWF" },
  }), { status: 200 }));
  assert.deepEqual(transaction, {
    id: "12345", txRef: "core_order_123", status: "successful", amount: 2500, currency: "RWF",
  });
});
