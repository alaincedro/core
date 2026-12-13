import { isValidEmail, normalizeEmail } from "@/lib/accounts.server";

export type WebsiteSubmissionInput = {
  name: string;
  email: string;
  company: string;
  phone: string;
  message: string;
  sourceUrl: string;
  consent: boolean;
  idempotencyKey: string;
};

export function normalizeWebsiteDomain(value: string): string {
  return value.toLowerCase().replace(/^www\./, "");
}

export function parseWebsiteSubmission(
  body: Record<string, unknown> | null,
  idempotencyKey: string,
  invalidMessage: string,
): { ok: true; value: WebsiteSubmissionInput } | { ok: false; error: string } {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = normalizeEmail(body?.email);
  const company = typeof body?.company === "string" ? body.company.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const sourceUrl = typeof body?.sourceUrl === "string" ? body.sourceUrl.trim() : "";
  const consent = body?.consent === true;

  if (
    name.length < 2 || name.length > 120 ||
    (email && !isValidEmail(email)) ||
    company.length > 120 || phone.length > 40 ||
    message.length < 2 || message.length > 3000 ||
    (sourceUrl && sourceUrl.length > 1000) || !consent ||
    (idempotencyKey && !/^[a-zA-Z0-9_-]{12,100}$/.test(idempotencyKey))
  ) {
    return { ok: false, error: invalidMessage };
  }

  return {
    ok: true,
    value: { name, email, company, phone, message, sourceUrl, consent, idempotencyKey },
  };
}
