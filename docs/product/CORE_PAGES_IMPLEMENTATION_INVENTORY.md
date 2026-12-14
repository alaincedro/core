# CORE Pages — Implementation Inventory

**Task ID:** CORE-PAGES-INV-001  
**Baseline inspected:** `main`, 14 December 2026  
**Scope:** Repository-grounded inventory of current public storefronts, website intake integrations, WordPress adapter, data ownership and duplicate surfaces.  
**Status:** Baseline inventory complete; initial Pages implementation merged/deployed through PRs #202–#208: structured editor, public renderer, immutable publication snapshots, publish/unpublish, SEO/sitemap and seven starter templates. Custom-domain hosting/routing and multi-route websites remain unimplemented. Production/manual browser acceptance remains deferred to the final platform-wide test phase.

## Executive findings

The initial inventory found no Pages editor or Page content model. The repository now contains a production single-page Pages release: structured editor and preview, starter templates, public published-page renderer, immutable publication snapshots, publish/unpublish, SEO metadata and dynamic sitemap entries. It still does not contain multi-route website navigation or custom-domain hosting/routing. Those remain new capabilities, not existing systems to migrate.

The word “website” currently refers mainly to **Website Connect**: an external-site enquiry intake integration. It verifies an external domain for form-origin acceptance; it does not host that website, serve its pages, map its domain to CORE or provision TLS for a CORE-hosted page.

The repository does contain a live Storefront implementation. This is the first real public Page-like product and must be brought into Pages without creating another product/order/customer model.

## 1. Current public routes

| Route | Current purpose | Decision |
|---|---|---|
| `/$shop` | Public shop resolved by unique username; product search, category filters and order requests | **KEEP / PRIORITIZE.** Now uses the shared renderer from PR #199 and the canonical Pages identity from PR #200. |
| `/store?organizationId=...` | Older public storefront with a separate, simpler renderer and order form | **MERGE.** Preserve this URL as a compatibility adapter. Reuse the canonical Store Page renderer and redirect to `/{username}` when a username exists. Do not delete the route until compatibility is covered. |
| `/shops` | Searchable public shop directory | **KEEP.** This is discovery/search, not another storefront renderer. |
| `/website/$publicId` | Hosted enquiry form for an external website connection | **KEEP / RENAME PRESENTATION LATER.** It is a form endpoint UI, not a hosted website or Page. |
| `/product`, `/product/*` | CORE product/marketing pages | **KEEP.** These are platform marketing routes, not merchant Pages. |

The static `/store` route is reserved ahead of the dynamic `/$shop` route. The shop username validator also reserves platform paths including `shops`, `store`, `product`, `api`, `app` and `black`.

## 2. Storefront routes and services

| File | Responsibility | Decision |
|---|---|---|
| `app/src/routes/$shop.tsx` | Canonical public Storefront route wrapper | **KEEP.** Delegates to the shared `PublicStorefront` component introduced in PR #199. |
| `app/src/routes/store.tsx` | Legacy organization-ID Storefront URL adapter | **MERGED in PR #199.** The duplicate renderer was removed; the route delegates to the shared component. |
| `app/src/routes/shops.tsx` | Public directory UI | **KEEP.** Continue to index eligible published/discoverable Store Pages. |
| `app/src/routes/api/storefront.ts` | Public catalogue endpoint; supports username and legacy organization-ID lookup | **KEEP / ADAPT.** One read service, retain organization-ID lookup during transition. |
| `app/src/routes/api/storefront.shop.ts` | Owner/admin username read, update and delete | **ADAPT.** Keep API compatibility; move its user-facing control from Commerce into Pages > Domains & URLs after parity. |
| `app/src/routes/api/storefront.orders.ts` | Public order-request creation plus authenticated order administration, payment recording and fulfilment updates | **KEEP in Commerce.** Pages Store blocks call this service; do not create Page-specific order records. |
| `app/src/routes/api/storefront.search.ts` | Search public shops by name or username | **KEEP / ADAPT.** Search published and discoverable Store Pages, not private pages. |

### Duplicate decision: public storefront renderer

**Preferred implementation:** one shared Storefront/Store Page component, using the current `/$shop` experience as the source of truth.

- `/{shopUsername}` is canonical.
- `/store?organizationId=...` remains a compatibility route and resolves the organization's Store Page. When a username exists, redirect to its canonical username URL. If no username exists, render the shared component using the organization ID until the owner creates a username.
- Both paths use the same product display, search, category filters and order-request form.
- Do not remove the legacy path or organization-ID API support until regression tests and production route checks pass.
- `/shops` remains separate because directory search is a different user journey.

## 3. Current data model and ownership

| Data | Current storage | Decision |
|---|---|---|
| Shop username | `commerce_storefronts`, migration `0024_commerce_storefront_usernames.sql`; one unique slug per organization | **ADAPT.** Promote the existing slug into the shared Page identity through an additive backfill. Do not create a competing slug registry. Keep the legacy table/reader during rollback and compatibility windows. |
| Product catalogue | `digitalProducts` inside `organization_workspaces.data_json` | **KEEP as current source of truth initially.** Pages references these records; normalize only as a separate, justified Commerce migration. |
| Product files | `commerce_product_files`, migration `0012_commerce_product_files.sql`, private R2-backed API | **KEEP.** Page publishing must expose only intentionally published assets. |
| Orders | `commerce_orders`, migrations `0013_commerce_orders.sql` and `0014_commerce_order_clients.sql` | **KEEP in Commerce.** Public Storefront creates order requests; workspace users manage payment confirmation and fulfilment. |
| Clients/leads | Existing workspace CRM records | **KEEP.** Linking/promoting is explicit; no Page-specific CRM copies. |

Current public Storefront behavior is an order request, not a multi-item cart or automated checkout. Manual payment confirmation and fulfilment are supported in Commerce. A published Store Page must not imply live payment processing.

## 4. Website Connect and external-site intake

Website Connect is an integration/intake capability, not a website builder.

### Schema

- `app/migrations/0015_website_connect.sql`
  - `website_forms`: external domain connection, public form ID, DNS TXT verification token, active/verified state.
  - `website_submissions`: original enquiry, source URL, consent, status, idempotency key and optional CRM client link.
- `app/migrations/0016_website_api_keys.sql`
  - `website_api_keys`: hashed server credential scoped to a form/website connection, metadata, last-used and revocation state.

**Decision:** **KEEP** all records and table identities. These records are not Page content records and must not be copied into a Page-specific submissions database.

### UI and APIs

| File | Responsibility | Decision |
|---|---|---|
| `app/src/routes/app.lazy.tsx` — “Website Connect” section and loader | Connection management, DNS verification, submissions inbox, lead promotion, API key management | **ADAPT / RENAME PRESENTATION.** Place under Pages > Integrations (or Pages > Enquiry sources) while preserving permissions and workflows. |
| `app/src/routes/api/website.connect.ts` | Create/list/update/delete/verify website connections; read submissions; explicitly promote submissions to Leads | **KEEP API CONTRACT.** Preserve tenant checks, DNS verification, audit-relevant behavior and idempotent lead promotion. |
| `app/src/routes/api/website.credentials.ts` | Create/list/revoke hashed server API keys | **KEEP API CONTRACT.** Never expose raw secrets after creation. |
| `app/src/routes/api/website.form.ts` | Public hosted-form metadata lookup | **KEEP.** |
| `app/src/routes/api/website.submit.ts` | Public browser form submission with Origin/domain checks, rate limiting, honeypot and idempotency | **KEEP.** |
| `app/src/routes/api/website.v1.submissions.ts` | Authenticated server-to-server submissions endpoint | **KEEP.** WordPress and other server adapters use this shared contract. |
| `app/src/routes/website.$publicId.tsx` | Hosted enquiry form UI | **KEEP / REUSE AS A PAGE BLOCK LATER.** Do not confuse this standalone form with a hosted website. |
| `app/src/lib/website-submission.ts` | Shared submission validation/domain helpers | **KEEP.** |
| `docs/WEBSITE_CONNECT.md` | Integration and security contract | **RENAME/UPDATE LATER** to Pages Integrations documentation without changing stable endpoint contracts. |

The current domain TXT verification proves control of an external website for intake. It is not a custom-domain mapping, host routing or TLS provisioning system for Pages.

## 5. WordPress and external website adapters

- `integrations/wordpress/core-website-connect/core-website-connect.php` is a WordPress adapter.
- It sends submissions server-to-server to `/api/website/v1/submissions`.
- Its API key stays server-side in WordPress configuration; it is not a separate content editor or separate submission database.
- **Decision: KEEP.** Later rename the plugin/documentation only if needed for Pages branding. Preserve shortcode, nonce, consent, validation and API compatibility.
- The repository documentation records runtime acceptance against a supported WordPress installation as outstanding. Do not mark that runtime acceptance complete based solely on code presence.

## 6. What does not exist yet

The initial Pages release is live, but the following remain unimplemented or incomplete:

- multi-route website navigation and nested PageRoute rendering;
- PageDomain records, custom-domain ownership verification, Cloudflare for SaaS custom-hostname provisioning, TLS readiness polling and canonical custom-host redirects;
- shared media/gallery management and durable media blocks;
- richer block registry (gallery, testimonials, team, product collection and booking blocks);
- page analytics and a general Page discovery directory;
- final manual browser acceptance across workspace roles, responsive breakpoints, keyboard navigation and accessibility.

Do not describe custom domains or full multi-page websites as live.

## 7. Existing automated test coverage

The current `app/tests` directory contains no dedicated Storefront, shop username, Website Connect, website submission, WordPress adapter or custom-domain test file. The baseline includes general landing-page, workspace validation/navigation and customer-payment tests, but those do not replace feature-specific regression coverage.

Add automated tests before changing these paths:
- slug normalization, reserved routes and uniqueness;
- canonical `/{username}` and legacy `/store?organizationId=...` resolution;
- shared renderer behavior and order-request payload compatibility;
- cross-workspace authorization for shop identity and order management;
- Website Connect verification, origin restrictions, submission idempotency and duplicate-safe lead promotion;
- WordPress API contract and plugin behavior where test tooling permits;
- Pages publication state, private draft isolation, custom-domain ownership and route collisions when those new capabilities are implemented.

Manual browser acceptance remains deferred until the final platform-wide testing phase.

## 8. Preserve / merge / retire decision register

| Capability | Decision | Destination / rationale |
|---|---|---|
| Pages product category | **CREATE** | One unified Pages workspace and editor. |
| General website editor and hosted website runtime | **BUILD NEW** | Not present in current repository; do not claim migration parity. |
| Storefront renderer at `/$shop` | **PRIORITIZE** | First Store Page presentation; evolve into shared Page renderer. |
| Legacy renderer at `/store?organizationId=...` | **MERGE** | Compatibility adapter around the preferred Storefront renderer; later remove duplicate UI only. |
| `/shops` directory | **KEEP** | Distinct public discovery surface. |
| `commerce_storefronts` username registry | **ADAPT** | Backfill into canonical Page identity; no second slug registry. |
| Commerce products/files/orders | **KEEP** | Commerce remains canonical for commercial records. |
| Website Connect UI | **RENAME / MOVE** | Pages > Integrations or Enquiry sources; not a separate Websites product. |
| Website Connect APIs and tables | **KEEP** | Stable integrations and historical inbox data. |
| Hosted enquiry form | **KEEP / ADAPT** | Reuse as an enquiry block or standalone hosted form. |
| WordPress adapter | **KEEP** | External integration to the shared intake API. |
| Website Connect DNS TXT verification | **KEEP** | External-site intake verification only; not custom-domain hosting. |
| Custom-domain hosting for Pages | **BUILD NEW** | Requires ownership verification, host routing, TLS, canonical redirects and lifecycle controls. |
| Separate Page-specific CRM/Commerce records | **DO NOT CREATE** | Would duplicate canonical customer, product and order records. |

## 9. Next engineering sequence

1. **Custom-domain infrastructure gate:** enable Cloudflare for SaaS for the `crt.rw` zone; configure an active fallback origin and customer CNAME target; provision a protected token with `SSL and Certificates Write` for custom-hostname creation.
2. **PageDomain lifecycle:** tenant-scoped domain ownership verification, separate certificate DCV, status polling, host routing, canonical redirects and removal/audit controls.
3. **Multi-route Pages:** nested PageRoute/navigation editor and public route renderer.
4. **Block expansion:** shared media, gallery, testimonials, team, product and booking blocks after verifying their underlying services.
5. **Final platform-wide browser acceptance:** normal workspace and verified Black Admin roles, draft isolation, publication lifecycle, Store compatibility, custom domains, responsive/keyboard/accessibility checks.

## 10. Inventory exit

The Phase 0 inventory is complete for the repository state inspected on 14 December 2026. PR #199 removed the duplicate Storefront renderer while preserving the legacy URL. PR #200 established `pages` and `page_routes` as the canonical Page identity and backfilled shop usernames. PRs #202–#208 added structured single-page editing, public rendering, immutable publication snapshots, publish/unpublish, SEO, sitemap and templates. Website Connect remains an external-site intake integration, not a website builder. Custom-domain routing and multi-route websites are still open.

This inventory does not claim manual production acceptance or WordPress runtime testing is complete.
