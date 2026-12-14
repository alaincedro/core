import type { OrganizationCapability } from "./organization-capabilities.ts";
import { normalizeWorkspaceFinancials, validNormalizedWorkspaceFinancials } from "./workspace-financial-normalization.ts";
import { validWorkspaceData } from "./workspace-validation.ts";

/**
 * Server-owned projection of the canonical organization workspace.
 *
 * The canonical D1 snapshot is never modified. This function returns a fresh
 * read model containing only known workspace keys and fields allowed by the
 * viewer's effective read capabilities.
 *
 * Delivery and Finance are separate read domains in the normalized workspace.
 * Delivery projections contain operational records without financial fields;
 * Finance projections contain financial collections and stable IDs without
 * project names, delivery descriptions or other operational details.
 */
export type WorkspaceReadCapability =
  | "crm.read"
  | "proposals.read"
  | "delivery.read"
  | "finance.read"
  | "commerce.catalog.read"
  | "workspace.preferences.read";

export type WorkspaceReadDecision = (capability: WorkspaceReadCapability) => boolean;

export type WorkspaceProjectionResult =
  | { ok: true; data: Record<string, unknown> }
  | {
      ok: false;
      code: "WORKSPACE_FINANCIAL_DATA_INVALID";
      requiredCapabilities: [];
    };

const asArray = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && !Array.isArray(item),
      )
    : [];

const cloneRecords = (records: Record<string, unknown>[]) =>
  records.map((record) => ({ ...record }));

/**
 * Build a permission-filtered view. The callback is supplied by the server
 * from the current membership/profile decision; never accept capabilities
 * from the request or client.
 */
export function projectOrganizationWorkspace(
  canonical: Record<string, unknown>,
  canRead: WorkspaceReadDecision,
): WorkspaceProjectionResult {
  const source = normalizeWorkspaceFinancials(canonical);
  if (!validWorkspaceData(source) || !validNormalizedWorkspaceFinancials(source)) {
    return { ok: false, code: "WORKSPACE_FINANCIAL_DATA_INVALID", requiredCapabilities: [] };
  }
  const canReadDelivery = canRead("delivery.read");
  const canReadFinance = canRead("finance.read");

  const canReadCrm = canRead("crm.read");
  const canReadProposals = canRead("proposals.read");
  const canReadCommerce = canRead("commerce.catalog.read");
  const canReadPreferences = canRead("workspace.preferences.read");

  const projectFinancials = cloneRecords(asArray(source.projectFinancials)) as Array<{ id: number; value: number; paid: number; paymentDue?: string }>;
  const scopeChangeFinancials = cloneRecords(asArray(source.scopeChangeFinancials)) as Array<{ id: number; projectId: number; fee: number }>;
  const timeEntryCosts = cloneRecords(asArray(source.timeEntryCosts)) as Array<{ id: number; projectId: number; hourlyCostRate: number }>;
  const projectFinanceById = new Map(projectFinancials.map((item) => [item.id, item]));
  const scopeChangeFinanceById = new Map(scopeChangeFinancials.map((item) => [item.id, item]));
  const timeEntryCostById = new Map(timeEntryCosts.map((item) => [item.id, item]));
  const projectRecords = cloneRecords(asArray(source.projects)) as Array<{ id: number }>;
  const scopeChangeRecords = cloneRecords(asArray(source.scopeChanges)) as Array<{ id: number; status: string }>;
  const timeEntryRecords = cloneRecords(asArray(source.timeEntries)) as Array<{ id: number; projectId: number; startedAt: string; endedAt: string | null }>;
  const scopeChangesById = new Map(scopeChangeRecords.map((item) => [item.id, item]));
  const timeEntriesById = new Map(timeEntryRecords.map((item) => [item.id, item]));
  // These projection-only summaries let Finance calculate totals without
  // receiving hidden Delivery descriptions, status text or time records.
  const scopeChangeApprovalStates = canReadFinance
    ? scopeChangeFinancials.map((item) => ({
        id: item.id,
        approved: scopeChangesById.get(item.id)?.status === "Approved",
      }))
    : [];
  const approvedScopeChangeFeeTotalsByProject = new Map<number, number>();
  if (canReadFinance) {
    for (const item of scopeChangeFinancials) {
      if (scopeChangesById.get(item.id)?.status !== "Approved") continue;
      const projectTotal = (approvedScopeChangeFeeTotalsByProject.get(item.projectId) ?? 0) + item.fee;
      if (Number.isFinite(projectTotal)) approvedScopeChangeFeeTotalsByProject.set(item.projectId, projectTotal);
    }
  }
  const approvedScopeChangeFeeTotals = [...approvedScopeChangeFeeTotalsByProject.entries()].map(([projectId, feeTotal]) => ({
    projectId,
    feeTotal,
  }));
  const timeEntryCostTotals = new Map<number, number>();
  if (canReadFinance) {
    for (const cost of timeEntryCosts) {
      const entry = timeEntriesById.get(cost.id);
      if (!entry) continue;
      const startedAt = Date.parse(String(entry.startedAt ?? ""));
      const endedAt = entry.endedAt ? Date.parse(String(entry.endedAt)) : Date.now();
      if (!Number.isFinite(startedAt) || !Number.isFinite(endedAt)) continue;
      const seconds = Math.max(0, (endedAt - startedAt) / 1000);
      const costAmount = (seconds / 3600) * Number(cost.hourlyCostRate);
      if (!Number.isFinite(costAmount)) continue;
      const projectTotal = (timeEntryCostTotals.get(cost.projectId) ?? 0) + costAmount;
      if (Number.isFinite(projectTotal)) timeEntryCostTotals.set(cost.projectId, projectTotal);
    }
  }
  const timeEntryCostSummaries = [...timeEntryCostTotals.entries()].map(([projectId, costAmount]) => ({
    projectId,
    costAmount,
  }));
  const projects = canReadDelivery
    ? projectRecords.map((project) => {
        if (!canReadFinance) return project;
        const finance = projectFinanceById.get(project.id);
        return { ...project, value: finance?.value ?? 0, paid: finance?.paid ?? 0, paymentDue: finance?.paymentDue ?? "" };
      })
    : [];
  const scopeChanges = canReadDelivery
    ? scopeChangeRecords.map((change) => {
        if (!canReadFinance) return change;
        const finance = scopeChangeFinanceById.get(change.id);
        return finance ? { ...change, fee: finance.fee } : change;
      })
    : [];
  const timeEntries = canReadDelivery
    ? timeEntryRecords.map((entry) => {
        if (!canReadFinance) return entry;
        const cost = timeEntryCostById.get(entry.id);
        return cost ? { ...entry, hourlyCostRate: cost.hourlyCostRate } : entry;
      })
    : [];
  const data: Record<string, unknown> = {
    clients: canReadCrm ? cloneRecords(asArray(source.clients)) : [],
    leads: canReadCrm ? cloneRecords(asArray(source.leads)) : [],
    projects,
    projectFinancials: canReadFinance ? projectFinancials : [],
    expenses: canReadFinance ? cloneRecords(asArray(source.expenses)) : [],
    tasks: canReadDelivery ? cloneRecords(asArray(source.tasks)) : [],
    timeEntries,
    timeEntryCosts: canReadFinance && canReadDelivery ? timeEntryCosts : [],
    scopeChanges,
    scopeChangeFinancials: canReadFinance && canReadDelivery ? scopeChangeFinancials : [],
    scopeChangeApprovalStates: canReadFinance && canReadDelivery ? scopeChangeApprovalStates : [],
    approvedScopeChangeFeeTotals,
    timeEntryCostSummaries,
    paymentRecords: canReadFinance
      ? cloneRecords(asArray(source.paymentRecords)).map((record) => {
          if (canReadDelivery) return record;
          const { id, projectId, amount, date, method } = record;
          return { id, projectId, amount, date, method };
        })
      : [],
    digitalProducts: canReadCommerce ? cloneRecords(asArray(source.digitalProducts)) : [],
    notificationReadIds: canReadPreferences ? [...(Array.isArray(source.notificationReadIds) ? source.notificationReadIds : [])] : [],
    mutedNotificationCategories: canReadPreferences ? [...(Array.isArray(source.mutedNotificationCategories) ? source.mutedNotificationCategories : [])] : [],
  };

  if (canReadProposals) {
    const proposals = cloneRecords(asArray(source.savedProposals));
    if (!canReadCrm) {
      for (const proposal of proposals) {
        // Proposal content remains in the Proposals domain, but CRM record
        // identifiers are not exposed as a way to enumerate hidden CRM data.
        delete proposal.clientId;
        proposal.leadId = null;
      }
    }
    data.savedProposals = proposals;
    if (source.proposal && typeof source.proposal === "object" && !Array.isArray(source.proposal)) {
      const proposal = { ...(source.proposal as Record<string, unknown>) };
      if (!canReadCrm) proposal.leadId = "";
      data.proposal = proposal;
    }
  } else {
    data.savedProposals = [];
  }

  if (canReadDelivery && !canReadCrm) {
    // Projects can still be used for delivery, but CRM client details cannot
    // be inferred through denormalized project fields.
    data.projects = (data.projects as Record<string, unknown>[]).map((project) => {
      const safeProject: Record<string, unknown> = { ...project, client: "Restricted client" };
      delete safeProject.clientId;
      return safeProject;
    });
  }

  if (!canReadDelivery && canReadProposals) {
    // Accepted proposal links must not reveal hidden project identifiers.
    data.savedProposals = (data.savedProposals as Record<string, unknown>[]).map((proposal) => {
      const safeProposal = { ...proposal };
      delete safeProposal.projectId;
      return safeProposal;
    });
  }

  if (canReadFinance && source.rateInputs && typeof source.rateInputs === "object" && !Array.isArray(source.rateInputs)) {
    data.rateInputs = { ...(source.rateInputs as Record<string, unknown>) };
  }

  // Currency is essential context for interpreting Finance amounts. A Finance
  // reader may receive it without gaining access to unrelated workspace preferences.
  if ((canReadFinance || canReadPreferences) && typeof source.currency === "string") {
    data.currency = source.currency;
  }

  // Intentionally do not spread canonical: newly added keys must be explicitly
  // classified before they can enter an organization member's read response.
  return { ok: true, data };
}

/** The complete first-slice read policy for the supported workspace keys. */
export const WORKSPACE_READ_CAPABILITIES = {
  clients: "crm.read",
  leads: "crm.read",
  savedProposals: "proposals.read",
  proposal: "proposals.read",
  projects: "delivery.read",
  tasks: "delivery.read",
  scopeChanges: "delivery.read",
  expenses: "finance.read",
  timeEntries: "delivery.read",
  projectFinancials: "finance.read",
  scopeChangeFinancials: ["finance.read", "delivery.read"],
  scopeChangeApprovalStates: ["finance.read", "delivery.read"],
  approvedScopeChangeFeeTotals: "finance.read",
  timeEntryCosts: ["finance.read", "delivery.read"],
  timeEntryCostSummaries: "finance.read",
  paymentRecords: "finance.read",
  rateInputs: "finance.read",
  digitalProducts: "commerce.catalog.read",
  notificationReadIds: "workspace.preferences.read",
  mutedNotificationCategories: "workspace.preferences.read",
  currency: ["finance.read", "workspace.preferences.read"],
} as const satisfies Record<string, OrganizationCapability | readonly OrganizationCapability[]>;
