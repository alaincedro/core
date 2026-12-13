import { createFileRoute } from "@tanstack/react-router";
import { currentUser, json, db } from "@/lib/accounts.server";
import { processPendingPaddleEvents } from "@/lib/billing-processor.server";

export const Route = createFileRoute("/api/billing/status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const user = await currentUser(request);
        if (!user) return json({ error: "Sign in required." }, 401);
        try {
          await processPendingPaddleEvents(db(), 10);
          const refreshedUser = await currentUser(request);
          const subscription = await db()
            .prepare(
              "SELECT status,current_period_end,updated_at FROM subscriptions WHERE user_id=? AND plan='pro' ORDER BY CASE WHEN status IN ('active','trialing','past_due') THEN 0 ELSE 1 END, updated_at DESC LIMIT 1",
            )
            .bind(user.id)
            .first<{ status: string; current_period_end: string | null; updated_at: string }>();
          return json({
            plan: refreshedUser?.plan || user.plan,
            subscription: subscription || null,
          });
        } catch {
          return json({ error: "Billing status is temporarily unavailable." }, 503);
        }
      },
    },
  },
});
