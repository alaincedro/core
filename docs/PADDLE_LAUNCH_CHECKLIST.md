# Core — Paddle Launch Checklist

**Status:** Integration prepared; merchant onboarding and live configuration not started.
**Owner:** Authorized adult business owner for the operating company.

This checklist is for the authorized adult owner and the product team. All business, ownership, identity, tax and payout information must be accurate. Do not use another person's identity, misstate the business country, or attempt to bypass provider eligibility or verification.

## 1. Merchant onboarding

- Confirm Paddle accepts the actual legal business entity and country of operation. Seller eligibility is determined by Paddle's current merchant review; buyer-country availability is not proof of seller eligibility.
- Complete the merchant application and any requested identity, ownership, business, tax and payout verification as the authorized owner.
- Describe Core accurately as a software product for independent professionals; show the working product and the real features available at launch.
- Provide a real support contact and the final legal business details.
- Have the owner review and approve the Terms, Privacy Policy, refund/cancellation policy and any required data-processing terms before publishing them.

## 2. Paddle catalog and website approval

- Create the Core product in the correct Paddle environment.
- Create the monthly Pro price. Create an annual price only after the annual offer and discount are decided.
- Keep sandbox and live product/price IDs separate.
- Submit `core.crt.rw` for website approval in the live Paddle account.
- Set the default payment link in the Paddle dashboard to `https://core.crt.rw/pay` for both sandbox and live environments. The live domain must be approved.
- Confirm card payments are enabled and review which additional payment methods Paddle makes available for the merchant and buyer locations.

## 3. Credentials and webhook configuration

Store these values in the hosting provider's secret manager only. Never paste API secrets into source code, a public issue, or the browser.

- `PADDLE_ENV` — `sandbox` during testing; `live` only after all sandbox checks pass.
- `PADDLE_API_KEY` — server-side key with the minimum required permissions.
- `PADDLE_CLIENT_SIDE_TOKEN` — matching `test_` sandbox token or `live_` production token. This is a public Paddle.js token, not an API key.
- `PADDLE_PRICE_PRO_MONTHLY` — monthly price ID for the selected environment.
- `PADDLE_PRICE_PRO_YEARLY` — optional annual price ID for the same environment.
- `PADDLE_DEFAULT_PAYMENT_LINK` — the exact HTTPS `/pay` URL for the selected environment.
- `PADDLE_WEBHOOK_SECRET` — secret for the specific notification destination.

Create a notification destination pointing to:

`https://core.crt.rw/api/billing/webhook`

Subscribe to the subscription lifecycle events used by the integration, including created, updated, paused/resumed where available, and canceled. Verify the notification destination's secret matches `PADDLE_WEBHOOK_SECRET`.

## 4. Sandbox acceptance tests

Do not use a live card until the sandbox tests pass.

- Create a monthly sandbox checkout and confirm Paddle opens from the `/pay?_ptxn=...` link.
- Complete a sandbox payment and verify the signed webhook updates the correct test account.
- Confirm duplicate events do not duplicate subscriptions or corrupt access.
- Test cancellation, pause/resume, payment failure and out-of-order event delivery.
- Open the customer portal and confirm subscription management works.
- Confirm checkout does not grant Pro before a verified provider event.
- Confirm the product remains usable locally if account or billing services are unavailable.

## 5. Production release gates

- Live domain approval is confirmed.
- Live product and price IDs are configured.
- Live client-side token matches `PADDLE_ENV=live`.
- Live API key and webhook secret are stored securely.
- Live default payment link points to `/pay` and includes the Paddle.js integration.
- Legal pages and support contact are published and reviewed by the authorized owner.
- Public account creation and recovery are ready only when D1, Resend credentials and sender configuration are present. The deployment smoke test requires working email-link readiness before treating the release as complete. Do not enable public signup without confirming real verification-email delivery, sender identity and link destination.
- One controlled live transaction and its refund/cancellation path are tested by the authorized owner.
- Finance verifies payout timing, fees, tax treatment, refund handling and support responsibilities.

## Important separation

This integration collects payment for Core subscriptions. It does not connect freelancers to card payments from their own clients. That is a separate product integration and should be prioritized only after customer-country and payment-provider research.

## Official Paddle references

- https://developer.paddle.com/build/go-live-checklist/
- https://developer.paddle.com/build/transactions/default-payment-link/
- https://developer.paddle.com/api-reference/transactions/create-transaction/
- https://developer.paddle.com/webhooks/about/signature-verification/
- https://developer.paddle.com/webhooks/about/respond-to-webhooks/


## Pricing display configuration

The public pricing section and signed-in account upgrade controls may display optional labels from these non-secret Worker environment variables:

- `PADDLE_PRO_MONTHLY_DISPLAY_PRICE`
- `PADDLE_PRO_YEARLY_DISPLAY_PRICE`

Set each label to the exact amount and currency shown for the matching live Paddle price. These labels do not enable billing and do not replace the corresponding `PADDLE_PRICE_PRO_*` identifiers. The system-status endpoint exposes a label only when that live billing interval is fully enabled. If the display label is absent, the interface uses a neutral checkout-price message rather than inventing an amount.


## Pro entitlement release gate

The current workspace API allows verified non-demo accounts to read and write cloud workspaces regardless of their subscription plan. Cloud sync must not be marketed as a Pro-exclusive benefit until a server-enforced entitlement model exists and existing customer data is protected.

The live billing readiness check also requires the non-secret Worker environment flag:

- `CORE_PRO_ENTITLEMENTS_READY=true`

Leave this unset until the Pro feature/limit matrix is implemented, tested on synthetic accounts, and accepted. The checkout API independently checks the same flag; changing only the public website cannot enable purchases.
