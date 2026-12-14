import { createFileRoute } from "@tanstack/react-router";
import {
  consumeRateLimit,
  db,
  json,
  normalizeEmail,
  readJson,
  sameOrigin,
} from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { decryptCustomerPaymentSecret } from "@/lib/customer-payment-secrets.server";
import { createFlutterwaveCheckout } from "@/lib/customer-payments.server";

type ConnectionRow = {
  encrypted_secret_key: string;
  secret_key_iv: string;
  environment: string;
  status: string;
};
type OrderRow = {
  id: string;
  organization_id: string;
  product_name: string;
  customer_name: string;
  customer_email: string;
  amount: number;
  currency: string;
  payment_status: string;
};

export const Route = createFileRoute("/api/customer-payments/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        try {
          if (!(await consumeRateLimit(request, "customer-payment-checkout", 5))) {
            return json({ error: "Too many checkout attempts. Try again later." }, 429);
          }
          const body = await readJson(request, 2_000);
          const organizationId = typeof body?.organizationId === "string" ? body.organizationId : "";
          const orderId = typeof body?.orderId === "string" ? body.orderId : "";
          if (!/^org_[A-Za-z0-9]{8,80}$/.test(organizationId) || !/^ord_[a-f0-9-]{36}$/.test(orderId)) {
            return json({ error: "Choose a valid order." }, 400);
          }

          const database = db();
          const order = await database.prepare(
            "SELECT id,organization_id,product_name,customer_name,customer_email,amount,currency,payment_status FROM commerce_orders WHERE id=? AND organization_id=?",
          ).bind(orderId, organizationId).first<OrderRow>();
          if (!order) return json({ error: "This order could not be found." }, 404);
          if (order.payment_status === "confirmed") return json({ error: "This order is already paid." }, 409);
          if (!Number.isFinite(order.amount) || order.amount <= 0 || !/^[A-Z]{3}$/.test(order.currency)) {
            return json({ error: "This order cannot be paid online." }, 409);
          }

          const connection = await database.prepare(
            "SELECT encrypted_secret_key,secret_key_iv,environment,status FROM commerce_payment_connections WHERE organization_id=? AND provider='flutterwave'",
          ).bind(organizationId).first<ConnectionRow>();
          if (!connection || connection.status !== "active" || connection.environment !== "sandbox") {
            return json({ error: "Online sandbox payments are not enabled for this workspace." }, 409);
          }

          const encryptionKey = bindings().PAYMENT_CREDENTIALS_ENCRYPTION_KEY;
          if (!encryptionKey) return json({ error: "Payment processing is not configured." }, 503);
          const secretKey = await decryptCustomerPaymentSecret({
            ciphertext: connection.encrypted_secret_key,
            iv: connection.secret_key_iv,
          }, {
            encryptionKey,
            organizationId,
            purpose: "provider_secret_key",
          });
          if (!secretKey.startsWith("FLWSECK_TEST-")) {
            return json({ error: "Only sandbox payment credentials are supported." }, 409);
          }

          const txRef = "core_" + crypto.randomUUID().replace(/-/g, "");
          const attemptId = "pay_" + crypto.randomUUID().replace(/-/g, "");
          await database.prepare(
            "INSERT INTO commerce_payment_attempts (id,organization_id,order_id,provider,tx_ref,amount,currency,status) VALUES (?,?,?,'flutterwave',?,?,?,'pending')",
          ).bind(attemptId, organizationId, orderId, txRef, order.amount, order.currency).run();

          try {
            const redirectUrl = new URL("/payment-return", request.url);
            redirectUrl.searchParams.set("tx_ref", txRef);
            const checkoutUrl = await createFlutterwaveCheckout({
              secretKey,
              txRef,
              amount: order.amount,
              currency: order.currency,
              redirectUrl: redirectUrl.toString(),
              customer: {
                name: order.customer_name,
                email: normalizeEmail(order.customer_email),
              },
              description: `Order: ${order.product_name}`,
            });
            await database.prepare(
              "UPDATE commerce_payment_attempts SET checkout_url=?,updated_at=datetime('now') WHERE id=? AND organization_id=? AND status='pending'",
            ).bind(checkoutUrl, attemptId, organizationId).run();
            return json({ checkoutUrl, txRef, status: "pending" }, 201);
          } catch {
            await database.prepare(
              "UPDATE commerce_payment_attempts SET status='failed',updated_at=datetime('now') WHERE id=? AND organization_id=? AND status='pending'",
            ).bind(attemptId, organizationId).run();
            return json({ error: "The payment provider could not start checkout. No payment was confirmed." }, 502);
          }
        } catch {
          return json({ error: "Checkout could not be started." }, 503);
        }
      },
    },
  },
});
