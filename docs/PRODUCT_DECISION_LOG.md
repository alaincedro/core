# Core — Product Decision Log

**Last updated:** 10 December 2026 — evening update
**Decision owner:** Product Strategy & General Management Lead; COO maintains the register
**Scope:** Product and market decisions within the agreed mission and operating limits.

This is an AI-assisted decision record, not evidence of human customer interviews or paid usage. Every assumption remains open to revision when better evidence arrives.

## Active decisions

| ID | Decision | Rationale and evidence | Confidence | Revisit trigger |
|---|---|---|---|---|
| D-011 | Adopt the 14-position integrated AI-assisted leadership model, including CBO and COO; upgrade Finance to Finance, Commercial Strategy & BI. | The project needs explicit brand ownership and cross-functional execution coordination. Roles are responsibilities, not human hires. | High | Revisit role boundaries if delivery shows duplicated ownership or coordination overhead. |
| D-012 | Keep the RWF 10,000 starting-capital ceiling as a hard constraint; default incremental spend is zero. | The business must validate demand using existing assets, free tools and organic channels before taking on cost. | High | Only a verified funding source and explicit Founder approval can change the cap. |
| D-013 | Treat USD 1 million in 30 days as an aspirational challenge, never as the base-case forecast. | At USD 19 per purchase it requires about 52,632 purchases; at USD 99, about 10,102; at USD 499, about 2,005, before costs. No paying customer base is validated. | High | Reassess only with credible distribution, conversion, price and collection evidence. |
| D-014 | Keep Paddle as the first subscription-provider candidate pending adult-owner review; do not build a Stripe-dependent Rwanda launch. | Paddle's unsupported-country list does not include Rwanda; Stripe's current supported-country list excludes Rwanda. Paddle eligibility and payout destination still require provider review. | Medium | Actual merchant approval, payout confirmation, fee schedule or provider-policy change. |
| D-015 | Do not adopt Lemon Squeezy for a new launch dependency. | Its official documentation says it has stopped accepting new sign-ups and will stop processing transactions on 31 March 2027. | High | Only reconsider if official provider policy materially changes. |
| D-016 | Establish a specialist Product Design Council chaired by the Design Director, with Google-, Apple-, Meta-, Stripe-, Linear- and NN/g-inspired review roles. | Product quality needs independent research, systems, craft, growth, financial trust and usability review. These are AI-assisted roles, not actual company employees. | High | Revisit membership if review becomes duplicative or misses an essential discipline. |
| D-017 | Treat the current Core product idea, audience, name and feature set as provisional; permit a full pivot or abandonment. | The production audit found a generic feature-led promise, nine peer navigation destinations, weak first-use guidance and a buried differentiating workflow. No customer-validated winner exists yet. | High | Product Strategy decision after customer interviews, observed workflows and concept tests. |
| D-018 | Freeze speculative feature expansion and final rebranding until product direction and first-use journey are validated. | Additional features or visual polish could compound a weak product strategy. The team should prototype and test before implementation. | High | Lift freeze after the product wedge and experience pass evidence gates. |

| ID | Decision | Rationale and evidence | Confidence | Revisit trigger |
|---|---|---|---|---|
| D-001 | Keep project-based independent creative and digital-service professionals as the first test segment, not a permanent niche. | Existing research indicates a strong workflow fit around pricing, scope changes, time and late payments. Competitors are strong and actual Core customer discovery has not yet been completed. | Medium-low | 15–20 qualified interviews, 5 observed workflows, paid-pilot conversion and early retention. Compare alternative niches before committing further. |
| D-002 | Position the product around the Profit-First Project Loop, not generic all-in-one freelancer administration. | Basic CRM, tasks, proposals and invoices are already widely available. The product's opportunity is to connect the original quote, approved changes, actual effort, direct costs and project contribution. | Medium | User research shows a more urgent and monetisable repeated job in another workflow. |
| D-003 | Build time tracking with a project budget and cost snapshot. | A timer alone is commodity functionality; linking time to the quoted budget and saving the hourly cost rate at session start makes historical project estimates more explainable. | Medium | Usability tests show timer friction, inaccurate capture or low repeat use. |
| D-004 | Use an internal scope-change register with an explicit client-approval evidence reference. | Additional work needs a visible record and should not silently alter the original agreement. The reference is evidence tracking only, not an e-signature or client-facing approval. | Medium | Discovery indicates that clients require a shareable approval flow or formal contract integration before paying. |
| D-005 | Approved scope changes increase project value, time budget and invoice line items. | The original project fee should remain distinguishable from approved additions. This keeps project economics and invoice totals aligned. | Medium | Financial testing reveals reconciliation or tax-document requirements that need a different model. |
| D-006 | New time sessions save the loaded hourly cost rate at start. | Editing the pricing profile should not rewrite the cost of newly recorded historical work. Legacy sessions without a snapshot fall back to the current profile. | High | Customer testing or accounting review requires a more granular cost model. |
| D-007 | Offer 34 currency display choices but retain one currency per workspace until FX handling is safe. | Adding currency codes is useful for international users; adding mixed-currency totals without reliable conversion would create misleading financial reports. | High | Verified FX provider, per-project currency data model, rounding rules and reconciliation tests are ready. |
| D-010 | Keep new email account registration closed; do not silently create accounts from sign-in requests. | Historical decision, superseded by D-022 after the product owner explicitly selected public, email-verified registration. | Superseded | See D-022. |
| D-008 | Keep the product free/local-first and do not activate recurring billing yet. | Public email registration is now available when D1 and email verification are configured; authenticated cloud workspace sync is available to verified accounts and organizations; paid billing remains disabled pending merchant approval and tested checkout. | High | Authorized adult owner completes merchant onboarding; sandbox and live checkout, support and paid-pilot gates pass. |
| D-009 | Treat the current profitability number as estimated project contribution, not accounting profit. | The model uses a loaded labour-rate estimate and linked direct expenses; it does not include all taxes, transaction fees, accruals or accounting adjustments. | High | A reviewed accounting model and jurisdiction-specific rules are implemented. |

## Delegated decision rights

- The COO owns the integrated roadmap, task coordination, deadlines, dependencies and this decision register; the COO does not override specialist authority.
- The CBO owns the company identity system; Product Design owns product usability and interface decisions.
- Finance owns financial modelling and commercial intelligence; it does not own cross-team coordination.
- The Founder retains final authority over mission, ownership, material spending, legal commitments and exceptional risk.

- Product Strategy may narrow, expand or replace the target niche within the product mission and approved operating limits.
- Market Research can trigger a niche review and reject unsupported market claims.
- Customer Discovery owns research quality and can reject conclusions based on compliments rather than behaviour.
- Product Management owns prioritisation and monetisation experiments.
- Design and Engineering own their implementation decisions within the agreed outcomes.
- QA/Security can block unsafe, privacy-invasive or data-integrity-breaking releases.
- Finance can block structurally loss-making pricing or commitments.
- The Founder retains decisions involving mission changes, ownership, legal commitments, material spending or exceptional risk.

## Decision protocol

1. State the customer problem and the current assumption.
2. Gather primary evidence and grade its confidence.
3. Compare the best alternatives, including doing nothing.
4. Define the smallest useful test and a pass/fail threshold.
5. Assign one accountable lead and a timebox.
6. Record the decision, dissent and trade-offs.
7. Ship only after QA/Security release gates pass.
8. Measure real usage and outcomes; keep, improve, reverse or remove.

Do not reopen a settled decision without new evidence. Do not treat sunk cost, founder preference, competitor feature count or AI-generated confidence as market validation.

| D-019 | Expanded the product-direction shortlist to include a genuinely unrelated rental-property inspection/reporting workflow; retain “not yet” as the decision. | Preliminary weighted desk-research screen ties niche creative quote-to-cash and rental inspection records at 3.35/5, both low confidence. Specialist competitors already exist in both categories; no primary customer validation or willingness-to-pay evidence exists. | Low | 15–20 consent-based interviews, at least five observed workflows, repeated costly problem, existing workaround/spend and pilot intent. |

| D-020 | Adopted a mandatory customer-experience and sustainable-growth standard across product strategy, design, engineering, QA, marketing and sales. | Apple HIG principles translated into experience quality; Google user research, design systems, accessibility and adaptive layouts; Meta public experimentation, measurement and reliability practices. Includes funnel definitions, experiment guardrails and scale criteria. | High for adopting the standard; low for any future conversion/retention impact until tested. | Apply to the selected product direction; test five representative users on critical tasks; instrument funnel and cohort baselines; scale only when retention, reliability, trust and unit economics are acceptable. |


| D-021 | Adopt Client Revenue & Delivery OS as the next strategic direction and make My Day the operational command center. | The existing product already contains client, project, task, scope, time and money records. Connecting them into a daily action queue is a more coherent user outcome than presenting a generic toolkit. This is a strategic product hypothesis, not validated demand or product-market fit. | Medium for product coherence; low for market demand until primary discovery. | 15–20 interviews, five observed workflows, five unassisted usability tests, repeated weekly use and credible pilot intent. Reverse or narrow if evidence fails. |


| D-022 | Replace invitation-required account creation with public, email-verified registration. | Lower signup friction and let individuals and organizations start Core without waiting for an owner-issued invitation. Verification remains mandatory; registration fails closed when email delivery is unavailable. Optional account invitations remain available for controlled enrollment. | Medium for reduced signup friction; low for conversion and retention until measured. | Verify email deliverability, signup completion, abuse/rate limits, account isolation and activation with real users. Reverse or tighten if abuse or reliability costs exceed the acquisition benefit. |
| D-023 | Add a first-class itemized quotation workflow alongside project proposals. | Many service providers need to price multiple products/services with quantities, unit prices, discounts and tax before turning accepted work into projects. | Medium for workflow completeness; low for demand until customer testing. | Test five real quotation workflows, verify calculations and document rendering, then validate repeat use and willingness to pay. |

## 13 December 2026 — Free/Pro entitlement safety decision

| ID | Decision | Rationale and evidence | Confidence | Revisit trigger |
|---|---|---|---|---|
| D-023 | Keep all currently shipped CORE capabilities, including verified cloud workspace synchronization, available on Free until a customer-validated and server-enforced Free/Pro boundary is approved. Do not invent plan quotas from competitor pricing pages. | The current workspace API supports cloud access for verified non-demo accounts. Pro candidate benefits (more operating capacity, expanded reporting and assisted workflows) are not yet specific enough to sell or enforce. Removing existing functionality or inventing quotas would create customer harm and unsupported commercial claims. The interim policy is recorded in docs/product/FREE_PRO_ENTITLEMENT_READINESS.md. | High for the interim protection; low for final packaging | Customer interviews, observed workflows, actual usage/cost evidence, defined Pro capabilities, safe downgrade/export behavior and complete server-side enforcement. |
