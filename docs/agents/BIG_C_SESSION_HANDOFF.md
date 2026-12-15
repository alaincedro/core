## Verified continuation update — 14 December 2026, 21:58 UTC

- **PR #269** merged at `b44dd90efa068962c7e3468287eb235459bc3a43`: Personal Onboarding now receives server-authorized workspace sections and marks recommendations for inaccessible modules as restricted, directing users to Organization Map.
- The Finance/project-economics recommendation now opens Expenses, where Finance-only project summaries are available.
- Core CI passed, including domain tests, workspace tests, production build and performance budgets. Public website validation passed.
- The change does not grant permissions or bypass destination endpoint authorization.
- Production deployment remains blocked at the required `RESEND_API_KEY` preflight. No D1 restore, migration, Worker deployment or production endpoint verification occurred for PR #267. The authorized repository owner must configure the existing repository secret; never share it in chat or source control.
- **Next action:** complete the direct organization read-route and write-control parity audit, adding allow/deny tests where gaps exist. Preserve current owner/admin/member behavior and keep public/customer/service/Black principals separate. Custom access profiles remain disabled.

## Verified continuation update — 14 December 2026, 21:48 UTC

- **PR #267** merged at `8e723a66ea0a56bcbd637658551d4d840421330d`: Finance-only workspace experience, independent Delivery/Finance read views, Finance-only project ledger, financial field gating, CRM/History/Proposal section gating and normalized Finance accessible-view export.
- **Core CI and public website validation passed** on PR head `14e3506def402aa21fc2f9410e59dfc6fab6a2d8`; production application build passed.
- **Production deployment is blocked** at the required `RESEND_API_KEY` preflight. D1 restore point, migrations, Worker deployment and endpoint checks were skipped. The authorized repository owner must configure the existing key as a GitHub Actions repository secret; never request or place it in chat/source control.
- No production data or permissions were changed by PR #267.
- **Q-017 is implemented and merged** for normalized Finance collections, independent Delivery/Finance projections and Finance-only employee experience. Q-016 remains IN_PROGRESS.
- **Do not enable custom access profiles.** Remaining gates: direct organization read-route parity, write-control parity, offline-cache/revocation policy, restore/import safeguards, derived-surface parity and two-account acceptance.
- **Next action:** audit remaining organization-scoped read and mutation endpoints against the typed capability catalog. Add allow/deny tests per sensitive route family while preserving current owner/admin/member behavior and separating public/customer/service/Black principals.

## Verified continuation update — 14 December 2026, 13:44 UTC

- **PR #220:** merged at `8546eefcaf303e8e63b0b6db00bc2990ef7b925a`; Organization Map architecture and Q-015 discovery are now on main.
- **Full route inventory:** reviewed all 54 `app/src/routes/api/*.ts` modules. The authorization inventory now separates human organization members, public customer actions, integration/service credentials, account/billing actions and Black platform-owner operations.
- **Capability compatibility layer:** branch `security/organization-capability-foundation` adds `app/src/lib/organization-capabilities.ts`, with typed capability IDs, owner/admin/member compatibility mapping, member hierarchy helper, and deny-by-default behavior for unknown roles. Future network-link/grant capabilities are denied for all roles until they are actually implemented.
- **Initial route adoption:** centralized checks now cover commerce file read/write/delete, proposal share create/revoke, customer payment connection read/activation/credential management, shop management/unpublish, website connection management, and custom-domain management. Existing owner/admin/member outcomes are intentionally preserved; this is not yet granular authorization.
- **Automated coverage:** `app/tests/organization-capabilities.test.ts` checks compatibility rules, owner/admin hierarchy, fail-closed behavior, and route adoption. CI must validate this branch before merge.
- **Still blocking My Access:** organization workspace PUT remains a whole-document write for any member. Module-level authorization is impossible to guarantee until workspace mutations are separated and enforced per module/resource.
- **Next action:** complete migration of the remaining routes to the central catalog, add allow/deny parity tests for every route, then plan the staged workspace data/mutation decomposition. Do not add role/team/resource-grant UI until enforcement and audit coverage are real.
- **Manual acceptance:** continue automated checks only; full manual browser/accessibility testing remains deferred until CORE is fully built.

## Verified continuation update — 14 December 2026, 13:42 UTC

- **PR #217:** merged; production deployment and endpoint verification passed. Management Overview overdue lead follow-up visibility is released.
- **PR #218:** merged at `c1f42c43edf2481a5be352fee4c4f03a7d9eefe4`. Q-014 test-fixture standard is on main; implementation is still pending.
- **PR #220:** merged at `8546eefcaf303e8e63b0b6db00bc2990ef7b925a`. It carries the Organization Map architecture, Q-015 roadmap entry and initial authorization inventory. PR #219 was superseded after the Q-014 merge.
- **Q-015 discovery update:** all 54 API route modules were reviewed and grouped by principal and trust boundary. The authorization inventory now includes a typed capability vocabulary, existing owner/admin/member compatibility rules, public/customer/service/Black principal separation, and rollout constraints.
- **Critical verified gap:** `PUT /api/workspace` lets any organization member replace the entire `organization_workspaces.data_json` snapshot. Optimistic version checks prevent stale writes, not module-level unauthorized writes. Granular My Access and module-level permissions cannot honestly ship until writes are scoped/decomposed.
- **Other high-priority gaps:** proposal-share create/revoke and commerce file read/upload/delete are membership-only. These need explicit capabilities and audit coverage. Customer checkout, public published pages, public proposal tokens, website form/API intake and provider webhooks are separate public/service principals; do not mix them with staff roles. Black control-room access remains isolated.
- **Next engineering action:** implement a centralized typed capability catalog and compatibility adapter that preserves current owner/admin/member behavior, then add allow/deny parity tests. Migrate routes incrementally, with the shared workspace snapshot as the blocker for true module-level restriction.
- **Safety boundary:** an organization relationship never grants data access. Future links require dual acceptance and separate narrow, revocable, auditable resource grants.
- **Manual acceptance:** continue automated typecheck, tests, migration safety and production build checks. Defer full browser/accessibility acceptance until CORE is fully built.

## Verified continuation update — 14 December 2026, 13:40 UTC

- **PR #217:** merged; production deployment and endpoint verification passed. The Management Overview overdue lead follow-up improvement is released.
- **PR #218:** merged at `c1f42c43edf2481a5be352fee4c4f03a7d9eefe4`. Q-014 is now on main: realistic linked test records are permitted only in explicitly designated Founder-created test accounts/workspaces, with TEST/DEMO labels, deterministic idempotent seed/reset, tenant isolation and no external side effects. Implementation is not started.
- **PR #219:** its CI passed, but it became non-mergeable after #218 changed the same queue/roadmap insertion points. Its specification is being integrated on a fresh branch based on the updated main; do not report #219 as merged.
- **Q-015:** the Organization Map architecture is documented in `docs/product/ORGANIZATION_OPERATING_MAP_SPEC.md`. The first-pass source inventory is `docs/product/ORGANIZATION_AUTHORIZATION_INVENTORY.md`.
- **Verified security constraint:** organization membership currently has only owner/admin/member roles and no granular capability catalog. The shared organization workspace API lets any member submit the complete workspace JSON snapshot; validation and optimistic concurrency do not isolate individual modules or records. Commerce file upload/delete are also membership-gated rather than role/capability-gated. Proposal-share creation checks membership but not an elevated role before creating a share. These are architecture blockers for an honest granular My Access view.
- **Next action:** complete the full API/mutation inventory, define the centralized capability contract and compatibility matrix, then add server-side enforcement and automated negative tests before building permission UI or organization relationships.
- **Safety boundary:** organization relationships never imply data sharing. External organization links require dual acceptance and separate narrow, revocable resource grants. Never claim that UI visibility enforces authorization.
- **Manual acceptance:** continue automated typecheck, tests, migration safety and build checks; defer full browser/accessibility acceptance until CORE is fully built.

## Verified repository state — 13 December 2026

This block supersedes older historical snapshots below. Verify live GitHub and production state before relying on any workflow status.

- **Default branch:** `main`; latest verified HEAD: `4f753d512638916a2a0e09a27cb3cca8bdb43df9`.
- **PR #168:** merged and deployed; Guided Setup and migration `0021_guided_setup.sql` are in production.
- **PR #171:** merged and deployed; effective Pro access derives from active/trialing Pro subscription rows.
- **PR #172:** merged and deployed; personal and organization workspace queries use the same subscription-backed plan policy.
- **PR #173:** merged and deployed; new/updated Pro grants require a configured CORE monthly/yearly Paddle price ID.
- **PR #175:** merged; roadmap and handoff reconciled with releases and deferred manual acceptance policy.
- **PR #177:** merged; interim entitlement policy keeps all currently shipped features, including verified cloud sync, on Free. No commercial quotas are approved.
- **PR #179:** merged and deployed; billing status and portal select CORE Pro subscriptions only; portal session creation is rate-limited. Deployment `49075516974` completed successfully, including endpoint checks, Lighthouse and Black release recording.
- **PR #180:** merged; invitation create/revoke mutations recheck current owner/admin authority atomically. Core CI passed in run `49075599104`, public-site validation passed in `49075502215`, and production deployment `49075599078` was running at this checkpoint.
- **PR #170:** open preliminary competitor intelligence; non-blocking and not complete.
- **Manual acceptance policy:** the Founder explicitly directed that full manual platform acceptance testing happens only after the platform is fully built. Do not ask for repetitive feature-by-feature browser testing during development. Continue automated CI, typechecking, build, security checks and deployment safeguards; do not claim manual acceptance has passed.
- **R2 storage:** `app/app.manifest.json` declares `"r2": true`; `/api/commerce/files` implements private organization-scoped upload/download through the `STORAGE` binding. Production binding and real-file acceptance still require confirmation.
- **Remaining trust/release gates:** actual Pro capability implementation, reliable scheduled reminders, deeper permission/security hardening, rendered accessibility/responsive acceptance, real two-account organization acceptance, live billing/legal/provider approval and final platform-wide manual acceptance.
- **Next engineering task:** complete deployment verification for #180, then address reliable scheduled reminders only after selecting a safe Cloudflare scheduling/consent/retry architecture. Keep paid checkout disabled.

# BIG C — Live Project Handoff

## Active commercial packaging work — 13 December 2026

- **Task ID:** CORE-COMMERCIAL-PRICING-001
- **Status:** MERGED AND DEPLOYED — PR #117 is merged; its implementation is included in the current production release. Independent rendered desktop/mobile, keyboard and screen-reader acceptance remains open.
- **Scope:** Keep Free + Pro as the only initial subscription path; preview Enterprise and Business as planned/non-purchasable; document proposed international and Rwanda prices as internal hypotheses; preserve dynamic Paddle price display and all merchant/legal/payment gates.
- **Acceptance still outstanding:** record rendered desktop/mobile, keyboard and screen-reader review. Do not enable paid checkout or claim entitlement readiness until server-side enforcement and merchant/legal/payment gates are implemented and accepted.
- **Human blockers:** owner/provider eligibility, legal approval, Paddle credentials, payout verification and controlled live payment remain outside assistant authority.



## Operating mode — updated 13 December 2026

- **Execution mode:** Chat-led. The assistant works directly in the active ChatGPT conversation and uses connected tools to inspect, implement and verify project changes.
- **External BIG C execution:** Paused. The GitHub Actions autonomous runner and scheduled checkpoint coordinator were removed from `main` on 13 December 2026. Do not re-enable them unless explicitly requested.
- **Capabilities retained:** BIG C's in-chat project-management profile, queue, roadmap, handoff, planning/policy scripts, tests and MAIL C reporting remain available.
- **Important limitation:** No work continues in the background after the active ChatGPT conversation ends, and BIG C cannot create or transfer ChatGPT conversations.
- **Open implementation PR:** #164 (Guided Setup) is under validation on current main. Core CI, public-site validation and duplicate-code scan passed. Migration 0021 is not applied to production; browser/accessibility acceptance remains outstanding. The Leads pilot is merged in #159 and deployed; manual browser/accessibility acceptance remains outstanding.
- **Recently merged:** #117 landing page, #153 shared API auth/request helpers, #154 handoff update, #155 deployment triggers, #159 Leads table piloter policy, #156 product specifications/planner output, and #157 My Day priority queue.
- **Recently closed as superseded or rejected:** #114, #118, #119 and #152. The earlier #123, #124 and #150 attempts also remain closed without merging.
- **Current production app:** PR #157's app commit `2e8d014` is deployed; its full Cloudflare deployment run `49061953163` completed successfully, including endpoint checks, Lighthouse and signed release recording. Main Core CI passed after the merge.
- **Next:** Reconcile #115 and #116 with current main, preserve their existing work, and do not bypass the required human browser/accessibility acceptance or production migration approval.

## Historical runner checkpoint

The checkpoint below records the former external-runner setup and is retained for audit/history only. It is superseded by the chat-led operating mode above. Do not follow its old instructions to configure secrets or resume scheduled execution.


**Purpose:** Make Core work resumable across ChatGPT conversations, context limits and assistant/session changes. This file is a working-state snapshot, not a substitute for checking live systems.

## Current state
- **Project:** Core, general B2B SaaS platform.
- **Repository:** https://github.com/alaincedro/core
- **Production:** https://core.crt.rw
- **Default branch:** `main`
- **Continuation agent:** `docs/agents/PROJECT_CONTINUATION_AGENT.md`
- **Operating queue:** `docs/AGENT_WORK_QUEUE.md`
- **Last verified snapshot:** 12 December 2026, 15:12 UTC. Revalidate checks and production before relying on this snapshot.

## Superseded external task checkpoint — BIGC-RUNNER-003

- **Task ID:** `BIGC-RUNNER-003`.
- **Status:** `BLOCKED` — the restricted parallel autonomous executor is merged and its workflow is active, but live AI execution is paused until dedicated Workers AI secrets are configured.
- **Branch:** `big-c/autonomous-executor-foundation`.
- **Implementation head:** `e4aab808213f7a5a1a1f5fed4c645c6458527532`.
- **PR:** https://github.com/alaincedro/core/pull/104 — merged.
- **Merge commit:** `f99cb45fed890c9ceaae8da3f963470afdd030d8`.
- **PR CI:** run `48992622448` completed successfully.
- **Main CI:** run `48992752400` was in progress at the last check.
- **Production deployment:** run `48992752447` was in progress at the last check; this PR changed tests/docs and automation, not application runtime behaviour.
- **Workflow:** `.github/workflows/big-c-autonomous-runner.yml` is active; schedule is six times daily, with manual dispatch also available.
- **Scope:** planner selects up to two independent repository-only tasks; workers run in parallel; model tools are restricted to allowlisted reads and structured proposals; a separate validation job runs fixed tests; a separate publisher creates review PRs.
- **Safety boundaries:** no model shell/network/GitHub write token; no auth, session, billing, payment, migrations, server API, workflow or deployment edits; no auto-merge or auto-deploy; maximum two workers and four open BIG C PRs.
- **Credential blocker:** create repository secrets `BIG_C_CLOUDFLARE_ACCOUNT_ID` and `BIG_C_CLOUDFLARE_API_TOKEN`. Use a dedicated, narrowly scoped Workers AI inference token; never reuse the production deployment token or paste secrets into ChatGPT.
- **Next action:** after an authorized account owner configures those two secrets in GitHub repository Settings → Secrets and variables → Actions, let the next scheduled run test inference and create up to two independent task PRs. Verify the workflow summary and each PR's CI.
- **Acceptance:** two independent task proposals can run in parallel; only allowlisted files pass validation; tests run without AI or GitHub write credentials; publishing creates separate PRs; open PR cap and human approval boundaries work; no direct main writes or production deployment.

### Completed milestone — BIGC-RUNNER-001

- **Status:** merged.
- **PR:** https://github.com/alaincedro/core/pull/102.
- **Merge commit:** `8819a231e2094c3d4ace91989052d662f9801b08`.
- **PR CI:** run `48990912178` completed successfully.
- **Delivered:** scheduled/manual checkpoint monitor and durable task-state reporting.

### Completed milestone — BIGC-RUNNER-002

- **Status:** merged.
- **PR:** https://github.com/alaincedro/core/pull/103.
- **Merge commit:** `ebece1bcac1aa06b7c744820dfd4c6af870c2ece`.
- **PR CI:** run `48991149991` completed successfully.
- **Delivered:** Cloudflare Workers AI chat-completions adapter using `@cf/zai-org/glm-4.7-flash`, with mocked request/error tests. No live inference has been performed.

### Paused task — DESIGN-TOKENS-001

- **PR:** https://github.com/alaincedro/core/pull/101 remains open.
- **Branch:** `big-c/semantic-design-token-foundation`.
- **Head commit:** `5fd3f229e350e8234ac71c66545ba5e77ad54cfd`.
- **State:** implementation CI passed previously; review, merge and visual/accessibility acceptance remain. The autonomous planner must not duplicate this existing PR.

## Task-per-chat recovery protocol
- Each ChatGPT conversation owns one active BIG C task. The task must have a stable ID, objective, acceptance criteria, branch/PR/commit, status and next action.
- Before starting implementation, write or confirm the task checkpoint in this handoff and queue.
- Allowed statuses: `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `DONE`.
- A task is `DONE` only when its acceptance criteria and required evidence are satisfied. A PR being opened or code being committed is not enough.
- If a conversation ends while the task is not `DONE`, the next conversation must resume that same task first. Do not select a new task, redo completed steps, or treat the previous chat ending as task completion.
- Repository work is performed in the active ChatGPT conversation. A new conversation must resume the recorded incomplete checkpoint. BIG C cannot create or transfer ChatGPT conversations and does not run independently in the background.
- After the active task reaches `DONE`, record its evidence, close its checkpoint, and select the next highest-priority task. That next task belongs in the next conversation under the one-task-per-chat convention.

## Resume protocol
1. Read this file and `docs/agents/PROJECT_CONTINUATION_AGENT.md`.
2. Fetch the current `main` SHA, open PRs, recent commits, CI runs and active deployment state. Verify every branch, commit, check and deployment recorded below.
3. Inspect the active PR and its latest workflow run; do not assume a previous check result still applies to the latest head SHA.
4. Read the roadmap and work queue, then continue the single highest-priority incomplete action. Do not restart completed work.
5. At each task boundary, update this handoff with exact evidence and the next action.
6. If the current conversation is near its context limit, update this file before doing anything else and provide the next conversation with the resume instruction below.

## Active engineering work at snapshot time

### PR #94 — Black session isolation hardening
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/94
- **Merge commit:** `abe6cc8f17ca82c4b7dc84bccaa1ffb4cdc5232e`.
- **CI:** run `48982308869` completed successfully; typecheck, Core tests, workspace package tests, production build and performance-budget enforcement all passed.
- **Fix made during continuation:** corrected an over-escaped regex in `app/tests/workspace-session-query.test.ts`; no application authentication logic changed in the fix.

### PR #95 — BIG C continuity
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/95
- **Merge commit:** `2fabb36ab25a30b7fa30fbcfabede5327a1e9f27`.
- **CI:** run `48982668131` (run #317) completed successfully.
- **Scope:** BIG C profile, cross-chat handoff protocol, work-queue integration, live handoff snapshot and regression tests for the continuation documentation.

### PR #96 — Live Black API negative smoke checks
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/96
- **Merge commit:** `0495ee7cd8e52e909806d59c4ccf9353fcb43c52`.
- **CI:** run `48983078583` (run #319) completed successfully.
- **Production deploy:** run `48983177856` (run #117) completed successfully.
- **Verified live checks:** Black overview, audit and release APIs returned HTTP 404 for both anonymous requests and requests carrying an invalid customer `fos_session` cookie. Cross-origin POSTs to Black magic-link, consume-link, verify-email and logout returned HTTP 403. Production endpoint verification passed and the release event was recorded in Black.
- **Mobile Lighthouse:** homepage score 87, FCP/LCP 3.04 s, TBT 0.13 s, CLS 0.000; account score 88, FCP/LCP 3.05 s, TBT 0.00 s, CLS 0.022.

### PR #97 — Live session acceptance guide
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/97
- **Merge commit / current main SHA:** `ed0d98d653de40c96c5ea73279600abfdff25f3f`.
- **CI:** PR run `48983648769` (run #320) and main push run `48983767970` (run #321) completed successfully.
- **Scope:** `docs/security/BLACK_SESSION_ISOLATION_ACCEPTANCE.md`, work-queue status and this handoff now describe the remaining valid-session human acceptance.

### Repository housekeeping
- **PR #1:** closed as superseded. The current `.github/workflows/ci.yml` on `main` provides the maintained typecheck, Core tests, workspace package tests, production build and performance-budget checks.

### PR #100 — BIG C handoff refresh
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/100
- **Merge commit / current main SHA at merge:** `c0d2a0e5f31ce89f7ee5991d597aa446119f4cf9`.
- **CI:** main run `48986932372` (run #327) completed successfully.
- **Scope:** refreshed this handoff with the PR #99 token-scope fix and the deployment #118 evidence.

### PR #99 — Black verification token scope
- **Status:** merged to `main`.
- **PR:** https://github.com/alaincedro/core/pull/99
- **Merge commit / current main SHA:** `71de2fa97d8e166577a4db2ef6145b6c01809dbf`.
- **CI:** PR run `48984293349` (run #324) and main push run `48984391142` (run #325) completed successfully.
- **Fix:** `/api/black/verify-email` now scopes atomic verification-token consumption to the configured, non-demo Black owner. A customer verification token submitted to the Black endpoint is no longer consumed before rejection.

### Remaining P0 security acceptance
- Automated anonymous/invalid-customer-cookie and cross-origin checks are deployed and passing.
- **Still open:** controlled valid-session acceptance with a customer-only profile, a Black-owner-only profile and both sessions in one profile, including independent logout behavior.
- **Guide:** `docs/security/BLACK_SESSION_ISOLATION_ACCEPTANCE.md`.
- Do not mark session isolation fully accepted until this human-run test passes. Do not request or store passwords, cookies, magic links or session tokens in chat.

### Production release status
- **Current main SHA:** `c0d2a0e5f31ce89f7ee5991d597aa446119f4cf9`.
- **Core CI:** PR #99/main runs `48984293349` / `48984391142`, PR #100 run `48984614624`, and main run `48986932372` (run #327) completed successfully.
- **Cloudflare deploy:** run `48983177856` (run #117) completed successfully, including deployment, production endpoint checks, Lighthouse and signed release reporting. After PR #99, run `48984391146` (run #118) deployed the token-scope fix and completed successfully.
- A direct HTTP/DNS probe from this execution environment could not resolve `core.crt.rw`; this is an environment limitation, not evidence of an outage. GitHub Actions successfully reached production and verified the live endpoints.

**Next action:** complete the controlled valid-session test using the acceptance guide. This requires the authorized owner and a dedicated customer test account in separate browser profiles; do not request or store credentials or session values in chat. If the result is clean, record the evidence in the work queue and move to the next P0 acceptance gate. If any customer-only session reaches a Black data API or a Black-only session authenticates a customer API, stop and treat it as a security incident.

## Current known production/security boundaries
- Black and customer sessions use separate cookies: `core_black_session` and `fos_session`.
- Black is passwordless magic-link only; do not add password login.
- Black owner allowlist is configured in deployment settings; do not expose owner identity in public UI.
- Cloudflare Access perimeter for `/black` has not been configured as of the last recorded queue state.
- Black must never expose customer workspace records or files.
- Two-tab session independence was confirmed by the Founder on 12 December 2026. Automated anonymous/customer-cookie and cross-origin API smoke checks passed in production deployment #117; valid-session two-profile/combined-profile acceptance remains open.
- Real two-account organization acceptance and rendered accessibility testing remain open.
- R2 durable storage is not provisioned; do not claim durable file attachments.
- Billing remains disabled pending merchant/legal readiness and authorized owner actions.
- Notifications are currently in-app; do not claim background delivery.

## Release and project guardrails
- Do not merge with failing or pending required checks.
- Do not claim deployment or production verification without checking the actual workflow and production behavior.
- Preserve organization/personal workspace isolation and server-side authorization.
- Do not ask for or store passwords, tokens, magic links, identity documents, bank details or secret values in this file.
- Human approval remains required for spending, legal/financial commitments, security weakening, destructive production changes and reserved strategic/ownership decisions.
- Use the locked approved brand identity.
- Customer-discovery evidence is still required before major product-direction, redesign or acquisition decisions.

## Authoritative project documents
- `docs/MASTER_EXECUTION_ROADMAP.md`
- `docs/AGENT_WORK_QUEUE.md`
- `docs/PRODUCT_DECISION_LOG.md`
- `docs/CORE_PLATFORM_GUIDE.md`
- `docs/agents/PROJECT_CONTINUATION_AGENT.md`

## CORE continuation update — 14 December 2026

- **Main SHA:** `960ca505278e7173ff6b6dbc18ed76d034edcad6`.
- **PR #214:** verified-DNS/SSL custom-domain canonical URL guard merged and deployed.
- **PR #215:** Pages editor persistent responsive live preview merged and deployed.
- **PR #216:** CRM five-stage lead pipeline merged and deployed, including due/overdue follow-ups, next-action tracking, owner assignment, last-contact recording, My Day integration and export updates.
- **CI:** run `49291672315` completed successfully.
- **Production:** deployment run `49291672346` completed successfully, including restore point, migration safety, Worker deployment, endpoint verification, Lighthouse and signed release recording in Black.
- **New task Q-013:** dedicated pre-login CORE Product Overview page, informed by the structure of `https://claude.com/product/overview`. This is an original CORE page, not a copy. It must show the actual connected client-to-cash workflow, group capabilities by outcomes, demonstrate real product UI, clearly label roadmap items, and link to feature detail, pricing and signup.
- **Next engineering action:** continue the highest-value existing workflow reliability improvement; do not expand speculative feature scope while customer validation remains open. The Product Overview is queued as P1 and should be coordinated with positioning validation.
- **Testing boundary:** continue automated checks; defer manual browser/accessibility acceptance until the final platform-wide testing phase, as directed.

## Management Overview follow-up visibility — 14 December 2026

- **PR #217:** https://github.com/alaincedro/core/pull/217 — merged to `main` at `b90e1115009f08f0d7670c9c65769bf8cd8979bb`.
- Adds an explicit overdue lead follow-up count to Management Overview and a direct link to Leads; closed Won/Lost and undated leads are excluded. Reusable helper and regression tests added.
- **Core CI:** run `49293651142` passed. **Public-site validation:** run `49293651134` passed.
- **Production deployment:** run `49293896316` has completed build, performance-budget checks, D1 restore-point capture, migration safety, Worker deployment, signed-secret synchronization and production endpoint verification successfully. Lighthouse measurement is currently running; signed release recording in Black remains pending. Do not claim the release workflow fully completed until both finish.

## New-session resume instruction
“Resume Core with BIG C. Read `docs/agents/BIG_C_SESSION_HANDOFF.md` and `docs/agents/PROJECT_CONTINUATION_AGENT.md` first. Verify all recorded GitHub and production state live, then continue the first incomplete next action. Do not restart completed work or ask me to repeat repository context. At each completed task boundary, reassess and execute the next safe, highest-value task.”


## Commercial release implementation checkpoint — 13 December 2026

- **Active work:** Add a truthful Free/Pro pricing experience and connect it to the existing Pro monthly/annual Paddle configuration without advertising unimplemented tiers.
- **Branch:** `feat/landing-refresh-final` (same branch as PR #117).
- **Changed areas:** public landing page, public system-status display labels, signed-in account upgrade buttons, landing-page regression coverage and commercial/Paddle release documentation.
- **Price labels:** optional non-secret Worker variables `PADDLE_PRO_MONTHLY_DISPLAY_PRICE` and `PADDLE_PRO_YEARLY_DISPLAY_PRICE`; only surfaced when the corresponding live checkout interval is enabled. They do not enable checkout.
- **Plan scope:** Free + Pro at initial release. Studio/Team/Business/Enterprise are deferred until entitlements, shared-workspace permissions, support commitments and willingness-to-pay are validated.
- **Billing scope:** monthly and annual Pro only. Quarterly billing and custom installment plans are not implemented.
- **CI:** passed on PR head `972527216fb25744257c40320bc1f262024c0b9f`; run `49038823586` completed successfully on 13 December 2026.
- **Release blockers:** merchant eligibility/approval, final legal policies, live Paddle catalog and credentials, payout verification, sandbox lifecycle acceptance, controlled live transaction/refund and production account/email acceptance.
- **Specification:** `docs/product/COMMERCIAL_RELEASE_SPEC.md`.


## Pricing entitlement verification update — 13 December 2026

- The initial code review found that `/api/workspace` currently permits all verified non-demo accounts to read and write cloud workspaces, regardless of plan. Therefore cloud sync is not a Pro-exclusive benefit and must not be advertised as one.
- The landing page now presents Free and a Pro plan in preparation; it does not promise Pro-only cloud sync or display unapproved prices.
- Both `/api/system/status` and `/api/billing/checkout` now require `CORE_PRO_ENTITLEMENTS_READY=true` before enabling paid checkout. This flag must remain unset until the plan entitlement matrix is implemented and accepted.
- Added regression coverage for the server-side readiness gate and public pricing claims.
- Current PR #117 head verified: `972527216fb25744257c40320bc1f262024c0b9f`; latest Core CI run `49038823586` passed.
- Next task: rendered browser/accessibility acceptance for PR #117. The Free/Pro capability and limit matrix remains a separate blocker before enabling paid checkout; do not set `CORE_PRO_ENTITLEMENTS_READY=true` until server-side enforcement is implemented and accepted.


## Organization Map execution checkpoint — 14 December 2026

- **Task:** Q-015 — CORE Organization Map and authorization foundation.
- **Main before latest merge:** `0ebfa299e3909c49a8a3257d1a2a1ac15321893e` (PR #221 merged).
- **PR #220:** architecture and first-pass 54-route authorization inventory merged at `8546eefcaf303e8e63b0b6db00bc2990ef7b925a`.
- **PR #221:** typed capability compatibility catalog, first sensitive route migration and regression tests merged; latest main before PR #222 was `0ebfa299e3909c49a8a3257d1a2a1ac15321893e`.
- **PR #222:** `https://github.com/alaincedro/core/pull/222` merged at `59bf660db5fcb3679188868b9bead5f9adfc4478`. It routes organization workspace GET/PUT through `workspace.read` and `workspace.write` in the canonical catalog, retaining existing owner/admin/member behavior. PR Core CI run `49302786359` and public-route validation run `49302786355` passed.
- **Main CI:** run `49302963542` was in progress at the checkpoint.
- **Production deployment:** run `49302963468` was in progress at the checkpoint. Do not claim production release until the workflow completes and endpoint/release verification succeeds.
- **Current code limitation:** organization workspace is still one JSON snapshot. Every current member retains `workspace.write`; centralizing that compatibility check does not create module-level or record-level isolation. No granular My Access claims are permitted yet.
- **Next engineering action:** design the first backward-compatible module-owned mutation contract, identify one bounded collection/workflow and all its write call sites, then migrate it end-to-end with authorization, validation, concurrency and regression tests. Preserve the legacy whole-snapshot path only as an explicitly temporary compatibility path; do not weaken or silently break existing customer workspaces.
- **Manual acceptance:** remains deferred to the final platform-wide testing phase, as directed. Automated checks continue.


## Organization Map deployment and mutation-contract update — 14 December 2026

- **PR #222 production release:** main CI run `49302963542` completed successfully. Cloudflare deployment run `49302963468` completed successfully, including database restore-point capture, migration safety, Worker deployment, signed-secret synchronization, production endpoint verification, Lighthouse and signed release recording in Black. PR #222 is deployed; this is not the completion of Q-015.
- **PR #223:** `https://github.com/alaincedro/core/pull/223` merged the Q-015 progress record and the remaining workspace limitation into the queue, roadmap and authorization inventory. Merge commit: `8261bf50ec14f396c1a8c27362c828d4d228489c`.
- **Mutation contract:** drafted `docs/product/ORGANIZATION_WORKSPACE_MUTATION_CONTRACT.md` on branch `docs/workspace-mutation-contract`. It specifies `POST /api/workspace/mutations`, the code-owned mutation-domain registry, merged-document validation, role/capability compatibility, compare-and-swap writes, client-side baseline/diff autosave, direct-writer migration and staged retirement of whole-snapshot PUT.
- **Next implementation action:** add the pure mutation registry and merge/validation helpers, then the additive API endpoint and unit/negative tests. Afterward migrate browser autosave to send changed keys only and migrate every direct writer of `organization_workspaces.data_json`. Do not enable granular permissions while legacy whole-snapshot member writes remain possible.
- **Current main at this update:** `8261bf50ec14f396c1a8c27362c828d4d228489c` before the current documentation branch is merged.
- **Manual acceptance:** still deferred to the final platform-wide test phase. Continue automated checks and use only the designated Founder-created test accounts for seeded fixtures.


## CORE continuation checkpoint — Organization Map and production readiness — 14 December 2026

- **Current main SHA:** `e7453f55695b28ca3a698dfcee375f1d79a91feb`.
- **PR #236:** merged; mutation-time role checks cover Store Page, private Commerce files, payment connections and proposal sharing.
- **PR #237:** merged at `cc27f058b176c5bc7b829df7da2071018ca22442`. Adds the first read-only Organization Map API and four-lens UI: Structure, Work, Systems and My Access. It projects the current owner/admin/member compatibility policy; it does not provide custom grants or team/record isolation.
- **PR #238:** merged at `fc0f55fcd6d55c041092397b82295e47737ea53b`. Production deployment now requires the GitHub Actions repository secret `RESEND_API_KEY` and synchronizes it to the Worker without logging its value. Core CI run `49321571650` passed. Deployment run `49321571792` correctly stopped at the secret preflight because the secret is absent.
- **PR #239:** merged at `e7453f55695b28ca3a698dfcee375f1d79a91feb`. The Structure lens now provides a **Switch workspace** action for every other organization the signed-in user already belongs to. It reuses the existing workspace-switch routine and does not merge data or create cross-organization sharing. PR Core CI run `49322154678` and public-route validation run `49322151147` passed.
- **Main verification after PR #239:** Core CI run `49322421586` was still in progress at this checkpoint. Cloudflare deployment run `49322421385` failed at the production email-secret preflight; no migration or Worker deployment was performed by that run.
- **PR #237 production verification:** deployment run `49320044736` uploaded the Worker successfully, but post-deployment endpoint verification failed the production system-readiness contract. Do not label the release production-verified.
- **Known production blocker:** `RESEND_API_KEY` is not present as a GitHub Actions repository secret. The production readiness endpoint reports email delivery and email links disabled, which also blocks the deployment's account-creation/email-verification acceptance gate. Do not weaken the readiness check.
- **Required human action:** the authorized repository owner must add `RESEND_API_KEY` under GitHub repository Settings → Secrets and variables → Actions, using the existing Resend API key. Never paste the key into ChatGPT, commit it, or put it in logs. Then rerun the production deployment workflow and verify the endpoint checks, Lighthouse and signed release recording.
- **Organization Map limitation:** My Access is a truthful explanation of the current role policy, not a custom permission editor. The shared workspace has completed its organization-wide PUT retirement and changed-key mutation cutover, but differentiated member/team grants are not yet enabled. Keep this distinction explicit.
- **Next action:** resolve the production secret gate through the authorized owner, then resume Q-015 with the next granular-authorization design/implementation slice. Keep two-account browser acceptance and rendered accessibility acceptance in the final platform-wide test phase as previously directed.


## Active task — Q-016: Module-level read boundaries and access profiles — 14 December 2026

- **Status:** `IN_PROGRESS` — design documented; implementation not started.
- **Design:** `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`.
- **Verified main at task start:** `18b1a4fc4d1a5f878e161d8e751f2fd78dfa7c4b` (documentation checkpoint after PR #241).
- **Key code finding:** `GET /api/workspace?organizationId=...` returns the complete canonical organization snapshot to every member with `workspace.read`. Therefore module-level write denials alone cannot create confidentiality.
- **Data-shape constraint:** `validWorkspaceData` enforces cross-domain references between clients, leads, proposals, projects, tasks, expenses, time entries, scope changes and payment records. A filtered read response needs a carefully validated redacted-reference contract; simply omitting arrays is unsafe.
- **Next action:** inventory all workspace read surfaces and cross-domain dependencies (API, search, My Day, notifications, dashboards, exports, restore/import and local recovery), then implement one bounded server-side read projection slice.
- **Guardrail:** existing role defaults remain unchanged. Do not assign custom profiles or claim module-level confidentiality until the full read and write paths enforce the effective capability decision. Keep production customer data untouched.
- **Separate release blocker:** production deployment remains blocked by missing GitHub Actions repository secret `RESEND_API_KEY`. The authorized repository owner must configure it; do not ask for or accept its value in chat. After configuration, rerun deployment and verify endpoint checks, Lighthouse and signed release recording.


## Q-016 implementation checkpoint — read-surface parity — 14 December 2026

- **Current application main SHA:** `847b0cd619f1dc1c826335c3458d3d24f9385655`.
- PR #244 merged: Guided Setup organization assessment now requires `workspace.read` before reading the organization workspace. PR Core CI and public-route validation passed.
- PR #246 merged: `GET /api/pages`, `GET /api/website.connect` and `GET /api/proposals/share` now explicitly enforce `pages.read`, `website.connections.read` and `proposals.read`. Both PR validation suites passed.
- **Main Core CI after PR #246:** run `49325009709` was in progress at the checkpoint. **Main Cloudflare deployment:** run `49325009760` was in progress; prior runs failed at the missing `RESEND_API_KEY` preflight.
- Read-surface inventory: `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`, section 11.
- **Remaining critical gap:** `GET /api/workspace` still returns the complete organization snapshot to any member with `workspace.read`. Global search, notifications/My Day and local export are derived from that loaded snapshot. A future restricted projection must also protect restore and local recovery.
- **Next action:** implement and test the first server-side workspace read projection. Preserve cross-domain references with safe redacted stubs only where required; never persist stubs. Server mutation validation must continue to validate the full canonical snapshot. Do not enable custom profiles until search, notifications, exports, restore and all direct read routes follow the same policy.


## Latest verification — 14 December 2026

- PR #246 is merged. Its Core CI and public-route validation both passed.
- Main Core CI run `49325009709` completed successfully, including tests, production build and client performance budgets.
- Main deployment run `49325009760` failed at the explicit `RESEND_API_KEY` preflight. The D1 restore point, migrations, Worker deployment, endpoint verification, Lighthouse and release recording were all skipped. Production is not verified.
- PR #247 merged the Q-016 read-surface inventory and access-boundaries design updates at docs commit `7e4907ea383ea63ae83b1ef3afb23e1dd13b371c`.
- Latest application code commit remains `847b0cd619f1dc1c826335c3458d3d24f9385655`; the newer main head is documentation-only.
- The next engineering task remains the server-side projection for `GET /api/workspace`, followed by search, notifications, exports and restore/recovery parity.
- The only external release blocker is still the authorized repository owner configuring the `RESEND_API_KEY` GitHub Actions repository secret. Never request the value in chat or commit it.


## Active implementation — Q-016 first server-side projection slice

- **Branch:** `feat/organization-workspace-read-projection`.
- **Base main at branch creation:** `1cad85d90ec548db81e31e5335c328bb68639e15`.
- **Implemented in branch:** six module read capabilities; explicit allowlist projection for organization `GET /api/workspace`; CRM reference redaction; Delivery/Finance fail-closed dependency; read+write capability checks for changed-key mutations; full-domain read requirement for workspace restore; projection and route regression tests.
- **Compatibility:** owner/admin/member roles all retain the new read capabilities. Existing behavior is not reduced.
- **Important limitation:** Delivery and Finance cannot yet be granted independently because project records contain `value`/`paid` and finance records depend on project references. The API returns a safe 403 dependency response for mismatched access.
- **Not enabled:** custom access profiles. Current role checks are still the effective policy.
- **Next actions:** validate the branch with CI; inspect all route changes and tests; then cover import/local recovery, partial export labeling, Guided Setup/notifications/search/record pickers and direct read endpoints. Split Delivery/Finance data before enabling independent profiles. Never accept a partial view as a full restore.
- **Production remains separately blocked** by the missing `RESEND_API_KEY` repository secret; no secret should be pasted into chat or committed.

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


## Next P0 engineering task — Q-017 Delivery/Finance normalization

- **Status:** design defined; implementation not started.
- **Reason:** project records embed Finance values (`value`, `paid`, `paymentDue)); scope changes embed `fee`; time entries embed `hourlyCostRate`. This makes independent Delivery/Finance permissions unsafe.
- **Proposed canonical collections:** `projectFinancials`, `scopeChangeFinancials`, `timeEntryCosts`.
- **Approach:** idempotent legacy normalizer; preserve IDs and historical amounts; update client UI to separate Delivery/Finance keys; normalize old full backups during restore; versioned resumable backfill only after compatibility tests.
- **Do not:** run a destructive D1 migration, delete legacy fields or remove the Delivery/Finance fail-closed dependency before all readers, writers, restore/import, exports, search and local recovery are verified.
- **Design:** `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`, section 13.


## Verified continuation update — 15 December 2026 (latest)

- **PR #280** merged: Finance-only search and overdue-payment reminders use Finance-safe records, generic restricted project references and the Expenses destination.
- **PR #281** merged: My Day Finance-only actions use Finance-safe records without duplicating actions already available through Delivery.
- **PR #283** merged: signed-in workspace reloads wait for fresh server authorization before displaying private organization data; stale private local snapshots are not hydrated first.
- **PR #285** merged: roadmap and handoff reconciliation.
- **PR #286** merged: active organization sessions revalidate permissions every 30 seconds and when the tab regains focus/visibility. The watcher is lazy-loaded so the existing client performance budget remains enforced. Core CI and public-website validation passed.
- **PR #287** merged: competitor intelligence research structure and numbering cleaned up on current main. Core CI, production build and performance-budget checks passed. The research remains preliminary; 15–20 customer interviews and 5 observed workflows are still outstanding.
- **PR #279, #170 and #187** closed as superseded. **PR #284** is superseded by #286; do not resume its stale branch.
- **Current main:** `c00403392d7a61e2cdfb43e4f4108068da526f11`.

## Next active task — Q-016 organization access/security parity

- **Status:** `IN_PROGRESS` — next engineering work item selected; no new branch or PR started yet.
- **Objective:** finish the remaining server-side direct read-route and derived-surface authorization audit against the typed capability catalog, then address the smallest verified gap with focused allow/deny tests.
- **Acceptance:** unauthorized organization members cannot read restricted records through direct endpoints, search, notifications, reminders, selectors or alternate projections; authorized owner/admin/member behavior remains compatible; no UI-only authorization; no custom access profiles enabled prematurely.
- **Still open:** offline/recovery cache policy, restore/import safeguards, full derived-read parity, complete write-control parity and real two-account browser acceptance.
- **Production blocker:** protected deployment still requires the authorized repository owner to add `RESEND_API_KEY` under GitHub repository Settings → Secrets and variables → Actions. Never share the key in chat or commit it.

**Next engineering action:** inspect the current route inventory and typed capability catalog, identify one small unprotected read surface, implement the smallest safe correction, add regression coverage, and validate with Core CI. Do not relax performance budgets or claim production deployment without verified endpoint checks.
