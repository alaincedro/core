export const WORKSPACE_SECTIONS = [
  "Today",
  "Overview",
  "Leads",
  "Clients",
  "History",
  "Projects",
  "Tasks",
  "Time & Profit",
  "Pricing",
  "Proposals",
  "Commerce",
  "Pages",
  "More",
  "Guides",
  "Data Management",
  "Scope Control",
  "Expenses",
  "Website Connect",
  "Organization Map",
] as const;

export type WorkspaceSection = (typeof WORKSPACE_SECTIONS)[number];

export function resolveWorkspaceSection(value: string | null | undefined): WorkspaceSection {
  return WORKSPACE_SECTIONS.find((section) => section === value) ?? "Today";
}

export function getWorkspaceSection(search: string): WorkspaceSection {
  return resolveWorkspaceSection(new URLSearchParams(search).get("section"));
}

export function buildWorkspaceSectionUrl(currentHref: string, value: string): string {
  const url = new URL(currentHref);
  const section = resolveWorkspaceSection(value);

  if (section === "Today") {
    url.searchParams.delete("section");
  } else {
    url.searchParams.set("section", section);
  }

  return `${url.pathname}${url.search}${url.hash}`;
}


const SECTION_READ_REQUIREMENTS: Partial<Record<WorkspaceSection, readonly string[]>> = {
  Today: ["crm.read", "proposals.read", "delivery.read", "finance.read"],
  Overview: ["crm.read", "proposals.read", "delivery.read", "finance.read"],
  Leads: ["crm.read"],
  Clients: ["crm.read"],
  History: ["crm.read", "proposals.read", "delivery.read"],
  Projects: ["delivery.read"],
  Tasks: ["delivery.read"],
  "Time & Profit": ["delivery.read", "finance.read"],
  Pricing: ["finance.read"],
  Expenses: ["finance.read"],
  "Scope Control": ["delivery.read"],
  Proposals: ["proposals.read"],
  Commerce: ["commerce.catalog.read", "commerce.files.read", "orders.read", "shop.manage", "payments.connections.read"],
  Pages: ["pages.read"],
  "Website Connect": ["website.connections.read"],
  More: ["members.read", "organization.read", "workspace.preferences.read"],
  "Organization Map": ["organization.read"],
  "Guided Setup": ["workspace.read"],
};

export function isWorkspaceSectionAvailable(
  value: string,
  readableCapabilities: readonly string[],
  fullWorkspaceAccess = false,
): boolean {
  const section = resolveWorkspaceSection(value);
  if (section === "Guides") return true;
  if (section === "Data Management") return fullWorkspaceAccess;
  const requirements = SECTION_READ_REQUIREMENTS[section];
  if (!requirements) return true;
  return requirements.some((capability) => readableCapabilities.includes(capability));
}

export function getAvailableWorkspaceSections(
  readableCapabilities: readonly string[],
  fullWorkspaceAccess = false,
): WorkspaceSection[] {
  return WORKSPACE_SECTIONS.filter((section) =>
    isWorkspaceSectionAvailable(section, readableCapabilities, fullWorkspaceAccess),
  );
}
