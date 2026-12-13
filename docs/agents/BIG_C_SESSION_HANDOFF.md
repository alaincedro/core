## Verified repository state — 13 December 2026

This section supersedes conflicting status statements in older historical snapshots below. Live GitHub state is authoritative.

- **Default branch:** `main`; latest verified HEAD `3f10d444bc1dbdc88f89b02a972fe094678f2e12`.
- **PR #153:** merged as `088a2e3d4668c9c608f19244799584fb355bb76c`. Shared callback-based authentication guards and organization request parsing replaced repeated API-handler boilerplate. Core CI and public-site validation both passed, including the duplicate-code gate.
- **PR #151:** merged as `3f10d444bc1dbdc88f89b02a972fe094678f2e12`; corrected the work queue and handoff against live GitHub state.
- **PR #117:** merged. **PRs #123 and #124:** closed without merging. **PR #150:** closed without merging; do not revive its failed call-site implementation.
- **Disputed files:** all seven files previously listed as accidental additions remain in `main`. `website-submission.ts` depends on exports in `accounts.server.ts`; do not roll back these files without a fresh dependency and regression analysis.
- **Open implementation PRs:** #114 planner/specifications; #115 Lead Pipeline table; #116 Guided Setup; #118 deployment-trigger safeguards; #119 My Day queue navigation. Verify live heads and checks before acting.
- **Duplicate-code audit:** the current scan for PR #153 reported 23 matches (0.6%) and zero new clones. Inspection shows the remaining matches are generated Quanta token CSS/theme output, repeated font-face declarations for distinct weights/subsets, and bundled OFL license text—not duplicated application logic. Preserve these outputs and license notices. Keep the existing jscpd gate at zero allowed new clones; do not weaken thresholds or add broad exclusions.
- **CI/deployment:** Core CI on the latest main commit passed. The app commit `088a2e3` has built, passed performance and migration safety gates, deployed the Worker, passed endpoint verification and Lighthouse; final release-recording step was still running at the last check. Do not claim final deployment completion until that step succeeds.
- **Production visual acceptance:** independent browser review of desktop/mobile, keyboard navigation and screen-reader behavior remains outstanding. A successful deployment and endpoint check do not replace that acceptance.
- **Next task:** finish production release verification, then continue the manual duplicate-code audit only where evidence identifies genuine repeated implementation. Do not delete generated theme/font output or license notices to force a zero scanner count.

# BIG C — Live Project Handoff

## Active commercial packaging work — 13 December 2026

- **Task ID:** CORE-COMMERCIAL-PRICING-001
- **Status:** IN_PROGRESS — implementation is committed and full Core CI passed; rendered browser/accessibility acceptance remains open.
- **Branch:** `feat/landing-refresh-final`
- **PR:** #117 — https://github.com/alaincedro/core/pull/117
- **Scope:** Keep Free + Pro as the only initial subscription path; preview Enterprise and Business as planned/non-purchasable; document proposed international and Rwanda prices as internal hypotheses; preserve dynamic Paddle price display and all merchant/legal/payment gates.
- **Acceptance:** public page does not publish unverified prices or sell future packages; future tiers are labelled planned; tests cover this distinction; commercial release spec records payment terms and entitlement blockers; full CI passes; rendered desktop/mobile, keyboard and screen-reader acceptance is recorded.
- **Next:** complete rendered desktop/mobile, keyboard and screen-reader acceptance; then reassess merge readiness. Latest PR head `972527216fb25744257c40320bc1f262024c0b9f` passed Core CI run `49038823586` (typecheck, core/workspace tests, production build and performance budgets).
- **Human blockers:** owner/provider eligibility, legal approval, Paddle credentials, payout verification and controlled live payment remain outside assistant authority.


## Operating mode — updated 13 December 2026

- **Execution mode:** Chat-led. The assistant works directly in the active ChatGPT conversation and uses connected tools to inspect, implement and verify project changes.
- **External BIG C execution:** Paused. The GitHub Actions autonomous runner and scheduled checkpoint coordinator were removed from `main` on 13 December 2026. They must not be re-enabled unless the project owner explicitly requests it.
- **Capabilities retained:** BIG C's in-chat project-management profile, queue, roadmap, handoff, planning/policy scripts, tests and MAIL C reporting remain available. MAIL C is not being disabled by this change.
- **Important limitation:** No work continues in the background after the active ChatGPT conversation ends, and BIG C cannot create or transfer ChatGPT conversations.
- **Open implementation PRs:** #114 (planner and product specifications), #115 (Lead Pipeline table), #116 (Guided Setup), #117 (landing page and refresh preservation), #118 (deployment trigger safeguards) and #119 (My Day priority queue). All remain open and not merged. PRs #114, #115, #117, #118 and #119 have successful full CI on their current recorded heads. PR #116 has a new accessibility/persistence revision under CI; its earlier revision passed. None of these PRs is deployed.
- **Current work:** PR #117 — [Preserve current workspace page and finish Core landing page](https://github.com/alaincedro/core/pull/117), branch `feat/landing-refresh-final`, head `3d0bb459fcb0a7ab1a0ce4ad89d850a4a1db8bb6`. Full Core CI passed in run #49033286181. PR is open, not merged or deployed.
- **Additional open work:** PR #118 — [Prevent test-only changes from triggering production deploys](https://github.com/alaincedro/core/pull/118), CI passed; PR #119 — [Route My Day queue shortcut to the actual top priority](https://github.com/alaincedro/core/pull/119), CI passed.

- **Deployment note:** Main-branch update to `app/tests/continuation-agent-docs.test.ts` triggered the existing `app/**` production deployment path. Run #49032386213 deployed main SHA `acbc7e91c0e7701c40da93911f1157da67b2bc78`; build, D1 migration step, Worker deployment and endpoint checks passed. This did not include PR #117's landing/refresh changes or PR #116's migration 0021. The deployed main tree contains migrations through 0020 only.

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
