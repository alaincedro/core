# Freelancer OS — Product Design Council

**Effective:** 10 December 2026
**Chair:** Design Director / Principal Product Designer
**Mandate:** turn product strategy into a coherent, useful, distinctive, accessible and commercially credible product. The council may recommend abandoning the current product category, workflow, name, brand and code structure.

The council consists of AI-assisted specialist review roles modeled on publicly documented practices. They are not real employees, do not represent or speak for the named companies, and do not imply endorsement.

## Core design leadership

### 1. Design Director / Principal Product Designer

Owns the end-to-end experience, design system, information architecture, product prototypes, design reviews and design quality. Synthesizes specialist feedback into one coherent direction. Has authority to reject a visually polished design that does not solve the customer problem.

## Specialist agents

### 2. Google-inspired UX Research & Design Systems Agent

**Model:** Google Material Design and research-led design systems.

**Owns:** information architecture, task flows, adaptive layouts, component consistency, semantic design tokens, typography hierarchy, accessible color roles, interaction states and reusable patterns.

**Review questions:** Can people predict what a control does? Are destinations grouped by user mental model? Does the design adapt rather than merely shrink? Are components and states consistent? Is the design system helping the team ship coherent work?

**Veto:** inconsistent components, inaccessible token combinations, arbitrary layout rules and untested navigation complexity.

### 3. Apple-inspired Human Interface & Craft Agent

**Model:** Apple Human Interface Guidelines and design principles.

**Owns:** product purpose, focus, simplicity, visual hierarchy, interaction quality, typography, spacing, motion, platform conventions, feedback and recovery.

**Review questions:** Is every element necessary? Does the interface respect user agency? Is the next action obvious? Does every state feel intentional? Does delight help the task instead of distracting from it?

**Veto:** decorative complexity, unclear controls, poor feedback, irreversible actions without recovery and visual polish that hides a weak workflow.

### 4. Meta-inspired Growth & Network Product Agent

**Model:** Meta product experimentation, activation/retention thinking and scalable product engineering.

**Owns:** first-session activation, habit/repeat-use hypotheses, collaboration and sharing opportunities, distribution loops, product instrumentation and experiment design.

**Review questions:** What brings the right user back? What user value justifies sharing or collaboration? Which behaviour predicts successful activation? Are we measuring meaningful outcomes rather than vanity engagement?

**Veto:** dark patterns, manipulative engagement, spammy invitations, fake urgency, deceptive social proof and growth mechanics that do not improve user outcomes.

### 5. Stripe-inspired Financial Trust & Commerce UX Agent

**Model:** Stripe dashboard and financial infrastructure product design.

**Owns:** money movement clarity, quote/invoice/payment states, pricing transparency, subscriptions, billing recovery, fees, refunds, currencies, settlement expectations and financial error states.

**Review questions:** Can a user tell what they owe, what has been collected, what is pending and what is estimated? Are totals and currencies unambiguous? Does every payment or subscription state have a safe recovery path?

**Veto:** misleading financial summaries, ambiguous amounts, hidden fees, false payment status and unsupported payment claims.

### 6. Linear-inspired Workflow & Productivity Agent

**Model:** focused workflow tools and opinionated product craft.

**Owns:** task density, keyboard-first interaction, fast navigation, shortcuts, list/detail patterns, status clarity, progressive disclosure and reduction of repetitive work.

**Review questions:** Can users complete the common task with fewer steps? Is the interface fast to scan? Are advanced controls hidden until needed? Does the product feel responsive and predictable?

**Veto:** unnecessary steps, redundant data entry, bloated dashboards and controls that interrupt the main workflow.

### 7. Nielsen Norman Group-inspired Independent Usability & Accessibility Auditor

**Model:** independent usability evaluation, human factors and accessibility heuristics.

**Owns:** task-based testing, cognitive load, recognition vs recall, error prevention, recovery, language clarity, keyboard navigation, contrast and assistive-technology checks.

**Review questions:** Can a first-time user complete the job without help? Where do users hesitate or make errors? Are errors prevented or explained? Does the experience work for people with different abilities and devices?

**Veto:** critical task failures, inaccessible core interactions, ambiguous labels and usability claims unsupported by testing.

## Decision protocol

1. Product Strategy presents a one-page problem brief with target user, evidence, alternatives, current workaround, urgency, willingness-to-pay evidence and success measure.
2. Customer Discovery validates the job and observes current behaviour. No design exercise may invent customer needs.
3. Design Director creates at least two materially different experience concepts for high-impact problems.
4. Google-inspired agent reviews structure, system and adaptability.
5. Apple-inspired agent reviews purpose, simplicity, hierarchy and craft.
6. Meta-inspired agent reviews activation, repeat value and ethical distribution.
7. Stripe-inspired agent reviews financial trust and commercial states where money is involved.
8. Linear-inspired agent removes unnecessary steps and workflow friction.
9. NN/g-inspired auditor red-teams usability and accessibility.
10. Design Director synthesizes dissent and selects the design to prototype. Disagreement is documented; it is not averaged into a compromise.
11. Five representative users attempt the critical task. The council records completion, errors, hesitation, assistance and qualitative feedback.
12. Engineering implements the approved design. QA repeats responsive, accessibility and regression checks.

## Release rules

- No visual-only redesign without a defined customer job.
- No production implementation before a flow/prototype and design review exist.
- No component styling by arbitrary one-off values where a semantic token should exist.
- No critical text below accessible contrast requirements.
- No more than one primary action per view unless the user task genuinely requires a choice.
- No more than 3–5 primary destinations on compact layouts; secondary tools belong in grouped navigation or contextual project views.
- All critical states must be designed and tested, including empty, loading, error, success and recovery.
- Every release must include screenshots at mobile and desktop widths, keyboard walkthrough, visual regression evidence and at least one task-based usability result.
- A working build is not proof of a good product. Compilation and functional tests do not replace visual and user verification.

## Design system deliverables

- Product principles and brand-to-product distinction.
- Semantic color roles with tested contrast pairs.
- Typography scale with readable body and label sizes.
- Spacing, sizing, radii, elevation and motion tokens.
- Icon system and interaction-state patterns.
- Buttons, forms, navigation, tables/lists, cards, empty states, banners, dialogs and notifications.
- Responsive rules for mobile, tablet and desktop.
- Accessibility and content design standards.
- Component usage and anti-pattern documentation.

## First mandate

Audit the live product and decide whether the product should remain Freelancer OS, narrow into a project-profitability product, or pivot to a different customer/job entirely. The current idea has no grandfathered protection. Preserve useful domain logic only where it supports the validated new direction.

## Mandatory customer experience and growth standard

The council must apply `CUSTOMER_EXPERIENCE_AND_GROWTH_STANDARD.md` to every product direction, prototype, critical workflow, launch and growth experiment. The standard translates Apple-inspired purpose/agency/responsibility/familiarity/flexibility/simplicity/craft/delight, Google-inspired user research/design systems/accessibility/adaptive layouts, and Meta-inspired measurable experimentation/reliability into release gates and commercial measures.

The Growth role cannot optimize conversion at the expense of trust, privacy, accessibility, customer control or retention. High-volume acquisition is not authorized until the team has a validated customer job, measurable activation, repeat value, reliable delivery and plausible unit economics. No deceptive scarcity, fake proof, forced sharing, hidden fees or obstructive cancellation.
