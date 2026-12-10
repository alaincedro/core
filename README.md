# Freelancer OS

Freelancer OS is a workspace for independent freelancers to organize their work and business operations.

## Project structure

- `app/` — application source, routes, UI, and workspace packages.
- `docs/` — product strategy, experience standards, research, and execution documentation.
- `.github/workflows/` — source validation and repository automation.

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
bun run test:packages
```

Secrets and production environment variables must be configured in the hosting provider's protected settings. Do not commit API keys, credentials, or local environment files.
