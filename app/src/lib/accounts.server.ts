import { bindings } from "./bindings.server";
import { EFFECTIVE_PLAN_SQL } from "./plan-entitlements";
import { isAuthorizedBlackPrincipal, readSessionCookie } from "./black-auth";

const encoder = new TextEncoder();
const SESSION_SECONDS = 60 * 60 * 24 * 30;

type UserRow = { id: string; email: string; email_verified: number; plan: string };
export type OrganizationMembership = { role: "owner" | "admin" | "member" };
type EnvWithMail = { RESEND_API_KEY?: string; MAIL_FROM?: string };

export function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export function db() {
  const database = bindings().DB;
  if (!database) throw new Error("Account storage is not configured.");
  return database;
}

export async function readBoundedBody(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > maxBytes || !request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes;
  } catch {
    try {
      await reader.cancel();
    } catch {
      /* The request stream may already be closed. */
    }
    return null;
  }
}

export async function readJson(
  request: Request,
  maxBytes = 12_000,
): Promise<Record<string, unknown> | null> {
  const bytes = await readBoundedBody(request, maxBytes);
  if (!bytes) return null;
  try {
    const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function readOrganizationRequest(
  request: Request,
  maxBytes = 4_000,
): Promise<{ body: Record<string, unknown> | null; organizationId: string }> {
  const body = await readJson(request, maxBytes);
  return {
    body,
    organizationId: typeof body?.organizationId === "string" ? body.organizationId : "",
  };
}

export function normalizeEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && value.length <= 254 &&
    /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value);
}

export async function readValidatedEmail(request: Request, maxBytes = 2_000): Promise<string | null> {
  const body = await readJson(request, maxBytes);
  const email = normalizeEmail(body?.email);
  return isValidEmail(email) ? email : null;
}

export async function readRateLimitedEmail(
  request: Request,
  action: string,
  rateLimitedMessage: string,
  invalidEmailMessage: string,
  limit = 5,
  maxBytes = 2_000,
): Promise<string | Response> {
  if (!(await consumeRateLimit(request, action, limit))) {
    return json({ error: rateLimitedMessage }, 429);
  }
  const email = await readValidatedEmail(request, maxBytes);
  return email ? email : json({ error: invalidEmailMessage }, 400);
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return !!origin && origin === new URL(request.url).origin;
}

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function sha256(value: string) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
  return Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Cloudflare Workers' WebCrypto rejects PBKDF2 above 100,000 iterations, so this is the maximum.
const PASSWORD_ITERATIONS = 100_000;

function toBase64UrlString(bytes: Uint8Array) {
  return toBase64Url(bytes);
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(normalized + "=".repeat((4 - (normalized.length % 4)) % 4)), (char) => char.charCodeAt(0));
}

export async function hashPassword(password: string) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PASSWORD_ITERATIONS }, key, 256);
  return `pbkdf2-sha256$${PASSWORD_ITERATIONS}$${toBase64UrlString(salt)}$${toBase64UrlString(new Uint8Array(bits))}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algorithm, iterationsText, saltText, expectedText] = stored.split("$");
  const iterations = Number(iterationsText);
  if (algorithm !== "pbkdf2-sha256" || !Number.isInteger(iterations) || iterations < 100_000 || iterations > PASSWORD_ITERATIONS || !saltText || !expectedText) return false;
  try {
    const salt = fromBase64Url(saltText);
    const expected = fromBase64Url(expectedText);
    if (salt.length !== 16 || expected.length !== 32) return false;
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
    const actual = new Uint8Array(bits);
    let difference = 0;
    for (let index = 0; index < actual.length; index++) difference |= actual[index] ^ expected[index];
    return difference === 0;
  } catch {
    return false;
  }
}

export async function issueEmailToken(userId: string, purpose: "verify" | "reset", lifetimeSeconds = 30 * 60) {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const expires = Math.floor(Date.now() / 1000) + lifetimeSeconds;
  await db().prepare("DELETE FROM email_tokens WHERE user_id=? AND purpose=?").bind(userId, purpose).run();
  await db().prepare("INSERT INTO email_tokens (token_hash,user_id,purpose,expires_at) VALUES (?,?,?,?)").bind(tokenHash, userId, purpose, expires).run();
  return token;
}

export async function issueMagicLink(userId: string) {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const expires = Math.floor(Date.now() / 1000) + 15 * 60;
  await db().prepare("DELETE FROM magic_links WHERE user_id=?").bind(userId).run();
  await db()
    .prepare("INSERT INTO magic_links (token_hash,user_id,expires_at) VALUES (?,?,?)")
    .bind(tokenHash, userId, expires)
    .run();
  return token;
}

export function sessionCookie(token: string) {
  return `fos_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}
export function clearSessionCookie() {
  return "fos_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}
export function blackSessionCookie(token: string) {
  return `core_black_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_SECONDS}`;
}
export function clearBlackSessionCookie() {
  return "core_black_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0";
}

export function sessionToken(request: Request) {
  return readSessionCookie(request);
}

export async function createSession(userId: string) {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  await db()
    .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(tokenHash, userId, expires)
    .run();
  return token;
}

export async function currentUser(request: Request) {
  const token = readSessionCookie(request);
  if (!token || token.length > 128) return null;
  const tokenHash = await sha256(token);
  const user = await db()
    .prepare(
      `SELECT u.id, u.email, ${EFFECTIVE_PLAN_SQL} AS plan, u.email_verified FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.plan!='demo' AND u.email_verified=1`,
    )
    .bind(tokenHash, Math.floor(Date.now() / 1000))
    .first<{ id: string; email: string; plan: string; email_verified: number }>();
  return user || null;
}

type AuthenticatedUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;
type AuthenticatedHandler<T> = (user: AuthenticatedUser) => Promise<T> | T;

/** Run a route handler only after resolving its signed-in user. */
export async function withSignedInUser<T>(
  request: Request,
  handler: AuthenticatedHandler<T>,
): Promise<T | Response> {
  const user = await currentUser(request);
  if (!user) return json({ error: "Sign in required." }, 401);
  return handler(user);
}

/** Run a write handler only after enforcing same-origin and authentication. */
export async function withSameOriginUser<T>(
  request: Request,
  handler: AuthenticatedHandler<T>,
): Promise<T | Response> {
  if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
  return withSignedInUser(request, handler);
}

export async function getOrganizationMembership(
  organizationId: string,
  userId: string,
): Promise<OrganizationMembership | null> {
  return db().prepare(
    "SELECT role FROM organization_memberships WHERE organization_id=? AND user_id=?",
  ).bind(organizationId, userId).first<OrganizationMembership>();
}

export async function getOrganizationAccess(
  request: Request,
  organizationId: string | null,
  isValidOrganizationId: (value: string) => boolean = (value) => value.length > 0,
) {
  const user = await currentUser(request);
  if (!user) return { ok: false as const, reason: "unauthenticated" as const };
  if (!organizationId || !isValidOrganizationId(organizationId)) {
    return { ok: false as const, reason: "organization_required" as const };
  }
  const membership = await getOrganizationMembership(organizationId, user.id);
  if (!membership) return { ok: false as const, reason: "not_member" as const };
  return { ok: true as const, user, membership, organizationId };
}

export async function requireOrganizationAccess(
  request: Request,
  options: {
    notMemberMessage: string;
    organizationRequiredMessage?: string;
    unauthenticatedMessage?: string;
    isValidOrganizationId?: (value: string) => boolean;
  },
) {
  const organizationId = new URL(request.url).searchParams.get("organizationId");
  const access = await getOrganizationAccess(request, organizationId, options.isValidOrganizationId);
  if (!access.ok) {
    if (access.reason === "unauthenticated") {
      return json({ error: options.unauthenticatedMessage || "Sign in required." }, 401);
    }
    if (access.reason === "organization_required") {
      return json({ error: options.organizationRequiredMessage || "Organization is required." }, 400);
    }
    return json({ error: options.notMemberMessage }, 403);
  }
  return access;
}


export async function currentBlackUser(request: Request) {
  const token = readSessionCookie(request, "core_black_session");
  if (!token || token.length > 128) return null;
  const tokenHash = await sha256(token);
  const user = await db()
    .prepare("SELECT u.id, u.email, u.plan, u.email_verified FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.plan!='demo'")
    .bind(tokenHash, Math.floor(Date.now() / 1000))
    .first<{ id: string; email: string; plan: string; email_verified: number }>();
  const ownerEmail = (bindings() as ReturnType<typeof bindings> & { BLACK_OWNER_EMAIL?: string }).BLACK_OWNER_EMAIL;
  if (!isAuthorizedBlackPrincipal(user, ownerEmail)) return null;
  return user;
}

export async function requireBlackUser(request: Request) {
  const user = await currentBlackUser(request);
  return user || json({ error: "Not found." }, 404);
}

export async function issueBlackMagicLink(userId: string) {
  const token = randomToken();
  const tokenHash = await sha256(token);
  const expires = Math.floor(Date.now() / 1000) + 15 * 60;
  await db().prepare("DELETE FROM black_magic_links WHERE user_id=?").bind(userId).run();
  await db().prepare("INSERT INTO black_magic_links (token_hash,user_id,expires_at) VALUES (?,?,?)").bind(tokenHash, userId, expires).run();
  return token;
}

export async function consumeRateLimit(request: Request, action: string, limit = 8) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const keyHash = await sha256(`${action}:${ip}`);
  const now = Math.floor(Date.now() / 1000);
  const window = 15 * 60;
  await db()
    .prepare(
      `INSERT INTO auth_limits (key_hash, attempts, window_started) VALUES (?, 1, ?) ON CONFLICT(key_hash) DO UPDATE SET attempts=CASE WHEN window_started < ? THEN 1 ELSE attempts+1 END, window_started=CASE WHEN window_started < ? THEN excluded.window_started ELSE window_started END`,
    )
    .bind(keyHash, now, now - window, now - window)
    .run();
  const row = await db()
    .prepare("SELECT attempts FROM auth_limits WHERE key_hash=?")
    .bind(keyHash)
    .first<{ attempts: number }>();
  return (row?.attempts || 0) <= limit;
}

export async function sendAccountEmail(to: string, subject: string, html: string) {
  const env = bindings() as ReturnType<typeof bindings> & EnvWithMail;
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, html }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function findUserByEmail(email: string) {
  return db()
    .prepare("SELECT id, email, email_verified, plan FROM users WHERE email=?")
    .bind(email)
    .first<UserRow>();
}
