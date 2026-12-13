# Application code reuse policy

This policy applies to all application source, tests, packages and scripts.

## One source of truth

- Before adding code, search the repository for an existing component, hook, utility, service, schema, type, constant, or workflow that already owns the same responsibility.
- Reuse or extend the existing implementation instead of copying it into another route, component, package, or test helper.
- If the same behavior or substantial code block is needed in more than one place, extract one shared implementation and make every caller use it.
- Keep route-specific content in route data/configuration; keep shared layout and behavior in reusable components.
- Keep shared navigation destinations, public route lists, plan definitions, status requests, and design tokens in one canonical module.
- Do not create a second implementation to avoid changing the original. Extend the canonical implementation in a backward-compatible way where practical.

## Safe refactoring

- Preserve observable behavior, public routes, data formats, API contracts, permissions, integrations, migrations, and existing user data.
- Do not delete code merely because it looks similar. Confirm that it is truly duplicate logic rather than intentional variation, generated output, independent test coverage, or separate domain behavior.
- Refactor in small, reviewable steps and rely on the complete CI build, typecheck, tests, and duplicate scan before considering the change complete.

## Required checks

- Pull-request CI runs jscpd across src, tests, packages, and scripts.
- New duplicated blocks at or above the configured eight-line / sixty-token threshold fail CI.
- Generated route artifacts may be excluded from clone detection, but handwritten source must not be excluded to hide duplication.
- Do not lower the duplicate threshold or add broad exclusions to make a failing scan pass. Refactor the shared code or document a narrow, reviewed exception for code that cannot safely be shared.