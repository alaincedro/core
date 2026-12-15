# Core — Internal Agent Work Queue

**Named in-chat continuation profile:** BIG C. Its operating profile is `docs/agents/PROJECT_CONTINUATION_AGENT.md`; its cross-chat state protocol is `docs/agents/BIG_C_SESSION_HANDOFF.md`. All project execution is now led from the active ChatGPT conversation. The former external GitHub Actions runner and scheduled checkpoint coordinator have been removed. Preserve MAIL C and the other project capabilities. Human-led and approval-gated tasks remain explicitly blocked until the authorized person completes them.

**Purpose:** Single operational queue for the 14-position AI-assisted leadership model. These are delegated role responsibilities, not claims of separate human employees.

## Current engineering PRs — verified 14 December 2026

- **#215** Pages editor persistent responsive live preview — merged; Core CI and production deployment passed.
- **#216** CRM five-stage lead pipeline, next actions, owner assignment, follow-up dates and contact history — merged; Core CI, production build, performance budgets, database migration safety, production endpoint checks, Lighthouse and signed Black release recording passed.
- **#220** Organization Map architecture and first-pass authorization inventory — merged into `main`.
- **#221** Typed organization capability compatibility catalog and first sensitive-route migration — merged into `main`; automated checks passed.
- **#222** Centralized capability checks for organization workspace reads/writes — merged into `main`; PR Core CI and public-route validation passed. Main CI run `49302963542` and production deployment run `49302963468` completed successfully, including production endpoint verification, Lighthouse and signed release recording.
- **#214** Store Page canonical URL only advertises a custom domain after DNS and SSL verification — merged and deployed.
- PR #217 Management Overview now shows overdue lead follow-ups as a direct link to Leads; merged at main SHA `b90e1115009f08f0d7670c9c65769bf8cd8979bb`. Core CI and public-site validation passed. Production Worker deployment and endpoint verification for run `49293896316` passed; Lighthouse measurement and signed Black release recording are still in progress.
- PRs #214–#216 remain verified on main SHA `960ca505278e7173ff6b6dbc18ed76d034edcad6`; deployment run `49291672346` completed successfully.

- **#168** Guided Setup for workspace users and Black Admin — merged and deployed; migration `0021_guided_setup.sql` applied.
- **#171** Server-authoritative Pro entitlement resolution — merged and deployed; account plan derives from active/trialing Pro subscriptions.
- **#172** Workspace plan-resolution consistency — merged and deployed; personal and organization workspace queries share the subscription-backed plan policy.
- **#173** Paddle Pro price validation — merged and deployed; new/updated Pro access requires an exact configured monthly/yearly price ID.
- **#175** Roadmap/handoff reconciliation — merged.
- **#177** Free/Pro entitlement readiness policy — merged; all currently shipped capabilities, including verified cloud sync, remain Free until a validated boundary is implemented. No plan quotas are approved.
- **#179** Billing status/portal product boundary — merged and deployed; both endpoints select CORE Pro subscriptions only, and portal-session creation is rate-limited.
- **#180** Atomic organization invitation permissions — merged; invitation create/revoke mutations recheck owner/admin authority inside the database statement. Core CI and public-site validation passed; production deployment `49075599078` was in progress at this checkpoint.
- **#170** Phase 1 competitor intelligence — closed as superseded; cleaned current-main research is merged in PR #287. Customer interviews and observed workflows remain outstanding; desk research is not customer validation.
- **#164** Earlier Guided Setup attempt — superseded by merged PR #168.
- **#117, #151, #154, #156, #153, #155, #157, #159** remain merged as previously recorded.
- **#114, #115, #116, #118, #119, #152, #160, #161, #162** closed without merging; relevant work was superseded or rejected.
- **#123, #124 and #150** closed without merging.

The duplicate-code gate remains strict: zero new clones, no broad exclusions. Its 23 baseline matches were reviewed as generated Quanta token/theme CSS, declarative font-face registrations and required licence text. Preserve these files and keep the new-clone gate enabled.

## Automatic continuation agent

The mandatory task-boundary operating profile is `docs/agents/PROJECT_CONTINUATION_AGENT.md`. After every completed work item, the coordinating assistant must verify completion, reassess the roadmap and open risks, select the highest-value next task, define acceptance criteria, and begin the next safe action without waiting for another "keep going" instruction. This is an in-chat assistant workflow. Do not claim background automation or execution outside the active conversation.


## One-task-per-chat recovery

- Every active task has a stable ID, acceptance criteria and one of four statuses: `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `DONE`.
- A new conversation resumes the exact active task if it is not `DONE`; conversation boundaries never imply task completion.
- A task is `DONE` only after its acceptance evidence is verified. Opening a PR or starting CI is not completion.
- Keep branch, PR, commit, test/CI run, deployment state, blockers and next action in `docs/agents/BIG_C_SESSION_HANDOFF.md`.
- The Founder manually starts the next ChatGPT conversation and pastes the resume instruction. Do not claim automatic inactivity detection, chat creation or cross-chat transfer.

## Operating rule

The COO coordinates this queue, roadmap, deadlines and dependencies. Specialist leads own their deliverables and professional judgment. The Founder does not receive routine priority reports. Escalate only reserved decisions, material risk, legal/financial approval, identity verification, external credentials or actions that an authorized human must complete. Never bypass provider checks or invent approvals.

## Completed and verified

| Workstream | Accountable role | Result | Evidence / release state |
|---|---|---|---|
| Niche strategy and pivot authority | Product Strategy | Initial creative/digital freelancer segment is a hypothesis and may be changed on evidence | Product team charter; no customer validation yet |
| Market and competitor desk research | Market Research | Category saturation, competitor set and product priorities assessed | 10 Dec 2026 desk research; not primary customer research |
| Profit-first pricing | Product Management + Engineering | Loaded hourly cost, contingency and target margin calculations | 23 core regression tests passed in prior release |
| Time tracking and project economics | Engineering + Finance | Persistent sessions, historical rate snapshots, direct costs and estimated contribution | Production browser acceptance passed in prior release |
| Scope control | Product + Customer Discovery | Change requests, approval evidence references, fees and added time feed project value and budget | Production browser acceptance passed in prior release |
| Data integrity and recovery | CTO + QA/Security | Shared validator for local import and cloud writes; malformed local data is not silently overwritten | Regression suite and restore/export acceptance passed in prior release |
| International currency display | Finance + Engineering | 34 supported display currencies; one currency per workspace; no unsupported FX aggregation | Runtime currency test passed in prior release |
| Subscription checkout foundation | CTO + Engineering + QA/Security | Paddle transaction endpoint, `/pay`, token/environment checks, redirect allowlist, bounded HMAC webhook, queued event processing and portal/status routes | Build/signature/redirect tests passed; no provider checkout tested; billing disabled |
| Legal publication preparation | COO coordination + authorized owner | Privacy, terms and refund-policy drafting pack with data-flow map and owner placeholders | Draft only; not approved or published |
| Management dashboard | Product + Engineering | Organization overview with sales pipeline, delivery health, team workload and recorded financial snapshot | PR #19 merged; production CI and deployment succeeded |
| In-app notification centre | Product + Engineering | Actionable notifications, unread state, category preferences and record navigation | PR #20 merged; production CI and deployment succeeded |
| Client proposal workflow | Product + Engineering | Secure expiring/revocable links, client responses, project conversion and optional email delivery | PR #21 merged; production CI and deployment succeeded |
| Customer profiles | Product + Engineering | Client contact details, notes, related records, activity history and safe duplicate merge | PR #22 merged; production CI and deployment succeeded |
| Project delivery controls | Product + Engineering | Milestones, priorities, task dependencies, recurring tasks, progress and project templates | PR #23 merged; CI and production deployment succeeded |
| Global workspace search | Product + Engineering | Search across clients, leads, projects, tasks, proposals and financial records | PR #25 merged; CI and production deployment succeeded |
| CSV report exports | Product + Engineering | Export leads, clients, projects, tasks, proposals, payments and expenses with formula-injection protection | PR #26 merged; CI and production deployment succeeded |
| Account registration policy | CTO + QA/Security | Enforce D-010: public signup closed server-side; account UI and status endpoint agree | PR #30 merged; CI and production deployment #48788996230 succeeded; PR #31 adds and passes an explicit production status assertion |
| Leadership integration | COO | 14-position role charter, decision rights, hand-offs and operating cadence | `PRODUCT_TEAM_AND_MARKET_RESEARCH.md` v2.0 and `MASTER_EXECUTION_ROADMAP.md` |
| Black/customer session isolation | CTO + QA/Security | Dedicated `core_black_session` and `fos_session` cookies, separate magic-link/verification/logout endpoints, and Black APIs requiring the dedicated owner session | PR #74 merged; production deployment #48962695843 succeeded; browser-level two-account acceptance remains open |
| Black entry-page identity minimization | Security + Product | Removed hard-coded owner email from the public Black entry page; owner identity remains enforced by server-side configuration | PR #75 merged; production deployment #48962941804 succeeded; URL perimeter restriction remains a separate open control |

## Design review findings

**Immediate correction completed:** all low-opacity white text and placeholder classes below 50% opacity in app routes/components were raised to 50%. On the original workspace base (#0b0e10), this yields approximately 5.31:1 contrast. This is an interim improvement, not a substitute for the complete semantic token system and per-surface accessibility audit.


The 10 December audit found that feature completeness was prioritized over coherent product experience. The council charter, audit and working experience blueprint are saved in `DESIGN_COUNCIL_CHARTER.md`, `DESIGN_FAILURE_AUDIT.md` and `EXPERIENCE_BLUEPRINT.md`. The workspace has nine equal navigation destinations, an un-guided zero-state, generic positioning, 17 unique hard-coded color literals in the main workspace route and a 2,213-line route component combining application logic and presentation. White/30, white/35 and white/40 text opacity classes calculate to 2.63:1, 3.16:1 and 3.79:1 against the main workspace background, below the 4.5:1 small-text target. The strongest project-scope/time/cost/profit workflow is not the primary product story. Full details and evidence are in `DESIGN_FAILURE_AUDIT.md`.


## Commercial packaging — merged in PR #117

- Public pricing presents the current Free and Pro path plus clearly non-purchasable Enterprise and Business roadmap previews.
- Proposed USD/RWF prices, annual savings, trial and founding-customer offer are internal hypotheses only; none may be published or charged before entitlement, customer-validation and provider gates pass.
- Pro's final entitlement matrix remains a release blocker. Current verified-account cloud access is not Pro-exclusive.
- PR #117 is merged and deployed. Do not create a competing pricing branch or duplicate landing-page implementation.

## Active queue

| P1 | Product + Engineering + QA/Security | Establish safe, realistic test fixtures for Founder-created test accounts across every new CORE module | Explicit test-account/workspace allowlist; linked representative records and lifecycle states; TEST/DEMO labels; deterministic idempotent seed/reset; strict tenant isolation; no real personal data, live payments, outbound email or external side effects; automated isolation/repeat/reset tests | Approved — Q-014; implementation not started |


| P1 | Product Architecture + Product Design + CTO + QA/Security | Complete the CORE Organization Map discovery and capability foundation | `docs/product/ORGANIZATION_OPERATING_MAP_SPEC.md` and `docs/product/ORGANIZATION_AUTHORIZATION_INVENTORY.md`; complete route/entity inventory; central capability contract; no UI-only authorization; preserve tenant isolation; automated deny/allow regression tests | Architecture and full 54-route inventory complete; initial typed capability compatibility layer and six route-family integrations added; remaining route migration and parity tests next |

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Product + Engineering | Complete Guided Setup for Platform Setup and Personal Onboarding (`docs/product/GUIDED_SETUP_SPEC.md`) | Adaptive role-aware questions; assess existing configuration; explain recommendations and impacts; explicit decisions; enforce permissions; persist progress per user/organisation; atomic audit history; migration safety; accessibility | Implemented — PR #168 merged and migration 0021 deployed; final manual platform-wide browser/accessibility acceptance remains deferred as directed |
| P1 | Product Design + Frontend + Backend + QA | Expand reusable information-dense workspace views (`docs/product/INFORMATION_DENSE_WORKSPACE_SPEC.md`) | Overview and data modes; searchable/filterable/sortable tables; personal/shared saved views; contextual record panels; server-enforced access; bounded large-data loading; accessible mobile alternative; audited guarded bulk/inline actions | Leads pilot (#159) and five-stage CRM board (#216) merged/deployed; defer manual keyboard, screen-reader and responsive acceptance to final platform-wide test phase; expand only where user evidence supports it |
| P1 | Product + Design + Engineering | Apply the cross-category benchmark in `docs/product/COMPETITIVE_PRODUCT_BENCHMARK.md` to the CORE experience roadmap | Curated workflow starters; role-relevant views; stronger first-value journey; safe automation foundations; preserve canonical records, permissions and trust boundaries; validate with users before expansion | Open — benchmark documented; sequence after Guided Setup foundations and Leads pilot acceptance |
| P1 | Product Marketing + Product Design + Frontend + Product | Build a dedicated pre-login **CORE Product Overview** page, informed by the storytelling structure of Claude's Product Overview (`https://claude.com/product/overview`) | Dedicated `/product/overview` route and fixed-menu entry; explain CORE's connected client-to-cash workflow; organize real capabilities by user outcome and workflow; show authentic product UI/scenarios and role-relevant examples; distinguish live capabilities from roadmap items; link to relevant feature pages, pricing and signup; responsive, accessible, SEO-ready and consistent with the approved CORE brand; no copied Claude wording/assets or unsupported claims | Planned — approved for roadmap; scope and acceptance criteria recorded; build after the next operational workflow reliability pass and alongside product positioning validation |


| P0 | COO + ChatGPT project assistant | Maintain the in-chat BIG C operating profile, task queue, handoff and evidence-based task continuation | Each task has a clear owner, acceptance criteria, branch/PR, tests and truthful release status; no work claimed outside the active conversation | Active — external runner and scheduled coordinator removed on 13 Dec 2026; MAIL C and planning/policy capabilities retained |
| P0 | COO | Maintain one roadmap, dependencies, task owners and decision register | Every major task has one owner, due date/timebox, dependency, acceptance test and status | Active — initial integration complete |
| P0 | Design Director + Product Strategy | Run product-direction challenge; compare current product with at least four alternatives, including a new category | Evidence-graded decision memo; current idea can be rejected | Open — new mandate |
| P0 | Design Director + Product Design Council | Prototype two materially different experiences for the strongest customer job | Responsive prototypes, design critique record and five-user task test | Open — depends on segment/problem evidence |
| P1 | Google-inspired Design Systems Agent + Design Director | Apply the merged semantic token foundation consistently to new and existing surfaces | Reusable system; measured contrast; no arbitrary one-off styles in new work | Foundation merged in PR #101; incremental migration and rendered contrast/responsive acceptance remain open |
| P1 | Apple-inspired Craft Agent + Linear-inspired Workflow Agent | Redesign the first-use journey and workspace information architecture | User can reach the first valuable outcome without coaching; navigation validated | Open |
| P1 | Meta-inspired Growth Agent | Define activation and repeat-value hypotheses, plus ethical distribution experiments | Measurable activation/retention events; no dark patterns or vanity-only metrics | Open |
| P1 | Stripe-inspired Trust Agent | Audit pricing, invoice, payment, refund and financial-status language | Every money state is unambiguous and consistent with actual capability | Open |
| P1 | NN/g-inspired Usability Auditor + QA/Security | Run task-based usability, accessibility and responsive review | No critical task blockers; WCAG AA contrast and keyboard coverage documented | Open |
| P0 | Product Strategy | Use `MARKET_SEGMENT_SCORECARD.md` to compare current creative/digital segment with at least two alternatives; recommend continue/narrow/pivot/stop | Same scoring criteria; evidence grades; no invented market size | Ready for discovery |
| P0 | Customer Discovery | Use `CUSTOMER_DISCOVERY_KIT.md` to run 15–20 consent-based interviews and 5 observed workflows | Behaviour, current workaround, existing spend, urgency and neutral notes | Ready for human-led outreach |
| P0 | Finance, Commercial Strategy & BI | Extend `REVENUE_SCENARIOS.md` into base/upside/downside cases after customer evidence | Customer count, price, conversion, acquisition, collection timing, fees, refunds, margins and cash needs | Arithmetic stress test complete; evidence model open |
| P0 | Product Management | Define a minimal paid pilot offer after segment evidence | One job, one target buyer, transparent price/terms, success metric and kill criteria | Open — depends on validation and legal/payment gates |
| P0 | CTO + QA/Security | Select and test account creation/recovery that respects closed email signup | Threat model, safe recovery, no silent account creation, tested flows | Open |
| P1 | CBO | Audit current name/positioning and create original identity from scratch | Strategy, logo variations, symbol, favicon, palette, type, voice and guidelines applied consistently | Open |
| P1 | CMO + Sales | Build a low-cost organic acquisition experiment for the selected segment | Qualified leads, conversion, activation and source tracking | Open — depends on segment decision |
| P0 | Finance + authorized adult business owner | Confirm Paddle seller eligibility and actual payout route | Provider decision, legal entity acceptance and receiving-bank feasibility | Owner action required |
| P0 | Authorized adult business owner + legal reviewer | Complete operator details and approve policies | Final accurate policies and support contact; no placeholders | Owner/legal action required |
| P0 after owner approval | CTO + Engineering + QA/Security | Configure sandbox and test payment lifecycle, then controlled live payment | Checkout, signed webhook, entitlement, cancellation, refund and payout reconciliation | Blocked by merchant approval and credentials |

## Human escalation boundary

The AI-assisted team cannot complete a merchant identity check, submit personal identity documents, provide tax or payout information, accept legal/provider terms, or make financial commitments on behalf of the business owner. An authorized adult business owner must handle those actions using accurate legal and business information. Do not ask for passwords, identity documents, bank details or secret keys in chat.

## Session-isolation release note — 12 December 2026

PR #74 separated Black and customer session cookies and authentication endpoints. PR #75 removed the configured owner email from the public Black entry page. Both changes are merged and their production deployment workflows succeeded. The Founder confirmed the two-tab production sign-in/session behaviour works on 12 December 2026. Server/API negative tests remain in the security hardening queue. `/black` is still reachable by URL; a Cloudflare Access perimeter is not configured and must not be described as complete.

## Black security verification update — 12 December 2026

- PR #99 merged the owner-scoped Black verification-token consumption fix. The Black verification endpoint now only consumes tokens belonging to the configured, non-demo Black owner.
- PR #100 merged the refreshed BIG C handoff and release evidence.
- Production deployment #118 completed successfully for main SHA `71de2fa97d8e166577a4db2ef6145b6c01809dbf`; its workflow run is https://github.com/alaincedro/core/actions/runs/48984391146.
- Main CI run #327 passed for merge commit `c0d2a0e5f31ce89f7ee5991d597aa446119f4cf9`: https://github.com/alaincedro/core/actions/runs/48986932372.
- The next security acceptance remains human-controlled: verify valid customer-only, Black-owner-only and combined sessions, including independent logout, using `docs/security/BLACK_SESSION_ISOLATION_ACCEPTANCE.md`. Do not claim complete isolation until this passes.
- The latest handoff refresh is being checked by main CI run #328: https://github.com/alaincedro/core/actions/runs/48987187144.

## Queue hygiene

- Mark a task complete only when the stated evidence exists.
- Record blockers as blockers, not as completed work.
- Keep a single accountable owner; list contributors separately.
- Do not add features without a customer outcome and a reason to build now.
- If evidence invalidates the current niche or product, Product Strategy records the pivot decision and COO re-sequences the roadmap.

## Product-direction research update — 10 December 2026

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Product Strategy + Market Research | Expand the comparison to include a concrete unrelated category; preserve common scoring weights and evidence grades | `MARKET_SEGMENT_SCORECARD.md` and `PRODUCT_DIRECTION_CHALLENGE.md` include five comparable directions and explicit limitations | Complete — desk research only |
| P0 | Customer Discovery + Sales | Recruit and interview recent users of fixed-fee creative projects, niche quote-to-cash and rental-property inspections; include current segment as a control | 15–20 interviews total, five observed workflows, evidence grades A–D, actual workarounds/spend and consent records | Human-led action required — not started |
| P0 | Product Strategy | Make continue/narrow/pivot/stop decision only after discovery threshold | Decision memo cites observed behaviour, buyer access, existing spend, pilot intent and kill criteria | Blocked on human discovery |
| P1 | Design Director + Product Design Council | Prototype two distinct solutions only after a repeated urgent job is evidenced | Five target users complete the key task without coaching; accessibility and usability review passed | On hold — do not prototype prematurely |

## Customer experience and sustainable growth standard — 10 December 2026

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Design Director + Product Strategy | Apply `CUSTOMER_EXPERIENCE_AND_GROWTH_STANDARD.md` to product direction and all future experience decisions | Standard adopted; product promise, core task, trust boundaries and release gates documented | Complete — policy established |
| P0 | Google-inspired Design Systems + NN/g Usability Auditor | Turn accessibility and responsive rules into a measurable audit checklist for the selected product | Contrast, keyboard, screen-reader, zoom/reflow, touch targets, responsive and plain-language checks | Required before prototype approval |
| P0 | Apple-inspired Craft + Linear-inspired Workflow | Define and test the shortest safe path to the first meaningful customer outcome after discovery | Five representative target users complete the task without coaching; friction and errors recorded | Blocked on validated customer job |
| P0 | Meta-inspired Growth + CMO + Sales/Customer Success | Define acquisition-to-retention funnel, activation event, cohorts, growth loop and experiment protocol | Event dictionary, baseline, primary/guardrail metrics, channel attribution and decision rules | Blocked on selected product direction |
| P0 | CTO + QA/Security | Define critical-flow reliability indicators, performance budgets, monitoring and rollback | SLI/SLO proposal, error monitoring and tested rollback plan | Required before broad launch |
| P0 | Finance + Growth + Sales | Establish CAC, conversion, retention, refund and gross-margin reporting definitions | Metrics use actual attributed costs and collected cash; no unvalidated LTV or scale claims | Definitions ready; baseline unavailable |
| P0 | Product Strategy + Customer Discovery | Complete the human-led customer validation before major redesign or acquisition scaling | 15–20 interviews, five observed workflows, pilot intent and evidence-graded decision memo | Human action required — not started |


## Strategic direction and first implementation — 10 December 2026

The active direction is now documented in `PRODUCT_STRATEGY_CLIENT_REVENUE_DELIVERY_OS.md`: Core is being developed as a Client Revenue & Delivery OS for independent creative service professionals. My Day is the daily command center. The brand remains locked. This is a product hypothesis; primary customer discovery and willingness-to-pay validation remain open.

| Priority | Accountable role | Next action | Acceptance evidence | Status |
|---|---|---|---|---|
| P0 | Product + Engineering | Build the My Day queue from existing workspace records | Due/overdue tasks, proposed scope changes, approaching project deadlines and unpaid balances appear with clear reasons and links; no fabricated data | Implemented, regression-tested, CI and production deployment passed; five-user workflow validation remains open |
| P0 | QA/Security | Verify date boundaries, task completion persistence, empty states, data validation and responsive/keyboard access | Regression tests plus browser checks; no destructive data migration | Pending validation |
| P0 | Customer Discovery | Test My Day with at least five target users and observe real weekly workflows | Unassisted task completion, repeat-use intent, actual workaround and pilot evidence | Human-led action required |
| P1 | Product Management + Engineering | Design prospect and follow-up records that connect to client/proposal/project records | Schema and migration plan; duplicate prevention; export/restore compatibility | Not started; gated by discovery |
| P1 | Product Design | Improve the rest of the client-to-collection journey within the locked brand | Task-based usability, accessibility and responsive checks | Iterative; do not redesign brand |


## Competitive learning and usability/accessibility gate — 10 December 2026

| Priority | Owner | Work | Acceptance | Status |
| --- | --- | --- | --- | --- |
| P0 | Product Strategy + Market Research | Benchmark HoneyBook, Dubsado, Bonsai, Moxie and Plutio around the full lead-to-payment journey | Public-source matrix plus hands-on task comparison; distinguish verified capability from marketing claims | Public-source pass documented; hands-on comparison open |
| P0 | Design Director + Google-inspired Design Systems | Apply semantic typography and shared form/interaction rules | Consistent type roles, persistent labels, readable metadata and shared component states | Initial scale and targeted form fixes implemented |
| P0 | NN/g-inspired Usability Auditor + QA/Security | Complete workflow-level usability and WCAG 2.2 AA review | Playwright + axe-core + Lighthouse + keyboard/screen-reader/zoom tests; no critical blockers | Source-level audit documented; rendered and human testing open |
| P1 | Engineering + Product Analytics | Add privacy-safe product analytics and session replay after consent/data minimization review | Funnels for activation and core workflows; sensitive fields masked; spend/usage limits set | Recommended; not yet integrated |
| P1 | Engineering | Keep platform architecture lean and extend existing Cloudflare services | D1/Workers remain primary; Resend email configured; R2/Queues added only when validated | Stack plan documented |

| P0 | CTO + QA/Security | Enforce Decision D-022 across every customer session lookup | Public signup remains open; registration creates an unverified account pending email link; password and magic-link sign-in require verification; existing customer sessions are rejected if verification is absent; status and UI explain the same policy | In implementation — session lookup now requires `email_verified=1`; CI and production verification pending |
| P1 | Engineering + Cloudflare owner | Provision and bind R2 before implementing durable file attachments | Bucket exists, least-privilege token access, production binding, upload/download authorization and retention tests | Blocked — R2 is disabled and not provisioned |
| P0 | CTO + QA/Security | Complete Black/customer session isolation acceptance in two browser profiles and a combined profile | Customer and Black sessions survive refresh independently; each session rejects the other's API; signing out one leaves the other active | Partial — Founder confirmed browser independence; PR #94 and PR #96 merged; deployment #117 passed anonymous and invalid-customer-cookie Black API checks (overview/audit/releases = 404) plus cross-origin mutation checks (403). Valid-session two-profile/combined-profile acceptance remains human-required. See `docs/security/BLACK_SESSION_ISOLATION_ACCEPTANCE.md` |
| P0 | Security + Cloudflare owner | Decide and, if approved, configure a company-only perimeter for `/black` and required Black APIs | Access policy and identity provider configured, owner can sign in, customer routes unaffected, and direct API requests remain protected | Open — requires Cloudflare Zero Trust configuration and authorized owner setup |
| P0 | QA/Security | Complete real two-account organization acceptance | Invitation, role enforcement, workspace isolation, concurrent edits, member removal and recovery verified in browser | Open — not yet performed |
| P1 | QA/Security + Product Design | Complete rendered accessibility and responsive testing | Keyboard, focus, screen reader, zoom, mobile layouts and WCAG 2.2 AA checks documented | Open — source/CI checks are not rendered acceptance |
| P1 | Product + Engineering | Add durable scheduled reminders only after delivery architecture is approved | Idempotent scheduling, timezone handling, consent/preferences, retries and email delivery evidence | Open — current notifications are in-app and evaluated while workspace is open |
| P0 | Authorized adult business owner + Finance | Complete merchant and legal readiness for paid subscriptions | Provider approval, accurate legal policies, payout verification, live credentials and controlled transaction/refund test | Blocked — external approval and owner actions required |


## Commercial release build — 13 December 2026

| Priority | Owner | Work | Acceptance | Status |
|---|---|---|---|---|
| P0 | Product + Engineering | Build public Free/Pro pricing, monthly/annual display, account upgrade labels and truthful checkout gating as part of the landing-page release | Public and signed-in pricing stay consistent; only enabled Paddle intervals appear purchasable; no unsupported plan, price or payment claim | Implementation complete; full Core CI passed on PR #117 head `972527216fb25744257c40320bc1f262024c0b9f`; rendered browser/accessibility acceptance remains open |
| P0 | CTO + QA/Security | Verify existing Paddle checkout, webhook, subscription status and portal against the commercial release spec | Sandbox lifecycle, duplicate/out-of-order events, cancellation, failure, portal and entitlement tests pass | Blocked on sandbox credentials and merchant configuration |
| P0 | Authorized adult business owner + legal reviewer | Complete Paddle seller eligibility, legal policies, payout and live website approval | Owner-approved policies, provider approval, payout route and one controlled live transaction/refund | Human action required; do not bypass |
| P1 | Product + Engineering | Implement Studio/Team/Business packages only after validated demand and server-enforced entitlements/permissions | Explicit plan matrix, server-side enforcement, customer evidence and migration-safe implementation | Deferred; not part of initial sale |


## Subscription entitlement integrity — 13 December 2026

| Priority | Owner | Work | Acceptance | Status |
|---|---|---|---|---|
| P0 | Product + CTO + QA/Security | Define and implement a real Free/Pro entitlement boundary before selling Pro | A documented capability/limit matrix; server-side enforcement on every relevant API; safe handling of existing free-account data; customer-visible upgrade/downgrade/export behavior; regression tests | In progress — #171 makes subscription rows authoritative; #172 aligns workspace queries; #173 validates configured Paddle price IDs. Interim policy is documented in `docs/product/FREE_PRO_ENTITLEMENT_READINESS.md`: all currently shipped capabilities, including verified cloud sync, remain Free until a validated boundary is implemented. No commercial quotas are approved. Keep `CORE_PRO_ENTITLEMENTS_READY` unset. |

## Organization Map — Q-015 — 14 December 2026

| Priority | Owner | Work | Acceptance | Status |
|---|---|---|---|---|
| P0 architecture/security | Product Architecture + CTO + QA/Security | Replace the monolithic organization workspace snapshot write with module-owned, validated mutations and server-side authorization | Existing clients remain compatible during migration; module boundaries are explicit; membership and capability checks are atomic; stale writes cannot overwrite unrelated modules; parity, tenant-isolation and negative tests pass | In progress — PR #220 merged the architecture and route inventory; #221 merged the typed compatibility catalog and initial sensitive-route migration; #222 centralized workspace read/write compatibility checks. **Critical limitation remains:** `workspace.write` still permits the existing member behavior and `/api/workspace` still replaces the whole JSON snapshot. Do not expose granular My Access permissions until scoped mutations and the migration are complete. Design milestone complete: `docs/product/ORGANIZATION_WORKSPACE_MUTATION_CONTRACT.md` defines the additive mutation endpoint, capability-domain registry, atomic version checks, client baseline/diff protocol, legacy PUT retirement stages and acceptance tests. Next: implement the shared registry, merge/validation helpers and mutation endpoint with unit/negative tests, then migrate browser autosave and every direct workspace writer. |

## Strategic market intelligence — CORE-STRATEGY-COMPETITOR-INTELLIGENCE-001

| Priority | Owner | Work | Acceptance | Status |
|---|---|---|---|---|
| High (non-blocking) | Product Strategy + Market Research | Research established competitors whose products overlap with CORE's client-to-project-to-cash business operations workflow; prioritize commercially scaled companies and verify scale claims | Source-backed competitor profiles; workflow, UX, pricing, packaging, integrations, trust and customer-evidence comparison; CORE gap analysis; ranked Build / Adapt / Integrate / Defer / Avoid decisions; dated source register | In progress, non-blocking — preliminary desk research is documented in PR #170 at `docs/research/COMPETITOR_INTELLIGENCE_PHASE_1.md`. Product walkthroughs, independent customer evidence and primary customer interviews remain open. Do not mark complete. |


## Organization Map and release checkpoint — 14 December 2026

- **PR #237 — first read-only Organization Map:** merged. The API and four-lens UI expose membership-scoped organization structure, work areas, safe integration metadata and the existing role-based My Access projection.
- **PR #239 — switch between existing organizations:** merged at `e7453f55695b28ca3a698dfcee375f1d79a91feb`. People can switch to another organization they already belong to directly from the Organization Map. This does not merge workspaces or grant cross-organization data access. PR Core CI `49322154678` and public-route validation `49322151147` passed.
- **PR #238 — production email secret gate:** merged. Core CI `49321571650` passed. Production deployment `49321571792` stopped before migrations/deployment because the GitHub Actions repository secret `RESEND_API_KEY` is absent.
- **Main after PR #239:** Core CI `49322421586` was in progress at the checkpoint. Production deployment `49322421385` failed at the same missing-secret preflight.
- **PR #237 deployment:** Worker upload completed, but endpoint verification failed the production system-readiness contract. Production verification is not complete.
- **Human action required:** authorized repository owner adds `RESEND_API_KEY` in GitHub Settings → Secrets and variables → Actions, then reruns the deployment workflow. Do not share the key in chat or commit it.
- **Q-015 status:** the first read-only map is implemented; workspace switching between existing memberships is implemented; role-based access explanation is visible. Granular custom permissions, teams and dual-consent cross-organization sharing remain future work. Do not imply they are live.


## Q-016 — Module-level read boundaries and organization access profiles

| Field | Current state |
|---|---|
| Priority | P0 security / Organization Map Phase 2 |
| Status | IN_PROGRESS — design documented; implementation not started |
| Owner | Product Architecture + CTO + QA/Security |
| Objective | Make employee access genuinely enforceable across both data reads and mutations before enabling custom access profiles. |
| Evidence | `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md` |
| Critical finding | `GET /api/workspace` still returns the full canonical organization snapshot to every member with `workspace.read`. Module write capabilities do not provide module-level read confidentiality. |
| Acceptance | Module read projections; safe cross-domain references; search/dashboard/notification/export/recovery parity; profile-aware mutation-time authorization; no change to existing customers' effective access by default. |
| Guardrail | Do not enable custom profiles, team scopes or module confidentiality claims until all read and write surfaces are covered and tested. |
| Next action | Build the complete read-surface and cross-domain-reference inventory, then implement the first read projection slice with regression tests. |

The design deliberately preserves existing role defaults. A member without a new profile continues to receive the current compatibility access until an authorized owner deliberately assigns a profile. This avoids silently reducing access during migration.


## Q-016 read-surface audit update — 14 December 2026

- **PR #244 merged** at `2ec692ad4670b166e000305ade7119ff4538a499`: Guided Setup now checks `workspace.read` before reading organization workspace data for assessment counts. Both PR checks passed.
- **PR #246 merged** at `847b0cd619f1dc1c826335c3458d3d24f9385655`: Pages, Website Connect and proposal-sharing GET endpoints now enforce `pages.read`, `website.connections.read` and `proposals.read`. Both PR checks passed.
- The remaining major gap is unchanged: `GET /api/workspace` returns the full canonical organization snapshot to members with `workspace.read`. Client-side global search, notifications/My Day and local export derive from that full snapshot.
- Workspace restore accepts a complete snapshot under `workspace.restore`; restricted projections must never be accepted as complete restore sources.
- A route-by-route read-surface table is now in `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`.
- Main CI after PR #246: run `49325009709` was in progress at this checkpoint. Main deployment run `49325009760` was also in progress; prior deployment attempts stopped at the missing `RESEND_API_KEY` preflight.
- **Next implementation target:** build the server-side projection for `GET /api/workspace`, then adapt client-side search, notifications and export/recovery to the projected view. Preserve canonical server validation and changed-key writes.


## Latest verification — 14 December 2026

- PR #246 is merged. Its Core CI and public-route validation both passed.
- Main Core CI run `49325009709` completed successfully, including tests, production build and client performance budgets.
- Main deployment run `49325009760` failed at the explicit `RESEND_API_KEY` preflight. The D1 restore point, migrations, Worker deployment, endpoint verification, Lighthouse and release recording were all skipped. Production is not verified.
- PR #247 merged the Q-016 read-surface inventory and access-boundaries design updates at docs commit `7e4907ea383ea63ae83b1ef3afb23e1dd13b371c`.
- Latest application code commit remains `847b0cd619f1dc1c826335c3458d3d24f9385655`; the newer main head is documentation-only.
- The next engineering task remains the server-side projection for `GET /api/workspace`, followed by search, notifications, exports and restore/recovery parity.
- The only external release blocker is still the authorized repository owner configuring the `RESEND_API_KEY` GitHub Actions repository secret. Never request the value in chat or commit it.


## Q-016 implementation progress — server-side projection slice

| Field | Current state |
|---|---|
| Priority | P0 security |
| Status | IN_PROGRESS — first implementation branch opened; CI/review pending |
| Branch | `feat/organization-workspace-read-projection` |
| Scope | Domain read capabilities, server-owned allowlist projection, read+write mutation checks, full-restore guard and projection regression tests |
| Compatibility | Existing owner/admin/member roles retain all new read capabilities; no current access reduction |
| Security dependency | Delivery and Finance are coupled until project financial fields are separated; mismatched grants fail closed |
| Next | Run CI, review route parity, then adapt import/recovery/export and derived UI surfaces before any custom profiles |

Do not merge this slice as completion of Q-016. Do not activate custom profiles.

- The changed-key mutation merge preserves CRM client/lead references and hidden project links from the canonical snapshot when a caller cannot read those references. New records cannot smuggle hidden CRM/project IDs through the redacted view. This prevents an ordinary edit to a visible project or proposal from persisting a redaction placeholder or erasing an inaccessible relationship.
- Both the base `workspace.read` capability and the relevant per-domain read plus write capabilities are required for organization workspace mutations. Full restore also requires the base workspace read capability.

## Q-016 verified progress — 14 December 2026

- **PR #249 merged** at `06ddc5705eaa61461f1239d640c0530eeb8d1d38`. Core CI and public-route validation passed. Organization workspace reads now use the server-owned allowlist projection; domain read capabilities were added without changing existing owner/admin/member access.
- The same change requires both domain read and write capabilities for changed-key mutations, preserves redacted CRM/project relationships from the canonical snapshot during writes, and requires complete domain read access plus `workspace.read` and `workspace.restore` for full-snapshot restore.
- **PR #250 merged** at `9463dc58a25ec53e32032e3dccd1c5283001c688`. Core CI and public-route validation passed. Guided Setup now derives all organization assessment counts from the same server-owned projection and fails closed on the Delivery/Finance dependency.
- The Delivery/Finance dependency remains intentional until project financial fields are separated from delivery records. Existing roles still have both capabilities, so no current role loses access.
- Custom access profiles remain disabled. Remaining gates: accessible-view export labeling, stale local recovery/import protection, Guided Setup restricted-state UX, My Day/search/record-picker parity, direct route inventory closure, Delivery/Finance data separation, profile-aware atomic authorization and two-account acceptance.
- Production release remains separately blocked by the missing GitHub Actions repository secret `RESEND_API_KEY`; no deployment or production data migration was performed by these PRs.

## Accessible-view export and local recovery safeguards — implementation under review

The Q-016 follow-on branch `feat/accessible-workspace-recovery-safety-v2` adds workspace access-completeness metadata to the GET response and a projection-specific client validator. This prevents safe redacted relationships from being rejected by the stricter canonical snapshot validator.

The app clears in-memory workspace records when the server returns 401/403, does not display cached workspace data after an explicit access denial, and resets workspace state when switching organizations. Full exports are marked `complete: true`; partial exports are marked `scope: "accessible-view"` and `complete: false`. Partial accessible-view files cannot be imported as full backups, and partial device state cannot replace the canonical workspace.

**Offline limitation:** before the server can be contacted, the browser may still have a previously authorized local cache. Access revocation cannot be confirmed while offline. Custom profiles must remain disabled until CORE defines an explicit offline-cache policy for restricted roles (for example, no offline access to restricted domains or another reviewed revocation strategy). Local backups are preserved on access denial but are not loaded or displayed after the server denies access.

## Q-016 recovery and export safeguards — merged 14 December 2026

- **PR #253 merged** at `f9e4fd76a7be6212e33a675c2fdceec16496638b`. Core CI, public website validation and client performance budgets passed.
- Organization workspace GET now reports whether the viewer has a complete workspace view. The app uses a projection-specific transport validator; canonical snapshot validation remains strict for restore/import.
- On explicit 401/403, the app clears in-memory workspace records and does not display the cached organization workspace. Workspace state is reset on organization changes. Local backup files are preserved but are not loaded after an explicit server denial.
- Complete exports are marked `complete: true`; partial exports are marked `scope: "accessible-view"` and `complete: false`. The UI rejects partial accessible-view files as full imports, and partial device state cannot replace a canonical full workspace.
- **Offline limitation remains:** until the server can be contacted, a previously authorized browser cache may remain available. This cannot be revoked remotely while the device is offline. Custom profiles remain disabled until the restricted-role offline-cache policy is resolved.
- Q-016 remains IN_PROGRESS. Next priorities: separate Delivery and Finance data, restricted-state Guided Setup UX, direct read-route parity, record picker/My Day/search review, profile-aware effective capability resolution, import/recovery hardening, and two-account acceptance.
- Production deployment remains separately blocked by missing GitHub Actions secret `RESEND_API_KEY`. These PRs do not deploy or migrate production data.


## Q-017 — Normalize Delivery and Finance data boundaries

| Field | Current state |
|---|---|
| Priority | P0 — blocker for independent module access |
| Status | DESIGN DEFINED — implementation not started |
| Objective | Remove Finance values from Delivery records so the two modules can be permissioned independently without exposing cross-domain fields. |
| Proposed collections | `projectFinancials`, `scopeChangeFinancials`, `timeEntryCosts` |
| Migration | Idempotent legacy normalization; expand/normalize/contract; versioned resumable backfill |
| Safety | Preserve all historical monetary values and IDs; no destructive migration before verification |
| Acceptance | Independent read/write projections, safe reference stubs, legacy restore compatibility, mutation isolation, two-account browser tests |
| Dependency | Q-016 custom access profiles remain disabled; Delivery/Finance read grants remain coupled and fail closed. |

Next engineering task: implement the normalized financial data adapter and canonical validation without changing production data, then migrate the workspace UI to separate Delivery and Finance mutation keys.


## Verified continuation update — 14 December 2026, 21:48 UTC

- **PR #267 — Complete the Finance-only workspace experience — merged** at `8e723a66ea0a56bcbd637658551d4d840421330d`. Core CI and public website validation passed; the production application build passed.
- Finance-only users now have a restricted project ledger in Expenses with generic project references, project values, collected/outstanding balances, approved scope fees, labour costs and payment records. Delivery-only users retain time tracking without Finance rates or profitability.
- History, Leads, Clients, Proposals, project Finance details, invoices and payment follow-up actions are now gated or redacted according to the server-authorized section/capability list.
- Accessible-view exports preserve authorized normalized Finance collections and remain partial/non-restorable. Projection-only summary fields are not persisted.
- No production permissions or customer data were changed.
- **Production deployment did not run:** merge-triggered deployment failed at the required `RESEND_API_KEY` preflight. All database and Worker deployment steps were skipped. The authorized repository owner must configure the existing key as the GitHub Actions repository secret; never share it in chat or source control.
- **Q-017:** normalized Finance collections, mutation preservation, independent Delivery/Finance projection and Finance-only employee experience are implemented and merged. No destructive production migration was included.
- **Q-016 remains IN_PROGRESS.** Custom access profiles remain disabled. Remaining gates: direct organization read-route parity, write-control parity, restricted-view/offline cache policy, restore/import review, derived-surface parity and two-account browser acceptance.
- **Next task selected:** audit all remaining organization-scoped read and mutation endpoints against the typed capability catalog; add route-level allow/deny tests without changing owner/admin/member outcomes. Public/customer/service/Black principals must remain separate.


## Verified continuation update — 14 December 2026, 21:58 UTC

- **PR #269 — Make Guided Setup respect organization access — merged** at `b44dd90efa068962c7e3468287eb235459bc3a43`.
- Core CI passed, including domain tests, workspace tests, production application build and client performance budgets. Public website validation also passed.
- Personal Onboarding now receives the server-authorized available workspace sections with its assessment. Recommendations for inaccessible CRM, Delivery, Finance, Commerce or full-workspace migration tools are marked **Access restricted** and direct the user to Organization Map to review access.
- The project-economics recommendation now opens the Finance ledger in Expenses, which is the correct destination for Finance-only users. This is guidance only; destination APIs continue to enforce authorization.
- No production data, permissions or credentials changed. Production deployment remains blocked by the required `RESEND_API_KEY` preflight; do not bypass it or share the secret in chat.
- **Next task:** finish the direct read-route and write-control parity audit. Verify every organization-scoped read and mutation family against the typed capability catalog, add missing allow/deny regression tests, and preserve the separation of human-member, public/customer, integration/service and Black principals. Keep custom access profiles disabled.



## Verified continuation update — 15 December 2026

- **PR #280** merged: Finance-only users with `finance.read` can search payment records without receiving Delivery project names; restricted results use generic project references and route to Expenses. Overdue payment reminders follow the same Finance-safe projection.
- **PR #281** merged: My Day uses the Finance projection for Finance-only overdue-payment and balance actions, without duplicating Delivery-visible actions.
- **PR #283** merged: signed-in workspace hydration no longer displays an old private local snapshot before fresh server authorization. Offline reloads may therefore wait for server confirmation rather than exposing stale access.
- **PR #279** was closed as superseded by #280.
- **PR #284** — Revalidate organization access during active sessions — remains open. Public website validation passed; the latest completed Core CI measured the lazy workspace route at 85.5 KiB gzip against an 85.5 KiB limit but still failed on the unrounded byte count. A further size reduction is awaiting CI. Do not merge until Core CI and public validation both pass.
- **Human action:** the repository owner must add the `RESEND_API_KEY` GitHub Actions repository secret. Until configured, production deployment preflight blocks migrations and Worker deployment. Never put the key in source control or chat.
- **PR #187** is an outdated documentation snapshot and must not be merged as-is. This reconciliation branch preserves current main documentation and records only verified updates.


## Verified continuation checkpoint — 15 December 2026 (latest)

- **PR #285** roadmap and handoff reconciliation merged.
- **PR #286** active-session permission revalidation merged after the lazy-loaded watcher brought the client bundle back within the existing performance budget. Core CI and public-website validation passed.
- **PR #287** competitor intelligence document cleanup merged. Core CI, production build and performance-budget checks passed. Research remains preliminary; 15–20 customer interviews and 5 observed workflows are still required.
- **PR #170** closed as superseded by #287. Do not reopen or merge the stale branch.
- The old #284 performance-budget blocker is superseded by #286; do not treat #284 as active work.
- **Next engineering priority:** continue Q-016 organization access/security parity: audit remaining direct read routes, derived surfaces and mutation controls against the typed capability catalog; preserve current owner/admin/member compatibility and keep custom profiles disabled until offline/recovery and two-account acceptance gates pass.
- **Production blocker remains:** authorized repository owner must configure `RESEND_API_KEY` in GitHub Actions before protected production deployment can proceed. Never put the secret in chat or source control.
