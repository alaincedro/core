import { createFileRoute } from "@tanstack/react-router";
import { json } from "@/lib/accounts.server";

export const Route = createFileRoute("/api/auth/demo-login")({
  server: { handlers: { POST: async () => json({ error: "Shared demo credentials have been retired. Create your own account to continue." }, 410) } },
});
