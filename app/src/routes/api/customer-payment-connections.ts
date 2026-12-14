import { createFileRoute } from "@tanstack/react-router";
import {
  withSignedInUser,
  withSameOriginUser,
  db,
  getOrganizationMembership,
  json,
  readJson,
} from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { hasOrganizationCapability } from "@/lib/organization-capabilities";
import { decryptCustomerPaymentSecret, encryptCustomerPaymentSecret } from "@/lib/customer-payment-secrets.server";

type PaymentConnectionEnv = {
  PAYMENT_CREDENTIALS_ENCRYPTION_KEY?: string;
};

const validOrganizationId = (value: string) => /^org_[A-Za-z0-9]{8,80}$/.test(value);

export const Route = createFileRoute("/api/customer-payment-connections")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          return await withSignedInUser(request, async (user) => {
            const organizationId = new URL(request.url).searchParams.get("organizationId") || "";
            if (!validOrganizationId(organizationId)) {
              return json({ error: "Choose a valid workspace." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!hasOrganizationCapability(membership?.role, "payments.connections.read")) {
              return json({ error: "You do not have permission to view payment settings." }, 403);
            }
            const connection = await db().prepare(
              "SELECT provider,environment,status,created_at,updated_at FROM commerce_payment_connections WHERE organization_id=?",
            ).bind(organizationId).first<{
              provider: string;
              environment: string;
              status: string;
              created_at: string;
              updated_at: string;
            }>();
            return json({
              connection: connection
                ? {
                    provider: connection.provider,
                    environment: connection.environment,
                    status: connection.status,
                    createdAt: connection.created_at,
                    updatedAt: connection.updated_at,
                    credentialsStored: true,
                  }
                : null,
            });
          });
        } catch {
          return json({ error: "Payment settings could not be loaded." }, 503);
        }
      },
      POST: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 2_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            if (!validOrganizationId(organizationId) || body?.action !== "activate-sandbox") {
              return json({ error: "Choose a valid sandbox activation request." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "payments.activate")) {
              return json({ error: "Only the workspace owner can activate sandbox payments." }, 403);
            }
            const encryptionKey = bindings().PAYMENT_CREDENTIALS_ENCRYPTION_KEY;
            if (!encryptionKey) return json({ error: "Secure payment credential storage is not configured." }, 503);
            const connection = await db().prepare(
              "SELECT encrypted_secret_key,secret_key_iv,environment FROM commerce_payment_connections WHERE organization_id=? AND provider='flutterwave'",
            ).bind(organizationId).first<{ encrypted_secret_key: string; secret_key_iv: string; environment: string }>();
            if (!connection || connection.environment !== "sandbox") {
              return json({ error: "Save a Flutterwave sandbox connection first." }, 409);
            }
            const secretKey = await decryptCustomerPaymentSecret({
              ciphertext: connection.encrypted_secret_key,
              iv: connection.secret_key_iv,
            }, {
              encryptionKey,
              organizationId,
              purpose: "provider_secret_key",
            });
            if (!secretKey.startsWith("FLWSECK_TEST-")) {
              return json({ error: "Only sandbox credentials can be activated." }, 409);
            }
            const activated = await db().prepare(
              "UPDATE commerce_payment_connections SET status='active',updated_at=datetime('now') WHERE organization_id=? AND provider='flutterwave' AND environment='sandbox' AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(organizationId, organizationId, user.id, membership.role).run();
            if (!activated.meta.changes) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "payments.activate")) {
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
              return json({ error: "The sandbox payment connection changed. Refresh and try again." }, 409);
            }
            return json({ activated: true, environment: "sandbox", status: "active" });
          });
        } catch {
          return json({ error: "Sandbox payments could not be activated." }, 503);
        }
      },
      PUT: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 8_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            const provider = body?.provider;
            const environment = body?.environment;
            const secretKey = typeof body?.secretKey === "string" ? body.secretKey.trim() : "";
            const webhookHash = typeof body?.webhookHash === "string" ? body.webhookHash.trim() : "";

            if (!validOrganizationId(organizationId) || provider !== "flutterwave" || environment !== "sandbox") {
              return json({ error: "Only a valid Flutterwave sandbox connection can be saved." }, 400);
            }
            if (
              !secretKey.startsWith("FLWSECK_TEST-") ||
              secretKey.length > 512 ||
              /[\r\n]/.test(secretKey) ||
              webhookHash.length < 16 ||
              webhookHash.length > 512 ||
              /[\r\n]/.test(webhookHash)
            ) {
              return json({ error: "Enter valid sandbox credentials." }, 400);
            }

            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "payments.connections.manage")) {
              return json({ error: "Only the workspace owner can change payment credentials." }, 403);
            }

            const encryptionKey = (bindings() as ReturnType<typeof bindings> & PaymentConnectionEnv)
              .PAYMENT_CREDENTIALS_ENCRYPTION_KEY;
            if (!encryptionKey) {
              return json({ error: "Secure payment credential storage is not configured." }, 503);
            }

            const [encryptedSecretKey, encryptedWebhookHash] = await Promise.all([
              encryptCustomerPaymentSecret(secretKey, {
                encryptionKey,
                organizationId,
                purpose: "provider_secret_key",
              }),
              encryptCustomerPaymentSecret(webhookHash, {
                encryptionKey,
                organizationId,
                purpose: "webhook_secret_hash",
              }),
            ]);

            const id = "payconn_" + crypto.randomUUID().replace(/-/g, "");
            const saved = await db().prepare(
              "INSERT INTO commerce_payment_connections (id,organization_id,provider,encrypted_secret_key,secret_key_iv,encrypted_webhook_hash,webhook_hash_iv,environment,status,created_by) SELECT ?,?,?,?,?,?,?,'sandbox','disabled',? WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?) ON CONFLICT(organization_id) DO UPDATE SET provider=excluded.provider,encrypted_secret_key=excluded.encrypted_secret_key,secret_key_iv=excluded.secret_key_iv,encrypted_webhook_hash=excluded.encrypted_webhook_hash,webhook_hash_iv=excluded.webhook_hash_iv,environment='sandbox',status='disabled',updated_at=datetime('now')",
            ).bind(
              id,
              organizationId,
              "flutterwave",
              encryptedSecretKey.ciphertext,
              encryptedSecretKey.iv,
              encryptedWebhookHash.ciphertext,
              encryptedWebhookHash.iv,
              user.id,
              organizationId,
              user.id,
              membership.role,
            ).run();
            if (!saved.meta.changes) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "payments.connections.manage")) {
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
              return json({ error: "Payment settings changed elsewhere. Refresh and try again." }, 409);
            }

            return json({
              saved: true,
              connection: {
                provider: "flutterwave",
                environment: "sandbox",
                status: "disabled",
                credentialsStored: true,
              },
            });
          });
        } catch {
          return json({ error: "Sandbox payment credentials could not be saved." }, 503);
        }
      },
      DELETE: async ({ request }) => {
        try {
          return await withSameOriginUser(request, async (user) => {
            const body = await readJson(request, 2_000);
            const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
            if (!validOrganizationId(organizationId)) {
              return json({ error: "Choose a valid workspace." }, 400);
            }
            const membership = await getOrganizationMembership(organizationId, user.id);
            if (!membership || !hasOrganizationCapability(membership.role, "payments.connections.manage")) {
              return json({ error: "Only the workspace owner can remove payment credentials." }, 403);
            }

            const pending = await db().prepare(
              "SELECT COUNT(*) AS count FROM commerce_payment_attempts WHERE organization_id=? AND status='pending'",
            ).bind(organizationId).first<{ count: number }>();
            if ((pending?.count || 0) > 0) {
              return json({
                error: "Resolve pending payment attempts before removing this connection.",
              }, 409);
            }

            const removed = await db().prepare(
              "DELETE FROM commerce_payment_connections WHERE organization_id=? AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id=? AND user_id=? AND role=?)",
            ).bind(organizationId, organizationId, user.id, membership.role).run();
            if (!removed.meta.changes) {
              const currentRole = await getOrganizationMembership(organizationId, user.id);
              if (!currentRole || currentRole.role !== membership.role || !hasOrganizationCapability(currentRole.role, "payments.connections.manage")) {
                return json({ error: "Your organization access changed. Refresh and try again." }, 403);
              }
            }
            return json({ removed: true });
          });
        } catch {
          return json({ error: "Payment credentials could not be removed." }, 503);
        }
      },
    },
  },
});
