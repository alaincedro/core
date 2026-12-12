import { createFileRoute } from "@tanstack/react-router";
import { currentBlackUser, db, json } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { recordPlatformAudit } from "@/lib/platform-audit.server";

type ReleaseEnv = { BLACK_OWNER_EMAIL?: string; BLACK_RELEASE_WEBHOOK_SECRET?: string };
type ReleasePayload = {
  run_id: number;
  run_number: number;
  run_attempt: number;
  workflow_name: string;
  repository: string;
  commit_sha: string;
  branch: string;
  environment: string;
  conclusion: string;
  deployed_at: string;
  run_url: string;
};

function hexToBytes(value: string): Uint8Array | null {
  if (!/^[a-f0-9]{64}$/i.test(value)) return null;
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) bytes[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

async function validSignature(secret: string, timestamp: string, rawBody: string, signature: string) {
  const supplied = hexToBytes(signature.replace(/^sha256=/, ""));
  if (!supplied) return false;
  const encoder = new TextEncoder();
  const secretBytes = encoder.encode(secret);
  const secretBuffer = new ArrayBuffer(secretBytes.byteLength);
  new Uint8Array(secretBuffer).set(secretBytes);
  const signatureBuffer = new ArrayBuffer(supplied.byteLength);
  new Uint8Array(signatureBuffer).set(supplied);
  const messageBytes = encoder.encode(`${timestamp}.${rawBody}`);
  const messageBuffer = new ArrayBuffer(messageBytes.byteLength);
  new Uint8Array(messageBuffer).set(messageBytes);
  const key = await crypto.subtle.importKey("raw", secretBuffer, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, signatureBuffer, messageBuffer);
}

async function readBodyLimited(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > 8192) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return null; }
}

function validPayload(value: unknown): value is ReleasePayload {
  if (!value || typeof value !== "object") return false;
  const p = value as Record<string, unknown>;
  return Number.isSafeInteger(p.run_id) && Number(p.run_id) > 0
    && Number.isSafeInteger(p.run_number) && Number(p.run_number) > 0
    && Number.isSafeInteger(p.run_attempt) && Number(p.run_attempt) > 0
    && p.workflow_name === "Deploy Core to Cloudflare"
    && p.repository === "alaincedro/core"
    && typeof p.commit_sha === "string" && /^[a-f0-9]{40}$/i.test(p.commit_sha)
    && p.branch === "main"
    && p.environment === "production"
    && p.conclusion === "success"
    && typeof p.deployed_at === "string" && Number.isFinite(Date.parse(p.deployed_at))
    && typeof p.run_url === "string" && p.run_url.startsWith("https://github.com/alaincedro/core/actions/runs/");
}

export const Route = createFileRoute("/api/black/releases")({
  server: { handlers: {
    GET: async ({ request }) => {
      try {
        const user = await currentBlackUser(request);
        const env = bindings() as ReturnType<typeof bindings> & ReleaseEnv;
        const ownerEmail = env.BLACK_OWNER_EMAIL?.trim().toLowerCase();
        if (!ownerEmail || !user || user.email_verified !== 1 || user.email.toLowerCase() !== ownerEmail) {
          return json({ error: "Not found." }, 404);
        }
        const params = new URL(request.url).searchParams;
        const rawPage = Number(params.get("page") || 1);
        const page = Number.isFinite(rawPage) ? Math.max(1, Math.min(10_000, Math.floor(rawPage))) : 1;
        const pageSize = 20;
        const count = await db().prepare("SELECT COUNT(*) AS count FROM platform_release_events").first<{ count: number }>();
        const total = count?.count ?? 0;
        const rows = await db().prepare(
          "SELECT id,github_run_id AS runId,run_number AS runNumber,run_attempt AS runAttempt,workflow_name AS workflowName,repository,commit_sha AS commitSha,branch_name AS branch,environment,conclusion,deployed_at AS deployedAt,run_url AS runUrl FROM platform_release_events ORDER BY deployed_at DESC,github_run_id DESC LIMIT ? OFFSET ?",
        ).bind(pageSize, (page - 1) * pageSize).all();
        return json({ configured: Boolean(env.BLACK_RELEASE_WEBHOOK_SECRET && env.BLACK_RELEASE_WEBHOOK_SECRET.length >= 32), releases: rows.results ?? [], page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
      } catch (error) {
        console.error("Black release history unavailable", error);
        return json({ error: "Release history is temporarily unavailable." }, 503);
      }
    },
    POST: async ({ request }) => {
      const env = bindings() as ReturnType<typeof bindings> & ReleaseEnv;
      const secret = env.BLACK_RELEASE_WEBHOOK_SECRET;
      if (!secret || secret.length < 32 || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
        return json({ error: "Not found." }, 404);
      }
      const timestamp = request.headers.get("x-core-timestamp") ?? "";
      const signature = request.headers.get("x-core-signature") ?? "";
      const timestampNumber = Number(timestamp);
      const now = Math.floor(Date.now() / 1000);
      if (!/^\d{10}$/.test(timestamp) || !Number.isSafeInteger(timestampNumber) || Math.abs(now - timestampNumber) > 300) {
        return json({ error: "Invalid or expired signature." }, 401);
      }
      const contentLengthHeader = request.headers.get("content-length");
      if (contentLengthHeader !== null && (!/^\d+$/.test(contentLengthHeader) || Number(contentLengthHeader) > 8192)) {
        return json({ error: "Payload too large or invalid content length." }, 413);
      }
      const rawBody = await readBodyLimited(request);
      if (rawBody === null) return json({ error: "Payload too large or invalid UTF-8 body." }, 413);
      try {
        if (!(await validSignature(secret, timestamp, rawBody, signature))) return json({ error: "Invalid signature." }, 401);
        const payload: unknown = JSON.parse(rawBody);
        if (!validPayload(payload)) return json({ error: "Invalid release payload." }, 400);
        const deployedAt = Math.floor(Date.parse(payload.deployed_at) / 1000);
        const result = await db().prepare(
          "INSERT OR IGNORE INTO platform_release_events (id,github_run_id,run_number,run_attempt,workflow_name,repository,commit_sha,branch_name,environment,conclusion,deployed_at,run_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        ).bind(
          crypto.randomUUID(), String(payload.run_id), payload.run_number, payload.run_attempt,
          payload.workflow_name, payload.repository, payload.commit_sha.toLowerCase(),
          payload.branch, payload.environment, payload.conclusion, deployedAt, payload.run_url,
        ).run();
        const duplicate = (result.meta?.changes ?? 0) === 0;
        if (!duplicate) await recordPlatformAudit({ actorEmail: "github-actions@core.internal", eventType: "platform.production_release_recorded", entityType: "github_actions_run", entityId: String(payload.run_id), metadata: { runNumber: payload.run_number, runAttempt: payload.run_attempt, commitSha: payload.commit_sha.toLowerCase() } });
        return json({ ok: true, duplicate }, 200);
      } catch (error) {
        console.error("Signed release event rejected", error);
        return json({ error: "Release event could not be recorded." }, 500);
      }
    },
  }},
});
