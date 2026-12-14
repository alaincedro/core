import { useEffect, useState } from "react";

type NavigationItem = { label: string; target: string; description?: string };
type NavigationGroup = { title: string; description: string; items: NavigationItem[] };

const groups: NavigationGroup[] = [
  { title: "Overview", description: "Your daily command centre", items: [
    { label: "My Day", target: "Today", description: "Priorities, reminders and next actions" },
    { label: "Management overview", target: "Overview", description: "Pipeline, delivery and financial visibility" },
    { label: "Activity", target: "History", description: "Recent workspace activity" },
  ]},
  { title: "Customers & Sales", description: "From first contact to signed work", items: [
    { label: "Leads", target: "Leads", description: "Track prospects and follow-ups" },
    { label: "Clients", target: "Clients", description: "Manage customer relationships" },
    { label: "Proposals & quotations", target: "Proposals", description: "Create and share client documents" },
  ]},
  { title: "Projects & Delivery", description: "Plan, assign and deliver work", items: [
    { label: "Projects", target: "Projects", description: "Budgets, milestones and delivery" },
    { label: "Tasks", target: "Tasks", description: "Assignments, priorities and due dates" },
    { label: "Time & profitability", target: "Time & Profit", description: "Track effort, costs and contribution" },
    { label: "Scope control", target: "Scope Control", description: "Manage changes and approvals" },
  ]},
  { title: "Finance & Commerce", description: "Understand money moving through the business", items: [
    { label: "Expenses", target: "Expenses", description: "Record business and project costs" },
    { label: "Pricing", target: "Pricing", description: "Set rates and estimate work" },
    { label: "Commerce", target: "Commerce", description: "Products, orders and storefront" },
  ]},
  { title: "Connections & Workspace", description: "Configure and extend your workspace", items: [
    { label: "Website Connect", target: "Website Connect", description: "Bring website enquiries into CORE" },
    { label: "Guided Setup", target: "Guided Setup", description: "Personal onboarding and saved setup recommendations" },
    { label: "Setup & Guides", target: "Guides", description: "Tutorials and how-to help" },
    { label: "Data management", target: "Data Management", description: "Edit, select and remove workspace records" },
    { label: "More tools", target: "More", description: "Additional workspace utilities" },
  ]},
];

export function WorkspaceMegaMenu({ section, onNavigate, canReadDelivery = true, canReadFinance = true }: { section: string; onNavigate: (target: string) => void; canReadDelivery?: boolean; canReadFinance?: boolean }) {
  const visibleGroups = groups.map((group) => ({ ...group, items: group.items.filter((item) => {
    if (["Projects", "Tasks", "Time & Profit", "Scope Control"].includes(item.target)) return canReadDelivery;
    if (["Expenses", "Pricing"].includes(item.target)) return canReadFinance;
    return true;
  }) })).filter((group) => group.items.length > 0);
  const activeGroup = visibleGroups.find((group) => group.items.some((item) => item.target === section))?.title ?? "Overview";
  const [openGroup, setOpenGroup] = useState(activeGroup);
  useEffect(() => setOpenGroup(activeGroup), [activeGroup]);
  return (
    <nav aria-label="Workspace navigation" className="min-h-0 flex-1 overflow-y-auto pr-1">
      <div className="space-y-2">
        {visibleGroups.map((group, index) => {
          const expanded = openGroup === group.title;
          const active = group.items.some((item) => item.target === section);
          return (
            <section key={group.title} className={`overflow-hidden rounded-xl border ${active ? "border-[#CFE5D9] bg-[#F7FBF8]" : "border-transparent"}`}>
              <button type="button" aria-expanded={expanded} onClick={() => setOpenGroup(expanded ? "" : group.title)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[#F8F8F6]">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold ${active ? "bg-[#E6F4EF] text-[#047857]" : "bg-[#F2F3F0] text-[#65716A]"}`}>{String(index + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-semibold ${active ? "text-[#047857]" : "text-[#202720]"}`}>{group.title}</span>
                  <span className="mt-0.5 block text-[10px] leading-4 text-[#7A817B]">{group.description}</span>
                </span>
                <svg aria-hidden="true" className={`h-4 w-4 shrink-0 text-[#7A817B] transition-transform ${expanded ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="none"><path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              {expanded && <div className="grid gap-1 pb-2 pl-[3.25rem] pr-2">
                {group.items.map((item) => {
                  const selected = section === item.target || (item.target === "Time & Profit" && section === "Pricing");
                  return <button key={item.target} type="button" onClick={() => onNavigate(item.target)} aria-current={selected ? "page" : undefined}
                    className={`rounded-lg px-3 py-2 text-left transition ${selected ? "bg-white text-[#047857] shadow-sm ring-1 ring-[#DCEBE1]" : "text-[#4F5A52] hover:bg-white hover:text-[#111714]"}`}>
                    <span className="block text-xs font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-[10px] leading-4 text-[#818981]">{item.description}</span>
                  </button>;
                })}
              </div>}
            </section>
          );
        })}
      </div>
    </nav>
  );
}
