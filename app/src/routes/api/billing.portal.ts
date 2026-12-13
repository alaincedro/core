import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { consumeRateLimit, currentUser, json, sameOrigin } from "@/lib/accounts.server";

type BillingEnv = { PADDLE_API_KEY?: string; PADDLE_ENV?: string };

export const Route = createFileRoute("/api/billing/portal")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "billing-portal", 5))) {
          return json({ error: "Too many billing management attempts. Try again later." }, 429);
        }
        const user = await currentUser(request);
        if (!user) return json({ error: "Sign in required." }, 401);
        if (user.plan === "demo") return json({ error: "Billing is unavailable for the demo account." }, 403);
        const env = bindings() as ReturnType<typeof bindings> & BillingEnv;
        if (!env.PADDLE_API_KEY)
          return json({ error: "Billing management is not configured." }, 503);
        try {
          const subscription = await bindings()
            .DB!.prepare(
              "SELECT paddle_customer_id,paddle_subscription_id FROM subscriptions WHERE user_id=? AND plan='pro' ORDER BY CASE WHEN status IN ('active','trialing','past_due') THEN 0 ELSE 1 END, updated_at DESC LIMIT 1",
            )
            .bind(user.id)
            .first<{ paddle_customer_id: string | null; paddle_subscription_id: string }>();
          if (!subscription?.paddle_customer_id)
            return json({ error: "No active subscription was found for this account." }, 404);
          const base =
            env.PADDLE_ENV === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
          const response = await fetch(
            `${base}/customers/${encodeURIComponent(subscription.paddle_customer_id)}/portal-sessions`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${env.PADDLE_API_KEY}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ subscription_ids: [subscription.paddle_subscription_id] }),
            },
          );
          const payload = (await response.json()) as {
            data?: {
              urls?: {
                general?: { overview?: string };
                subscriptions?: Array<{ view_subscription?: string }>;
              };
            };
          };
          const target =
            payload.data?.urls?.subscriptions?.[0]?.view_subscription ||
            payload.data?.urls?.general?.overview;
          if (!response.ok || !target)
            return json({ error: "Could not create a billing management session." }, 502);
          const url = new URL(target);
          if (
            url.protocol !== "https:" ||
            !["customer-portal.paddle.com", "sandbox-customer-portal.paddle.com"].includes(
              url.hostname,
            )
          )
            return json(
              { error: "The billing provider returned an invalid portal destination." },
              502,
            );
          return json({ portalUrl: target });
        } catch {
          return json({ error: "Billing management is temporarily unavailable." }, 502);
        }
      },
    },
  },
});
