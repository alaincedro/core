import {
  hasOrganizationCapability,
  type OrganizationCapability,
  type OrganizationRole,
} from "./organization-capabilities.ts";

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
  readCapabilities: OrganizationCapability[];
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
    readCapabilities: ["crm.read"],
    actions: [{ id: "crm.write", label: "Create and edit customer records", capability: "crm.write" }],
  },
  {
    id: "proposals",
    group: "Customers & Sales",
    label: "Proposals & quotations",
    description: "Prepare documents and manage client decisions.",
    route: "Proposals",
    readCapabilities: ["proposals.read"],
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
    readCapabilities: ["delivery.read"],
    actions: [{ id: "delivery.write", label: "Create and update delivery records", capability: "delivery.write" }],
  },
  {
    id: "finance",
    group: "Finance & Commerce",
    label: "Finance",
    description: "Expenses, time, payments recorded and pricing assumptions.",
    route: "Time & Profit",
    readCapabilities: ["finance.read"],
    actions: [{ id: "finance.write", label: "Create and update finance records", capability: "finance.write" }],
  },
  {
    id: "commerce",
    group: "Finance & Commerce",
    label: "Commerce",
    description: "Products, private files, orders and storefront settings.",
    route: "Commerce",
    readCapabilities: ["commerce.catalog.read", "commerce.files.read", "orders.read", "shop.manage"],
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
    readCapabilities: ["pages.read"],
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
    readCapabilities: ["website.connections.read"],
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
    readCapabilities: ["payments.connections.read"],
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
    route: "People",
    readCapabilities: ["members.read"],
    actions: [
      { id: "members.manage", label: "Manage regular members", capability: "members.manage" },
      { id: "members.grant_admin", label: "Grant admin access", capability: "members.grant_admin" },
      { id: "invitations.manage", label: "Create and revoke invitations", capability: "invitations.manage" },
      { id: "invitations.invite_admin", label: "Invite an administrator", capability: "invitations.invite_admin" },
    ],
  },
];

export type OrganizationCapabilityDecision = (capability: OrganizationCapability) => boolean;

const roleCapabilityDecision = (role: OrganizationRole | string): OrganizationCapabilityDecision =>
  (capability) => hasOrganizationCapability(role, capability);

export function buildOrganizationMapTools(
  role: OrganizationRole | string,
  can: OrganizationCapabilityDecision = roleCapabilityDecision(role),
): OrganizationMapTool[] {
  return ORGANIZATION_MAP_TOOL_CATALOG.map((tool) => {
    const canOpen = tool.readCapabilities.some(can);
    const actions = tool.actions.map((action) => ({
      ...action,
      allowed: can(action.capability),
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


export type OrganizationWorkflowStep = {
  id: string;
  label: string;
  capability: OrganizationCapability;
  route: string;
  precondition: string;
  allowed: boolean;
};

export type OrganizationWorkflow = {
  id: string;
  label: string;
  description: string;
  access: OrganizationMapAccessState;
  accessLabel: string;
  canStart: boolean;
  steps: OrganizationWorkflowStep[];
};

type WorkflowDefinition = Omit<OrganizationWorkflow, "access" | "accessLabel" | "canStart" | "steps"> & {
  steps: Array<Omit<OrganizationWorkflowStep, "allowed">>;
};

export const ORGANIZATION_WORKFLOW_CATALOG: readonly WorkflowDefinition[] = [
  {
    id: "client-to-project",
    label: "Take a client from first contact to delivery",
    description: "Move from a customer record to an approved proposal, project delivery and a draft invoice.",
    steps: [
      { id: "client", label: "Create or update the client", capability: "crm.write", route: "Leads", precondition: "The customer's contact details and requirements are known." },
      { id: "proposal", label: "Prepare the proposal", capability: "proposals.write", route: "Proposals", precondition: "The client and proposed scope are selected." },
      { id: "share", label: "Share for client approval", capability: "proposals.share.create", route: "Proposals", precondition: "The proposal is reviewed and ready to send." },
      { id: "delivery", label: "Start project delivery", capability: "delivery.write", route: "Projects", precondition: "The client has approved the proposal." },
      { id: "invoice", label: "Create a draft invoice", capability: "proposals.write", route: "Documents", precondition: "The agreed scope, price and tax details are confirmed." },
    ],
  },
  {
    id: "website-enquiry",
    label: "Turn a website enquiry into a proposal",
    description: "Review a connected website enquiry, bring it into the CRM and prepare a client proposal.",
    steps: [
      { id: "review", label: "Review incoming enquiries", capability: "website.connections.read", route: "Website Connect", precondition: "A website form is connected and has received an enquiry." },
      { id: "convert", label: "Convert the enquiry into a CRM lead", capability: "website.connections.manage", route: "Website Connect", precondition: "The enquiry is valid and ready to become a lead." },
      { id: "proposal", label: "Prepare a proposal", capability: "proposals.write", route: "Proposals", precondition: "The lead's needs and contact details are confirmed." },
    ],
  },
  {
    id: "publish-page",
    label: "Create and publish a public page",
    description: "Prepare page content, publish it and connect a custom domain.",
    steps: [
      { id: "edit", label: "Create or edit the page", capability: "pages.manage", route: "Pages", precondition: "The page content and owner review are ready." },
      { id: "publish", label: "Publish the page", capability: "pages.publish", route: "Pages", precondition: "The page has been reviewed and approved." },
      { id: "domain", label: "Connect a custom domain", capability: "domains.manage", route: "Pages", precondition: "The organization controls the domain and can update its DNS." },
    ],
  },
  {
    id: "run-store",
    label: "Set up a shop and fulfil orders",
    description: "Manage products, prepare the storefront and handle customer orders.",
    steps: [
      { id: "catalog", label: "Manage the product catalogue", capability: "commerce.catalog.write", route: "Commerce", precondition: "Product details, prices and availability are confirmed." },
      { id: "files", label: "Attach private product files", capability: "commerce.files.write", route: "Commerce", precondition: "Files are approved for the relevant product." },
      { id: "shop", label: "Set the public shop address", capability: "shop.manage", route: "Commerce", precondition: "Products and storefront details are ready." },
      { id: "orders", label: "Review incoming orders", capability: "orders.read", route: "Commerce", precondition: "A customer has placed an order." },
      { id: "fulfil", label: "Update order fulfilment", capability: "orders.manage", route: "Commerce", precondition: "The order is ready to be processed or completed." },
    ],
  },
  {
    id: "configure-payments",
    label: "Configure payment connections",
    description: "Save provider credentials and verify the sandbox connection before activation.",
    steps: [
      { id: "credentials", label: "Save payment provider credentials", capability: "payments.connections.manage", route: "Commerce", precondition: "The organization has an approved provider account and credentials." },
      { id: "activate", label: "Activate sandbox payments", capability: "payments.activate", route: "Commerce", precondition: "Test credentials and webhook configuration have been verified." },
    ],
  },
  {
    id: "manage-team",
    label: "Manage people and organization access",
    description: "Review membership, invite colleagues and maintain the correct access level.",
    steps: [
      { id: "review", label: "Review organization members", capability: "members.read", route: "People", precondition: "You are an active organization member." },
      { id: "invite", label: "Invite a colleague", capability: "invitations.manage", route: "People", precondition: "The colleague's work email and intended role are known." },
      { id: "manage", label: "Manage member access", capability: "members.manage", route: "People", precondition: "The member's responsibilities and required access are agreed." },
      { id: "admin", label: "Grant administrator access", capability: "members.grant_admin", route: "People", precondition: "The organization owner has approved the administrator role." },
    ],
  },
];

export function buildOrganizationWorkflows(
  role: OrganizationRole | string,
  can: OrganizationCapabilityDecision = roleCapabilityDecision(role),
): OrganizationWorkflow[] {
  return ORGANIZATION_WORKFLOW_CATALOG.map((workflow) => {
    const steps = workflow.steps.map((step) => ({
      ...step,
      allowed: can(step.capability),
    }));
    const allowedCount = steps.filter((step) => step.allowed).length;
    const canStart = steps[0]?.allowed ?? false;
    const access: OrganizationMapAccessState = !canStart
      ? "request"
      : allowedCount === steps.length
        ? "available"
        : "limited";
    return {
      id: workflow.id,
      label: workflow.label,
      description: workflow.description,
      access,
      accessLabel: access === "available" ? "Available" : access === "limited" ? "Available with limits" : "Request access",
      canStart,
      steps,
    };
  });
}
