# Core — Product Design System

**Brand status: LOCKED.** The approved identity, logo and palette are governed by [`BRAND_LOCK.md`](./BRAND_LOCK.md). Product and feature work must use this system; brand-level changes require explicit founder approval.

Internal product standard for the public site and workspace. This is an original system informed by public design practices; it is not an Apple, Google or Meta product or official design system.

## Product principles

- **Clarity and craft:** one clear primary action per view, plain language, deliberate hierarchy, generous spacing and predictable interactions.
- **Consistency and accessibility:** shared color and spacing tokens, visible labels, keyboard focus, strong contrast, responsive layouts and reduced-motion support.
- **Useful activation:** help a new user reach a real first outcome quickly, show the next relevant action, and make progress understandable without manipulative urgency or forced sharing.
- **Trust:** explain local browser storage, backup responsibilities, estimates versus accounting facts, and manual payment records versus processed payments.

## Brand palette

| Token | Value | Use |
| --- | --- | --- |
| Warm Alabaster | `#F8F8F6` | Main page background |
| White | `#FFFFFF` | Primary content surfaces |
| Quiet surface | `#F0F0EC` | Secondary grouping and subtle tracks |
| Obsidian Void | `#090A0C` | Main text and dark surfaces |
| Muted text | `#62635F` | Secondary text and metadata |
| Emerald Signal | `#059669` | Primary actions, links and meaningful emphasis |
| Emerald Hover | `#047857` | Primary action hover and focus |
| Elevated Slate | `#14161B` | Elevated dark surfaces |
| Hairline Stone | `#E2E1DC` | Dividers, fields and card outlines |

Emerald is the only brand accent. Use it sparingly for the primary action, active navigation and a small number of meaningful highlights. Most of the interface should remain warm neutral, white and Obsidian. Do not introduce royal blue, cyan, a competing accent palette, or saturated color panels. Semantic success, warning and error colors remain distinct from brand styling. Keep white-on-emerald contrast readable.

## Information architecture

Primary workspace navigation:

1. Home — next useful action, key business summary and setup progress.
2. Projects — project records and delivery context.
3. Money — time, collected value, outstanding balances and contribution estimates.
4. Documents — proposals and invoice documents.
5. More — supporting tools such as pricing, clients, tasks, scope control and expenses.

Desktop uses a persistent sidebar and a compact page header. Mobile uses a five-destination bottom navigation with safe-area spacing. Keep long data regions scrollable within their own surface; avoid page-wide horizontal scrolling.

## Layout and components

- Main content width: approximately 1320px maximum.
- Desktop sidebar: approximately 252px.
- Primary surfaces: white with a subtle border; use soft slate only for secondary grouping.
- Inputs: use the shared `fos-field` primitive with visible labels, white fill, ink text, subtle slate placeholder and blue focus ring.
- Primary actions: use `fos-primary-button`; secondary actions use `fos-secondary-button`. Keep their height, radius, typography and feedback consistent.
- Content surfaces: use `fos-card` for consistent white surfaces, border and quiet elevation.
- Cards: use spacing and grouping before adding borders or shadows.
- Buttons: one clear primary action, secondary actions outlined or quiet; minimum comfortable touch target 44px.
- Empty states explain the first action and do not invent example customer data.
- Status must include a word or icon as well as color.

## Iconography and visual restraint

- Use small, consistent outline icons only when they improve recognition or scanning, such as package categories, workflow stages and key product areas.
- Keep icons neutral by default. Emerald is reserved for the primary action, selected state or one meaningful highlight; do not color every icon or card.
- Use the supplied Core brand assets for the logo. Product icons must never imitate or replace the Core mark.
- Prefer spacing, typography and alignment over extra cards, decorative glows, gradients or colored panels.
- Keep the light-first interface predominantly Warm Alabaster, white and Obsidian, with Hairline Stone borders.

## Responsive and accessibility rules

- Mobile-first; use dynamic viewport units and respect safe areas.
- Keyboard order follows visual order. All interactive controls need visible focus.
- Do not use color alone to communicate state.
- Keep text contrast readable on all surfaces and all button variants.
- Respect `prefers-reduced-motion`; motion should communicate feedback or navigation, not distract.
- Do not make hover the only way to reveal an action.

## Growth and trust rules

- Optimize for time-to-first-useful-outcome, successful task completion, repeat value, reliability and customer trust.
- Measure activation and retention before scaling acquisition.
- No fake testimonials, false scarcity, hidden charges, forced sharing, obstructive cancellation or misleading financial claims.
- Keep the local-first experience clear: local records remain in the browser unless cloud sync is enabled; backups are the user's responsibility.
- Financial outputs are planning estimates, not accounting-grade net profit, tax advice or proof of payment.


## Typography system — 15 December 2026

Archivo is the only typeface used across the public website, account, workspace and Black Admin. Load its variable font once and use its weight and width axes to establish hierarchy; do not introduce a second display, body or monospaced family.

### Semantic scale

| Role | Desktop | Mobile | Use |
| --- | ---: | ---: | --- |
| Display / marketing hero | 64px | 42px | One dominant message per page |
| Page title | 48px | 36px | Main workspace or page heading |
| Section title | 36px | 28px | Major content sections |
| Subsection title | 24px | 22px | Group headings |
| Card title | 18px | 18px | Cards, panels and compact modules |
| Large body | 18px | 17px | Lead descriptions and introductions |
| Body | 16px | 16px | Main reading and form content |
| Supporting | 15px | 15px | Secondary explanations |
| Navigation | 14px | 14px | Primary and secondary navigation |
| Label | 12px | 12px | Form labels and compact control labels |
| Metadata | 11px | 11px | Timestamps and low-priority metadata only |

The CSS tokens use `clamp()` for fluid display, page, section and subsection sizes between the listed viewport endpoints. Values above are the intended visual targets, not permission to add one-off font sizes.

### Type roles and behavior

- Display: 700 weight, approximately 1.08 line-height, tight tracking and balanced wrapping.
- Page titles: 700 weight, 1.2 line-height and restrained negative tracking.
- Section titles: 650 weight, approximately 1.2 line-height.
- Subsection and card titles: 650 weight, compact but readable line-height.
- Body: regular weight, 1.5 line-height; long-form reading may use 1.6.
- Supporting text: 15px with 1.5 line-height.
- Navigation: 14px with medium weight.
- Labels: 12px with semibold weight and visible contrast.
- Metadata: 11px with tabular numerals where values align; never use metadata sizing for essential instructions.

### Implementation rules

Use the semantic classes `.fos-type-display`, `.fos-type-page`, `.fos-type-section`, `.fos-type-subsection`, `.fos-type-card`, `.fos-type-body`, `.fos-type-support`, `.fos-type-nav`, `.fos-type-label`, `.fos-type-meta` and `.fos-type-eyebrow`. Prefer these roles over arbitrary Tailwind text-size utilities for shared product UI.

Keep financial values aligned with tabular numerals without changing their typeface. Use weight, spacing, alignment and line-height—not additional fonts or accent colors—to distinguish information. Keep headings readable at 200% zoom and preserve clear hierarchy on narrow screens. Do not shrink essential instructions or control labels to metadata size.
