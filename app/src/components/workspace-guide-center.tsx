import { useMemo, useState } from "react";
import { GuidedSetupPanel } from "@/components/guided-setup-panel";

type Guide = { title: string; description: string; category: string; target: string; steps: string[] };
const guides: Guide[] = [
  { category: "Getting started", title: "Set up your workspace", description: "Choose your role, priorities and the workflows CORE should surface first.", target: "Guides", steps: ["Complete Personal Onboarding.", "Review the recommendations.", "Open the relevant workspace area and add your first records."] },
  { category: "Customers & sales", title: "Capture and qualify leads", description: "Keep prospects organised and move promising conversations forward.", target: "Leads", steps: ["Add a lead with contact details and source.", "Set its status and estimated value.", "Record the next follow-up date and revisit it from My Day."] },
  { category: "Customers & sales", title: "Manage clients", description: "Maintain a reliable customer record and connect work to the right client.", target: "Clients", steps: ["Create or open a client record.", "Keep contact details and notes current.", "Link proposals and projects to the client."] },
  { category: "Customers & sales", title: "Create proposals and quotations", description: "Prepare client-ready documents and track decisions.", target: "Proposals", steps: ["Choose proposal or quotation.", "Add the client, deliverables, timeline and commercial terms.", "Share the secure review link and follow the recorded response."] },
  { category: "Projects & delivery", title: "Plan a project", description: "Connect a client commitment to budgets, milestones and delivery.", target: "Projects", steps: ["Create a project and select its client.", "Set value, due date and estimated hours.", "Add milestones and monitor progress."] },
  { category: "Projects & delivery", title: "Assign and track tasks", description: "Make ownership, priority and due dates visible.", target: "Tasks", steps: ["Create a task and link it to a project where relevant.", "Set priority, due date and assignee.", "Review open work from My Day."] },
  { category: "Projects & delivery", title: "Track time and project profitability", description: "Understand labour cost, direct costs and project contribution.", target: "Time & Profit", steps: ["Set your pricing assumptions.", "Track time against the right project.", "Review costs and contribution as work progresses."] },
  { category: "Projects & delivery", title: "Control scope changes", description: "Document extra work and keep approval evidence with the project.", target: "Scope Control", steps: ["Record the requested change.", "Estimate additional fees and hours.", "Track the decision and approval evidence."] },
  { category: "Finance & commerce", title: "Record expenses", description: "Keep overhead and project costs visible.", target: "Expenses", steps: ["Add a clear expense description.", "Enter the amount and assign a project when applicable.", "Review costs alongside project performance."] },
  { category: "Finance & commerce", title: "Set pricing assumptions", description: "Build estimates from your costs, time and target margin.", target: "Pricing", steps: ["Enter your pay and operating cost assumptions.", "Set expected working hours and target margin.", "Use the resulting floor rate to guide project estimates."] },
  { category: "Finance & commerce", title: "Manage products and orders", description: "Publish a catalogue and process order requests.", target: "Commerce", steps: ["Create a product and add its details.", "Prepare and publish the catalogue item.", "Review incoming orders and update fulfilment status."] },
  { category: "Connections", title: "Connect your website", description: "Route website enquiries into the CORE workspace.", target: "Website Connect", steps: ["Register the website domain.", "Complete the domain verification step.", "Connect the form endpoint and review incoming submissions."] },
  { category: "Workspace administration", title: "Manage organizations and teammates", description: "Switch workspaces, invite collaborators and manage roles.", target: "More", steps: ["Open the organization switcher.", "Invite teammates using their work email.", "Assign only the access role they need."] },
  { category: "Workspace administration", title: "Understand workspace activity", description: "Review recent actions and important decisions.", target: "History", steps: ["Open Activity from the navigation.", "Review the timeline for recent changes.", "Use it to understand what changed and when."] },
];
const categories = [...new Set(guides.map((guide) => guide.category))];

export function WorkspaceGuideCenter({ organizationId, onNavigate }: { organizationId: string; onNavigate: (target: string) => void }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return guides.filter((guide) => !term || [guide.title, guide.description, guide.category, ...guide.steps].join(" ").toLowerCase().includes(term));
  }, [query]);
  return (
    <div className="space-y-8">
      <header className="overflow-hidden rounded-3xl border border-[#DDE8DF] bg-[linear-gradient(125deg,#F2F8F3_0%,#FFFFFF_58%,#F5F7F2_100%)] p-6 sm:p-9">
        <p className="text-[11px] font-bold uppercase tracking-[.18em] text-[#047857]">CORE LEARNING CENTRE</p>
        <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">Get set up. Learn the workflow. Keep moving.</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#59645C]">One place for your onboarding, practical walkthroughs and answers. Come back whenever you need help with a feature.</p>
        <div className="mt-5 max-w-xl">
          <label htmlFor="core-guide-search" className="sr-only">Search help guides</label>
          <input id="core-guide-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search guides, tasks or features…" className="w-full rounded-xl border border-[#D8E3D9] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15" />
        </div>
      </header>
      <section aria-labelledby="guided-setup-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#047857]">START HERE</p><h3 id="guided-setup-heading" className="mt-1 text-xl font-semibold">Guided Setup</h3><p className="mt-1 text-sm text-[#68736B]">A structured setup journey that you can revisit and update at any time.</p></div>
          <span className="rounded-full bg-[#EAF4ED] px-3 py-1.5 text-[11px] font-semibold text-[#176B4A]">Saved to this workspace</span>
        </div>
        {organizationId ? <GuidedSetupPanel scope="personal" organizationId={organizationId} onNavigate={onNavigate} /> : <p className="rounded-xl border border-[#E2E1DC] bg-white p-4 text-sm text-[#62635F]">Choose a workspace to begin setup.</p>}
      </section>
      <section aria-labelledby="guides-heading" className="space-y-5">
        <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#047857]">HELP WHEN YOU NEED IT</p><h3 id="guides-heading" className="mt-1 text-xl font-semibold">How-to guides</h3><p className="mt-1 text-sm text-[#68736B]">Short, task-focused instructions for the main things you can do in CORE.</p></div>
        {categories.map((category) => {
          const items = filtered.filter((guide) => guide.category === category);
          if (!items.length) return null;
          return <section key={category} className="space-y-3"><h4 className="text-sm font-semibold text-[#47534A]">{category}</h4><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{items.map((guide) => <article key={guide.title} className="flex flex-col rounded-2xl border border-[#E2E1DC] bg-white p-5"><div className="text-sm font-semibold">{guide.title}</div><p className="mt-2 text-xs leading-5 text-[#68736B]">{guide.description}</p><ol className="mt-3 list-decimal space-y-1 pl-4 text-[11px] leading-5 text-[#566159]">{guide.steps.map((step) => <li key={step}>{step}</li>)}</ol><button type="button" onClick={() => onNavigate(guide.target)} className="mt-4 self-start text-xs font-semibold text-[#047857] hover:underline">Open feature ↗</button></article>)}</div></section>;
        })}
        {filtered.length === 0 && <p className="rounded-xl border border-dashed border-[#D8E3D9] bg-white p-6 text-center text-sm text-[#68736B]">No guides match that search. Try a feature name such as projects, proposals or pricing.</p>}
      </section>
    </div>
  );
}
