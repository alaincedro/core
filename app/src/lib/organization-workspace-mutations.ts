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
  timeEntries: "delivery.write",
  paymentRecords: "finance.write",
  digitalProducts: "commerce.catalog.write",
  notificationReadIds: "workspace.preferences.write",
  mutedNotificationCategories: "workspace.preferences.write",
  currency: "workspace.preferences.write",
  rateInputs: "finance.write",
  proposal: "proposals.write",
} as const satisfies Record<string, OrganizationCapability>;

export type WorkspaceMutationKey = keyof typeof WORKSPACE_MUTATION_CAPABILITIES;
export type WorkspaceMutationChanges = Partial<Record<WorkspaceMutationKey, unknown>>;

const recordsForMutation = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    : [];

/** Unknown keys and empty patches fail closed. */
export function resolveWorkspaceMutationCapabilities(
  changes: unknown,
  current?: Record<string, unknown>,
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
  if (current && Array.isArray((changes as Record<string, unknown>).projects)) {
    const nextIds = new Set(((changes as Record<string, unknown>).projects as unknown[])
      .filter((item) => item && typeof item === "object" && !Array.isArray(item))
      .map((item) => (item as Record<string, unknown>).id));
    const removed = recordsForMutation(current.projects).filter((item) => !nextIds.has(item.id));
    if (removed.length) capabilities.add("finance.write");
  }
  if (current && Array.isArray((changes as Record<string, unknown>).scopeChanges)) {
    const nextIds = new Set(((changes as Record<string, unknown>).scopeChanges as unknown[])
      .filter((item) => item && typeof item === "object" && !Array.isArray(item))
      .map((item) => (item as Record<string, unknown>).id));
    const removed = recordsForMutation(current.scopeChanges).filter((item) => !nextIds.has(item.id));
    const financialIds = new Set(recordsForMutation(current.scopeChangeFinancials).map((item) => item.scopeChangeId));
    if (removed.some((item) => financialIds.has(item.id) || Object.prototype.hasOwnProperty.call(item, "fee"))) capabilities.add("finance.write");
  }
  if (current && Array.isArray((changes as Record<string, unknown>).timeEntries)) {
    const nextIds = new Set(((changes as Record<string, unknown>).timeEntries as unknown[])
      .filter((item) => item && typeof item === "object" && !Array.isArray(item))
      .map((item) => (item as Record<string, unknown>).id));
    const removed = recordsForMutation(current.timeEntries).filter((item) => !nextIds.has(item.id));
    const financialIds = new Set(recordsForMutation(current.timeEntryCosts).map((item) => item.timeEntryId));
    if (removed.some((item) => financialIds.has(item.id) || Object.prototype.hasOwnProperty.call(item, "hourlyCostRate"))) capabilities.add("finance.write");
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
  const nextProjectIds = Array.isArray(changes.projects)
    ? new Set(recordsForMutation(changes.projects).map((item) => item.id))
    : null;
  const removedProjectIds = nextProjectIds
    ? new Set(recordsForMutation(current.projects).filter((item) => !nextProjectIds.has(item.id)).map((item) => item.id))
    : new Set<unknown>();
  if (removedProjectIds.size) {
    merged.projectFinancials = recordsForMutation(merged.projectFinancials).filter((item) => !removedProjectIds.has(item.projectId));
    merged.scopeChangeFinancials = recordsForMutation(merged.scopeChangeFinancials).filter((item) => !removedProjectIds.has(item.projectId));
    merged.timeEntryCosts = recordsForMutation(merged.timeEntryCosts).filter((item) => !removedProjectIds.has(item.projectId));
  }
  if (Array.isArray(changes.scopeChanges)) {
    const nextIds = new Set(recordsForMutation(changes.scopeChanges).map((item) => item.id));
    merged.scopeChangeFinancials = recordsForMutation(merged.scopeChangeFinancials).filter((item) => nextIds.has(item.scopeChangeId));
  }
  if (Array.isArray(changes.timeEntries)) {
    const nextIds = new Set(recordsForMutation(changes.timeEntries).map((item) => item.id));
    merged.timeEntryCosts = recordsForMutation(merged.timeEntryCosts).filter((item) => nextIds.has(item.timeEntryId));
  }
  const currentProjectIds = new Set((Array.isArray(current.projects) ? current.projects : [])
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    .map((item) => item.id));
  const projectFinancials = Array.isArray(merged.projectFinancials) ? [...merged.projectFinancials] : [];
  for (const project of Array.isArray(changes.projects) ? changes.projects : []) {
    if (!project || typeof project !== "object" || Array.isArray(project)) continue;
    const record = project as Record<string, unknown>;
    if (currentProjectIds.has(record.id) || projectFinancials.some((item) => item && typeof item === "object" && (item as Record<string, unknown>).projectId === record.id)) continue;
    if (!["value", "paid", "paymentDue"].some((key) => Object.prototype.hasOwnProperty.call(record, key))) {
      projectFinancials.push({ id: record.id, projectId: record.id, value: 0, paid: 0, paymentDue: "" });
    }
  }
  merged.projectFinancials = projectFinancials;
  const currentScopeChangeIds = new Set((Array.isArray(current.scopeChanges) ? current.scopeChanges : [])
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    .map((item) => item.id));
  const scopeChangeFinancials = Array.isArray(merged.scopeChangeFinancials) ? [...merged.scopeChangeFinancials] : [];
  for (const change of Array.isArray(changes.scopeChanges) ? changes.scopeChanges : []) {
    if (!change || typeof change !== "object" || Array.isArray(change)) continue;
    const record = change as Record<string, unknown>;
    if (currentScopeChangeIds.has(record.id) || scopeChangeFinancials.some((item) => item && typeof item === "object" && (item as Record<string, unknown>).scopeChangeId === record.id)) continue;
    if (!Object.prototype.hasOwnProperty.call(record, "fee")) {
      scopeChangeFinancials.push({ id: record.id, scopeChangeId: record.id, projectId: record.projectId, fee: 0 });
    }
  }
  merged.scopeChangeFinancials = scopeChangeFinancials;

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
  timeEntries: "delivery.read",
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
  current?: Record<string, unknown>,
): OrganizationCapability[] | null {
  if (!resolveWorkspaceMutationCapabilities(changes, current) || !changes || typeof changes !== "object" || Array.isArray(changes)) {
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
      hasFinancialFields("timeEntries", ["hourlyCostRate"]) ||
      resolveWorkspaceMutationCapabilities(changes, current)?.includes("finance.write")) {
    capabilities.add("finance.read");
  }
  return [...capabilities];
}
