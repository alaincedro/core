# CORE — Organization and Authorization Inventory

**Status:** First-pass source audit, 14 December 2026  
**Baseline:** `main` after Q-014 documentation merge, commit `c1f42c43edf2481a5be352fee4c4f03a7d9eefe4`  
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
| `/api/pages/domains` | Membership is checked through a dedicated authorization helper | Helper-based authorization; exact role contract requires a focused follow-up review | Must not be assumed equivalent to page editing until helper is verified |
| `/api/commerce/files` | Any member with organization membership can retrieve an attached product file | Reviewed upload and delete paths also check membership, not owner/admin | A member can replace or remove a shared product attachment; this needs a deliberate capability decision and regression coverage |
| `/api/customer-payment-connections` | Owner/admin | Owner-only configuration, activation and deletion | Sensitive payment credentials have a stricter role boundary |
| `/api/storefront/shop` | Owner/admin | Owner/admin change address; owner alone can unpublish | Public storefront status and administrative controls are distinct |
| `/api/storefront/orders` | Any member can list orders | Owner/admin update order status or link customer records; public checkout creates orders | Public order creation is not an authenticated member action |
| `/api/proposals/share` | Any member can list share metadata | POST currently checks membership but not an owner/admin role before creating a share; DELETE has a separate role check | Sharing can create a client-facing link and optionally send email; this is a consequential action that needs an explicit capability |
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

## 6. Next engineering sequence

1. Complete the route inventory, including the page-domain authorization helper, all workspace snapshot mutation paths, and any routes not listed above.
2. Create the canonical capability catalog and an owner/admin/member compatibility matrix for every current operation.
3. Add shared server authorization helpers and negative tests without changing existing behavior unexpectedly.
4. Split broad workspace writes into module-scoped operations, beginning with the highest-risk and highest-use workflows.
5. Add teams/units and scoped grants only after the capability model can enforce them.
6. Build My Access and the Organization Map from the server's effective-access projection.
7. Add dual-consent organization relationships, then narrowly scoped, revocable resource grants.

## 7. Scope and evidence limits

This is a source-code review of selected main-branch handlers and migrations on 14 December 2026. It does not establish that every production route, database migration, deployed binding or live account has been tested. Full route enumeration, automated authorization tests, and final browser acceptance remain outstanding. Manual browser acceptance stays deferred until the full CORE build is complete, as directed.
