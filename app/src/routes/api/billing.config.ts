import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/bindings.server";

export const Route = createFileRoute("/api/billing/config")({
  server: {
    handlers: {
      GET: async () => {
        const env = bindings() as ReturnType<typeof bindings> & {
          PADDLE_CLIENT_SIDE_TOKEN?: string;
          PADDLE_ENV?: string;
        };
        const environment = env.PADDLE_ENV === "live" ? "live" : "sandbox";
        return Response.json(
          {
            configured: Boolean(
              env.PADDLE_CLIENT_SIDE_TOKEN && ["live", "sandbox"].includes(env.PADDLE_ENV || ""),
            ),
            token: env.PADDLE_CLIENT_SIDE_TOKEN || null,
            environment,
          },
          { headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});
