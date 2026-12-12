import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import {
  isPaddleClientTokenForEnvironment,
  isValidPaddleDefaultPaymentLink,
} from "@/lib/paddle-checkout";

export const Route = createFileRoute("/api/system/status")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const env = bindings() as ReturnType<typeof bindings> & {
          RESEND_API_KEY?: string;
          MAIL_FROM?: string;
          PADDLE_API_KEY?: string;
          PADDLE_CLIENT_SIDE_TOKEN?: string;
          PADDLE_WEBHOOK_SECRET?: string;
          PADDLE_PRICE_PRO_MONTHLY?: string;
          PADDLE_PRICE_PRO_YEARLY?: string;
          PADDLE_DEFAULT_PAYMENT_LINK?: string;
          PADDLE_ENV?: string;
          PADDLE_PRO_MONTHLY_DISPLAY_PRICE?: string;
          PADDLE_PRO_YEARLY_DISPLAY_PRICE?: string;
          CORE_PRO_ENTITLEMENTS_READY?: string;
        };
        const databaseConfigured = Boolean(env.DB);
        let databaseAvailable = false;
        if (env.DB) {
          try {
            await env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
            databaseAvailable = true;
          } catch (error) {
            console.error("System status database health check failed", error);
          }
        }

        const emailDeliveryConfigured = Boolean(env.RESEND_API_KEY && env.MAIL_FROM);
        const emailLinksEnabled = databaseAvailable && emailDeliveryConfigured;
        const storageConfigured = Boolean(env.STORAGE);
        const privateFileStorageEnabled = databaseAvailable && storageConfigured;
        const liveBilling = env.PADDLE_ENV === "live";
        const proEntitlementsReady = env.CORE_PRO_ENTITLEMENTS_READY === "true";
        const paddleConfigured = Boolean(
          proEntitlementsReady &&
          liveBilling &&
          databaseAvailable &&
          emailLinksEnabled &&
          env.PADDLE_API_KEY &&
          isPaddleClientTokenForEnvironment(env.PADDLE_CLIENT_SIDE_TOKEN, env.PADDLE_ENV) &&
          env.PADDLE_WEBHOOK_SECRET &&
          isValidPaddleDefaultPaymentLink(
            env.PADDLE_DEFAULT_PAYMENT_LINK,
            new URL(request.url).origin,
          ),
        );
        const monthlyPlanEnabled = Boolean(paddleConfigured && env.PADDLE_PRICE_PRO_MONTHLY);
        const yearlyPlanEnabled = Boolean(paddleConfigured && env.PADDLE_PRICE_PRO_YEARLY);
        const displayPrice = (value?: string) => {
          const normalized = value?.trim();
          return normalized && normalized.length <= 40 ? normalized : null;
        };
        return Response.json(
          {
            databaseConfigured,
            databaseAvailable,
            emailDeliveryConfigured,
            emailVerificationRequired: true,
            emailLinksEnabled,
            storageConfigured,
            privateFileStorageEnabled,
            accountRegistrationEnabled: databaseAvailable && emailLinksEnabled,
            publicAccountCreationEnabled: databaseAvailable && emailLinksEnabled,
            invitationOnlyAccountCreationEnabled: false,
            passwordLoginEnabled: databaseAvailable,
            passwordResetEnabled: emailLinksEnabled,
            cloudWorkspaceEnabled: databaseAvailable,
            localWorkspaceEnabled: true,
            proEntitlementsReady,
            paddleConfigured,
            billingEnabled: monthlyPlanEnabled || yearlyPlanEnabled,
            monthlyPlanEnabled,
            yearlyPlanEnabled,
            proMonthlyPrice: monthlyPlanEnabled ? displayPrice(env.PADDLE_PRO_MONTHLY_DISPLAY_PRICE) : null,
            proYearlyPrice: yearlyPlanEnabled ? displayPrice(env.PADDLE_PRO_YEARLY_DISPLAY_PRICE) : null,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});
