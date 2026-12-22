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
4. `NEXT_PUBLIC_LOGIN_TEMPLATE` environment variable in `apps/console/.env`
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

## Self-Service Account Portal (`/account`, Redesigned in `v0.8.4`) & Cute Avatars (`v0.6.4`)

End users (`CUSTOMER` and non-admin roles, or any signed-in user) can visit `/account` directly or be linked from downstream applications using query parameters:

```text
http://localhost:4000/account?return_url=https://app.example.com/dashboard&app_name=My+App
```

Since **`v0.8.4`**, `AccountPortalShell` delivers a **Google Account-style two-column Fluent 2 portal** (`0px` sharp geometry) featuring a sticky top bar, **`⌘K` interactive account search** (`account-navigation.ts`), and a persistent left navigation rail (`md:` 768px+ desktop rail + mobile quick-nav/drawer):

- **Home (`AccountHomeView`)**: Clean account overview card summarizing profile readiness, security posture, active sessions, and linked OAuth accounts.
- **Personal Info & Cute SVG Avatars (`AccountProfileTab`)**: Clickable grouped setting rows (`AccountSettingGroup` / `AccountSettingRow`) with focused modal editors for display name, recovery phone, verified email changes (`/auth/email/change-request`), and a **Profile Avatar Picker** (self-hosted kawaii SVG avatars served from public `GET /auth/avatars/cute/:seed` with strict CSP, `nosniff`, and immutable caching headers, emitted via the OIDC `picture` claim).
- **Security (`AccountSecurityTab`)**: Security posture summary cards, password rotation dialog, complete **TOTP 2FA lifecycle** (QR setup, verification, 10 single-use backup code regeneration, disable), and **WebAuthn Passkeys** (`PasskeyManager`).
- **Active Sessions (`AccountSessionsTab`)**: Enriched session cards showing parsed **OS**, **browser**, **device type**, **IP address**, and **last active** timestamp, with individual revocation (`DELETE /auth/sessions/:id`) and **Revoke All Other Sessions** (`POST /auth/sessions/revoke-others`).
- **Linked Accounts (`AccountLinkedTab`)**: Connect and unlink external social OAuth identity providers (`/auth/oauth/me/accounts`, `/auth/oauth/providers`, `/auth/oauth/:provider/link/start`).

## Hosted Self-Registration, Verification & App Default Roles (`v0.7.0`)

AngkorGate provides hosted self-registration (`/register`) and email verification (`/verify-email`) supporting both global workspace sign-ups and **application-scoped onboarding**:

@image{src="/images/register-minimal.png" alt="AngkorGate hosted self-registration page scoped to AngkorGate Admin Console with application enrollment notice" expand}

- **Hosted Sign-Up UI (`/register` & `/login`)**: When self-registration is enabled globally or for an OIDC client, `/login` renders a **Create an account** link preserving active `?interaction=` and `?app=` parameters. External apps can also initiate OIDC sign-up directly by passing **`screen_hint=signup`** (or `prompt=create`) to `/oidc/auth`, or link directly to `/register?app=<appCode>`.
- **Per-App Policy & Role Assignment**: In **Console → Apps → `/apps/[code]` → Settings → 4. Self-Registration & Default Role Assignment**, administrators configure per-client:
  - **Allow Self-Registration** (`registrationEnabled`)
  - **Require Email Verification** (`emailVerificationRequired`) — when disabled, newly registered accounts immediately receive session tokens and finish pending OIDC interactions without leaving the app flow
  - **Auto-Enroll in Application** (`autoAssignOnRegister`, default `true`) — automatically writes `user_app_access` so users registering from an application belong to that application immediately (even when `requireAppAssignment` is enabled)
  - **Default Role(s) Assigned on Registration** (`defaultRegisterRoles`) — pick app-scoped roles (`roles.app_code = appCode`) or global roles; defaults to the global fallback (`defaultRegisterRoles` in **Settings → Content Management**, initially `["CUSTOMER"]`).
- **Social OAuth & API Alignment**: `POST /auth/register`, `POST /oidc/interaction/:uid/register`, and OAuth social auto-registration respect the resolved application/global policy, while never letting unauthenticated clients pick their own role.
- **Email Verification (`/verify-email`)**: Verification links generated by Core direct users to `/verify-email?token=...&app=...`, verify via `POST /auth/verify-email`, support resending via `POST /auth/resend-verification`, and return verified users directly to `/login?app=...`.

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
