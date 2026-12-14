# CORE Pages — Product Architecture and Migration Plan

**Task ID:** CORE-PAGES-ARCH-001  
**Status:** Architecture proposal documented; implementation not started  
**Decision:** Replace the separate Websites product area with Pages while preserving website-building and integration capabilities.  
**Scope:** Product information architecture, domain model, runtime boundaries, migration sequence, compatibility and acceptance criteria.

## 1. Executive decision

CORE will expose one product capability named **Pages**. Pages is the unified online-presence system for people, businesses, teams and organizations.

Pages replaces Websites as a separate top-level product category. It does **not** remove website functionality, the website editor, hosted website rendering, custom domains, Website Connect, hosted forms, WordPress integration or external website integrations.

The architecture is one shared Pages Engine with configurable page types and capabilities. Page types are presets and configuration, not separate applications, databases or editors.

A page may combine capabilities. For example, a Business Page may contain a portfolio, service catalogue, shop, booking flow, enquiry form and campaign sections. Users should not need to create multiple disconnected products to achieve this.

## 2. Product principles

1. **One engine, many expressions.** Reuse one editor, renderer, publishing pipeline, design system and content model.
2. **Page type is configuration.** Business, Personal, Store, Portfolio, Booking, Landing and Organization are starting presets, not rigid silos.
3. **Website remains a capability.** A page can be a compact profile or a complete multi-page website with navigation, sections and nested routes.
4. **One source of truth.** Reuse CORE organizations, members, clients, products, services, orders, bookings, leads and analytics. Do not create shadow CRM or commerce records.
5. **External presence is first-class.** An existing WordPress or custom website can connect to CORE without being forced to migrate hosting or content.
6. **Safe by default.** Organization isolation, server-side authorization, explicit publishing, audit history and reversible migrations are mandatory.
7. **Progressive complexity.** Start with a useful page and allow the owner to add sections, routes and capabilities over time.
8. **No capability inflation.** A configured section must not imply that a payment gateway, booking engine, email delivery, storage service or other dependency is live unless that dependency is actually configured and accepted.

## 3. Pages information architecture

Replace the Websites navigation item/category with **Pages**.

### Pages workspace

- **All Pages:** searchable, filterable list with status, owner, page type, primary URL and last update.
- **Create Page:** guided creation with a recommended starting point and the option to start blank.
- **Page Editor:** content, design, navigation, SEO, integrations and publishing controls in one editor.
- **Domains & URLs:** CORE usernames, page paths, custom domains, verification, redirects and publishing status.
- **Integrations:** connected external websites, CMS adapters, form sources and API credentials/rotations.
- **Analytics:** page views and meaningful events, with clear source and consent boundaries.
- **Templates:** reusable, versioned page starting points.

Do not create a separate menu destination for every page type. Use type filters, creation presets and contextual editor settings. This keeps the menu manageable as types grow.

### Initial page presets

| Preset | Default purpose | Typical capabilities |
|---|---|---|
| Business | Company or organization presence | About, services, contact, team, enquiry |
| Personal | Individual professional identity | Bio, links, experience, contact |
| Store | Product/service discovery and sales | Catalogue, product detail, cart/order flow |
| Portfolio | Work and case studies | Project gallery, case study, testimonials |
| Booking | Appointments and reservations | Service selection, availability and booking request |
| Landing | Campaign and lead conversion | Focused content, CTA, form and attribution |
| Organization | Community, institution or nonprofit | Mission, programs, members, announcements |

Presets are editable and composable. A page has one primary preset for defaults and analytics grouping, but can enable compatible capabilities from other presets. Do not constrain a user to one type forever.

## 4. Shared Pages Engine

The Pages Engine is divided into reusable layers.

### 4.1 Content and structure

- Page identity and metadata.
- Ordered page routes/navigation.
- Reusable sections and blocks.
- Shared media references.
- Theme tokens and design settings.
- Page-level and route-level SEO metadata.
- Draft and published states.
- Version history and restore.
- Localization-ready content model (do not implement translation workflow until requirements are validated).

Use a typed, versioned block registry. Each block type owns its schema, editor controls, renderer and validation. Avoid storing arbitrary executable HTML/JavaScript as trusted content. Any custom embed must use an explicit allowlist/sandbox and security review.

### 4.2 Editor

One editor supports:
- Add, remove, reorder and configure sections.
- Preview responsive breakpoints.
- Change approved theme tokens, typography, spacing and media.
- Edit page and route navigation.
- Configure SEO and social preview.
- Save drafts and preview unpublished changes.
- Publish, unpublish and restore a prior version.
- Keyboard-accessible controls and clear save/publish states.

Use reusable section blocks such as hero, text, image, gallery, video embed, service list, product collection, project grid, testimonials, team, FAQ, contact details, enquiry form, booking CTA, newsletter/announcement and footer. Capability blocks must call existing CORE services rather than inventing their own records.

### 4.3 Renderer and publishing

- Render published content from validated immutable publication snapshots.
- Keep draft content inaccessible to anonymous visitors.
- Use server-side route resolution for CORE usernames, page paths and verified custom domains.
- Apply canonical URLs, redirect rules and cache invalidation on publication.
- Provide 404, unpublished, suspended and domain-not-verified states that do not leak private data.
- Keep public rendering separate from authenticated editor/API code.
- Provide safe rollback to the previous published version.

### 4.4 Design system and templates

- Reuse the locked CORE brand and existing approved design tokens.
- Provide clean, accessible, mobile-first templates.
- Templates are versioned presets, not forked page applications.
- Template updates must not silently overwrite a customer's customized content.
- Do not introduce a second font or an unapproved brand identity.

## 5. Conceptual domain model

The following is a logical model, not a mandate to create every table immediately. Before implementation, map it against existing migrations and models; extend existing records where appropriate and avoid duplicate entities.

### Page

Represents the online presence.

Core fields:
- stable ID
- workspace/organization owner (or explicitly authorized personal owner)
- created_by and updated_by
- display name
- unique CORE username/slug where applicable
- primary preset/type
- summary and brand/media references
- lifecycle status: draft, published, archived, suspended
- visibility and publication settings
- timestamps and optimistic concurrency/version token

### PageRoute

Represents a route within a page/site.

- page ID
- path/slug
- route title
- route-specific SEO metadata
- route content/version reference
- navigation visibility and ordering
- canonical/redirect metadata

A single Page can have multiple routes, enabling a full website without creating separate Page records for every URL. A single-page profile remains the default simple case.

### PageVersion / PagePublication

- immutable content snapshot
- schema version
- publication actor and timestamp
- previous publication reference
- rollback metadata

Draft edits must not mutate the currently published snapshot. Version retention policy and storage approach must be designed against existing D1/R2 capabilities and actual production bindings.

### PageSection / Block data

- stable section ID and ordering
- registered block type
- validated schema version
- structured content/configuration
- referenced CORE entities where appropriate

Prefer structured JSON validated by a server-side block registry over untyped HTML blobs. Do not duplicate product, service, team-member or project details when a safe live reference to the canonical record is appropriate.

### PageDomain

- page ID
- hostname
- verification state and method
- canonical/primary flag
- TLS/provisioning state
- created/verified timestamps

Custom-domain verification and certificate readiness are separate states. Do not mark a domain live merely because a DNS record was entered.

### PageIntegration

Represents a connected external website/CMS or other publishing/intake source.

- workspace/page relationship
- provider/type
- external site identifier and safe display metadata
- connection state and capabilities
- credential reference (never raw secrets in readable metadata)
- created_by, last_used_at and revocation metadata

### PageEvent / analytics

Store only the events needed for useful reporting, with retention and consent rules. Avoid collecting sensitive visitor data or introducing invasive tracking by default.

### Existing shared records

Pages must reference, not clone:
- organizations and workspace membership
- clients and leads
- products and services
- orders and recorded payment references
- bookings (when a canonical booking capability exists)
- projects and portfolio source records
- media/assets where durable storage is verified

A public enquiry remains a Website Connect submission/original enquiry. It can be explicitly promoted or linked to a lead and later a client using the existing intake flow.

## 6. URL, username and domain strategy

Support three distinct address types:

1. **CORE username URL:** `core.crt.rw/{username}` (for example, `core.crt.rw/oilshop`).
2. **CORE nested route:** `core.crt.rw/{username}/{page-path}` for multi-page websites.
3. **Custom domain:** a verified domain mapped to the page's canonical route.

Rules:
- Normalize and validate usernames; lowercase, memorable, URL-safe, and reserved-word protected.
- Enforce uniqueness atomically at the server/database layer, not only in the UI.
- Maintain a reserved-route list for system paths such as account, auth, API, admin/Black, assets and product routes.
- Support rename with an explicit confirmation, availability check and permanent redirect from the old path where safe.
- Prevent path traversal, encoded-slash ambiguity, Unicode confusables and case/normalization collisions.
- Resolve custom domains only after ownership verification and successful platform provisioning.
- One canonical host/path per published page; redirect aliases to canonical URLs.
- Do not break existing public routes. Route conflicts must be detected before rollout.

## 7. Ownership, permissions and lifecycle

- Personal pages belong to a personal workspace/account and remain isolated from organizations.
- Organization pages belong to one organization workspace.
- Owners/admins can create, publish, transfer (where permitted), archive and delete pages.
- Members receive explicit page-level roles/capabilities where needed: view, edit content, manage integrations, manage domains, publish.
- Server-side authorization is mandatory on every mutation and private preview.
- Public visitors can only access published, public content and intentionally exposed records.
- Publishing and domain changes should be auditable.
- Archive and deletion need retention/export rules and explicit confirmation. Deleting a page must not silently delete canonical CRM, commerce or project records.
- Page ownership transfer must be atomic and audited.

## 8. Preserve and absorb existing website functionality

This is a compatibility-first migration. Inventory actual code, routes, tables, integrations and production behavior before changing names or schemas.

### Existing hosted websites and routes

- Identify current website-builder UI, website records, rendering routes, public assets, SEO metadata, publishing state and domain logic.
- Keep existing route handlers operational while the new Pages interface is introduced.
- Add an adapter from existing website records to the Page model or designate the existing website entity as the canonical Page record after careful schema review.
- Preserve published URLs, page content, assets, metadata, redirects and publication status.
- Do not create a second website/page table containing duplicate content.
- Add compatibility redirects only after route collision and canonical URL tests pass.

### Website Connect

Preserve the deployed shared intake architecture:
- shared original submission records and Website Inbox
- hosted form route and browser submission endpoint
- authenticated server-to-server API
- verified-site/API-key controls, validation, rate limits and anti-abuse protections already implemented
- lead promotion/linking without duplicate lead creation
- source website/site metadata and original submission history

Rename user-facing labels from Website Inbox/Website Connect only if the broader Pages vocabulary improves clarity; retain stable API contracts and database identities unless a separately reviewed versioning migration is necessary.

### WordPress and external websites

- Keep WordPress as an external integration adapter, not a separate page editor.
- Existing WordPress sites remain hosted and managed in WordPress.
- Connect a WordPress site to a CORE Page/business presence or organization for intake, analytics attribution and workflow continuity.
- Preserve shortcode/plugin configuration and server-to-server API behavior.
- The WordPress adapter is documented as awaiting runtime testing against a supported WordPress installation; do not label it fully validated until that test is completed.
- Other CMS/custom websites should use the same integration contract rather than bespoke submission databases.

### Commerce and bookings

- Store Pages should reference existing Commerce products, inventory and orders.
- Keep current manual order/payment confirmation boundaries explicit; a published Store Page does not imply automated checkout.
- Booking Pages should only enable real availability/booking actions when a verified booking engine exists. Otherwise use an enquiry/request form with accurate language.
- Do not duplicate product, order, payment or customer records in Pages.

## 9. Migration strategy — additive, reversible, no downtime

Do not rename or drop production tables in the first release. Do not remove the Websites menu or routes until parity and migration checks pass.

### Phase 0 — Inventory and baseline

- Map all website-related routes, UI surfaces, APIs, migrations, tables, types, tests, Cloudflare configuration and production URLs.
- Identify existing Website Connect and WordPress implementation boundaries.
- Record current route/URL fixtures and representative published content.
- Identify open PRs and in-flight changes that touch the same files.
- Create an explicit preserve/replace/rename matrix.
- Establish a backup/restore point and migration rollback plan.

**Exit:** complete inventory, no unexplained duplicate source of truth, baseline automated checks green.

### Phase 1 — Shared Pages foundation

- Add the Pages domain/service layer around existing canonical records.
- Reuse existing website records when they already represent the same entity; only add additive metadata or mapping tables where necessary.
- Introduce page presets, capability flags and validated block registry.
- Define page/route resolution and permission policy.
- Add unit tests for slug normalization, reserved paths, ownership, publishing state and route collisions.

**Exit:** existing website behavior unchanged; new Page model can represent current website data without copying it.

### Phase 2 — Pages workspace and editor entry

- Add Pages navigation and an All Pages view.
- Introduce Create Page with Business, Personal, Store, Portfolio, Booking, Landing and Organization presets.
- Connect the existing website editor to the shared Pages Engine rather than building another editor.
- Support draft save, preview and publishing through the existing safe publication path.
- Add capability-aware section selection.

**Exit:** existing website users can manage their current site through Pages without losing settings or content; new users can create a basic page.

### Phase 3 — Public page runtime and URLs

- Implement username and nested-route resolution.
- Add reserved username protection, atomic uniqueness and redirect history.
- Preserve old routes and custom domains.
- Add canonical metadata, SEO, 404/unpublished states and cache invalidation.
- Introduce custom-domain management only to the level supported by verified DNS/TLS infrastructure.

**Exit:** old and new URL fixtures resolve correctly; no cross-workspace content leakage; published pages are cache-safe and reversible.

### Phase 4 — Capability integrations

- Connect Store sections to canonical Commerce catalogue/order workflows.
- Connect enquiry/contact sections to Website Connect and the shared Website Inbox.
- Preserve WordPress and external website integrations.
- Add booking capability only after its canonical backend and availability rules are ready.
- Add portfolio/team sections through canonical CORE records or carefully managed snapshots.

**Exit:** each enabled section performs a real, accurately represented workflow and does not create duplicate customer/product/order records.

### Phase 5 — Analytics, templates and quality

- Add privacy-conscious page and conversion events.
- Add versioned templates and non-destructive template updates.
- Complete keyboard, responsive, accessibility, SEO, security and performance checks.
- Add export, archive, restore and deletion behavior.
- Update CORE Platform Guide, Black product inventory and support documentation.

**Exit:** automated checks and safe engineering verification pass; production behavior is verified. Full manual browser acceptance remains in the Founder-directed final platform-wide test phase, not as repeated development interruptions.

### Phase 6 — Retire the separate Websites presentation

Only after all parity criteria are met:
- Remove Websites as a separate top-level menu/product category.
- Redirect internal navigation to Pages.
- Keep backwards-compatible routes, API contracts and external integrations.
- Retain adapters for legacy website records until migration and rollback windows are complete.
- Remove dead duplicate UI/code only after repository-wide reference and regression audits.

**Exit:** one Pages entry point, one canonical content model/editor, all legacy public sites and integrations still work.

## 10. Non-goals and deferred decisions

Do not include these in the first Pages foundation:
- A full general-purpose no-code app builder.
- Arbitrary executable custom code in page content.
- Separate page builders for each preset.
- A new CRM, product catalogue, booking database or payment processor.
- Mandatory custom domains.
- AI-generated content as a required workflow.
- Complex localization before customer demand is established.
- Public visitor accounts or community/social-network features.
- Automated payment claims while checkout is not approved and accepted.
- A new analytics tracking stack that collects personal data by default.

## 11. Security, privacy and reliability requirements

- Enforce tenant and page ownership in server-side data access.
- Validate and sanitize every block and user-supplied URL.
- Use a strict embed allowlist and sandbox external embeds.
- Rate-limit public forms and protect against spam/abuse.
- Keep integration secrets encrypted/referenced through existing secret infrastructure; never expose them in client payloads or logs.
- Restrict public assets to intentionally published assets.
- Prevent draft/private page preview leakage.
- Apply CSRF/origin protections to authenticated mutations.
- Audit publish/unpublish, domain, integration and ownership changes.
- Use idempotent migration/backfill jobs and report skipped/conflicting records.
- Provide rollback and recovery paths before destructive cleanup.
- Respect privacy, consent and data-retention policy; do not silently enable invasive analytics.

## 12. Automated verification and final acceptance

### Automated checks during implementation

- Typecheck, unit tests, package tests and production build.
- Migration forward-safety and idempotence tests.
- Page ownership and cross-tenant denial tests.
- Username/slug collision and reserved-route tests.
- Legacy route and canonical redirect regression tests.
- Draft/publication isolation and rollback tests.
- Website Connect submission, duplicate-prevention and CRM promotion tests.
- WordPress API contract tests and supported-installation runtime test when the environment is available.
- Accessibility/static checks, bundle/performance budgets and public route smoke checks.
- Production endpoint checks after deployment.

### Final platform-wide manual acceptance

Per the Founder’s instruction, defer manual browser acceptance until CORE is fully built. At that final phase verify:
- existing website owner can find and edit their migrated page;
- existing public URL, custom domain, assets and SEO metadata remain intact;
- page types and mixed capabilities work on desktop and mobile;
- publish, unpublish, preview and rollback behave correctly;
- unauthorized users cannot edit or preview another workspace's page;
- WordPress/external website submissions arrive in the shared inbox;
- enquiry-to-lead-to-client flow preserves source and avoids duplicates;
- keyboard and screen-reader navigation is usable.

Do not claim manual acceptance is complete before this phase.

## 13. Definition of done

Pages is ready to replace Websites in the product navigation only when:

1. There is one canonical Pages/website content source of truth.
2. The existing website editor and published sites are preserved.
3. All existing website routes and custom domains continue to resolve.
4. Website Connect and external CMS integrations remain compatible.
5. Page ownership and organization isolation are enforced server-side.
6. Business, Personal, Store, Portfolio, Booking, Landing and Organization presets use the shared engine.
7. Store, enquiry and booking capabilities connect to canonical CORE workflows and represent their real readiness accurately.
8. Automated checks, migration safety, rollback and production smoke checks pass.
9. Documentation and Black capability inventory reflect actual shipped state.
10. The final manual acceptance gate remains tracked until the complete platform-wide testing phase.

## 14. Immediate next engineering task

**CORE-PAGES-INV-001 — Existing website capability inventory**

Inspect the live repository and production branch to produce a concrete file/route/schema inventory:
- website and public-page UI routes
- public renderer and route resolution
- website/page tables and migrations
- Website Connect APIs, submission tables and inbox
- WordPress adapter/plugin files and API contract
- custom-domain and publishing logic
- tests and deployment bindings

Classify each item as **Keep**, **Adapt**, **Merge**, **Rename** or **Retire later**. Do not implement schema changes or delete existing code until this inventory is reviewed against the live code and open pull requests.

This inventory is the required gate before Phase 1 implementation.
