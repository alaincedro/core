# Freelancer OS — Experience Blueprint (Working Hypothesis)

**Status:** Superseded as the primary product direction on 10 December 2026. Retained as a reference for the project-economics workflow; do not treat its profit-first promise or proposed home hierarchy as current strategy. The active direction is `PRODUCT_STRATEGY_CLIENT_REVENUE_DELIVERY_OS.md`.
**Design owner:** Design Director / Principal Product Designer
**Product decision owner:** Product Strategy & General Management

## Product principle

Do not design a dashboard that displays everything the software can do. Design the shortest path to the customer's most important outcome.

If the fixed-fee project profitability problem is validated, the product should help a project-based independent business answer one question at every stage:

**“Is this project still worth doing, and what should I do next?”**

## Working product promise

“Protect the profit on every project—from the first quote to final delivery.”

This is a testable hypothesis, not final positioning. If research identifies a stronger customer job, replace the promise and the product structure.

## Proposed information architecture

Primary navigation should be limited and organized around user work, not internal feature modules:

1. **Home** — current priorities, projects at risk, upcoming work and one recommended next action.
2. **Projects** — project list and project detail. A project detail contains agreement/scope, deliverables, tasks, time, direct costs, changes, approvals, profitability and invoice status.
3. **Money** — pricing assumptions, project contribution, expenses and collected/outstanding money.
4. **Documents** — proposals, quotes and invoice documents.
5. **More** — clients, settings, backups and secondary tools.

This is a prototype direction only. Validate the groupings and labels with users. On compact screens, use a 3–5 destination primary pattern and put secondary destinations in a clearly labelled More surface.

## First-use path (target: first meaningful result in under five minutes)

1. **Choose a starting point:** create a real project or open a clearly labelled sample project. Sample data must be isolated and never silently saved into the user's real records.
2. **Set a pricing baseline:** choose currency, income target, business costs, realistic billable hours and target margin. Explain each field in plain language and provide safe defaults only when clearly labelled.
3. **Create the project:** name, client, project fee, delivery date, estimated hours, agreed deliverables and included revision allowance.
4. **Show the expected economics:** estimated labour cost, direct-cost allowance if known, contribution estimate and time budget. Explain that this is a management estimate, not accounting profit.
5. **Give the next action:** send/share the proposal, record the agreement, start a timer or schedule the next task. Only show actions that actually work.

Do not force a long setup wizard before a user can explore. Let people skip optional fields, return to setup and start with the task they came to do.

## Home screen hierarchy (if the hypothesis is validated)

- Top: one contextual greeting/summary and a single primary action (“New project”).
- Main: projects that need attention, with clear reason: time budget exceeded, scope change pending, approval missing, overdue task or payment outstanding.
- Secondary: current month collected/outstanding amounts and overall project contribution only when source data is complete enough to be meaningful.
- Lower priority: recent activity, client list shortcuts and settings.

Never invent a risk score, forecast or recommendation without showing the underlying data and confidence. If there is no data, show a guided first-use path, not a grid of empty zero metrics.

## Project detail as the core workspace

The project should become the main unit of work. The user should not have to remember which of nine global sections contains the information for one project.

Proposed project sections:

- **Summary:** agreement, status, deadline, next action and project economics.
- **Scope:** included deliverables, exclusions, revision allowance and change requests.
- **Work:** tasks, time entries and estimated hours vs actual hours.
- **Costs:** direct expenses and loaded labour cost.
- **Money:** project value, payments recorded, outstanding amount and invoice documents.
- **Activity:** dated records of changes, approvals and important updates.

The approval reference is evidence metadata, not a digital signature. UI language must preserve that distinction until a real client approval workflow exists.

## Design language direction

The final brand system is not selected. The interface should feel calm, precise, trustworthy and focused on work—not like a generic neon dashboard.

- Use a restrained palette with semantic roles; reserve the strongest accent for the primary action and meaningful state.
- Use one readable type family or a deliberate heading/body pairing; define display, heading, title, body and label sizes.
- Avoid 10px body copy. Use readable body text, adequate line-height and accessible contrast.
- Use a consistent icon set, not Unicode glyphs as navigation icons.
- Use fewer, better surfaces. Cards should represent meaningful groups, not wrap every piece of text.
- Use tables/lists for dense operational data; use charts only when they answer a real question.
- Motion should explain state changes, not decorate.
- Design for keyboard, touch and assistive technology from the beginning.

## Responsive behaviour

- **Mobile (360–430px):** one-column flow, 3–5 primary destinations, comfortable touch targets, no horizontally scrolling nine-item tab bar, sticky primary action only when useful.
- **Tablet (768–1024px):** collapsible navigation rail or drawer; preserve the project context and avoid cramming desktop columns.
- **Desktop (1280–1440px+):** stable sidebar, readable content width, clear project list/detail hierarchy, no excessive empty canvas or over-dense panels.

## Validation tasks

Test at least five representative users on these tasks:

1. Estimate a fixed-fee project using their real pricing method.
2. Create a project with clear included work and revision limits.
3. Record time and a direct expense against that project.
4. Handle an out-of-scope request and identify what must happen before doing the extra work.
5. Determine whether the project remains economically worthwhile.

Record task completion, time, errors, hesitation, assistance required and user confidence. A successful test means the user completes the task without coaching and correctly explains the resulting numbers and next action.

## Stop conditions

Do not implement this blueprint if customer discovery shows that project profitability is not urgent, customers will not change tools for it, or a different product direction scores materially better. The blueprint is a test instrument, not a commitment to preserve Freelancer OS.
