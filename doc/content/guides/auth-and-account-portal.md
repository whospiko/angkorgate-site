---
title: Account Portal & Passwordless
description: Configure the AngkorGate /account self-service portal, opt-in WebAuthn Passkeys, TOTP 2FA, Magic Links, Email/SMS OTP, Dev Outbox, and Step-Up auth.
order: 2
---

AngkorGate provides a unified sign-in screen (`/login`) and a hosted self-service account portal (`/account`) so end users and staff can manage credentials, passkeys, MFA, linked social accounts, and active sessions without custom UI code.

@note{type="info" title="First-boot login defaults"}
On a fresh AngkorGate boot, **Passkey / Biometrics** (`WEBAUTHN_ENABLED=false`) and **Magic Link / Email & SMS OTP** (`PASSWORDLESS_*_ENABLED=false`) are disabled by default. Administrators can enable any of them live from **Settings → Environment** (`/settings/environment`) or environment variables.
@end

@image{src="/images/console-login.png" alt="AngkorGate unified login page supporting password, passkeys, passwordless, and social OAuth" expand}

## Self-Service Account Portal (`/account`)

End users (`CUSTOMER` and non-admin roles, or any signed-in user) can visit `/account` directly or be linked from downstream applications using query parameters:

```text
http://localhost:4000/account?return_url=https://app.example.com/dashboard&app_name=My+App
```

Inside `/account`, users can:
- **Profile**: Update name, profile details, and initiate verified email changes (`/auth/email/change-request`).
- **Security**: Change password, enroll or revoke **WebAuthn Passkeys**, enable/disable **TOTP 2FA**, regenerate **10 single-use backup codes**, and inspect/unlink social OAuth providers (`/auth/oauth/me/accounts`).
- **Active Sessions**: View enriched session cards showing parsed **OS**, **browser**, **device type**, **IP address**, and **last active** timestamp, revoke individual sessions (`DELETE /auth/sessions/:id`), or click **Revoke All Other Sessions** (`POST /auth/sessions/revoke-others`).

## WebAuthn / FIDO2 Passkeys (`/auth/passkey/*`)

Powered by `@simplewebauthn/server` v14, Passkeys support Touch ID, Face ID, Windows Hello, and hardware security keys.

@tabs
[Registration Flow]
1. Authenticated user requests options: `POST /auth/passkey/register/options`.
2. Browser calls `navigator.credentials.create(...)` via `@simplewebauthn/browser`.
3. Console submits attestation to `POST /auth/passkey/register/verify`.
4. User can rename (`PATCH /auth/passkey/:id`) or delete (`DELETE /auth/passkey/:id`) registered passkeys.

[Authentication Flow]
1. Login screen requests challenge: `POST /auth/passkey/authenticate/options`.
2. Browser calls `navigator.credentials.get(...)`.
3. Core verifies assertion at `POST /auth/passkey/authenticate/verify` and mints RS256 session tokens (or completes an active OIDC interaction).
@end

@note{type="important" title="WebAuthn Origin Alignment"}
Ensure `WEBAUTHN_RP_ID` matches your hostname (`localhost` in local dev) and `WEBAUTHN_ORIGINS` includes every origin where `/login` or `/account` is served.
@end

## TOTP 2FA & Emergency Backup Codes

Compatible with Google Authenticator, 1Password, and Authy (RFC 6238):

@steps
### Start Enrollment
Call `POST /auth/mfa/setup` to generate an encrypted TOTP secret (`MFA_ENCRYPTION_KEY`) and QR code URI.

### Verify & Mint Backup Codes
Call `POST /auth/mfa/verify` with the 6-digit authenticator code. AngkorGate activates MFA and returns **10 single-use hashed recovery codes** (regenerable via `POST /auth/mfa/backup-codes/regenerate`).

### Complete MFA Login Challenges
When MFA is enabled, `POST /auth/login` returns `{ mfaRequired: true, mfaToken }`. Submit the 6-digit TOTP or backup code to `POST /auth/login/mfa` with `Authorization: Bearer <mfaToken>` (or use `client.loginMfa(mfaToken, code)` in `@angkorgate/sdk`).
@end

## Magic Links, Email/SMS OTP & Dev Outbox

Passwordless authentication supports both **Magic Links** and **6-digit OTP codes**:

- **Magic Link**: `POST /auth/passwordless/magic-link/request` → user clicks link to `/auth/magic-link` → `POST /auth/passwordless/magic-link/verify` (default 15-minute TTL).
- **Email / SMS OTP**: `POST /auth/passwordless/otp/request` → `POST /auth/passwordless/otp/verify` (default 10-minute TTL, 60-second cooldown, max 5 attempts).

@note{type="tip" title="Testing without SMTP or Twilio (Dev Outbox)"}
When `MAIL_PROVIDER=console` or `SMS_PROVIDER=console` in local development, AngkorGate captures every outgoing verification email, Magic Link, and OTP code in **DevOutbox**. Open **Console → Settings → Dev Outbox** (`/settings/dev-inbox`) or query `GET /system/dev-outbox` to read codes and click links instantly.
@end

## Step-Up ("Sudo") Verification

Before revealing masked secrets (`••••••••`) in `/apps`, `/oauth-providers`, or `/settings/environment`, `StepUpVerificationDialog` prompts the administrator for a fresh factor via `/auth/step-up/*`:

- **Password**, **WebAuthn Passkey**, **TOTP 2FA**, or **Email OTP** (ideal for OAuth-only administrators without a local password).
- Once verified, Core opens a **5-minute Step-Up window** (`auth:step_up:<userId>`) and logs every secret reveal to `audit_logs`.
