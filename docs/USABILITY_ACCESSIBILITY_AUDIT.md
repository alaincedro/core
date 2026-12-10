# Freelancer OS — Usability and Accessibility Quality Gate

**Review date:** 10 December 2026  
**Review type:** Source-level workflow and interface audit, plus targeted fixes.  
**Status:** Partially complete. Static review and code changes are complete for the items below; rendered-browser, assistive-technology and participant testing remain required before this gate can pass.

## 1. Release standard

Every workflow must be understandable, operable and recoverable without relying on colour, pointer-only actions or hidden knowledge. Use WCAG 2.2 AA as the baseline. A release is blocked by a critical task blocker, a serious accessibility defect, data-loss ambiguity, an inaccessible payment/account action or an unlabelled critical control.

## 2. Workflow inventory and review

| Workflow | Main user goal | Source-level review / status | Remaining verification |
| --- | --- | --- | --- |
| Public homepage | Understand the product and enter a workspace | Account-first CTA and product promise reviewed. | Responsive visual review, plain-language comprehension test. |
| Registration and sign-in | Create or access a private account | Email/password labels, passphrase guidance, recovery states and status messages reviewed. | Live email delivery, keyboard and screen-reader test, account isolation test. |
| My Day | Know what needs attention and act | Queue priorities, empty state and task actions reviewed. Empty-state detection now includes client-only, expense-only and time-only workspaces. | Test with realistic mixed records; verify priority order and no misleading counts. |
| Pricing | Set assumptions and produce a quote | Input labels and quote explanation reviewed; currency warning remains visible. | Test numeric edge cases, small screens and comprehension of estimates. |
| Clients | Add and find client records | Placeholder-only fields replaced with visible labels and useful examples; removal actions receive contextual names. | Test required-field errors, duplicate handling and keyboard operation. |
| Projects and payments | Create a project, track delivery and record money received | Required first-step fields and optional details disclosure reviewed; project status control labelled; destructive action contextualized. | Verify project lifecycle, payment arithmetic, record editing and undo/recovery. Payment entries remain manual records, not payment processing. |
| Tasks | Create and complete delivery actions | Task and optional project fields now have visible labels; completion checkbox has a contextual accessible name. | Test sorting, overdue state, keyboard toggling and empty state. |
| Time and profitability | Track work and understand estimated contribution | Project and activity fields are labelled; estimate caveats remain visible. | Test timer persistence, multiple tabs, stop/restart and calculation comprehension. |
| Scope control | Record extra work and approval evidence | Project, title and description controls now have accessible names; approval evidence and limitation copy reviewed. | Test approval/decline flow, required evidence, keyboard access and history clarity. |
| Proposals | Prepare and download a client proposal | Fields have visible labels and preview is connected to input state. | Test empty/incomplete proposal, print layout, long text and download on mobile. |
| Expenses | Record overhead and project costs | Expense name, project and amount now have visible labels; removal action contextualized. | Test totals, linked/unlinked expenses, validation and data recovery. |
| Backup and restore | Export or recover workspace records | Controls and destructive confirmation reviewed; account-specific copy clarified. | Test malformed, oversized and cross-account backups; verify restore is reversible. |
| Mobile navigation | Reach every workspace area on a small screen | More now includes Proposals/Documents, Time & Profit, Pricing, Scope Control and Expenses; hidden destinations mark More as active. | Test 320px width, landscape, browser zoom and touch targets. |
| Billing | Understand subscription and checkout | Existing unconfigured state is explicit. | Adult business-owner merchant eligibility, provider approval, legal review, live checkout and webhook tests remain separate gates. |

## 3. Defects found and corrected in this pass

1. **Mobile navigation omitted important destinations.** The bottom navigation did not expose Documents/Proposals or Money/Time & Profit, and the More screen did not contain links to those areas. Added both destinations to More and made More visibly active while a hidden destination is open.
2. **Some forms relied on placeholders for field names.** Client, task and expense entry fields now have visible labels. Scope-change fields have accessible names. Examples are written as examples, not as substitutes for labels.
3. **Several interface captions were below the chosen type scale.** 10px and 11px route text was normalized to the 12px metadata tier; 13px was normalized to 14px. A semantic typography scale is now defined in the shared stylesheet.
4. **Authenticated workspace copy contradicted the account model.** The footer now distinguishes a private account workspace from a local workspace and explains backup/sign-out behaviour accurately.
5. **The My Day empty state ignored some record types.** Client-only, expense-only, time-only and payment-only workspaces now count as existing records, avoiding a misleading first-project prompt.
6. **Keyboard orientation and status feedback needed improvement.** Added a skip link to workspace content and a polite live region for workspace notices.
7. **Repeated destructive actions needed more context.** Client, project and expense removal controls now expose contextual accessible names; project status has an explicit label.

## 4. Typography system

Use the semantic roles in `app/src/styles.css` and avoid one-off pixel values:

| Role | Size | Typical use |
| --- | --- | --- |
| Display | Fluid 36–48px | Public hero statement only |
| Page title | Fluid 28–36px | Main page heading |
| Section title | 22px | Main workspace section |
| Card title | 18px | Card and panel headings |
| Body | 16px | Main instructions and explanatory copy |
| Supporting | 15px | Secondary paragraphs and descriptions |
| Label | 13px | Form labels and control names |
| Metadata | 12px | Dates, helper details, status metadata |

Dense financial tables may use 12px metadata, but essential instructions, field labels and important status text must not be reduced to microcopy. Avoid using text size alone to convey hierarchy; pair it with weight, spacing and semantic headings.

## 5. Consistent interaction rules

- Every form control has a persistent visible label or a clear accessible name.
- Required fields are identified before submission; optional fields are explicitly marked.
- Keep the first-use path short. Put optional detail under a disclosure, not in the default form.
- Use one primary action per panel; secondary actions should not visually compete.
- Keep action wording consistent: Create, Save, Update, Complete, Approve, Decline, Export, Restore and Delete.
- Confirm destructive actions and explain their scope. Where possible, provide undo or a recovery route.
- Show loading, success, empty and error states. Announce meaningful asynchronous status changes politely.
- Preserve user input after recoverable validation or network errors.
- Use visible focus, semantic headings, logical tab order and minimum 44px primary touch targets.
- At 200% zoom and 320 CSS-pixel width, content must reflow without horizontal scrolling except for genuinely two-dimensional data.

## 6. Required validation before passing the gate

### Automated

- Run Playwright end-to-end tests for registration, sign-in, client creation, project creation, task completion, proposal download, payment recording, expense entry, scope approval, export/restore and sign-out.
- Run axe-core against every route and important state, including open disclosures, validation errors, dialogs/confirmations and mobile navigation.
- Run Lighthouse on the public homepage, account screen and authenticated workspace at desktop and mobile viewport sizes.
- Check console errors, failed requests, page-load performance and route-level errors.

### Manual

- Keyboard-only: complete every workflow without a mouse; verify visible focus, logical order, no traps and access to all controls.
- Screen reader: test at least one desktop screen reader and one mobile screen reader; verify labels, heading order, live messages and button purpose.
- Zoom/reflow: 200% zoom and 320 CSS-pixel viewport; no clipped controls or lost actions.
- Contrast: verify normal text at 4.5:1 and large text at 3:1; do not rely on colour alone for status.
- Reduced motion: verify the interface remains usable when reduced motion is enabled.
- Data safety: test session expiry, account separation, failed saves, restore, deletion confirmation and export.

### Human usability

Run five unassisted task tests with representative independent creative professionals. Give each participant the same realistic brief and observe:

1. Add a client.
2. Create a project with a fee and deadline.
3. Create a proposal for that client/project.
4. Add a task and record time.
5. Record a payment and find the outstanding balance.

Record completion, time, clicks/steps, errors, hesitation, assistance, confidence and post-task comments. Do not call the workflow validated because a founder or developer can complete it.

## 7. Known limitations of this review

The checked-out environment did not contain the app's installed dependencies, and no authenticated browser session or rendered preview was available during this pass. Therefore, no TypeScript/React production build, live browser inspection, axe scan, Lighthouse report, keyboard test or screen-reader test is claimed. The existing core test suite is separate from these UX/accessibility checks. The next release remains blocked until the required rendered and human tests are completed.
