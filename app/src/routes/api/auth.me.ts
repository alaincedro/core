import { createFileRoute } from "@tanstack/react-router";
import { currentUser, json } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/me")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const user = await currentUser(request);
          if (!user) return json({ user: null }, 401);
          return json({ user });
        } catch {
          return json({ error: "Account service temporarily unavailable." }, 503);
        }
      },
    },
  },
});
