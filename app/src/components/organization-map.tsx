import { useEffect, useMemo, useState } from "react";

type AccessState = "available" | "limited" | "request";
type OrganizationWorkflow = { id: string; label: string; description: string; access: AccessState; accessLabel: string; canStart: boolean; steps: Array<{ id: string; label: string; capability: string; route: string; precondition: string; allowed: boolean }> };
type OrganizationMapTool = {
  id: string;
  group: string;
  label: string;
  description: string;
  route: string;
  access: AccessState;
  accessLabel: string;
  canOpen: boolean;
  actions: Array<{ id: string; label: string; capability: string; allowed: boolean }>;
};
type OrganizationMapPayload = {
  organization: { id: string; name: string; type: string; industry: string | null; createdAt: string };
  viewer: { userId: string; role: "owner" | "admin" | "member"; capabilities: string[] };
  members: Array<{ userId: string; email: string; role: "owner" | "admin" | "member"; joinedAt: string }>;
  otherOrganizations: Array<{ id: string; name: string; type: string; role: string; isPersonal: boolean }>;
  tools: OrganizationMapTool[];
  workflows: OrganizationWorkflow[];
  systems: Array<{ id: string; type: string; label: string; detail: string; status: string; route: string }>;
};

const lenses = ["Structure", "Work", "Systems", "My Access"] as const;
type Lens = (typeof lenses)[number];

function Status({ state, label }: { state: AccessState; label: string }) {
  const styles = state === "available"
    ? "border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] text-[var(--core-color-accent-hover)]"
    : state === "limited"
      ? "border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] text-[var(--core-color-warning-text)]"
      : "border-[var(--core-color-border-default)] bg-[var(--core-color-canvas)] text-[var(--core-color-text-muted)]";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}>{label}</span>;
}

export function OrganizationMap({ organizationId, onNavigate, onSwitchOrganization }: { organizationId: string; onNavigate: (target: string) => void; onSwitchOrganization: (organizationId: string) => void }) {
  const [lens, setLens] = useState<Lens>("Structure");
  const [payload, setPayload] = useState<OrganizationMapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetch("/api/organization-map?organizationId=" + encodeURIComponent(organizationId), { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "The Organization Map could not be loaded.");
        if (active) setPayload(result as OrganizationMapPayload);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "The Organization Map could not be loaded.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [organizationId]);

  const groupedTools = useMemo(() => {
    const groups = new Map<string, OrganizationMapTool[]>();
    for (const tool of payload?.tools || []) {
      const current = groups.get(tool.group) || [];
      current.push(tool);
      groups.set(tool.group, current);
    }
    return [...groups.entries()];
  }, [payload?.tools]);

  if (loading) return <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-6 text-sm text-[var(--core-color-text-secondary)]">Loading your organization map…</section>;
  if (error || !payload) return <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-6"><p className="text-sm text-[var(--core-color-danger-text)]">{error || "The Organization Map is unavailable."}</p><button type="button" onClick={() => { setPayload(null); setLoading(true); setError(""); fetch("/api/organization-map?organizationId=" + encodeURIComponent(organizationId), { cache: "no-store" }).then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error || "The Organization Map could not be loaded."); setPayload(result as OrganizationMapPayload); }).catch(reason => setError(reason instanceof Error ? reason.message : "The Organization Map could not be loaded.")).finally(() => setLoading(false)); }} className="mt-4 rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold">Try again</button></section>;

  const { organization, viewer, members, otherOrganizations, systems, tools, workflows } = payload;
  const allowedCount = tools.filter((tool) => tool.canOpen).length;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--core-color-text-primary)]">{organization.name}</h2>
            <p className="mt-1 text-sm text-[var(--core-color-text-secondary)]">{organization.type.replaceAll("-", " ")}{organization.industry ? " · " + organization.industry : ""}</p>
          </div>
          <div className="rounded-xl bg-[var(--core-color-canvas)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--core-color-text-secondary)]">YOUR ROLE</p>
            <p className="mt-1 text-sm font-semibold capitalize text-[var(--core-color-text-primary)]">{viewer.role}</p>
          </div>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-[var(--core-color-text-secondary)]">See who is here, what each tool does and what you can open.</p>
      </section>

      <nav aria-label="Organization Map views" className="flex flex-wrap gap-2">
        {lenses.map((item) => <button key={item} type="button" aria-pressed={lens === item} onClick={() => setLens(item)} className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${lens === item ? "border-[var(--core-color-border-default)] bg-[var(--core-color-success-bg)] text-[var(--core-color-accent-hover)]" : "border-[var(--core-color-border-default)] bg-white text-[var(--core-color-text-secondary)] hover:bg-[var(--core-color-canvas)]"}`}>{item}</button>)}
      </nav>

      {lens === "Structure" && (
        <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
          <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5">
            <div className="flex items-center justify-between gap-3"><h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">People in this organization</h3><span className="text-xs text-[var(--core-color-text-secondary)]">{members.length} {members.length === 1 ? "member" : "members"}</span></div>
            {members.length ? <div className="mt-4 divide-y divide-[var(--core-color-border-default)]">{members.map((member) => <div key={member.userId} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--core-color-canvas)] text-xs font-semibold text-[var(--core-color-text-secondary)]">{member.email.slice(0, 1).toUpperCase()}</span>
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-[var(--core-color-text-primary)]">{member.email}</p><p className="mt-0.5 text-xs text-[var(--core-color-text-muted)]">Joined {new Date(member.joinedAt).toLocaleDateString()}</p></div>
              <span className="rounded-full bg-[var(--core-color-canvas)] px-2.5 py-1 text-xs font-semibold capitalize text-[var(--core-color-text-secondary)]">{member.role}</span>
            </div>)}</div> : <p className="mt-4 text-sm text-[var(--core-color-text-secondary)]">Member details are not available in this view.</p>}
          </section>
          <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5">
            <h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">Other organizations you belong to</h3>
            <p className="mt-1 text-xs leading-5 text-[var(--core-color-text-secondary)]">These remain separate organizations. Belonging to both does not combine their records or permissions.</p>
            {otherOrganizations.length ? <div className="mt-4 space-y-2">{otherOrganizations.map((item) => <div key={item.id} className="rounded-xl bg-[var(--core-color-canvas)] p-3"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-[var(--core-color-text-primary)]">{item.name}</p><p className="mt-1 text-xs capitalize text-[var(--core-color-text-muted)]">{item.type.replaceAll("-", " ")}{item.isPersonal ? " · Personal" : ""}</p></div><span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[var(--core-color-text-secondary)]">{item.role}</span></div><button type="button" onClick={() => onSwitchOrganization(item.id)} aria-label={`Switch to ${item.name} workspace`} className="mt-3 text-xs font-semibold text-[var(--core-color-accent-hover)]">Switch workspace <span aria-hidden="true">↗</span></button></div>)}</div> : <p className="mt-4 rounded-xl bg-[var(--core-color-canvas)] p-3 text-xs text-[var(--core-color-text-secondary)]">You do not currently belong to another organization.</p>}
          </section>
        </div>
      )}

      {lens === "Work" && <div className="space-y-6">
        <section>
          <div className="mb-3"><h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">Work Paths</h3><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">Choose an outcome. CORE shows the tools, order and access needed to move through it.</p></div>
          <div className="grid gap-3 xl:grid-cols-2">{workflows.map((workflow) => <article key={workflow.id} className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-4">
            <div className="flex items-start justify-between gap-3"><div><h4 className="text-sm font-semibold text-[var(--core-color-text-primary)]">{workflow.label}</h4><p className="mt-1 text-xs leading-5 text-[var(--core-color-text-secondary)]">{workflow.description}</p></div><Status state={workflow.access} label={workflow.accessLabel}/></div>
            <ol className="mt-4 space-y-3">{workflow.steps.map((step, index) => <li key={step.id} className="flex gap-3">
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${step.allowed ? "bg-[var(--core-color-success-bg)] text-[var(--core-color-accent-hover)]" : "bg-[var(--core-color-surface-muted)] text-[var(--core-color-text-muted)]"}`}>{index + 1}</span>
              <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className={`text-xs font-semibold ${step.allowed ? "text-[var(--core-color-text-secondary)]" : "text-[var(--core-color-text-muted)]"}`}>{step.label}</p><span className="text-[9px] font-semibold uppercase tracking-wide text-[var(--core-color-text-muted)]">{step.allowed ? "Available" : "Access needed"}</span></div><p className="mt-1 text-xs leading-4 text-[var(--core-color-text-muted)]">{step.precondition}</p>{step.allowed && <button type="button" onClick={() => onNavigate(step.route)} className="mt-1 text-xs font-semibold text-[var(--core-color-accent-hover)]">Open step</button>}</div>
            </li>)}</ol>
            {!workflow.canStart && <p className="mt-4 rounded-lg bg-[var(--core-color-canvas)] p-3 text-xs leading-5 text-[var(--core-color-text-secondary)]">Ask an organization owner or admin to review access before starting this path.</p>}
          </article>)}</div>
        </section>
        <section className="space-y-4"><div><h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">Browse all tools</h3><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">Open a tool directly when you already know what you need.</p></div>{groupedTools.map(([group, groupTools]) => <section key={group} className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5"><h4 className="text-sm font-semibold text-[var(--core-color-text-primary)]">{group}</h4><div className="mt-4 grid gap-3 md:grid-cols-2">{groupTools.map((tool) => <div key={tool.id} className="rounded-xl border border-[var(--core-color-border-default)] p-4"><div className="flex items-start justify-between gap-3"><div><h5 className="text-sm font-semibold text-[var(--core-color-text-primary)]">{tool.label}</h5><p className="mt-1 text-xs leading-5 text-[var(--core-color-text-secondary)]">{tool.description}</p></div><Status state={tool.access} label={tool.accessLabel}/></div>{tool.canOpen ? <button type="button" onClick={() => onNavigate(tool.route)} className="mt-4 text-xs font-semibold text-[var(--core-color-accent-hover)]">Open tool <span aria-hidden="true">↗</span></button> : <p className="mt-3 text-xs leading-5 text-[var(--core-color-text-muted)]">Ask an organization owner or admin to review access.</p>}</div>)}</div></section>)}</section>
      </div>}

      {lens === "Systems" && (
        <div className="grid gap-5 xl:grid-cols-[1fr_.8fr]">
          <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5">
            <div className="flex items-center justify-between gap-3"><h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">Connected systems</h3><span className="text-xs text-[var(--core-color-text-secondary)]">{systems.length} connections</span></div>
            {systems.length ? <div className="mt-4 space-y-2">{systems.map((system) => <div key={system.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--core-color-canvas)] p-3"><div><p className="text-sm font-semibold text-[var(--core-color-text-primary)]">{system.label}</p><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{system.detail}</p></div><div className="flex items-center gap-3"><span className="text-xs font-semibold text-[var(--core-color-text-secondary)]">{system.status}</span><button type="button" onClick={() => onNavigate(system.route)} className="text-xs font-semibold text-[var(--core-color-accent-hover)]">Open</button></div></div>)}</div> : <div className="mt-4 rounded-xl bg-[var(--core-color-canvas)] p-4"><p className="text-sm font-medium text-[var(--core-color-text-primary)]">No connected systems are visible with your current access.</p><p className="mt-1 text-xs leading-5 text-[var(--core-color-text-secondary)]">Connect a website or configure a Page to start bringing existing tools into CORE.</p><button type="button" onClick={() => onNavigate("Website Connect")} className="mt-3 text-xs font-semibold text-[var(--core-color-accent-hover)]">Open Website Connect</button></div>}
          </section>
          <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5">
            <h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">Organization connections</h3>
            <p className="mt-1 text-xs leading-5 text-[var(--core-color-text-secondary)]">CORE keeps each organization independent. Formal organization-to-organization relationships and controlled sharing will be added as a separate, consent-based feature.</p>
            <div className="mt-4 rounded-xl border border-dashed border-[var(--core-color-border-default)] p-4 text-xs leading-5 text-[var(--core-color-text-secondary)]">No cross-organization relationship is inferred from shared membership, names or email addresses.</div>
          </section>
        </div>
      )}

      {lens === "My Access" && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-base font-semibold text-[var(--core-color-text-primary)]">Your current access</h3><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">Based on your {viewer.role} membership in {organization.name}.</p></div><div className="rounded-xl bg-[var(--core-color-canvas)] px-3 py-2 text-xs font-semibold text-[var(--core-color-text-secondary)]">{allowedCount} of {tools.length} tools available</div></div>
            <p className="mt-3 text-xs leading-5 text-[var(--core-color-text-secondary)]">This is a clear explanation of the current owner/admin/member policy, not a custom permission editor. Access is always checked again by the server when you perform an action.</p>
          </section>
          <div className="grid gap-3 lg:grid-cols-2">{tools.map((tool) => <section key={tool.id} className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-4">
            <div className="flex items-start justify-between gap-3"><div><h4 className="text-sm font-semibold text-[var(--core-color-text-primary)]">{tool.label}</h4><p className="mt-1 text-xs leading-5 text-[var(--core-color-text-secondary)]">{tool.description}</p></div><Status state={tool.access} label={tool.accessLabel}/></div>
            <div className="mt-4 space-y-2">{tool.actions.map((action) => <div key={action.id} className="flex items-start gap-2 text-xs"><span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${action.allowed ? "bg-[var(--core-color-accent)]" : "bg-[var(--core-color-surface-muted)]"}`}/><span className={action.allowed ? "text-[var(--core-color-text-secondary)]" : "text-[var(--core-color-text-muted)]"}>{action.label}</span><span className="ml-auto shrink-0 text-xs font-semibold">{action.allowed ? "Allowed" : "Not included"}</span></div>)}</div>
            {tool.canOpen ? <button type="button" onClick={() => onNavigate(tool.route)} className="mt-4 text-xs font-semibold text-[var(--core-color-accent-hover)]">Open tool</button> : <p className="mt-3 text-xs text-[var(--core-color-text-muted)]">Ask an organization owner or admin to review access.</p>}
          </section>)}</div>
        </div>
      )}
    </div>
  );
}
