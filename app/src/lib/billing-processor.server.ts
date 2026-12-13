import { db } from "@/lib/accounts.server";
import { bindings } from "@/lib/bindings.server";
import { isConfiguredProPrice } from "@/lib/plan-entitlements";

export type PaddleEvent = {
  event_id?: string;
  event_type?: string;
  occurred_at?: string;
  data?: {
    id?: string;
    status?: string;
    customer_id?: string;
    custom_data?: { user_id?: string; plan?: string } | null;
    items?: Array<{ price?: { id?: string } }>;
    current_billing_period?: { ends_at?: string } | null;
  };
};

type Database = ReturnType<typeof db>;

async function processPaddleEvent(database: Database, event: PaddleEvent) {
  const eventId = event.event_id;
  const eventType = event.event_type;
  if (!eventId || !eventType || !event.data) throw new Error("Incomplete queued Paddle event.");

  const recordEvent = () =>
    database
      .prepare("INSERT OR IGNORE INTO billing_events (event_id,event_type) VALUES (?,?)")
      .bind(eventId, eventType);
  const discardQueuedPayload = () =>
    database.prepare("DELETE FROM billing_event_queue WHERE event_id=?").bind(eventId);

  const subscriptionId = eventType.startsWith("subscription.") ? event.data.id : null;
  if (!subscriptionId) {
    await database.batch([recordEvent(), discardQueuedPayload()]);
    return;
  }

  const prior = await database
    .prepare(
      `SELECT
        (SELECT event_id FROM billing_events WHERE event_id=?) AS event_id,
        (SELECT user_id FROM subscriptions WHERE paddle_subscription_id=?) AS user_id,
        (SELECT plan FROM subscriptions WHERE paddle_subscription_id=?) AS plan,
        (SELECT last_event_at FROM subscriptions WHERE paddle_subscription_id=?) AS last_event_at`,
    )
    .bind(eventId, subscriptionId, subscriptionId, subscriptionId)
    .first<{
      event_id?: string;
      user_id?: string;
      plan?: string;
      last_event_at?: string;
    }>();

  if (prior?.event_id) {
    await discardQueuedPayload().run();
    return;
  }

  const userId = event.data.custom_data?.user_id || prior?.user_id;
  if (!userId) {
    await database.batch([recordEvent(), discardQueuedPayload()]);
    return;
  }

  const owner = await database
    .prepare("SELECT id FROM users WHERE id=?")
    .bind(userId)
    .first<{ id: string }>();
  if (!owner) {
    await database.batch([recordEvent(), discardQueuedPayload()]);
    return;
  }

  const occurredAt =
    event.occurred_at && Number.isFinite(Date.parse(event.occurred_at))
      ? event.occurred_at
      : new Date().toISOString();
  if (prior?.last_event_at && Date.parse(occurredAt) < Date.parse(prior.last_event_at)) {
    await database.batch([recordEvent(), discardQueuedPayload()]);
    return;
  }

  const status = event.data.status || "unknown";
  const priceId = event.data.items?.[0]?.price?.id || null;
  const env = bindings() as ReturnType<typeof bindings> & {
    PADDLE_PRICE_PRO_MONTHLY?: string;
    PADDLE_PRICE_PRO_YEARLY?: string;
  };
  const hasConfiguredProPrices = Boolean(env.PADDLE_PRICE_PRO_MONTHLY || env.PADDLE_PRICE_PRO_YEARLY);
  const plan = hasConfiguredProPrices
    ? isConfiguredProPrice(priceId, env.PADDLE_PRICE_PRO_MONTHLY, env.PADDLE_PRICE_PRO_YEARLY)
      ? "pro"
      : priceId
        ? "free"
        : prior?.plan === "pro" ? "pro" : "free"
    : prior?.plan === "pro" ? "pro" : "free";
  const periodEnd = event.data.current_billing_period?.ends_at || null;

  await database.batch([
    database
      .prepare(
        `INSERT INTO subscriptions
        (paddle_subscription_id,user_id,paddle_customer_id,plan,status,price_id,current_period_end,last_event_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,datetime('now'))
        ON CONFLICT(paddle_subscription_id) DO UPDATE SET
          user_id=excluded.user_id,
          paddle_customer_id=COALESCE(excluded.paddle_customer_id,subscriptions.paddle_customer_id),
          plan=excluded.plan,
          status=excluded.status,
          price_id=COALESCE(excluded.price_id,subscriptions.price_id),
          current_period_end=COALESCE(excluded.current_period_end,subscriptions.current_period_end),
          last_event_at=excluded.last_event_at,
          updated_at=datetime('now')
        WHERE excluded.last_event_at >= subscriptions.last_event_at`,
      )
      .bind(
        subscriptionId,
        userId,
        event.data.customer_id || null,
        plan,
        status,
        priceId,
        periodEnd,
        occurredAt,
      ),
    database
      .prepare(
        `UPDATE users SET plan=CASE WHEN EXISTS (
        SELECT 1 FROM subscriptions
        WHERE user_id=? AND plan='pro' AND status IN ('active','trialing')
      ) THEN 'pro' ELSE 'free' END WHERE id=?`,
      )
      .bind(userId, userId),
    recordEvent(),
    discardQueuedPayload(),
  ]);
}

export async function processPendingPaddleEvents(database: Database = db(), limit = 10) {
  const rows = await database
    .prepare(
      "SELECT event_id,event_type,payload_json FROM billing_event_queue WHERE attempts < 10 ORDER BY received_at LIMIT ?",
    )
    .bind(Math.max(1, Math.min(25, Math.floor(limit))))
    .all<{ event_id: string; event_type: string; payload_json: string }>();

  for (const row of rows.results || []) {
    try {
      const event = JSON.parse(row.payload_json) as PaddleEvent;
      await processPaddleEvent(database, event);
    } catch (error) {
      console.error("Paddle event processing failed:", row.event_id, error);
      await database
        .prepare(
          "UPDATE billing_event_queue SET attempts=attempts+1,last_error='Processing failed; retry pending' WHERE event_id=?",
        )
        .bind(row.event_id)
        .run();
    }
  }
}
