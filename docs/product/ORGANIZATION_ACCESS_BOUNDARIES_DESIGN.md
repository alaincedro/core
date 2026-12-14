# CORE — Organization Access Boundaries: Read Projection and Permission Profiles

**Status:** First server-side projection and independent Delivery/Finance read experience implemented; Q-016 remains IN_PROGRESS pending full read/write parity and acceptance  
**Last verified:** 14 December 2026  
**Parent workstream:** Q-015 — Organization Map and authorization foundation  
**Next phase:** Q-016 — Module-level read boundaries and access profiles

## 1. Executive decision

Do not enable custom module permissions yet.

The first Organization Map release accurately explains the current owner/admin/member compatibility policy. The workspace mutation contract now supports changed-key writes, and the organization-wide full-snapshot PUT path returns HTTP 410. However, the read side still returns the complete organization workspace snapshot to any member with `workspace.read`.

That means a member who is denied a future module's write capability could still receive that module's records through `GET /api/workspace`. Hiding a tool or denying writes is not data isolation.

**Required order:** establish module-aware read projections and all related data-leak boundaries first; then add access profiles and activate differentiated capabilities. Until then, My Access must remain an explanation of existing role behavior, not a promise of granular data privacy.

## 2. Verified current architecture

The following facts were confirmed in the current `main` source:

- `organization_memberships` stores one of three roles: `owner`, `admin` or `member`.
- `organization-capabilities.ts` maps those roles to the current capability catalog. Member compatibility currently includes `workspace.read`, `workspace.write`, CRM, delivery, finance, proposals and several Commerce capabilities.
- `GET /api/workspace?organizationId=...` checks membership and `workspace.read`, then returns the complete parsed `organization_workspaces.data_json` document.
- The snapshot contains CRM, proposals, projects, tasks, expenses, time entries, scope changes, payment records, product catalogue and workspace preferences.
- `POST /api/workspace/mutations` accepts only code-owned changed keys, checks the current role's mapped capability, merges only the submitted keys and validates the full canonical document before a version-checked write.
- The organization-wide `PUT /api/workspace` compatibility path now returns HTTP 410. Personal workspace writes remain separate.
- `validWorkspaceData` enforces relationships across collections. Examples include leads and proposals referring to clients, proposals referring to projects, and expenses, tasks, time entries, scope changes and payment records referring to projects.
- The Organization Map's CRM, Delivery, Finance and Commerce entries still use `workspace.read` as their read capability. That is accurate for the present model, but it is not a module-level read boundary.

These constraints mean the current snapshot cannot safely be filtered by simply deleting arbitrary arrays. The client validator and existing UI depend on cross-module relationships.

## 3. Target authorization model

Separate four questions that must never be conflated:

1. **Can view?** May the user receive the module's records and safe relationship context?
2. **Can act?** Which create, edit, publish, approve, manage or delete actions may they perform?
3. **What is the scope?** Organization-wide, team/project, assigned records or an explicit shared resource.
4. **Why?** Existing role, assigned access profile, explicit grant or accepted resource share.

The first differentiated release should support module-level view and action capabilities. Team, project and record scopes should follow only when a real workflow requires them and their enforcement can be tested end-to-end.

### Role and profile relationship

Keep the existing membership role as the authority ceiling and hierarchy:

- **Owner:** immutable full organization authority; cannot be restricted by a custom profile.
- **Admin:** retains current admin authority and owner-only exclusions. A profile may narrow it, but cannot add owner-only actions.
- **Member:** retains the current compatibility defaults until an owner deliberately assigns a different profile. A profile may narrow access and may add only explicitly delegable capabilities approved by the organization owner. It cannot grant membership administration, invitation administration, owner-only payment actions or owner transfer.

Do not silently change existing members' effective access during migration. A missing profile means the current role defaults continue to apply.

## 4. Module read projection

Keep D1 and the canonical organization snapshot as the source of truth. Do not copy business records into a second database or graph store.

Introduce a server-owned read projection that returns a safe view of the canonical snapshot according to the viewer's effective read capabilities.

Initial domain grouping:

| Domain | Canonical workspace keys | Proposed read capability |
|---|---|---|
| CRM | `clients`, `leads` | `crm.read` |
| Proposals | `savedProposals` and proposal-specific preferences | `proposals.read` |
| Delivery | `projects`, `tasks`, `scopeChanges` | `delivery.read` |
| Finance | `expenses`, `timeEntries`, `paymentRecords`, `rateInputs` | `finance.read` |
| Commerce catalogue | `digitalProducts` | `commerce.catalog.read` |
| Workspace preferences | notification preferences and non-sensitive display settings | explicit preference read policy |

Existing independent read capabilities such as `members.read`, `pages.read`, `website.connections.read`, `payments.connections.read`, `orders.read` and `commerce.files.read` remain separate.

### Safe cross-module references

A user may be allowed to view one domain while lacking access to a linked domain. The projection must preserve useful relationships without exposing the hidden record.

- Return full records only for domains the viewer may read.
- Where a visible record requires a reference to a hidden record, return a minimal redacted reference (stable opaque ID and a generic label such as “Restricted client” or “Restricted project”) only when that reference is necessary to render the visible record.
- Do not return hidden record names, emails, notes, amounts, statuses, counts, private metadata or searchable text.
- Never persist redacted reference stubs into the canonical snapshot.
- Server-side mutation validation must continue to validate against the full canonical snapshot, not the redacted client projection.
- The client may submit only changed keys. A user without write access must not be able to submit the hidden domain key directly.

The exact redaction contract must be validated against every existing cross-collection relationship before implementation. If a safe projection cannot preserve a workflow without exposing confidential data, that workflow must remain unavailable rather than leaking data.

## 5. Other read surfaces that must use the same policy

Filtering only `GET /api/workspace` is insufficient. The audit must include:

- Global workspace search and record pickers.
- My Day, dashboards, notifications and derived counts.
- CSV exports and data-management bulk selection.
- Proposals, projects, clients and Commerce cross-links.
- Workspace restore, import, conflict recovery and local backup flows.
- Organization Map nodes, systems, member lists and relationship metadata.
- Any API that returns records or derived information from the canonical snapshot.

Exports and search must not reveal records hidden in the normal UI. A partial read projection must never be accepted as an unrestricted full-workspace restore. Restore must either require a full-authority capability or use an explicit scoped merge contract.

## 6. Access profile model

After read projection is complete, add reusable organization access profiles rather than a long list of unrelated per-user switches.

A profile should contain:
- organization ID;
- stable profile ID, name and plain-language purpose;
- allowed view and action capabilities;
- version and update metadata;
- creator and last editor;
- assignment references to organization memberships.

The first release should provide a small number of understandable presets (for example, Sales, Delivery, Finance, Commerce, Website Manager and Read-only), plus a controlled custom profile. Presets are starting points, not separate business logic.

Rules:

- Profiles are organization-scoped and never transferable across tenants.
- Effective capabilities are computed server-side from the membership role ceiling and the assigned profile.
- Owner authority is immutable.
- Admins cannot grant capabilities they do not possess or bypass owner-only boundaries.
- Membership administration and invitation administration remain reserved to the existing owner/admin hierarchy.
- A role change must re-evaluate the assigned profile against the new role ceiling; it must never accidentally increase access.
- Profile edits and assignments require an impact preview and an auditable confirmation.
- Revocation or profile changes take effect on the next server request.
- A missing or malformed profile fails closed for the affected custom grant; it must not fall back to broader custom permissions.

Do not add team or record-level scopes in this first profile release.

## 7. Mutation-time enforcement

The existing role-bound SQL predicates prevent a role change between an early check and a database write. Custom profiles must preserve that property.

For every write route:

1. Resolve the authenticated user and current organization membership.
2. Resolve the exact action capability.
3. Check the current profile and role ceiling.
4. Repeat the decisive capability check in the mutation statement or an equivalent atomic transaction.
5. Ensure a concurrent profile change, membership removal or role change prevents the write.
6. Preserve version checks, idempotency and existing external-side-effect reconciliation.

Do not rely on a cached capability list or a hidden button as the final authorization decision.

## 8. Rollout sequence

### Stage A — Read-surface inventory
- Enumerate every API and UI read path that consumes workspace data.
- Map each canonical key to its owning domain, read capability, write capability and cross-domain references.
- Identify all derived surfaces: search, notifications, dashboards, exports and recovery.

### Stage B — Read projection and tests
- Add domain read capabilities while preserving current role behavior by default.
- Build the server-side projection and safe reference contract.
- Update client validation and module navigation to handle projected data without changing the canonical snapshot.
- Test that hidden values and metadata do not appear in APIs, search, exports or derived UI.
- Keep all existing customers on the current effective role defaults.

### Stage C — Access profiles
- Add additive, tenant-scoped profile storage and membership assignment.
- Add owner/admin profile management with role ceilings, impact preview and audit events.
- Migrate all read and write authorization checks to effective profile-aware decisions.
- Verify atomic mutation-time authorization for every route family.

### Stage D — Controlled activation
- Enable profiles only after route parity, tenant isolation, export/recovery safety and regression suites pass.
- Keep manual two-account acceptance and rendered accessibility testing in the final platform-wide test phase, as previously directed.
- Roll out to designated Founder-created test accounts first; never seed or alter production customer data.

## 9. Required acceptance tests

- A member without Finance read access cannot retrieve finance records from any endpoint, search, dashboard, notification, export or bulk-selection path.
- A member with Finance read but without Finance write can view records but cannot mutate them through direct API calls.
- A user cannot infer hidden record names, contact details, amounts, notes, counts or private resource existence through redacted references.
- Visible records remain usable when linked records are restricted; redacted references are never persisted.
- A mutation to one domain preserves every omitted canonical domain.
- A role, profile or membership change that occurs during a write prevents unauthorized mutation.
- Admins cannot grant owner-only or capabilities they do not possess.
- Owner authority cannot be removed or delegated.
- Profile deletion or reassignment cannot silently broaden access.
- Search, CSV, import, restore and conflict recovery obey the same policy.
- Personal workspaces and organizations remain isolated.
- Existing organizations and customer records require no destructive migration.

## 10. Explicit non-goals

- No graph database.
- No automatic team or department inference.
- No cross-organization data sharing as a side effect of a relationship.
- No per-field permission editor.
- No AI-generated authorization decisions.
- No silent role changes or broad permission reductions.
- No production customer-data seeding or destructive migration.
- No claim of granular access until the complete read and write paths enforce it.


## 11. Historical read-surface inventory — 14 December 2026

The following source review records the main employee-facing read paths at the start of Q-016. The `GET /api/workspace` row and the derived client-side surfaces are superseded by the verified implementation recorded in section 14 below. This table remains useful for the independent route families that still require profile-aware parity.

| Surface | Current data returned | Current authorization | Q-016 requirement |
|---|---|---|---|
| `GET /api/workspace` | Complete canonical organization snapshot | Membership + `workspace.read` | Replace full snapshot with the domain-aware projection. |
| Guided Setup organization assessment | Counts for clients, leads, projects, tasks, proposals, expenses, products, time entries, scope changes and payments | Membership + `workspace.read` after PR #244 | Filter each count by its corresponding effective read capability; avoid leaking counts for hidden domains. |
| Client-side global search | Names, contact details, statuses, values and related project/payment details derived from the loaded snapshot | Inherits the full workspace snapshot | Search only the authorized projection; do not index hidden records. |
| Client-side notifications / My Day | Task, lead, project and proposal information derived from the loaded snapshot | Inherits the full workspace snapshot | Filter by domain read capability before generating notifications or counts. |
| Local workspace export | Browser-generated backup from the loaded workspace state | Inherits the full workspace snapshot | Label partial exports accurately; never treat a partial projection as a complete restore source. |
| Workspace restore | Full snapshot replacement through the explicit restore contract | `workspace.restore` | Require full-workspace authority or introduce a scoped merge; a restricted user must not overwrite hidden domains. |
| Pages | Organization Pages and page content | `pages.read` explicitly enforced by PR #246 | Continue capability-aware page detail and history checks. |
| Website Connect | Website forms and customer submissions | `website.connections.read` explicitly enforced by PR #246 | Keep credential and verification-token fields separately protected. |
| Proposal sharing | Proposal share status, response and view metadata | `proposals.read` explicitly enforced by PR #246 | Keep public proposal responses token-scoped and separate from employee access. |
| Commerce orders | Customer order details | `orders.read` | Keep customer PII and order actions separately scoped. |
| Private Commerce files | Private product file metadata and download | `commerce.files.read` | Preserve tenant-scoped object lookup and signed/private delivery. |
| Payment settings | Provider, environment and connection status | `payments.connections.read` | Never return credentials or encrypted secret material. |
| Organization members | Member identities and roles | `members.read` | Preserve member-list visibility rules and minimize personal data. |
| Invitations | Pending invitation metadata | `invitations.manage` | Do not expose invite tokens or unrelated organization invitations. |
| Organization Map | Organization summary, visible members, other memberships and safe system metadata | `organization.read`, `members.read` and per-system capability checks | Apply the effective profile-aware policy to every node and edge. |
| Page history / domain settings / website credentials | Publication history, domain configuration and credential metadata | `pages.manage`, `domains.manage`, `website.credentials.manage` respectively | Keep privileged metadata distinct from ordinary page or website read access. |

Public storefront and checkout endpoints, public website submissions, provider webhooks and public proposal responses are separate customer/service-principal workflows. They must remain scoped to published content, verified shop configuration, provider signatures or valid unrevoked proposal tokens; they must not be treated as employee read grants.

### Read-gate parity completed

- PR #244 merged: Guided Setup now checks `workspace.read` before reading the organization workspace for its assessment.
- PR #246 merged: Pages, Website Connect and proposal-sharing read endpoints now check `pages.read`, `website.connections.read` and `proposals.read` respectively.
- These changes preserve current role behavior because the current valid roles already possess those capabilities. They prepare the routes for future profile-aware policy; they do not yet filter the shared snapshot.

The largest remaining boundary is still `GET /api/workspace` and the local UI surfaces derived from its full response. This is the first projection implementation target.


## 12. First server-side projection slice — implementation under review

The first Q-016 application slice is being implemented on branch `feat/organization-workspace-read-projection`.

### Delivered in this slice

- Added explicit read capabilities: `crm.read`, `proposals.read`, `delivery.read`, `finance.read`, `commerce.catalog.read` and `workspace.preferences.read`.
- Preserved existing owner/admin/member behavior: all three current roles retain every new read capability. No current member loses access as a side effect.
- Added a server-owned allowlist projection for organization workspace GET responses. Personal workspace reads remain unchanged.
- The projection does not spread the canonical object. Only explicitly classified workspace keys are returned; future unclassified top-level keys are excluded until reviewed and assigned a read policy.
- When CRM is not readable, CRM collections are omitted and project client labels/IDs are redacted. CRM record IDs are removed from proposal references; proposal content itself remains part of the separately authorized Proposals domain.
- Commerce catalogue and workspace preferences can be independently omitted.
- The canonical D1 snapshot is not mutated. Projection records are cloned before redaction; no redacted data is written back.
- Workspace mutations now require both the relevant write capability and the corresponding read capability for each changed key.
- Full snapshot restore now requires `workspace.restore` and every workspace-domain read capability. A restricted projection cannot be submitted as a full restore.

### Explicit dependency: Delivery and Finance

The canonical project record currently embeds financial values (`value` and `paid`), while Finance records reference project IDs and project-linked calculations. A Delivery-only projection would therefore expose financial data; a Finance-only projection would either reveal hidden project relationships or require unsafe placeholder behavior.

For this first slice, the server fails closed with `WORKSPACE_READ_DEPENDENCY` if exactly one of `delivery.read` and `finance.read` is granted. Both domains must be readable together, or both omitted. This is a deliberate temporary restriction, not the final product model. A later schema/read-model refactor must separate project delivery facts from financial facts before independent Delivery/Finance profiles can be activated.

### Not yet complete — profile activation remains prohibited

This slice does not implement access-profile storage or assignment. Existing roles currently receive all read capabilities, so the production response remains compatible while the projection contract is exercised by unit tests.

Before custom profiles can be enabled, complete:
- Import and local-recovery paths must not reintroduce hidden domains from a user-supplied or stale full backup.
- Export UI must clearly identify a partial accessible-view export and must not describe it as a complete workspace backup.
- Guided Setup counts, global search, My Day, notifications and derived dashboard counts must be proven to use only the authorized projection.
- Direct APIs, search endpoints, CSV/bulk selection, organization map metadata and every record picker must pass read-capability parity tests.
- Resolve the Delivery/Finance data-model coupling.
- Add profile-aware effective capability resolution and atomic mutation-time checks for all route families.
- Perform two-account browser acceptance and tenant-isolation tests before rollout.

Do not mark Q-016 complete or enable custom profiles after this slice alone.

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


## 13. Delivery/Finance separation — required canonical data-model change

The initial Q-016 projection deliberately failed closed while financial fields were embedded in Delivery records. Q-017 has since normalized those fields into separate Finance collections and updated the server projection to support independent Delivery and Finance reads. The canonical stored shape no longer embeds financial values in operational records; the remaining work is to complete the employee-facing Finance-only experience and prove every derived read surface follows the same policy.

### Verified field classification

| Current record / field | Domain | Required treatment |
|---|---|---|
| Project `id`, `name`, `status`, `due`, `estimatedHours`, `scopeSummary`, revision counters and milestones | Delivery | Keep on the Delivery project record. |
| Project `client` and `clientId` | CRM reference | Redact when CRM is unreadable; preserve canonical values on writes. |
| Project `value`, `paid`, `paymentDue` | Finance | Move to a project financial record. |
| Scope change title, description, hours, status, approval reference and timestamps | Delivery | Keep on the Delivery scope-change record. |
| Scope change `fee` | Finance | Move to a scope-change financial record. |
| Time-entry project, description, start/end timestamps | Delivery | Keep on the Delivery time-entry record. |
| Time-entry `hourlyCostRate` | Finance | Move to a time-entry cost record. |
| Expenses, payment records and rate inputs | Finance | Keep as Finance collections. |
| Tasks and dependencies | Delivery | Keep in Delivery; project references must be safe when projects are hidden. |
| Proposal amounts and quotations | Proposals | Keep within the separately authorized Proposals domain. |

### Proposed normalized workspace collections

The canonical workspace model should introduce three explicit Finance collections:

- `projectFinancials`: one record per project, keyed by `id` (equal to the project ID), containing contract value, amount paid and payment due date.
- `scopeChangeFinancials`: one record per scope change, keyed by `id` (equal to the scope-change ID) with its `projectId`, containing the fee. The Finance read projection may expose only a derived approved/not-approved flag where needed for financial calculations.
- `timeEntryCosts`: one record per time entry, keyed by `id` (equal to the time-entry ID) with its `projectId`, containing the hourly cost rate and any server-derived cost amount required for Finance reporting.

After normalization, Delivery records must not contain contract values, paid totals, payment dates, change fees or hourly cost rates. Finance collections must not contain delivery descriptions, client notes or unrelated operational details.

### Compatibility and migration strategy

Use an expand/normalize/contract sequence. Do not begin with a destructive SQL migration.

1. **Expand:** introduce the normalized collections and a workspace data-version marker. Keep the legacy reader compatible.
2. **Normalize:** implement an idempotent `normalizeWorkspaceFinancials` adapter that extracts legacy financial fields into the new collections and removes those fields from Delivery records in memory. Preserve IDs and exact monetary values; never recompute or round historical amounts.
3. **Read:** make the server projection operate on the normalized shape. Delivery-only views contain no financial fields. Finance-only views use minimal project/scope references with generic labels and no operational details.
4. **Write:** update the client to send Delivery and Finance changes as separate canonical keys. The server must require the matching read and write capability for each. A Delivery write cannot change project financials; a Finance write cannot change delivery descriptions or milestones.
5. **Restore/import:** normalize legacy full backups before canonical validation and restore. Partial accessible-view exports remain non-restorable.
6. **Backfill:** after all writers and readers use the normalized shape, run a versioned, resumable backfill of stored workspace snapshots. Record per-workspace success/failure without deleting the original until verification passes.
7. **Contract:** remove legacy field support only after all supported clients, restore paths and integrations have migrated.

### Finance-only and Delivery-only projections

- A Finance-only reader may receive stable IDs and generic labels such as `Restricted project` for referenced projects, but no project name, client, description, milestones, tasks or delivery notes. These references must be marked as projection-only and must never be persisted.
- A Delivery-only reader receives full delivery records but no project value/paid/paymentDue, scope-change fees, time-entry rates, expenses, payment records or Finance rate inputs.
- When a visible record refers to a hidden record, expose only the minimum stable reference needed for the visible workflow. Do not expose hidden record counts, names, email addresses or descriptive content.
- Global search, My Day, Guided Setup, dashboards, exports and record pickers must consume the same projection, not re-query canonical records.

### Required tests before removing the dependency

- Legacy v1 to normalized v2 conversion is idempotent and preserves all monetary amounts, IDs, dates, approval status and historical time costs.
- Repeated migration does not duplicate financial records.
- Finance-only projection contains no Delivery descriptions or CRM data.
- Delivery-only projection contains no Finance fields, rates, balances or payment metadata.
- A Delivery mutation cannot alter any Finance collection; a Finance mutation cannot alter any Delivery collection.
- Restore of legacy backups normalizes correctly; partial exports are rejected.
- Property-based tests cover missing optional fields, zero amounts, approved/declined changes, orphaned references, duplicate IDs and partial migrations.
- Two-account browser tests prove that hidden values do not appear in DOM, network responses, search indexes, notifications, export files or local recovery.

**Release gate:** keep Delivery and Finance coupled and keep custom profiles disabled until the normalized model, read projections, mutation checks, restore/import and every derived read surface pass this test set.


## Q-017 implementation checkpoint — normalized Finance boundaries (14 December 2026)

- PR #256 merged the normalized projectFinancials, scopeChangeFinancials and timeEntryCosts collections, the idempotent legacy normalizer, strict Finance field allowlists, and normalization across the audited workspace writers.
- The server projection now supports independent reads: Delivery-only views omit Finance values and collections; Finance-only views return normalized financial records and stable IDs without project names, client data, descriptions, tasks or delivery notes.
- For compatibility, the legacy client view rehydrates financial fields into Delivery records only when both Delivery and Finance are readable. The canonical stored shape remains normalized.
- PR #261 corrected scope-change Finance row preservation during Delivery edits and added regression coverage for edits, deletions and new records.
- PR #264 made organization currency available to Finance readers without granting unrelated workspace-preference access.
- The current follow-up adds projection-only approved-scope and time-cost summaries, a Finance-only project ledger with generic references, and normalized Finance collections in accessible-view exports.
- Custom access profiles remain disabled until write-control parity, all derived read surfaces, offline cache policy, restore/import, route parity and two-account browser acceptance are complete.

## Scope-change mutation preservation regression

Normalized `scopeChangeFinancials` records use the stable `id` of their corresponding Delivery scope-change record. Any Delivery scope-change update must filter this collection by `id`, preserve matching Finance rows, remove only rows for deleted scope changes, and create a zero-value Finance row for a new scope change. A regression test must cover all three cases before Q-017 advances.


## Finance currency context

The organization currency is required to interpret all financial amounts. The read projection may include the currency field when either `finance.read` or `workspace.preferences.read` is granted. This is a narrow shared-context exception: Finance-only access does not expose notification IDs, muted categories or unrelated workspace preferences.


## Q-017 Finance-only projection and usability increment

Finance-only workspace reads may include the following projection-only fields, which must never be persisted:

- `scopeChangeApprovalStates`: stable scope-change IDs paired only with a boolean approved flag, so Finance can calculate approved fees without receiving scope-change status text, descriptions or client approval references.
- `timeEntryCostSummaries`: stable time-entry and project IDs paired with a derived cost amount; do not expose time descriptions, start/end timestamps or task details.
- The organization currency is available with either Finance or workspace-preference read access.

The Expenses view may use these summaries to display project financial totals under generic project references when Delivery is hidden. Delivery-only users may continue time tracking, but must not see hourly cost rates, labour costs or project profitability. Accessible-view exports include canonical normalized Finance collections but omit projection-only summaries and remain non-restorable. These changes do not enable custom access profiles or grant additional write permissions.


## 14. Verified Q-016 / Q-017 implementation state — 14 December 2026

### Merged implementation

- **PR #267 — Complete the Finance-only workspace experience** merged to `main` at merge commit `8e723a66ea0a56bcbd637658551d4d840421330d`.
- Core CI and public website validation passed on the merged head `14e3506def402aa21fc2f9410e59dfc6fab6a2d8`; the production application build passed.
- The server-owned allowlist projection now returns independent Delivery and Finance views. Finance-only readers receive normalized financial records and safe generic project references without project names, client details, task data, time-entry descriptions or delivery notes.
- Delivery-only readers do not receive project values, payments, expenses, hourly cost rates, labour costs or profitability.
- The Finance-only ledger is available in the Expenses workspace. Time & Profit remains in Delivery and requires Delivery access.
- Project fee, payment due, collected/outstanding balances, invoice/payment-follow-up actions, contribution, labour cost, direct costs, margin and hourly cost rates are gated by Finance access.
- History, Leads, Clients and both Proposals views are gated by their corresponding server-authorized section availability. Finance-sensitive amounts in History are redacted when Finance is unavailable.
- Accessible-view exports retain the authorized normalized Finance collections while remaining explicitly partial and non-restorable. Projection-only summaries are not persisted.
- Existing owner/admin/member compatibility behavior is preserved. No production data or permissions were changed by this implementation.

### Remaining Q-016 release gates

- **Direct read-route parity:** complete a fresh route-by-route audit of every organization-scoped GET/list/search endpoint and confirm that each uses the centralized capability policy. The section 11 inventory is historical and must be reconciled against current code.
- **Guided Setup access awareness:** implemented in PR #269. Personal Onboarding receives server-authorized available sections, labels inaccessible recommendations and links to Organization Map; Finance recommendations open Expenses.
- **Write-control parity:** ensure every visible create/edit/delete/approve/publish action is capability-filtered in the UI and independently denied by its mutation endpoint. Current role compatibility still grants broad member writes; no custom profile is active.
- **Offline and recovery policy:** restricted accessible views are not written to the partial-workspace recovery cache. A previously authorized browser session may still retain a full local cache while offline; define and test the revocation policy before custom profiles.
- **Restore/import:** keep full restore limited to complete workspace authority; reject partial accessible-view files as full backups and validate legacy normalized Finance data before restore.
- **Derived read surfaces:** Guided Setup counts and recommendation availability now use the server-owned projection and capability-derived available-section list (PR #269). Still verify global search, My Day, notifications, record pickers, dashboards, exports and local recovery against the projected view. Do not issue secondary requests that rehydrate hidden canonical records.
- **Two-account acceptance:** after automated coverage, prove a restricted user cannot retrieve hidden data through the DOM, network, search, exports, local state or direct routes. Manual browser acceptance remains deferred until the full platform is built, per Founder direction.
- **Custom access profiles remain disabled.** Do not represent the current role-based view as configurable employee permissions.

### Production deployment status

The merge-triggered production workflow for commit `8e723a66ea0a56bcbd637658551d4d840421330d` passed Core CI but failed at the required `RESEND_API_KEY` preflight. The workflow skipped the D1 restore point, migrations, Worker deployment, endpoint verification, Lighthouse and Black release recording. Production is therefore **not verified for PR #267**. The authorized repository owner must configure the existing Resend API key as the GitHub Actions repository secret `RESEND_API_KEY`; never place the secret in chat or source control.

### Next engineering task

Complete the Q-016 direct read-route and write-control parity audit, beginning with organization-scoped endpoints outside `GET /api/workspace`. Add an allow/deny test for each sensitive read and mutation family, preserve the current role compatibility matrix, and record any endpoint that requires a separate public/customer/service principal. Do not activate custom profiles until these checks, offline-cache policy, restore/import safeguards and two-account acceptance are complete.
