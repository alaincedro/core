import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decryptCustomerPaymentSecret,
  encryptCustomerPaymentSecret,
} from "../src/lib/customer-payment-secrets.server.ts";

const encryptionKey = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

test("customer payment secrets encrypt and decrypt with tenant and field scope", async () => {
  const encrypted = await encryptCustomerPaymentSecret("provider-test-secret", {
    encryptionKey,
    organizationId: "org_123",
    purpose: "provider_secret_key",
  });

  assert.notEqual(encrypted.ciphertext, "provider-test-secret");
  assert.equal(encrypted.iv.length > 0, true);
  assert.equal(await decryptCustomerPaymentSecret(encrypted, {
    encryptionKey,
    organizationId: "org_123",
    purpose: "provider_secret_key",
  }), "provider-test-secret");

  await assert.rejects(() => decryptCustomerPaymentSecret(encrypted, {
    encryptionKey,
    organizationId: "org_456",
    purpose: "provider_secret_key",
  }), /Unable to decrypt/);

  await assert.rejects(() => decryptCustomerPaymentSecret(encrypted, {
    encryptionKey,
    organizationId: "org_123",
    purpose: "webhook_secret_hash",
  }), /Unable to decrypt/);
});

test("customer payment secret encryption rejects invalid keys and malformed payloads", async () => {
  await assert.rejects(() => encryptCustomerPaymentSecret("secret", {
    encryptionKey: "not-a-key",
    organizationId: "org_123",
    purpose: "provider_secret_key",
  }), /Invalid payment encryption configuration/);

  await assert.rejects(() => encryptCustomerPaymentSecret("", {
    encryptionKey,
    organizationId: "org_123",
    purpose: "provider_secret_key",
  }), /Invalid customer payment credential/);

  await assert.rejects(() => encryptCustomerPaymentSecret("secret", {
    encryptionKey,
    organizationId: "org/123",
    purpose: "provider_secret_key",
  }), /Invalid payment secret scope/);

  await assert.rejects(() => decryptCustomerPaymentSecret({
    ciphertext: "not-base64",
    iv: "AA==",
  }, {
    encryptionKey,
    organizationId: "org_123",
    purpose: "provider_secret_key",
  }), /Invalid payment encryption configuration/);
});

test("customer payment secret encryption uses a fresh IV and detects ciphertext tampering", async () => {
  const input = {
    encryptionKey,
    organizationId: "org_123",
    purpose: "provider_secret_key" as const,
  };
  const first = await encryptCustomerPaymentSecret("same-secret", input);
  const second = await encryptCustomerPaymentSecret("same-secret", input);

  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);

  const tampered = {
    ...first,
    ciphertext: `${first.ciphertext[0] === "A" ? "B" : "A"}${first.ciphertext.slice(1)}`,
  };
  await assert.rejects(() => decryptCustomerPaymentSecret(tampered, input), /Unable to decrypt/);
});
