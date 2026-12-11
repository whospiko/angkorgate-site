---
title: Account Portal, Login Customizer & Passwordless
description: Configure AngkorGate's 5 switchable login templates, drag-and-drop /settings/content/customizer, /account portal, Passkeys, TOTP 2FA, Magic Links, OTP, and Step-Up auth.
order: 2
---

AngkorGate provides a customizable unified sign-in screen (`/login`) with **5 switchable login templates**, a **WordPress-style drag-and-drop Login Customizer** (`/settings/content/customizer`), and a hosted self-service account portal (`/account`) so end users and staff can manage credentials, passkeys, MFA, linked social accounts, and active sessions without custom UI code.

@note{type="info" title="First-boot login defaults"}
On a fresh AngkorGate boot, **Passkey / Biometrics** (`WEBAUTHN_ENABLED=false`) and **Magic Link / Email & SMS OTP** (`PASSWORDLESS_*_ENABLED=false`) are disabled by default, and the login page defaults to the `minimal` template. Administrators can enable passwordless methods live from **Settings → Environment** (`/settings/environment`) and customize the login experience from **Settings → Content Management** (`/settings/content`).
@end

@image{src="/images/console-login.png" alt="AngkorGate unified login page supporting password, passkeys, passwordless, and social OAuth" expand}

## 5 Switchable Login Page Templates (`v0.3.0`)

AngkorGate ships five built-in login templates persisted via `branding.loginTemplate` on `SystemConfig` (`GET /system/branding` and `PATCH /system/branding`):

| Template ID | Console Name | Visual Style |
| --- | --- | --- |
| `minimal` *(default)* | **Minimal Centered** | Clean centered authentication card with subtle ambient radial glow, crisp border framing, and streamlined footer. |
| `split-editorial` | **Split Showcase** | Asymmetric 50/50 architectural desktop split pairing an identity showcase panel with a focused sign-in column. |
| `glass-aurora` | **Aurora Glass** | Full-bleed adaptive mesh aurora backdrop with a frosted glassmorphism card and luminous Blurple accents. |
| `enterprise-bento` | **Enterprise Bento** | Structured bento grid combining the sign-in card with live auth factor status, protocol tiles, and trust signals. |
| `terminal-cyber` | **Command Dev Gate** | High-contrast developer gateway aesthetic with 1px architectural grid, monospace telemetry headers, and corner crosshairs. |

### Template Resolution Precedence & Live Preview (`?preview=1`)

`<LoginForm />` resolves the active template using strict precedence:

1. Explicit `template` React prop on `<LoginForm />`
2. URL query parameter `?template=<id>` (for example `/login?template=glass-aurora`)
3. Persisted `branding.loginTemplate` from `GET /system/branding`
4. `NEXT_PUBLIC_LOGIN_TEMPLATE` environment variable in `angkorgate-console/.env`
5. Fallback `"minimal"`

Append **`?preview=1`** (or `?template=<id>`) to `/login` to display a floating bottom **Preview switcher pill** for testing all 5 templates and toggling Light / Dark themes in real time without modifying persisted branding. You can also pass `?config=<url-encoded-json>` to preview temporary layout or style JSON overrides.

## Drag-and-Drop Login Customizer (`/settings/content/customizer`)

Available directly from **Settings → Content Management** (`/settings/content`) or at **`/settings/content/customizer`**, the WordPress-style Login Customizer lets administrators tailor each of the 5 templates independently and persist changes into `branding.loginCustomization` (`PATCH /system/branding`):

- **Drag-and-Drop Block Reordering & Visibility**: Reorder blocks directly on the live canvas or in the inspector sidebar across all 8 blocks (`org-badge`, `brand-header`, `announcement`, `credentials-form`, `alternative-auth`, `oauth-providers`, `security-badges`, `legal-footer`) and toggle visibility per block.
- **Per-Template Style Overrides (`style`)**: Customize `accentColor` (`#RRGGBB` presets or custom hex), `backgroundMode` (`default` \| `aurora` \| `grid` \| `dots` \| `gradient` \| `solid`), `backgroundColor` (`#RRGGBB`), `cardRadius` (`sharp` \| `rounded` \| `pill`), `cardShadow` (`flat` \| `soft` \| `elevated` \| `glow`), `cardWidth` (`compact` \| `default` \| `wide`), `cardBlur` (`none` \| `subtle` \| `frosted`), and `buttonStyle` (`solid` \| `gradient` \| `outline`).
- **Copy & Announcement Overrides (`copy`)**: Override `customHeading`, `customSubheading`, `submitLabel`, `announcementText` (with `announcementTone`: `info` \| `warning` \| `success`), `customFooterText`, and `showForgotPassword`.
- **Showcase & Split Controls**: Configure `splitDirection` (`showcase-left` \| `showcase-right`) and reorder or hide showcase tiles (`hero-headline`, `pipeline-card`, `auth-factors`, `trust-posture`, `custom-feature`) on `split-editorial` and `enterprise-bento`.
- **Responsive Viewport & Theme Canvas**: Preview live across **Desktop**, **Tablet**, and **Mobile** viewports in **Light** or **Dark** mode before saving.

```json {title="PATCH /system/branding payload example"}
{
  "loginTemplate": "split-editorial",
  "loginCustomization": {
    "split-editorial": {
      "splitDirection": "showcase-left",
      "blockOrder": [
        "org-badge",
        "brand-header",
        "announcement",
        "credentials-form",
        "alternative-auth",
        "oauth-providers",
        "security-badges",
        "legal-footer"
      ],
      "style": {
        "accentColor": "#5375f6",
        "backgroundMode": "aurora",
        "cardRadius": "rounded",
        "buttonStyle": "gradient"
      },
      "copy": {
        "customHeading": "Welcome back",
        "announcementText": "Hardware passkeys are now supported for all staff.",
        "announcementTone": "info"
      }
    }
  }
}
```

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
