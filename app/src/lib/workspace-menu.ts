import type { WorkspaceSection } from "./workspace-navigation";

export type MenuItem = { target: WorkspaceSection; label: string; icon: string };
export type MenuGroup = { title: string; items: MenuItem[] };

/** The single definition of the workspace menu: order, wording and icons. */
export const WORKSPACE_MENU: MenuGroup[] = [
  { title: "", items: [
    { target: "Today", label: "My Day", icon: "M4 11.5 12 4l8 7.5M6 10v10h12V10M10 20v-6h4v6" },
    { target: "Overview", label: "Overview", icon: "M4 19V11m5.3 8V5m5.4 14v-6M20 19V8" },
  ] },
  { title: "Sales", items: [
    { target: "Leads", label: "Leads", icon: "M4 5h16l-6 7.5V19l-4-2v-4.5L4 5Z" },
    { target: "Clients", label: "Clients", icon: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c.3-3.6 2.4-5.5 6-5.5s5.7 1.9 6 5.5M16 5a3.3 3.3 0 0 1 0 6.2M18 15c1.9.6 2.9 2.3 3 5" },
    { target: "Proposals", label: "Proposals", icon: "M6 3.5h8l4 4V20.5H6v-17ZM14 3.5V8h4M9 12.5h6M9 16h6" },
  ] },
  { title: "Work", items: [
    { target: "Projects", label: "Projects", icon: "M3.5 7a1.5 1.5 0 0 1 1.5-1.5h4.5l2 2.5H19a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5V7Z" },
    { target: "Tasks", label: "Tasks", icon: "m4 7 1.8 1.8L9 5.5M12.5 7.5H20M4 16l1.8 1.8L9 14.5M12.5 16.5H20" },
    { target: "Scope Control", label: "Scope changes", icon: "M7 4v12m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM17 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 0c0 4-3 5-10 6" },
  ] },
  { title: "Money", items: [
    { target: "Time & Profit", label: "Time & profit", icon: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3 2" },
    { target: "Expenses", label: "Expenses", icon: "M5 3.5h14v17l-3.5-2-3.5 2-3.5-2-3.5 2v-17ZM9 8.5h6M9 12.5h6" },
    { target: "Pricing", label: "Pricing", icon: "M4 12.5V4h8.5l8 8-8.5 8.5-8-8ZM8.5 8.5h.01" },
  ] },
  { title: "Online", items: [
    { target: "Commerce", label: "Shop", icon: "M5 8.5h14l-1 12H6l-1-12ZM8.5 8.5a3.5 3.5 0 0 1 7 0" },
    { target: "Pages", label: "Pages", icon: "M3.5 5h17v14h-17V5ZM3.5 9.5h17M7 7.3h.01M9.5 7.3h.01" },
    { target: "Website Connect", label: "Website enquiries", icon: "M4 5h16v14H4V5Zm0 1.5 8 6 8-6" },
  ] },
  { title: "Organization", items: [
    { target: "Organization Map", label: "Organization map", icon: "M9.5 3.5h5v4.5h-5V3.5ZM3.5 16h5v4.5h-5V16Zm12 0h5v4.5h-5V16ZM12 8v4M6 16v-4h12v4" },
    { target: "History", label: "Activity", icon: "M3.5 12h4l2.5-6.5 4 13L16.5 12h4" },
    { target: "Data Management", label: "Data & backups", icon: "M12 9c4.4 0 7.5-1.2 7.5-2.8S16.4 3.5 12 3.5 4.5 4.6 4.5 6.2 7.6 9 12 9ZM4.5 6.2v11.6c0 1.5 3.1 2.7 7.5 2.7s7.5-1.2 7.5-2.7V6.2M4.5 12c0 1.5 3.1 2.7 7.5 2.7s7.5-1.2 7.5-2.7" },
  ] },
];

/** Shown at the foot of the menu, apart from daily work. */
export const WORKSPACE_HELP_MENU: MenuItem[] = [
  { target: "Guides", label: "Learn CORE", icon: "M4 5.5C6.5 4.3 9.5 4.5 12 6v13.5c-2.5-1.5-5.5-1.7-8-.5V5.5Zm16 0c-2.5-1.2-5.5-1-8 .5v13.5c2.5-1.5 5.5-1.7 8-.5V5.5Z" },
  { target: "Guided Setup", label: "Set up CORE", icon: "M4 7h9m5 0h2M4 17h2m5 0h9M15.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.5 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" },
];

export function filterMenu(allowed: readonly string[] | null) {
  const permitted = (item: MenuItem) => allowed === null || allowed.includes(item.target);
  return {
    groups: WORKSPACE_MENU
      .map((group) => ({ ...group, items: group.items.filter(permitted) }))
      .filter((group) => group.items.length > 0),
    help: WORKSPACE_HELP_MENU.filter(permitted),
  };
}

export function menuLabel(section: string): string {
  return [...WORKSPACE_MENU.flatMap((group) => group.items), ...WORKSPACE_HELP_MENU]
    .find((item) => item.target === section)?.label ?? section;
}
