/**
 * Server-side plan resolution shared by authenticated account and billing routes.
 *
 * Paid access is granted only while at least one Pro subscription is active or
 * trialing. The users.plan column remains a denormalized projection for legacy
 * consumers; it is not the authority for paid entitlements.
 */
export const EFFECTIVE_PLAN_SQL = `CASE
  WHEN EXISTS (
    SELECT 1
    FROM subscriptions AS active_pro
    WHERE active_pro.user_id = u.id
      AND active_pro.plan = 'pro'
      AND active_pro.status IN ('active', 'trialing')
  ) THEN 'pro'
  ELSE 'free'
END`;

export function hasProEntitlement(plan: string): boolean {
  return plan === "pro";
}

/**
 * Match a Paddle subscription item to a configured CORE Pro price.
 * An absent price catalog must not accidentally revoke existing access, but
 * it must never grant new Pro access either.
 */
export function isConfiguredProPrice(
  priceId: string | null,
  monthlyPriceId?: string,
  yearlyPriceId?: string,
): boolean {
  if (!priceId || (!monthlyPriceId && !yearlyPriceId)) return false;
  return priceId === monthlyPriceId || priceId === yearlyPriceId;
}


/**
 * Initial launch capacity matrix. Free remains useful for a real solo workflow;
 * Pro raises the ceilings to the existing, independently enforced technical
 * workspace limits. These are per-workspace record ceilings, not monthly
 * allowances. Downgrades never remove or hide existing records.
 */
export const WORKSPACE_CAPACITY_LIMITS = {
  free: {
    clients: 25,
    leads: 50,
    activeProjects: 5,
    tasks: 100,
    proposals: 25,
    expenses: 50,
    timeEntries: 1_000,
    scopeChanges: 50,
    paymentRecords: 1_000,
    digitalProducts: 10,
  },
  pro: {
    clients: 500,
    leads: 2_000,
    activeProjects: 500,
    tasks: 2_000,
    proposals: 2_000,
    expenses: 500,
    timeEntries: 10_000,
    scopeChanges: 2_000,
    paymentRecords: 10_000,
    digitalProducts: 500,
  },
} as const;

type WorkspaceCapacityKey = keyof typeof WORKSPACE_CAPACITY_LIMITS.free;

function capacityCount(data: Record<string, unknown>, key: WorkspaceCapacityKey): number {
  if (key === "activeProjects") {
    const projects = Array.isArray(data.projects) ? data.projects : [];
    return projects.filter((project) =>
      Boolean(project) && typeof project === "object" &&
      (project as Record<string, unknown>).status !== "Completed",
    ).length;
  }
  const field: Record<Exclude<WorkspaceCapacityKey, "activeProjects">, string> = {
    clients: "clients",
    leads: "leads",
    tasks: "tasks",
    proposals: "savedProposals",
    expenses: "expenses",
    timeEntries: "timeEntries",
    scopeChanges: "scopeChanges",
    paymentRecords: "paymentRecords",
    digitalProducts: "digitalProducts",
  };
  const value = data[field[key]];
  return Array.isArray(value) ? value.length : 0;
}

export type WorkspaceCapacityViolation = {
  feature: WorkspaceCapacityKey;
  current: number;
  limit: number;
};

export function findWorkspaceCapacityViolation(
  previous: Record<string, unknown>,
  next: Record<string, unknown>,
  plan: string,
): WorkspaceCapacityViolation | null {
  const limits = plan === "pro" ? WORKSPACE_CAPACITY_LIMITS.pro : WORKSPACE_CAPACITY_LIMITS.free;
  for (const feature of Object.keys(limits) as WorkspaceCapacityKey[]) {
    const current = capacityCount(previous, feature);
    const requested = capacityCount(next, feature);
    const limit = limits[feature];
    // Existing over-limit workspaces remain fully editable and exportable.
    // Only net-new capacity beyond the applicable plan ceiling is blocked.
    if (requested > limit && requested > current) {
      return { feature, current: requested, limit };
    }
  }
  return null;
}
