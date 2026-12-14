import {
  hasOrganizationCapability,
  type OrganizationCapability,
  type OrganizationRole,
} from "@/lib/organization-capabilities";

export type OrganizationMapAccessState = "available" | "limited" | "request";

type ToolActionDefinition = {
  id: string;
  label: string;
  capability: OrganizationCapability;
};

type ToolDefinition = {
  id: string;
  group: string;
  label: string;
  description: string;
  route: string;
  readCapability: OrganizationCapability;
  actions: ToolActionDefinition[];
};

export type OrganizationMapTool = {
  id: string;
  group: string;
  label: string;
  description: string;
  route: string;
  access: OrganizationMapAccessState;
  accessLabel: string;
  canOpen: boolean;
  actions: Array<ToolActionDefinition & { allowed: boolean }>;
};

export const ORGANIZATION_MAP_TOOL_CATALOG: readonly ToolDefinition[] = [
  {
    id: "crm",
    group: "Customers & Sales",
    label: "CRM",
    description: "Leads, clients and customer relationships.",
    route: "Leads",
    readCapability: "workspace.read",
    actions: [{ id: "crm.write", label: "Create and edit customer records", capability: "crm.write" }],
  },
  {
    id: "proposals",
    group: "Customers & Sales",
    label: "Proposals & quotations",
    description: "Prepare documents and manage client decisions.",
    route: "Proposals",
    readCapability: "proposals.read",
    actions: [
      { id: "proposals.write", label: "Create and edit proposals", capability: "proposals.write" },
      { id: "proposals.share.create", label: "Create client sharing links", capability: "proposals.share.create" },
      { id: "proposals.share.revoke", label: "Revoke client sharing links", capability: "proposals.share.revoke" },
    ],
  },
  {
    id: "delivery",
    group: "Projects & Delivery",
    label: "Projects & delivery",
    description: "Projects, tasks, milestones and scope changes.",
    route: "Projects",
    readCapability: "workspace.read",
    actions: [{ id: "delivery.write", label: "Create and update delivery records", capability: "delivery.write" }],
  },
  {
    id: "finance",
    group: "Finance & Commerce",
    label: "Finance",
    description: "Expenses, time, payments recorded and pricing assumptions.",
    route: "Time & Profit",
    readCapability: "workspace.read",
    actions: [{ id: "finance.write", label: "Create and update finance records", capability: "finance.write" }],
  },
  {
    id: "commerce",
    group: "Finance & Commerce",
    label: "Commerce",
    description: "Products, private files, orders and storefront settings.",
    route: "Commerce",
    readCapability: "workspace.read",
    actions: [
      { id: "commerce.catalog.write", label: "Manage the product catalogue", capability: "commerce.catalog.write" },
      { id: "commerce.files.write", label: "Attach private product files", capability: "commerce.files.write" },
      { id: "commerce.files.delete", label: "Remove private product files", capability: "commerce.files.delete" },
      { id: "orders.manage", label: "Manage order status and customer links", capability: "orders.manage" },
      { id: "shop.manage", label: "Manage the public shop address", capability: "shop.manage" },
      { id: "shop.unpublish", label: "Unpublish the public shop", capability: "shop.unpublish" },
    ],
  },
  {
    id: "pages",
    group: "Connections & Workspace",
    label: "Pages",
    description: "Public pages, publishing history and custom domains.",
    route: "Pages",
    readCapability: "pages.read",
    actions: [
      { id: "pages.manage", label: "Create and edit pages", capability: "pages.manage" },
      { id: "pages.publish", label: "Publish and unpublish pages", capability: "pages.publish" },
      { id: "domains.manage", label: "Connect and remove custom domains", capability: "domains.manage" },
    ],
  },
  {
    id: "website",
    group: "Connections & Workspace",
    label: "Website Connect",
    description: "Website enquiries, form connections and integration credentials.",
    route: "Website Connect",
    readCapability: "website.connections.read",
    actions: [
      { id: "website.connections.manage", label: "Manage website connections", capability: "website.connections.manage" },
      { id: "website.credentials.manage", label: "Create and revoke API credentials", capability: "website.credentials.manage" },
    ],
  },
  {
    id: "payments",
    group: "Finance & Commerce",
    label: "Payment settings",
    description: "View the payment provider connection and its current state.",
    route: "Commerce",
    readCapability: "payments.connections.read",
    actions: [
      { id: "payments.connections.manage", label: "Save or remove payment credentials", capability: "payments.connections.manage" },
      { id: "payments.activate", label: "Activate sandbox payments", capability: "payments.activate" },
    ],
  },
  {
    id: "organization",
    group: "Connections & Workspace",
    label: "People & invitations",
    description: "See who belongs to this organization and manage invitations.",
    route: "More",
    readCapability: "members.read",
    actions: [
      { id: "members.manage", label: "Manage regular members", capability: "members.manage" },
      { id: "members.grant_admin", label: "Grant admin access", capability: "members.grant_admin" },
      { id: "invitations.manage", label: "Create and revoke invitations", capability: "invitations.manage" },
      { id: "invitations.invite_admin", label: "Invite an administrator", capability: "invitations.invite_admin" },
    ],
  },
];

export function buildOrganizationMapTools(role: OrganizationRole | string): OrganizationMapTool[] {
  return ORGANIZATION_MAP_TOOL_CATALOG.map((tool) => {
    const canOpen = hasOrganizationCapability(role, tool.readCapability);
    const actions = tool.actions.map((action) => ({
      ...action,
      allowed: hasOrganizationCapability(role, action.capability),
    }));
    const allowedCount = actions.filter((action) => action.allowed).length;
    const access: OrganizationMapAccessState = !canOpen
      ? "request"
      : allowedCount === actions.length
        ? "available"
        : "limited";
    return {
      id: tool.id,
      group: tool.group,
      label: tool.label,
      description: tool.description,
      route: tool.route,
      access,
      accessLabel: access === "available" ? "Available" : access === "limited" ? "Available with limits" : "Request access",
      canOpen,
      actions,
    };
  });
}
