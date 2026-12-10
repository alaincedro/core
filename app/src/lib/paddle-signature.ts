function fromHex(value: string): ArrayBuffer | null {
  if (!/^[a-f0-9]{64}$/i.test(value)) return null;
  const bytes = new Uint8Array(32);
  for (let index = 0; index < 32; index++) {
    bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes.buffer as ArrayBuffer;
}

export async function verifyPaddleSignature(
  rawBody: Uint8Array,
  header: string | null,
  secret: string,
  nowMilliseconds = Date.now(),
  toleranceSeconds = 5,
) {
  if (!header || !secret) return false;
  const parts = header.split(";").map((part) => part.trim());
  const timestampText = parts.find((part) => part.startsWith("ts="))?.slice(3);
  if (!timestampText || !/^\d+$/.test(timestampText)) return false;
  const timestamp = Number(timestampText);
  const signatures: ArrayBuffer[] = [];
  for (const part of parts) {
    if (!part.startsWith("h1=")) continue;
    const signature = fromHex(part.slice(3));
    if (signature) signatures.push(signature);
  }
  if (
    !Number.isFinite(timestamp) ||
    signatures.length === 0 ||
    Math.abs(nowMilliseconds / 1000 - timestamp) > toleranceSeconds
  )
    return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const prefix = new TextEncoder().encode(`${timestampText}:`);
  const signedPayload = new Uint8Array(prefix.length + rawBody.length);
  signedPayload.set(prefix);
  signedPayload.set(rawBody, prefix.length);

  for (const signature of signatures) {
    if (await crypto.subtle.verify("HMAC", key, signature, signedPayload)) return true;
  }
  return false;
}
