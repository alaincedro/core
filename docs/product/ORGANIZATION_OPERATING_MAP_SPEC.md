# CORE — Organization Operating Map and Connection Fabric

**Status:** Product architecture proposal approved for engineering discovery, 14 December 2026  
**Working name:** CORE Organization Map  
**Purpose:** Make CORE understandable as a living model of an organization, its people, teams, work, systems, connections and access—without turning the product into a complicated diagram or weakening tenant boundaries.

## 1. Product thesis

CORE should become the place where an organization can see how it works, understand who can do what, connect the tools and organizations it already uses, and move from an intention to the correct next action.

This is not a replacement dashboard, an org chart, a new mega-menu, or a graph database project. It is a permission-aware navigation and relationship layer over CORE's existing organization, workspace and workflow capabilities.

**One organizational reality. Multiple safe views. One simple path to action.**

The map must be useful to a new employee, a team lead, an owner and an external collaborator without showing each person information they are not authorized to see.

## 2. The proposed new interaction: the Living Organization Map

The proposed experience has four connected surfaces, presented as one product area called **Organization Map**.

### A. The Map — understand how the organization fits together

A calm, structured map with four switchable lenses:

- **Structure:** organization → business units/departments → teams → people and responsibilities.
- **Work:** goals/commitments → workflows → projects → tasks and deliverables.
- **Systems:** CORE capabilities → tools → connected services/websites → data they exchange.
- **Access:** people/groups → roles → permitted capabilities → scoped records/actions.

Do not show every node and edge at once. The default is a readable nested overview with a small number of meaningful connection lines. Selecting a node opens a contextual side panel. Users can expand one level, search, filter, and follow a relationship. A graph layout is an optional way to inspect a local neighborhood, never the only way to navigate.

Every node answers: what is it, who owns it, what does it connect to, what can I do here, and where do I go next?

### B. My Access — make permissions understandable

Every member gets a plain-language access profile:

- My organization and memberships.
- My team(s), responsibilities and assigned role(s), when configured.
- Tools and areas I can open.
- Actions I can perform: view, create, edit, approve, manage access, export, connect or delete, as actually supported.
- The scope of those actions: all permitted organization records, a team/project, assigned records, or a specifically shared resource.
- Why access exists: role, team assignment, direct grant or approved cross-organization share.
- What is unavailable and the safe next step: request access from the correct owner/admin, or ask an administrator to explain the policy.

Use three clear states: **Available**, **Available with limits**, and **Request access**. Do not expose confidential names, record contents, or even the existence of a private resource if its visibility policy forbids that. Explain a denial only at the safest level.

An access preview is informative, not authoritative. The server remains the authority for every action.

### C. Work Paths — make every tool easy to use

Replace the expectation that users must learn the module menu with a task-first route.

A person starts with an intention such as:
- Bring in a new customer.
- Prepare and send a proposal.
- Start or deliver a project.
- Review work that needs attention.
- Publish a product or handle an order.
- Connect a website or external service.
- Request access or invite a teammate.

CORE then shows a short path: **Start → Do → Review → Next**. Each step opens the existing canonical tool and record. It shows prerequisites, explains what will happen, preserves progress, and links the outcome to the next step. It must not duplicate business logic or create shadow copies of records.

The workflow guide is role- and context-aware. It recommends a route based on the user's current access, the active organization, existing records and completed steps. It never silently performs consequential actions.

### D. Organization Connections — connect what already exists

Organizations in CORE must be able to form an explicit **Organization Network** without being merged.

Supported relationship types should be validated against the product's real needs, starting with:
- Parent / subsidiary
- Branch / business unit
- Partner
- Client / customer organization
- Supplier / service provider

A connection is a relationship between separate organization identities, not a new shared tenant. The first organization proposes the connection; an authorized representative of the other organization accepts it. Both sides can see the relationship, its status and the people responsible for it.

**A relationship never grants data access by itself.** Data or capabilities are shared only through a separate, explicit, narrow, revocable grant that names the resource, allowed actions, recipient organization/users, expiry (where appropriate), purpose and granting authority. Revocation stops future access. The source organization remains the source of truth; shared views should reference source records where possible rather than creating uncontrolled copies.

Do not infer that two organizations should be linked because they share a domain, email, owner or name. Offer a verified connection flow and resolve duplicates with human confirmation.

## 3. The core design invention: Intent-to-Access Routing

The differentiating interaction is the **Intent-to-Access Route**.

Instead of asking “Which module do you want?”, CORE asks “What are you trying to accomplish?” It combines four live inputs:

1. The user's current organizational position and memberships.
2. The user's effective permissions and scope.
3. The current state of relevant work and records.
4. The available CORE tools and verified external connections.

It then generates a short, explainable route through existing tools. Each step carries its source and destination, required permission, prerequisites, responsible person/team and resulting record. If a step is blocked, CORE explains the minimum safe reason and offers an access request or an authorized alternative.

Example:
A member chooses “Turn this website enquiry into paid work.” CORE routes them through the existing submission, lead, client, proposal/quotation, accepted work, project, invoice document and recorded/verified payment stages—but only exposes actions their permissions allow. It distinguishes a manually recorded payment from a provider-confirmed payment. It does not claim a workflow stage is live unless the underlying capability exists.

This is not a generic AI chatbot. It is a deterministic workflow router built from a typed catalog of capabilities, explicit transitions, preconditions and permission checks. Natural-language assistance may be layered on later, but cannot decide authorization or invent valid actions.

## 4. Canonical relationship model

Build a typed organizational relationship layer, not an unbounded free-form graph.

Initial node types:
- Organization
- Organizational unit / department
- Team
- Person (existing user identity)
- Role / responsibility
- Capability / tool
- Workflow / workflow step
- Project / task / client / proposal / order (references to canonical records)
- Integration / website / external service
- External organization
- Shared resource / access grant

Initial relationship types:
- contains
- member_of
- reports_to (optional and privacy-controlled)
- responsible_for
- assigned_to
- uses
- produces
- depends_on
- connected_to
- shares_with
- grants
- requests_access_to

Each edge must have a defined owner, scope, visibility, provenance and lifecycle where applicable. Do not infer reporting lines or responsibilities from job titles. Do not copy operational records into a second graph store.

### Storage and architecture direction

Start with Cloudflare D1 relational tables and typed API responses. CORE already uses D1 and has organization, membership, invitation, workspace and audit foundations. The map is a read-optimized projection assembled from authoritative records, not a second source of truth.

Add schema only for relationships and grants that cannot be represented safely in the existing model. Prefer additive migrations, indexed foreign keys, explicit tenant identifiers and referential integrity. Avoid introducing a graph database until measured query scale and real customer needs justify it.

Potential table families, subject to schema audit:
- organization_units
- organization_teams
- team_memberships
- organization_relationships
- organization_resource_shares
- capability_catalog (versioned code-owned catalog may be preferable to tenant-editable rows)
- access_requests
- workflow_definitions / workflow_runs (only if existing product state cannot express the required path)

Do not add all of these tables automatically. First map current schema and code ownership, then choose the smallest additive model.

## 5. Permissions and trust architecture

CORE currently has organization membership roles owner, admin and member. Treat those as membership-level authority, not as a complete permissions model for every future team, workflow or resource.

Introduce a centralized, server-side capability authorization contract. A decision should consider:

- Subject: authenticated user and verified organization membership.
- Action: the exact operation requested.
- Resource: canonical record or capability.
- Organization boundary: source and active organization.
- Scope: organization, unit, team, project, assigned record or explicit share.
- Context: resource status and other validated business constraints.

Use role-based defaults for common administration and capability-level permissions for day-to-day work. Add scoped team/project assignments only where a real use case requires them. Avoid an unmanageable permission toggle for every button.

Security invariants:
1. Deny by default.
2. Check authorization on every server request and every mutation, not only in the UI.
3. The active organization is never trusted from client input without verifying membership.
4. Every read, write, export, search, integration callback and bulk action is tenant-scoped.
5. UI visibility is derived from server-returned capabilities but never grants authority.
6. A role change, membership removal, share revocation or organization disconnect takes effect on subsequent requests.
7. No cross-organization inheritance by default.
8. Sensitive actions and access grants are auditable.
9. The map never becomes an alternate API that leaks data hidden by the canonical endpoint.
10. Failure to resolve policy means no access.

Access-request flow: request → target owner/admin review → approve or decline → grant (if approved) → audit event → user notification. The request itself must not reveal private record content to an unauthorized requester.

## 6. Connection and migration experience

Existing CORE organizations must not be forced to recreate their identity or workspaces.

A guided connection flow should:
1. Show organizations the signed-in user already belongs to, with their role and active context.
2. Let an authorized user choose an existing organization or create a new one only when necessary.
3. Search for another organization by a safe, verified identifier or invite its authorized representative.
4. Explain the proposed relationship and what it does not grant.
5. Obtain acceptance from the other organization's authorized owner/admin.
6. Offer separate, explicit resource-sharing choices after the relationship is established.
7. Show the resulting connection on both organization maps.
8. Allow owners to pause, revoke shares or disconnect, with impact preview and audit history.

Never merge two organization IDs, membership lists or workspaces as a side effect of connecting them. Any future merge requires a separately designed migration, conflict-resolution, backup and human-confirmation process.

## 7. Navigation and visual design

The map should simplify CORE, not become another complicated menu.

Primary entry points:
- **Organization Map** — map, structure and connected systems.
- **My Access** — what I can see and do.
- **Work Paths** — task-first guided routes.
- **Connections** — linked organizations and external services.

Keep high-frequency operational destinations such as My Day, Leads, Clients, Projects and Tasks easy to reach. The existing mega menu remains a fallback and direct route to tools, not the primary mental model for every user.

Visual direction:
- Use CORE's locked design system and semantic tokens; no new brand palette.
- Neutral nested canvas, restrained connection lines, clear node labels and small status indicators.
- One selected object opens a side panel with overview, connections, access and actions.
- Search and filters stay visible; breadcrumb always shows the user's position.
- Provide a keyboard-first tree/list equivalent to every visual map.
- Mobile defaults to a searchable hierarchical list and focused detail screen; never compress a complex desktop graph into an unreadable phone canvas.
- Respect reduced motion and accessible focus/contrast. Do not encode permissions by color alone.

## 8. Rollout — build on what exists

### Phase 0 — Architecture and inventory
- Inventory every current organization, membership, invitation, workspace, module, integration and server authorization check.
- Build a capability catalog from actual shipped endpoints and UI actions; label planned or disabled features accurately.
- Map current cross-module workflows and identify canonical record ownership.
- Identify the Founder-created test accounts and use them for isolated synthetic organization-map fixtures only after their identities are verified.

### Phase 1 — Organization Map foundation
- Add a permission-filtered map API with typed nodes/edges and strict organization scope.
- Deliver the nested Structure view and searchable directory using existing organizations and memberships.
- Add node detail panels and “you are here” orientation.
- No new cross-organization data sharing in this phase.

### Phase 2 — My Access and capability model
- Define the server capability contract and migrate existing owner/admin/member decisions into explicit policies without changing current effective access unexpectedly.
- Add a read-only access explanation for each test account and role.
- Add access request/review only after the authorization model and audit behavior are tested.
- Preserve owner protection and atomic invitation/member mutations.

### Phase 3 — Work Paths
- Create a typed catalog of real workflow routes from existing tools.
- Implement deterministic step routing, preconditions, progress and record deep links.
- Connect routes to existing CRM, proposals, projects, tasks, commerce and Website Connect flows.
- Add scenario fixtures for each role and route in the designated test accounts.

### Phase 4 — Organization Network and controlled sharing
- Add dual-accepted organization relationships.
- Add narrow, revocable, auditable resource grants as a separate capability.
- Test cross-organization isolation and revocation before enabling any customer sharing.

### Phase 5 — Integration and expansion
- Connect external identity directories, communication tools, storage, accounting and other systems only through supported providers and explicit organization consent.
- Provide sync status, field mapping, conflict handling, disconnect and credential revocation.
- Expand map views only when actual organization usage justifies them.

## 9. Required acceptance tests

- Existing personal and business organizations load without migration loss or duplicate identities.
- A user belonging to multiple organizations sees the correct membership and active context.
- Owner, admin and member views differ only according to server-authorized capabilities.
- Users cannot infer private team, project, record or external organization details from map responses, search, counts or edge metadata.
- Cross-tenant ID substitution fails for all map, workflow, share, search and mutation endpoints.
- Changing or removing a role takes effect immediately on subsequent requests.
- A denied action cannot be executed by calling the API directly.
- Organization relationship acceptance requires authority on both sides.
- A relationship alone exposes no data.
- Shared resources expose only the granted scope and stop exposing it after revocation/expiry.
- Workflow routes never include unavailable or unauthorized actions and never bypass server checks.
- All visual map functions have accessible tree/list and keyboard equivalents.
- Test fixtures are isolated to the Founder-created test accounts, clearly labelled, idempotent and resettable; production customer data is unchanged.
- Performance remains acceptable for large organizations; map APIs are bounded, paginated and indexed.

## 10. What this is not

- Not a public org chart or employee surveillance tool.
- Not a global super-admin view exposed to every member.
- Not a permission editor for every field and button.
- Not an automatic organization merger.
- Not an AI agent allowed to execute sensitive operations without confirmation.
- Not a replacement for the existing tools or canonical records.
- Not a claim that every external service is already integrated.
- Not a graph database rewrite.

## 11. Research basis and design interpretation

This proposal combines established patterns and applies them to CORE's current architecture:

- Notion teamspaces: visible team boundaries and explicit open/closed/private access.
- Atlassian Teams and Teamwork Graph: distinguish collaboration teams from access-control groups and connect teams to work.
- Slack Atlas: searchable profiles and organizational context.
- Microsoft Viva Connections: audience-aware experiences while keeping audience targeting separate from actual site permissions.
- NIST RBAC and ABAC: roles simplify stable job-based access; attributes and resource context support narrower scope.
- OWASP Authorization guidance: least privilege, deny-by-default, authorization on every request and server-side enforcement.

The proposed combination—Structure + Work + Systems + Access lenses, paired with Intent-to-Access Routes and dual-consent Organization Network connections—is a CORE-specific product direction. It should be described as an original synthesis and implementation proposal, not as a proven never-before-seen invention or a patent claim.

## 12. Open design decisions for engineering discovery

These are engineering questions, not reasons to stop the work:
- Whether teams/departments are first-class D1 records or initially derived from explicit user-managed labels.
- Which capability catalog entries can be derived from existing server routes and which require explicit product definitions.
- Whether cross-organization resource sharing is needed in the first customer cohort or should remain disabled until after Organization Map adoption.
- Which external identity/integration providers have sufficient customer demand and supported APIs.
- How to represent reporting lines without implying HR authority or exposing sensitive people data.

The first release should choose the smallest safe model and preserve a migration path.


## Phase 1 implementation checkpoint — 14 December 2026

The first read-only Organization Map foundation is now being implemented on top of the existing organization and capability records:

- A membership-scoped `GET /api/organization-map` projection returns the active organization, the viewer's current role/capabilities, visible member identities, other organizations the same user belongs to, permission-filtered tool access, and safe integration metadata.
- The first UI contains four lenses: Structure, Work, Systems and My Access.
- My Access describes the existing owner/admin/member compatibility policy. It is explicitly not a custom permission editor and does not claim per-team or per-record isolation.
- Other organizations a person belongs to are shown as separate identities. Shared membership does not create an organization relationship or data grant.
- Connection metadata is filtered by the viewer's current capabilities. API tokens, verification tokens, encrypted payment credentials and webhook secrets are never returned.
- Work Paths, team structures, dual-consent organization relationships and scoped resource sharing remain later phases.


## Existing organization navigation — 14 December 2026

The Structure lens lists the other organizations that the signed-in person already belongs to. Each listed organization now provides an explicit **Switch workspace** action that calls CORE's existing organization-switch routine. This changes the active workspace only; it does not merge records, create an organization-to-organization relationship, or grant access to another organization's data. The destination remains protected by the normal organization membership checks. Formal cross-organization relationships and dual-consent resource sharing remain a separate later phase.


## Phase 2 engineering clarification — read-side isolation comes before custom permissions

The code audit identified an important constraint: the organization workspace GET endpoint currently returns the complete canonical JSON snapshot to every member with `workspace.read`. Module-specific write checks do not prevent those members from reading other modules' data.

The current snapshot also contains cross-domain references (for example, proposals to clients/projects, projects to clients, and expenses/tasks/time entries to projects). Simply omitting arrays from the response would break existing client validation and relationships.

Therefore Phase 2 must first implement a server-owned module read projection, with carefully tested redacted reference stubs where a visible record depends on a hidden record. Search, dashboards, notifications, exports, import, restore and local recovery must follow the same policy. The canonical snapshot remains the source of truth, and redacted stubs must never be persisted.

The detailed engineering sequence and acceptance criteria are in `docs/product/ORGANIZATION_ACCESS_BOUNDARIES_DESIGN.md`. Do not enable custom profiles or claim module-level confidentiality until both read and write paths enforce the same effective capability model.


## Work Paths — implementation checkpoint (14 December 2026)

The Organization Map Work lens is being extended from a grouped tool directory into deterministic Work Paths:

- Each path has an outcome, ordered steps, explicit preconditions, a destination tool and a required server capability.
- The path and each step are evaluated against the viewer's current owner/admin/member compatibility policy. A limited path remains visible, but unavailable steps cannot be opened from the map.
- Initial paths cover client-to-project delivery, website enquiry-to-proposal, public page publishing, online shop/order handling, payment configuration and organization access management.
- Paths are navigation guidance only. They do not execute writes or bypass the destination tool's server authorization.
- Automated TEST/DEMO role scenarios use synthetic fixtures and do not create or modify production accounts or customer records.
- Persistent progress tracking and record-specific deep links remain follow-up work; the current release does not invent completion state.


## Domain-specific tool visibility — 14 December 2026

The Organization Map's grouped Work directory now evaluates tool visibility against the relevant domain read capability (CRM, Proposals, Delivery, Finance, Commerce, Pages, Website Connect, Payments or Members) instead of treating broad workspace membership as universal read access. Multi-domain tools declare their supported read capabilities and remain open only when at least one relevant read surface is available. Step actions continue to be checked independently.

The capability-decision callback is server-supplied and supports future profile-aware authorization. The current API still uses the existing role policy; this change does not enable custom profiles or change any existing user's grants.


## Capability-aware workspace navigation — 14 December 2026

Workspace navigation now consumes the server-returned capability catalog for the signed-in viewer. Sections such as CRM, Delivery, Finance, Pages, Website Connect, Commerce and Organization Map are shown only when at least one corresponding read capability is present. Data Management remains restricted to complete workspace read access. The Organization Map is directly available from the workspace menu.

This improves discoverability and avoids presenting inaccessible tools as available, but it is not an authorization boundary. Backend routes remain authoritative. The UI does not send or grant capabilities, and custom profiles remain disabled until field-level UI, derived-surface parity, offline cache and restore/import safeguards pass acceptance.
