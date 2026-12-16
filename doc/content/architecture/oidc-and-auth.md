---
title: OIDC, Passkeys & Step-Up Auth
description: Understand AngkorGate's OIDC 1.0 and OAuth 2.0 engine, PKCE, RS256 JWKS, scopes, refresh token reuse detection, MFA, Passkeys, and Step-Up auth.
order: 2
---

AngkorGate runs a standards-compliant **OpenID Connect 1.0 & OAuth 2.0 Provider** powered by `oidc-provider` v9 (`src/oidc/`), paired with local authentication, WebAuthn Passkeys, TOTP MFA, Passwordless flows, and Social Identity Brokering.

## OIDC Protocol Endpoints

@api{method="GET" path="/oidc/.well-known/openid-configuration"}
Returns the OpenID Connect Discovery metadata document (issuer, authorization, token, JWKS, userinfo, introspection, revocation, and end-session endpoints). A root redirect is also exposed at `GET /.well-known/openid-configuration`.
@end

| Endpoint | Method | Path | Purpose |
| --- | --- | --- | --- |
| **Discovery** | `GET` | `/oidc/.well-known/openid-configuration` | OIDC metadata, supported scopes, algorithms, and routes |
| **JWKS** | `GET` | `/oidc/jwks` | RS256 public RSA keys for local JWT signature verification |
| **Authorize** | `GET` / `POST` | `/oidc/auth` | Initiates Authorization Code + PKCE flow |
| **Interaction** | `GET` / `POST` | `/oidc/interaction/:uid` | Resolves login, MFA, and consent prompts via Console |
| **Token** | `POST` | `/oidc/token` | Exchanges `authorization_code`, `refresh_token`, or `client_credentials` |
| **UserInfo** | `GET` / `POST` | `/oidc/me` | Returns claims authorized by granted scopes |
| **Introspect** | `POST` | `/oidc/introspect` | RFC 7662 token introspection (`/oidc/token/introspection`) |
| **Revoke** | `POST` | `/oidc/revoke` | RFC 7009 token revocation (`/oidc/token/revocation`) |
| **End Session** | `GET` / `POST` | `/oidc/session/end` | RP-Initiated SSO logout |

@note{type="info" title="Automatic RSA Key Generation"}
If `OIDC_PRIVATE_KEY` and `OIDC_JWKS` are omitted from `.env`, `angkorgate-core` automatically generates a 2048-bit RSA key pair at `angkorgate-core/oidc-keys/private.pem` on first startup.
@end

@note{type="tip" title="Choosing Public SPA vs Confidential Web vs M2M"}
Need help deciding which OIDC client type and flow preset (`SPA / React`, `Confidential Web`, or `M2M Service`) fits your app? Read [Client Types & OAuth 2.0 Flows](/guides/oauth-client-types/).
@end

## Authorization Code + PKCE Flow

```d2 title="OIDC Authorization Code + PKCE Sequence"
direction: down

App: "Client App"
Core: "AngkorGate Core (/oidc/*)"
Console: "AngkorGate Console (/login)"

App -> Core: "1. GET /oidc/auth (PKCE S256)"
Core -> Console: "2. Redirect /login?interaction"
Console -> Core: "3. POST interaction/login"
Core -> App: "4. Redirect callback?code=..."
App -> Core: "5. POST /oidc/token + verifier"
Core -> App: "6. 200 OK (JWT tokens)"
```

## Scopes, Claims & Token Lifetimes

### Seeded OIDC Scopes
| Scope | Injected Claims | Purpose |
| --- | --- | --- |
| `openid` | `sub` | Subject identifier (unique user ID) |
| `profile` | `name`, `preferred_username`, `given_name`, `family_name` | User profile attributes |
| `email` | `email`, `email_verified` | Primary email address and verification flag |
| `phone` | `phone`, `phone_verified` | Phone number and verification flag |
| `roles` | `roles`, `https://angkorgate.com/roles`, `rbac_mode` | Assigned RBAC role codes + active client `rbac_mode` (`APP_LOCAL` \| `CENTRALIZED`) |
| `permissions` | `permissions`, `https://angkorgate.com/permissions`, `rbac_mode` | Net effective RBAC permission strings (auto-included when `rbacMode === 'CENTRALIZED'`) |
| `hr:employee` | `employee`, `https://angkorgate.com/employee` | Linked HR employee summary |
| `offline_access` | *(mints `refresh_token`)* | Long-lived background session renewal |

### Client `rbac_mode` Claim Delivery (`APP_LOCAL` vs `CENTRALIZED`)
`OidcService` checks each client's configured `rbacMode` (`GET /oidc/clients/:code/rbac-mode`) during ID Token generation, JWT Access Token customization, and `/oidc/me` UserInfo resolution:
- When **`APP_LOCAL`** (default): emits `rbac_mode: "APP_LOCAL"` alongside requested `roles` / `permissions`.
- When **`CENTRALIZED`**: automatically attaches `permissions` scope on client save, emits `rbac_mode: "CENTRALIZED"`, and injects `permissions` + `https://angkorgate.com/permissions` into tokens and `/oidc/me` even if the client only requested `openid profile email roles`.

### Google-Aligned Default Token TTLs
AngkorGate defaults to Google-aligned token lifetimes—live-configurable in **Settings → Environment** (`/settings/environment`):
- **Access Token & ID Token TTL**: `3600s` (**1 hour**)
- **Refresh Token TTL**: `15552000s` / `180d` (**180 days / 6 months**)

## Per-App User Access Control (`user_app_access`)

By default, any active AngkorGate user can sign in to any registered client application (`requireAppAssignment: false`). To isolate accounts per application (for example, keeping **Clinic** staff accounts separate from **ShortCourse** accounts inside a single AngkorGate gateway):

1. Open the client's dedicated page (`/apps/[code]`) → **Settings** (or **Users**) and toggle **Require User Assignment** (`require_app_assignment`) **ON**.
2. Assign authorized accounts in `/apps/[code]?tab=users` (`PUT /admin/apps/:code/users`, `POST /admin/apps/:code/users/:userId`), in `/users/[id]?tab=apps` (`PUT /users/:id/apps`), or by passing `appCodes` to `POST /users` and `POST /users/invite`.
3. AngkorGate enforces membership across **every OIDC entry point**:
   - **Interactive password login (`POST /oidc/interaction/:uid/login`) & token-login (`POST /oidc/interaction/:uid/token-login`)**: Unassigned users receive `403 Forbidden` with `{ error: "APP_ACCESS_DENIED", message: "Your account is not assigned to this application." }` (the Console renders an **Application Access Denied** banner with a **Switch account** action).
   - **Existing SSO sessions & `prompt=none` silent SSO**: `OidcService` checks `user_app_access` in both the `app_access_denied` interaction policy and `loadExistingGrant`—unassigned users never receive silent authorization codes or grants and are rejected with `access_denied`.
   - **Consent & OAuth social brokering**: Guarded in `GET /oidc/interaction/:uid`, `POST /oidc/interaction/:uid/confirm`, `POST /oidc/sso-session`, and `OauthAuthController.providerCallback`.

## Refresh Token Rotation & Reuse Detection

Every `/auth/refresh` call rotates the refresh token while tracking its token family (`familyId`) in PostgreSQL/SQLite and cache (`auth:rt:family:<familyId>`).

@note{type="warning" title="Automatic Family Revocation on Replay"}
If a previously rotated refresh token is replayed, AngkorGate immediately revokes the entire token family (`Refresh token reuse detected; session family revoked`) to contain token theft.
@end

## Passkeys (WebAuthn), TOTP MFA & Passwordless

@tabs
[WebAuthn Passkeys]
Powered by `@simplewebauthn/server` v14 under `/auth/passkey/*`:
- **Registration**: `POST /auth/passkey/register/options` and `POST /auth/passkey/register/verify`
- **Authentication**: `POST /auth/passkey/authenticate/options` and `POST /auth/passkey/authenticate/verify`
- **Management**: `GET /auth/passkey/list`, `PATCH /auth/passkey/:id`, `DELETE /auth/passkey/:id`
- **Admin Controls**: Inspect or remove user passkeys under `/auth/passkey/admin/users/:userId*`

[TOTP MFA & Backup Codes]
RFC 6238 TOTP compatible with Google Authenticator, 1Password, and Authy under `/auth/mfa/*`:
- `GET /auth/mfa/status` — Check MFA enrollment state
- `POST /auth/mfa/setup` — Generate QR code URI & encrypted secret (`MFA_ENCRYPTION_KEY`)
- `POST /auth/mfa/verify` — Activate MFA with a 6-digit TOTP code
- `POST /auth/mfa/backup-codes/regenerate` — Mint 10 single-use hashed recovery codes
- When MFA is active, `POST /auth/login` returns `{ mfaRequired: true, mfaToken }`; submit the code to `POST /auth/login/mfa`.

[Magic Link & OTP]
Passwordless flows under `/auth/passwordless/*`:
- **Magic Links**: `POST /auth/passwordless/magic-link/request` and `POST /auth/passwordless/magic-link/verify`
- **Email / SMS OTP**: `POST /auth/passwordless/otp/request` and `POST /auth/passwordless/otp/verify`
- **Dev Outbox**: In local dev without SMTP or Twilio, inspect generated links and OTP codes directly at **Console → Settings → Dev Outbox** (`/settings/dev-inbox` or `GET /system/dev-outbox`).
@end

## 5-Minute Step-Up ("Sudo") Authentication

All sensitive secrets in the Console (OIDC client secrets, OAuth provider secrets, Apple private keys, and encrypted runtime config values) are masked (`••••••••`) by default. Viewing or revealing plaintext secrets requires an active **5-minute Step-Up window** (`auth:step_up:<userId>`), enforced server-side by `StepUpService.assertVerified()` and audit-logged.

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/auth/step-up/status` | `GET` | Checks sudo status and available methods (`password`, `passkey`, `totp`, `emailOtp`) |
| `/auth/step-up/verify` | `POST` | Verifies `password`, `totp`, or `email_otp` to unlock the 5-minute window |
| `/auth/step-up/email-otp/request` | `POST` | Sends a 6-digit step-up OTP (60s cooldown, ideal for OAuth-only users) |
| `/auth/step-up/passkey/options` & `/verify` | `POST` | WebAuthn Passkey assertion step-up |
| `/auth/step-up` | `DELETE` | Immediately locks the active sudo window |
| `/admin/apps/:code/reveal-secret` | `GET` | Step-Up gated OIDC primary & secondary secret reveal |
| `/admin/oauth/providers/:code/reveal-secret` | `GET` | Step-Up gated social provider secret reveal |
| `/system/runtime-config/:key/reveal` | `GET` | Step-Up gated AES-256-GCM runtime config reveal |

## Federated Social Identity Brokering

AngkorGate supports **Google**, **GitHub**, **Discord**, **Microsoft Entra ID**, **Telegram**, and **Apple** (`src/oauth/`). Downstream apps only speak standard OIDC to AngkorGate—never needing third-party social SDKs.

- **Dynamic Strategy Hot-Reload**: OAuth credentials stored in `oauth_providers` reload dynamically without restarting `angkorgate-core`.
- **Single-Use Ticket Redemption**: Direct Console social logins issue an ephemeral **60-second ticket** redeemed server-side via `POST /auth/oauth/ticket`, so JWTs never appear in URL query strings.
- **Account Linking**: End users manage linked providers from `/account` (`/auth/oauth/me/accounts`, `POST /auth/oauth/:provider/link/start`).

## Next Steps

@linkcard{title="Client Types & OAuth 2.0 Flows" href="/guides/oauth-client-types/" description="When to choose SPA / React (Public + PKCE), Confidential Web (SSR/BFF), or M2M Service (client_credentials), plus SDK examples."}
@linkcard{title="Connect Your App to AngkorGate" href="/guides/connect-your-app/" description="Register your OIDC client in /apps, configure Redirect URIs and Web Origins, and verify Discovery."}
