import { useEffect, useMemo, useState } from "react";
import { MenuIcon } from "@/components/workspace-sidebar";
import { completedSteps, readLearningProgress, saveLearningProgress, toggleLearningStep } from "@/lib/learning-progress";
import { menuLabel } from "@/lib/workspace-menu";

type Guide = { title: string; description: string; category: string; target?: string; href?: string; steps: string[] };
const guides: Guide[] = [
  { category: "Getting started", title: "Set up your workspace", description: "Choose your role, priorities and the workflows CORE should surface first.", target: "Guided Setup", steps: ["Answer the setup questions.", "Review each recommendation and approve, reject or defer it.", "Open the relevant workspace area and add your first records."] },
  { category: "Getting started", title: "Use My Day", description: "Start with the follow-ups, overdue work and commitments that need attention.", target: "Today", steps: ["Open My Day at the start of your work session.", "Review overdue tasks, lead follow-ups and outstanding project balances.", "Open each item and record the next action."] },
  { category: "Getting started", title: "Read your overview", description: "Understand your pipeline, delivery workload and recorded financial position.", target: "Overview", steps: ["Open Overview.", "Review active leads, proposals, projects and outstanding amounts.", "Use Download reports to export the records you need."] },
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
  { category: "Workspace administration", title: "Export and protect workspace data", description: "Keep a portable copy of your business records.", target: "Overview", steps: ["Open Overview.", "Choose the CSV report that matches the records you need.", "Keep exported files in an access-controlled location and follow your own backup policy."] },
  { category: "Billing & account", title: "Manage your CORE plan", description: "Review your current plan and subscription settings.", href: "/account", steps: ["Open your account and billing page.", "Review the current plan and subscription status.", "Use the secure billing portal when a subscription is active."] },
];

export function WorkspaceGuideCenter({ allowedSections, onNavigate }: { allowedSections: readonly string[] | null; onNavigate: (target: string) => void }) {
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState(readLearningProgress);
  const available = useMemo(() => guides.filter((guide) => !guide.target || allowedSections === null || allowedSections.includes(guide.target)), [allowedSections]);
  const isDone = (guide: Guide) => completedSteps(progress, guide.title, guide.steps.length).length === guide.steps.length;
  const [openGuide, setOpenGuide] = useState<string | null>(() => available.find((guide) => !isDone(guide))?.title ?? null);

  useEffect(() => saveLearningProgress(progress), [progress]);

  const term = query.trim().toLowerCase();
  const matches = available.filter((guide) => !term || [guide.title, guide.description, guide.category, ...guide.steps].join(" ").toLowerCase().includes(term));
  const categories = [...new Set(matches.map((guide) => guide.category))];
  const finished = available.filter(isDone).length;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <input type="search" aria-label="Search guides" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What do you want to do?" className="fos-field max-w-sm" />
        <p className="text-sm text-[var(--core-color-text-secondary)]">{finished} of {available.length} guides completed</p>
      </div>
      {categories.map((category) => (
        <section key={category} aria-label={category}>
          <h2 className="mb-2 text-sm">{category}</h2>
          <div className="fos-card divide-y divide-[var(--core-color-border-subtle)]">
            {matches.filter((guide) => guide.category === category).map((guide) => {
              const done = completedSteps(progress, guide.title, guide.steps.length);
              const complete = done.length === guide.steps.length;
              const open = openGuide === guide.title;
              return (
                <div key={guide.title}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenGuide(open ? null : guide.title)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-[var(--core-color-canvas)]">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{guide.title}</span>
                      <span className="block text-xs leading-5 text-[var(--core-color-text-secondary)]">{guide.description}</span>
                    </span>
                    <span className={`shrink-0 text-xs ${complete ? "font-semibold text-[var(--core-color-accent)]" : "text-[var(--core-color-text-secondary)]"}`}>{complete ? "Done" : done.length ? `${done.length} of ${guide.steps.length}` : `${guide.steps.length} steps`}</span>
                    <MenuIcon size={16} path={open ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
                  </button>
                  {open && (
                    <div className="px-5 pb-5">
                      <ol className="space-y-2.5">
                        {guide.steps.map((step, index) => (
                          <li key={step}>
                            <label className="flex items-start gap-3 text-sm leading-6">
                              <input type="checkbox" className="mt-1.5" checked={done.includes(index)} onChange={() => setProgress((current) => toggleLearningStep(current, guide.title, index))} />
                              <span className={done.includes(index) ? "text-[var(--core-color-text-muted)] line-through" : ""}>{step}</span>
                            </label>
                          </li>
                        ))}
                      </ol>
                      {guide.href
                        ? <a href={guide.href} className="fos-secondary-button mt-4">Open account</a>
                        : guide.target && <button type="button" onClick={() => onNavigate(guide.target!)} className="fos-secondary-button mt-4">Open {menuLabel(guide.target)}</button>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {!matches.length && <p className="text-sm text-[var(--core-color-text-secondary)]">No guide matches “{query.trim()}”.</p>}
    </div>
  );
}
