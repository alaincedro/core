# Freelancer OS — Brand Lock

**Status: LOCKED**  
**Effective: 10 December 2026**

The current Freelancer OS identity is approved and frozen. This is the canonical brand reference for the public website, workspace, account, resources and checkout experiences.

## Locked identity

- **Brand name:** Freelancer OS
- **Logo:** the existing custom geometric mark and Freelancer OS wordmark in `app/src/components/brand-logo.tsx`.
- **Favicon:** `app/public/favicon.svg`.
- **Social and marketplace artwork:** `app/public/freelancer-os-cover.svg`.
- **Canonical design tokens and product styling:** `app/src/styles.css`.
- **Full product design rules:** `docs/PRODUCT_DESIGN_SYSTEM.md`.

## Locked palette

| Token | Value |
| --- | --- |
| Cloud background | `#F4F7FB` |
| White surface | `#FFFFFF` |
| Soft slate | `#EAF0F8` |
| Ink | `#1B2A41` |
| Muted ink | `#62738B` |
| Supporting subtle ink | `#65758B` |
| Royal blue | `#4968E8` |
| Blue hover | `#3F5EDB` |
| Fresh teal | `#36AFA0` |
| Lavender | `#9D8CEB` |
| Border | `#DCE4EF` |

Blue remains the primary action and brand accent. Teal and lavender remain supporting accents. Keep the light-first visual identity.

## Change control

The logo, wordmark, palette, typography direction, and overall visual identity are frozen. Do not redesign, recolor, replace, or introduce competing brand styles as part of ordinary feature work.

Future product work may extend layouts and components only within the locked system. If an accessibility or technical issue requires a brand-level change, document the issue and proposed smallest correction, then obtain explicit founder approval before changing the locked identity.

Routine implementation must reuse the existing design tokens and shared primitives (`fos-card`, `fos-field`, `fos-primary-button`, `fos-secondary-button`, and `fos-eyebrow`) rather than introducing one-off visual styles.

This lock is a change-control decision, not a claim that every screen has passed final visual QA. Functional, accessibility, responsive and content improvements may continue without changing the approved identity.
