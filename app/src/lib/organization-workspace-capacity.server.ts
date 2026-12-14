import { currentUser, db } from "@/lib/accounts.server";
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
