# Core — Account Launch Checklist

## Current production policy

- Public email/password registration is closed in accordance with Decision D-010.
- `/api/auth/register` rejects requests with HTTP 403 and does not create a user or session.
- `/api/system/status` reports `accountRegistrationEnabled: false`.
- The account page does not offer public signup.
- Existing accounts can sign in with email and password.
- New customer accounts are created only through owner-issued account invitations from the private Black control room. Each invitation is email-bound, single-use, expires after seven days, and is revocable. The recipient creates their own password; the invitation flow creates a verified account and personal organization.\n- Organization invitations remain separate: they add an existing verified account to an organization and do not create a new account.
- Email verification and magic-link sign-in remain available only for accounts that already exist and have valid tokens.
- Password recovery is available only for verified accounts and requires configured email delivery.
- Password reset links are time-limited and single-use; successful reset invalidates prior sessions and creates a new session.
- Passwords are stored as salted PBKDF2-HMAC-SHA-256 hashes. The configured minimum password length is 14 characters.
- Sign-in and recovery endpoints apply rate limits.
- Session cookies are HttpOnly, Secure and SameSite; session tokens are stored hashed in D1.
- Workspace data is scoped to the authenticated user and organization. Organization workspace reads and writes verify active membership in the same database operation as the data access.
- The old shared demo credential is not a valid login path.

## Account creation decision required

Do not reopen public registration or describe invitation links as a way to create a new account until the product owner approves a secure onboarding method. Options require a separate threat model and test plan, such as verified invitation-based enrollment, passkeys or an approved identity provider. Any new method must prevent silent account creation, bind identity to the correct email, rate-limit abuse, and support safe recovery.

## Email and billing configuration

`/api/system/status` reports whether database-backed account functions, email links and billing are enabled. Email links require the D1 binding plus the Resend API key and sender configuration. Do not infer that email is working merely because the route exists.

Paddle billing is a separate gate. Keep paid checkout disabled until merchant approval, correct environment credentials, signed webhook processing, cancellation/refund handling and a controlled transaction have been verified by the authorized adult business owner.

## Required release checks

- Confirm production `/api/system/status` values without exposing secrets.
- Verify public registration returns 403 and creates neither a user nor a session.\n- Verify only the verified platform owner can issue, list and revoke account invitations.\n- Verify an account invitation is email-bound, expires, is single-use, can be revoked, and cannot be accepted twice or used to overwrite an existing account.\n- Verify the recipient can create a password, receives a verified account and personal workspace, and is signed in after acceptance.
- Verify existing-account sign-in, magic-link verification, sign-out, recovery, session expiry and rate limiting.
- Test that password reset invalidates old sessions.
- Confirm service worker does not cache private `/app` or `/account` responses.
- Confirm workspace GET/PUT uses the authenticated user ID and rejects demo identities.
- Use two separate test accounts to verify workspace and organization isolation, account invitations, organization invitations, roles, member removal and concurrent-edit recovery.
- Record browser acceptance evidence. CI passing is not a substitute for these tests.
