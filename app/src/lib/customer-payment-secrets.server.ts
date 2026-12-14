const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const KEY_BYTES = 32;
const IV_BYTES = 12;
const MAX_SECRET_LENGTH = 4096;

export type CustomerPaymentSecretPurpose = "provider_secret_key" | "webhook_secret_hash";

export type EncryptedCustomerPaymentSecret = {
  ciphertext: string;
  iv: string;
};

function decodeBase64(value: string, expectedLength?: number) {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new Error("Invalid payment encryption configuration.");
  }
  let decoded: string;
  try {
    decoded = atob(value);
  } catch {
    throw new Error("Invalid payment encryption configuration.");
  }
  const bytes = Uint8Array.from(decoded, (character) => character.charCodeAt(0));
  if (expectedLength !== undefined && bytes.byteLength !== expectedLength) {
    throw new Error("Invalid payment encryption configuration.");
  }
  return bytes;
}

function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function associatedData(organizationId: string, purpose: CustomerPaymentSecretPurpose) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(organizationId)) {
    throw new Error("Invalid payment secret scope.");
  }
  return encoder.encode(`core:customer-payments:v1:${organizationId}:${purpose}`);
}

async function importEncryptionKey(base64Key: string) {
  if (!base64Key) throw new Error("Payment credential encryption is not configured.");
  const rawKey = decodeBase64(base64Key, KEY_BYTES);
  return crypto.subtle.importKey("raw", rawKey, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

/**
 * Encrypts a provider credential with AES-256-GCM. The key must come from a
 * Cloudflare Worker secret, never from a database row or client request.
 * Tenant and field purpose are authenticated as additional data to prevent
 * ciphertext from being moved between organizations or credential columns.
 */
export async function encryptCustomerPaymentSecret(
  plaintext: string,
  input: {
    encryptionKey: string;
    organizationId: string;
    purpose: CustomerPaymentSecretPurpose;
  },
): Promise<EncryptedCustomerPaymentSecret> {
  if (
    typeof plaintext !== "string" ||
    plaintext.length === 0 ||
    plaintext.length > MAX_SECRET_LENGTH
  ) {
    throw new Error("Invalid customer payment credential.");
  }

  const key = await importEncryptionKey(input.encryptionKey);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv,
      additionalData: associatedData(input.organizationId, input.purpose),
      tagLength: 128,
    },
    key,
    encoder.encode(plaintext),
  );

  return {
    ciphertext: encodeBase64(new Uint8Array(ciphertext)),
    iv: encodeBase64(iv),
  };
}

/**
 * Decrypts only for server-side provider calls. Callers must never return the
 * result to a browser, include it in logs, or persist the plaintext.
 */
export async function decryptCustomerPaymentSecret(
  encrypted: EncryptedCustomerPaymentSecret,
  input: {
    encryptionKey: string;
    organizationId: string;
    purpose: CustomerPaymentSecretPurpose;
  },
): Promise<string> {
  if (!encrypted || typeof encrypted.ciphertext !== "string" || typeof encrypted.iv !== "string") {
    throw new Error("Invalid encrypted customer payment credential.");
  }

  const key = await importEncryptionKey(input.encryptionKey);
  const iv = decodeBase64(encrypted.iv, IV_BYTES);
  const ciphertext = decodeBase64(encrypted.ciphertext);
  if (ciphertext.byteLength < 16 || ciphertext.byteLength > MAX_SECRET_LENGTH + 16) {
    throw new Error("Invalid encrypted customer payment credential.");
  }

  try {
    const plaintext = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv,
        additionalData: associatedData(input.organizationId, input.purpose),
        tagLength: 128,
      },
      key,
      ciphertext,
    );
    return decoder.decode(plaintext);
  } catch {
    throw new Error("Unable to decrypt customer payment credential.");
  }
}
