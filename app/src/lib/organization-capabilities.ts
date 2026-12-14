/**
 * Canonical names for organization-scoped human capabilities.
 *
 * This compatibility adapter intentionally preserves the currently shipped
 * owner/admin/member behavior. It does not create granular grants, team scopes,
 * or resource-level isolation. Do not use it to imply that the shared workspace
 * snapshot is module-isolated.
 */
export const ORGANIZATION_ROLES = ["owner", "admin", "member"] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export const ORGANIZATION_CAPABILITIES = [
  "organization.read",
  "organization.settings.manage",
  "members.read",
  "members.manage",
  "members.grant_admin",
  "invitations.manage",
  "invitations.invite_admin",
  "workspace.read",
  "crm.read",
  "proposals.read",
  "delivery.read",
  "finance.read",
  "commerce.catalog.read",
  "workspace.preferences.read",
  "workspace.write",
  "workspace.restore",
  "crm.write",
  "delivery.write",
  "finance.write",
  "commerce.catalog.write",
  "workspace.preferences.write",
  "proposals.read",
  "proposals.write",
  "proposals.share.create",
  "proposals.share.revoke",
  "pages.read",
  "pages.manage",
  "pages.publish",
  "domains.manage",
  "commerce.files.read",
  "commerce.files.write",
  "commerce.files.delete",
  "orders.read",
  "orders.manage",
  "shop.manage",
  "shop.unpublish",
  "website.connections.read",
  "website.connections.manage",
  "website.credentials.manage",
  "payments.connections.read",
  "payments.connections.manage",
  "payments.activate",
  "network.links.read",
  "network.links.manage",
  "network.grants.manage",
] as const;

export type OrganizationCapability = (typeof ORGANIZATION_CAPABILITIES)[number];

/**
 * Compatibility policy, not a new security grant table. Keep in sync with the
 * route parity tests until every route has migrated to this shared contract.
 */
export const ORGANIZATION_ROLE_CAPABILITIES: Readonly<
  Record<OrganizationRole, readonly OrganizationCapability[]>
> = {
  owner: ORGANIZATION_CAPABILITIES.filter((capability) =>
    !["network.links.read", "network.links.manage", "network.grants.manage"].includes(capability),
  ),
  admin: ORGANIZATION_CAPABILITIES.filter((capability) =>
    ![
      "members.grant_admin",
      "invitations.invite_admin",
      "shop.unpublish",
      "payments.activate",
      "payments.connections.manage",
      "network.links.read",
      "network.links.manage",
      "network.grants.manage",
    ].includes(capability),
  ),
  member: [
    "organization.read",
    "members.read",
    "workspace.read",
    "crm.read",
    "proposals.read",
    "delivery.read",
    "finance.read",
    "commerce.catalog.read",
    "workspace.preferences.read",
    "workspace.write",
    "workspace.restore",
    "crm.write",
    "delivery.write",
    "finance.write",
    "commerce.catalog.write",
    "workspace.preferences.write",
    "proposals.read",
    "proposals.write",
    "proposals.share.create",
    "proposals.share.revoke",
    "pages.read",
    "commerce.files.read",
    "commerce.files.write",
    "commerce.files.delete",
    "orders.read",
    "website.connections.read",
  ],
};

const ROLE_SET: ReadonlySet<string> = new Set(ORGANIZATION_ROLES);
const CAPABILITY_SET: ReadonlySet<string> = new Set(ORGANIZATION_CAPABILITIES);

export function isOrganizationRole(value: unknown): value is OrganizationRole {
  return typeof value === "string" && ROLE_SET.has(value);
}

export function isOrganizationCapability(value: unknown): value is OrganizationCapability {
  return typeof value === "string" && CAPABILITY_SET.has(value);
}

/** Unknown roles/capabilities always deny. */
export function hasOrganizationCapability(
  role: unknown,
  capability: OrganizationCapability,
): boolean {
  if (!isOrganizationRole(role) || !isOrganizationCapability(capability)) return false;
  return ORGANIZATION_ROLE_CAPABILITIES[role].includes(capability);
}

/**
 * Role-level capability is only the first check. Member-management operations
 * must also constrain the target and requested role.
 */
export function canManageOrganizationMember(
  actorRole: unknown,
  targetRole: unknown,
  requestedRole?: unknown,
): boolean {
  if (!isOrganizationRole(actorRole) || !isOrganizationRole(targetRole)) return false;
  if (!hasOrganizationCapability(actorRole, "members.manage")) return false;
  if (targetRole === "owner") return false;
  if (actorRole === "admin" && targetRole !== "member") return false;
  if (requestedRole !== undefined) {
    if (requestedRole !== "admin" && requestedRole !== "member") return false;
    if (requestedRole === "admin" && actorRole !== "owner") return false;
  }
  return true;
}



/** All workspace domains required for a complete snapshot export or restore. */
export const ORGANIZATION_WORKSPACE_READ_CAPABILITIES = [
  "workspace.read",
  "crm.read",
  "proposals.read",
  "delivery.read",
  "finance.read",
  "commerce.catalog.read",
  "workspace.preferences.read",
] as const satisfies readonly OrganizationCapability[];

export function hasFullOrganizationWorkspaceReadAccess(role: unknown): boolean {
  return ORGANIZATION_WORKSPACE_READ_CAPABILITIES.every((capability) =>
    hasOrganizationCapability(role, capability),
  );
}
