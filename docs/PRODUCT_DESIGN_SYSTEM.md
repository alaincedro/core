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
| Cloud | `#F4F7FB` | Main page background |
| White | `#FFFFFF` | Primary content surfaces |
| Soft Slate | `#EAF0F8` | Secondary surfaces and tracks |
| Ink | `#1B2A41` | Main text |
| Muted Ink | `#62738B` | Secondary text |
| Subtle Ink | `#65758B` | Supporting labels and low-priority metadata |
| Royal Blue | `#1745D8` | Primary actions, links and active state |
| Blue Hover | `#1238B2` | Primary action hover |
| Cyan | `#12BDB5` | Supporting accent, highlights and brand gradient |
| Cyan tint | `rgba(18,189,181,.12)` | Subtle brand highlight and selected states |
| Border | `#DCE4EF` | Dividers, fields and card outlines |

Royal Blue is the primary action color. Cyan is a supporting accent and part of the Core Aperture mark; it is not a competing primary CTA. Keep semantic success, warning and error colors distinct from brand colors. Use the darker blue hover state to preserve white-text contrast. Do not reintroduce fluorescent lime or make every panel a saturated color.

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


## Typography scale — 10 December 2026

The interface uses semantic type roles defined in `app/src/styles.css`:

- Display: fluid 36–48px; marketing hero only.
- Page title: fluid 28–36px.
- Section title: 22px.
- Card title: 18px.
- Body: 16px.
- Supporting: 15px.
- Label: 13px.
- Metadata: 12px.

Use `.fos-type-display`, `.fos-type-page`, `.fos-type-section`, `.fos-type-card`, `.fos-type-body`, `.fos-type-support`, `.fos-type-label`, `.fos-type-meta` and `.fos-type-eyebrow` for semantic hierarchy. Tailwind utility mapping is `text-xs` 12px, `text-sm` 14px, `text-base` 16px, `text-lg` 18px, `text-xl` 20px, `text-2xl` 24px, `text-3xl` 30px, `text-4xl` 36px and `text-5xl` 48px. Avoid arbitrary one-off font sizes. Form labels are normalized to 13px; essential instructions and control labels must remain readable; metadata is the only routine 12px tier.
