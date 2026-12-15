import { useEffect, useMemo, useState } from "react";
import { GuidedSetupPanel } from "@/components/guided-setup-panel";

type Guide = { title: string; description: string; category: string; target?: string; href?: string; steps: string[] };
const guides: Guide[] = [
  { category: "Getting started", title: "Set up your workspace", description: "Choose your role, priorities and the workflows CORE should surface first.", target: "Guides", steps: ["Complete Personal Onboarding.", "Review each recommendation and approve, reject or defer it.", "Open the relevant workspace area and add your first records."] },
  { category: "Getting started", title: "Use My Day", description: "Start with the follow-ups, overdue work and commitments that need attention.", target: "Today", steps: ["Open My Day at the start of your work session.", "Review overdue tasks, lead follow-ups and outstanding project balances.", "Open each item and record the next action."] },
  { category: "Getting started", title: "Read the management overview", description: "Understand your pipeline, delivery workload and recorded financial position.", target: "Overview", steps: ["Open Management Overview.", "Review active leads, proposals, projects and outstanding amounts.", "Use the report controls to export the records you need as CSV."] },
  { category: "Customers & sales", title: "Capture and qualify leads", description: "Keep prospects organised and move promising conversations forward.", target: "Leads", steps: ["Add a lead with contact details and source.", "Set its stage and estimated value.", "Record the next follow-up date and revisit it from My Day."] },
  { category: "Customers & sales", title: "Manage clients", description: "Maintain a reliable customer record and connect work to the right client.", target: "Clients", steps: ["Create or open a client record.", "Keep contact details and notes current.", "Link proposals, projects and orders to the client where relevant."] },
  { category: "Customers & sales", title: "Create proposals and quotations", description: "Prepare client-ready documents and track decisions.", target: "Proposals", steps: ["Choose proposal or quotation.", "Add the client, deliverables, timeline and commercial terms.", "Share the secure review link and follow the recorded response."] },
  { category: "Customers & sales", title: "Track client decisions", description: "Keep acceptance and decline decisions connected to the proposal.", target: "Proposals", steps: ["Open the proposal sharing controls.", "Create a secure review link and send it to the client.", "Review the recorded response and continue with the approved work."] },
  { category: "Projects & delivery", title: "Plan a project", description: "Connect a client commitment to budgets, milestones and delivery.", target: "Projects", steps: ["Create a project and select its client.", "Set value, due date and estimated hours.", "Add milestones and monitor progress against the agreed scope."] },
  { category: "Projects & delivery", title: "Assign and track tasks", description: "Make ownership, priority, dependencies and due dates visible.", target: "Tasks", steps: ["Create a task and link it to a project where relevant.", "Set priority, due date, assignee and dependency.", "Use recurrence for supported repeating tasks and review open work from My Day."] },
  { category: "Projects & delivery", title: "Track time and project profitability", description: "Understand labour cost, direct costs and project contribution.", target: "Time & Profit", steps: ["Set your pricing assumptions.", "Track time against the right project.", "Review costs and contribution as work progresses."] },
  { category: "Projects & delivery", title: "Control scope changes", description: "Document extra work and keep approval evidence with the project.", target: "Scope Control", steps: ["Record the requested change.", "Estimate additional fees and hours.", "Track the decision and approval evidence before changing delivery."] },
  { category: "Finance & commerce", title: "Set pricing assumptions", description: "Build estimates from your costs, time and target margin.", target: "Pricing", steps: ["Enter your pay and operating cost assumptions.", "Set expected working hours and target margin.", "Use the resulting floor rate to guide project estimates."] },
  { category: "Finance & commerce", title: "Record expenses", description: "Keep overhead and project costs visible.", target: "Expenses", steps: ["Add a clear expense description.", "Enter the amount and assign a project when applicable.", "Review costs alongside project performance."] },
  { category: "Finance & commerce", title: "Record client payments", description: "Keep received payments connected to the right project.", target: "Projects", steps: ["Open the relevant project payment area.", "Record the amount, date, method and reference.", "Compare recorded payments with the outstanding project balance."] },
  { category: "Finance & commerce", title: "Manage products and order requests", description: "Publish a catalogue and handle customer order requests.", target: "Commerce", steps: ["Create a product and complete its details.", "Publish the catalogue item when it is ready.", "Review incoming order requests and update their status."] },
  { category: "Finance & commerce", title: "Confirm order payment and fulfilment", description: "Keep order payment records and fulfilment decisions consistent.", target: "Commerce", steps: ["Open the order and verify the payment outside CORE when using an offline method.", "Record the payment reference and confirm the order payment status.", "Fulfil the order only after payment is confirmed."] },
  { category: "Connections", title: "Connect your website", description: "Route website enquiries into the CORE workspace.", target: "Website Connect", steps: ["Register the website domain.", "Complete the domain verification step.", "Connect the form endpoint and review incoming submissions."] },
  { category: "Connections", title: "Manage website forms and API access", description: "Keep form connections and integration credentials under control.", target: "Website Connect", steps: ["Create a website form in Website Connect.", "Use the generated integration instructions on your website.", "Create, rotate or revoke API credentials when access needs to change."] },
  { category: "Connections", title: "Turn an enquiry into a lead", description: "Move website submissions into the sales workflow.", target: "Website Connect", steps: ["Review the submission inbox.", "Check the contact details and message.", "Create or link the lead and set a follow-up date."] },
  { category: "Workspace administration", title: "Manage organizations and teammates", description: "Switch workspaces, invite collaborators and manage access roles.", target: "More", steps: ["Choose the organization from the workspace switcher.", "Invite teammates using their work email.", "Assign only the access role they need and review membership regularly."] },
  { category: "Workspace administration", title: "Edit and bulk-manage workspace data", description: "Find records, edit individual entries and remove selected or all matching records.", target: "Data Management", steps: ["Open Data Management from the workspace mega menu.", "Choose a collection such as clients, leads, projects, tasks or products.", "Search, select individual records or select all matching records, then edit or delete with confirmation.", "Keep financial history and approved commercial decisions intact; CORE protects records that should not be removed as a side effect."] },
  { category: "Workspace administration", title: "Manage teammates and website connections", description: "Update team access, edit connected websites and revoke integration credentials.", target: "More", steps: ["Open workspace settings and review Team access.", "Owners and admins can change eligible team roles or remove selected members.", "Open Website Connect to edit domains, revoke API keys or delete selected connections.", "A changed website domain must be verified again and old API keys are revoked."] },
  { category: "Workspace administration", title: "Review workspace activity", description: "Understand recent changes and important decisions.", target: "History", steps: ["Open Activity from the navigation.", "Review the timeline for recent changes.", "Use it to understand what changed and when."] },
  { category: "Workspace administration", title: "Export and protect workspace data", description: "Keep a portable copy of your business records.", target: "Overview", steps: ["Open Management Overview.", "Choose the CSV report that matches the records you need.", "Keep exported files in an access-controlled location and follow your own backup policy."] },
  { category: "Billing & account", title: "Manage your CORE plan", description: "Review your current plan and subscription settings.", href: "/account", steps: ["Open your account and billing page.", "Review the current plan and subscription status.", "Use the secure billing portal when a subscription is active."] },
];
const categories = [...new Set(guides.map((guide) => guide.category))];

export function WorkspaceGuideCenter({ organizationId, canSetup, onNavigate }: { organizationId: string; canSetup: boolean; onNavigate: (target: string) => void }) {
  const [query, setQuery] = useState("");
  const [expandedGuide, setExpandedGuide] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<string, number[]>>(() => {
    try {
      const saved = localStorage.getItem("core-learning-progress-v1");
      return saved ? JSON.parse(saved) as Record<string, number[]> : {};
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("core-learning-progress-v1", JSON.stringify(completedSteps));
    } catch {
      // Learning progress remains usable for this session if browser storage is unavailable.
    }
  }, [completedSteps]);
  const toggleStep = (title: string, index: number) => {
    setCompletedSteps((current) => {
      const done = new Set(current[title] ?? []);
      if (done.has(index)) done.delete(index);
      else done.add(index);
      return { ...current, [title]: [...done].sort((a, b) => a - b) };
    });
  };
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return guides.filter((guide) => !term || [guide.title, guide.description, guide.category, ...guide.steps].join(" ").toLowerCase().includes(term));
  }, [query]);
  return (
    <div className="space-y-8">
      <header className="overflow-hidden rounded-3xl border border-[#DDE8DF] bg-[linear-gradient(125deg,#F2F8F3_0%,#FFFFFF_58%,#F5F7F2_100%)] p-6 sm:p-9">
        <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[var(--core-color-accent-hover)]">CORE LEARNING CENTRE</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">Get set up. Learn the workflow. Keep moving.</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--core-color-text-secondary)]">One place for your onboarding, practical walkthroughs and answers. Come back whenever you need help with a feature.</p>
        <div className="mt-5 max-w-xl">
          <label htmlFor="core-guide-search" className="sr-only">Search help guides</label>
          <input id="core-guide-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search guides, tasks or features…" className="w-full rounded-xl border border-[#D8E3D9] bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--core-color-accent)] focus:ring-2 focus:ring-[var(--core-color-accent)]/15" />
        </div>
      </header>
      <section aria-labelledby="guided-setup-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">START HERE</p><h3 id="guided-setup-heading" className="mt-1 text-xl font-semibold">Guided Setup</h3><p className="mt-1 text-sm text-[var(--core-color-text-secondary)]">A structured setup journey that you can revisit and update at any time.</p></div>
          {canSetup && organizationId && <span className="rounded-full bg-[#EAF4ED] px-3 py-1.5 text-[11px] font-semibold text-[var(--core-color-accent-hover)]">Saved to this workspace</span>}
        </div>
        {canSetup && organizationId ? <GuidedSetupPanel scope="personal" organizationId={organizationId} onNavigate={onNavigate} /> : <p className="rounded-xl border border-[var(--core-color-border-default)] bg-white p-4 text-sm text-[var(--core-color-text-secondary)]">{canSetup ? "Choose a workspace to begin setup." : "Sign in to a verified workspace account to complete and save your Guided Setup."}</p>}
      </section>
      <section aria-labelledby="guides-heading" className="space-y-5">
        <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[var(--core-color-accent-hover)]">HELP WHEN YOU NEED IT</p><h3 id="guides-heading" className="mt-1 text-xl font-semibold">How-to guides</h3><p className="mt-1 text-sm text-[var(--core-color-text-secondary)]">Task-focused instructions for the workspace's main workflows, with direct links to each feature.</p></div>
        {categories.map((category) => {
          const items = filtered.filter((guide) => guide.category === category);
          if (!items.length) return null;
          return <section key={category} className="space-y-3"><h4 className="text-sm font-semibold text-[#47534A]">{category}</h4><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{items.map((guide) => {
            const done = completedSteps[guide.title] ?? [];
            const isExpanded = expandedGuide === guide.title;
            const progress = Math.round((done.length / guide.steps.length) * 100);
            return <article key={guide.title} className={`flex flex-col rounded-2xl border bg-white p-5 transition ${isExpanded ? "border-[var(--core-color-accent)] shadow-sm" : "border-[var(--core-color-border-default)]"}`}>
              <div className="flex items-start justify-between gap-3"><div className="text-sm font-semibold">{guide.title}</div><span className="shrink-0 rounded-full bg-[var(--core-color-surface-muted)] px-2 py-1 text-[10px] font-semibold text-[var(--core-color-text-secondary)]">{done.length}/{guide.steps.length}</span></div>
              <p className="mt-2 text-xs leading-5 text-[var(--core-color-text-secondary)]">{guide.description}</p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--core-color-surface-muted)]"><div className="h-full rounded-full bg-[var(--core-color-accent)] transition-all" style={{ width: `${progress}%` }} /></div>
              <button type="button" aria-expanded={isExpanded} onClick={() => setExpandedGuide(isExpanded ? null : guide.title)} className="mt-4 self-start text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">{isExpanded ? "Close walkthrough ↑" : done.length ? "Resume walkthrough →" : "Start walkthrough →"}</button>
              {isExpanded && <div className="mt-4 border-t border-[var(--core-color-border-default)] pt-4"><p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--core-color-text-muted)]">Work through each step</p><ol className="space-y-3">{guide.steps.map((step, index) => <li key={step} className="flex items-start gap-2.5"><input type="checkbox" checked={done.includes(index)} onChange={() => toggleStep(guide.title, index)} aria-label={`Mark step ${index + 1} complete: ${step}`} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--core-color-accent)]" /><span className={`text-xs leading-5 ${done.includes(index) ? "text-[var(--core-color-text-muted)] line-through" : "text-[var(--core-color-text-primary)]"}`}>{step}</span></li>)}</ol><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-[11px] text-[var(--core-color-text-secondary)]">{progress === 100 ? "Walkthrough completed" : `${guide.steps.length - done.length} steps remaining`}</span>{guide.href ? <a href={guide.href} className="text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">Open account ↗</a> : <button type="button" onClick={() => guide.target && onNavigate(guide.target)} className="text-xs font-semibold text-[var(--core-color-accent-hover)] hover:underline">Open feature ↗</button>}</div></div>}
            </article>;
          })}</div></section>;
        })}
        {filtered.length === 0 && <p className="rounded-xl border border-dashed border-[#D8E3D9] bg-white p-6 text-center text-sm text-[var(--core-color-text-secondary)]">No guides match that search. Try a feature name such as projects, proposals, website forms or billing.</p>}
      </section>
    </div>
  );
}
