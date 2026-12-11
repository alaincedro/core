# Core — Account Launch Checklist

## Public account creation

- Public account registration is the default account-creation path. Private account invitations are optional and are not required to sign up.
- `POST /api/auth/register` creates a free account, personal organization, owner membership and initial cloud workspace.
- The user must verify the email address before a session is created or password/magic-link sign-in is allowed.
- Verification links are one-time tokens, stored as hashes, expire after 24 hours and are rate-limited.
- Passwords use salted PBKDF2-HMAC-SHA-256 hashes. The configured minimum passphrase length is 14 characters.
- Sign-in, registration, recovery, email verification and magic-link consumption are rate-limited.
- Session cookies are HttpOnly, Secure and SameSite=Lax. Session tokens are stored hashed in D1.
- Registration is enabled only when D1, the Resend API key and sender configuration are present. If email verification cannot be delivered, account creation fails closed and the newly created account/workspace is rolled back.
- Re-submitting an unverified email address sends a fresh verification link without revealing whether a verified account exists.
- Existing owner-issued account invitations remain an optional, separate enrollment path. Organization invitations add existing verified accounts to teams.

## Workspace and organization security

- Workspace data is scoped to the authenticated user or selected organization.
- Organization workspace reads and writes verify active membership in the same database operation as the data access.
- Compare-and-swap workspace versions reject stale writes rather than silently overwriting a newer cloud copy.
- The cloud workspace is canonical for signed-in accounts. Unsynced browser-only changes are not automatically merged into a valid cloud copy; users should export a backup before switching devices or refreshing if a local-only change may exist.
- The Black control room exposes account and organization metadata only. It must not expose customer workspace contents.
- Do not add destructive account deletion controls without a separate retention, ownership-transfer, audit and recovery design.

## Quotations and proposals

- Quotations support item descriptions, quantities, unit prices, subtotal, percentage discount, percentage tax, total and optional validity date.
- Users must enter the tax rate that applies to their transaction. Core performs arithmetic only; it does not determine tax obligations or certify a tax invoice.
- Quotation and proposal records remain workspace data and are included in normal cloud synchronization and workspace backup/export.
- Shared client review links snapshot the document and reject responses if the underlying saved document changes.
- Client acceptance records a response and can create a project; it is not an electronic signature or payment.

## Infrastructure status

- Cloudflare D1 is configured for account, session, invitation and workspace records.
- R2 is not enabled in `app/app.manifest.json`; durable file attachments are not launch-ready.
- Email delivery requires the D1 binding, Resend API key and sender configuration. Confirm actual provider delivery, not merely the presence of routes.
- Paddle billing must remain disabled until the authorized adult business owner completes merchant approval, legal/business identity checks, payout setup and a controlled end-to-end payment test.
- Legal, privacy, terms and refund documents are drafts. Do not publish them as final legal policies without appropriate review.

## Automated checks

- CI runs application typechecking, the Core Node test suite, workspace package tests and a production build.
- CI passing does not prove live email delivery, authenticated browser behaviour, or isolation between independently signed-in accounts.

## Required human acceptance before broad customer onboarding

- Confirm public registration appears when D1 and email verification are configured.
- Create a controlled test account through the public account page; confirm actual verification email delivery, sender identity, link destination and expiry.
- Verify that a user cannot sign in or obtain a magic-link session before email verification.
- Confirm verification links cannot be reused, expired tokens fail, and repeated requests are rate-limited.
- Confirm duplicate signups do not overwrite existing accounts or reveal account existence.
- Confirm public registration fails closed when email delivery is unavailable.
- Confirm owner-only Black access and optional invitation administration remain protected.
- Use two separate accounts to verify personal workspace isolation, organization membership, role behaviour, member removal and concurrent-edit recovery.
- Test quotation totals against independent calculations for quantities, discount, tax, rounding, and zero/invalid values.
- Verify quotation print/PDF output and client review links, including that changing a saved quote invalidates an old link response.
- Confirm private application responses are not cached by the service worker or CDN.
- Record browser acceptance evidence. CI passing and a successful deployment are not substitutes for these checks.

## Release decision

Public signup may be opened only after production email verification is confirmed. Keep paid billing and durable file attachments disabled until their separate infrastructure, provider, legal and operational gates pass.
