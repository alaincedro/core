import type { OrganizationCapability } from "./organization-capabilities.ts";

/**
 * Server-owned projection of the canonical organization workspace.
 *
 * The canonical D1 snapshot is never modified. This function returns a fresh
 * read model containing only known workspace keys and fields allowed by the
 * viewer's effective read capabilities.
 *
 * Delivery and Finance are deliberately coupled for this first slice because
 * canonical project records currently embed financial values (value/paid),
 * while Finance records require project references. Until those fields and
 * references are separated safely, either capability without the other must
 * fail closed.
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
      code: "WORKSPACE_READ_DEPENDENCY";
      requiredCapabilities: ["delivery.read", "finance.read"];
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
  const canReadDelivery = canRead("delivery.read");
  const canReadFinance = canRead("finance.read");

  // Project records currently contain both delivery and finance information.
  // Do not guess at redactions: deny this unsupported permission combination.
  if (canReadDelivery !== canReadFinance) {
    return {
      ok: false,
      code: "WORKSPACE_READ_DEPENDENCY",
      requiredCapabilities: ["delivery.read", "finance.read"],
    };
  }

  const canReadCrm = canRead("crm.read");
  const canReadProposals = canRead("proposals.read");
  const canReadCommerce = canRead("commerce.catalog.read");
  const canReadPreferences = canRead("workspace.preferences.read");

  const data: Record<string, unknown> = {
    clients: canReadCrm ? cloneRecords(asArray(canonical.clients)) : [],
    leads: canReadCrm ? cloneRecords(asArray(canonical.leads)) : [],
    projects: canReadDelivery ? cloneRecords(asArray(canonical.projects)) : [],
    expenses: canReadFinance ? cloneRecords(asArray(canonical.expenses)) : [],
    tasks: canReadDelivery ? cloneRecords(asArray(canonical.tasks)) : [],
    timeEntries: canReadFinance ? cloneRecords(asArray(canonical.timeEntries)) : [],
    scopeChanges: canReadDelivery ? cloneRecords(asArray(canonical.scopeChanges)) : [],
    paymentRecords: canReadFinance ? cloneRecords(asArray(canonical.paymentRecords)) : [],
    digitalProducts: canReadCommerce ? cloneRecords(asArray(canonical.digitalProducts)) : [],
    notificationReadIds: canReadPreferences ? [...(Array.isArray(canonical.notificationReadIds) ? canonical.notificationReadIds : [])] : [],
    mutedNotificationCategories: canReadPreferences ? [...(Array.isArray(canonical.mutedNotificationCategories) ? canonical.mutedNotificationCategories : [])] : [],
  };

  if (canReadProposals) {
    const proposals = cloneRecords(asArray(canonical.savedProposals));
    if (!canReadCrm) {
      for (const proposal of proposals) {
        // Proposal content remains in the Proposals domain, but CRM record
        // identifiers are not exposed as a way to enumerate hidden CRM data.
        delete proposal.clientId;
        proposal.leadId = null;
      }
    }
    data.savedProposals = proposals;
    if (canonical.proposal && typeof canonical.proposal === "object" && !Array.isArray(canonical.proposal)) {
      const proposal = { ...(canonical.proposal as Record<string, unknown>) };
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

  if (!canReadDelivery && !canReadFinance && canReadProposals) {
    // Accepted proposal links must not reveal hidden project identifiers.
    data.savedProposals = (data.savedProposals as Record<string, unknown>[]).map((proposal) => {
      const safeProposal = { ...proposal };
      delete safeProposal.projectId;
      return safeProposal;
    });
  }

  if (canReadFinance && canonical.rateInputs && typeof canonical.rateInputs === "object" && !Array.isArray(canonical.rateInputs)) {
    data.rateInputs = { ...(canonical.rateInputs as Record<string, unknown>) };
  }

  if (canReadPreferences && typeof canonical.currency === "string") {
    data.currency = canonical.currency;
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
  timeEntries: "finance.read",
  paymentRecords: "finance.read",
  rateInputs: "finance.read",
  digitalProducts: "commerce.catalog.read",
  notificationReadIds: "workspace.preferences.read",
  mutedNotificationCategories: "workspace.preferences.read",
  currency: "workspace.preferences.read",
} as const satisfies Record<string, OrganizationCapability>;
