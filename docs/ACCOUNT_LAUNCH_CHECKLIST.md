# Core — Account Launch Checklist

## Current implementation

- Email + password registration and sign-in routes exist.
- When the D1 database binding is available, the registration status endpoint reports registration enabled.
- Registration creates a free account with `email_verified=0` and immediately creates a session. The new account can use the workspace before verifying its email.
- Password login currently does not require `email_verified=1`.
- Consuming a valid magic sign-in link marks the account email as verified.
- Password recovery is available only for verified accounts and requires configured email delivery.
- Password reset links are time-limited and single-use; successful reset invalidates prior sessions and creates a new session.
- Passwords are stored as salted PBKDF2-HMAC-SHA-256 hashes. The configured minimum password length is 14 characters.
- Registration, sign-in and recovery endpoints apply rate limits.
- Session cookies are HttpOnly, Secure and SameSite; session tokens are stored hashed in D1.
- Workspace data is scoped to the authenticated user and organization. Browser backup storage is account-namespaced.
- The old shared demo credential is not a valid login path.

## Product decision requiring reconciliation

The current API behavior conflicts with Decision D-010 in `PRODUCT_DECISION_LOG.md`, which says new email account registration should remain closed until an explicit product decision.

Do not assume that the code or the old decision document is authoritative. Before public promotion, the product owner must resolve this mismatch. If signup is intended to remain closed, enforce that server-side and in the status endpoint/UI. If self-service signup is approved, document the decision and complete abuse, verification, recovery and two-account isolation tests.

## Email and billing configuration

`/api/system/status` reports whether database-backed account functions and email links are enabled. Email links require the D1 binding plus the Resend API key and sender configuration. Do not infer that email is working merely because the route exists.

Paddle billing is a separate gate. Keep paid checkout disabled until merchant approval, correct environment credentials, signed webhook processing, cancellation/refund handling and a controlled transaction have been verified by the authorized adult business owner.

## Required release checks

- Confirm production `/api/system/status` values without exposing secrets.
- Verify the intended registration policy is enforced by the server, not only hidden in the UI.
- Test registration, unverified sign-in policy, magic-link verification, sign-in, sign-out, recovery, session expiry and rate limiting.
- Test that password reset invalidates old sessions.
- Confirm service worker does not cache private `/app` or `/account` responses.
- Confirm workspace GET/PUT uses the authenticated user ID and rejects demo identities.
- Use two separate test accounts to verify workspace and organization isolation, invitations, roles, member removal and concurrent-edit recovery.
- Record browser acceptance evidence. CI passing is not a substitute for these tests.
