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

## Deploy

After the D1 database and the three Cloudflare environment secrets are configured, open Actions → Deploy Core to Cloudflare → Run workflow. The current workflow is manually triggered (`workflow_dispatch`); changes under `app/` do not automatically deploy unless the workflow is run.

The current workflow applies the checked-in additive D1 migrations before deploying the Worker. Account email goes through Resend from `Core <no-reply@crt.rw>` (`MAIL_FROM`, set by the workflow). `RESEND_API_KEY` is a Worker secret on `core-crt`, added in the Cloudflare dashboard and kept across deploys; sign-up, magic links and password reset stay off until it is set.

## Data migration and cutover

This workflow provisions a fresh D1 database and applies the schema. It does not copy production user records from the previous host. Before switching users to `core.crt.rw`, export and securely migrate any records that must be retained, verify authentication/email delivery, and test the production workspace. Keep the old site available until the new deployment is verified.

## Current limitations

- Paddle credentials and webhook configuration are not yet included in the deployment workflow. Billing must remain disabled until those are migrated and tested.
- Do not add the previous host's database credentials to GitHub unless they are confirmed valid and a controlled export is available.
