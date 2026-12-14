import { currentUser, db, json } from "@/lib/accounts.server";
import { EFFECTIVE_PLAN_SQL, findWorkspaceCapacityViolation } from "@/lib/plan-entitlements";

type WorkspaceUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export async function getWorkspaceCapacityCheck(
  database: ReturnType<typeof db>,
  user: WorkspaceUser,
  organizationId: string | null,
  previousData: Record<string, unknown>,
  nextData: Record<string, unknown>,
) {
  let workspacePlan = user.plan;
  if (organizationId) {
    const owner = await database.prepare(
      "SELECT o.created_by AS owner_user_id FROM organizations o JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=? WHERE o.id=?",
    ).bind(user.id, organizationId).first<{ owner_user_id: string }>();
    if (owner?.owner_user_id) {
      const ownerPlan = await database.prepare(
        `SELECT ${EFFECTIVE_PLAN_SQL} AS plan FROM users u WHERE u.id=?`,
      ).bind(owner.owner_user_id).first<{ plan: string }>();
      workspacePlan = ownerPlan?.plan || "free";
    }
  }
  return {
    workspacePlan,
    capacityViolation: findWorkspaceCapacityViolation(previousData, nextData, workspacePlan),
  };
}

export function workspaceCapacityError(
  capacity: Awaited<ReturnType<typeof getWorkspaceCapacityCheck>>,
) {
  if (!capacity.capacityViolation) return null;
  const { workspacePlan, capacityViolation } = capacity;
  const featureLabel = capacityViolation.feature.replace(/([A-Z])/g, " $1").toLowerCase();
  return json({
    error: `Your ${workspacePlan === "pro" ? "Pro" : "Free"} workspace has reached its ${featureLabel} capacity (${capacityViolation.limit}). Existing records remain available. Remove an unused record or upgrade your plan before saving.`,
    code: "PLAN_CAPACITY_LIMIT",
    feature: capacityViolation.feature,
    current: capacityViolation.current,
    limit: capacityViolation.limit,
    plan: workspacePlan,
  }, 403);
}
