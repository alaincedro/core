# Core — Brand Identity

**Status: Final V5 brand kit supplied by the founder**
**Effective:** 12 December 2026

Core is the product name for the unified revenue and operations workspace.

## Identity
- **Brand name:** Core
- **Wordmark:** the approved title-case Core wordmark in the official horizontal logo asset.
- **Logo:** the approved V5 stepped-bracket mark, with its central Emerald Signal element. Use the supplied SVG assets; do not redraw, simplify, recolor or replace the geometry.
- **Favicon and app icon:** use the supplied standalone Core symbol and app-icon assets.
- **Social artwork:** use `app/public/core-cover.svg`.
- **Shared implementation:** `app/src/components/brand-logo.tsx`.
- **Typography:** Archivo for the interface and brand; JetBrains Mono only where tabular or technical data benefits from it.
- **Design tokens:** `app/src/styles.css` and `app/public/core-tokens.css`.

## Approved palette
- **Emerald Signal:** `#059669`
- **Emerald Hover:** `#047857`
- **Obsidian Void:** `#090A0C`
- **Warm Alabaster:** `#F8F8F6`
- **Elevated Slate:** `#14161B`
- **Hairline Stone:** `#E2E1DC`
- **Muted text:** `#62635F`
- **White:** `#FFFFFF`
- **Quiet secondary surface:** `#F0F0EC`

## Usage
- Use the shared `BrandLogo` component everywhere. Do not recreate the mark with emoji, unrelated icons or new SVG geometry.
- Keep the icon independent of the wordmark so it can stand alone as the app icon, favicon and social profile image.
- Keep the light-first visual identity minimal: warm neutral canvas, white content surfaces, dark text, quiet borders and Emerald Signal only for primary actions and restrained emphasis.
- Do not introduce cyan, royal blue, gradients outside the supplied assets, fluorescent lime or extra accent colors.
- Apply the same V5 identity across the public website, account, workspace, Black Admin, loading states, checkout and exported documents.
- Internal storage keys, database table names and repository history may retain legacy identifiers to avoid breaking customer data.
