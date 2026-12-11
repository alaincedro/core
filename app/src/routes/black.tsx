import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type Overview = {
  generatedAt: string;
  metrics: {
    totalAccounts: number;
    verifiedAccounts: number;
    privateWorkspaces: number;
    activeSessions: number;
    newAccountsLast7Days: number;
  };
  plans: { plan: string; count: number }[];
};

export const Route = createFileRoute("/black" as never)({
  head: () => ({ meta: [{ title: "Black — Core control room" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: BlackDashboard,
});

function BlackDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/black/overview", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Black could not be loaded.");
      setData(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Black could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const cards = data ? [
    ["Total accounts", data.metrics.totalAccounts],
    ["Verified accounts", data.metrics.verifiedAccounts],
    ["Private workspaces", data.metrics.privateWorkspaces],
    ["Active sessions", data.metrics.activeSessions],
    ["New accounts · 7 days", data.metrics.newAccountsLast7Days],
  ] as const : [];

  return (
    <main className="min-h-dvh bg-[#F4F7FB] px-5 py-8 text-[#1B2A41] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <a href="/" aria-label="Core home"><BrandLogo markSize={36} /></a>
          <div className="flex items-center gap-3">
            <span className="rounded-full border border-[#DCE4EF] bg-white px-3 py-2 text-xs font-semibold tracking-wide">PRIVATE CONTROL ROOM</span>
            <button onClick={() => void load()} disabled={loading} className="fos-secondary-button rounded-full px-4 py-2 text-sm disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
          </div>
        </header>
        <section className="mt-12">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#4968E8]">Core platform</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Black</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#62738B]">A private overview of account activity and platform health.</p>
        </section>
        {error ? (
          <div role="alert" className="mt-8 rounded-2xl border border-[#E5B9B9] bg-white p-6">
            <h2 className="font-semibold">Access or service unavailable</h2>
            <p className="mt-2 text-sm text-[#62738B]">{error}</p>
            <a href="/account?next=/black" className="mt-4 inline-flex text-sm font-semibold text-[#4968E8]">Sign in to Core →</a>
          </div>
        ) : data ? (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map(([label, value]) => (
                <article key={label} className="fos-card rounded-2xl p-6">
                  <p className="text-sm text-[#62738B]">{label}</p>
                  <p className="mt-3 text-3xl font-semibold tabular-nums">{value.toLocaleString()}</p>
                </article>
              ))}
            </div>
            <section className="fos-card mt-6 rounded-2xl p-6">
              <h2 className="text-lg font-semibold">Account plans</h2>
              {data.plans.length ? <ul className="mt-4 divide-y divide-[#E5EAF2]">{data.plans.map((plan) => <li key={plan.plan} className="flex justify-between py-3 text-sm"><span className="capitalize">{plan.plan}</span><strong>{plan.count.toLocaleString()}</strong></li>)}</ul> : <p className="mt-3 text-sm text-[#62738B]">No account records yet.</p>}
            </section>
            <p className="mt-5 text-xs text-[#8492A6]">Updated {new Date(data.generatedAt).toLocaleString()}</p>
          </>
        ) : <div className="fos-card mt-8 rounded-2xl p-8 text-sm text-[#62738B]">Loading platform overview…</div>}
      </div>
    </main>
  );
}
