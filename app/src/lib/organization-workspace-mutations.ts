import type { OrganizationCapability } from "./organization-capabilities.ts";
import { normalizeWorkspaceFinancials } from "./workspace-financial-normalization.ts";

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
  projectFinancials: "finance.write",
  scopeChangeFinancials: "finance.write",
  timeEntryCosts: "finance.write",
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
    if (!Object.prototype.hasOwnProperty.call(WORKSPACE_MUTATION_CAPABILITIES, key)) return null;
    capabilities.add(WORKSPACE_MUTATION_CAPABILITIES[key as WorkspaceMutationKey]);
  }
  const hasFinancialFields = (key: string, fields: string[]) =>
    Array.isArray((changes as Record<string, unknown>)[key]) &&
    ((changes as Record<string, unknown>)[key] as unknown[]).some((item) =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item) &&
      fields.some((field) => Object.prototype.hasOwnProperty.call(item, field)),
    );
  if (hasFinancialFields("projects", ["value", "paid", "paymentDue"]) ||
      hasFinancialFields("scopeChanges", ["fee"]) ||
      hasFinancialFields("timeEntries", ["hourlyCostRate"])) {
    capabilities.add("finance.write");
  }
  return [...capabilities];
}

/** Merge only named keys; all omitted workspace domains remain untouched. */
export function mergeWorkspaceMutation(
  current: Record<string, unknown>,
  changes: WorkspaceMutationChanges,
  options: { canReadCrm?: boolean; canReadDelivery?: boolean } = {},
): Record<string, unknown> {
  const merged = { ...current, ...changes };

  // The read projection redacts CRM references from projects and proposals.
  // When those visible domains are edited, restore the hidden relationship
  // fields from the canonical snapshot rather than persisting placeholders.
  if (options.canReadCrm === false && Array.isArray(changes.projects)) {
    const existingProjects = new Map(
      (Array.isArray(current.projects) ? current.projects : [])
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
        .map((item) => [item.id, item]),
    );
    merged.projects = changes.projects.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return item;
      const project = { ...(item as Record<string, unknown>) };
      const existing = existingProjects.get(project.id);
      if (existing) {
        if (Object.prototype.hasOwnProperty.call(existing, "client")) project.client = existing.client;
        if (Object.prototype.hasOwnProperty.call(existing, "clientId")) project.clientId = existing.clientId;
        else delete project.clientId;
      } else {
        delete project.clientId;
      }
      return project;
    });
  }

  if (Array.isArray(changes.savedProposals)) {
    const existingProposals = new Map(
      (Array.isArray(current.savedProposals) ? current.savedProposals : [])
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
        .map((item) => [item.id, item]),
    );
    merged.savedProposals = changes.savedProposals.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return item;
      const proposal = { ...(item as Record<string, unknown>) };
      const existing = existingProposals.get(proposal.id);
      const existing = existingProposals.get(proposal.id);
      if (existing) {
        if (options.canReadCrm === false) {
          if (Object.prototype.hasOwnProperty.call(existing, "clientId")) proposal.clientId = existing.clientId;
          else delete proposal.clientId;
          if (Object.prototype.hasOwnProperty.call(existing, "leadId")) proposal.leadId = existing.leadId;
          else delete proposal.leadId;
        }
        if (options.canReadDelivery === false) {
          if (Object.prototype.hasOwnProperty.call(existing, "projectId")) proposal.projectId = existing.projectId;
          else delete proposal.projectId;
        }
      } else {
        if (options.canReadCrm === false) {
          delete proposal.clientId;
          proposal.leadId = null;
        }
        if (options.canReadDelivery === false) delete proposal.projectId;
      }
      return proposal;
    });
  }

  if (options.canReadCrm === false && changes.proposal && typeof changes.proposal === "object" && !Array.isArray(changes.proposal)) {
    const previousDraft = current.proposal;
    const nextDraft = { ...(changes.proposal as Record<string, unknown>) };
    if (previousDraft && typeof previousDraft === "object" && !Array.isArray(previousDraft) &&
      Object.prototype.hasOwnProperty.call(previousDraft, "leadId")) {
      nextDraft.leadId = (previousDraft as Record<string, unknown>).leadId;
    } else {
      delete nextDraft.leadId;
    }
    merged.proposal = nextDraft;
  }

  return normalizeWorkspaceFinancials(merged);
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
  projectFinancials: "finance.read",
  scopeChangeFinancials: "finance.read",
  timeEntryCosts: "finance.read",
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
  const capabilities = new Set<OrganizationCapability>(
    Object.keys(changes).map((key) => WORKSPACE_MUTATION_READ_CAPABILITIES[key as WorkspaceMutationKey]),
  );
  const hasFinancialFields = (key: string, fields: string[]) =>
    Array.isArray((changes as Record<string, unknown>)[key]) &&
    ((changes as Record<string, unknown>)[key] as unknown[]).some((item) =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item) &&
      fields.some((field) => Object.prototype.hasOwnProperty.call(item, field)),
    );
  if (hasFinancialFields("projects", ["value", "paid", "paymentDue"]) ||
      hasFinancialFields("scopeChanges", ["fee"]) ||
      hasFinancialFields("timeEntries", ["hourlyCostRate"])) {
    capabilities.add("finance.read");
  }
  return [...capabilities];
}
