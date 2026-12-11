import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";
import { currentUser, json } from "@/lib/accounts.server";

type BlackEnv = { BLACK_OWNER_EMAIL?: string };

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ user: null }, 401);
          const ownerEmail = (bindings() as ReturnType<typeof bindings> & BlackEnv)
            .BLACK_OWNER_EMAIL?.trim().toLowerCase();
          return json({
            user: {
              ...user,
              isAdmin: Boolean(ownerEmail && user.email_verified === 1 && user.email.toLowerCase() === ownerEmail),
            },
          });
        } catch {
          return json({ error: "Account service temporarily unavailable." }, 503);
        }
      },
    },
  },
});
