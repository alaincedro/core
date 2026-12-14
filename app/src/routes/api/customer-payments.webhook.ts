import { createFileRoute } from "@tanstack/react-router";
import { db, json, readBoundedBody, sha256 } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { decryptCustomerPaymentSecret } from "@/lib/customer-payment-secrets.server";
import {
  isMatchingSuccessfulCustomerPayment,
  readFlutterwaveWebhookEvent,
  verifyFlutterwaveTransaction,
  verifyFlutterwaveWebhookSignature,
} from "@/lib/customer-payments.server";

type AttemptRow = {
  id: string;
  organization_id: string;
  order_id: string;
  tx_ref: string;
  amount: number;
  currency: string;
  status: string;
  encrypted_secret_key: string;
  secret_key_iv: string;
  encrypted_webhook_hash: string;
  webhook_hash_iv: string;
  environment: string;
  connection_status: string;
};

export const Route = createFileRoute("/api/customer-payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const bytes = await readBoundedBody(request, 32_000);
          if (!bytes) return json({ error: "Invalid webhook payload." }, 413);
          let payload: unknown;
          try {
            payload = JSON.parse(new TextDecoder().decode(bytes));
          } catch {
            return json({ error: "Invalid webhook payload." }, 400);
          }
          const event = readFlutterwaveWebhookEvent(payload);
          if (!event || !/^\d{1,32}$/.test(event.id) || !/^core_[a-f0-9-]{36}$/.test(event.txRef)) {
            return json({ received: true, ignored: true });
          }

          const attempt = await db().prepare(
            "SELECT a.id,a.organization_id,a.order_id,a.tx_ref,a.amount,a.currency,a.status,c.encrypted_secret_key,c.secret_key_iv,c.encrypted_webhook_hash,c.webhook_hash_iv,c.environment,c.status AS connection_status FROM commerce_payment_attempts a JOIN commerce_payment_connections c ON c.organization_id=a.organization_id AND c.provider=a.provider WHERE a.tx_ref=? AND a.provider='flutterwave'",
          ).bind(event.txRef).first<AttemptRow>();
          if (!attempt || attempt.environment !== "sandbox" || attempt.connection_status !== "active") {
            return json({ received: true, ignored: true });
          }

          const encryptionKey = bindings().PAYMENT_CREDENTIALS_ENCRYPTION_KEY;
          if (!encryptionKey) return json({ error: "Payment processing is not configured." }, 503);
          const [secretKey, webhookHash] = await Promise.all([
            decryptCustomerPaymentSecret({
              ciphertext: attempt.encrypted_secret_key,
              iv: attempt.secret_key_iv,
            }, {
              encryptionKey,
              organizationId: attempt.organization_id,
              purpose: "provider_secret_key",
            }),
            decryptCustomerPaymentSecret({
              ciphertext: attempt.encrypted_webhook_hash,
              iv: attempt.webhook_hash_iv,
            }, {
              encryptionKey,
              organizationId: attempt.organization_id,
              purpose: "webhook_secret_hash",
            }),
          ]);
          if (!secretKey.startsWith("FLWSECK_TEST-") ||
              !verifyFlutterwaveWebhookSignature(request.headers.get("verif-hash"), webhookHash)) {
            return json({ error: "Webhook signature rejected." }, 401);
          }

          const database = db();
          const payloadHash = await sha256(Array.from(bytes).map((value) => value.toString(16).padStart(2, "0")).join(""));
          await database.prepare(
            "INSERT OR IGNORE INTO commerce_payment_events (provider,event_id,payload_sha256) VALUES ('flutterwave',?,?)",
          ).bind(event.id, payloadHash).run();
          const recordedEvent = await database.prepare(
            "SELECT processed_at,payload_sha256 FROM commerce_payment_events WHERE provider='flutterwave' AND event_id=?",
          ).bind(event.id).first<{ processed_at: string | null; payload_sha256: string }>();
          if (!recordedEvent || recordedEvent.payload_sha256 !== payloadHash) {
            return json({ error: "Webhook event identity conflict." }, 409);
          }
          if (recordedEvent.processed_at) return json({ received: true, duplicate: true });

          const transaction = await verifyFlutterwaveTransaction({
            secretKey,
            transactionId: event.id,
          });
          if (transaction.id !== event.id ||
              !isMatchingSuccessfulCustomerPayment(transaction, {
                txRef: attempt.tx_ref,
                amount: attempt.amount,
                currency: attempt.currency,
              })) {
            return json({ received: true, verified: false });
          }

          const results = await database.batch([
            database.prepare(
              "UPDATE commerce_payment_attempts SET status='paid',provider_transaction_id=?,verified_at=datetime('now'),updated_at=datetime('now') WHERE id=? AND organization_id=? AND status='pending' AND tx_ref=? AND amount=? AND currency=?",
            ).bind(event.id, attempt.id, attempt.organization_id, attempt.tx_ref, attempt.amount, attempt.currency),
            database.prepare(
              "UPDATE commerce_orders SET payment_status='confirmed',payment_reference=?,updated_at=datetime('now') WHERE id=? AND organization_id=? AND payment_status='unpaid' AND EXISTS (SELECT 1 FROM commerce_payment_attempts WHERE id=? AND status='paid' AND provider_transaction_id=?)",
            ).bind(event.id, attempt.order_id, attempt.organization_id, attempt.id, event.id),
            database.prepare(
              "UPDATE commerce_payment_events SET processed_at=datetime('now') WHERE provider='flutterwave' AND event_id=? AND processed_at IS NULL",
            ).bind(event.id),
          ]);
          if (!results[0]?.meta?.changes || !results[1]?.meta?.changes) {
            return json({ received: true, verified: true, reconciled: false }, 409);
          }
          return json({ received: true, verified: true, reconciled: true });
        } catch {
          return json({ error: "Webhook processing failed; provider may retry." }, 503);
        }
      },
    },
  },
});
