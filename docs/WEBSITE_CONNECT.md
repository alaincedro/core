# Core Website Connect

Website Connect is Core's shared inbound-enquiry layer. Website forms, future hosted forms and platform integrations must create the same durable `website_submissions` records.

## Current connection contract\n\nFor a Core-hosted form, copy the iframe embed from the Website Connect panel and place it where the enquiry form should appear. The hosted page uses the same submission endpoint and stores the same submission record as custom website forms. The iframe is a delivery method, not a separate data model.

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
