# Core — Brand Identity

**Status: Updated by Founder request**
**Effective:** 11 December 2026

Core is the product name for the independent business workspace previously called Freelancer OS.

## Identity
- **Brand name:** Core
- **Wordmark:** uppercase CORE, bold geometric sans-serif.
- **Logo:** the Core Aperture mark — four open corner forms framing a central diamond and point. It represents focus, connected work and the central place where a business comes together.
- **Favicon:** `app/public/favicon.svg`, using the standalone mark.
- **Social artwork:** `app/public/core-cover.svg`.
- **Shared implementation:** `app/src/components/brand-logo.tsx`.
- **Design tokens:** `app/src/styles.css`.

## Palette
The mark uses a cyan-to-blue gradient. The surrounding visual system retains cloud `#F4F7FB`, ink `#1B2A41`, muted ink `#62738B`, royal blue `#1745D8`, cyan `#12BDB5`, and border `#DCE4EF`.

## Usage
- Use the shared `BrandLogo` component; do not recreate the mark with emoji or unrelated icons.
- Keep the icon independent of the CORE wordmark so it can stand alone as an app icon, favicon and social profile image.
- Keep the light-first visual identity calm, clear and consistent across marketing, account, workspace and checkout.
- Internal storage keys, database table names and repository history may retain legacy identifiers to avoid breaking customer data.
