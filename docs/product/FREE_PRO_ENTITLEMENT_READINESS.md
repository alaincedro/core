# CORE — Free and Pro Entitlement Readiness Policy

**Status:** Interim engineering/product baseline — not approval to sell Pro  
**Date:** 13 December 2026  
**Decision owner:** Product Owner; Engineering and Finance maintain implementation evidence

## Executive decision

Keep every currently shipped CORE capability available to Free accounts until a real, customer-validated Free/Pro boundary has been selected, implemented and made safe for existing data.

Do not invent quotas merely because competitors publish them. Do not market cloud workspace synchronization as Pro-exclusive: verified non-demo accounts currently have cloud access. Pro remains proposed and unavailable to purchase. Enterprise and Business remain future packages.

This is a deliberate interim decision. It protects existing users and avoids selling a plan whose value, limits and support cost have not been established.

## Current plan state

| Plan | Current status | Entitlement policy |
|---|---|---|
| Free | Available | All currently shipped features remain available, including verified cloud workspace sync, subject to existing technical safety limits. |
| Pro | Proposed; not for sale | No additional feature or quota is currently promised as an active paid entitlement. Candidate benefits require implementation and validation. |
| Enterprise | Future package; not for sale | Team administration, broader governance and support model remain to be designed and validated. |
| Business | Future package; not for sale | Advanced organization controls, integrations and support model remain future scope. |

## Distinguish technical safeguards from commercial limits

CORE currently has technical ceilings for workspace payload size, record counts, validation and file uploads. These exist to protect system integrity, request processing and storage. They are not commercial tier quotas and must not be presented as such.

No per-plan limits for clients, leads, projects, tasks, team members, storage, exports or integrations are approved in this policy.

A future quota must have:
- A demonstrated customer need and willingness-to-pay rationale.
- A measured operational cost or capacity rationale.
- A clear user-visible counter and warning before the limit is reached.
- Server-side enforcement on every API and background path that can create or modify the resource.
- A safe migration and downgrade path that never silently deletes existing data.
- An export and recovery path that remains available.

## Pro candidate benefits — not yet entitlements

The public pricing draft currently uses broad candidate language:
- More operating capacity.
- Expanded reporting.
- Assisted workflows.

These descriptions are not sufficiently specific to sell. Before any becomes a Pro entitlement, Product must define the exact user outcome, included scope, limitations, support implications and acceptance criteria. Engineering must ship the capability and enforce access server-side. Product must verify the same policy is reflected in UI, API and billing status.

Do not turn existing Free features into paid-only features without an explicit Product Owner decision, customer migration plan and clear notice.

## Billing authority

The server grants effective Pro only when:
1. A subscription record belongs to the authenticated account.
2. Its plan is CORE Pro, matched against the configured monthly or annual Paddle price ID.
3. Its status is `active` or `trialing`.

The webhook signature must be valid and the event must pass idempotency and ordering checks. Browser redirects, client-side flags and user-supplied metadata alone never grant paid access.

The current implementation:
- Resolves account plan from subscription rows.
- Maintains `users.plan` only as a denormalized projection for legacy consumers.
- Validates configured Paddle Pro price IDs before granting new Pro status.
- Uses the same subscription-backed plan policy in personal and organization workspace session queries.

A payment failure or `past_due` status does not currently grant Pro. A grace-period policy has not been approved. Decide and test any grace period before enabling checkout.

Keep `CORE_PRO_ENTITLEMENTS_READY` unset. Do not enable paid checkout until the full release gates in `COMMERCIAL_RELEASE_SPEC.md` pass.

## Downgrade and cancellation safety

When a subscription stops qualifying for Pro:
- Preserve all customer records and existing workspace data.
- Never silently delete, truncate or overwrite records to fit a lower plan.
- Keep account access, data export and recovery available.
- If future quotas are exceeded, block only new resource creation or expansion after clear notice; do not block access to existing records needed for continuity.
- Explain which operation is blocked and how the user can export, archive or upgrade.
- Avoid automatic destructive cleanup.

No current Free/Pro quota requires a downgrade migration because no commercial quota is enabled.

## Enforcement architecture

All future paid entitlements must use one shared server-side policy. Do not duplicate plan-name checks across route handlers.

The policy must:
- Default unknown, missing or malformed plans to Free.
- Require explicit recognized subscription state for Pro.
- Be called by every API, server action, scheduled job and integration that can expose or mutate a gated capability.
- Return a consistent capability description to the client for presentation only; client state is never authoritative.
- Keep authorization and organization membership checks separate from billing entitlements.
- Include automated tests for direct API calls, not only UI visibility.

The current shared plan resolver is a foundation, not proof that all Pro features or quotas are implemented.

## Evidence required to finalize the matrix

Before approving Pro:
1. Complete the non-blocking competitor audit and distinguish proven workflow patterns from competitor-specific limits.
2. Conduct the planned customer interviews and observed workflows; identify which candidate benefits solve a repeated, costly problem.
3. Measure real usage and operational costs of current Free accounts.
4. Select a small number of valuable Pro benefits; avoid a long feature checklist.
5. Define explicit limits only where there is a defensible customer or cost reason.
6. Document cancellation, failed-payment, downgrade, export and recovery behavior.
7. Implement server-side enforcement and automated API-level regression coverage.
8. Verify customer-facing pricing, account status and provider catalog agree.
9. Complete merchant, legal, provider and owner release approvals.

## Explicit non-decisions

This policy does not approve:
- Any new price, discount, trial or founding-customer offer.
- Any seat, storage, client, project, lead, task, automation or API quota.
- Any removal of current Free capabilities.
- Any paid feature that has not been implemented and verified.
- Any claim that Pro checkout or live billing is ready.

## Related records

- `docs/product/COMMERCIAL_RELEASE_SPEC.md`
- `docs/AGENT_WORK_QUEUE.md`
- `docs/PRODUCT_DECISION_LOG.md`
- `docs/MASTER_EXECUTION_ROADMAP.md`
