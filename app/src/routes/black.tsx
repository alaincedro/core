import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";

type AccountRow = {
  id: string;
  email: string;
  emailVerified: number;
  plan: string;
  createdAt: string;
  workspaceUpdatedAt: string | null;
  activeSessions: number;
};
type Overview = {
  generatedAt: string;
  metrics: {
    totalAccounts: number;
    verifiedAccounts: number;
    unverifiedAccounts: number;
    privateWorkspaces: number;
    activeSessions: number;
    newAccountsLast7Days: number;
  };
  plans: { plan: string; count: number }[];
  accounts: AccountRow[];
};
type SystemStatus = {
  accountRegistrationEnabled?: boolean;
  passwordLoginEnabled?: boolean;
  passwordResetEnabled?: boolean;
  emailLinksEnabled?: boolean;
  cloudWorkspaceEnabled?: boolean;
  billingEnabled?: boolean;
  monthlyPlanEnabled?: boolean;
  yearlyPlanEnabled?: boolean;
};

export const Route = createFileRoute("/black")({
  head: () => ({
    meta: [
      { title: "Black — Core control room" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: BlackDashboard,
});

function BlackDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"overview" | "accounts">("overview");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [overviewResponse, statusResponse] = await Promise.all([
        fetch("/api/black/overview", { cache: "no-store" }),
        fetch("/api/system/status", { cache: "no-store" }),
      ]);
      const payload = await overviewResponse.json();
      if (!overviewResponse.ok) throw new Error(payload.error || "Black could not be loaded.");
      setData(payload);
      if (statusResponse.ok) setSystem(await statusResponse.json());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Black could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filteredAccounts = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!data) return [];
    return data.accounts.filter((account) =>
      !needle || account.email.toLowerCase().includes(needle) || account.plan.toLowerCase().includes(needle),
    );
  }, [data, query]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/account");
  }

  const metricCards = data ? [
    { label: "Total accounts", value: data.metrics.totalAccounts, note: "Customer identities" },
    { label: "Verified", value: data.metrics.verifiedAccounts, note: "Email confirmed" },
    { label: "Awaiting verification", value: data.metrics.unverifiedAccounts, note: "Not yet activated" },
    { label: "Private workspaces", value: data.metrics.privateWorkspaces, note: "Saved cloud workspaces" },
    { label: "Active sessions", value: data.metrics.activeSessions, note: "Unexpired sessions" },
    { label: "New · 7 days", value: data.metrics.newAccountsLast7Days, note: "Recent registrations" },
  ] : [];

  return (
    <main className="min-h-dvh bg-[#F5F7FA] text-[#172033]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-[#E5EAF1] bg-white px-5 py-6 lg:flex">
        <a href="/" aria-label="Core home" className="px-2"><BrandLogo markSize={34} /></a>
        <div className="mt-12 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#8A95A8]">Workspace</div>
        <button onClick={() => setView("overview")} className={`mt-3 flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${view === "overview" ? "bg-[#EEF3FF] text-[#315FEA]" : "text-[#657187] hover:bg-[#F5F7FA]"}`}>
          <span className="text-base">◫</span> Overview
        </button>
        <button onClick={() => setView("accounts")} className={`mt-1 flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${view === "accounts" ? "bg-[#EEF3FF] text-[#315FEA]" : "text-[#657187] hover:bg-[#F5F7FA]"}`}>
          <span className="text-base">◎</span> Accounts
          {data && <span className="ml-auto rounded-full bg-[#EEF1F6] px-2 py-0.5 text-[10px]">{data.metrics.totalAccounts}</span>}
        </button>
        <div className="mt-auto rounded-2xl bg-[#F5F7FA] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#8A95A8]">Private access</div>
          <p className="mt-2 text-xs leading-5 text-[#657187]">Owner-only platform operations. Customer workspaces are never exposed here.</p>
        </div>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-10 flex min-h-[72px] items-center justify-between border-b border-[#E5EAF1] bg-white/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3 lg:hidden"><BrandLogo markSize={30} /><span className="text-xs font-bold tracking-wide text-[#657187]">BLACK</span></div>
          <div className="hidden text-sm text-[#657187] lg:block">Core <span className="px-2 text-[#C2CAD6]">/</span> Private control room</div>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden rounded-full border border-[#DCE5F3] bg-[#F8FAFD] px-3 py-2 text-[10px] font-bold tracking-[.12em] text-[#52627C] sm:inline-flex">OWNER CONSOLE</span>
            <button onClick={() => void load()} disabled={loading} className="rounded-full border border-[#DCE5F3] bg-white px-4 py-2 text-xs font-semibold text-[#40516B] hover:bg-[#F7F9FC] disabled:opacity-50">{loading ? "Refreshing…" : "Refresh"}</button>
            <button onClick={() => void signOut()} className="rounded-full bg-[#172033] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2C3B56]">Sign out</button>
          </div>
        </header>

        <div className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 sm:py-10">
          <section className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[.2em] text-[#4267E8]">Core platform · Operations</div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">Black<span className="ml-3 align-middle text-sm font-medium tracking-normal text-[#8A95A8]">Control room</span></h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#748096]">A live view of customer accounts, workspace adoption and platform readiness.</p>
            </div>
            {data && <div className="text-xs text-[#8994A6]">Updated {new Date(data.generatedAt).toLocaleString()}</div>}
          </section>

          {error ? (
            <section role="alert" className="mt-8 rounded-2xl border border-[#E8CACA] bg-white p-7">
              <h2 className="font-semibold">Access or service unavailable</h2>
              <p className="mt-2 text-sm text-[#748096]">{error}</p>
              <a href="/account?next=/black" className="mt-4 inline-flex text-sm font-semibold text-[#4267E8]">Sign in to the owner account →</a>
            </section>
          ) : (
            <>
              <nav className="mt-8 flex gap-6 border-b border-[#E1E7EF] lg:hidden">
                <button onClick={() => setView("overview")} className={`border-b-2 px-1 pb-3 text-sm font-semibold ${view === "overview" ? "border-[#4267E8] text-[#315FEA]" : "border-transparent text-[#7D899C]"}`}>Overview</button>
                <button onClick={() => setView("accounts")} className={`border-b-2 px-1 pb-3 text-sm font-semibold ${view === "accounts" ? "border-[#4267E8] text-[#315FEA]" : "border-transparent text-[#7D899C]"}`}>Accounts</button>
              </nav>

              {view === "overview" ? (
                <>
                  <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {metricCards.map((card) => (
                      <article key={card.label} className="rounded-2xl border border-[#E6EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(20,35,60,.025)]">
                        <p className="text-xs font-medium text-[#7A8699]">{card.label}</p>
                        <p className="mt-3 text-[32px] font-semibold tracking-tight tabular-nums">{loading && !data ? "—" : card.value.toLocaleString()}</p>
                        <p className="mt-1 text-[11px] text-[#9AA4B3]">{card.note}</p>
                      </article>
                    ))}
                  </section>

                  <section className="mt-6 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
                    <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                      <div className="flex items-center justify-between gap-4"><h2 className="text-sm font-semibold">Account distribution</h2><span className="text-[10px] font-semibold uppercase tracking-wider text-[#9AA4B3]">By plan</span></div>
                      {data?.plans.length ? <div className="mt-5 space-y-4">{data.plans.map((plan) => {
                        const total = Math.max(data.metrics.totalAccounts, 1);
                        const percent = Math.round((plan.count / total) * 100);
                        return <div key={plan.plan}><div className="flex items-center justify-between text-xs"><span className="font-medium capitalize text-[#4D5B70]">{plan.plan}</span><span className="tabular-nums text-[#7A8699]">{plan.count.toLocaleString()} · {percent}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF1F6]"><div className="h-full rounded-full bg-[#4267E8]" style={{ width: `${percent}%` }} /></div></div>;
                      })}</div> : <p className="mt-5 text-sm text-[#8A95A8]">No account records yet.</p>}
                    </article>
                    <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                      <h2 className="text-sm font-semibold">Platform readiness</h2>
                      <div className="mt-4 divide-y divide-[#EDF0F4]">
                        {[
                          ["Account storage", system?.cloudWorkspaceEnabled],
                          ["Password sign-in", system?.passwordLoginEnabled],
                          ["Email verification & recovery", system?.emailLinksEnabled],
                          ["New account registration", system?.accountRegistrationEnabled],
                          ["Paid billing", system?.billingEnabled],
                        ].map(([label, ready]) => <div key={String(label)} className="flex items-center justify-between gap-3 py-3"><span className="text-xs text-[#657187]">{label}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${ready ? "bg-[#E8F6EF] text-[#237A4B]" : "bg-[#F1F3F6] text-[#7D899C]"}`}>{ready ? "Ready" : "Not configured"}</span></div>)}
                      </div>
                    </article>
                  </section>
                  <section className="mt-6 rounded-2xl border border-[#E6EAF0] bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Recent accounts</h2><p className="mt-1 text-xs text-[#8A95A8]">Latest 50 customer accounts. Workspace content is not shown.</p></div><button onClick={() => setView("accounts")} className="text-xs font-semibold text-[#4267E8]">View all accounts →</button></div>
                    <AccountTable accounts={(data?.accounts || []).slice(0, 6)} />
                  </section>
                </>
              ) : (
                <section className="mt-8 rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div><h2 className="text-lg font-semibold">Customer accounts</h2><p className="mt-1 text-xs text-[#8A95A8]">Account status and workspace activity. Private customer content remains protected.</p></div>
                    <label className="block w-full sm:w-[280px]"><span className="sr-only">Search accounts</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search email or plan…" className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAFBFD] px-4 py-2.5 text-sm outline-none focus:border-[#4267E8]" /></label>
                  </div>
                  <div className="mt-5"><AccountTable accounts={filteredAccounts} /></div>
                  <p className="mt-4 text-[11px] text-[#9AA4B3]">Showing up to 50 most recently created accounts.</p>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function AccountTable({ accounts }: { accounts: AccountRow[] }) {
  if (!accounts.length) return <p className="py-8 text-center text-sm text-[#8A95A8]">No accounts to display.</p>;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead><tr className="border-b border-[#EDF0F4] text-[10px] font-bold uppercase tracking-[.12em] text-[#9AA4B3]"><th className="py-3 pr-4">Account</th><th className="py-3 pr-4">Verification</th><th className="py-3 pr-4">Plan</th><th className="py-3 pr-4">Sessions</th><th className="py-3 pr-4">Workspace updated</th><th className="py-3">Created</th></tr></thead>
        <tbody>{accounts.map((account) => <tr key={account.id} className="border-b border-[#F0F2F6] last:border-0"><td className="py-4 pr-4 text-xs font-semibold text-[#3F4C61]">{account.email}</td><td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${account.emailVerified ? "bg-[#E8F6EF] text-[#237A4B]" : "bg-[#FFF4E5] text-[#A96A13]"}`}>{account.emailVerified ? "Verified" : "Pending"}</span></td><td className="py-4 pr-4 text-xs capitalize text-[#657187]">{account.plan}</td><td className="py-4 pr-4 text-xs tabular-nums text-[#657187]">{account.activeSessions}</td><td className="py-4 pr-4 text-xs text-[#657187]">{account.workspaceUpdatedAt ? new Date(account.workspaceUpdatedAt + "Z").toLocaleString() : "—"}</td><td className="py-4 text-xs text-[#657187]">{new Date(account.createdAt + "Z").toLocaleDateString()}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
