import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BrandLogo } from "@/components/brand-logo";

type AccountRow = {
  id: string; email: string; emailVerified: number; plan: string; createdAt: string;
  workspaceUpdatedAt: string | null; activeSessions: number; organizationCount: number;
};
type OrganizationRow = {
  id: string; name: string; type: string; createdAt: string; ownerEmail: string;
  members: number; workspaceUpdatedAt: string | null;
};
type InvitationRow = { id: string; email: string; expires_at: number; created_at: string };
type Overview = {
  generatedAt: string;
  metrics: {
    totalAccounts: number; verifiedAccounts: number; unverifiedAccounts: number;
    privateWorkspaces: number; activeSessions: number; newAccountsLast7Days: number;
    totalOrganizations: number; pendingInvitations: number;
  };
  plans: { plan: string; count: number }[];
  accounts: AccountRow[];
  organizations: OrganizationRow[];
};
type SystemStatus = {
  accountRegistrationEnabled?: boolean; passwordLoginEnabled?: boolean;
  passwordResetEnabled?: boolean; emailLinksEnabled?: boolean;
  cloudWorkspaceEnabled?: boolean; billingEnabled?: boolean;
};
type View = "overview" | "accounts" | "organizations" | "invitations";

export const Route = createFileRoute("/black")({
  head: () => ({ meta: [{ title: "Black — Core control room" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: BlackDashboard,
});

function BlackDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<View>("overview");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteNotice, setInviteNotice] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true); setError("");
    try {
      const [overviewResponse, statusResponse, invitationResponse] = await Promise.all([
        fetch("/api/black/overview", { cache: "no-store" }),
        fetch("/api/system/status", { cache: "no-store" }),
        fetch("/api/black/invitations", { cache: "no-store" }),
      ]);
      const overview = await overviewResponse.json();
      if (!overviewResponse.ok) throw new Error(overview.error || "Black could not be loaded.");
      const invitationPayload = await invitationResponse.json();
      if (!invitationResponse.ok) throw new Error(invitationPayload.error || "Account invitations could not be loaded.");
      setData(overview);
      setInvitations(Array.isArray(invitationPayload.invitations) ? invitationPayload.invitations : []);
      if (statusResponse.ok) setSystem(await statusResponse.json());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Black could not be loaded.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const needle = query.trim().toLowerCase();
  const filteredAccounts = useMemo(() => (data?.accounts || []).filter((item) =>
    !needle || item.email.toLowerCase().includes(needle) || item.plan.toLowerCase().includes(needle)), [data, needle]);
  const filteredOrganizations = useMemo(() => (data?.organizations || []).filter((item) =>
    !needle || item.name.toLowerCase().includes(needle) || item.ownerEmail.toLowerCase().includes(needle) || item.type.toLowerCase().includes(needle)), [data, needle]);

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setInviteBusy(true); setInviteError(""); setInviteNotice(""); setInviteUrl("");
    try {
      const response = await fetch("/api/black/invitations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim().toLowerCase() }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Invitation could not be created.");
      setInviteEmail("");
      setInviteUrl(payload.inviteUrl || "");
      setInviteNotice(payload.emailSent ? "Invitation email sent. The link expires in seven days." : "Invitation created, but email delivery is not configured. Copy the secure link and share it privately.");
      await load();
    } catch (reason) {
      setInviteError(reason instanceof Error ? reason.message : "Invitation could not be created.");
    } finally { setInviteBusy(false); }
  }

  async function revokeInvitation(id: string) {
    if (!confirm("Revoke this invitation? Its link will stop working immediately.")) return;
    setInviteError(""); setInviteNotice("");
    try {
      const response = await fetch("/api/black/invitations", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId: id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Invitation could not be revoked.");
      setInviteNotice("Invitation revoked."); await load();
    } catch (reason) {
      setInviteError(reason instanceof Error ? reason.message : "Invitation could not be revoked.");
    }
  }

  async function copyInvite() {
    if (!inviteUrl) return;
    try { await navigator.clipboard.writeText(inviteUrl); setInviteNotice("Invitation link copied."); }
    catch { setInviteNotice("Copy was blocked by the browser. Select and copy the link manually."); }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/account");
  }

  const metrics = data ? [
    ["Accounts", data.metrics.totalAccounts, "Customer identities"],
    ["Verified", data.metrics.verifiedAccounts, "Email confirmed"],
    ["Organizations", data.metrics.totalOrganizations, "Personal and team workspaces"],
    ["Cloud workspaces", data.metrics.privateWorkspaces, "Organization data stores"],
    ["Active sessions", data.metrics.activeSessions, "Unexpired sessions"],
    ["Pending invitations", data.metrics.pendingInvitations, "Awaiting account activation"],
    ["New · 7 days", data.metrics.newAccountsLast7Days, "Recent registrations"],
    ["Unverified", data.metrics.unverifiedAccounts, "Requires attention"],
  ] as const : [];

  const nav: { id: View; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "accounts", label: "Accounts", count: data?.metrics.totalAccounts },
    { id: "organizations", label: "Organizations", count: data?.metrics.totalOrganizations },
    { id: "invitations", label: "Invitations", count: data?.metrics.pendingInvitations },
  ];

  return (
    <main className="min-h-dvh bg-[#F5F7FA] text-[#172033]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-[#E5EAF1] bg-white px-5 py-6 lg:flex">
        <a href="/" aria-label="Core home" className="px-2"><BrandLogo markSize={34} /></a>
        <div className="mt-12 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#8A95A8]">Platform</div>
        <nav className="mt-3 space-y-1" aria-label="Admin navigation">
          {nav.map((item) => <button key={item.id} onClick={() => setView(item.id)} aria-current={view === item.id ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${view === item.id ? "bg-[#EEF3FF] text-[#315FEA]" : "text-[#657187] hover:bg-[#F5F7FA]"}`}>
            <span>{item.id === "overview" ? "◫" : item.id === "accounts" ? "◎" : item.id === "organizations" ? "▦" : "✉"}</span>
            {item.label}{item.count !== undefined && <span className="ml-auto rounded-full bg-[#EEF1F6] px-2 py-0.5 text-[10px]">{item.count}</span>}
          </button>)}
        </nav>
        <div className="mt-auto rounded-2xl bg-[#F5F7FA] p-4">
          <div className="text-[10px] font-bold uppercase tracking-[.16em] text-[#8A95A8]">Restricted access</div>
          <p className="mt-2 text-xs leading-5 text-[#657187]">Owner-only platform operations. Customer workspace content is never displayed here.</p>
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

        <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10">
          <section className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[.2em] text-[#4267E8]">Core platform · Operations</div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-[38px]">Black<span className="ml-3 align-middle text-sm font-medium tracking-normal text-[#8A95A8]">Control room</span></h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#748096]">Manage onboarding and monitor customer accounts, organizations and platform readiness.</p>
            </div>
            {data && <div className="text-xs text-[#8994A6]">Updated {new Date(data.generatedAt).toLocaleString()}</div>}
          </section>

          <nav className="mt-7 flex gap-2 overflow-x-auto border-b border-[#E1E7EF] pb-3 lg:hidden" aria-label="Admin sections">
            {nav.map((item) => <button key={item.id} onClick={() => setView(item.id)} aria-current={view === item.id ? "page" : undefined}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${view === item.id ? "bg-[#EEF3FF] text-[#315FEA]" : "bg-white text-[#657187]"}`}>{item.label}{item.count !== undefined ? ` · ${item.count}` : ""}</button>)}
          </nav>

          {error ? <section role="alert" className="mt-8 rounded-2xl border border-[#E8CACA] bg-white p-7">
            <h2 className="font-semibold">Access or service unavailable</h2><p className="mt-2 text-sm text-[#748096]">{error}</p>
            <a href="/account?next=/black" className="mt-4 inline-flex text-sm font-semibold text-[#4267E8]">Sign in to the owner account →</a>
          </section> : !data ? <p className="mt-8 text-sm text-[#748096]">Loading platform data…</p> : (
            <>
              {view === "overview" && <>
                <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {metrics.map(([label, value, note]) => <article key={label} className="rounded-2xl border border-[#E6EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(20,35,60,.025)]">
                    <p className="text-xs font-medium text-[#7A8699]">{label}</p><p className="mt-3 text-[32px] font-semibold tracking-tight tabular-nums">{value.toLocaleString()}</p><p className="mt-1 text-[11px] text-[#9AA4B3]">{note}</p>
                  </article>)}
                </section>
                <section className="mt-6 grid gap-5 xl:grid-cols-[1fr_1fr]">
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                    <div className="flex items-center justify-between gap-4"><h2 className="text-sm font-semibold">Account distribution</h2><span className="text-[10px] font-semibold uppercase tracking-wider text-[#9AA4B3]">By plan</span></div>
                    {data.plans.length ? <div className="mt-5 space-y-4">{data.plans.map((plan) => {
                      const percent = Math.round((plan.count / Math.max(data.metrics.totalAccounts, 1)) * 100);
                      return <div key={plan.plan}><div className="flex items-center justify-between text-xs"><span className="font-medium capitalize text-[#4D5B70]">{plan.plan}</span><span className="tabular-nums text-[#7A8699]">{plan.count.toLocaleString()} · {percent}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF1F6]"><div className="h-full rounded-full bg-[#4267E8]" style={{ width: `${percent}%` }} /></div></div>;
                    })}</div> : <p className="mt-5 text-sm text-[#8A95A8]">No account records yet.</p>}
                  </article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                    <h2 className="text-sm font-semibold">Platform readiness</h2><div className="mt-4 divide-y divide-[#EDF0F4]">
                      {[
                        ["Private cloud workspaces", system?.cloudWorkspaceEnabled],
                        ["Password sign-in", system?.passwordLoginEnabled],
                        ["Email verification & recovery", system?.emailLinksEnabled],
                        ["Invitation-only onboarding", Boolean(system?.passwordLoginEnabled)],
                        ["Public registration", system?.accountRegistrationEnabled],
                        ["Paid billing", system?.billingEnabled],
                      ].map(([label, ready]) => <div key={String(label)} className="flex items-center justify-between gap-3 py-3"><span className="text-xs text-[#657187]">{label}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${ready ? "bg-[#E8F6EF] text-[#237A4B]" : "bg-[#F1F3F6] text-[#7D899C]"}`}>{ready ? "Enabled" : "Disabled"}</span></div>)}
                    </div>
                    <p className="mt-3 text-[11px] leading-5 text-[#9AA4B3]">Public registration remains closed. Only owner-issued, email-bound invitations can create new accounts.</p>
                  </article>
                </section>
                <section className="mt-6 rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-semibold">Recent accounts</h2><p className="mt-1 text-xs text-[#8A95A8]">Latest customer accounts. Workspace content is never exposed.</p></div><button onClick={() => setView("accounts")} className="text-xs font-semibold text-[#4267E8]">View accounts →</button></div>
                  <AccountTable accounts={data.accounts.slice(0, 6)} />
                </section>
              </>}

              {view === "accounts" && <section className="mt-8 rounded-2xl border border-[#E6EAF0] bg-white p-6">
                <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-semibold">Customer accounts</h2><p className="mt-1 text-xs text-[#8A95A8]">Account status, plan and workspace activity. No customer content is shown.</p></div>
                  <SearchInput value={query} onChange={setQuery} placeholder="Search email or plan…" /></div>
                <div className="mt-5"><AccountTable accounts={filteredAccounts} /></div>
                <p className="mt-4 text-[11px] text-[#9AA4B3]">Showing the 100 most recently created accounts.</p>
              </section>}

              {view === "organizations" && <section className="mt-8 rounded-2xl border border-[#E6EAF0] bg-white p-6">
                <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-semibold">Organizations</h2><p className="mt-1 text-xs text-[#8A95A8]">Workspace directory and membership counts. Private records remain inaccessible.</p></div>
                  <SearchInput value={query} onChange={setQuery} placeholder="Search organization or owner…" /></div>
                <div className="mt-5"><OrganizationTable organizations={filteredOrganizations} /></div>
                <p className="mt-4 text-[11px] text-[#9AA4B3]">Showing the 100 most recently created organizations.</p>
              </section>}

              {view === "invitations" && <section className="mt-8 grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
                <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <h2 className="text-lg font-semibold">Invite a new account</h2>
                  <p className="mt-2 text-sm leading-6 text-[#748096]">Send a private, single-use invitation. The recipient creates their own password and personal workspace. No public registration is opened.</p>
                  <form onSubmit={createInvitation} className="mt-5 space-y-3">
                    <label className="block text-xs font-semibold text-[#657187]">Email address
                      <input required type="email" maxLength={254} value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="person@company.com" className="mt-2 w-full rounded-xl border border-[#DCE3EC] bg-[#FAFBFD] px-4 py-3 text-sm outline-none focus:border-[#4267E8]" />
                    </label>
                    <button disabled={inviteBusy || !inviteEmail.trim()} className="w-full rounded-xl bg-[#315FEA] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{inviteBusy ? "Sending invitation…" : "Send account invitation"}</button>
                  </form>
                  {inviteError && <p role="alert" className="mt-4 rounded-xl bg-[#FFF1F1] p-3 text-xs text-[#9F3131]">{inviteError}</p>}
                  {inviteNotice && <p role="status" className="mt-4 rounded-xl bg-[#F0F6FF] p-3 text-xs leading-5 text-[#315FEA]">{inviteNotice}</p>}
                  {inviteUrl && <div className="mt-4 rounded-xl border border-[#DCE3EC] p-3"><label className="block text-[11px] font-semibold text-[#657187]">Private invitation link</label><input readOnly value={inviteUrl} className="mt-2 w-full min-w-0 rounded-lg bg-[#F5F7FA] px-3 py-2 text-xs" /><button onClick={() => void copyInvite()} className="mt-2 rounded-lg border border-[#DCE3EC] px-3 py-2 text-xs font-semibold">Copy link</button></div>}
                  <p className="mt-5 text-[11px] leading-5 text-[#9AA4B3]">Invitations expire after seven days. They are bound to the invited email, single-use and revocable. Never forward an invitation link to another person.</p>
                </article>
                <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Pending invitations</h2><p className="mt-1 text-xs text-[#8A95A8]">Unaccepted account invitations.</p></div><span className="rounded-full bg-[#F1F3F6] px-3 py-1 text-xs font-semibold">{invitations.length}</span></div>
                  {invitations.length ? <div className="mt-5 divide-y divide-[#EDF0F4]">{invitations.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="text-sm font-semibold text-[#40516B]">{item.email}</p><p className="mt-1 text-[11px] text-[#8A95A8]">Expires {new Date(item.expires_at * 1000).toLocaleString()}</p></div><button onClick={() => void revokeInvitation(item.id)} className="rounded-lg border border-[#E6D7D7] px-3 py-2 text-xs font-semibold text-[#A34B4B]">Revoke</button></div>)}</div> : <p className="mt-8 rounded-xl bg-[#F5F7FA] p-5 text-sm text-[#8A95A8]">No pending invitations.</p>}
                </article>
              </section>}
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="block w-full sm:w-[300px]"><span className="sr-only">Search</span><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-[#DCE3EC] bg-[#FAFBFD] px-4 py-2.5 text-sm outline-none focus:border-[#4267E8]" /></label>;
}

function AccountTable({ accounts }: { accounts: AccountRow[] }) {
  if (!accounts.length) return <p className="py-8 text-center text-sm text-[#8A95A8]">No accounts to display.</p>;
  return <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[820px] border-collapse text-left">
    <thead><tr className="border-b border-[#EDF0F4] text-[10px] font-bold uppercase tracking-[.12em] text-[#9AA4B3]"><th className="py-3 pr-4">Account</th><th className="py-3 pr-4">Verification</th><th className="py-3 pr-4">Plan</th><th className="py-3 pr-4">Organizations</th><th className="py-3 pr-4">Sessions</th><th className="py-3 pr-4">Workspace updated</th><th className="py-3">Created</th></tr></thead>
    <tbody>{accounts.map((account) => <tr key={account.id} className="border-b border-[#F0F2F6] last:border-0"><td className="py-4 pr-4 text-xs font-semibold text-[#3F4C61]">{account.email}</td><td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${account.emailVerified ? "bg-[#E8F6EF] text-[#237A4B]" : "bg-[#FFF4E5] text-[#A96A13]"}`}>{account.emailVerified ? "Verified" : "Pending"}</span></td><td className="py-4 pr-4 text-xs capitalize text-[#657187]">{account.plan}</td><td className="py-4 pr-4 text-xs tabular-nums text-[#657187]">{account.organizationCount}</td><td className="py-4 pr-4 text-xs tabular-nums text-[#657187]">{account.activeSessions}</td><td className="py-4 pr-4 text-xs text-[#657187]">{account.workspaceUpdatedAt ? new Date(account.workspaceUpdatedAt + "Z").toLocaleString() : "—"}</td><td className="py-4 text-xs text-[#657187]">{new Date(account.createdAt + "Z").toLocaleDateString()}</td></tr>)}</tbody>
  </table></div>;
}

function OrganizationTable({ organizations }: { organizations: OrganizationRow[] }) {
  if (!organizations.length) return <p className="py-8 text-center text-sm text-[#8A95A8]">No organizations to display.</p>;
  return <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-left">
    <thead><tr className="border-b border-[#EDF0F4] text-[10px] font-bold uppercase tracking-[.12em] text-[#9AA4B3]"><th className="py-3 pr-4">Organization</th><th className="py-3 pr-4">Type</th><th className="py-3 pr-4">Owner</th><th className="py-3 pr-4">Members</th><th className="py-3 pr-4">Workspace updated</th><th className="py-3">Created</th></tr></thead>
    <tbody>{organizations.map((item) => <tr key={item.id} className="border-b border-[#F0F2F6] last:border-0"><td className="py-4 pr-4 text-xs font-semibold text-[#3F4C61]">{item.name}</td><td className="py-4 pr-4 text-xs capitalize text-[#657187]">{item.type.replace("-", " ")}</td><td className="py-4 pr-4 text-xs text-[#657187]">{item.ownerEmail}</td><td className="py-4 pr-4 text-xs tabular-nums text-[#657187]">{item.members}</td><td className="py-4 pr-4 text-xs text-[#657187]">{item.workspaceUpdatedAt ? new Date(item.workspaceUpdatedAt + "Z").toLocaleString() : "—"}</td><td className="py-4 text-xs text-[#657187]">{new Date(item.createdAt + "Z").toLocaleDateString()}</td></tr>)}</tbody>
  </table></div>;
}
