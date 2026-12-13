# CORE Public Website Blueprint

Status: research and architecture reference  
Reference reviewed: Claude.com public website, without signing in  
Prepared: 13 December 2026

## Purpose

This document resets the assumptions used in the earlier CORE marketing-site implementation. The previous limited page list and layout decisions are not treated as the final brief.

Use Claude's public-site information architecture, navigation depth, page hierarchy, discovery patterns, conversion structure, and consistency rules as the reference. Use CORE's own name, logo, visual identity, product capabilities, and original content. Do not copy Claude's wording, images, illustrations, or proprietary assets.

Preserve the existing CORE application, user data, API contracts, authentication, integrations, and working product routes while rebuilding the public website.

## Reference website: public information architecture

The public Claude site is a connected marketing and product-discovery system, not one landing page.

### Global navigation

- Product: product overview and dedicated product/capability destinations.
- Developers: developer entry points, documentation, platform/API information, developer articles, community, and console destinations.
- Enterprise: enterprise overview, organizational use cases, industries, departments, programs, customer proof, and trust/security information.
- Resources: a resource centre with distinct content types and discovery paths.
- Pricing: plan and API pricing, comparison information, and FAQs.
- Account and conversion actions: Login, sales contact, and primary product trial/entry action.

The navigation uses grouped menus to expose meaningful destinations without forcing every link into one flat list. Product, Developers, and Enterprise are distinct discovery paths; they are not interchangeable page labels.

### Home page

The home page acts as the broadest entry point. It establishes the core value proposition, gives a primary action, introduces the product experience, routes visitors to relevant product and audience pages, provides proof and context, and answers common purchase questions.

The homepage is not expected to contain the full detail of every product area. Its job is to help a visitor understand the offer and choose the next relevant destination.

### Product discovery

- A product overview introduces the product family and explains how its parts work together.
- Dedicated product pages explain individual capabilities in more depth.
- Product content uses clear hierarchy, examples, workflow explanations, demonstrations, and relevant calls to action.
- Product pages link to related capabilities rather than leaving visitors at dead ends.

### Developers and platform

The developer path is separate from general product marketing. It leads into developer documentation, platform/API information, developer-oriented articles, community, console, and engineering resources.

For CORE, this category is appropriate only to the extent that a public integration/API surface is genuinely supported and documented. Do not invent an SDK, public developer platform, integration catalogue, or capabilities that are not shipped.

### Enterprise and audience discovery

Enterprise has its own overview and then branches into organizational contexts such as departments, industries, programs, and customer proof. The purpose is to let different decision-makers find a page that reflects their needs.

For CORE, use actual supported audiences and team workflows. Do not create empty industry pages or claim enterprise readiness, certifications, service levels, or paid enterprise features that are not implemented.

### Resource centre

Resources is a content hub rather than a single static article list. It organizes different content formats, including articles, guides, webinars, and videos, and provides ways to browse and discover content.

CORE should only publish content types for which it has real content. A category with no published resources should not be presented as a populated section.

### Pricing

Pricing is a dedicated decision page, not merely a row of cards on the homepage. It distinguishes relevant customer segments and pricing models, explains included capabilities, supports comparisons, and answers questions.

CORE must keep the distinction between:
- Features that are live today.
- Packages that are proposed but not purchasable.
- Checkout or payment functions that are not live.
- Any future API or usage pricing, which must not be implied before it exists.

### Company, trust, support, and footer

The public site provides company information and supporting destinations through the footer. Its footer is a second navigation system, with grouped destinations spanning product, capabilities, enterprise audiences, developers/platform, resources, help/security, company, and legal information.

CORE should provide equivalent useful destinations where the content and operational support exist: About, Contact, Security, Help/Support, Privacy, Terms, and service/status information. Do not publish placeholder policy pages as if they were reviewed legal documents.

### Global interaction and consistency rules

- The same global header and footer remain consistent across all public pages.
- Mega-menu destinations are real pages with their own URLs, not merely anchor jumps.
- Desktop and mobile navigation expose the same destinations.
- Current-page and current-section states are accurate, including on nested pages.
- Menus are keyboard accessible and work with click/tap as well as pointer interaction.
- Conversion actions are consistent and reflect actual account or sales availability.
- Every public page has its own title, description, canonical URL, and appropriate sitemap entry.
- Related pages link to one another so visitors can continue exploring.
- Page hierarchy, spacing, typography, cards, and interactive examples are consistent without making every page a clone of the homepage.

## CORE public-site architecture

This is the proposed translation of the reference into CORE's actual product and audience. It is not a claim that every page below is already implemented.

### Primary navigation

1. Product
   - Product overview
   - Enquiries and clients
   - Proposals and projects
   - Business visibility
   - Additional standalone feature pages only where a distinct, working capability exists.

2. Solutions
   - Solutions overview
   - Creative professionals
   - Creative studios
   - Service teams
   - Additional audience pages only when CORE has a real, differentiated workflow for that audience.

3. Resources
   - Resource centre
   - Guides and practical playbooks
   - Articles and product education
   - Product updates/changelog
   - Help and support
   - Separate resource detail pages for published content.

4. Pricing
   - Clear Free plan details.
   - Proposed paid packages clearly marked as unavailable until checkout and entitlements are live.
   - Feature comparison based on shipped functionality.
   - Region and billing options only when the displayed values are accurate.

5. Company
   - About CORE
   - Contact
   - Security and trust information
   - Privacy and Terms
   - Support/status destinations where an actual service exists.

6. Account actions
   - Sign in.
   - Create workspace only when registration is enabled.
   - Contact/sales action only when a working inquiry path exists.

### Product and developer content boundaries

CORE already has website-connection and submission API routes. These can support a truthful integration/developer destination if the request/response contract, authentication, rate limits, verification steps, and examples are documented from the real implementation.

Do not label CORE a public developer platform or advertise SDKs, webhooks, external integrations, or API guarantees unless those capabilities are implemented, supported, and documented.

### Enterprise and team content boundaries

CORE has organization workspaces, membership roles, invitations, and team-oriented workflows. These may support a team/organization solution page. They do not automatically mean a paid Enterprise package is available.

### Conversion and product truth

- Registration CTA must follow the live registration flag.
- Sign-in must always remain available.
- Pricing must not promise live card processing, automated tax invoicing, or unavailable subscription entitlements.
- Public product copy must describe the actual current application, not roadmap aspirations as shipped features.

## Build and refactor rules

1. Inventory existing routes, components, APIs, product features, legal pages, and resource content before adding destinations.
2. Keep one canonical navigation registry for header, mobile navigation, footer, and sitemap.
3. Use shared page templates and data-driven sections where pages have the same structure; do not copy entire page components.
4. Use one canonical implementation for shared status requests, validation, permission checks, API parsing, and other repeated logic.
5. Every menu destination must have a dedicated route and a complete page.
6. Use the CORE brand assets and product content, but do not inherit the previous marketing layout as a constraint.
7. Keep all existing authenticated application routes and business logic intact.
8. Run build, typecheck, automated tests, route checks, accessibility checks, and duplicate-code checks in CI.
9. Do not merge or deploy without explicit authorization.

## Public website research sources

- Claude public homepage: https://claude.com/
- Product overview: https://claude.com/product
- Developers: https://claude.com/developers
- Enterprise: https://claude.com/enterprise
- Solutions: https://claude.com/solutions
- Resources: https://claude.com/resources
- Pricing: https://claude.com/pricing

The public site changes over time. Re-check navigation and page destinations before final release rather than assuming this snapshot remains current.
