# Freelancer OS — Free Platform Stack

**Reviewed:** 10 December 2026  
**Principle:** extend the existing Cloudflare architecture before introducing another database, authentication system or hosting provider. Free tiers are for validation and early usage, not a promise of zero operating cost at scale.

## Recommended stack

| Need | Platform | Useful free allowance / role | Decision |
| --- | --- | --- | --- |
| Hosting and application runtime | Cloudflare Workers | Workers Free currently lists 100,000 requests/day and a 10 ms CPU limit per request. | Keep the existing deployment. Measure actual CPU and request usage before launch. |
| Database | Cloudflare D1 | Free tier currently lists 5 GB total storage, 5 million rows read/day and 100,000 rows written/day. | Keep D1; do not migrate to Supabase just to add another platform. |
| File storage | Cloudflare R2 | Standard free tier currently lists 10 GB-month storage, 1 million Class A and 10 million Class B operations/month, with no egress charge. | Add only when secure client/project file storage is a validated need. Design private access and signed delivery links first. |
| Background jobs | Cloudflare Queues | Free tier currently lists 10,000 operations/day; free message retention is 24 hours. | Use for reliable email/reminder jobs and retries when those workflows are ready. Keep payloads small and avoid placing sensitive client content in messages. |
| Transactional email | Resend | Free tier currently lists 3,000 emails/month and 100/day. | Already integrated for account verification/recovery. Configure the verified sender domain and API key through secure site settings. |
| Product analytics and session replay | PostHog | Free allowance currently includes 1 million analytics events/month, 5,000 session recordings/month and 100,000 exceptions/month. | Add after privacy review. Mask form fields and never capture passwords, financial details, client messages or uploaded content in replays. |
| Source control and CI | GitHub | Free plan currently lists 2,000 GitHub Actions minutes/month for private repositories. | Keep source control and automated checks here; set usage alerts and protect the production branch. |
| Browser workflow testing | Playwright | Open-source end-to-end test framework supporting Chromium, Firefox and WebKit. | Use for signup, project, proposal, invoice, payment-record, export/restore and mobile-navigation journeys. |
| Accessibility testing | axe-core | Free, open-source accessibility engine that can be integrated into automated tests. | Run against each key route and every important interactive state; automated scans do not replace manual review. |
| Quality and performance audits | Lighthouse | Open-source audits for accessibility, performance, best practices and SEO, including authenticated pages through Chrome DevTools. | Run at each release gate on desktop and mobile viewports. |

## What is already in place

- The product is hosted on Cloudflare and already uses D1 for account and workspace data.
- Cloudflare Queues are already part of the billing event-processing design.
- Resend-based email verification and password recovery are implemented in the code, but the required production email secrets still need to be configured by an authorized account administrator.
- Paddle subscription checkout has been integrated technically, but merchant approval and production configuration are separate launch gates.

## What is not free

- Card processing is not free: payment providers charge transaction fees and may impose country, business, identity, payout and compliance requirements.
- A custom domain, business email domain, legal review, customer support, backups and higher-volume infrastructure may create costs.
- Free-tier quotas can change and can stop accepting requests when limits are reached. Monitor usage and set spend controls before scaling.

Payment-provider applications, business identity, payout details and acceptance of provider terms must be handled by the authorized adult business owner or administrator. Do not bypass eligibility or verification requirements.

## Avoid unnecessary platform sprawl

Do not add Supabase Auth, Firebase Auth, a second SQL database, another hosting provider or several overlapping analytics products while the existing Cloudflare stack is adequate. Every additional service creates another account, data boundary, security review, failure mode and possible recurring bill.

## Official references

- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare Queues pricing: https://developers.cloudflare.com/queues/platform/pricing/
- Resend pricing: https://resend.com/pricing
- PostHog pricing: https://posthog.com/pricing
- GitHub pricing: https://github.com/pricing
- Playwright: https://playwright.dev/docs/intro
- axe-core: https://github.com/dequelabs/axe-core
- Lighthouse: https://developer.chrome.com/docs/lighthouse
