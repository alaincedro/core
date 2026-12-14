# CORE — Organization and Authorization Inventory

**Status:** Complete first-pass route-module inventory and capability compatibility design, 14 December 2026  
**Baseline:** `main` after Q-014 and Organization Map documentation merges, commit `8546eefcaf303e8e63b0b6db00bc2990ef7b925a`  
**Purpose:** Establish what CORE currently models and enforces before introducing the Organization Map or new permission semantics.

## Executive finding

CORE has a working organization and membership foundation, but it does not yet have a granular capability system. Its effective organization roles are `owner`, `admin` and `member`. There are no first-class organization units, teams, team memberships, capability assignments, resource-level grants or organization-to-organization relationships in the reviewed schema.

The most important architectural constraint is the shared `organization_workspaces.data_json` document. It stores multiple operational domains in one organization-wide snapshot. The workspace API currently permits any organization member to replace that entire snapshot, subject to validation and optimistic version checks. This means the current membership gate does not provide safe module-level or record-level isolation between members. A UI-only permission map would therefore overstate the real security boundary.

**Decision:** Do not ship My Access as a claim of precise action-level permissions, and do not add UI-only access restrictions. First define and enforce server-side capabilities at the API/data boundary. Preserve current behavior until a migration plan and compatibility tests are ready.

## 1. Existing canonical model

| Area | Current source of truth | What it supports |
|---|---|---|
| Organization | `organizations` | Name, type, industry, creator, personal flag and timestamps |
| Membership | `organization_memberships` | One user per organization membership; role is owner/admin/member |
| Invitation | `organization_invitations` | Email-bound, expiring, single-use invitation with owner/admin controls |
| Organization workspace | `organization_workspaces` | One versioned JSON snapshot per organization |
| Personal workspace | `workspaces` | Legacy/personal user-scoped JSON snapshot |
| Website connections | `website_forms`, `website_api_keys`, `website_submissions` | Organization-scoped forms, bearer keys and captured enquiries |
| Pages and publication | `pages`, `page_routes`, `page_publications`, `page_domains` | Organization-owned web pages, publishing history and domain state |
| Commerce | Organization-scoped commerce tables plus workspace product data | Product/order and file relationships; storefront reads can be public |
| Audit | Platform/page/domain audit event tables | Existing audit records for selected platform and page/domain actions |

The organization migration creates a unique personal organization per account, membership, and organization workspace. It intentionally retains the legacy workspace snapshot during cutover.

## 2. Effective role model

- **Owner:** highest current organization role; can manage members, grant admin, configure payment settings and perform owner-only shop/payment actions.
- **Admin:** can manage regular members and invitations, and can manage several organization configuration surfaces. Cannot grant another admin or modify/remove the owner.
- **Member:** can read many organization surfaces and can use shared workspace features. Some routes grant write access based only on membership; others explicitly require owner/admin.

These are coarse roles, not a capability catalog. The same role does not yet have one centrally defined permission contract across every route.

## 3. Reviewed API authorization matrix

This matrix records the behavior visible in the reviewed handlers. It is not a substitute for route-level regression tests; the remaining routes and shared helper call sites still need a complete pass.

| API surface | Read boundary | Write boundary | Important observation |
|---|---|---|---|
| `GET/POST /api/organizations` | Signed-in user sees own memberships | Same-origin signed-in user creates an organization and owner membership | Organization creation bootstraps an empty shared workspace |
| `/api/organizations/members` | Any member can list member identities and roles | Owner/admin; admin is limited to regular members | Owner cannot be changed or removed through these handlers |
| `/api/organizations/invitations` | Owner/admin | Owner/admin; only owner can invite an admin | Invitations are email-bound, expire and can be revoked |
| `POST /api/organizations/invitations/accept` | N/A | Authenticated, verified invited email; invitation is consumed and membership created | Acceptance is bound to the invited email and one-time token |
| `GET/PUT /api/workspace?organizationId=…` | Any member | Any member can submit a complete organization workspace snapshot | PUT checks membership, schema validity and expected version, but does not distinguish roles or protect individual modules/records |
| `/api/website/connect` | Any member can view forms/submissions; verification token is hidden from non-admins | Owner/admin for connection management and submission-to-client actions | Good example of route-specific coarse role gating |
| `/api/website/credentials` | Owner/admin receive key metadata; other members receive an empty list | Owner/admin create/revoke keys | Key material is not returned by the read handler |
| `/api/pages` | Any member can list pages | Owner/admin create, edit and archive | Page writes already have a coarse server-side role check |
| `/api/pages/publish` and `/api/pages/history` | Owner/admin | Owner/admin | Publishing and restore are separate from ordinary page read |
| `/api/pages/domains` | Owner/admin | Owner/admin | Dedicated helper explicitly requires owner/admin before custom-domain management |
| `/api/commerce/files` | Any member with organization membership can retrieve an attached product file | Reviewed upload and delete paths also check membership, not owner/admin | A member can replace or remove a shared product attachment; this needs a deliberate capability decision and regression coverage |
| `/api/customer-payment-connections` | Owner/admin | Owner-only configuration, activation and deletion | Sensitive payment credentials have a stricter role boundary |
| `/api/storefront/shop` | Owner/admin | Owner/admin change address; owner alone can unpublish | Public storefront status and administrative controls are distinct |
| `/api/storefront/orders` | Any member can list orders | Owner/admin update order status or link customer records; public checkout creates orders | Public order creation is not an authenticated member action |
| `/api/proposals/share` | Any member can list share metadata | POST and DELETE check membership but do not require an owner/admin role | Any member can create a client-facing link (and optionally trigger email) or revoke outstanding links; both need explicit capabilities and audit coverage |
| `/api/website/v1/submissions` | N/A | API bearer key scoped to a verified active form; rate limited and idempotency-aware | External website submission is a service credential flow, not member login |
| `/api/storefront` and public proposal routes | Publicly available for published/valid public tokens | Public customer submission/response only | Public reads must remain separate from internal organization map visibility |
| `/api/workspace/export` | Signed-in account's personal workspace | Read/export only | Does not currently export an organization workspace |

## 4. Confirmed gaps and risks

1. **Whole-workspace write authority is too broad for a granular access promise.** Any member can replace the shared organization JSON snapshot. Optimistic concurrency protects against accidental overwrites, not unauthorized changes to another module's data.
2. **Authorization is distributed.** Routes independently call `getOrganizationMembership`, inspect role strings, or use `requireOrganizationAccess`. This makes drift likely and prevents one trustworthy effective-access explanation.
3. **Role meanings vary by route.** Some member actions are allowed by membership alone; others are owner/admin-only; some are owner-only. The behavior is not yet represented in a typed, centrally testable capability catalog.
4. **Shared product attachments are membership-writable.** The file API needs a capability decision, especially because attachments may be required for a published digital product.
5. **Proposal sharing is consequential.** Both create-share and revoke handlers currently check membership without an owner/admin role. Any member can create a client-facing link (optionally sending email) or revoke an existing link.
6. **No first-class teams/units or cross-organization link model exists in the reviewed organization migrations.**
7. **Audit coverage is uneven.** Some page/domain operations write audit events; organization membership and all module mutations do not yet share one consistent audit contract.

## 5. Architecture implications

- Keep D1 and canonical records as the source of truth. Do not duplicate workspace records into a graph database.
- Build a typed capability catalog that names subject, action, resource type, organization scope, and any record/team constraints.
- Resolve effective access centrally, but enforce it server-side in every protected handler and data mutation. UI visibility is only a projection of that decision.
- Preserve current behavior through an explicit compatibility/migration phase. Do not silently remove member workflows or grant new access.
- Break the monolithic workspace snapshot into module-specific mutations over time. Until then, the API must not claim record-level access isolation it cannot enforce.
- Keep organization relationship and data-sharing authorization separate. A relationship alone must never grant data access.
- Add denial, membership-change, cross-tenant and stale-version tests before introducing new access semantics.


## 6. Complete API route-module inventory

A source pass covered all **54** files under `app/src/routes/api/` on the baseline commit above. The route audit has been translated into the typed compatibility catalog and an initial migration slice; the remaining handlers still require centralization and parity coverage. This is a route-module inventory, not proof that every possible branch or downstream data access has been penetration-tested.

| Domain | Route modules | Authorization class / notes |
|---|---|---|
| Account and identity (12) | `auth.accept-account-invitation`, `auth.consume-link`, `auth.delete`, `auth.demo-login`, `auth.login`, `auth.logout`, `auth.magic-link`, `auth.me`, `auth.password-reset-request`, `auth.password-reset`, `auth.register`, `auth.verify-email` | Account/session/token lifecycle; same-origin, verified email, expiry and rate limits vary by operation. Not organization capabilities. |
| Billing (5) | `billing.checkout`, `billing.config`, `billing.portal`, `billing.status`, `billing.webhook` | User subscription and provider integration; authenticated account actions or signed provider webhook. Keep separate from organization customer-payment capabilities. |
| Black control room (8) | `black.audit`, `black.consume-link`, `black.directory`, `black.logout`, `black.magic-link`, `black.overview`, `black.releases`, `black.verify-email` | Separate platform-owner principal/session. Never inherit ordinary organization membership or expose these capabilities in customer-facing My Access. |
| Commerce files (1) | `commerce.files` | Organization-member access currently protects read/upload/delete; shared product file mutation needs a named capability. |
| Customer payment connections (4) | `customer-payment-connections`, `customer-payments.checkout`, `customer-payments.status`, `customer-payments.webhook` | Organization configuration uses owner/admin read and owner-only sensitive activation/configuration; checkout/status/webhook are customer/provider flows, not ordinary staff permissions. |
| Guided Setup (1) | `guided-setup` | Platform scope uses Black owner; personal scope is per user and organization membership. Treat setup progress as personal, not a team-wide permission grant. |
| Organizations (4) | `organizations`, `organizations.members`, `organizations.invitations`, `organizations.invitations.accept` | Membership listing and organization creation; owner/admin member and invitation management; invitation acceptance is email-bound and token-authorized. |
| Pages (5) | `pages`, `pages.domains`, `pages.history`, `pages.public`, `pages.publish` | Member page read; owner/admin page changes, publication history/restore, publishing and custom-domain management; published page delivery is public. |
| Proposals (2) | `proposals.public`, `proposals.share` | Internal share listing/creation/revocation is membership-gated; public response uses expiring share token. Share creation/revocation is consequential and requires explicit capability and audit semantics. |
| Storefront (4) | `storefront`, `storefront.orders`, `storefront.search`, `storefront.shop` | Public catalog/search and checkout; organization members read orders; owner/admin order management; owner/admin shop configuration and owner-only unpublish. |
| System (1) | `system.status` | Public operational/configuration status only; must not leak secrets or privileged account details. |
| Website intake (5) | `website.connect`, `website.credentials`, `website.form`, `website.submit`, `website.v1.submissions` | Owner/admin connection and key management; public form; public submission and bearer-key API intake. External API keys are service principals scoped to a form/organization. |
| Workspace (2) | `workspace`, `workspace.export` | Organization and personal workspace read/write; organization snapshot is currently whole-document writable by any member. Export is account-personal. |

### Route-level classification rules

- **Human organization member:** authenticate the user, resolve the organization from a validated request field, and verify current membership for every operation. Never trust a client-provided role or cached UI state.
- **Elevated organization action:** additionally require the named capability at the server/data boundary. Owner/admin checks currently exist in several handlers but are distributed and inconsistent.
- **Public customer action:** use a deliberately scoped public identifier, expiring token, verified publication, or checkout order reference. Do not treat public access as membership.
- **Integration/service action:** authenticate the API key or provider signature, scope it to the specific organization/form/order, enforce revocation and rate limits, and never reuse a human session.
- **Platform-owner action:** use the separate Black session and configured owner principal. Never derive Black authority from an organization role.
- **Account/billing action:** scope to the signed-in account or signed provider webhook. Organization membership does not grant authority over another user's subscription.

## 7. Proposed centralized capability contract

Use a typed capability vocabulary, not ad hoc role checks in every route. The following is the first compatibility catalog; capability names describe server actions and can later be assigned to teams or scoped grants without changing UI labels.

| Capability family | Initial capability identifiers | Existing compatibility rule |
|---|---|---|
| Organization | `organization.read`, `organization.update` | All current members read; owner/admin manage organization settings where those APIs exist. |
| Membership | `members.read`, `members.manage`, `invitations.manage` | All current members read the roster; owner/admin manage members/invitations; only owner grants admin or removes/demotes admins. |
| Workspace | `workspace.read`, `workspace.write` | Preserve current all-member behavior during compatibility phase. Do not pretend this isolates modules; granular module capabilities remain unavailable until the snapshot is decomposed. |
| CRM and delivery | `crm.read`, `crm.write`, `delivery.read`, `delivery.write` | Current shared-snapshot behavior is all-member. Any future narrowing requires explicit migration and owner-visible impact review. |
| Proposals | `proposals.read`, `proposals.write`, `proposals.share.create`, `proposals.share.revoke` | Preserve current membership behavior initially; sharing and revocation must become explicit auditable actions before differentiated access is exposed. |
| Pages and domains | `pages.read`, `pages.manage`, `pages.publish`, `domains.manage` | All members read pages; owner/admin manage pages, publish, restore history and configure custom domains. |
| Commerce | `commerce.read`, `commerce.files.read`, `commerce.files.write`, `commerce.files.delete`, `orders.read`, `orders.manage`, `shop.manage`, `shop.unpublish` | Product file operations currently permit any member; preserve until the new contract is approved and migration is safe. Orders read for members; order management and shop management owner/admin; unpublish owner-only. |
| Website connections | `website.connections.read`, `website.connections.manage`, `website.credentials.manage` | Members can inspect forms/submissions; owner/admin manage connections and credentials. Secrets remain hidden from non-admins. |
| Customer payments | `payments.connections.read`, `payments.connections.manage`, `payments.activate` | Owner/admin read/manage where current route allows; owner-only activation and sensitive configuration. Public customer checkout and signed provider callbacks remain separate principals. |
| Audit | `audit.read` | Black platform audit is separate; organization-level audit should be added before granting this capability to any organization role. |
| Organization network (future) | `network.links.read`, `network.links.manage`, `network.grants.manage` | No current implementation. Both organizations must accept a link; a link alone grants no data access. Grants are separate, narrow, revocable and auditable. |

### Evaluation contract

A future authorization decision must be evaluated against:
- **Subject:** authenticated user or explicitly scoped service principal.
- **Action:** stable capability identifier.
- **Resource:** typed resource and resource ID, not merely a UI route.
- **Tenant:** organization ID, checked against current membership or a separately granted relationship.
- **Scope:** organization-wide, unit/team, project, record or field; absent scope must never silently widen access.
- **Context:** operation-specific constraints such as owner-only activation, publication state, token expiry, invitation email, or account status.

Decision result should be a structured allow/deny with a stable reason code for server logs and the My Access explanation. Deny by default, fail closed, re-check at mutation time, and avoid exposing resource existence across tenants.

### Compatibility and rollout rules

1. First centralize the names and semantics of existing permissions without changing current allow/deny outcomes.
2. Build parity tests for owner/admin/member across every organization route in the inventory.
3. Add capability assignments only after compatibility is proven; no implicit grant from organization relationships, audience visibility, job title or team membership.
4. Keep a temporary compatibility adapter for existing role checks, with a removal deadline and route coverage tracking.
5. Split `organization_workspaces.data_json` into module-owned, validated mutations before enabling module-level restrictions. A member cannot be safely denied one module while retaining whole-document write access.
6. Use atomic server-side checks in the same transaction/statement where a mutation is performed when practical, to reduce membership-change and time-of-check/time-of-use races.
7. Log sensitive grants, denials, role changes, invitation actions, share create/revoke, payment configuration, publication, domain and file operations. Never log tokens, secrets or customer content.
8. Provide an accessible, searchable tree/list as the primary Organization Map; graph is a secondary exploration view, not the only navigation or permission explanation.

## 8. Initial implementation checkpoint

A typed compatibility catalog now exists at `app/src/lib/organization-capabilities.ts`. It defines stable capability IDs, maps the currently shipped owner/admin/member behavior, and denies unknown roles/capabilities. Unimplemented organization-network capabilities are denied for every role. This is deliberately a compatibility adapter, not a capability-assignment database or a claim of record-level isolation.

The first migration slice now consumes the shared catalog in:
- `commerce.files`: separate read, write and delete capability checks (current roles remain unchanged).
- `proposals.share`: separate create and revoke checks (current roles remain unchanged).
- `customer-payment-connections`: read, activation and credential-management checks.
- `storefront.shop`: shop management and owner-only unpublish checks.
- `website.connect`: read/manage capability distinction.
- `pages-domains.server`: custom-domain management check.

Automated tests cover role compatibility, owner/admin hierarchy, unknown-role fail-closed behavior, unimplemented network denial, and route adoption. This is the first incremental slice; other organization routes still contain direct role/membership checks and must migrate with parity tests.

## 9. Confirmed route-specific priority issues

- **P0 architecture blocker:** whole-workspace organization PUT has membership-only authorization and replaces all module data. Capability UI and module restrictions must wait for scoped writes.
- **P1:** proposal-share create and revoke are membership-only. Both actions should be separate capabilities with audit events; creation may trigger outbound email.
- **P1:** commerce file GET/POST/DELETE are membership-only. Define read, replace and delete separately because published digital products depend on these files.
- **P1:** guided setup is correctly scoped to personal user progress or separate Black platform progress; it should not become a shared permission control.
- **P1:** public storefront, published pages, proposal links, website forms, external API keys, customer checkout and provider webhooks must remain distinct from human organization permissions.
- **P2:** organization audit coverage and a complete resource inventory need expansion before introducing cross-organization resource grants.


## 10. Next engineering sequence

1. Complete the route inventory, including the page-domain authorization helper, all workspace snapshot mutation paths, and any routes not listed above.
2. Create the canonical capability catalog and an owner/admin/member compatibility matrix for every current operation.
3. Add shared server authorization helpers and negative tests without changing existing behavior unexpectedly.
4. Split broad workspace writes into module-scoped operations, beginning with the highest-risk and highest-use workflows.
5. Add teams/units and scoped grants only after the capability model can enforce them.
6. Build My Access and the Organization Map from the server's effective-access projection.
7. Add dual-consent organization relationships, then narrowly scoped, revocable resource grants.

## 11. Scope and evidence limits

This is a source-code review of all 54 API route modules and selected shared helpers/migrations on the stated baseline. It does not establish that every conditional branch, database migration, deployed binding or live account has been tested. Route-level parity tests, downstream data-access review, migration verification and final browser acceptance remain outstanding. Manual browser acceptance stays deferred until the full CORE build is complete, as directed.


## 12. Implementation checkpoint — 14 December 2026

- PR #220 merged the architecture and initial authorization inventory.
- PR #221 merged `app/src/lib/organization-capabilities.ts`, the typed owner/admin/member compatibility catalog, unknown-role/capability denial, and the first migration slice for commerce files, proposal shares, payment connections, storefront shop controls, website connections and page domains.
- PR #222 merged centralized `workspace.read` and `workspace.write` compatibility checks into `/api/workspace`; organization GET now projects the current membership role for the read check, and organization PUT resolves the current role before write authorization.
- PR #222 deliberately preserves the existing compatibility policy: all current members retain `workspace.write`. This is centralization, not a permission reduction or module isolation. The PUT handler still accepts a complete workspace snapshot, so it remains unsafe to expose granular module-level permissions.
- PR #222 PR checks passed: Core typecheck/tests/production build and public-route validation. Main CI and production deployment were still running at the checkpoint; no production deployment claim is made here.

### Next implementation milestone

Design and implement a backward-compatible, module-owned mutation contract for the shared organization workspace. Each mutation must identify one canonical collection/domain and operation; the server must load the current organization membership and capability, validate the targeted records and relationships, and apply the change without replacing unrelated collections. Add idempotency/concurrency protection and negative tests for cross-organization IDs, unauthorized collections, stale versions and destructive relationship side effects. Migrate one bounded workflow first, keep the legacy snapshot path explicitly marked as compatibility-only, and do not present My Access as granular until all supported write paths have equivalent enforcement.


## 13. Module-owned mutation design

The follow-on design is recorded in `docs/product/ORGANIZATION_WORKSPACE_MUTATION_CONTRACT.md`. It specifies an additive mutation endpoint that merges only explicitly named workspace keys into the current canonical snapshot, maps each key to a code-owned capability domain, validates the merged document, and uses an atomic version check tied to the caller's current membership role. The browser must send only keys changed from its last server-confirmed baseline. All direct server-side writers must use the same version discipline. The legacy whole-snapshot PUT path must be retired or restricted before differentiated module permissions or granular My Access claims are enabled.


## 14. Capability route migration checkpoint — 14 December 2026

- PR #226 migrated normal browser autosave to changed-key workspace mutations. Its main-branch Core CI and production deployment passed.
- PR #227 added atomic current-role predicates to the legacy snapshot writer and the proposal, website-enquiry and commerce order-to-client direct writers. Its main-branch Core CI and production deployment passed.
- PR #229 continues the compatibility migration to the typed catalog across organization invitations, member management, Pages, publication history, publishing, website API credentials and storefront order read/manage operations.
- The route migration preserves the shipped owner/admin/member allow/deny outcomes. Owner-only admin grants remain separately represented by `members.grant_admin` and `invitations.invite_admin`.
- The atomic SQL predicates remain in place where writes can race with role changes. Centralized capability checks do not replace mutation-time authorization.
- PR #229 validation is pending. Do not treat its code as merged or deployed until checks pass and the merge is verified.
- The legacy whole-snapshot `PUT /api/workspace` remains a compatibility path. Granular module permissions and user-facing My Access must remain unavailable until all workspace writers are migrated and the legacy path is retired or safely restricted.


## 15. Workspace snapshot write-path audit — 14 December 2026

The route-source audit distinguishes ongoing mutations from initial provisioning and public token workflows:

- **Normal signed-in autosave:** `POST /api/workspace/mutations`, using the canonical changed-key registry, membership capability checks, merged-data validation, version compare-and-swap and atomic current-role recheck.
- **Legacy signed-in compatibility:** `PUT /api/workspace` still accepts a full snapshot. Its current role is checked atomically, but it remains a broad replacement path and must be retired or safely restricted before granular access is enabled.
- **Signed-in direct snapshot writers:** proposal email status updates, website enquiry-to-lead conversion and commerce order-to-client linking. These retain version checks and atomic membership-role predicates while migration proceeds.
- **Public proposal response:** `POST /api/proposals/public` is a separate token-authorized customer action. It updates the canonical workspace using a version check and a still-valid, unrevoked proposal token; it must not be treated as an organization member or forced through a human-session permission check.
- **Initial provisioning only:** account registration, personal-organization creation, invitation acceptance and personal-workspace-to-organization bootstrap can insert or copy an initial workspace snapshot. These are creation/migration paths, not ongoing replacement writers; they still require tenant-safe membership and idempotency checks.
- **Read-only paths:** public storefront resolution, Commerce product-file reads, guided setup's workspace-derived suggestions, and Black's workspace counts do not mutate the organization snapshot.

The audit confirms that public proposal responses and provisioning paths must remain explicitly documented exceptions. They do not justify retaining broad signed-in snapshot replacement for ordinary editing. The migration acceptance tests must cover all these distinct principals and write categories.


## 16. Mutation-time authorization continuation — 14 December 2026

- PR #230 merged: Website API credential creation/revocation and Commerce order updates now recheck the actor's current organization role in the database write predicate.
- PR #231 merged: Page creation, editing, archive, publish, unpublish and publication restore operations now bind every related write to the actor's current membership role. The associated Page routes, publication snapshots, audit records and Store Page address synchronization are included.
- PR #231 Core CI and public-route validation passed. The Cloudflare Worker deploy step completed, but post-deploy endpoint verification failed because the runner could not resolve `core.crt.rw`; production release verification is therefore not confirmed.
- PR #232 (pending): Website Connect creation, update, TXT verification, activation, API-key revocation, enquiry-to-client linking and bulk deletion are being migrated to mutation-time role checks. Enquiry-to-lead conversion already has the atomic membership predicate and workspace version compare-and-swap.
- Public website submission intake remains a public/token-based customer workflow, not an employee mutation.
- Continue preserving the owner/admin/member compatibility matrix. No granular grants or My Access claims are enabled until the remaining write paths and legacy snapshot route are resolved.


## 17. Remaining business mutation families — 14 December 2026

- PR #235 merged: custom-domain creation and refresh writes now check current membership in SQL; Cloudflare removal revalidates access before the external action and reliably records the completion of an already-authorized removal.
- PR #236 (pending): Store Page creation/address changes/unpublishing, private Commerce file upload/deletion, sandbox payment activation/credential save/removal, and proposal-link creation/revocation are being migrated to mutation-time role predicates.
- External side effects are treated separately from database authorization: uploaded objects are cleaned up when the metadata write is denied; already-completed file/domain deletion is reconciled so the database does not retain stale references.
- Workspace restoration already uses the canonical `workspace.restore` capability and role-bound versioned workspace writes.
- Remaining review still required for every signed-in organization writer, including capability parity, race behavior, and rollback-safe external operations.


## 18. Current implementation state — 14 December 2026

- PR #230 — order and Website API credential mutation-time role checks — merged; automated validation passed.
- PR #231 — Page creation/edit/archive/publish/unpublish/restore mutation-time checks — merged; automated validation passed.
- PR #232 — Website Connect mutation-time checks — merged; automated validation passed.
- PR #235 — custom-domain mutation authorization — merged; automated validation passed.
- PR #236 — Store Page, Commerce file, payment-connection and proposal-link mutation-time checks — merged; automated validation passed.
- The organization-scoped `PUT /api/workspace` no longer accepts a full snapshot: it returns HTTP 410 with `WORKSPACE_RESTORE_REQUIRED`. Normal browser autosave uses changed-key `POST /api/workspace/mutations`; initial device migration and explicit conflict resolution use the separate `POST /api/workspace/restore` contract. Personal workspace PUT behavior remains separate.
- Known direct server-side organization-workspace writers use atomic membership-role and version predicates. Public proposal responses, public website submissions, checkout and provider webhooks remain distinct token/public/service-principal flows.
- PR #237 (pending): first Organization Map API and four-lens read-only UI. The access view is a server-derived explanation of the current compatibility role policy, not yet a custom grant system.
- Production deployment status remains unconfirmed: the latest main-branch Worker deployment completed, but the post-deploy system-readiness contract failed. Do not infer release success from CI or Worker upload alone.


## 19. Organization Map read-only foundation — 14 December 2026

- PR #237 merged the membership-scoped `GET /api/organization-map` projection and the four-lens Organization Map interface.
- The endpoint checks current organization membership and `organization.read`; member identities and integration metadata are returned only under the corresponding read capability. Sensitive credential/token fields are excluded.
- My Access derives from the typed owner/admin/member compatibility catalog. It is a read-only explanation, not a custom grants table. The role policy intentionally preserves existing behavior; no module-level, team-level or record-level isolation is claimed.
- PR #239 merged a direct workspace-switch action for other organizations already associated with the signed-in user. This reuses the established workspace-switch routine and does not merge records or grant cross-organization access.
- Formal organization-to-organization relationships and resource sharing remain separate dual-consent capabilities; shared membership, names or email addresses never imply a relationship or data grant.
- Production verification is still blocked by the missing GitHub Actions repository secret `RESEND_API_KEY`. PR #237's Worker upload completed but endpoint readiness failed; PR #238's deployment gate stops before migration/deploy until the secret is configured. Keep the release state unverified.


## 20. Read-side authorization gap and Q-016

The route audit identified a material limitation that must be resolved before custom module permissions are enabled:

- `GET /api/workspace?organizationId=...` checks organization membership and `workspace.read`, then returns the full canonical `organization_workspaces.data_json` snapshot.
- The snapshot includes CRM, proposals, delivery, finance, Commerce and workspace preference collections.
- The existing mutation registry maps changed keys to write capabilities, but those write capabilities do not filter the data returned by the workspace GET endpoint.
- Consequently, denying a future module write capability would not prevent the member from reading that module's records through the shared snapshot.
- Cross-domain references are enforced by `validWorkspaceData`; naive omission of arrays would break valid client data and relationships.

Q-016 addresses this gap before access-profile activation. See `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md` for the domain mapping, safe reference projection, other read surfaces, migration stages and acceptance tests.

Until Q-016 is complete, preserve the current role compatibility matrix and describe My Access only as an explanation of the existing policy. Do not claim module-level read isolation or activate custom profiles.


## 21. Explicit read capability parity and remaining projection gap — 14 December 2026

- PR #244 merged: Guided Setup's organization assessment now checks `workspace.read` before reading the workspace snapshot for domain counts.
- PR #246 merged: Pages list, Website Connect forms/submissions and proposal-sharing metadata now explicitly check `pages.read`, `website.connections.read` and `proposals.read`.
- Other current read paths use their existing capabilities, including `orders.read`, `commerce.files.read`, `payments.connections.read`, `members.read`, `invitations.manage`, `pages.manage`, `domains.manage` and `website.credentials.manage`.
- The complete organization snapshot remains available through `GET /api/workspace` to members with `workspace.read`. This is the major remaining read boundary. Client-side search, notifications/My Day and local export are derived from that snapshot.
- Workspace restore remains a full-snapshot operation. It must not accept a partial, permission-filtered view as a full restore source.
- See `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`, section 11, for the route-by-route read inventory and Q-016 implementation target.


## Latest verification — 14 December 2026

- PR #246 is merged. Its Core CI and public-route validation both passed.
- Main Core CI run `49325009709` completed successfully, including tests, production build and client performance budgets.
- Main deployment run `49325009760` failed at the explicit `RESEND_API_KEY` preflight. The D1 restore point, migrations, Worker deployment, endpoint verification, Lighthouse and release recording were all skipped. Production is not verified.
- PR #247 merged the Q-016 read-surface inventory and access-boundaries design updates at docs commit `7e4907ea383ea63ae83b1ef3afb23e1dd13b371c`.
- Latest application code commit remains `847b0cd619f1dc1c826335c3458d3d24f9385655`; the newer main head is documentation-only.
- The next engineering task remains the server-side projection for `GET /api/workspace`, followed by search, notifications, exports and restore/recovery parity.
- The only external release blocker is still the authorized repository owner configuring the `RESEND_API_KEY` GitHub Actions repository secret. Never request the value in chat or commit it.


## 22. Q-016 first projection slice — implementation under review

The current application branch `feat/organization-workspace-read-projection` introduces the first server-owned organization workspace read projection.

- New domain read capabilities: `crm.read`, `proposals.read`, `delivery.read`, `finance.read`, `commerce.catalog.read`, `workspace.preferences.read`.
- Current owner/admin/member compatibility remains unchanged; all current roles retain all six read capabilities.
- Organization `GET /api/workspace` uses an explicit allowlist projection; personal workspace reads are unchanged.
- Unknown top-level workspace keys are not returned by the organization projection until explicitly classified.
- CRM records are omitted when CRM read is absent; denormalized project client names/IDs and proposal CRM references are redacted.
- Delivery and Finance are currently a coupled read boundary because project records embed financial values and Finance records reference projects. A mismatched grant fails closed with `WORKSPACE_READ_DEPENDENCY`.
- Workspace changed-key mutations require the corresponding read and write capabilities.
- Full restore requires `workspace.restore` plus every workspace-domain read capability, preventing a partial projection from replacing hidden canonical domains.

This is a first implementation slice, not profile activation. Imports, local recovery, export labeling, derived UI parity, all direct read surfaces and the Delivery/Finance model split remain release gates. See section 12 of `ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`.

- The changed-key mutation merge preserves CRM client/lead references and hidden project links from the canonical snapshot when a caller cannot read those references. New records cannot smuggle hidden CRM/project IDs through the redacted view. This prevents an ordinary edit to a visible project or proposal from persisting a redaction placeholder or erasing an inaccessible relationship.
- Both the base `workspace.read` capability and the relevant per-domain read plus write capabilities are required for organization workspace mutations. Full restore also requires the base workspace read capability.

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


## 23. Delivery/Finance field overlap — model split required

The current project record stores `value`, `paid` and `paymentDue` beside Delivery fields. Scope-change records store both delivery hours/status and Finance fee. Time entries store both operational time data and hourly cost rates. The current projection therefore correctly denies independent Delivery/Finance grants.

The approved direction is to move financial attributes into `projectFinancials`, `scopeChangeFinancials` and `timeEntryCosts`, with an idempotent legacy normalizer and separate mutation keys. See section 13 of `ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md` for the field map, migration sequence and acceptance tests. Do not remove the current fail-closed dependency or activate custom profiles before this work is complete.
