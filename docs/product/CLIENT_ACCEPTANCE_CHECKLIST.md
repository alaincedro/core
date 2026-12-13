# CORE — Product Acceptance Checklist

**Purpose:** Record human browser acceptance for the Guided Setup and Lead Pipeline pilots. Automated CI is necessary but does not replace these checks.

**Release rule:** Do not merge for release or deploy the relevant database migration until required checks are completed by an authorised reviewer. Use a preview environment and synthetic test data only. Never use real customer, payment or confidential records for these checks.

## 1. Guided Setup — PR #116

### Test accounts and setup
- One verified ordinary user with access to a test organisation.
- A second ordinary user who does not belong to that organisation.
- The authorised Black Admin account.
- One empty test workspace and one test workspace containing synthetic clients, leads, projects, tasks, payments, time entries and scope changes.
- A preview database with migration 0021_guided_setup.sql applied through the controlled preview migration process.

### Authentication and isolation
- Signed-out requests cannot read or write Personal Onboarding.
- An ordinary user cannot read or write Platform Setup.
- A user cannot read or write another organisation's Personal Onboarding state by changing the organisation ID.
- The Black Admin experience is available only through the dedicated Black session and verified owner identity.
- Personal answers and decisions remain isolated by user and organisation.

### Adaptive questions and recommendations
- Personal questions branch according to selected goal; Platform Setup branches according to platform focus.
- The migration follow-up appears only when the user says they are moving work from another tool.
- Optional follow-ups can be skipped; essential questions cannot.
- Changing an earlier answer removes no-longer-applicable follow-ups and clears stale recommendation decisions.
- Existing workspace activity changes the follow-up wording and recommendation rationale.
- Recommendations explain relevance, impact and the fact that approval does not apply changes.
- Recommendation navigation opens the intended workspace or Black Admin section.
- No recommendation claims that a feature or setting is already applied when it is not.

### Persistence, decisions and audit history
- Progress survives refresh, sign-out/sign-in and returning to the same organisation.
- Progress for another user or organisation does not appear.
- Approve, reject and defer each create the correct event with actor, timestamp, recommendation key and progress version.
- Reopening answers and saving resets previous decisions transparently; the history retains the earlier events.
- Two tabs editing the same progress produce a clear conflict response; stale data is not silently written over newer data.
- A failed save does not create an audit event without the matching progress update.
- A completed recommendation review is not presented as platform readiness or proof of implementation.

### Accessibility and responsive behaviour
- Complete the entire journey using keyboard only; focus is always visible and the order is logical.
- Radio options, buttons, progress and live status/error messages have usable accessible names and states.
- Screen-reader review confirms question labels, step progress, decision state and recent history are understandable.
- Test narrow mobile widths (320–390 px), tablet and desktop. No clipped controls or unintended page-wide horizontal scrolling.
- Loading, empty, retry, network failure and stale-version states are understandable and recoverable.

### Evidence to record
Record the environment, browser/version, viewport, test role, test organisation, test case, expected result, actual result, pass/fail and evidence link. Any failure blocks acceptance until corrected and retested.

## 2. Lead Pipeline — PR #115

### Data integrity and workflow
- The same leads and values appear in Table and Cards views; switching views does not create, remove or change records.
- Table mode is read-only. Existing lead actions remain available in Cards and continue to use existing permission and validation paths.
- Search finds the expected contact, company, email, owner and stage values; clearing search restores all rows.
- Sorting works in both directions for text, dates and numeric potential values.
- Hiding columns does not change underlying records. The last visible column cannot be hidden.
- Density control changes row spacing and communicates its state accessibly.
- Stage labels remain distinguishable without relying on colour alone.
- Empty workspaces and searches with no matches show different, helpful messages.

### Accessibility, mobile and performance
- Search, view switcher, column controls, sort controls and density control are keyboard accessible.
- Screen readers announce table structure, sortable columns, current sort direction and result count.
- At mobile widths, users can reach the Cards view without horizontal page scrolling; table overflow remains contained within the table surface.
- Test a representative larger synthetic lead dataset and confirm search/sort interactions remain responsive.
- Check long names, long email addresses, missing values, unestimated values and all lead stages.

### Evidence to record
Record the environment, browser/version, viewport, dataset size, test case, expected result, actual result, pass/fail and evidence link. Any critical workflow, accessibility, data-integrity or responsive failure blocks acceptance.

## Release decision

A PR passing CI is not by itself client-ready. Keep each pilot open and unreleased until its browser acceptance evidence is reviewed, all critical issues are resolved, and any required security or production approval is explicitly recorded.
