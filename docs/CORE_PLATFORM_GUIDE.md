# Core Platform Guide

**Audience:** Product owner, platform administrators and the team maintaining Core  
**Purpose:** One reliable reference for what Core does today, how its workflows connect, what is deliberately limited, and what the finished platform is intended to become.

## 1. Product definition

Core is a multi-tenant B2B SaaS workspace for individuals, businesses, teams, projects and organizations. It connects customer acquisition, sales commitments, delivery, commerce and business visibility in one place.

The product should feel like one coherent workspace, not a collection of separate apps. Users should be able to follow plain-language next steps without learning the internal module structure.

## 2. How Core works today

### Service-business workflow

**Lead → Client → Proposal / quotation → Accepted → Project → Tasks and milestones → Recorded payments and expenses → Completion → Client activity and reporting**

1. Capture a prospect as a lead and record the next follow-up.
2. Convert a won lead into a client or link it to an existing client.
3. Create a proposal or itemized quotation for that client.
4. Share a secure review link when available; the client can review and record an acceptance or decline.
5. An accepted proposal can create or open its related project.
6. Manage delivery through tasks, owners, due dates, priorities, dependencies, milestones, time entries and approved scope changes.
7. Record payments and expenses against the appropriate project.
8. Review the client's connected activity history and the project's contribution estimates.

The client record is the shared relationship source of truth. Leads, proposals, projects and orders should link to it rather than creating repeated customer records.

### Commerce workflow

**Product → Public storefront → Order request → Payment confirmation → Fulfilment → Customer history**

1. Create a product and prepare its public listing.
2. Upload private product files when relevant.
3. Publish the product to the public storefront.
4. A customer submits an order request.
5. A workspace owner/admin reviews the order and records payment confirmation with a reference.
6. Fulfil the order only after payment is confirmed, or cancel it.
7. Link the order to an existing CRM client when the email matches, or add the customer to Clients.

The current order flow is a request-and-manual-confirmation workflow. It is not automated card or mobile-money checkout. Private files are not automatically delivered to customers.

### Website enquiry workflow

The intended shared intake path is:

**Existing website / Core-hosted form / CMS or server integration → Website Inbox → Review original enquiry → Add to Leads when follow-up is appropriate → Link or convert to a CRM client when the relationship is established → Continue sales workflow**

Every submission remains a separate original enquiry. A team member can explicitly add it to Leads; the lead keeps a reference to its source submission, and repeat actions do not create duplicate leads. Client creation remains a separate decision. This preserves the original message and source information without treating every enquiry as a customer.

Website Connect is deployed: the database migrations, hosted form route, browser submission endpoint, Website Inbox and server-to-server API are live. The WordPress adapter is included in the repository but still needs runtime testing against a supported WordPress installation before it is considered fully validated.

## 3. Main workspace areas

| Area | What it is responsible for |
|---|---|
| My Day | Record-derived next actions and priorities |
| Leads | Potential customers and follow-up pipeline |
| Clients | Canonical customer and company records |
| Documents | Proposals, quotations and client decisions |
| Activity | History across linked customer work |
| Projects | Delivery commitments, budgets, scope and milestones |
| Tasks | Assigned work, priorities, dependencies and due dates |
| Money | Pricing assumptions, recorded payments, expenses and contribution estimates |
| Commerce | Product catalogue, storefront, orders and fulfilment |
| More tools | Supporting tools, workspace settings and integrations |
| Black control room | Owner-only platform operations, product inventory and product guide |

## 4. Workspace and access model

- Each organization is a separate workspace with its own records and members.
- A personal workspace is distinct from a team organization.
- Owners and admins manage workspace membership and privileged settings.
- Members use the capabilities granted by their role.
- Server-side permission checks remain authoritative; hiding a button is not security.
- The private Black control room is for platform-owner operations and account/organization metadata. It must not expose customers' private workspace content.
- Workspace owners manage their own business records inside Core. Platform administrators should not browse or edit customer business data through a global superuser interface.

## 5. What is live, limited or planned

Use these labels consistently in the control room:

- **Live:** merged to the production branch and production deployment verified.
- **Limited:** available, but depends on configuration or has a documented capability boundary.
- **Release candidate:** implemented in a branch or pull request, but not yet verified in production.
- **Planned:** documented future work that is not implemented.

A successful build is not a production release. A production deployment is not proof that every external provider or human acceptance test has passed.

## 6. Important capability boundaries

- Manual payment records are tracking records, not payment processing.
- Billing and paid checkout remain unavailable until an authorized business owner completes provider eligibility, legal, merchant, payout and end-to-end payment checks.
- Proposal acceptance is a recorded client decision, not a legally binding electronic signature.
- Quotation tax and totals use values entered by the user; they do not determine tax obligations or replace a compliant tax invoice.
- In-app notifications are derived from workspace records; they do not imply scheduled email, SMS or push delivery.
- Assigning a task identifies responsibility but does not automatically restrict access to every other workspace record.
- Email delivery and account recovery depend on correctly configured email infrastructure.
- Private digital files must not be exposed through public object URLs. Customer delivery entitlements require a separate verified-payment and revocable-access design.\n- The app manifest opts into R2, but the current production Worker deployment does not yet bind `STORAGE`. Commerce private-file upload/download therefore remains a release candidate until a bucket is provisioned and the binding is verified.

## 7. How the finished Core should work

The completed product should keep one consistent customer and organization identity across:

**Website and integrations → Leads and enquiries → CRM clients → Proposals and orders → Projects and fulfilment → Payments and expenses → Reporting and customer history**

The platform should add configurable industry workflows on top of shared records, not build a separate CRM, project manager, finance database or commerce engine for every industry.

### Finished-platform experience

1. A new organization completes a short guided setup and chooses a useful starting workflow.
2. Core explains the next action in context and provides sensible defaults.
3. Website enquiries, referrals, storefront orders and manually entered leads enter a consistent intake system.
4. Customer identity is matched safely and reused across the lifecycle.
5. Proposals, orders and projects move through explicit statuses with an audit-friendly history.
6. Team members see the work relevant to their role, while server-side permissions protect every operation.
7. Payments, provider events, refunds and fulfilment reconcile to the original customer and order/project records.
8. Management reporting traces every figure back to source records and distinguishes actuals from estimates.
9. Integrations use documented, permissioned adapters and one canonical data model.
10. Users can export their data and understand how to cancel, change plans or close an account.

## 8. Product completion roadmap

### Foundation and usability
- Finish the connected service and commerce workflows.
- Keep navigation, My Day, search, empty states and contextual actions consistent.
- Validate core tasks with untrained users and fix observed friction.

### Customer intake and integrations
- Complete Website Connect release and production verification.
- Add server-to-server integrations and CMS adapters through the shared submission model.
- Add configurable intake fields, routing rules and consent-aware follow-up automation without weakening the original submission record.

### Commercial operations
- Complete provider-approved checkout, signed webhooks, refunds, reconciliation and revocable digital fulfilment.
- Keep provider onboarding and legal acceptance with the authorized business owner.
- Separate recorded receipts, provider-confirmed payments, invoices, refunds and estimates.

### Reporting and extensibility
- Add traceable reports across sales, delivery, commerce and cash flow.
- Add configurable industry templates using shared records.
- Add reliable APIs, webhooks and permissioned integration management.

### Trust, reliability and scale
- Complete multi-tenant isolation, recovery, accessibility, audit and security testing.
- Establish support, cancellation, export, retention and incident procedures.
- Scale only after real customer activation, repeat use, retention and unit economics are demonstrated.


## 9. Black platform administration manual

Black is the private platform-owner control room at `/black`. It has its own owner sign-in screen and uses the verified platform-owner identity. It exposes platform-wide account and organization metadata, capability inventory, release readiness and operating documentation. It does not expose private customer workspace records or files. It manages platform-level identity metadata, product readiness and release guidance only.

### Administration sections

- **Overview:** account, verification, organization, workspace and session totals, plus database reachability, email configuration, storage binding and payment readiness. These are safe configuration/connectivity indicators, not proof of successful email delivery or payment settlement. Metrics that depend on optional services must fail independently and must not block the rest of the console.
- **Accounts:** search the complete non-demo account directory and browse it in server-side pages of 50. Inspect email verification, plan, organization count, session count and workspace update metadata. Search spans the full directory, not just the visible page. This is not a customer-content viewer.
- **Organizations:** search and browse the complete organization directory in server-side pages of 50. Inspect organization name, type, owner, member count and workspace update metadata. Search spans all pages. Do not open private workspace records from this directory.
- **Product inventory:** review every tracked capability, its release state, its limitations and the workspace area where the customer manages it.
- **Platform guide:** understand the product lifecycle, present capabilities, planned end state, data boundaries and development sequence.
- **Operations & releases:** review production boundaries, quality gates, deployment requirements, integration acceptance and operational ownership.

### Safe administrative procedure

1. Open `/black`, enter the preconfigured owner email and request a one-time sign-in link. Complete email verification first if the account has not yet been verified.
2. The login screen authenticates the owner account and then checks the server-side Black owner authorization. No separate access-request workflow is part of normal owner sign-in.
3. Review Overview for account and organization trends. Treat unavailable optional metrics as partial service degradation, not as proof that all of Black is unavailable.
4. Use Accounts and Organizations to search and page through all platform identity and membership metadata; private customer workspace records remain tenant-isolated.
5. Manage organization invitations inside the relevant customer workspace; Black does not manage account invitations.
6. Review Capabilities before describing a feature as available to customers.
7. Review Roadmap & operations before deployment or integration announcements.
8. Record product-state changes in this guide and the in-app inventory in the same release.

### Incident handling

- **Owner authorization failure:** confirm the authenticated account is email-verified and exactly matches the configured platform-owner email. Preserve owner-only checks.
- **Overview service failure:** inspect Cloudflare Worker logs for the server-side exception. Do not expose SQL, secrets, database identifiers or stack traces in the browser. If the service-readiness card is unavailable, refresh and inspect `/api/system/status`; an unknown state must not be presented as disabled.
- **Directory query failure:** Black marks the affected account or organization directory as unavailable instead of displaying a false empty state. Check the Worker logs and database binding; the rest of the control room should remain usable.
- **Workspace invitation failure:** keep the remaining control room usable; diagnose the organization-scoped invitation flow separately. Black does not provide account-invitation administration.
- **Data or migration incident:** stop further writes if integrity is uncertain, preserve the available restore point, assess the migration and use the documented recovery process. Never run an unreviewed destructive query against production.
- **External integration failure:** distinguish missing configuration, unreachable infrastructure and failed real-world delivery. Mark the relevant capability Limited or Release candidate until a real end-to-end acceptance test passes.

### Administrative security rules

- Black routes and APIs must enforce platform-owner authorization on the server for every request.
- The configured owner identity must be verified; hiding navigation is not authorization.
- Do not add global access to private customer records as an administrative convenience.
- Never display API keys, session tokens, password data, private object keys or secrets.
- Organization invitations must be scoped to the target workspace and role, short-lived and revocable.
- Keep error responses useful but generic; retain diagnostic details in protected server logs.
- Keep account and organization listings paginated or bounded, and avoid exposing unnecessary personal data.

## 10. Product state and release acceptance

Use one definition everywhere:

- **Live:** merged into the production branch, deployed, and production endpoint checks passed.
- **Limited:** deployed and usable only within the stated configuration or capability boundary.
- **Release candidate:** implemented but missing production infrastructure, real-environment integration testing or a required acceptance gate.
- **Planned:** not yet implemented.

Before moving a capability to Live, verify code review, typecheck, tests, production build, migration safety, restore point, deployment, endpoint smoke checks, authorization behavior and any real-world integration acceptance. Update the inventory and documentation only after the evidence exists.

## 11. Finished-platform operating model

The completed Core platform should behave as one connected operating system:

**Organization setup → Intake → Customer relationship → Commercial commitment → Delivery or fulfilment → Payment and cost reconciliation → Reporting and customer history**

The platform should provide guided setup, contextual next actions, reusable customer identity, configurable workflows, auditable status changes, permissioned integrations, traceable reporting, data export and clear account lifecycle controls. Industry templates should configure the shared system rather than fork its underlying customer, project, order and payment records.

## 12. Release management checklist

Before any feature is marked Live:

- Code is merged to the production branch.
- CI typecheck, tests and production build pass on the merged commit.
- Database migrations are reviewed for forward safety and backup/restore readiness.
- Production deployment workflow succeeds.
- Production endpoint and critical user workflow are verified.
- Security and permission checks are tested.
- External services are tested only when the required owner-controlled credentials and approvals exist.
- Documentation and this feature inventory are updated to match the real release.

## 13. Operating rule

The Black control room tracks platform-level delivery and readiness. Customer organizations manage their own business operations inside their workspaces. Keep those responsibilities separate, preserve customer data isolation, and never label a planned or partially configured capability as live.


## 14. Audit and release history

Black's audit history is an append-only record of selected platform-owner authentication events. It stores event time, actor identity, event type and limited operational metadata. It must never store passwords, magic-link tokens, session tokens, API credentials, customer workspace content or private files. Audit access is protected by the same verified owner authorization as the rest of Black. Audit writes are best-effort and must not interrupt a successful authentication flow; storage failures are reported to protected Worker logs.

The first recorded events are owner verification-link delivery, owner sign-in-link delivery, successful owner email verification and successful owner magic-link sign-in. This is not yet a complete audit of every administrative action. Expand event coverage when new platform controls are introduced.

Production release history must only show deployments backed by a trusted deployment event source. A merged pull request or successful CI run is not, by itself, proof that production deployment and endpoint verification completed. Until authenticated deployment-event ingestion is configured, Black labels release history as not connected and does not fabricate or infer production release records. The deployment integration requires a secret shared between the production Worker and GitHub Actions, secure signature verification, replay protection and an explicit secret-configuration step before it can be enabled.


## 15. Verified production release reporting

Black can display production releases only after the deployment workflow has completed its production endpoint checks and submitted a signed event to `/api/black/releases`.

The reporting path is:

1. GitHub Actions builds and deploys the Worker.
2. The workflow synchronizes the shared `BLACK_RELEASE_WEBHOOK_SECRET` from the GitHub Actions `production` environment to the Worker as a Worker secret.
3. The workflow verifies public routes, account/email configuration, Black's unauthenticated data boundary and the Website Connect API guards.
4. Only after those checks pass, the workflow creates a small deployment record and signs `timestamp.payload` with HMAC-SHA256.
5. The Worker checks the signature, a five-minute timestamp window, the expected repository/workflow/branch/environment and successful conclusion. D1's unique `(github_run_id, run_attempt)` constraint makes retries idempotent.
6. Black reads release records through a separate API protected by the verified platform-owner session.

### One-time secret setup

In GitHub, open the repository's Settings → Environments → production → Environment secrets. Add a secret named `BLACK_RELEASE_WEBHOOK_SECRET` containing a newly generated random value of at least 32 bytes. For example, generate one locally with `openssl rand -hex 32`, then paste the generated value into the GitHub secret field. Do not commit it, send it in chat, or put it in a workflow file. The deployment workflow synchronizes it to the production Worker automatically on the next deployment.

Until this secret is configured, deployment continues normally but release reporting is deliberately skipped and Black shows **Secret required**. No release history is inferred from pull requests or CI results. The signed ingestion endpoint is not publicly readable; its GET method requires the verified platform owner.
