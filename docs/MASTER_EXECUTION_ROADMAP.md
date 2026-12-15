# Core — Master Execution Roadmap

**Version:** 1.1
**Baseline:** 10 December 2026
**Accountable coordinator:** COO (AI-assisted operating role)
**Final authority:** Founder / Product Owner

This roadmap carries forward the existing product, code and decisions. It is not a restart. All AI leadership positions are operating responsibilities, not claims of 14 human employees.

## Current state

- Product-owner platform direction: Core is intended to become a general B2B SaaS operating system for individuals, projects, businesses, teams and organizations. The initial customer segment is a go-to-market hypothesis, not an architecture restriction. Keep the data model and product extensible across industries.
- The current strategic entry-point hypothesis remains the Client Revenue & Delivery OS for project-based service work. It is not validated product-market fit; see `PRODUCT_STRATEGY_CLIENT_REVENUE_DELIVERY_OS.md`.
- The deployed product now includes personal and organization workspaces, invitations and roles, organization-scoped data, compare-and-swap saves, backup/recovery, CRM, customer profiles and history, proposal sharing and response workflow, project/task management, assigned ownership, milestones, task priorities/dependencies/recurrence, notifications, management overview, global search and CSV exports.
- The proposal flow supports secure client links and manual/client-recorded decisions. It does not claim legally binding e-signature. Email delivery is conditional on configured email service and successful provider response.
- In-app notifications are derived from saved workspace records. There is no background scheduler or push delivery.
- Subscription checkout infrastructure is prepared for Paddle. Subscription-backed plan resolution, configured Pro price validation and Pro-only billing status/portal selection are implemented. Live merchant approval, credentials, checkout acceptance tests and payout verification are not confirmed. Billing must remain disabled until those gates pass.
- Cloudflare D1 and R2 are declared in `app/app.manifest.json` (`db: true`, `r2: true`). The commerce file API uses the private `STORAGE` R2 binding for organization-scoped product file upload/download. Production binding/real-file acceptance still needs confirmation; do not describe it as manually accepted.
- Public account registration is now the default enrollment path, superseding the earlier closed-registration decision. New users create a password, receive a one-time email verification link, and get a personal organization/workspace. Registration fails closed when D1 or email delivery is unavailable. Owner-issued account invitations remain an optional alternative; organization invitations continue to add existing verified accounts to teams. Production email delivery and multi-account isolation remain human acceptance gates.
- Legal/privacy/terms/refund materials are drafts only and must not be published as final legal policies.
- No primary customer interviews, paid pilots, validated conversion, or retention evidence has been recorded. Market research so far is desk research.
- Black/customer session separation is deployed (PR #74; deployment #48962695843) and the Black entry page no longer exposes the configured owner email (PR #75; deployment #48962941804). The Founder confirmed the two-tab production sign-in/session behaviour works on 12 December 2026; server/API negative tests remain in security hardening. `/black` remains reachable by direct URL; Cloudflare Access is not configured.
- Real multi-account organization browser acceptance, live proposal email delivery, live billing and complete accessibility testing remain unverified. Invitation create/revoke mutations now recheck authority atomically. The Founder has directed that full manual platform acceptance is deferred until the entire platform is built; continue automated engineering safeguards during development.
- Production deployment runs automatically on pushes to `main` that change `app/**` or the deployment workflow; it can also be started manually.

## Execution sequence and gates

| Phase | Priority | Accountable owner | Supporting roles | Deliverable | Exit / success criterion | Dependency / stop condition |
|---|---|---|---|---|---|---|
| 0. Leadership integration | P0 | COO | All leads | 14-role charter, ownership map, decisions register and one task queue | Every active workstream has one owner, hand-off and acceptance test | This phase is documented; keep it active as governance |
| 1. Segment validation | P0 | Product Strategy | Market Research, Customer Discovery, Sales, Finance | Validate the Client Revenue & Delivery OS hypothesis against adjacent niches; use `MARKET_SEGMENT_SCORECARD.md` and `CUSTOMER_DISCOVERY_KIT.md` | 15–20 consent-based interviews; 5 observed workflows; repeated urgent problem, current workaround/spend and credible pilot intent | The selected creative segment remains provisional; change niche if observed evidence is weak |
| 2. Offer and paid-intent test | P0 | Product Management | Customer Discovery, Sales, Finance, CMO | One clear promise, demo, offer and transparent pilot terms | 5–10 qualified pilot users; seek real paid commitments only when legal/payment conditions allow; record objections | No paid claim or charge before adult/legal/payment gates; compliments do not pass this gate |
| 3. Product wedge decision | P0 | Product Strategy | Product, Design, Engineering, Research, Finance | Compare the current product with at least four alternatives, including one unrelated category; select continue/narrow/pivot/stop only on evidence | Decision tied to observed workflow and purchase behaviour, with kill criteria | If another niche has stronger evidence, re-scope before new feature work |
| 4. Experience iteration | P0 | Design Director | Design Council, Product Strategy, Customer Discovery, Engineering, QA/Security | Evolve My Day and connected client-to-collection workflows within the locked brand; prototype only where user evidence calls for it | Five representative users identify and complete the next action without coaching; accessibility and responsive checks pass | No wholesale rewrite or brand changes; reverse features that fail validation |
| 5. Minimum product hardening | P1 | CTO | Engineering, Design, QA/Security | Resolve only workflow blockers found in pilots; preserve useful domain logic and data recovery | Critical tasks completed without coaching; no critical data-loss/security defects; rollback and backup verified | No speculative features, AI chatbot, accounting suite or team collaboration expansion |
| 6. Brand system | P1 | CBO | Design Council, CMO, Product Strategy | Brand audit, positioning, original logo family, color/type system, voice and implementation kit | Brand works at favicon, app icon, web, product UI and marketing sizes; name/positioning supported by market fit | Do not rename for novelty; wait for product-direction decision |
| 7. Distribution test | P1 | CMO | Sales, Customer Discovery, Finance, CBO | One organic distribution experiment aimed at the selected niche | Qualified leads, source attribution, landing conversion and activation measured | No paid ads under the capital cap; stop channels that generate attention without qualified demand |
| 8. Account and recovery design | P0 before paid onboarding | CTO | Product Strategy, QA/Security, Product Design | Seamless public account creation and recovery | Public registration, personal workspace provisioning, email verification, one-time tokens, rate limits, recovery and two-account isolation | Public signup stays disabled if email verification is unavailable; require verified email before sign-in |
| 9. Legal and merchant readiness | P0 before billing | Authorized adult business owner | Finance, QA/Security, COO; provider support as needed | Confirm operator, seller eligibility, legal policies, payout route, provider approval and support details | Adult owner completes all provider identity/business/tax/payout checks; policies match actual product and counsel review | AI team cannot submit identity, accept legal terms, or verify payouts on behalf of the owner |
| 10. Payment acceptance | P0 after Phase 8 | CTO | Engineering, QA/Security, Finance | Sandbox and controlled live payment lifecycle | Checkout, signed webhook, entitlement, cancellation, refund and payout reconciliation pass | Keep billing disabled until credentials are configured and all tests pass |
| 11. Controlled launch | P1 | COO | All leads | Limited release to validated pilot cohort | Activation, repeat use, support load, refunds, retention and contribution economics meet thresholds | Do not scale acquisition before product and support quality are stable |
| 12. Scale decision | P2 | Product Strategy | CMO, Sales, Finance, CTO, COO | Evidence-based scale/pivot/stop recommendation | Repeatable acquisition, positive contribution margin, retention and reliable settlement | Scale only what works; do not use the $1m target as a reason to ignore unit economics |

## Immediate queue

| ID | Priority | Owner | Deliverable | Timebox | Acceptance criterion | Status |
|---|---|---|---|---|---|---|
| Q-013 | P1 | Product Marketing + Product Design + Frontend + Product | Dedicated pre-login CORE Product Overview page, using Claude's Product Overview as a structural benchmark (`https://claude.com/product/overview`) | After the next operational workflow reliability pass; coordinate with positioning validation | Dedicated `/product/overview` route in the fixed public menu; clear end-to-end client-to-cash story; capability groups organized by user outcome; authentic CORE UI and practical scenarios; accurate live-vs-roadmap labels; links to features, pricing and signup; responsive, accessible, SEO-ready; approved brand; original copy/assets and no unsupported product claims | Planned — added 14 Dec 2026 |
| Q-015 | P1 | Product Architecture + Product Design + CTO + QA/Security | Build the CORE Organization Map: permission-aware structure, people, work, systems, task-first routes and explicit organization connections | Architecture → route/capability inventory → server enforcement → map surfaces → dual-consent network | `docs/product/ORGANIZATION_OPERATING_MAP_SPEC.md`; `docs/product/ORGANIZATION_AUTHORIZATION_INVENTORY.md`; server-enforced capabilities, canonical-data projection, accessible tree/list, test-account isolation and dual-consent scoped grants | Architecture and full 54-route inventory complete; typed compatibility catalog integrated into six sensitive route families and workspace read/write gates; PR #222 centralizes workspace capability checks with compatibility preserved. Main CI run `49302963542` and production deployment `49302963468` passed. Mutation design is documented in `docs/product/ORGANIZATION_WORKSPACE_MUTATION_CONTRACT.md`; implement the shared registry, additive mutation endpoint and baseline/diff client protocol, then migrate all direct snapshot writers before introducing granular access controls. |
| Q-014 | P1 | Product + Engineering + QA/Security | Provide realistic, module-specific test subjects and seeded records inside the Founder-created CORE test accounts whenever a new system/module is introduced | Standard for all new modules; audit existing modules after the foundation is in place | Seed only explicitly designated test accounts/workspaces; realistic linked records across the module's lifecycle; conspicuous TEST/DEMO labelling; deterministic idempotent seeding and safe reset; never seed or mutate real customer accounts; no real personal data, payment activity, outbound email or external side effects; tests cover authorization, isolation, repeat runs and reset | Approved — 14 Dec 2026; implementation not started |

| ID | Priority | Owner | Deliverable | Timebox | Acceptance criterion | Status |
|---|---|---|---|---|---|---|
| Q-009 | P0 | Product + Engineering | Replace the generic daily mission with a record-derived My Day action queue | Initial iteration | Priorities are grounded in saved records, explain why they appear, link to source workflows, support safe task completion and show honest empty states | Implemented; regression tests, CI, production build and deployment passed; five-user workflow validation remains open |
| Q-010 | P0 | Customer Discovery + Product Strategy | Validate whether My Day solves a recurring daily job for direct-client creative professionals | Before expanding scope | Five observed workflows and five unassisted task tests; track repeated use and pilot intent | Human-led research required |
| Q-011 | P0 | CTO + QA/Security | Verify Black/customer sessions remain independent across two tabs, refreshes, sign-in links, logout and protected APIs | Before treating admin isolation as accepted | Browser test matrix passes for both identities; no cross-session or cross-API access; evidence recorded | Founder-confirmed browser acceptance passed 12 Dec 2026; server/API negative tests remain open |
| Q-012 | P1 | Product Management + Engineering | Define lightweight opportunity and follow-up data model | After first discovery cycle | Prospect-to-client-to-proposal transition without duplicate entry; migration/export/import tests pass | Planned; not started |

| ID | Priority | Owner | Deliverable | Timebox | Acceptance criterion | Status |
|---|---|---|---|---|---|---|
| Q-001 | P0 | COO | Integrate leadership charter, owners and operating cadence into central docs | Now | Team doc, decision log, queue and roadmap agree | Complete — documentation updated |
| Q-002 | P0 | Product Strategy | Create comparable niche scorecard for 3–4 segments | Next research cycle | Criteria and evidence grades are explicit; no unsupported TAM claims | Complete — primary validation still open |
| Q-003 | P0 | Customer Discovery | Build ethical interview and workflow observation plan | Before outreach | Consent, neutral questions, note template and recruitment criteria ready | Complete — human-led outreach required |
| Q-004 | P0 | Finance | Stress-test the USD 1m target and build evidence-based base/upside/downside scenarios | Before revenue forecast | Gross sales, collected cash, gross profit and net profit are distinct | Partial — transaction math complete; funnel assumptions need evidence |
| Q-005 | P1 | CBO | Audit name, positioning and create original visual identity | After product-direction decision | Original logo family and usable identity assets; name decision evidence-based | Sequenced after customer validation to avoid premature rebranding |
| Q-006 | P0 | CTO + QA/Security | Implement public account creation and recovery | Before paid onboarding | Public registration, email verification, safe password creation, personal workspace provisioning, recovery and rate-limit tests | Implemented in feature branch; CI and production email acceptance pending |
| Q-007 | P0 | Finance + authorized adult owner | Confirm Paddle seller eligibility and payout route using actual legal business details | Owner-controlled | Written provider decision and verified receiving-bank feasibility | Owner action required |
| Q-008 | P0 | Authorized adult owner + legal reviewer | Finalize actual operator details and review policies | Before paid onboarding | No placeholders; published wording matches deployed behaviour and law | Owner/legal action required |

## Revenue target stress test

USD 1,000,000 of gross sales in 30 days would require approximately:

- 52,632 purchases at USD 19 each;
- 10,102 purchases at USD 99 each; or
- 2,005 purchases at USD 499 each.

These are simple gross-sales divisions, not forecasts. They exclude refunds, chargebacks, taxes where applicable, processor fees, discounts, failed payments and operating costs. The product currently has no validated paying customer base. Finance must build base, upside and downside scenarios; the base case must use evidence, not the aspirational target.

## Guardrails

- Starting capital: maximum RWF 10,000. Default to no new spend.
- No paid acquisition unless a funded and approved budget exists.
- No claims of interviews, testimonials, customer numbers, conversion, revenue or retention unless supported by records.
- No paid subscriptions until account creation/recovery, legal policy, merchant approval and payment lifecycle are ready.
- Do not count contracted revenue as collected revenue.
- Do not store payment-card data; use provider-hosted checkout.
- Do not use a false country, borrowed identity, proxy account or misleading business details to pass payment-provider checks.
- QA/Security can block release; Finance can block unsound economics; Founder retains reserved decisions.

## Reporting standard

The COO updates this roadmap and `AGENT_WORK_QUEUE.md` after each material decision or task completion. The Founder receives only escalations requiring a reserved decision, authorized human action, legal/financial approval, identity verification, external credentials or acceptance of provider terms. Routine priority changes remain internal.

## Customer experience and sustainable growth gates — 10 December 2026

The mandatory operating standard is `CUSTOMER_EXPERIENCE_AND_GROWTH_STANDARD.md`. Apply it to every candidate product, not just the current Core concept.

1. **Discover:** define a narrow target customer and observe the real workflow. Do not infer product demand from design preference or competitor feature lists.
2. **Design:** Apple-inspired purpose, agency, responsibility, familiarity, flexibility, simplicity and craft; Google-inspired research, accessible design systems and adaptive layouts. Prototype only the validated core task.
3. **Verify:** at least five target users complete the critical task without coaching; accessibility, responsive, data-safety, state-completeness, trust and recovery gates pass.
4. **Instrument:** define acquisition, activation, repeat use, referral, conversion and retention events before launch. Set a primary metric and guardrails for each experiment.
5. **Scale carefully:** use small experiments, cohorts and rollback. Scale acquisition only when retention, customer outcomes, reliability and unit economics support it. Do not optimize clicks or signups as substitutes for value.
6. **Protect trust:** no dark patterns, fake testimonials, false urgency, hidden fees, forced sharing or misleading payment/cloud status. Cancellation and data export must remain understandable.

The named Apple, Google and Meta roles are internal AI-assisted perspectives based on public materials, not official representatives or endorsements.


## Live engineering state — 14 December 2026

- PR #214 Store Page verified-custom-domain canonical URL guard is merged and deployed.
- PR #215 Pages editor persistent responsive live preview is merged and deployed.
- PR #216 five-stage CRM lead pipeline, follow-up tracking, owner assignment, next actions and My Day/export integration is merged and deployed.
- Main SHA `960ca505278e7173ff6b6dbc18ed76d034edcad6`; Core CI run `49291672315` and production deployment run `49291672346` completed successfully. Deployment included production database migration safety/restore point, endpoint verification, Lighthouse measurement and signed release recording in Black.
- Manual browser, keyboard, screen-reader and responsive acceptance remains deferred to the final platform-wide test phase, as directed.

## Live engineering state — 13 December 2026

- PR #168 Guided Setup is merged and deployed; migration 0021 is applied in production.
- PR #171 subscription-backed Pro entitlement resolution is merged and deployed.
- PR #172 workspace plan-resolution consistency is merged and deployed.
- PR #173 Paddle Pro price validation is merged; main CI and production deployment are running at this checkpoint.
- PR #170 competitor intelligence remains preliminary, open and non-blocking.
- Cloud workspace sync is currently available to verified non-demo accounts and is not a Pro-exclusive feature.


## Security hardening updates — 13 December 2026

- PR #179 aligns billing status and customer-portal selection with the configured CORE Pro product boundary and rate-limits portal-session creation. It is deployed and production endpoint/Lighthouse/release-recording checks passed.
- PR #180 closes organization invitation create/revoke authorization races by checking current owner/admin membership inside the write statements. Core CI and public-site validation passed; production deployment is in progress at this checkpoint.
- Keep manual two-account organization acceptance for the final platform-wide testing phase, as directed by the Founder.


## Organization Map engineering continuation — 14 December 2026

- PR #226 — changed-key browser autosave — merged; main-branch Core CI and production deployment passed.
- PR #227 — atomic role rechecks for direct and legacy snapshot writers — merged; main-branch Core CI and production deployment passed.
- PR #229 — ongoing typed capability-catalog migration across invitations, member management, Pages, publication history, publishing, website API credentials and storefront order operations. Automated validation is pending.
- Preserve existing customer data and the owner/admin/member compatibility policy throughout the migration.
- Do not enable granular My Access or claim module-level isolation while the legacy full-snapshot endpoint remains available to organization members.
- Next: complete route parity and regression tests, then inventory and migrate every remaining workspace snapshot writer before safely retiring the legacy write path.


## Organization Map security progress — 14 December 2026

- PR #230 — atomic current-role checks for website credentials and Commerce order updates — merged; both automated validation suites passed.
- PR #231 — atomic current-role checks for Page creation/edit/archive/publish/unpublish/restore and associated records — merged; Core CI and public-route validation passed. Cloudflare Worker deploy completed, but the post-deploy endpoint check failed on DNS resolution for `core.crt.rw`; production release verification remains open.
- PR #232 — atomic role checks for Website Connect management and enquiry linking — pending automated validation.
- Next: complete Website Connect and custom-domain mutation checks, audit all remaining signed-in workspace writers, then retire or safely restrict the legacy full-snapshot write route before enabling granular employee access.


## Business mutation authorization continuation — 14 December 2026

- PR #235 — custom-domain mutation authorization — merged; automated validation passed. Production release status remains subject to the separate deployment endpoint verification.
- PR #236 — Store Page, private Commerce files, payment connection and proposal-link mutation-time role checks — pending automated validation.
- Continue route-by-route authorization parity and race-condition review. Preserve the current owner/admin/member policy and keep granular My Access disabled until all shared-snapshot writers are migrated and the legacy full-snapshot route is safely retired or restricted.


## Production email delivery release gate — 14 December 2026

- The latest production readiness snapshot reports `databaseConfigured=true` and `databaseAvailable=true`, but `emailDeliveryConfigured=false` and `emailLinksEnabled=false`. Consequently, public account registration and password-reset links are correctly disabled by the readiness contract.
- `MAIL_FROM` is already set in the production Wrangler configuration. The missing Worker secret is `RESEND_API_KEY`.
- PR #238 (pending): require `RESEND_API_KEY` as a GitHub Actions repository secret before production migrations/deployment, then synchronize it to the production Worker without logging its value.
- Do not weaken or remove the production readiness contract to make deployment appear successful. If the repository secret is absent, the workflow must stop before migrations and report the exact configuration requirement.


## Organization Map and production readiness update — 14 December 2026

- PR #237 merged the first membership-scoped Organization Map with Structure, Work, Systems and My Access lenses.
- PR #239 merged workspace switching from the list of organizations the signed-in person already belongs to. Switching preserves separate workspace data and permissions; it does not create a cross-organization link or share records.
- My Access remains a projection of the current owner/admin/member compatibility policy. It is not a custom permission editor. Differentiated employee/team/resource grants remain a separate implementation phase.
- PR #238 merged a production deployment gate requiring the `RESEND_API_KEY` GitHub Actions repository secret and synchronizing it to the Worker. The deployment correctly stops before migration/deploy when the secret is missing.
- Main SHA after PR #239: `e7453f55695b28ca3a698dfcee375f1d79a91feb`. PR Core CI and public-route validation passed; main Core CI run `49322421586` was still running at the checkpoint.
- Production verification remains blocked: deployment run `49322421385` failed at the missing email-secret preflight. PR #237's earlier deployment uploaded the Worker but failed endpoint readiness verification. No production release claim is permitted.
- Required owner action: add the existing Resend API key as GitHub Actions repository secret `RESEND_API_KEY`, never in chat or source control, then rerun and verify the complete production release workflow.


## Organization Map Phase 2 — module-level read boundaries and access profiles — 14 December 2026

Q-016 is now the next P0 security workstream. A code audit found that the organization workspace GET endpoint returns the complete canonical snapshot to every member with `workspace.read`. The existing per-domain mutation capabilities do not yet provide read confidentiality.

The snapshot contains cross-domain references. Read isolation must therefore use a server-owned projection with safe redacted references, not naïve array omission. The same policy must cover search, dashboards, notifications, exports, import, restore and local recovery.

The design and rollout sequence are documented in `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`. Preserve existing role defaults during migration. Custom access profiles, team scopes and module confidentiality claims remain disabled until all read and write surfaces enforce the same server-side effective capability policy.


## Q-016 read-surface parity checkpoint — 14 December 2026

PR #244 and PR #246 have extended explicit capability enforcement to Guided Setup, Pages, Website Connect and proposal-sharing read endpoints. Both PR validation suites passed, and the changes are merged.

The verified read-surface inventory is recorded in `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`, section 11. The primary remaining issue is the complete snapshot returned by `GET /api/workspace`, plus local global search, notifications/My Day, export and recovery that derive from it. The next implementation slice is the server-side read projection and its redacted-reference contract. Do not enable custom access profiles before that projection and all related read surfaces are safe.


## Latest verification — 14 December 2026

- PR #246 is merged. Its Core CI and public-route validation both passed.
- Main Core CI run `49325009709` completed successfully, including tests, production build and client performance budgets.
- Main deployment run `49325009760` failed at the explicit `RESEND_API_KEY` preflight. The D1 restore point, migrations, Worker deployment, endpoint verification, Lighthouse and release recording were all skipped. Production is not verified.
- PR #247 merged the Q-016 read-surface inventory and access-boundaries design updates at docs commit `7e4907ea383ea63ae83b1ef3afb23e1dd13b371c`.
- Latest application code commit remains `847b0cd619f1dc1c826335c3458d3d24f9385655`; the newer main head is documentation-only.
- The next engineering task remains the server-side projection for `GET /api/workspace`, followed by search, notifications, exports and restore/recovery parity.
- The only external release blocker is still the authorized repository owner configuring the `RESEND_API_KEY` GitHub Actions repository secret. Never request the value in chat or commit it.


## Organization Map Phase 2 — first server-side projection slice

The first Q-016 implementation branch, `feat/organization-workspace-read-projection`, adds domain read capabilities and a server-owned allowlist projection for organization workspace reads. It also requires read+write capability parity for changed-key mutations and full domain read access for complete snapshot restores.

Existing owner/admin/member access is preserved. Delivery and Finance remain a coupled read boundary because financial values are embedded in project records. The API denies mismatched Delivery/Finance grants rather than leaking data.

This is not the completion of Q-016 and does not enable custom access profiles. Import, local recovery, export labeling, derived UI and all direct read paths still require parity work. See `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`, section 12.

## Q-016 verified progress — 14 December 2026

- **PR #249 merged** at `06ddc5705eaa61461f1239d640c0530eeb8d1d38`. Core CI and public-route validation passed. Organization workspace reads now use the server-owned allowlist projection; domain read capabilities were added without changing existing owner/admin/member access.
- The same change requires both domain read and write capabilities for changed-key mutations, preserves redacted CRM/project relationships from the canonical snapshot during writes, and requires complete domain read access plus `workspace.read` and `workspace.restore` for full-snapshot restore.
- **PR #250 merged** at `9463dc58a25ec53e32032e3dccd1c5283001c688`. Core CI and public-route validation passed. Guided Setup now derives all organization assessment counts from the same server-owned projection and fails closed on the Delivery/Finance dependency.
- The Delivery/Finance dependency remains intentional until project financial fields are separated from delivery records. Existing roles still have both capabilities, so no current role loses access.
- Custom access profiles remain disabled. Remaining gates: accessible-view export labeling, stale local recovery/import protection, Guided Setup restricted-state UX, My Day/search/record-picker parity, direct route inventory closure, Delivery/Finance data separation, profile-aware atomic authorization and two-account acceptance.
- Production release remains separately blocked by the missing GitHub Actions repository secret `RESEND_API_KEY`; no deployment or production data migration was performed by these PRs.

## Q-016 recovery and export safeguards — merged 14 December 2026

- **PR #253 merged** at `f9e4fd76a7be6212e33a675c2fdceec16496638b`. Core CI, public website validation and client performance budgets passed.
- Organization workspace GET now reports whether the viewer has a complete workspace view. The app uses a projection-specific transport validator; canonical snapshot validation remains strict for restore/import.
- On explicit 401/403, the app clears in-memory workspace records and does not display the cached organization workspace. Workspace state is reset on organization changes. Local backup files are preserved but are not loaded after an explicit server denial.
- Complete exports are marked `complete: true`; partial exports are marked `scope: "accessible-view"` and `complete: false`. The UI rejects partial accessible-view files as full imports, and partial device state cannot replace a canonical full workspace.
- **Offline limitation remains:** until the server can be contacted, a previously authorized browser cache may remain available. This cannot be revoked remotely while the device is offline. Custom profiles remain disabled until the restricted-role offline-cache policy is resolved.
- Q-016 remains IN_PROGRESS. Next priorities: separate Delivery and Finance data, restricted-state Guided Setup UX, direct read-route parity, record picker/My Day/search review, profile-aware effective capability resolution, import/recovery hardening, and two-account acceptance.
- Production deployment remains separately blocked by missing GitHub Actions secret `RESEND_API_KEY`. These PRs do not deploy or migrate production data.


## Next P0: normalize Delivery and Finance data boundaries

The current canonical workspace embeds project contract value/paid/payment due, scope-change fees and time-entry cost rates inside Delivery records. This prevents safe independent module access. Q-017 defines the normalized collections `projectFinancials`, `scopeChangeFinancials` and `timeEntryCosts`, plus an idempotent legacy normalizer and staged backfill.

The full field map and acceptance tests are in `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`, section 13. Keep Delivery and Finance coupled until the data split and all read/write/restore paths are verified.


## Organization Map Work Paths — continuation on current main (14 December 2026)

- PR #237 established the membership-scoped Organization Map with Structure, Work, Systems and My Access views; PR #239 added safe switching between organizations the signed-in person already belongs to.
- PR #256 merged the normalized Delivery/Finance collections. Delivery and Finance remain coupled in the read projection; custom profiles remain disabled.
- The next Work lens increment adds deterministic Work Paths with ordered steps, preconditions, destination tools and capability-filtered availability for client-to-project delivery, website enquiry-to-proposal, page publishing, online shop/order handling, payment configuration and organization access management.
- Work Paths are navigation guidance only. They do not execute writes, claim persisted progress or bypass destination endpoint authorization.
- Automated owner/admin/member scenarios use synthetic TEST/DEMO fixtures only. Real multi-account browser acceptance remains a later release gate.
- The production release remains blocked by the missing GitHub Actions repository secret `RESEND_API_KEY`; no production migration or Worker deployment was completed by the PR #256 merge.


## Q-017 — independent Delivery and Finance access (14 December 2026)

- PR #256 merged the normalized canonical Finance collections and legacy compatibility normalizer. No destructive production migration was included.
- PR #257 merged the Organization Map Work Paths. The Work lens now presents role-aware navigation guidance while destination endpoints continue to enforce authorization.
- Next: remove the temporary Delivery/Finance read dependency in the server projection, prove independent read confidentiality and cross-domain mutation preservation, then complete UI field gating and derived-surface parity.
- Custom access profiles remain disabled. Do not enable module-level confidentiality until profile-aware authorization, local/offline cache policy, restore/import safeguards and two-account browser acceptance pass.
- Production deployment is still blocked by the missing GitHub Actions secret RESEND_API_KEY; do not bypass the deployment preflight.


## Organization Map capability accuracy — 14 December 2026

- The grouped Work tool directory now opens each tool using its own domain read capability rather than the broad `workspace.read` gate.
- Multi-domain Commerce opens when at least one supported Commerce read surface is available; individual actions remain separately capability-filtered.
- The tool and Work Path builders accept a server-supplied capability decision callback. The current API continues to use the existing owner/admin/member policy; no custom profile or client-supplied grant is accepted.


## Q-017 mutation integrity follow-up — 14 December 2026

- A regression was found in the scope-change cleanup path: normalized Finance rows are keyed by `id`, but Delivery scope-change mutations filtered them using the nonexistent `scopeChangeId` property.
- Correct the key and add a regression test covering editing an existing scope change, removing a deleted scope-change Finance row, creating a zero-value Finance row for a new change, and leaving the original snapshot unchanged.
- This is a data-preservation correction. It does not grant new Finance permissions or enable custom access profiles.


## Finance projection context — 14 December 2026

- Finance-only readers must receive the organization currency even when they do not have general workspace-preference access. Currency is required to interpret project values, expenses and payment records; exposing this one non-sensitive display context does not grant access to notification or other preference data.
- The server projection now treats currency as readable when either Finance or workspace-preference access is present. Regression tests cover Finance-only, preference-only and denied cases.


## Capability-aware workspace navigation — 14 December 2026

- The workspace API now returns the current viewer's server-authorized capability catalog in addition to the workspace-read completeness signal.
- Workspace sections and the desktop/mobile navigation are filtered by the corresponding domain capabilities. Data Management remains visible only when full workspace read access is available.
- The Organization Map is now a direct destination in the workspace menu.
- This is a presentation and navigation control only. Every read and write endpoint continues to enforce authorization independently; client state is never accepted as a grant.
- Custom profiles remain disabled until Finance/Delivery field-level UI, derived read surfaces, offline cache behavior, restore/import and two-account acceptance are complete.


## Q-017 Finance-only employee experience — implementation under review

- Finance-only projections include currency, stable project financial IDs, a derived approved/not-approved flag for scope-change fees and derived time-entry cost amounts. No Delivery descriptions, project names, client details or time logs are returned.
- The Time & Profit and Expenses views now separate Finance-only summaries from Delivery-only time tracking. Finance-only users see generic project references, project value, collected amount, approved scope fees, outstanding balance, labour costs and recorded payments. Delivery-only users can track time without seeing hourly cost rates or profitability.
- Workspace navigation and section availability continue to come from the server-authorized capability catalog. Delivery and Finance sections are filtered independently; direct navigation is resolved against the same server-supplied list.
- Accessible-view exports include normalized Finance collections so a Finance-only user does not lose authorized financial records from their export. The file remains marked partial and cannot be imported as a full workspace.
- Partial workspace projections are not written to the offline recovery cache; local-only workspaces retain their existing local recovery behavior. Remaining gates: write-capability-aware controls, all direct read-route parity, full-access cache invalidation audit, restore/import safeguards and two-account browser acceptance. Custom access profiles remain disabled.


## Organization Map Phase 2 — latest verified security checkpoint (14 December 2026)

- PR #267 merged the Finance-only workspace experience at `8e723a66ea0a56bcbd637658551d4d840421330d`. Core CI and public-site validation passed; the production build passed.
- Q-017's normalized Finance data boundaries and independent Delivery/Finance read experience are implemented. Finance-only summaries appear in Expenses with generic project references; Delivery-only users do not receive Finance amounts, rates or profitability.
- Q-016 remains an active P0 security workstream. Direct read-route parity, write-control parity, restricted-view offline-cache policy, restore/import review, derived read-surface parity and two-account acceptance remain open.
- Custom access profiles remain disabled. Existing owner/admin/member compatibility is preserved; do not infer granular employee privacy from navigation alone.
- The merge-triggered production workflow stopped at the required `RESEND_API_KEY` preflight. D1 restore, migrations, Worker deployment and production verification were skipped. Production is not verified for PR #267. The authorized repository owner must configure the existing secret before rerunning the protected release workflow.
- Next: audit organization-scoped read and mutation endpoints against the typed capability catalog, add allow/deny tests, and keep public/customer/service/Black principal boundaries distinct.


## Organization Map Phase 2 — Guided Setup access awareness (14 December 2026)

- PR #269 merged the access-aware Personal Onboarding increment. Guided Setup receives the server-authorized available workspace sections from the authenticated membership role.
- Recommendations for modules outside the viewer's current access are marked as restricted and link to Organization Map for access review rather than directing the user into an unavailable module.
- Finance/project-economics recommendations route to Expenses, which supports the Finance-only ledger.
- Core CI and public website validation passed. This is guidance and navigation only; API authorization remains authoritative.
- Next: complete organization-scoped direct read-route and write-control parity. Keep custom profiles disabled until offline-cache policy, restore/import safeguards and two-account acceptance are complete.
- Production release remains blocked by the required GitHub Actions secret `RESEND_API_KEY`; no production deployment is verified for the Finance-only release.



## Verified engineering update — 15 December 2026

The following security and workspace-safety changes have since been merged:

- Finance-only global search and overdue-payment reminders use the Finance projection, generic restricted project references and the Expenses destination (PR #280).
- My Day Finance-only actions use finance-safe records and avoid duplicate actions for users who can read Delivery (PR #281).
- Signed-in workspace reloads no longer hydrate an old private local snapshot before fresh server authorization confirms access (PR #283). This intentionally favors confidentiality over offline display of unverified private data.

Active-session permission revalidation is in progress in PR #284. Its public website validation passed, but Core CI still needs to pass the lazy workspace-route performance budget (85.5 KiB gzip maximum; the latest completed run displayed 85.5 KiB but failed on the unrounded byte count). A further size reduction is awaiting CI. Do not relax the budget or mark the work complete until the full checks pass.

Production deployment remains blocked until the authorized repository owner configures the `RESEND_API_KEY` GitHub Actions secret. This is an operational prerequisite, not a code change; never expose the key in chat or source control.
