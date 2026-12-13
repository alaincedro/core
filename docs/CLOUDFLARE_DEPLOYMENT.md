# Cloudflare production deployment

Core production target: https://core.crt.rw

The production application runs as a Cloudflare Worker with server-side rendering and a D1 database. GitHub Actions is the deployment control plane. The Cloudflare Worker is the runtime; GitHub Pages is not suitable for this server-rendered application.

## One-time Cloudflare setup

In the Cloudflare account that manages `crt.rw`:

1. Create a D1 database named `core-db`.
2. Copy its database ID.
3. Create a Cloudflare API token restricted to this account, with permissions to manage Workers scripts, D1 databases, and the `crt.rw` zone's DNS/custom domains. Do not use a Global API Key.
4. Confirm that the zone `crt.rw` is active in this same Cloudflare account.

The Worker custom-domain route in the workflow creates/configures only `core.crt.rw`; it does not edit the apex website or email records.

## GitHub Actions secrets

Add these secrets to the GitHub Actions environment named `production` in GitHub Settings → Environments → production → Environment secrets:

- `CLOUDFLARE_API_TOKEN` — scoped Cloudflare API token.
- `CLOUDFLARE_ACCOUNT_ID` — Cloudflare account ID.
- `CLOUDFLARE_D1_DATABASE_ID` — ID of `core-db`.

Never commit these values or place them in client-side code.

## Deployment safety rules

Production deployments must be made from the protected `main` branch only. Manual workflow dispatch from any other branch is rejected. Feature branches and pull requests are review/preview surfaces; they must never deploy to the production Worker.

Every production change must be additive to the current repository state. Do not replace the application with a partial export, starter template, generated scaffold, or a clean-slate copy. Work from the latest `main`, preserve existing routes, components, APIs, database migrations, assets, configuration and integrations, and make only the requested scoped changes. If a requested change requires removing or replacing existing functionality, identify the affected behavior and preserve unrelated behavior.

The deployment workflow must:
- Build and typecheck the complete application before deployment.
- Reject unreviewed destructive SQL migrations.
- Retain the pre-migration D1 restore point.
- Deploy only the reviewed `main` commit.
- Verify the public marketing routes, account routes and protected application shells after deployment.

A successful deployment is not permission to delete or rewrite repository source. The Git repository remains the source of truth; the Worker deployment publishes a built version of that source. For any data/schema rollback, use the documented D1 recovery process rather than deleting or recreating the database.

## Deploy

The `Deploy Core to Cloudflare` workflow supports both manual `workflow_dispatch` and automatic deployment on pushes to `main` that change `app/**` or the deployment workflow. It builds the app, typechecks it, guards against destructive SQL, records a D1 restore point, applies migrations and deploys the Worker.

The workflow sets `MAIL_FROM` to `Core <no-reply@crt.rw>`. `RESEND_API_KEY` is a Worker secret managed separately in Cloudflare. The actual email-link state should be checked through `/api/system/status`; do not assume delivery is configured or verified from source code alone.

## Current storage bindings

- D1 is configured as `DB`.
- R2 is currently disabled in `app/app.manifest.json`; the production workflow does not add an R2 bucket binding. Durable project/customer file attachments must wait until the bucket is provisioned and the deploy workflow has a verified binding.
- KV and Durable Objects are not enabled.

## Data migration and recovery

The workflow applies checked-in additive D1 migrations. Before any schema change, review migration safety and preserve the pre-deploy D1 restore point. Do not assume data from a previous host has been migrated. Keep backups and verify recovery procedures before production cutover.

## Current limitations

- Paddle credentials and webhook configuration are not yet part of the deployment workflow. Billing must remain disabled until provider and owner readiness gates pass.
- The full two-account browser acceptance flow has not yet been verified.
- Do not add previous-host database credentials to GitHub unless they are confirmed valid and a controlled export is available.
