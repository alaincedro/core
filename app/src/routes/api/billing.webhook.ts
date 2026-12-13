import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { db, json, readBoundedBody } from "@/lib/accounts.server";
import { processPendingPaddleEvents, type PaddleEvent } from "@/lib/billing-processor.server";
import { scheduleBackgroundWork } from "@/lib/worker-context.server";
import { verifyPaddleSignature } from "@/lib/paddle-signature";

type BillingEnv = { PADDLE_WEBHOOK_SECRET?: string };
export const Route = createFileRoute("/api/billing/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const env = bindings() as ReturnType<typeof bindings> & BillingEnv;
        if (!env.PADDLE_WEBHOOK_SECRET) {
          return json({ error: "Webhook is not configured." }, 503);
        }
        const rawBody = await readBoundedBody(request, 256_000);
        if (!rawBody) return json({ error: "Payload is missing or too large." }, 413);
        const valid = await verifyPaddleSignature(
          rawBody,
          request.headers.get("Paddle-Signature"),
          env.PADDLE_WEBHOOK_SECRET,
        );
        if (!valid) return json({ error: "Invalid webhook signature." }, 401);

        let event: PaddleEvent;
        try {
          event = JSON.parse(new TextDecoder().decode(rawBody)) as PaddleEvent;
        } catch {
          return json({ error: "Invalid event payload." }, 400);
        }
        if (!event.event_id || !event.event_type || !event.data) {
          return json({ error: "Incomplete event payload." }, 400);
        }

        try {
          const database = db();
          await database
            .prepare(
              "INSERT OR IGNORE INTO billing_event_queue (event_id,event_type,payload_json) VALUES (?,?,?)",
            )
            .bind(event.event_id, event.event_type, new TextDecoder().decode(rawBody))
            .run();
          const processing = processPendingPaddleEvents(database, 10);
          if (!scheduleBackgroundWork(processing)) await processing;
          return json({ received: true, queued: true });
        } catch {
          return json(
            { error: "Webhook could not be queued. The provider may retry this event." },
            503,
          );
        }
      },
    },
  },
});
