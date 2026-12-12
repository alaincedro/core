# Core — Product Strategy: Client Revenue & Delivery OS

**Decision date:** 10 December 2026  
**Status:** Approved strategic direction for the next validation and product iteration; market fit is not validated.  
**Brand:** Existing identity remains locked.  
**Initial audience hypothesis:** Independent creative service professionals who manage direct client work.

## The product's job

Core helps an independent service business keep client work moving from first contact to final collection. It should make the next important business action obvious, then keep the related client, project, delivery and money records connected.

**Positioning:** The daily operating system for getting client work done and getting paid.

**Promise:** Never lose track of a client, a commitment, a deadline or money you've earned.

**Core line:** Open Core. Know what matters today. Move your business forward.

This is a product hypothesis, not a claim that the product currently automates every part of this promise.

## Platform scope

The product owner's broader requirement is that Core become a general B2B SaaS platform usable by an individual, project, business, team or organization in any industry. The Client Revenue & Delivery workflow is an initial product wedge to validate, not a restriction on the platform's architecture or long-term audience.

Keep core concepts configurable and reusable. Avoid hard-coding creative-industry assumptions into organization, customer, project, task, document, permission, reporting or billing foundations. At the same time, do not claim universal product-market fit: validate the first market segment through real workflows and buying evidence.

## Who we serve first

Start with direct-client, project-based creative service professionals:

- Photographers and videographers
- Independent filmmakers and content producers
- Graphic and brand designers
- Website developers
- Independent marketing and creative consultants

Do not target every freelancer, agency, contractor, creator and small business at once. The initial niche is a test segment selected for workflow fit and practical access, not a validated market winner.

## The daily habit: My Day

My Day is the product's home and operational command center. On opening the workspace, users should immediately understand:

1. Which commitments are overdue or due today?
2. Which client approvals or scope decisions are blocking work?
3. Which project deadlines are approaching?
4. Which outstanding balances need a follow-up?
5. What is the most useful next action?

The queue must be generated from actual workspace records, explain why an item appears, link to the relevant workflow and let the user complete a task where safe. Never fabricate urgency, risk scores, revenue forecasts or client activity. When records are empty, guide the user to one meaningful first action rather than showing meaningless zero-state charts.

The first implementation is local-first and evaluates records when the workspace is open. It does not promise background monitoring, push notifications, email sending or cross-device sync unless those capabilities are separately enabled and verified.

## Connected operating loop

The long-term product has six connected engines sharing the same client and project records:

1. **Opportunities:** capture enquiries and prospects; schedule and track follow-ups.
2. **Client relationships:** one reliable history of client details, work, decisions and communication notes.
3. **Quotes and proposals:** turn a brief into a priced offer and convert accepted work into a project without re-entering details.
4. **Project delivery:** manage scope, tasks, deadlines, time, revisions and change requests.
5. **Money:** understand quoted value, approved additions, invoices, recorded payments and outstanding balances.
6. **Daily intelligence:** surface the next useful action based on the above records, with a clear explanation.

The differentiator is not the existence of six feature areas. It is the continuity between them: an opportunity becomes a proposal, then a project, then a delivery record and a collection workflow, without duplicate entry.

## Daily user loop

**Capture → Move forward → Deliver → Collect → Learn**

- Capture a new enquiry, client commitment or project detail once.
- Move a real opportunity forward with a follow-up or proposal.
- Deliver against the agreed scope and deadline.
- Record invoices and payments accurately; follow up on balances.
- Learn from actual time, costs, changes and project contribution before quoting again.

## Product principles

- Action before analytics: show the next useful action, not a dashboard of vanity metrics.
- Connected records: one client/project source of truth; avoid repeated data entry.
- Explain every alert: show the underlying due date, amount, status or record.
- User control: users can edit, snooze or dismiss recommendations where appropriate and export their data.
- Trust over lock-in: make the product useful enough to return to; never obstruct export or cancellation.
- Honest automation: AI may draft, summarize or recommend, but consequential client communication and financial actions require user review and approval.
- Calm focus: keep the locked Core identity and reduce clutter rather than adding more visual noise.
- Local-first honesty: label local storage, cloud sync and notification capabilities accurately.

## Build sequence

### Now — Daily command center

- Build My Day from existing tasks, project deadlines, proposed scope changes and outstanding balances.
- Explain each priority and link to its source record.
- Support direct task completion and clear empty states.
- Improve the task and project workflows only where they prevent the daily loop from working.
- Preserve local backup/restore and data validation.

### Next — Client and opportunity continuity

- Add a lightweight enquiry/opportunity record and explicit follow-up date/status.
- Connect prospects to existing clients and proposals without duplicate records.
- Add client timeline/activity notes with clear timestamps and user control.
- Validate that users return to work the queue and update follow-ups.

### Then — Quote-to-delivery-to-collection

- Make proposal acceptance/conversion into a project seamless, without claiming e-signature where none exists.
- Connect project scope, approved changes, tasks, time, costs and invoice status.
- Make invoice and payment state clear; payment records remain manual unless a real processor integration is implemented.

### Later — Assisted intelligence

- Draft context-aware follow-up messages for user review.
- Summarize project status and identify missing information.
- Recommend priorities using explainable rules first; introduce AI only where it improves task completion.
- Consider workload, profitability and revenue insights only when source records are complete enough.

## What we will not build now

- A generic AI chatbot as the product's main experience.
- A full accounting or tax filing system.
- A marketplace, social network or forced referral loop.
- Team collaboration, payroll or enterprise administration before the solo workflow is proven.
- Automatic background reminders without a reliable, consented notification architecture.
- Payment processing claims based on manually recorded payment entries.
- Speculative feature parity with large CRM competitors.

## Validation plan and kill criteria

The direction remains a hypothesis until real customers demonstrate repeated use and willingness to change their workflow.

Required discovery:

- 15–20 consent-based interviews with qualified creative-service professionals.
- At least five observed real workflows, not only opinions about mockups.
- Evidence of recurring lost follow-ups, missed commitments, delivery friction or delayed collection.
- Document current tools, workarounds, time/cost of the problem, existing spend and who decides to buy.
- Test the daily command center with at least five target users; measure whether they can identify and complete the next action without coaching.

**Keep** if the same urgent job recurs, users act on My Day repeatedly, and the product replaces a meaningful workaround.  
**Narrow** if one profession or one workflow clearly dominates.  
**Pivot** if another segment has stronger observed pain, buyer access and pilot intent.  
**Stop** if users like the concept but do not return, do not change behaviour, or will not pay for the solved problem.

Do not claim product-market fit, traction, retention, customer outcomes or willingness to pay until evidence exists.

## Success measures

Primary early measure: **weekly active workdays per activated workspace**, paired with a quality check that users complete a meaningful action—not merely open the app.

Supporting measures:

- Time to first meaningful action
- Percentage of users who create a real client/project record
- Percentage who resolve or update a surfaced priority
- Weekly repeat use by cohort
- Follow-up and deadline completion rate
- Outstanding balance follow-up rate
- User-reported time saved and reduced missed commitments
- Support burden, data loss/errors, export success and reliability

Paid conversion and revenue are downstream measures. Do not optimize signups or time-in-app at the expense of actual work outcomes.

## Commercial model hypothesis

- **Free:** useful solo workspace with a clear path to the first outcome.
- **Pro:** additional capacity, reporting and assisted workflows that deliver measurable value beyond the useful Free workspace. Exact capabilities, usage limits and price must be validated with buyers and enforced server-side before sale.
- **Enterprise:** a future package for growing teams that need coordinated workspaces, administration and role-aware operating controls. It remains unavailable until those capabilities and commitments are implemented and validated.
- **Business:** a future package for established organizations with broader operational, reporting, integration and onboarding requirements. It remains unavailable until the scope and delivery model are implemented and validated.

Pricing, free limits and paid packaging require willingness-to-pay tests. Subscription billing remains blocked by existing account, legal, merchant and payment-readiness gates.
