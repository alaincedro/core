import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

// @ts-expect-error This file route is registered when the route tree is generated during build.
export const Route = createFileRoute("/accept-invitation")({
  head: () => ({ meta: [{ title: "Accept invitation — Core" }] }),
  component: AcceptInvitation,
});

function AcceptInvitation() {
  const [message, setMessage] = useState("Checking your invitation…");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const token = new URLSearchParams(window.location.search).get("token") || "";
    if (!token) {
      setError("This invitation link is incomplete. Ask the organization owner to send a new one.");
      return;
    }
    async function accept() {
      try {
        const response = await fetch("/api/organizations/invitations/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const result = await response.json();
        if (response.status === 401) {
          const next = `${window.location.pathname}${window.location.search}`;
          window.location.replace(`/account?next=${encodeURIComponent(next)}`);
          return;
        }
        if (!response.ok) throw new Error(result.error || "Invitation could not be accepted.");
        const accountResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const accountPayload = accountResponse.ok ? await accountResponse.json() : null;
        if (accountPayload?.user?.id && result.organization?.id) {
          localStorage.setItem(`core-active-organization:${accountPayload.user.id}`, result.organization.id);
        }
        if (active) setMessage(`You have joined ${result.organization?.name || "the organization"}. Opening your workspace…`);
        window.location.replace("/app");
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Invitation could not be accepted.");
      }
    }
    void accept();
    return () => { active = false; };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FB] px-5 py-12 text-[#1B2A41]">
      <section className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#4968E8]">Core</p>
        <h1 className="mt-4 text-2xl font-semibold">Organization invitation</h1>
        {error ? (
          <>
            <p role="alert" className="mt-3 text-sm leading-6 text-[#9F3131]">{error}</p>
            <a href="/app" className="mt-6 inline-flex rounded-xl bg-[#4968E8] px-4 py-3 text-sm font-semibold text-white">Open Core</a>
          </>
        ) : (
          <p aria-live="polite" className="mt-3 text-sm leading-6 text-[#62738B]">{message}</p>
        )}
      </section>
    </main>
  );
}
