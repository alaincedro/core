# Core

Core is a business operations workspace for people and organizations that manage clients, sales, projects, delivery, teams and money. It is designed to support independent operators, project-based businesses and growing teams without locking the product to one industry.

## What Core helps manage

- **Clients and relationships:** client records, prospect pipeline, customer profiles and unified activity history.
- **Sales documents:** itemized quotations, project proposals, secure client review links and recorded client decisions.
- **Projects and delivery:** project budgets, tasks, milestones, dependencies, priorities, time tracking and scope changes.
- **Business visibility:** expenses, recorded payments, project economics, management overview and CSV exports.
- **Daily execution:** My Day, follow-up visibility, notifications and assigned ownership.
- **Organizations:** personal and shared workspaces, public account registration, organization invitations, membership roles and organization-scoped data.
- **Platform operations:** a private owner control room for account and organization metadata and readiness monitoring.

The current product is strongest as a client-to-project delivery workspace. The broader B2B operating-system direction is intentional, but new segments and workflows must be validated with real users before expanding the product.

## Important capability boundaries

- Public account creation requires a working email provider and email verification. Registration is disabled when account storage or verification email delivery is not configured.
- Proposal delivery depends on configured email service. A manual “mark as sent” action is not email delivery.
- Recording proposal or quotation acceptance is an approval record, not a legally binding electronic signature.
- Quotations calculate the quantities, unit prices, discount and tax rate entered by the user. They do not determine tax obligations or replace a compliant tax invoice.
- Payment records are tracking, not payment processing or a card gateway.
- Follow-ups and notifications are visible in the application; there is no scheduled push/email reminder service.
- Assignments identify responsibility but do not independently enforce record-level view/edit permissions.
- Paid checkout remains disabled until merchant approval, legal readiness, provider configuration and end-to-end payment acceptance are complete.
- The app manifest opts into R2, but the current production Worker does not yet bind `STORAGE`; private Commerce file uploads/downloads remain unavailable until an R2 bucket is provisioned and the production binding is verified.

## Project structure

- `app/` — application source, routes, UI, migrations and workspace packages.
- `docs/` — product strategy, experience standards, research, execution and the workspace information architecture (`CORE_INFORMATION_ARCHITECTURE.md`).
- `.github/workflows/` — source validation and Cloudflare deployment automation.

## Local development

The application uses Bun.

```bash
cd app
bun install --frozen-lockfile
bun run dev
```

## Validation

```bash
cd app
bun run typecheck
HF_DESIGN_INSPECTOR=1 bun run build
bun run test:core
bun run test:packages
```

Secrets and production environment variables must be configured in the hosting provider's protected settings. Do not commit API keys, credentials or local environment files.

## Launch status

A successful build or deployment is not the same as launch acceptance. Review `docs/ACCOUNT_LAUNCH_CHECKLIST.md` for the production account policy, infrastructure dependencies and human acceptance tests. Review `docs/MASTER_EXECUTION_ROADMAP.md` for sequencing and product validation gates. Review `docs/CORE_PLATFORM_GUIDE.md` for the complete current/future platform workflows, capability boundaries and release checklist.
