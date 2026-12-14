# CORE Pages — Product Architecture and Migration Plan

**Task ID:** CORE-PAGES-ARCH-001  
**Status:** Initial CORE Pages release deployed through PRs #202–#208 (14 December 2026): structured editor, public published-page rendering, immutable publication snapshots, publish/unpublish, SEO controls, dynamic sitemap and seven starter templates. Custom-domain hosting/routing and multi-route websites remain future stages.  
**Decision:** Replace the separate Websites product area with Pages; preserve current Storefront and external-site intake integrations, and build the general website editor/renderer and custom-domain hosting as new capabilities.  
**Scope:** Product information architecture, domain model, runtime boundaries, migration sequence, compatibility and acceptance criteria.

## 1. Executive decision

CORE will expose one product capability named **Pages**. Pages is the unified online-presence system for people, businesses, teams and organizations.

Pages replaces Websites as a separate top-level product category. The repository now contains a first production Pages release: a versioned structured content model, draft editor and private preview, public rendering for published non-store Pages, immutable publication snapshots, publish/unpublish controls, SEO metadata and sitemap inclusion. The editor supports six structured section types and seven starter templates. It is not yet a full multi-page website builder: nested routes/navigation, shared media management and custom-domain hosting/routing remain to build. Existing Website Connect intake integrations and Storefront Commerce behavior must be preserved.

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

The following is a logical model. Page, PageRoute and PagePublication now exist for the initial release; PageDomain and full multi-route navigation remain proposed. Extend existing records where appropriate and avoid duplicate entities.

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
- Resolve custom domains only after ownership verification and successful platform provisioning. This is not yet implemented.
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

### Existing public page-like routes and Storefront

The original inventory found no general-purpose website-builder UI or Page content model. PRs #202–#208 have since added a structured single-page editor, public published-page renderer, PagePublication snapshots, publish/unpublish, SEO controls, sitemap entries and starter templates. The repository still does not contain a PageDomain schema or custom-domain routing/TLS provisioning, nor a complete multi-route website builder. Do not describe those remaining capabilities as live.

Preserve and consolidate the actual public routes:
- `/$shop` is the preferred public Storefront route. It resolves the existing unique shop username and already provides product search/category filtering and order-request submission.
- `/store?organizationId=...` is a legacy public Storefront route. Keep it working as a compatibility adapter; converge its rendering on the `/$shop` implementation and redirect to the username URL when one exists.
- `/shops` is a searchable directory and remains a distinct discovery surface, not a duplicate Storefront.
- `/api/storefront` supports both username and legacy organization-ID reads; retain the latter for compatibility while Pages becomes canonical.
- `commerce_storefronts` currently owns shop username uniqueness. Promote this identity into the shared Page identity through an additive, backfilled migration; do not create a second independent slug registry.

Do not invent a migration adapter for website content records that do not exist. Preserve product catalogue, order and file records in their current canonical Commerce/workspace stores.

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

**Completed 14 December 2026:** the repository-grounded route/schema/integration inventory is recorded in `CORE_PAGES_IMPLEMENTATION_INVENTORY.md`. It found one duplicated public Storefront renderer (`/store` and `/$shop`), while `/shops` is a distinct directory. It also confirmed that Website Connect is an external-site intake integration—not a website builder—and that a general website editor, published website renderer, Page schema and custom-domain hosting do not yet exist.

The baseline has no dedicated automated Storefront, Website Connect, WordPress or custom-domain tests. Add those before modifying the relevant contracts. Full manual acceptance remains deferred.

### Phase 1 — Shared Pages foundation

- Add the Pages domain/service layer around existing canonical records.
- Backfill the existing `commerce_storefronts` username identity into the canonical Page model without introducing a second slug registry. No website page-content records currently exist to migrate.
- Introduce page presets, capability flags and validated block registry.
- Define page/route resolution and permission policy.
- Add unit tests for slug normalization, reserved paths, ownership, publishing state and route collisions.

**Exit:** existing Storefront behavior and external-site intake remain unchanged; the new Page model represents current Storefront identity without copying Commerce, CRM or order data.

### Phase 2 — Pages workspace and editor entry

- Add Pages navigation and an All Pages view.
- Introduce Create Page with Business, Personal, Store, Portfolio, Booking, Landing and Organization presets.
- Build the first shared Pages editor and renderer; there is no existing general-purpose website editor to connect. Reuse the existing Storefront presentation as the first page-type experience, then expand it into registered sections.
- Support draft save, preview and publishing through the existing safe publication path.
- Add capability-aware section selection.

**Exit:** existing Storefront owners retain their shop identity, catalogue and order workflow through Pages; new users can create and publish a basic CORE-hosted Page. External websites remain connected through Website Connect.

### Phase 3 — Public page runtime and URLs

- Implement username and nested-route resolution.
- Add reserved username protection, atomic uniqueness and redirect history.
- Preserve existing Storefront routes and external-site intake contracts. Custom-domain hosting is a new capability; the current Website Connect DNS TXT check verifies an external website for form intake only and does not route or host that domain on CORE.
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
- existing Storefront owner can find and manage their shop Page;
- `/username`, `/store?organizationId=...` compatibility, product catalogue and order requests continue to work;
- external website form origins, API credentials, WordPress submissions and inbox history remain intact;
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
2. Existing Storefront routes and public shop behavior are preserved through the shared Pages runtime.
3. Website Connect, hosted enquiry forms, WordPress and external website integrations remain compatible.
4. Custom-domain hosting is implemented and verified as a new capability before it is marked complete.
5. Page ownership and organization isolation are enforced server-side.
6. Business, Personal, Store, Portfolio, Booking, Landing and Organization presets use the shared engine.
7. Store, enquiry and booking capabilities connect to canonical CORE workflows and represent their real readiness accurately.
8. Automated checks, migration safety, rollback and production smoke checks pass.
9. Documentation and Black capability inventory reflect actual shipped state.
10. The final manual acceptance gate remains tracked until the complete platform-wide testing phase.

## 14. Immediate next engineering task

**CORE-PAGES-INV-001 — Existing website and Storefront capability inventory**

Completed against the `main` branch on 14 December 2026. The detailed file/route/schema inventory and Keep/Adapt/Merge/Retire decisions are recorded in `docs/product/CORE_PAGES_IMPLEMENTATION_INVENTORY.md`. The inventory covers:
- public Storefront routes and shop-directory UI/API
- Website Connect UI, hosted enquiry form and browser/server APIs
- current commerce, shop-username and website-intake migrations/tables
- WordPress adapter/plugin and shared submission contract
- verified absence of a Pages editor/content schema, published website renderer and custom-domain hosting implementation
- existing automated test coverage and deployment configuration

Items are classified as **Keep**, **Adapt**, **Merge**, **Rename** or **Retire later** in the inventory document. Phase 1 can now be designed against the real baseline. Do not drop production tables or remove compatibility routes until the replacement is deployed, backfilled, verified and rollback-safe.

This inventory is the required gate before Phase 1 implementation.


## 15. Integrated Storefront plan — part of Pages, not a separate website product

The Storefront is a first-class Page capability and preset within CORE Pages. It is not a second website builder and not a competing product area. The shared Pages Engine owns presentation, public URLs, domains, publishing, templates and SEO. The existing Commerce domain owns products, variants, inventory, orders, recorded payments, fulfilment and customer/order records.

### 15.1 Default hosting and custom domains

Every Page and Store Page can be published on CORE hosting first, using a memorable CORE address. The owner does not need to buy a domain or configure hosting to get started.

Examples:
- Store: `core.crt.rw/oilshop`
- Multi-route store: `core.crt.rw/oilshop/about`, `core.crt.rw/oilshop/contact`
- Custom domain after owner connects and verifies it: `www.oilshop.rw`

A Store Page can therefore begin as a normal CORE-hosted page and later use the owner's own domain. Custom domain is optional, not a prerequisite or separate hosting product.

Domain behavior:
- CORE username URL is assigned and usable as soon as the page is published.
- Owner can connect a domain they control through DNS/ownership verification.
- CORE verifies ownership and provisions TLS before marking the domain active.
- Once configured, the custom domain becomes the canonical public address; the CORE URL remains a working alias and redirects to the canonical address where appropriate.
- Existing links, search indexing and old paths are protected with deliberate canonical and redirect rules.
- Domain setup must never imply that CORE sells the domain; domain registration remains with the user's registrar unless a supported registrar integration is separately delivered.

### 15.2 Existing storefront implementation to preserve

The following capabilities were delivered in the storefront work and are part of the baseline, not new work to rebuild:

**PR #196 — Memorable shop usernames and public storefronts**
- Unique, reserved-word-protected shop usernames and short public paths such as `/oilshop`.
- Owner/admin shop address management in Commerce.
- Public storefront resolution by username.
- Public order-request resolution by shop username.
- Dedicated responsive public shop page with product search and category filters.
- Existing `/store?organizationId=...` links remain supported.
- Existing order, manual payment verification and fulfilment flows remain unchanged.
- Public storefront currently submits order requests; it does not claim to process payments on the page.

**PR #197 — Searchable public shop directory**
- Public directory at `/shops`.
- Search by business name or shop username.
- Direct directory link from each public storefront.
- `/shops` reserved as a system route and unavailable as a merchant username.

These changes are already merged into the mainline according to their pull-request records. Pages work must build on the current implementation, not recreate it.

### 15.3 Storefront customer experience

The storefront should deliver a polished, responsive shopping experience, not merely expose a product list. The initial and extended experience should include:

- Strong branded storefront header: logo, shop name, cover/hero, description and clear contact details.
- Clear navigation and featured collections.
- Product discovery through search, category filters and useful sorting.
- Product cards with imagery, price, availability and clear product detail links.
- Product detail pages with descriptions, media, variants/options where supported, stock/availability and clear purchase/request actions.
- Consistent cart and checkout experience when the actual checkout capability is implemented and enabled.
- Clear order-request experience in the meantime, with accurate wording that does not pretend a payment has been processed.
- Trust information: business identity/contact, delivery or collection policy, returns/refunds policy where applicable, and privacy information.
- Accessible controls, fast mobile rendering, responsive product imagery and useful empty/loading/error states.

The page owner should be able to customize brand presentation and approved layout sections without breaking the underlying Commerce flow or duplicating product records.

### 15.4 Commerce workflow and capability maturity

Keep the stages explicit and do not represent planned work as shipped:

1. **Catalogue:** publish products/services from the canonical Commerce catalogue; only published/available items appear publicly.
2. **Discovery:** public storefront, username, searchable `/shops` directory, product search and category filters.
3. **Order request (current known behavior):** customer submits their details and order request; CORE records it for the shop to manage.
4. **Order management:** private workspace order management, manual payment confirmation, fulfilment after payment confirmation, and cancellation.
5. **Cart and hosted checkout (future extension):** multi-item cart, shipping/collection selection, order totals, discount handling and a secure checkout flow.
6. **Gateway payments (future, provider-dependent):** actual payment processing, verified webhooks, transaction reconciliation and refunds. Manual payment records must remain distinguishable from gateway-verified transactions.
7. **Fulfilment (incremental):** delivery/collection status, customer notifications and downloadable fulfilment where the product type supports it.
8. **Reporting:** storefront views, product interest, order conversion, revenue and fulfilment reporting based on trustworthy events and canonical Commerce data.

The existing storefront is currently an order-request experience, not a complete cart/live checkout. Do not claim otherwise until the corresponding checkout and gateway work has been built, tested and deployed.

### 15.5 Unified Page and Commerce ownership

- A Store Page belongs to an individual or organization workspace using the existing CORE ownership and permission model.
- The shop username is the public slug for its Page. Avoid introducing a second competing username field if the existing shop username can be made the canonical Page slug safely.
- Reuse existing owner/admin controls; map them into Page permissions rather than creating a parallel role system.
- A Page may include store capability alongside business profile, portfolio, booking enquiry and other compatible sections.
- Store sections reference canonical products, categories, inventory and orders. Never copy them into Page-specific product/order tables.
- The public shop directory indexes eligible published Store Pages and searches their canonical display name and username.
- Directory visibility should be an explicit publish/discovery setting; private or unlisted pages must not be exposed by directory search.
- Existing shop URLs and order-request routes remain backward compatible through the transition.
- Existing organization-ID storefront URLs remain supported; do not remove them merely because username routes are preferred.

### 15.6 Commercial model

Do not impose a percentage-of-sales commission as the default CORE business model. The prior Commerce direction favors transparent plan limits and predictable subscription pricing based on meaningful resource usage and capabilities, such as:
- number of published Pages/storefronts;
- product/catalogue capacity;
- media/storage allowance;
- monthly order volume where infrastructure cost justifies a limit;
- team access and permissions;
- custom domain and advanced branding capabilities;
- analytics and automation capabilities.

Any transaction or payment-provider charges must be separately disclosed and must not be confused with CORE subscription fees. Final plan limits and prices require the existing platform pricing decision process.

## 16. Updated implementation sequence with Storefront merged

The Pages and Storefront work should be delivered as one coordinated architecture:

### Step 0 — Repository inventory (complete)
- PR #196 and #197 are present on main.
- The current Storefront, shop directory, Website Connect APIs/tables, hosted enquiry form and WordPress adapter have been inventoried in `CORE_PAGES_IMPLEMENTATION_INVENTORY.md`.
- The inventory classifies `/store` as a legacy duplicate renderer to merge into `/$shop`; `/shops` remains a distinct directory.
- The inventory confirms there is no existing general website editor, website page schema, published website renderer or custom-domain hosting implementation.
- No production schema or application code was changed as part of the inventory.

### Step 1 — Deduplicate Storefront and establish Page identity (complete)
- PR #199 extracted one shared Storefront component, prioritized `/$shop`, and made `/store?organizationId=...` a compatibility adapter with canonical username redirect.
- PR #199 preserved `/shops`, public order-request resolution and organization-ID API reads.
- PR #200 added `pages` and `page_routes`, backfilled existing shop usernames as published Store Pages, and made Page records canonical for Storefront reads, directory search and order requests.
- The legacy `commerce_storefronts` table remains mirrored during the rollback window; no slug registry is duplicated in normal runtime reads.
- Automated compatibility, migration and authorization checks passed; production migration, endpoint verification, Lighthouse and Black release recording completed.

### Step 2 — Pages workspace management (in progress)
- Show existing stores and other Page records in Pages > All Pages.
- Move shop address management from Commerce into Pages while keeping the existing API compatible.
- Add draft Page creation for Business, Personal, Portfolio, Booking, Landing and Organization presets.
- Add safe Page detail editing and archive behavior; archiving a Page must not delete Commerce, CRM or project records.
- Keep Website Connect accessible from Pages as an integration surface, not as a second website builder.

### Step 3 — Pages editor and renderer
- Build one shared editor and renderer; Store-specific sections configure canonical Commerce components.
- Support combined Business + Store + Portfolio/Booking capabilities on one Page where authorized.
- Add draft save, preview, versioning and publish/unpublish only when the runtime and security model are ready.

### Step 4 — Complete the storefront shopping journey
- Improve product details, variants/options and product availability by extending existing Commerce models.
- Design a multi-item cart and secure hosted checkout as a distinct later capability.
- Keep order-request flow available until live checkout is actually ready.
- Add delivery/collection options and clear fulfilment status as supported by backend operations.
- Add payment gateway integrations only with verified provider setup, secure webhook handling and reconciliation.
- Make all customer/order/payment activity appear in the shared CRM and Finance views without duplicate records.

### Step 5 — Add custom-domain connection
- Allow a Store Page or any other Page to use a verified owner-controlled custom domain.
- Keep the CORE URL live as an alias and establish canonical redirects carefully.
- Apply the same domain service across all Page types rather than building storefront-specific domain handling.

### Step 6 — Directory, analytics and final consolidation
- Keep `/shops` as the public shop discovery directory and integrate it with Pages discovery.
- Preserve search by shop name and username, with explicit published/discoverable visibility.
- Connect Page analytics to Commerce conversion and canonical order data.
- Retire duplicate Website/Store navigation only after the shared Pages entry point exposes all existing management actions.

## 17. Updated immediate task and acceptance gates

**CORE-PAGES-INV-001 is complete.** The detailed inventory is `docs/product/CORE_PAGES_IMPLEMENTATION_INVENTORY.md`.

Storefront renderer deduplication was completed in PR #199. The canonical `pages` and `page_routes` foundation, including the backfill of existing shop usernames and root routes, was deployed in PR #200. The legacy `commerce_storefronts` table remains mirrored during the rollback window.

The current implementation stage is the Pages workspace: All Pages, draft Page creation, safe edit/archive controls, and moving Store Page identity management from Commerce into Pages. The editor and publishing engine follow after this management surface.

Storefront-specific definition of done:
1. Existing shops remain live at their current username URLs.
2. Existing `/shops` discovery and search remain functional.
3. Existing organization-ID storefront links and order requests remain compatible.
4. Existing product, order, manual payment-confirmation and fulfilment behavior is preserved.
5. Storefronts are represented as Store Pages in the unified Pages workspace without duplicate records.
6. Owners can start with a CORE URL and connect a verified custom domain later.
7. The shopping experience is polished and mobile-first.
8. Cart, live checkout, automated payment and delivery are labelled as future until genuinely implemented and verified.
9. The Websites product category can be retired only after all existing website and storefront functionality is accessible through Pages.
