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
import { encryptCustomerPaymentSecret } from "@/lib/customer-payment-secrets.server";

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
            if (!membership || !["owner", "admin"].includes(membership.role)) {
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
            if (!membership || membership.role !== "owner") {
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
            await db().prepare(
              "INSERT INTO commerce_payment_connections (id,organization_id,provider,encrypted_secret_key,secret_key_iv,encrypted_webhook_hash,webhook_hash_iv,environment,status,created_by) VALUES (?,?,?,?,?,?,?,'sandbox','disabled',?) ON CONFLICT(organization_id) DO UPDATE SET provider=excluded.provider,encrypted_secret_key=excluded.encrypted_secret_key,secret_key_iv=excluded.secret_key_iv,encrypted_webhook_hash=excluded.encrypted_webhook_hash,webhook_hash_iv=excluded.webhook_hash_iv,environment='sandbox',status='disabled',updated_at=datetime('now')",
            ).bind(
              id,
              organizationId,
              "flutterwave",
              encryptedSecretKey.ciphertext,
              encryptedSecretKey.iv,
              encryptedWebhookHash.ciphertext,
              encryptedWebhookHash.iv,
              user.id,
            ).run();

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
            if (!membership || membership.role !== "owner") {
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

            await db().prepare(
              "DELETE FROM commerce_payment_connections WHERE organization_id=?",
            ).bind(organizationId).run();
            return json({ removed: true });
          });
        } catch {
          return json({ error: "Payment credentials could not be removed." }, 503);
        }
      },
    },
  },
});
