# Core

Core is a workspace for independent freelancers to organize their work and business operations.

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

Run the same checks used by continuous integration before proposing a change:

```bash
cd app
bun run typecheck
bun run test:core
cd packages/fnf && bun run test
cd ../fnf-react && bun run test
cd ../.. && bun run build
```

The Quanta UI package is a vendored snapshot whose component tests import private icon-package paths. Core replaces those imports at the application boundary with a public Material Symbols shim, so the production application build validates that integration. The private icon package is not required by the deployed application.

Pull requests that change application code or workflows run source validation automatically. Production deployment remains a separate workflow and only runs for changes merged or pushed to `main`.

Secrets and production environment variables must be configured in the hosting provider's protected settings. Do not commit API keys, credentials, or local environment files.
