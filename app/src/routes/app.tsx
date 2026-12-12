import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "Core — Workspace" },
      {
        name: "description",
        content: "A connected workspace for managing clients, proposals, projects, tasks, teams and business operations.",
      },
    ],
  }),
});
