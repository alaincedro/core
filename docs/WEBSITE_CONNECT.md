# Core Website Connect

Website Connect is Core's shared inbound-enquiry layer. Website forms, future hosted forms and platform integrations must create the same durable `website_submissions` records.

## Current connection contract

For a Core-hosted form, copy the iframe embed from the Website Connect panel and place it where the enquiry form should appear. The hosted page uses the same submission endpoint and stores the same submission record as custom website forms. The iframe is a delivery method, not a separate data model.

1. A workspace owner or admin creates a website connection in Core.
2. Core issues a public form ID and a DNS verification token.
3. The website owner adds a TXT record:
   - Name: `_core-verify.example.com`
   - Value: `core-verification=<token>`
4. After DNS verification, the connection becomes active.
5. A website form sends a JSON POST to `/api/website/submit` with its public form ID and the fields below.
6. Submissions are stored independently from CRM leads and clients. They are never silently converted into leads or merged with previous messages.

## Submission request

```json
{
  "formId": "wcp_public_id",
  "name": "Contact name",
  "email": "person@example.com",
  "company": "Company name",
  "phone": "+250...",
  "message": "How can we help?",
  "sourceUrl": "https://example.com/contact",
  "consent": true,
  "website": ""
}
```

The optional `website` field is a honeypot and must remain empty. The browser must send the website's real Origin header. Core only accepts requests from the exact verified domain. The API is rate-limited and validates every field server-side. A public form ID is an identifier, not a secret or authentication credential.

For retry-safe clients, send a unique `X-Core-Submission-Key` header (12–100 alphanumeric, underscore or hyphen characters). Reusing a key for the same form does not create another submission.

## Security and product boundaries

- HTTPS websites are recommended. The current endpoint also permits HTTP origins for development/legacy compatibility.
- Origin matching is a browser-level restriction, not user authentication; public endpoints still require rate limits and input validation.
- Do not put private API credentials in website JavaScript.
- Consent is captured as a boolean; each website owner remains responsible for providing appropriate privacy wording and lawful collection.
- Submissions retain the original message and source URL. CRM linking is a separate action.
- Do not represent this as visitor analytics, payment processing, or a full website builder.

## Server-to-server API

Use this method when the website has a backend (including WordPress). Create a server API key in Website Connect after verifying the domain. The key is scoped to one website connection, stored as a hash by Core, shown only once and revocable from the workspace.

Send the submission from your website server to:

`POST https://core.crt.rw/api/website/v1/submissions`

Headers:

```http
Authorization: Bearer core_live_<secret>
Content-Type: application/json
Idempotency-Key: unique-request-id-12345
```

Body:

```json
{
  "name": "Contact name",
  "email": "person@example.com",
  "company": "Company name",
  "phone": "+250...",
  "message": "How can we help?",
  "sourceUrl": "https://example.com/contact",
  "consent": true
}
```

The API key is a server credential. Never place it in HTML, browser JavaScript, mobile apps, public repositories or client-visible configuration. Use HTTPS, keep the key in server-side environment/configuration storage, and revoke it immediately if exposed. A key can submit only to its own connected website. Core validates the connection, rate-limits requests, stores the original enquiry and supports idempotent retries. A submission stays in the Website Inbox until a team member chooses **Add to Leads**. That action creates a new lead in the same workspace, preserves a reference to the original submission, and is safe to retry without creating duplicate leads. It does not automatically create a client or mark a sale.

## WordPress integration

The repository includes a lightweight WordPress plugin at `integrations/wordpress/core-website-connect/core-website-connect.php`. Install it as a plugin, activate it, open Settings → Core Website Connect, paste the server API key, and place `[core_website_contact_form]` on a page. The plugin posts from WordPress's server to Core; the secret is not sent to visitors' browsers. The plugin includes a nonce, server-side field validation, a consent checkbox and a honeypot field. It uses the same Website Inbox and submission contract as every other integration.

## Integration boundaries

- The WordPress plugin is an adapter to the shared API, not a separate data model.
- Other CMSs and custom backends should use the same server endpoint and payload contract.
- Do not expose API keys to visitors or treat a browser request as a trusted server integration.
- API key creation, viewing metadata and revocation are limited to workspace owners and admins.
