# Core — Account Launch Checklist

## Production account policy

- Public email/password registration is closed. `POST /api/auth/register` returns HTTP 403.
- `/api/system/status` reports public account registration as disabled.
- New customer accounts are created only through the verified platform owner's private Black control room.
- Account invitations are bound to one email address, single-use, expire after seven days, and can be revoked. The recipient creates their own password; acceptance provisions a verified account, personal organization, owner membership, initial workspace and session.
- Organization invitations are separate. They add an existing verified account to an organization; they do not create a new account.
- Passwords use salted PBKDF2-HMAC-SHA-256 hashes. The configured minimum passphrase length is 14 characters.
- Sign-in, recovery and invitation acceptance apply rate limits.
- Session cookies are HttpOnly, Secure and SameSite=Lax. Session tokens are stored hashed in D1.
- Account invitation links are delivered through the configured email provider when available. If delivery is unavailable, the owner dashboard returns a private invitation URL for manual sharing. A successful API response is not proof that the recipient received or accepted the invitation.
- Password recovery and email-link flows depend on configured provider credentials and must be verified in production before being represented as operational.

## Workspace and organization security

- Workspace data is scoped to the authenticated user or selected organization.
- Organization workspace reads and writes verify active membership in the same database operation as the data access.
- Compare-and-swap workspace versions reject stale writes rather than silently overwriting a newer cloud copy.
- The cloud workspace is canonical for signed-in accounts. Unsynced browser-only changes are not automatically merged into a valid cloud copy; users should export a backup before switching devices or refreshing if a local-only change may exist.
- The Black control room exposes account and organization metadata only. It must not expose customer workspace contents.
- Do not add destructive account deletion controls without a separate retention, ownership-transfer, audit and recovery design.

## Infrastructure status

- Cloudflare D1 is configured for account, session, invitation and workspace records.
- R2 is not enabled in `app/app.manifest.json`; durable file attachments are not launch-ready.
- Email delivery requires the D1 binding, Resend API key and sender configuration. Confirm actual provider delivery, not merely the presence of routes.
- Paddle billing must remain disabled until the authorized adult business owner completes merchant approval, legal/business identity checks, payout setup and a controlled end-to-end payment test.
- Legal, privacy, terms and refund documents are drafts. Do not publish them as final legal policies without appropriate review.

## Automated checks already in source

- CI runs application typechecking, the Core Node test suite, workspace package tests and a production build.
- The latest main-branch CI run completed successfully after the invitation-only onboarding and Black dashboard changes.
- The production deployment workflow completed successfully after those changes.
- These checks do not prove live email delivery, authenticated browser behaviour, or isolation between independently signed-in accounts.

## Required human acceptance before opening customer onboarding

- Sign in to the production owner account and confirm the Black dashboard is owner-only.
- Create an invitation for a controlled test email and confirm actual email delivery, sender identity, link destination and expiry messaging.
- Accept the invitation in a clean browser session with a separate test account; verify password creation, verified status, personal organization, owner membership, initial workspace and session.
- Confirm the same invitation cannot be accepted twice, after revocation, after expiry, or for a different email address.
- Confirm an existing account cannot be overwritten by an invitation.
- Confirm a non-owner cannot list, create or revoke account invitations or access the Black overview.
- Verify public registration returns 403 and creates neither a user nor a session.
- Verify sign-in, sign-out, session expiry, password recovery, email-link verification and rate limiting with controlled test accounts.
- Use two separate accounts to verify personal workspace isolation, organization membership, role behaviour, member removal and concurrent-edit recovery.
- Confirm private application responses are not cached by the service worker or CDN.
- Record browser acceptance evidence. CI passing and a successful deployment are not substitutes for these checks.

## Release decision

Keep customer acquisition limited to controlled, invited testing until the human acceptance checks above are recorded. Keep paid billing and durable file attachments disabled until their separate infrastructure, provider, legal and operational gates pass.
