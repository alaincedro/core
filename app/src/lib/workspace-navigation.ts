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
