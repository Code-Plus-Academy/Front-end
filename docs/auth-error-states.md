# Auth error states — definition and screen

No silent logout. Every state has a code, a plain message, and a next action.

| Code | When | User sees | Action |
|---|---|---|---|
| EMAIL_NOT_VERIFIED | login, email_verified=false | "Your email is not verified yet." | Resend code → OTP in registration → finish |
| REGISTRATION_INCOMPLETE | login ok, onboarding_completed=false | Redirect to /register?step=N (resume, not logout) | Complete remaining steps |
| PARENT_CONSENT_REQUIRED | age<18, no guardian consent | Guardian consent required | Request guardian consent |
| REFRESH_TOKEN_MISSING | no cookie/body refresh token | Session expired, sign in again | Re-login |
| REFRESH_TOKEN_REVOKED / SESSION_EXPIRED | refresh revoked/expired | Session expired, sign in again | Re-login |
| TOKEN_REUSE_DETECTED | rotated refresh reused after grace | Security alert, sessions revoked | Re-login, change password if unknown |
| ACCOUNT_DEACTIVATED | is_active=false | Account deactivated, contact support | Support |
| INVALID_CREDENTIALS | wrong email/password | Invalid email or password | Retry / forgot password |

Rules:
- Access JWT is never accepted as a refresh token.
- Supabase SIGNED_OUT never clears the backend session; backend /auth/me + refresh decide.
- register/start, verify-email-otp, register/complete return access_token; frontend stores it immediately, so completing registration cannot leave a stale/revoked token behind.
- Cookie: cpa_token HttpOnly refresh cookie; if blocked, access token expiry (15m) leads to REFRESH_TOKEN_MISSING screen above, not a silent loop.
