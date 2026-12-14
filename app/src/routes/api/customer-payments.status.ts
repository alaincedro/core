import { createFileRoute } from "@tanstack/react-router";
import { db, json } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/customer-payments/status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const txRef = new URL(request.url).searchParams.get("tx_ref") || "";
          if (!/^core_[a-f0-9-]{36}$/.test(txRef)) return json({ error: "Invalid payment reference." }, 400);
          const attempt = await db().prepare(
            "SELECT a.status,a.amount,a.currency,a.tx_ref,o.payment_status FROM commerce_payment_attempts a JOIN commerce_orders o ON o.id=a.order_id AND o.organization_id=a.organization_id WHERE a.tx_ref=? AND a.provider='flutterwave'",
          ).bind(txRef).first<{ status: string; amount: number; currency: string; tx_ref: string; payment_status: string }>();
          if (!attempt) return json({ error: "Payment reference not found." }, 404);
          return json({
            payment: {
              status: attempt.status,
              orderPaymentStatus: attempt.payment_status,
              amount: attempt.amount,
              currency: attempt.currency,
              reference: attempt.tx_ref,
            },
          });
        } catch {
          return json({ error: "Payment status is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
