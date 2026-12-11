# Core — Workspace Information Architecture

**Status:** Product and implementation standard  
**Purpose:** Make Core understandable through the user's work, not through knowledge of software modules.

## 1. Product rule

Core is one connected workspace. A person should be able to complete a common business task by following the next obvious step, without needing training or understanding the internal structure.

Every feature must answer four questions:
1. What is this for?
2. What should I do here?
3. What happens after I do it?
4. Where can I find the result later?

Do not add a module just because a competitor has one. Add a capability when it completes a real workflow or removes a repeated user effort.

## 2. Main navigation

Use a small number of workflow groups. Keep the labels familiar and stable.

| Group | Destination | User's job |
|---|---|---|
| Overview | My Day | Decide what needs attention next |
| Customers | Leads | Track potential business |
| Customers | Clients | Manage customer relationships and records |
| Customers | Documents | Create proposals and quotations; follow decisions |
| Customers | Activity | Review the history of work and decisions |
| Delivery | Projects | Organize commitments, budgets and delivery |
| Delivery | Tasks | Execute work and see ownership |
| Business | Money | Understand pricing, recorded income, costs and project contribution |
| Business | Commerce | Manage products, public storefront, orders and fulfilment |
| Setup | More tools | Access supporting tools and workspace settings |

The desktop sidebar displays these groups. Mobile navigation remains a short, high-frequency set; less frequent destinations remain under More. Do not expose every tool in the primary navigation.

## 3. Canonical business journey

The primary service-business journey is:

**Lead → Client → Proposal or quotation → Accepted → Project → Tasks and milestones → Recorded payments → Completion → Activity and reporting**

Rules:
- Convert or match a lead to a client; do not create duplicate people just because the workflow changes.
- A proposal or quotation belongs to a client and retains its decision history.
- Acceptance creates or links one project, not a second copy of the customer.
- The project is the source of truth for delivery scope, milestones, assigned work, project value and project-linked costs.
- Payment records must reference the correct project or order. A payment record is not proof that money was processed by Core.
- Completion should preserve the record and history; it should not erase it.

The commerce journey is:

**Published product → Storefront → Customer order → Payment confirmation → Fulfilment → Customer history and business reporting**

Rules:
- Product catalogue records are not orders.
- An order stores a snapshot of product name, price and currency at the time the customer requests it.
- When an order email matches a CRM client email, link the order to that existing client record. Workspace owners and admins can add an unmatched order customer to Clients; the order retains its original customer and product snapshots for history.
- Payment status changes only after a verified provider event in an automated checkout integration, or an explicit authorized manual confirmation in the current manual workflow.
- Fulfilment is allowed only after payment confirmation, unless a future workspace policy explicitly supports approved pay-later or free orders.
- Digital files stay private. A public storefront must never expose private object keys or raw storage locations.
- Automatic digital delivery is granted only after verified payment and must use revocable, time-limited access.

## 4. One place for each concept

| Concept | Source of truth | Do not duplicate it in |
|---|---|---|
| Person or company relationship | Client record in the workspace | Project notes, proposal-only contact copies; Commerce orders link to this record when matched |
| Potential sale | Lead | Separate spreadsheet-like pipeline |
| Offer and decision | Proposal / quotation | Project description |
| Delivery commitment | Project | Task title |
| Action | Task | Unstructured notes |
| Actual recorded receipt | Payment record / order payment event | Project's free-text notes |
| Cost | Expense | Pricing calculator |
| Product for sale | Commerce product | Order record |
| Customer purchase | Commerce order | Product catalogue |
| Uploaded product asset | Private object storage metadata | Public product payload |

Keep historical snapshots where needed for audit and price accuracy. A snapshot is not a second editable master record.

## 5. Make the next step obvious

### My Day
My Day is the default landing destination. It should be a record-derived action queue, not a generic dashboard full of decorative metrics.

Each action should:
- explain why it needs attention;
- show the due date or relevant context;
- open the exact record where the action can be completed;
- disappear or update when the source record changes;
- avoid creating duplicate reminders for the same issue.

Prioritize urgent work, overdue tasks, customer follow-ups, proposals awaiting a decision, unpaid project balances and pending commerce orders. Do not invent urgency where no due date or trigger exists.

### Section pages
Every section should have:
- a plain-language title and one-sentence explanation;
- one obvious primary action;
- useful search or filters only when the record volume warrants them;
- a helpful empty state explaining how to create the first record;
- clear status labels with consistent meanings;
- links to the next step in the workflow.

Avoid showing every advanced field at once. Reveal optional settings when the user needs them.

### Creation flows
Use progressive disclosure:
1. Ask only for the minimum information required to save a useful record.
2. Save a draft when a workflow can safely be completed later.
3. Offer sensible defaults without silently making business decisions.
4. Explain what will happen before irreversible actions.
5. Confirm success and link directly to the created record or next step.

### Language
Use the user's language, not internal software terminology. Prefer “Request payment” or “Record payment” where accurate; never label a manual record as “Payment processed.” Prefer “Send proposal” only when the configured delivery method actually sends it; otherwise explain the manual action.

## 6. Cross-workflow connections

Every record should show relevant relationships and offer the next valid action.

- Lead: convert to client, create proposal, record follow-up.
- Client: view a dated activity timeline across linked leads, proposals, projects, tasks, milestones, time entries, scope changes, recorded payments and commerce orders; create a proposal or start a project.
- Proposal: open client, record decision, create or open resulting project.
- Project: open client, manage tasks and milestones, record payment, review costs.
- Task: open its project, see owner and due date, complete or reschedule.
- Product: preview public listing, publish/unpublish, view related orders.
- Order: open product, open its linked client or add the customer to Clients, contact customer, confirm payment, fulfil or cancel.
- Money: trace every figure to the projects, payment records and expenses that produced it.

Do not add cross-links that lead to empty or unrelated destinations.

## 7. Commerce structure

Commerce should be organized into a clear lifecycle rather than one long mixed form:

1. **Products** — drafts, ready-to-publish products, published products and private files.
2. **Storefront** — store identity, public preview, publication status and share link.
3. **Orders** — incoming requests, order details, customer contact and order status.
4. **Payments** — provider connection/readiness, payment events, refunds and reconciliation.
5. **Fulfilment** — digital access or physical delivery and fulfilment status.

Only expose stages that are implemented and operational. Keep future stages visibly unavailable or out of the way; do not make non-functional controls look live.

## 8. Money and trust boundaries

Keep distinct:
- quote / proposal value;
- contracted or accepted value;
- invoiced amount;
- amount recorded as received;
- payment-provider-confirmed amount;
- expenses;
- gross contribution and other derived estimates.

Do not label estimates as actual profit. Do not claim card or mobile-money collection until a merchant account, provider credentials, hosted checkout, signed webhook verification, refunds and reconciliation have passed end-to-end tests.

Provider onboarding, legal acceptance, identity verification and payout verification require the authorized business owner. Keep automated checkout disabled until these gates are satisfied.

## 9. Workspace and role model

- One organization is one separate workspace with its own records and members.
- The active workspace must always be visible and easy to switch.
- A personal workspace and a team workspace must be clearly distinguished.
- Show actions according to the user's role; enforce permissions on the server as well as in the interface.
- Workspace settings, membership, billing and account security belong in Setup, not mixed into daily work.
- Never imply that assigning a task automatically restricts access to every other record.

## 10. Product delivery sequence

Build in layers and keep the existing working client-to-project system intact.

**Layer A — Navigation and orientation**
- Group navigation by workflow.
- Give every page a clear purpose and helpful empty state.
- Keep My Day as the guided entry point.
- Keep global search and a consistent create pattern.

**Layer B — Connected records**
- Extend the existing email-based client matching into stable customer identity across leads, clients, proposals and commerce orders.
- Add relationship panels and reliable record linking.
- Ensure accepted proposals, projects, tasks and payments stay connected.

**Layer C — Commerce lifecycle**
- Separate product management, storefront settings, orders, payment events and fulfilment.
- Add a customer-facing order status and receipt experience.
- Add digital entitlements only after verified payment.

**Layer D — Money and insight**
- Reconcile project payments and commerce orders without double-counting.
- Separate actuals, estimates and outstanding commitments.
- Provide reports that can be traced back to source records.

**Layer E — Extensibility**
- Add industry-specific workflows only as configurable templates over the same core records.
- Add integrations through explicit, permissioned adapters.
- Avoid building a separate mini-CRM, project manager or finance database for every industry.

## 11. Acceptance tests for simplicity

Before calling a workflow complete, test with people who have not been trained on Core. They should be able to:
- add a lead and turn it into a client without duplicate entry;
- create and send or share a proposal, then understand the client's decision;
- turn an accepted proposal into a project and find the next delivery action;
- assign and complete a task;
- record and understand a payment without confusing it with processing;
- publish a product and understand exactly what the storefront can do;
- receive an order, confirm payment correctly and complete fulfilment;
- find any record again through navigation or search.

Target: five representative users should complete the critical tasks without coaching. Record where they hesitate and simplify those points before adding more features.

## 12. Non-goals

Do not turn Core into a collection of disconnected apps, an accounting replacement, a payment processor, a full ERP, or an AI chatbot-first interface. Keep the core workflows fast, understandable, auditable and connected.
