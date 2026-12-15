import { useEffect, useRef, useState } from "react";

type NavigationItem = { label: string; target: string; description: string; icon: string };
type NavigationGroup = { title: string; summary: string; items: NavigationItem[] };

// Organize navigation around the outcomes a business manages, not the history
// of how individual CORE features were added.
const groups: NavigationGroup[] = [
  { title: "Home", summary: "See what needs attention and understand the health of your workspace.", items: [
    { label: "My Day", target: "Today", description: "Priorities, reminders and next actions", icon: "home" },
    { label: "Management overview", target: "Overview", description: "Pipeline, delivery and financial visibility", icon: "overview" },
    { label: "Activity", target: "History", description: "Recent workspace activity and decisions", icon: "activity" },
  ]},
  { title: "Sales & Customers", summary: "Build relationships, manage opportunities and turn conversations into paid work.", items: [
    { label: "Leads", target: "Leads", description: "Track prospects, opportunities and follow-ups", icon: "lead" },
    { label: "Clients", target: "Clients", description: "Manage customer relationships and records", icon: "clients" },
    { label: "Proposals & quotations", target: "Proposals", description: "Prepare offers and track client decisions", icon: "document" },
  ]},
  { title: "Work & Delivery", summary: "Plan commitments, coordinate people and deliver work with control.", items: [
    { label: "Projects", target: "Projects", description: "Budgets, milestones and delivery", icon: "project" },
    { label: "Tasks", target: "Tasks", description: "Assignments, priorities and due dates", icon: "tasks" },
    { label: "Scope control", target: "Scope Control", description: "Manage changes, approvals and added work", icon: "scope" },
  ]},
  { title: "Finance", summary: "Understand the money behind your work, from pricing to costs and profitability.", items: [
    { label: "Time & profitability", target: "Time & Profit", description: "Track effort, costs and contribution", icon: "time" },
    { label: "Expenses", target: "Expenses", description: "Record business and project costs", icon: "expense" },
    { label: "Pricing", target: "Pricing", description: "Set rates and estimate sustainable prices", icon: "pricing" },
  ]},
  { title: "Commerce", summary: "Sell products and manage the customer journey from order to fulfilment.", items: [
    { label: "Commerce overview", target: "Commerce", description: "Products, orders, payments and fulfilment", icon: "commerce" },
  ]},
  { title: "Web & Marketing", summary: "Manage your public presence and connect incoming enquiries to your business.", items: [
    { label: "Pages & storefront", target: "Pages", description: "Manage public pages and online storefronts", icon: "website" },
    { label: "Website Connect", target: "Website Connect", description: "Connect websites and bring enquiries into CORE", icon: "website" },
  ]},
  { title: "Organization", summary: "Understand your people, structure, responsibilities and business records.", items: [
    { label: "Organization Map", target: "Organization Map", description: "Structure, teams, tools and access", icon: "organization" },
    { label: "Data management", target: "Data Management", description: "View and manage organization records", icon: "data" },
  ]},
  { title: "Workspace", summary: "Configure CORE, discover available capabilities and get help when you need it.", items: [
    { label: "Guided Setup", target: "Guided Setup", description: "Personal onboarding and recommendations", icon: "setup" },
    { label: "Setup & Guides", target: "Guides", description: "Tutorials and practical how-to help", icon: "guides" },
    { label: "More tools", target: "More", description: "Additional workspace utilities", icon: "more" },
  ]},
];
const iconPaths: Record<string, string> = {
  home: "M3.5 10 12 3l8.5 7M5.5 9v11h13V9M9.5 20v-6h5v6",
  overview: "M4 19V10m5 9V5m5 14v-7m5 7V3",
  activity: "M12 7v5l3 2m5-2a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",
  lead: "M15 19H4v-1a5 5 0 0 1 10 0v1Zm-6-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-1v6m-3-3h6",
  clients: "M16 20v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1m5-8a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7a4 4 0 0 1 0 8m1 3a4 4 0 0 1 3 4",
  document: "M6 3.5h8l4 4V20H6V3.5Zm8 0V8h4M9 12h6m-6 4h6",
  project: "M3.5 7.5h7l2 2h8V19h-17v-11.5Z",
  tasks: "m4 7 2 2 3-3m3 1h8M4 16l2 2 3-3m3 1h8",
  time: "M12 3v3m0 12v3m9-9h-3M6 12H3m15.36-6.36-2.12 2.12M7.76 16.24l-2.12 2.12m12.72 0-2.12-2.12M7.76 7.76 5.64 5.64M12 8v4l2.5 1.5",
  scope: "M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-5 2v4",
  expense: "M5 3.5h14V21l-7-4-7 4v-17.5Zm3 5h8m-8 4h5",
  pricing: "M4 4h16v16H4zM8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01",
  commerce: "M4 8h16l-1.5 12h-13L4 8Zm4 0a4 4 0 0 1 8 0",
  website: "M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Zm9 9a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  setup: "M12 3v3m0 12v3m9-9h-3M6 12H3m15.36-6.36-2.12 2.12M7.76 16.24l-2.12 2.12m12.72 0-2.12-2.12M7.76 7.76 5.64 5.64M12 8l-2 4h4l-2 4",
  guides: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Zm0 12A2.5 2.5 0 0 1 6.5 15H20",
  data: "M3 4h18v16H3zM3 9h18M9 9v11m6-11v11",
  organization: "M12 3v5m-6 5v-2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2M6 13a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM12 1a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};

function NavigationIcon({ name }: { name: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[name] ?? iconPaths.more} />
    </svg>
  );
}

function groupForSection(section: string) {
  return groups.find((group) => group.items.some((item) => item.target === section || (item.target === "Time & Profit" && section === "Pricing")))?.title ?? "Home";
}

export function WorkspacePrimaryNav({ section, onNavigate, allowedSections }: {
  section: string;
  onNavigate: (target: string) => void;
  allowedSections?: readonly string[];
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const visibleGroups = groups
    .map((group) => ({ ...group, items: allowedSections ? group.items.filter((item) => allowedSections.includes(item.target)) : group.items }))
    .filter((group) => group.items.length > 0);
  const activeGroup = groupForSection(section);
  const selectedMenuGroup = visibleGroups.find((group) => group.title === openGroup);

  useEffect(() => {
    if (!openGroup) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !shellRef.current?.contains(event.target)) setOpenGroup(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenGroup(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openGroup]);

  const navigateTo = (target: string) => {
    setOpenGroup(null);
    onNavigate(target);
  };

  return (
    <div ref={shellRef} className="workspace-primary-nav-shell relative hidden min-w-0 lg:block" onMouseLeave={() => setOpenGroup(null)}>
      <nav aria-label="Primary workspace areas" className="workspace-primary-nav flex min-w-0 items-center gap-1 overflow-x-auto">
        {visibleGroups.map((group) => {
          const selected = group.title === activeGroup;
          const expanded = openGroup === group.title;
          return (
            <button
              key={group.title}
              type="button"
              onMouseEnter={() => setOpenGroup(group.title)}
              onFocus={() => setOpenGroup(group.title)}
              onClick={() => setOpenGroup(group.title)}
              aria-current={selected ? "page" : undefined}
              aria-haspopup="true"
              aria-expanded={expanded}
              aria-controls="workspace-mega-menu-panel"
              className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-semibold transition ${selected || expanded ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent)]" : "text-[var(--core-color-text-secondary)] hover:bg-[var(--core-color-surface-muted)] hover:text-[var(--core-color-text-primary)]"}`}
            >
              {group.title}
              <svg aria-hidden="true" viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m4 6 4 4 4-4" /></svg>
              {selected && <span aria-hidden="true" className="absolute inset-x-3 -bottom-[7px] h-0.5 rounded-full bg-[var(--core-color-accent)]" />}
            </button>
          );
        })}
      </nav>
      {selectedMenuGroup && (
        <section
          id="workspace-mega-menu-panel"
          aria-label={`${selectedMenuGroup.title} navigation`}
          className="workspace-mega-menu-panel absolute left-0 top-full z-[60] w-[min(880px,calc(100vw-3rem))] rounded-2xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface-raised)] p-5 shadow-[var(--core-menu-shadow)]"
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[.14em] text-[var(--core-color-text-muted)]">Explore workspace</p>
              <h2 className="mt-1 text-base font-semibold tracking-tight text-[var(--core-color-text-primary)]">{selectedMenuGroup.title}</h2>
              <p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{selectedMenuGroup.summary}</p>
            </div>
            <button type="button" onClick={() => setOpenGroup(null)} aria-label="Close navigation menu" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-lg text-[var(--core-color-text-muted)] transition hover:bg-[var(--core-color-surface-muted)] hover:text-[var(--core-color-text-primary)]">×</button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {selectedMenuGroup.items.map((item) => {
              const selected = section === item.target || (item.target === "Time & Profit" && section === "Pricing");
              return (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => navigateTo(item.target)}
                  aria-current={selected ? "page" : undefined}
                  className={`group flex min-h-[76px] min-w-0 items-start gap-3 rounded-xl border p-3 text-left transition ${selected ? "border-[var(--core-color-accent)] bg-[var(--core-color-accent-subtle)]" : "border-transparent hover:border-[var(--core-color-border-default)] hover:bg-[var(--core-color-surface-muted)]"}`}
                >
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${selected ? "bg-[var(--core-color-surface)] text-[var(--core-color-accent)]" : "bg-[var(--core-color-surface-muted)] text-[var(--core-color-text-secondary)] group-hover:text-[var(--core-color-accent)]"}`}>
                    <NavigationIcon name={item.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-[var(--core-color-text-primary)]">{item.label}</span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--core-color-text-secondary)]">{item.description}</span>
                  </span>
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--core-color-text-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--core-color-accent)]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10m-4-4 4 4-4 4" /></svg>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-[var(--core-color-border-subtle)] pt-3">
            <span className="text-[11px] text-[var(--core-color-text-muted)]">{selectedMenuGroup.items.length} available destinations</span>
            <span className="text-[11px] font-medium text-[var(--core-color-text-secondary)]">Access is based on your organization permissions</span>
          </div>
        </section>
      )}
    </div>
  );
}

export function WorkspaceMegaMenu({ section, onNavigate, allowedSections, collapsed = false }: {
  section: string;
  onNavigate: (target: string) => void;
  allowedSections?: readonly string[];
  collapsed?: boolean;
}) {
  const visibleGroups = groups
    .map((group) => ({ ...group, items: allowedSections ? group.items.filter((item) => allowedSections.includes(item.target)) : group.items }))
    .filter((group) => group.items.length > 0);
  const activeGroup = groupForSection(section);
  const selectedGroup = visibleGroups.find((group) => group.title === activeGroup) ?? visibleGroups[0];

  if (!selectedGroup) return null;

  return (
    <nav aria-label={`${selectedGroup.title} submenu`} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
      <section aria-label={selectedGroup.title}>
        {!collapsed && <h2 className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.14em] text-[var(--core-color-text-muted)]">{selectedGroup.title}</h2>}
        <div className={collapsed ? "grid justify-items-center gap-1" : "space-y-1"}>
          {selectedGroup.items.map((item) => {
            const selected = section === item.target || (item.target === "Time & Profit" && section === "Pricing");
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => onNavigate(item.target)}
                aria-current={selected ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                title={collapsed ? item.label : item.description}
                className={collapsed
                  ? `group relative grid h-10 w-10 place-items-center rounded-xl transition ${selected ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent)] shadow-[inset_0_0_0_1px_var(--core-color-border-default)]" : "text-[var(--core-color-text-secondary)] hover:bg-white hover:text-[var(--core-color-text-primary)]"}`
                  : `group flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${selected ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent)] shadow-[inset_0_0_0_1px_var(--core-color-border-default)]" : "text-[var(--core-color-text-secondary)] hover:bg-white hover:text-[var(--core-color-text-primary)]"}`}
              >
                <NavigationIcon name={item.icon} />
                {!collapsed && <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{item.label}</span>}
                {!collapsed && selected && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--core-color-accent)]" />}
              </button>
            );
          })}
        </div>
      </section>
    </nav>
  );
}
