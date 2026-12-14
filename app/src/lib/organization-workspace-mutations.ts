import type { OrganizationCapability } from "./organization-capabilities.ts";

/**
 * Code-owned mapping from canonical workspace keys to the capability required
 * to mutate them. These permissions intentionally preserve the existing
 * owner/admin/member workspace.write compatibility policy during Stage A/B.
 */
export const WORKSPACE_MUTATION_CAPABILITIES = {
  clients: "crm.write",
  leads: "crm.write",
  savedProposals: "proposals.write",
  projects: "delivery.write",
  tasks: "delivery.write",
  scopeChanges: "delivery.write",
  expenses: "finance.write",
  timeEntries: "finance.write",
  paymentRecords: "finance.write",
  digitalProducts: "commerce.catalog.write",
  notificationReadIds: "workspace.preferences.write",
  mutedNotificationCategories: "workspace.preferences.write",
  currency: "workspace.preferences.write",
  rateInputs: "workspace.preferences.write",
  proposal: "workspace.preferences.write",
} as const satisfies Record<string, OrganizationCapability>;

export type WorkspaceMutationKey = keyof typeof WORKSPACE_MUTATION_CAPABILITIES;
export type WorkspaceMutationChanges = Partial<Record<WorkspaceMutationKey, unknown>>;

/** Unknown keys and empty patches fail closed. */
export function resolveWorkspaceMutationCapabilities(
  changes: unknown,
): OrganizationCapability[] | null {
  if (!changes || typeof changes !== "object" || Array.isArray(changes)) return null;
  const keys = Object.keys(changes);
  if (keys.length === 0) return null;
  const capabilities = new Set<OrganizationCapability>();
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(WORKSPACE_MUTATION_CAPABILITIES, key)) {
      return null;
    }
    capabilities.add(WORKSPACE_MUTATION_CAPABILITIES[key as WorkspaceMutationKey]);
  }
  return [...capabilities];
}

/** Merge only named keys; all omitted workspace domains remain untouched. */
export function mergeWorkspaceMutation(
  current: Record<string, unknown>,
  changes: WorkspaceMutationChanges,
): Record<string, unknown> {
  return { ...current, ...changes };
}

/** Return only canonical keys whose values differ from the last confirmed snapshot. */
export function diffWorkspaceMutation(
  baseline: Record<string, unknown>,
  current: Record<string, unknown>,
): WorkspaceMutationChanges {
  const changes: WorkspaceMutationChanges = {};
  for (const key of Object.keys(WORKSPACE_MUTATION_CAPABILITIES) as WorkspaceMutationKey[]) {
    if (JSON.stringify(baseline[key]) !== JSON.stringify(current[key])) {
      changes[key] = current[key];
    }
  }
  return changes;
}


/** Read access is required as well as write access for every changed domain. */
const WORKSPACE_MUTATION_READ_CAPABILITIES = {
  clients: "crm.read",
  leads: "crm.read",
  savedProposals: "proposals.read",
  projects: "delivery.read",
  tasks: "delivery.read",
  scopeChanges: "delivery.read",
  expenses: "finance.read",
  timeEntries: "finance.read",
  paymentRecords: "finance.read",
  digitalProducts: "commerce.catalog.read",
  notificationReadIds: "workspace.preferences.read",
  mutedNotificationCategories: "workspace.preferences.read",
  currency: "workspace.preferences.read",
  rateInputs: "finance.read",
  proposal: "proposals.read",
} as const satisfies Record<WorkspaceMutationKey, OrganizationCapability>;

export function resolveWorkspaceMutationReadCapabilities(
  changes: unknown,
): OrganizationCapability[] | null {
  if (!resolveWorkspaceMutationCapabilities(changes) || !changes || typeof changes !== "object" || Array.isArray(changes)) {
    return null;
  }
  return [...new Set(
    Object.keys(changes).map((key) =>
      WORKSPACE_MUTATION_READ_CAPABILITIES[key as WorkspaceMutationKey],
    ),
  )];
}
