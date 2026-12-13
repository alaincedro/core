import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { hasProEntitlement } from "@/lib/plan-entitlements";
import { consumeRateLimit, currentUser, json, readJson, sameOrigin } from "@/lib/accounts.server";
import {
  isAllowedPaddleCheckoutUrl,
  isPaddleClientTokenForEnvironment,
  isValidPaddleDefaultPaymentLink,
} from "@/lib/paddle-checkout";

type BillingEnv = {
  PADDLE_API_KEY?: string;
  PADDLE_CLIENT_SIDE_TOKEN?: string;
  PADDLE_PRICE_PRO_MONTHLY?: string;
  PADDLE_PRICE_PRO_YEARLY?: string;
  PADDLE_DEFAULT_PAYMENT_LINK?: string;
  PADDLE_ENV?: string;
  CORE_PRO_ENTITLEMENTS_READY?: string;
};

export const Route = createFileRoute("/api/billing/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) return json({ error: "Request origin rejected." }, 403);
        if (!(await consumeRateLimit(request, "billing-checkout", 5))) {
          return json({ error: "Too many checkout attempts. Try again later." }, 429);
        }
        try {
          const user = await currentUser(request);
          if (!user) return json({ error: "Sign in before upgrading." }, 401);
          if (user.plan === "demo") {
            return json({ error: "The demo account cannot start a paid subscription." }, 403);
          }
          if (hasProEntitlement(user.plan)) {
            return json(
              {
                error:
                  "Pro is already active on this account. Use billing management to change or renew your subscription.",
              },
              409,
            );
          }
          const body = await readJson(request, 2_000);
          const interval =
            body?.interval === "yearly"
              ? "yearly"
              : body?.interval === "monthly"
                ? "monthly"
                : null;
          if (!interval) return json({ error: "Choose a valid billing interval." }, 400);

          const env = bindings() as ReturnType<typeof bindings> & BillingEnv;
          const priceId =
            interval === "yearly" ? env.PADDLE_PRICE_PRO_YEARLY : env.PADDLE_PRICE_PRO_MONTHLY;
          if (
            env.CORE_PRO_ENTITLEMENTS_READY !== "true" ||
            !env.PADDLE_API_KEY ||
            !isPaddleClientTokenForEnvironment(env.PADDLE_CLIENT_SIDE_TOKEN, env.PADDLE_ENV) ||
            !priceId ||
            !isValidPaddleDefaultPaymentLink(
              env.PADDLE_DEFAULT_PAYMENT_LINK,
              new URL(request.url).origin,
            ) ||
            !["live", "sandbox"].includes(env.PADDLE_ENV || "")
          ) {
            return json({ error: "Paid checkout is not configured yet." }, 503);
          }

          const paymentLink = new URL(env.PADDLE_DEFAULT_PAYMENT_LINK as string);

          const base =
            env.PADDLE_ENV === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
          const response = await fetch(`${base}/transactions`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${env.PADDLE_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              items: [{ price_id: priceId, quantity: 1 }],
              collection_mode: "automatic",
              checkout: { url: paymentLink.toString() },
              custom_data: { user_id: user.id, plan: "pro" },
            }),
          });
          const payload = (await response.json()) as {
            data?: { checkout?: { url?: string } };
          };
          const checkoutUrl = payload.data?.checkout?.url;
          if (!response.ok || !checkoutUrl) {
            return json(
              { error: "The payment provider could not create checkout. Please try again later." },
              502,
            );
          }
          if (!isAllowedPaddleCheckoutUrl(checkoutUrl, paymentLink.toString())) {
            return json(
              { error: "The payment provider returned an invalid checkout destination." },
              502,
            );
          }
          return json({ checkoutUrl });
        } catch {
          return json({ error: "The payment provider is temporarily unavailable." }, 502);
        }
      },
    },
  },
});
