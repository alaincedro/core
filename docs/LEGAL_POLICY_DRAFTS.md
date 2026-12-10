# Freelancer OS — Legal Publication Pack (Draft Only)

**Status:** Not approved for publication. This is an operational drafting aid, not legal advice.
**Approver:** Authorized adult business owner, with qualified legal review for the markets served.

Do not publish these drafts until every bracketed field is completed and the actual product behaviour, legal entity and Paddle account terms are confirmed. Do not invent a company, address, support contact, refund promise or legal basis.

## 1. Required operator details

- Legal operator name: `[confirm legal entity]`
- Registered business address: `[confirm]`
- Public support email: `[confirm]`
- Privacy contact: `[confirm]`
- Governing law and dispute venue: `[legal review]`
- Effective date and version: `[set at publication]`
- Minimum age and business-user eligibility: `[legal and provider review]`

## 2. Privacy notice — factual data map for the final draft

### Workspace information

The product stores client, project, pricing, task, expense, time-entry, proposal and scope-change records in the user's browser for the local-first workspace. Users can export and restore a JSON backup. Browser storage can be lost if the user clears browser data or loses access to the device; the product should continue to make backup limitations clear.

### Optional account and cloud services

Account registration is currently closed. If email sign-in is enabled for existing accounts, the service processes the account email and a secure session cookie. If cloud sync is enabled for an eligible account, workspace records are stored in the configured Cloudflare D1 database. State exactly which account, sync and recovery features are live at publication time.

### Subscription payments

The planned subscription checkout is Paddle. When activated, Paddle will collect payment-card and billing details directly through Paddle Checkout. Freelancer OS should store only the provider identifiers and subscription state needed to manage access; it must not collect or store full card numbers or security codes. Paddle webhook payloads are queued temporarily for verification and processing, then deleted after successful processing; the compact event ID/type log and subscription status are retained for idempotency and account management. Confirm Paddle's role, data locations, retention and privacy terms with the provider before publication.

### Hosting and security providers

The website is hosted through the configured hosting platform and Cloudflare infrastructure. Confirm the actual data-processing terms, regions, subprocessors, security logs and retention periods before naming them as processors in the final notice.

### Analytics and communications

Confirm whether any analytics, error reporting, marketing email or support tools are enabled. Do not claim “no tracking” or “no analytics” until the deployed code and hosting configuration have been checked. If Resend is enabled for account email, disclose its role and the categories of messages sent.

### Required sections for the final notice

- Data controller identity and contact details.
- Categories of data and collection sources.
- Purposes and lawful bases for each processing activity.
- Processors/subprocessors and international transfers.
- Retention periods or clear retention criteria.
- Security measures described accurately, without promising perfect security.
- User rights and how to exercise them.
- Account deletion, workspace deletion, backup and recovery behaviour.
- Cookie/local-storage explanation.
- Children's data and minimum-age policy reviewed for every target market.
- Complaint rights and relevant supervisory authority information.

## 3. Terms of service — decisions still required

The final terms should accurately cover:

- Operator identity and customer eligibility.
- Account access and the currently closed registration policy.
- Local storage, backups, cloud sync and service availability.
- User responsibility for client data, consent, contracts and scope approvals.
- The fact that pricing and profitability outputs are estimates, not accounting, tax or legal advice.
- Subscription plan features, price, currency, taxes, renewal interval and when access begins.
- Cancellation, failed payments, dunning, suspension and account closure.
- Intellectual property and licence to use the service.
- Acceptable use and prohibited conduct.
- Support contact and service-change policy.
- Warranties, liability limits and dispute terms reviewed by counsel.

## 4. Refund and cancellation policy — owner decisions required

Before publication, the authorized owner must decide and document:

- Whether there is a free trial and whether a payment method is required.
- Whether refunds are offered, the time window and eligibility conditions.
- How customers cancel and when cancellation takes effect.
- What happens to Pro features and cloud data after cancellation or failed payment.
- How statutory consumer rights in the US, EU, UK and other target markets override any general policy.
- How Paddle's customer portal and Paddle's merchant-of-record terms interact with the published policy.

Do not publish a blanket “no refunds” statement without qualified legal review and country-specific consumer-law analysis.

## 5. Publication gate

- [ ] Authorized adult owner confirms the legal operator and contact details.
- [ ] Counsel reviews privacy, terms, consumer rights and refund language for intended markets.
- [ ] The published policy matches the actual live account, cloud, payment and analytics configuration.
- [ ] Paddle's merchant terms and customer-portal flow are reflected accurately.
- [ ] Links are visible from the homepage, account page and checkout page.
- [ ] Version and effective date are recorded.
