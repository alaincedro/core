# CORE — Free and Pro Entitlement Policy

**Status:** Pro capacity matrix implemented; live checkout remains dependent on the payment gateway's approved live configuration.  
**Date:** 13 December 2026  
**Decision owner:** Product Owner

## Product decision

CORE launches with a useful Free workspace and a Pro plan for independent professionals and growing operators who need more room to manage their work.

Pro's initial paid value is higher workspace operating capacity—not a vague promise of AI, automation, priority support or integrations that are not yet delivered. The same core workflow remains available on both plans. Pro raises the number of records a workspace can actively manage.

The capacity limits below are per workspace, not monthly allowances. They apply to personal workspaces and organization workspaces. Technical validation ceilings remain separate and are never exceeded by either plan.

## Capacity matrix

| Record type | Free | Pro |
|---|---:|---:|
| Clients | 25 | 500 |
| Leads | 50 | 2,000 |
| Active projects | 5 | 500 |
| Tasks | 100 | 2,000 |
| Proposals and quotations | 25 | 2,000 |
| Expenses | 50 | 500 |
| Time entries | 1,000 | 10,000 |
| Scope changes | 50 | 2,000 |
| Payment records | 1,000 | 10,000 |
| Digital products | 10 | 500 |

Completed projects do not consume the active-project allowance. All other counts represent the number of records stored in the workspace.

## Safe limit enforcement

- The server is authoritative. Client-side visibility or local state never grants a higher limit.
- Workspace writes compare the requested state with the saved state before accepting a change.
- Free users can keep reading, editing, exporting and deleting existing records even if a workspace is already above a Free limit.
- Downgrades never delete, hide, truncate or overwrite existing records.
- If an existing workspace is above its new plan limit, the user may continue editing it but cannot increase the over-limit record count until they upgrade or reduce the count.
- A capacity rejection returns a clear error, feature key, current requested count, applicable limit and plan.
- The existing hard technical ceilings in workspace validation remain in force for Pro. Pro is not unlimited.
- Public pricing must show the same capacity matrix as the server. Do not describe these limits as monthly quotas.

## Pro entitlement authority

The server grants effective Pro only when an authenticated account has a CORE Pro subscription matched to a configured monthly or annual Paddle price and the subscription status is active or trialing.

The current billing foundation:
- Creates Paddle transactions for the configured Pro monthly or yearly price.
- Validates the returned checkout destination.
- Accepts only signed Paddle webhooks.
- Queues and processes webhook events idempotently and in event-time order.
- Grants Pro only after a recognized configured Pro price is confirmed.
- Resolves the effective plan from subscription rows, not browser redirects or client flags.
- Provides subscription status and a rate-limited Paddle customer portal.

A payment failure, pause or cancellation removes Pro entitlement when the provider status is no longer active or trialing. The initial policy does not grant a grace period. Existing workspace data remains accessible after downgrade.

## Payment gateway activation

CORE's Pro entitlement and checkout application logic are designed to be ready independently of live merchant credentials. Live checkout remains disabled until the authorized owner completes provider onboarding and configures:
- Paddle live API key.
- Paddle client-side token for the live environment.
- CORE Pro monthly and annual Paddle price IDs.
- Paddle webhook signing secret and webhook destination.
- A valid Paddle default payment link.
- Accurate public display-price labels matching the provider's live catalog.

The production system-status endpoint exposes whether each interval is actually enabled. The public pricing cards and signed-in account page must use this server-reported status and must never imply that checkout is open when any required gateway setting is absent.

An assistant or automated workflow must not complete merchant identity verification, accept legal/provider terms, submit personal documents, supply payout information or make financial commitments for the owner.

## Pricing and positioning

The current proposed price hypotheses remain:
- International: USD 15 monthly or USD 150 annually.
- Rwanda: RWF 12,000 monthly or RWF 120,000 annually.

These amounts become purchase prices only when the authorized owner confirms the corresponding live Paddle products/prices and the production system-status endpoint reports the matching interval as enabled. Do not display a proposed amount as a live checkout price.

Enterprise and Business remain future packages. They are not purchasable and must not be shown as ready.

## Release evidence

Automated coverage must verify:
1. Each Free capacity limit is enforced by the server.
2. Pro receives the expanded capacity only from the authoritative subscription-backed plan.
3. Existing over-limit workspaces can be edited without data loss.
4. New records that increase an over-limit count are rejected with a structured response.
5. A downgrade never deletes or blocks reading/exporting existing data.
6. Paddle price matching is exact and unknown price IDs fail closed.
7. Duplicate and out-of-order provider events cannot corrupt subscription state.
8. Checkout remains unavailable if any required live gateway configuration is missing.
9. Pricing cards and the account page use the same server-reported live interval and price labels.

Full manual end-to-end acceptance testing remains reserved for the final platform-wide testing phase.

## Explicit non-decisions

This policy does not approve:
- Unlimited use or removal of technical ceilings.
- AI credits, automated workflows, premium support or enterprise features.
- A Pro seat allowance or per-seat billing.
- Trials, coupons, discounts, refunds or a payment-failure grace period beyond provider behavior.
- Any sale before live gateway configuration, legal review, provider approval and controlled payment/refund acceptance are completed.
