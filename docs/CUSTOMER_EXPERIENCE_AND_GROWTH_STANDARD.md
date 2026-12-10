# Customer Experience and Sustainable Growth Standard

**Effective:** 10 December 2026  
**Owners:** Product Strategy, Design Director, CMO, Sales & Customer Success, CTO and QA/Security  
**Status:** Mandatory operating standard for product direction, prototypes, launch and growth experiments

## 1. Mission

Build a product that customers understand quickly, trust with important work, return to because it reliably helps them, and recommend because the outcome is worth sharing. Growth must come from customer value and reliable delivery, not pressure, confusion or inflated claims.

This standard uses publicly documented principles associated with Apple Human Interface Guidelines, Google Material Design and user-centred design guidance, and Meta's public engineering and experimentation practices. It is an internal synthesis, not an official certification, endorsement or representation of those organizations.

## 2. The three operating disciplines

### Apple-inspired: exceptional end-to-end experience

- **Purpose:** every screen and feature must serve a proven customer job. Remove anything that does not help the job.
- **Agency:** customers stay in control. They can skip guidance, undo or recover from mistakes, understand system state and choose how to work.
- **Responsibility:** be transparent about data, privacy, price, payment state, limitations and consequences. Collect only what is needed.
- **Familiarity:** use recognizable patterns and consistent behaviour. Do not invent interactions where established conventions work.
- **Flexibility:** support different devices, abilities, input methods, connectivity conditions and working contexts.
- **Simplicity:** reduce steps and cognitive load. Simplicity means exactly enough context, not hiding useful capability.
- **Craft:** precise copy, typography, spacing, responsiveness, loading, empty, error and success states. No dead controls or rough critical paths.
- **Delight:** create confidence and satisfaction through a complete, thoughtful experience, not decorative effects that interrupt work.

### Google-inspired: user understanding, systems and accessibility

- Start with a specific target user, a defined problem and a real context of use. Do not design for an abstract persona.
- Talk to users early and repeatedly. Observe real workflows; do not rely on internal opinion or hypothetical feature requests.
- Use a coherent design system: semantic color roles, typography scale, spacing, component states and interaction patterns. Avoid one-off styling.
- Design responsively and adapt navigation to screen size. Do not shrink a desktop interface and call it mobile-ready.
- Make accessibility a release requirement: semantic structure, keyboard operation, screen-reader labels, visible focus, readable text, contrast, touch target size and zoom/reflow.
- Use plain language, descriptive labels and consistent hierarchy. Never communicate meaning through color alone.

### Meta-inspired: measurable learning and reliable growth

- Form a customer-outcome hypothesis before each material change.
- Define one primary success metric and guardrail metrics before testing.
- Test with a small, appropriate audience before broad rollout. Compare variants fairly and avoid interpreting noise as proof.
- Ship in small increments, monitor outcomes and reliability, and roll back when guardrails regress.
- Instrument the whole customer journey, not just page views: discovery, qualified visit, first value, activation, repeat value, referral and paid conversion where legally and operationally enabled.
- Treat performance and reliability as part of user experience. Define service indicators and objectives for critical flows; monitor failures and latency.

## 3. The customer journey standard

Every future product must deliberately design and test these stages:

1. **Discovery:** the right person recognizes their problem in a clear, specific promise. The page states who it is for, what outcome it creates, how it works and what it does not do.
2. **Evaluation:** real screenshots or a working demo, transparent plan and feature comparison, clear limitations, privacy information and credible proof. Never use fabricated testimonials, fake counters or unverified claims.
3. **First use:** a new customer reaches one meaningful result as quickly as the task safely allows. Provide a useful sample or guided path where it reduces risk; make it easy to skip and reset.
4. **Activation:** define an observable event that proves the customer completed the core job—not merely registered, opened a page or clicked a button.
5. **Repeat value:** show the next useful action at the moment it matters. Preserve context, reduce duplicate entry and make records easy to retrieve.
6. **Trust and support:** provide understandable status, help, data export, recovery, cancellation and complaint routes. Never disguise a manual record as a completed external transaction.
7. **Advocacy:** ask for a referral or review only after a real value moment. Make sharing optional and disclose incentives.

## 4. Product experience release gates

A critical workflow cannot ship unless it passes all of the following:

- **Comprehension:** target users can explain what the product does, who it is for and what happens next.
- **Task completion:** at least five representative target users complete the key task without coaching in a moderated usability test. Record completion, time, errors, hesitation and assistance.
- **Accessibility:** keyboard-only and screen-reader spot checks; visible focus; semantic headings and controls; 4.5:1 contrast for normal text and 3:1 for large text and essential non-text UI; zoom/reflow; touch targets sized for the platform and context.
- **Responsive quality:** test compact mobile, tablet and desktop widths; no horizontal page overflow, clipped controls or lost functionality.
- **State completeness:** loading, empty, validation, success, partial success, offline, failure, retry and destructive-confirmation states are designed and tested.
- **Data safety:** save, export, restore, deletion and recovery paths are tested. No silent data loss or ambiguous sync state.
- **Trust:** prices, renewals, limitations, payment status, privacy and cancellation language match actual implementation.
- **Performance and reliability:** define budgets and SLOs for the critical path; test on realistic network and device conditions; monitor production errors.
- **Rollback:** every material release has an owner, monitoring window and rollback path.

## 5. Sustainable sales system

High sales volume is an outcome of a repeatable system, not a design style or a promise. Do not scale paid acquisition until the product demonstrates a repeatable value moment, credible conversion and acceptable retention.

### Funnel definitions

- **Reach:** relevant people exposed to the offer.
- **Qualified visit:** a visitor in the target segment who reaches the product explanation or demo.
- **Evaluation:** a qualified visitor tries the demo, sample or product.
- **Activation:** the visitor completes the defined core job.
- **Paid conversion:** an eligible buyer completes a real, verified purchase after all merchant and legal gates are satisfied.
- **Retained customer:** a paying customer returns and completes the core job in the next relevant usage period.
- **Referral:** an activated customer voluntarily introduces another qualified prospect.

Track counts and conversion rates between stages, segment, acquisition source, device, geography where appropriate, and cohort. Keep definitions stable. Do not combine signups, trials, checkout starts and collected revenue into one success number.

### Growth loop

Useful outcome → customer confidence → repeat use → optional sharing/referral → qualified new users → more observed learning → better product. The loop is only healthy if retention and customer outcomes remain strong. Do not add spam invitations, contact scraping, forced sharing or manipulative notification patterns.

### Acquisition experiments

- Start with one clearly defined audience and one channel at a time.
- Use customer language from interviews; make the promise concrete and verifiable.
- Prefer organic distribution, partnerships, educational content, communities and direct permission-based outreach while capital is constrained.
- Use a dedicated landing page and one clear next step per campaign.
- Record source attribution without collecting unnecessary personal data.
- Compare qualified activation and retained value, not impressions or raw clicks alone.
- Paid acquisition requires proven unit economics, approved budget, compliant targeting and an explicit stop-loss.

### Commercial measures

Report by cohort and channel: qualified acquisition cost, activation rate, time-to-value, paid conversion, collected revenue, refunds, chargebacks, gross margin, support burden, retention, churn, referral rate and customer-reported outcome. Calculate customer acquisition cost using actual attributable costs; calculate lifetime value only after enough observed retention data. Do not forecast scale from an unvalidated spreadsheet.

## 6. Experimentation protocol

Every experiment must have:

- a written customer problem and evidence grade;
- a falsifiable hypothesis;
- a defined audience and exposure method;
- one primary metric and guardrails (quality, accessibility, privacy, complaints, refunds, reliability and retention);
- a baseline and measurement window;
- a sample-size or qualitative stopping rationale;
- a pre-agreed decision rule: ship, iterate, revert or stop;
- a named owner and an experiment record.

Do not run tests that hide prices, make cancellation harder, manufacture scarcity, mislead customers, exploit sensitive data or degrade accessibility for a conversion lift. A statistically or commercially positive result cannot override trust and safety guardrails.

## 7. Roles and vetoes

- **Product Strategy:** owns target customer, problem, product promise and prioritization.
- **Design Director and council:** own task flows, design system and usability quality; can block critical usability/accessibility defects.
- **Google-inspired Design Systems role:** owns semantic tokens, consistency, responsive patterns and accessibility design review.
- **Apple-inspired Craft role:** owns interaction clarity, visual hierarchy, feedback, recovery and detail quality.
- **Meta-inspired Growth role:** owns experiment design, funnel instrumentation, cohort analysis and growth-loop hypotheses; cannot override trust guardrails.
- **Stripe-inspired Trust role:** audits pricing, checkout, billing, refunds and money-state accuracy; cannot imply a payment or entitlement exists before verified confirmation.
- **Linear-inspired Workflow role:** reduces friction, unnecessary steps and navigation complexity.
- **NN/g-inspired Usability Auditor:** independently challenges task success, cognitive load, error prevention and accessibility.
- **CTO/Engineering:** owns architecture, performance, reliability and instrumentation implementation.
- **QA/Security:** independently verifies release gates and can block unsafe or unreliable releases.
- **CMO and Sales/Customer Success:** own qualified acquisition, onboarding, customer feedback and retention evidence.
- **Finance:** validates unit economics, cash timing and approved spend.

These are AI-assisted role personas informed by public materials, not employees, agents or representatives of the named companies.

## 8. Current Freelancer OS application

Until product discovery selects a direction:

- Keep the current product as a candidate, not the assumed winner.
- Do not build a new onboarding flow, redesign the entire workspace or add growth features before the customer problem is validated.
- Preserve the local-first/no-signup value where it remains appropriate; do not introduce forced registration merely to inflate a funnel metric.
- Explain clearly that local records live in the browser and require backup/export for portability; never imply cloud sync if it is disabled.
- Distinguish manual payment records from external payments processed by a provider.
- Keep billing disabled until merchant eligibility, adult-owner approvals, provider credentials, legal review and end-to-end tests are complete.
- Once the winning job is known, define the activation event and instrument the funnel before scaling acquisition.

## 9. First scorecard

No current baseline is asserted. Establish it after the product direction and event definitions are approved.

| Area          | Metric                                            | Release/scale question                          |
| ------------- | ------------------------------------------------- | ----------------------------------------------- |
| Clarity       | Target-user comprehension                         | Can people correctly explain the promise?       |
| Usability     | Unassisted critical-task completion               | Can people complete the job without coaching?   |
| Time-to-value | Median time to first successful outcome           | How quickly does a new user get value?          |
| Activation    | Core-job completion rate                          | Are visitors reaching actual value?             |
| Retention     | Repeat core-job completion by cohort              | Is the problem recurring and product useful?    |
| Conversion    | Paid conversion from qualified activated users    | Does value translate into purchase behaviour?   |
| Economics     | CAC, gross margin, payback and refunds            | Can growth be funded sustainably?               |
| Advocacy      | Qualified referrals and review sentiment          | Would satisfied users voluntarily recommend it? |
| Trust         | Complaints, data-loss incidents, billing disputes | Are growth changes damaging customer trust?     |
| Reliability   | Critical-flow success, latency and error rate     | Does the product work consistently?             |

**Scale rule:** increase distribution only when activation, retention, reliability, support burden and unit economics are acceptable for the chosen customer segment. Otherwise fix the product or channel before increasing volume.

## 10. Public reference basis

- Apple Human Interface Guidelines — design principles: https://developer.apple.com/design/human-interface-guidelines/design-principles
- Apple UI design dos and don'ts: https://developer.apple.com/design/tips/
- Google Android adaptive layout and navigation patterns: https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns
- Google Material 3 foundations: https://m3.material.io/foundations
- Google guidance on identifying user needs and behaviours: https://developers.google.com/natively-adaptive-interfaces/design/identify-user-needs
- Google accessibility guidance: https://developers.google.com/style/accessibility
- Meta Engineering — building and testing at Facebook: https://engineering.fb.com/2012/08/08/uncategorized/building-and-testing-at-facebook/
- Meta Engineering — SLOs and reliability: https://engineering.fb.com/2021/12/13/production-engineering/slick/
- Meta and Bain — experimentation and return on conversations: https://about.fb.com/wp-content/uploads/2024/05/Win-With-Conversations-Report_2024.pdf
