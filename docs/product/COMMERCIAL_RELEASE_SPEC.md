# CORE — Commercial and Pricing Release Specification

**Status:** Public product and pricing experiences implemented; paid release remains gated by entitlement, merchant, legal and owner acceptance.  
**Product model:** Free + Pro at initial release.  
**Scope:** Public pricing experience, account upgrade flow, subscription lifecycle and billing administration.

## 1. Launch packages

### Free
- No subscription fee.
- Core customer, client, proposal, quotation, project, task, time, pricing and other currently shipped workflows.
- Verified account access to the private cloud workspace, including cross-device synchronization, is currently available on Free.
- Local export and restore.
- Existing features remain available on Free until a validated, implemented and migration-safe plan boundary is approved.

### Pro
- Paid plan definition is not yet approved for sale.
- The exact included capabilities, usage limits, and support commitments must be implemented and enforced server-side before a price is published.
- Monthly or annual billing may be enabled only after the final entitlement matrix and provider catalog match.
- Subscription management through the payment provider's customer portal.
- Access is activated or changed only after a verified provider webhook is processed.

**Important:** The current workspace API permits cloud access for all verified non-demo accounts. Cloud sync is therefore a current Free capability, not a Pro-exclusive benefit. Do not advertise it as one or remove it from existing Free accounts.

### Later packages
Enterprise and Business are the two named future package previews. Do not introduce separate Studio or Team subscriptions without a deliberate product decision. Neither future package may be advertised as purchasable yet. Shared-workspace memberships exist, but package entitlements, role-specific restrictions, administration, support commitments and customer willingness to pay require further implementation and validation. Do not advertise seat counts or feature limits until the server enforces them.

## Public pricing experience

- The homepage and `/pricing` page show all four packages together: Free, Pro, Enterprise and Business. Both pages use the same shared package cards, regional price selector and monthly/annual selector.
- Proposed Pro, Enterprise and Business price hypotheses are explicitly labelled as proposed and not available to purchase. They are planning figures, not live checkout prices, purchase offers or commitments.
- The dedicated `/pricing` page includes an indicative capability comparison and explains which capabilities are available, proposed or planned.
- `/product`, `/solutions` and `/resources` use the same V5 Core identity, shared navigation pattern and consistent marketing footer.
- If a paid package is approved for sale later, its checkout amount must come from verified live Paddle configuration and match the displayed amount exactly.
- Enterprise and Business remain future packages and cannot be selected for checkout.

## 2. Billing intervals

- Monthly Pro: supported by the current checkout API when its live Paddle price ID is configured.
- Annual Pro: supported by the current checkout API when its live Paddle price ID is configured.
- Quarterly billing: not offered; the current checkout API does not support it.
- Discounts, trials, coupons and installment arrangements are not advertised until they are configured and tested with the provider.

## 3. Price display

The public site and signed-in account page read price labels from the public system-status endpoint. The endpoint returns labels only when the corresponding live billing interval is enabled.

Optional Cloudflare Worker environment variables:
- `PADDLE_PRO_MONTHLY_DISPLAY_PRICE`
- `PADDLE_PRO_YEARLY_DISPLAY_PRICE`

These are display labels only, not Paddle identifiers or payment configuration. They must exactly match the corresponding Paddle product/price, currency and billing interval. Never derive a displayed amount from an opaque price ID. If no label is configured, the interface may say “Price at checkout”; if checkout is disabled, it must say it is not yet available. Do not invent or hardcode a live price.

## 4. Customer journey

1. Visitor reviews all four packages—Free, Pro, Enterprise and Business—on the public landing page, with proposed packages clearly marked as not for sale.
2. Visitor creates an account only when public registration is enabled, or signs in to an existing account.
3. Signed-in Free user chooses an enabled monthly or annual Pro option.
4. Server creates a Paddle transaction and validates the returned checkout destination.
5. Provider checkout collects payment.
6. The signed webhook is queued, verified and processed.
7. Pro access changes only after provider confirmation.
8. Customer can view subscription status and open the provider portal.
9. Cancellation, pause, payment failure and refund states must be accurately reflected; a browser return URL or checkout-completed event alone never grants access.

## 5. Truthful product claims

- Core records payments; it does not process payments from a user's customers.
- Do not market cloud sync as a Pro-exclusive feature until the server enforces that entitlement and existing customer data is protected.
- Do not claim background notifications, automatic email reminders, legally binding e-signatures, certified tax invoices, or durable private file storage unless the relevant capability is implemented and verified.
- Do not claim a team-seat allowance, advanced role-based access, dedicated support or enterprise customization until those commitments are operational.

## 6. Release gates

Paid checkout remains disabled until all are true:
- The Pro entitlement matrix is defined, implemented and enforced by the server; existing customer data is protected during any plan transition.\n- `CORE_PRO_ENTITLEMENTS_READY=true` is set only after entitlement acceptance.\n- The authorized adult business owner confirms seller eligibility and completes merchant onboarding using accurate legal/business information.
- Paddle approves the live website and product.
- Final Terms, Privacy Policy, cancellation/refund policy and support contact are reviewed and approved by the authorized owner and appropriate legal reviewer.
- Live product/price IDs, API key, client token, webhook secret and default payment link are configured in the hosting secret manager.
- Sandbox checkout, signed webhook, idempotency, subscription status, cancellation, failure, customer portal and refund/cancellation handling pass.
- One controlled live transaction and its refund/cancellation path are completed by the authorized owner.
- Finance confirms fees, payout route/timing, tax handling and reconciliation.
- Account registration, email verification and recovery are confirmed in production.
- Production rollback and monitoring are ready.

An assistant or automated workflow must not complete merchant identity verification, accept legal/provider terms, submit personal documents, supply payout information or make financial commitments for the owner.

## 7. Acceptance tests

- Public pricing shows all four packages together, with Free marked available and paid packages marked proposed/not for sale.
- Monthly and annual labels appear only when their corresponding live checkout intervals are enabled.
- Account upgrade buttons show the same configured labels as the public site.
- A disabled interval cannot be selected through the API.
- Checkout never grants access before a valid provider webhook.
- Duplicate and out-of-order webhooks do not corrupt entitlement state.
- Cancellation and payment failure remove or restrict paid access according to provider state.
- Customer portal opens only for an authenticated account with a valid subscription.
- Existing Free/local work remains accessible when billing or account services are unavailable.

## 8. Commercial package roadmap and pricing hypotheses

The proposed commercial concept uses a simple progression. These figures are internal hypotheses for customer discovery and price testing; they are not live prices, commitments or checkout configuration.

| Package | Intended customer | International hypothesis | Rwanda hypothesis | Release status |
|---|---|---:|---:|---|
| Free | Individual getting started | $0 | RWF 0 | Available now; includes verified cloud workspace sync and currently shipped core workflows |
| Pro | Independent professional or owner-operator | $15/month; $150/year | RWF 12,000/month; RWF 120,000/year | Proposed; entitlement matrix and price validation required |
| Enterprise | Small business or growing team | $39/month; $390/year | RWF 35,000/month; RWF 350,000/year | Future package; do not sell or imply fixed seat limits yet |
| Business | Established organization | From $99/month; $990/year | From RWF 90,000/month; RWF 900,000/year | Future package; scope and support model not yet implemented |

The Enterprise label is the current proposed name for the growing-team package. Do not introduce a separate Studio package without a deliberate product decision.

### Payment-plan policy

- Monthly subscription: month-to-month, with cancellation and access-period rules disclosed before checkout.
- Annual subscription: paid upfront; the proposed price points above represent approximately two months free versus twelve monthly payments.
- No quarterly or installment option is currently offered.
- A 14-day no-card Pro trial is a future experiment only. Do not advertise or implement it until trial entitlement, expiry, downgrade, abuse prevention and customer messaging are tested.
- The founding-customer proposal ($10/month or $100/year for the first 25 eligible workspaces, price protected for 12 months) is not active. It requires an approved cohort definition, real availability cap, end date and provider price configuration.
- Proposed prices may be shown publicly only with a clear proposed/not-for-sale disclosure. They must never be represented as live checkout prices or purchase offers.\n- When a paid package is actually approved for sale, its checkout amount must come from verified live Paddle configuration and match the displayed amount exactly.

### Pricing validation

Before fixing the prices, test the problem and offer with qualified prospects. Record the buyer, current alternative, budget/spend, buying trigger, objections, preferred billing interval and willingness to commit. Do not treat compliments or hypothetical survey answers as purchase evidence.

### Package implementation gates

- Define a server-enforced entitlement matrix before Pro checkout is enabled.
- Confirm which current capabilities are genuinely Pro-exclusive; do not sell cloud sync as a Pro-only benefit while verified Free accounts can access it.
- Enforce usage limits on the server, not only in the interface.
- Build and test organization seats, role permissions, administration and support commitments before Enterprise is sold.
- Build and test advanced organization controls, audit, integrations and onboarding operations before Business is sold.
- Keep the public website's future-package section explicitly marked as planned and non-purchasable.
