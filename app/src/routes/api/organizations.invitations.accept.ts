import { createFileRoute } from "@tanstack/react-router";
import { currentUser, db, json, readJson, sameOrigin, sha256 } from "@/lib/accounts.server";

// @ts-expect-error This file route is registered when the route tree is generated during build.
export const Route = createFileRoute("/api/organizations/invitations/accept")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in required." }, 401);
          if (!user.email_verified) {
            return json({ error: "Verify your email address before accepting an organization invitation." }, 403);
          }
          const body = await readJson(request, 2_000);
          const token = typeof body?.token === "string" ? body.token : "";
          if (token.length < 32 || token.length > 128) {
            return json({ error: "This invitation link is invalid or incomplete." }, 400);
          }
          const tokenHash = await sha256(token);
          // Bind membership creation to this exact successful acceptance attempt.
          const acceptedAt = new Date().toISOString();
          const database = db();
          const results = await database.batch([
            database.prepare(
              "UPDATE organization_invitations SET accepted_at=?,accepted_by=? WHERE token_hash=? AND lower(email)=? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at>? RETURNING organization_id,role",
            ).bind(acceptedAt, user.id, tokenHash, user.email.toLowerCase(), Math.floor(Date.now() / 1000)),
            database.prepare(
              "INSERT OR IGNORE INTO organization_memberships (id,organization_id,user_id,role) SELECT ?,organization_id,?,role FROM organization_invitations WHERE token_hash=? AND accepted_by=? AND accepted_at=?",
            ).bind(`mem_${crypto.randomUUID().replace(/-/g, "")}`, user.id, tokenHash, user.id, acceptedAt),
          ]);
          const accepted = results[0]?.results?.[0] as { organization_id: string; role: string } | undefined;
          if (!accepted) {
            return json({ error: "This invitation is expired, revoked, already used, or addressed to a different email." }, 400);
          }
          const organization = await database.prepare(
            "SELECT name FROM organizations WHERE id=?",
          ).bind(accepted.organization_id).first<{ name: string }>();
          return json({
            ok: true,
            organization: { id: accepted.organization_id, name: organization?.name || "Organization" },
          });
        } catch {
          return json({ error: "Invitation could not be accepted. Please try again." }, 503);
        }
      },
    },
  },
});
