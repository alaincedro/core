import { createFileRoute } from "@tanstack/react-router";
import { json, sameOrigin } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/register")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!sameOrigin(request)) {
          return json({ error: "Request origin rejected." }, 403);
        }

        return json(
          {
            error:
              "New account registration is currently closed. Existing verified accounts can sign in and accept organization invitations.",
          },
          403,
        );
      },
    },
  },
});
