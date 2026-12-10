# Freelancer OS — Account Launch Checklist

## Implemented account model

- Email + password registration and sign-in.
- Email verification before an account can access the workspace.
- Password recovery by time-limited, single-use email link.
- Passwords stored as salted PBKDF2-HMAC-SHA-256 hashes (150,000 iterations (tuned for the Worker CPU budget; review and benchmark against the production runtime before increasing)); passwords are never stored or returned in plain text.
- Minimum password length: 14 characters; recommend four unrelated words as a memorable passphrase.
- Rate limits on registration, sign-in and password-recovery requests.
- HttpOnly, Secure, SameSite session cookies; session tokens are stored hashed in D1.
- Dashboard access requires a valid verified account session.
- Free and Pro customer accounts have separate D1 workspace rows; each query is scoped to the authenticated user ID.
- Browser backup storage is namespaced by account ID to avoid mixing workspaces on shared devices.
- The old shared `alain` / `000000` demo credential is no longer exposed as a login path.

## Required production configuration

The current site has no configured email secrets. Before opening registration, configure these through the site's secure settings (never commit them to source or send them in chat):

- `RESEND_API_KEY` — Resend API key for account verification and recovery emails.
- `MAIL_FROM` — a verified sender address on a domain authorized in Resend.

Then deploy and confirm `/api/system/status` reports `accountRegistrationEnabled: true` and `passwordResetEnabled: true`. Send a real verification email, verify the account, sign out/in, request a password reset, and confirm that a second account cannot read or overwrite the first account's workspace.

## Release checks

- Apply the existing D1 schema containing `users`, `sessions`, `email_tokens`, `auth_limits` and `workspaces`.
- Confirm `/app` redirects unauthenticated visitors to `/account`.
- Confirm unverified accounts cannot create sessions.
- Confirm password reset invalidates previous sessions.
- Confirm service worker does not cache `/app` or `/account` responses.
- Confirm account workspace GET/PUT uses the authenticated user ID and rejects demo identities.
- Test registration, email verification, sign-in, sign-out, recovery, session expiry, rate limiting, and two-account isolation in production-like conditions before public launch.
