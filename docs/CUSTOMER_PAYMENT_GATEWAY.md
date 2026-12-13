# Customer payment gateway foundation

## Scope and separation

Customer payments collected by a CORE workspace are separate from CORE Pro subscription billing. Paddle remains the provider for CORE's own Pro subscription lifecycle. Customer orders and project invoices must never be sent through the Pro subscription flow.

The first provider adapter is Flutterwave. Its official Rwanda documentation lists RWF collections through cards and mobile money, including MTN and Airtel. This is a technical integration decision, not confirmation that any particular business account is eligible or approved.

## Provider contract

The server-side adapter supports:
- Creating a provider-hosted checkout session from server-owned order amount, currency, customer and unique transaction reference.
- Verifying a provider transaction server-side.
- Validating the configured webhook secret hash.
- Parsing completed charge events.
- Requiring exact transaction reference, amount and currency matches before a caller may confirm an order.

The customer is redirected to the provider-hosted checkout. CORE must never collect or store card numbers, CVVs or raw payment credentials.

## Data model

Migration 0022 adds:
- One encrypted provider connection per organization.
- Individual payment attempts linked to an order.
- Idempotency records for provider webhook events.

Provider secrets and webhook hashes are encrypted before persistence by `customer-payment-secrets.server.ts` using AES-256-GCM. Each ciphertext is authenticated to its organization ID and credential purpose, uses a fresh 96-bit IV, and fails closed on malformed keys or tampering. The 32-byte key is supplied only through the Worker secret `PAYMENT_CREDENTIALS_ENCRYPTION_KEY` (base64-encoded); it must never be committed, stored in D1, or sent to a browser. The code does not configure that secret or activate provider connections. Never log or return decrypted credentials. The schema intentionally stores no cardholder data.

## Connection settings API

`/api/customer-payment-connections` lets workspace owners store or replace sandbox credentials and lets owners/admins view only the non-secret connection status. Writes require same-origin authentication, owner membership, a configured Worker encryption secret, and a Flutterwave test secret key beginning `FLWSECK_TEST-`. Both provider values are encrypted before they reach D1. The API never returns plaintext credentials, accepts no live environment, and always saves the connection as disabled. Removing a connection is owner-only and is blocked while payment attempts are pending. A UI and explicit sandbox-only activation control are still outstanding.

## Required next implementation steps

1. Add a settings UI for owner-managed sandbox credentials and explicit sandbox-only activation, with the disabled state prominent.
2. Add public checkout initiation that loads the order from D1, uses the stored amount/currency/customer details, and stores a unique payment attempt before returning a hosted checkout URL.
3. Add a public webhook endpoint that validates the provider secret hash, records event IDs idempotently, fetches transaction details from Flutterwave, and confirms payment only when the server-side verification matches the stored attempt exactly.
4. Add a return page that displays a pending/confirmed state based on server data; never trust query-string status or browser callbacks.
5. Add order/payment timeline UI, refund/reversal handling and reconciliation exports.
6. Add a second provider adapter only when a real customer requirement justifies it; do not fork the order lifecycle by provider.

## Activation boundary

This code is an integration foundation only. It does not activate a merchant account, process a live transaction, configure credentials, or make a payment-provider eligibility determination. Live processing must remain disabled until the authorized business owner completes provider onboarding, legal and payout checks, and controlled acceptance tests. Use sandbox credentials for engineering verification. No real transaction is required for development.
