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
