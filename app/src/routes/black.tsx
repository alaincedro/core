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
    totalOrganizations: number; pendingInvitations: number | null;
  };
  plans: { plan: string; count: number }[];
  accounts: AccountRow[];
  organizations: OrganizationRow[];
};
type SystemStatus = {
  accountRegistrationEnabled?: boolean; passwordLoginEnabled?: boolean;
  passwordResetEnabled?: boolean; emailLinksEnabled?: boolean;
  cloudWorkspaceEnabled?: boolean; billingEnabled?: boolean; invitationOnlyAccountCreationEnabled?: boolean;
};
type View = "overview" | "accounts" | "organizations" | "invitations" | "product" | "guide" | "operations";

const productGroups = [
  { name: "Customer relationships", description: "The customer and sales record system.", features: [
    { name: "Lead pipeline", detail: "Track prospects, value, status, ownership and follow-up dates.", state: "Live", area: "Leads" },
    { name: "Client CRM", detail: "Maintain canonical people and company records with linked history.", state: "Live", area: "Clients" },
    { name: "Proposals and quotations", detail: "Build offers, itemized pricing, share review links and record client decisions.", state: "Live", area: "Documents" },
    { name: "Client activity timeline", detail: "See linked leads, proposals, projects, tasks, milestones, time, scope changes, payments and orders.", state: "Live", area: "Clients" },
  ]},
  { name: "Project delivery", description: "Plan, assign and review committed work.", features: [
    { name: "Projects and budgets", detail: "Track delivery status, project value, due dates, scope and outstanding balance.", state: "Live", area: "Projects" },
    { name: "Tasks and team ownership", detail: "Assign work, set priorities, due dates, dependencies and recurrence.", state: "Live", area: "Tasks" },
    { name: "Milestones and time tracking", detail: "Track delivery milestones, work sessions and labour cost estimates.", state: "Live", area: "Projects" },
    { name: "Scope control", detail: "Record additional requests, fees and approval evidence.", state: "Live", area: "More tools" },
  ]},
  { name: "Business visibility", description: "Understand pricing, receipts, costs and estimates.", features: [
    { name: "Pricing tools", detail: "Calculate pricing floors and project estimates from user-entered assumptions.", state: "Live", area: "More tools" },
    { name: "Payments and expenses", detail: "Record receipts and costs and trace them to projects.", state: "Live", area: "Money" },
    { name: "Project contribution", detail: "Review derived estimates; not a replacement for accounting.", state: "Limited", area: "Money" },
    { name: "CSV exports and management overview", detail: "Review operational records and export supported workspace data.", state: "Live", area: "More tools" },
  ]},
  { name: "Commerce", description: "Manage products, storefront requests and fulfilment.", features: [
    { name: "Product catalogue", detail: "Create and maintain product records and publication status.", state: "Live", area: "Commerce" },
    { name: "Public storefront and order requests", detail: "Let customers view published products and submit order requests.", state: "Live", area: "Commerce" },
    { name: "Manual payment confirmation and fulfilment", detail: "Authorized workspace users confirm payment references and manage order fulfilment.", state: "Limited", area: "Commerce" },
    { name: "Private product files", detail: "The code and migration exist, but the production Worker does not yet have its R2 STORAGE binding. Uploads remain unavailable until storage is provisioned and verified.", state: "Release candidate", area: "Commerce" },
    { name: "Automated card and mobile-money checkout", detail: "Requires approved merchant setup, signed webhooks, refunds and reconciliation.", state: "Planned", area: "Commerce" },
  ]},
  { name: "Website intake and integrations", description: "Bring website enquiries into the same customer workflow.", features: [
    { name: "Website Connect inbox and hosted form", detail: "Production deployment verified: domain verification, public submissions and a shared enquiry inbox.", state: "Live", area: "Website Connect" },
    { name: "Server-to-server API credentials", detail: "Production endpoint deployed with scoped one-time-visible keys, hash-only storage and revocation.", state: "Live", area: "Website Connect" },
    { name: "WordPress adapter", detail: "Server-side contact form plugin using the same Core submission API.", state: "Release candidate", area: "Integrations" },
    { name: "Additional CMS and webhook adapters", detail: "Extend through the canonical submission model after the first release is stable.", state: "Planned", area: "Integrations" },
  ]},
  { name: "Workspace and platform", description: "Identity, collaboration and platform operations.", features: [
    { name: "Personal and organization workspaces", detail: "Separate workspaces with organization membership and roles.", state: "Live", area: "Workspace settings" },
    { name: "Organization and account invitations", detail: "Invite members and manage secure account onboarding.", state: "Live", area: "Workspace settings" },
    { name: "My Day, notifications and global search", detail: "Find the next action and navigate workspace records.", state: "Limited", area: "My Day" },
    { name: "Black owner control room", detail: "Manage account and organization metadata, invitations, product inventory and platform guide.", state: "Live", area: "Black" },
    { name: "Subscription billing", detail: "Provider integration is not considered operational until merchant and payment acceptance gates pass.", state: "Planned", area: "Account" },
    { name: "Account registration and email verification", detail: "Public account creation provisions a personal workspace and requires verified email; delivery depends on configured email infrastructure.", state: "Limited", area: "Account" },
    { name: "Workspace backup and recovery", detail: "Recovery and restore procedures protect workspace data; production restore operations must follow the documented recovery process.", state: "Live", area: "Platform operations" },
    { name: "Conflict-safe workspace saves", detail: "Version-checked writes prevent stale edits from silently overwriting newer workspace changes.", state: "Live", area: "Workspace data" },
    { name: "Workspace data export", detail: "Supported workspace records can be exported to CSV for reporting and portability.", state: "Live", area: "More tools" },
  ]},
] as const;

export const Route = createFileRoute("/black")({
  head: () => ({ meta: [{ title: "Black — Core control room" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: BlackDashboard,
});

function BlackDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [invitationLoadError, setInvitationLoadError] = useState("");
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
    setLoading(true); setError(""); setInvitationLoadError("");
    try {
      const [overviewResponse, statusResponse] = await Promise.all([
        fetch("/api/black/overview", { cache: "no-store", credentials: "same-origin" }),
        fetch("/api/system/status", { cache: "no-store", credentials: "same-origin" }),
      ]);
      const overview = await overviewResponse.json().catch(() => ({}));
      if (!overviewResponse.ok) {
        if ([401, 403, 404].includes(overviewResponse.status)) {
          throw new Error("Black owner access was not recognized. Sign in with the verified platform-owner account, then refresh this page.");
        }
        throw new Error(overview.error || `Platform data could not be loaded (HTTP ${overviewResponse.status}). Try again shortly.`);
      }
      setData(overview);
      if (statusResponse.ok) setSystem(await statusResponse.json().catch(() => null));

      // Invitation management is an optional panel. Its failure must not take
      // down the entire owner control room or hide the product inventory/guide.
      try {
        const invitationResponse = await fetch("/api/black/invitations", { cache: "no-store", credentials: "same-origin" });
        const invitationPayload = await invitationResponse.json().catch(() => ({}));
        if (!invitationResponse.ok) {
          if ([401, 403, 404].includes(invitationResponse.status)) {
            throw new Error("Invitation management did not authorize this owner session.");
          }
          throw new Error(invitationPayload.error || `Invitations could not be loaded (HTTP ${invitationResponse.status}).`);
        }
        setInvitations(Array.isArray(invitationPayload.invitations) ? invitationPayload.invitations : []);
      } catch (reason) {
        setInvitationLoadError(reason instanceof Error ? reason.message : "Invitations could not be loaded.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Black could not be loaded. Try refreshing.");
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
    { id: "invitations", label: "Invitations", count: data?.metrics.pendingInvitations ?? undefined },
    { id: "product", label: "Product inventory" },
    { id: "guide", label: "Platform guide" },
    { id: "operations", label: "Operations & releases" },
  ];

  return (
    <main className="min-h-dvh bg-[#F5F7FA] text-[#172033]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[248px] flex-col border-r border-[#E5EAF1] bg-white px-5 py-6 lg:flex">
        <a href="/" aria-label="Core home" className="px-2"><BrandLogo markSize={34} /></a>
        <div className="mt-12 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#8A95A8]">Platform</div>
        <nav className="mt-3 space-y-1" aria-label="Admin navigation">
          {nav.map((item) => <button key={item.id} onClick={() => setView(item.id)} aria-current={view === item.id ? "page" : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold ${view === item.id ? "bg-[#EEF3FF] text-[#315FEA]" : "text-[#657187] hover:bg-[#F5F7FA]"}`}>
            <span>{item.id === "overview" ? "◫" : item.id === "accounts" ? "◎" : item.id === "organizations" ? "▦" : item.id === "invitations" ? "✉" : item.id === "product" ? "◈" : "▤"}</span>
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
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#748096]">Manage platform operations, track every capability, and keep the product roadmap and operating guide in one place.</p>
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
                {data.metrics.pendingInvitations === null && <p role="status" className="mt-6 rounded-xl border border-[#F0D9B8] bg-[#FFF9F0] p-4 text-xs leading-5 text-[#8A5A1F]">Invitation totals are temporarily unavailable. Account, organization, product and guide data are still available; open Invitations to inspect its own service status.</p>}
                <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {metrics.map(([label, value, note]) => <article key={label} className="rounded-2xl border border-[#E6EAF0] bg-white p-5 shadow-[0_2px_10px_rgba(20,35,60,.025)]">
                    <p className="text-xs font-medium text-[#7A8699]">{label}</p><p className="mt-3 text-[32px] font-semibold tracking-tight tabular-nums">{typeof value === "number" ? value.toLocaleString() : "Unavailable"}</p><p className="mt-1 text-[11px] text-[#9AA4B3]">{note}</p>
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
                        ["Invitation-only onboarding", system?.invitationOnlyAccountCreationEnabled],
                        ["Public registration", system?.accountRegistrationEnabled],
                        ["Paid billing", system?.billingEnabled],
                      ].map(([label, ready]) => <div key={String(label)} className="flex items-center justify-between gap-3 py-3"><span className="text-xs text-[#657187]">{label}</span><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${ready ? "bg-[#E8F6EF] text-[#237A4B]" : "bg-[#F1F3F6] text-[#7D899C]"}`}>{ready ? "Enabled" : "Disabled"}</span></div>)}
                    </div>
                    <p className="mt-3 text-[11px] leading-5 text-[#9AA4B3]">Public registration is available only when account storage and verification email are configured. New accounts require email verification. Invitation-only onboarding is a separate mode.</p>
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

              {view === "product" && <section className="mt-8 space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-semibold">Core product inventory</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#748096]">A single register of capabilities already built, their actual release state and where an operator can manage them. Release state must reflect production verification, not just code completion.</p></div><div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-[#E8F6EF] px-3 py-1.5 font-semibold text-[#237A4B]">Live</span><span className="rounded-full bg-[#FFF4E5] px-3 py-1.5 font-semibold text-[#A96A13]">Limited</span><span className="rounded-full bg-[#EEF3FF] px-3 py-1.5 font-semibold text-[#315FEA]">Release candidate</span><span className="rounded-full bg-[#F1F3F6] px-3 py-1.5 font-semibold text-[#697589]">Planned</span></div></div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Feature areas</p><p className="mt-2 text-3xl font-semibold">{productGroups.length}</p></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Tracked capabilities</p><p className="mt-2 text-3xl font-semibold">{productGroups.reduce((n,g)=>n+g.features.length,0)}</p></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Live</p><p className="mt-2 text-3xl font-semibold">{productGroups.reduce((n,g)=>n+g.features.filter(f=>f.state==="Live").length,0)}</p></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Not yet fully released</p><p className="mt-2 text-3xl font-semibold">{productGroups.reduce((n,g)=>n+g.features.filter(f=>f.state!=="Live").length,0)}</p></article>
                </div>
                {productGroups.map((group) => <article key={group.name} className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <div><h3 className="text-lg font-semibold">{group.name}</h3><p className="mt-1 text-sm text-[#8A95A8]">{group.description}</p></div>
                  <div className="mt-5 divide-y divide-[#EDF0F4]">{group.features.map((feature) => <div key={feature.name} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0"><p className="text-sm font-semibold text-[#344156]">{feature.name}</p><p className="mt-1 max-w-3xl text-xs leading-5 text-[#748096]">{feature.detail}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#9AA4B3]">Manage in: {feature.area}</p></div>
                    <span className={`shrink-0 self-start rounded-full px-3 py-1.5 text-[10px] font-bold ${feature.state==="Live"?"bg-[#E8F6EF] text-[#237A4B]":feature.state==="Limited"?"bg-[#FFF4E5] text-[#A96A13]":feature.state==="Release candidate"?"bg-[#EEF3FF] text-[#315FEA]":"bg-[#F1F3F6] text-[#697589]"}`}>{feature.state}</span>
                  </div>)}</div>
                </article>)}
                <article className="rounded-2xl border border-[#DCE5F3] bg-white p-6"><h3 className="font-semibold">Operational management boundaries</h3><p className="mt-2 text-sm leading-6 text-[#748096]">This console is reserved for platform operations, product inventory and release guidance. Customer business records remain private to their own workspaces and are not managed from Black.</p></article>
              </section>}
              {view === "guide" && <section className="mt-8 space-y-6">
                <div className="max-w-3xl"><h2 className="text-xl font-semibold">How Core works — and where it is going</h2><p className="mt-2 text-sm leading-6 text-[#748096]">Use this as the operating manual for product decisions, onboarding, support and future development. It separates today's working product from the intended completed platform.</p></div>
                <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#4267E8]">The product model</p><h3 className="mt-2 text-xl font-semibold">One workspace. One connected business lifecycle.</h3><p className="mt-3 text-sm leading-6 text-[#657187]">Core connects customer intake, sales commitments, delivery, commerce and business visibility. Each concept has one source of truth, and every screen should explain the next useful action.</p>
                  <div className="mt-5 grid gap-3 md:grid-cols-2"><div className="rounded-xl bg-[#F5F7FA] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-[#7A8699]">Service workflow</p><p className="mt-2 text-sm font-semibold leading-6">Lead → Client → Proposal → Project → Tasks and milestones → Recorded payments → Completion</p></div><div className="rounded-xl bg-[#F5F7FA] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-[#7A8699]">Commerce workflow</p><p className="mt-2 text-sm font-semibold leading-6">Product → Storefront → Order → Payment confirmation → Fulfilment → Customer history</p></div></div>
                </article>
                <div className="grid gap-5 xl:grid-cols-2">
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6"><h3 className="text-lg font-semibold">How the platform works today</h3><ol className="mt-4 space-y-3 text-sm leading-6 text-[#657187]"><li><strong>1. Start in My Day.</strong> Review the next actions derived from saved work.</li><li><strong>2. Manage customers.</strong> Track leads, maintain client profiles and prepare proposals or quotations.</li><li><strong>3. Deliver work.</strong> Turn accepted proposals into projects, assign tasks, track milestones and time.</li><li><strong>4. Track money honestly.</strong> Record receipts and costs; distinguish recorded amounts from provider-processed payments.</li><li><strong>5. Sell through Commerce.</strong> Publish products, receive order requests and manage payment confirmation and fulfilment.</li><li><strong>6. Manage the team.</strong> Use separate organization workspaces, roles and invitations.</li></ol></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6"><h3 className="text-lg font-semibold">How the finished platform should work</h3><ol className="mt-4 space-y-3 text-sm leading-6 text-[#657187]"><li><strong>1. Connect every intake source.</strong> Websites, storefronts, referrals and integrations feed a shared intake system.</li><li><strong>2. Reuse customer identity.</strong> One client record follows the customer across sales, projects and orders.</li><li><strong>3. Complete each workflow.</strong> Explicit statuses connect commitments, delivery, payment and fulfilment.</li><li><strong>4. Reconcile actuals.</strong> Provider events, refunds, costs and payouts connect to source records.</li><li><strong>5. Configure by industry.</strong> Templates adapt the same core model without fragmenting the platform.</li><li><strong>6. Report with evidence.</strong> Every metric traces back to its underlying records.</li></ol></article>
                </div>
                <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6"><h3 className="text-lg font-semibold">Rules that protect customer trust</h3><div className="mt-4 grid gap-3 sm:grid-cols-2"><p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]">A recorded payment is not a processed payment. Checkout stays unavailable until the provider lifecycle is approved and tested.</p><p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]">An accepted proposal is a recorded decision, not an electronic signature claim.</p><p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]">Website enquiries remain original submissions until a user deliberately converts or links them.</p><p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]">The platform owner console never exposes private customer workspace content.</p></div></article>
                <article className="rounded-2xl border border-[#DCE5F3] bg-white p-6"><h3 className="font-semibold">Source documents</h3><div className="mt-3 flex flex-wrap gap-4 text-sm"><a className="font-semibold text-[#4267E8]" href="https://github.com/alaincedro/core/blob/main/docs/CORE_INFORMATION_ARCHITECTURE.md" target="_blank" rel="noreferrer">Workspace information architecture ↗</a><a className="font-semibold text-[#4267E8]" href="https://github.com/alaincedro/core/blob/main/docs/MASTER_EXECUTION_ROADMAP.md" target="_blank" rel="noreferrer">Master execution roadmap ↗</a><a className="font-semibold text-[#4267E8]" href="https://github.com/alaincedro/core/blob/main/docs/CORE_PLATFORM_GUIDE.md" target="_blank" rel="noreferrer">Full platform guide ↗</a></div></article>
              </section>}
              {view === "operations" && <section className="mt-8 space-y-6">
                <div className="max-w-3xl"><h2 className="text-xl font-semibold">Platform operations & release readiness</h2><p className="mt-2 text-sm leading-6 text-[#748096]">A truthful operating view of production capabilities, infrastructure dependencies, release gates and owner responsibilities. A feature is not live merely because its code exists.</p></div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Production verified</p><p className="mt-2 text-2xl font-semibold">Core workspace</p><p className="mt-1 text-xs text-[#8A95A8]">CRM, proposals, projects, tasks and organization workspaces.</p></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Production verified</p><p className="mt-2 text-2xl font-semibold">Website Connect</p><p className="mt-1 text-xs text-[#8A95A8]">Hosted form, Website Inbox and scoped server API.</p></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Release candidate</p><p className="mt-2 text-2xl font-semibold">Private files</p><p className="mt-1 text-xs text-[#8A95A8]">R2 STORAGE bucket and production Worker binding required.</p></article>
                  <article className="rounded-2xl border border-[#E6EAF0] bg-white p-5"><p className="text-xs text-[#7A8699]">Release candidate</p><p className="mt-2 text-2xl font-semibold">WordPress</p><p className="mt-1 text-xs text-[#8A95A8]">Install and test on a real supported WordPress site.</p></article>
                </div>
                <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <h3 className="text-lg font-semibold">Release gates — do not bypass</h3>
                  <div className="mt-4 divide-y divide-[#EDF0F4]">
                    <div className="py-4"><p className="text-sm font-semibold">1. Code and quality</p><p className="mt-1 text-xs leading-5 text-[#748096]">Changes are reviewed, typecheck passes, domain and workspace tests pass, and a production build succeeds.</p></div>
                    <div className="py-4"><p className="text-sm font-semibold">2. Data and migrations</p><p className="mt-1 text-xs leading-5 text-[#748096]">Migrations are additive where possible, destructive-migration guard passes, and a production D1 restore point is recorded before applying schema changes.</p></div>
                    <div className="py-4"><p className="text-sm font-semibold">3. Deployment and endpoints</p><p className="mt-1 text-xs leading-5 text-[#748096]">Cloudflare deployment succeeds; public routes, protected-route behavior, authentication guards, CORS and required API responses are smoke-tested.</p></div>
                    <div className="py-4"><p className="text-sm font-semibold">4. Real integration acceptance</p><p className="mt-1 text-xs leading-5 text-[#748096]">External services are tested in their real environments. CI cannot certify WordPress runtime behavior, merchant approval, payout setup or customer delivery.</p></div>
                    <div className="py-4"><p className="text-sm font-semibold">5. Rollout and recordkeeping</p><p className="mt-1 text-xs leading-5 text-[#748096]">Update the product inventory and guide, record limitations, verify rollback/recovery, and communicate what changed to affected users.</p></div>
                  </div>
                </article>
                <article className="rounded-2xl border border-[#E6EAF0] bg-white p-6">
                  <h3 className="text-lg font-semibold">Operational ownership</h3>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]"><strong>Platform owner:</strong> approve product direction, owner access, provider/legal decisions and production-risk exceptions.</p>
                    <p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]"><strong>Engineering:</strong> maintain code, migrations, CI, deployments, monitoring, backups and incident fixes.</p>
                    <p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]"><strong>Support:</strong> reproduce customer-reported issues using account/workspace metadata only; never inspect private customer content without a separately approved support process.</p>
                    <p className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-6 text-[#657187]"><strong>Security:</strong> preserve tenant isolation, least privilege, owner-only routes, secret handling and auditable changes.</p>
                  </div>
                </article>
                <article className="rounded-2xl border border-[#DCE5F3] bg-white p-6"><h3 className="font-semibold">Known production boundaries</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#657187]"><li>Recorded payments are not card or mobile-money processing.</li><li>Private Commerce file uploads and delivery remain unavailable until R2 is provisioned and verified.</li><li>The WordPress adapter requires real installation and submission testing.</li><li>Automated checkout requires merchant approval, signed webhook verification, refunds, reconciliation and end-to-end acceptance.</li><li>Proposal acceptance is a recorded decision, not a legally binding electronic signature.</li></ul></article>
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
                  {invitationLoadError && <p role="alert" className="mt-4 rounded-xl border border-[#F0D9B8] bg-[#FFF9F0] p-3 text-xs leading-5 text-[#8A5A1F]">{invitationLoadError} The rest of Black remains available.</p>}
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
