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
        };
        const databaseConfigured = Boolean(env.DB);
        const emailLinksEnabled =
          databaseConfigured && Boolean(env.RESEND_API_KEY && env.MAIL_FROM);
        const liveBilling = env.PADDLE_ENV === "live";
        const paddleConfigured = Boolean(
          liveBilling &&
          databaseConfigured &&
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
        return Response.json(
          {
            accountRegistrationEnabled: databaseConfigured && emailLinksEnabled,
            publicAccountCreationEnabled: databaseConfigured && emailLinksEnabled,
            invitationOnlyAccountCreationEnabled: false,
            emailVerificationRequired: true,
            passwordLoginEnabled: databaseConfigured,
            passwordResetEnabled: emailLinksEnabled,
            emailLinksEnabled,
            cloudWorkspaceEnabled: databaseConfigured,
            localWorkspaceEnabled: true,
            billingEnabled: monthlyPlanEnabled || yearlyPlanEnabled,
            monthlyPlanEnabled,
            yearlyPlanEnabled,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});
