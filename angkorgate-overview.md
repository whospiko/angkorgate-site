# AngkorGate IAM — Complete Codebase Overview & Technical Reference

> **"One Gateway. Every Identity."**
> An open-source, self-hostable, multi-tenant Identity & Access Management (IAM) platform built with **NestJS 12**, **TypeORM**, **`oidc-provider`**, **Next.js 16**, and **Tailwind CSS v4** — engineered to provide Keycloak-grade OIDC/OAuth 2.0, Multi-Tenant Workspaces, WebAuthn Passkeys, Step-Up Auth, RBAC, API Keys, Webhooks, and optional Workforce/CRM modules with zero-config local startup.

---

## 1. What AngkorGate Is & Architecture Overview

AngkorGate is a self-hosted **Identity & Access Management (IAM)** and **Federated Identity Broker** platform designed as a clean, developer-friendly alternative to heavy enterprise IAM suites.

### Scope, Repository & Design Philosophy
- **Repository**: `https://github.com/whospiko/angkorgate.git` (Author: `Heng Kakada`, root workspace `v0.8.6`, Core `v0.8.6`, Console `v0.8.6`, SDK packages `v0.8.6`; `MIT License`, external contributions currently closed per `README.md`).
- **Verified DevSecOps & Test Assurance**: Automated Jenkins pipeline (`Jenkinsfile`) runs a 5-tool open-source DevSecOps stack (**Gitleaks**, **Semgrep SAST**, **Trivy FS/Config + Image CVEs & CycloneDX SBOM**, **Nuclei / OWASP ZAP DAST**, and **Cosign** digest signing) alongside **675 automated tests across 100 suites** (`422` Core Jest + `190` Console + `63` across 5 `@angkorgate/*` SDKs), `smoke:sqlite` (`168` checks), and live single-container boot smoke checks.
- **Multi-Tenant Workspaces & App Ownership Isolation (`v0.8.0+`)**: Organizes applications, RBAC roles/permissions, users, API keys, webhooks, audit logs, and optional HR/ERP records into isolated workspaces (`tenants` & `tenant_members` with `OWNER`/`ADMIN`/`DEVELOPER`/`MEMBER` collaborator roles, `X-Tenant-Id` / `angkorgate_tenant` switcher, and workspace-level registration controls) while letting platform admins manage all workspaces globally.
- **Zero-Config Local Dev + Production Scale**: Uses `better-sqlite3` (`./dev.sqlite` or `:memory:`) for instant local boot without Docker or PostgreSQL, and TypeORM migrations with PostgreSQL (`pg`) + Redis (`ioredis`) for production.
- **Modular Monorepo Layout**:

```text
angkorgate/
├── package.json                  # Root workspace orchestrator (setup, dev, build, test, lint, typecheck, migrations)
├── Dockerfile                    # 3-stage single-container build (Core + Next.js standalone Console + Nginx + tini)
├── .dockerignore                 # Docker build context exclusions
├── docker/
│   ├── entrypoint.sh             # Keycloak-style CLI entrypoint (start-dev, start, --hostname, --http-port)
│   └── nginx.conf.template       # Single-origin :8080 reverse proxy routing Core (:8081) & Console (:4000)
├── angkorgate-core/              # NestJS 12 IAM Engine (Port 8080 local / 8081 in container)
│   ├── src/
│   │   ├── api-keys/             # Scoped machine API keys (ag_live_ / ag_test_, granular allowedEndpoints, PII field projections, rate limits)
│   │   ├── apps/                 # OIDC/OAuth 2.0 client application registry & dual-secret rotation
│   │   ├── audit/                # Immutable audit trail interceptor & query endpoints
│   │   ├── auth/                 # Local auth, refresh rotation + reuse detection, MFA, Passkeys, Passwordless, Step-Up, Sessions
│   │   ├── bootstrap/            # Two-phase startup configuration, runtime-env loader, and AES-256-GCM config persistence
│   │   ├── cache/                # Redis (ioredis) with automatic in-memory LRU fallback
│   │   ├── common/               # Filters, TransformInterceptor, RequestIdMiddleware, AppThrottlerGuard, DB helpers
│   │   ├── config/               # Environment & database configuration loader
│   │   ├── database/             # TypeORM data-source & 48 incremental migrations (incl. AddUserAppAccess, AddAppRbacModeAndAppPermissions, AddAppCodeToRoles, AddMultiTenantAndAppOwnership, AddApiKeyAllowedEndpoints)
│   │   ├── employees/            # Optional HR/Workforce: staff, org chart, departments, schedules, attendance, leaves, docs, position schemas
│   │   ├── notifications/        # Mail (console/SMTP), SMS (console/Twilio/webhook), and DevOutbox capture
│   │   ├── oauth/                # Inbound Social Identity Brokering (Google, GitHub, Discord, Microsoft, Telegram, Apple)
│   │   ├── oidc/                 # OpenID Connect 1.0 & OAuth 2.0 Provider (oidc-provider v9 + custom TypeORM adapter)
│   │   ├── rbac/                 # Roles, resource:action & app:resource:action permissions, per-user GRANT/REVOKE overrides, guards
│   │   ├── scopes/               # Dynamic OIDC scope-to-claim catalog
│   │   ├── setup/                # Zero-env SetupAppModule, DB/Redis probe endpoints, and live AppModule switch
│   │   ├── system/               # First-time setup, branding CMS, runtime config (AES-256-GCM secrets), Dual-Bot Telegram alerts, maintenance mode, dev bootstrap
│   │   ├── users/                # User accounts, invites, lock/unlock, activate/deactivate, admin password reset
│   │   └── webhooks/             # HMAC-SHA256 signed lifecycle webhooks with delivery history & retries
│   └── test/                     # Unit tests, PostgreSQL e2e suite, SQLite & Postgres smoke tests
├── angkorgate-console/           # Next.js 16 App Router Admin Console & Self-Service Portal (Port 4000)
│   ├── app/                      # App Router routes (/login, /setup, /dashboard, /account, /apps, /users, /rbac, etc.)
│   ├── components/               # shadcn / Base UI primitives, EntraPageHeader, SiteHeader, SiteBreadcrumbBar, AppSidebar, PortalHub, BrandLogo, SecretDisplayField
│   ├── features/                 # Feature-sliced UI modules + Server Actions
│   ├── lib/                      # API client, portal definitions, sidebar visibility, env helpers
│   ├── middleware.ts             # Route protection & transparent refresh-token rotation
│   └── public/                   # Brand logo (logo.jpeg) and gg-sans webfont files
├── packages/                     # Official TypeScript/JavaScript SDK & Framework Adapters
│   ├── sdk/                      # @angkorgate/sdk (zero runtime deps, ESM + CJS)
│   ├── react/                    # @angkorgate/react (Provider, hooks, OIDC PKCE client, <Protect>, <UserButton>)
│   ├── next/                     # @angkorgate/nextjs (App Router middleware, auth(), requireAuth(), withAngkorGateAuth())
│   ├── express/                  # @angkorgate/express (angkorgateAuth, RBAC middleware, webhook verification)
│   └── nestjs/                   # @angkorgate/nestjs (AngkorGateModule, Guards, Decorators, AngkorGateService)
├── examples/                     # 5 full-stack reference applications
│   ├── next-js-fetch/            # Next.js App Router + OIDC PKCE using pure native fetch (no SDK)
│   ├── next-sdk/                 # Next.js App Router + @angkorgate/nextjs + better-sqlite3
│   ├── nest-sdk/                 # NestJS API using @angkorgate/nestjs + @angkorgate/sdk
│   ├── simple-todo-list/         # React (Vite) + Express + TypeORM + SQLite using pure fetch
│   └── simple-todo-list-sdk/     # React (Vite) + Express + TypeORM + SQLite using @angkorgate/react + @angkorgate/express
└── docs/                         # Technical guides (how-to-use.md, nginx-cloudflare-reverse-proxy.md, network-policy.md, release.md)
```

### Verified Tech Stack
| Layer | Technologies |
| :--- | :--- |
| **Backend Core (`angkorgate-core`)** | NestJS 12, TypeScript, TypeORM, `oidc-provider` v9, `@simplewebauthn/server` v14, Passport.js, `jose`, `bcrypt`, `otplib`, `nodemailer`, `qrcode`, `@nestjs/swagger`, `@nestjs/throttler` |
| **Frontend Console (`angkorgate-console`)** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn / Base UI (`@base-ui/react`), Remixicon (`@remixicon/react`), `next-themes`, `zod`, `leaflet` |
| **Databases** | PostgreSQL 15/16+ (production via `pg` + migrations) / SQLite (zero-config dev via `better-sqlite3`) |
| **Cache & Session Store** | Redis (`ioredis`) with automatic in-memory fallback when `REDIS_ENABLED=false` |
| **SDK Tooling** | `tsup` (dual ESM + CJS + `.d.ts`), Node `tsx --test`, Web `fetch` + Web Crypto `crypto.subtle` (zero runtime dependencies in `@angkorgate/sdk`) |

---

## 2. Key Highlights & Developer Value Proposition

1. **Keycloak-Grade Dev Mode & Zero-Env Production `/setup` (`v0.2.0+`)**:
   - No Docker or PostgreSQL needed to start hacking. `DevBootstrapService` automatically creates the SQLite schema, seeds 8 system roles, 17 permissions, 8 OIDC scopes, the first-party `angkorgate-console` client (`demo-app` is opt-in via `SEED_DEMO_APPS=true`, `clinic-app` removed), and verified dev accounts for every role.
   - In production (`start`), Core supports **zero-env Setup Mode** (`src/setup/` + `src/bootstrap/runtime-env.ts`): auto-persists secrets in `/data/.angkorgate-secrets.env` (`0600`), lets admins configure & live-test PostgreSQL/SQLite and Redis inside `/setup`, saves AES-256-GCM encrypted credentials in `/data/config.json` (`0600`), runs the 43 TypeORM migrations, and hot-swaps live into `AppModule` with zero container restart.
2. **Standards-Compliant OIDC 1.0 & OAuth 2.0 Engine**:
   - Full Discovery, JWKS (`RS256`), Authorization Code + PKCE (RFC 7636), Client Credentials (M2M), Refresh Token, Token Introspection (RFC 7662), Token Revocation (RFC 7009), and RP-Initiated Logout.
   - Downstream apps integrate with standard OIDC — no third-party social SDKs needed in client services.
3. **Passwordless, Passkeys & Step-Up ("Sudo") Security**:
   - WebAuthn/FIDO2 Passkeys (Touch ID, Face ID, security keys), TOTP 2FA with 10 backup codes, Magic Links, and Email/SMS OTP.
   - All sensitive credentials in the Console are masked (`••••••••`) behind a **5-minute Step-Up window** supporting Passkey, Password, TOTP, or Email OTP.
   - Built-in **Dev Outbox** (`/settings/dev-inbox`) captures console emails, magic links, and OTP codes locally when SMTP/Twilio aren't configured.
4. **Zero-Downtime Operations & Secret Rotation**:
   - **Dual-Secret Rotation** with configurable grace windows (`1h`, `12h`, `24h`, `7d`) keeps old secrets valid as expiring secondary secrets while microservices roll over.
   - **Dynamic OAuth Strategy Reload** hot-swaps Google/GitHub/Discord/Microsoft/Telegram/Apple credentials from the database without restarting `angkorgate-core`.
   - **Live Runtime Config & Dual-Bot Telegram Alerts** (`/settings/environment`) edits Mail, SMS, **Dual-Bot Telegram Alerts** (Bot 1 Login & Security + Bot 2 System Changes), WebAuthn, Passwordless, JWT/OIDC TTLs, and Maintenance Mode in real time with AES-256-GCM at-rest encryption for secrets (left vertical category rail, mobile pill tabs, cross-category search, `?` tooltips, conditional provider panels, live TTL pills, per-bot **Send Test Alert** buttons, and sticky save bar — zero `.env` edits or restarts).
5. **Microsoft Entra Admin Center Console UI/UX & 5 Login Templates**:
   - Redesigned Console built on Fluent 2 Neutral Slate + Entra Blue (`#0F6CBD` light / `#4F9DFD` dark), angular `0px` sharp corners (`rounded-none`), pure flat elevation (`shadow-none`) with `1px` `border-border` hairlines, `48px` sticky top shell (`⌘K` search, theme toggle, health shortcut), `SiteBreadcrumbBar`, `2px` left-accent active sidebar, `<EntraPageHeader>` blade headers across all 19 dashboard routes, and a **Tenant Overview** home (`/dashboard`).
   - Switch between 5 login templates (`minimal`, `split-editorial`, `glass-aurora`, `enterprise-bento`, `terminal-cyber`) persisted via `branding.loginTemplate` (`GET/PATCH /system/branding`), with strict template resolution precedence and a `?preview=1` floating template/theme switcher pill.
   - Customize block order, visibility, style tokens, copy overrides, and showcase tiles per template in the WordPress-style **Drag-and-Drop Login Customizer** (`/settings/content/customizer`), persisted via `branding.loginCustomization`.
6. **Drop-In Full-Stack SDKs**:
   - `@angkorgate/sdk` has **zero runtime dependencies** (works on Node, Bun, Deno, Edge, browsers) and pairs with dedicated adapters for React, Next.js App Router, Express, and NestJS.
7. **Pure-IAM or Full ERP/HR Mode**:
   - Toggle **Enable ERP & HR Modules** (`enableErpHrModules`) in Content Management (`/settings/content`) to run AngkorGate strictly as a lean SSO/OIDC gateway or unlock full Staff Directory, Attendance (IP allowlist + GPS geofence), Leave Queue, Org Chart, and Customer CRM.

---

## 3. Complete Feature Breakdown (Verified from Source)

### 3.1 Authentication, Sessions & Token Security (`src/auth/`)
- **Core Auth Endpoints (`/auth/*`)**:
  - `POST /auth/login` (email or phone + password; returns tokens or `{ mfaRequired: true, mfaToken }`), `POST /auth/login/mfa`, `POST /auth/register`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/logout-all`.
  - `GET /auth/me`, `PATCH /auth/me`, `GET /auth/me/permissions`.
  - `POST /auth/change-password`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/accept-invite`.
  - Self-service Email Change (`/auth/email/change-request`, `POST`/`GET /auth/email/confirm`, `POST /auth/email/resend`, `GET /auth/email/change-status`).
- **Refresh Token Rotation & Reuse Detection**:
  - Tracks token families (`familyId`) in DB and cache (`auth:rt:family:<familyId>`). If a previously rotated refresh token is replayed, AngkorGate detects reuse (`Refresh token reuse detected; session family revoked`) and immediately revokes the entire token family.
- **Session Metadata & Management**:
  - Enriches active sessions with parsed OS, browser, device type, IP address, and last active timestamp.
  - Users can inspect sessions via `GET /auth/sessions`, revoke a single session (`DELETE /auth/sessions/:id`), or revoke all other sessions (`POST /auth/sessions/revoke-others`).
  - Admins can manage user sessions via `/users/:id/sessions`, `/users/:id/sessions/revoke-others`, `/users/:id/sessions/revoke-all`, and `DELETE /users/:id/sessions/:sessionId`.
- **Brute-Force Account Lockout**:
  - Tracks consecutive failed logins (`failedAttempts`); locks account after 5 consecutive failures (`lockedUntil`, 15-minute lockout) returning `403 Forbidden`, with admin unlock via `PATCH /users/:id/unlock`.
- **Rate Limiting**:
  - Global `AppThrottlerGuard` (`ThrottlerModule`, default 60 req/min/IP).

### 3.2 MFA, WebAuthn Passkeys & Passwordless (`src/auth/`)
- **TOTP MFA (`/auth/mfa/*`)**:
  - `GET /auth/mfa/status`, `POST /auth/mfa/setup` (QR code URI + encrypted secret), `POST /auth/mfa/verify`, `POST /auth/mfa/disable`, `POST /auth/mfa/backup-codes/regenerate` (10 single-use hashed recovery codes).
- **WebAuthn / FIDO2 Passkeys (`/auth/passkey/*`)**:
  - Powered by `@simplewebauthn/server` & `@simplewebauthn/browser`.
  - Registration (`register/options`, `register/verify`), authentication (`authenticate/options`, `authenticate/verify`), management (`GET /auth/passkey/list`, `PATCH /auth/passkey/:id`, `DELETE /auth/passkey/:id`), and admin inspection/removal (`/auth/passkey/admin/users/:userId*`).
- **Passwordless Sign-In (`/auth/passwordless/*`)**:
  - Magic Links (`magic-link/request`, `magic-link/verify`) and 6-digit Email or SMS OTP (`otp/request`, `otp/verify`).
  - Configurable TTLs, cooldowns, max OTP attempts, and optional auto-registration (`PASSWORDLESS_AUTO_REGISTER`) via Runtime Config.

### 3.3 Step-Up Verification ("Sudo Mode") & Secret Masking
- **5-Minute Step-Up Window (`auth:step_up:<userId>`, `/auth/step-up/*`)**:
  - `GET /auth/step-up/status`: Checks sudo status and available methods (`password`, `passkey`, `totp`, `emailOtp`).
  - `POST /auth/step-up/verify`: Verifies `password`, `totp`, or `email_otp`.
  - `POST /auth/step-up/email-otp/request`: Sends 6-digit step-up OTP (60s cooldown, ideal for OAuth-only users).
  - `POST /auth/step-up/passkey/options` & `POST /auth/step-up/passkey/verify`: WebAuthn assertion step-up.
  - `DELETE /auth/step-up`: Immediately locks the active sudo window.
- **Masked Secrets & Gated Reveal Endpoints**:
  - Console renders masked secrets (`••••••••`) via `SecretDisplayField` and `SecretInputField` (`components/secret-field.tsx`) paired with `StepUpVerificationDialog`.
  - Backend gates plaintext retrieval behind `StepUpService.assertVerified()` + audit logging on:
    - `GET /admin/apps/:code/reveal-secret` (OIDC client primary & secondary secrets)
    - `GET /admin/oauth/providers/:code/reveal-secret` (OAuth provider client secret / Apple private key)
    - `GET /system/runtime-config/:key/reveal` (AES-256-GCM encrypted runtime settings)

### 3.4 OpenID Connect 1.0 & OAuth 2.0 Provider (`src/oidc/`, `src/apps/`, `src/scopes/`)
- **Protocol Endpoints (`/oidc/*`)**:
  - Discovery: `GET /oidc/.well-known/openid-configuration` (and root redirect `GET /.well-known/openid-configuration`)
  - JWKS: `GET /oidc/jwks` (RS256 public keys; auto-generates 2048-bit RSA key to `oidc-keys/private.pem` if `OIDC_PRIVATE_KEY` / `OIDC_JWKS` not provided)
  - Authorization & Interaction: `GET/POST /oidc/auth`, `GET/POST /oidc/auth/:uid`, `GET/POST /oidc/interaction/:uid`, `POST /oidc/interaction/:uid/login`, `POST /oidc/interaction/:uid/token-login`, `POST /oidc/interaction/:uid/confirm`, `POST /oidc/interaction/:uid/abort`, `POST /oidc/sso-session`
  - Tokens: `POST /oidc/token` (`authorization_code`, `refresh_token`, `client_credentials`)
  - UserInfo: `GET/POST /oidc/me`
  - Introspection & Revocation: `POST /oidc/introspect` (`/oidc/token/introspection`, RFC 7662), `POST /oidc/revoke` (`/oidc/token/revocation`, RFC 7009)
  - RP-Initiated Logout: `GET/POST /oidc/session/end`
  - Reverse Proxy Trust: `oidc.proxy = true` is enabled in `OidcService` to honor `X-Forwarded-Proto` and `X-Forwarded-Host`.
- **Scopes & Claims (`src/scopes/`, `DevBootstrapService`)**:
  - Seeded scopes: `openid` (`sub`), `profile` (`name`, `preferred_username`, `given_name`, `family_name`), `email` (`email`, `email_verified`), `phone` (`phone`, `phone_verified`), `roles` (`roles`, `https://angkorgate.com/roles`), `permissions` (`permissions`, `https://angkorgate.com/permissions`), `hr:employee` (`employee`, `https://angkorgate.com/employee`), and `offline_access`.
  - Admin scope management at `/admin/scopes`.
- **Google-Aligned Default Token Lifetimes**:
  - Access Token & ID Token TTLs default to **`3600s` (1 hour)**; Refresh Token TTL defaults to **`15552000s` (180 days / 6 months)** — live-configurable in **Settings → Environment** (`/settings/environment`).
- **Client Applications (`/apps`, `/apps/[code]`, `/admin/apps/*`)**:
  - Confidential & Public PKCE (RFC 7636) client apps with a 4-step registration wizard and dedicated full-width `/apps/[code]` detail workspace (`Settings`, `Credentials`, `Scopes`, `Users`, `SDK`, `Simulator`, `Export`).
  - **Per-App User Access Assignment (`user_app_access`)**: Toggle `requireAppAssignment` per client app (`app_settings.require_app_assignment`) to restrict OIDC login, token-login, OAuth interaction callbacks, consent, and `prompt=none` silent SSO to explicitly assigned users (`403 APP_ACCESS_DENIED` / `access_denied`). Managed via `/admin/apps/:code/users*`, `/users/:id/apps`, and optional `appCodes` on user creation/invite.
  - 1-click **Keycloak JSON Import & Export**.
  - **Zero-Downtime Dual-Secret Rotation**: Mint a new primary secret while preserving the old secret as an expiring secondary secret (`1h`, `12h`, `24h`, `7d` grace windows).
  - **Multi-Framework SDK Snippet Generator** and **Live Regex & Wildcard Redirect URI Simulator**.
  - Admin OIDC settings at `/admin/oidc/settings` (`GET` / `PATCH`).

### 3.5 Pluggable Social Identity Brokering (`src/oauth/`)
- **6 Supported Providers**: **Google**, **GitHub**, **Discord**, **Microsoft Entra ID**, **Telegram**, and **Apple**.
- **Two Modes**:
  1. **Downstream App OIDC Brokering**: Downstream apps send users to `/oidc/auth` → user signs in with social provider on Console → Core links/provisions local user, attaches RBAC roles, and finishes the OIDC interaction so the downstream app receives standard AngkorGate tokens.
  2. **Direct Console Login**: Core authenticates via social provider and redirects with a single-use **60-second ephemeral ticket** redeemed server-side via `POST /auth/oauth/ticket`.
- **Dynamic Strategy Hot-Reload**: Credentials stored in `oauth_providers` are synced dynamically without restarting `angkorgate-core`.
- **Account Linking**: End users can inspect and unlink social accounts (`/auth/oauth/me/accounts`, `POST /auth/oauth/:provider/link/start`); admins can inspect/unlink user social accounts via `/admin/oauth/providers/users/:userId/accounts`.

### 3.6 RBAC, Console Access & Dynamic Sidebar (`src/rbac/`, `src/system/`)
- **8 Default System Roles (`SeedRbac`)**:
  1. `SUPER_ADMIN` — Unrestricted platform, security, RBAC, and system config access (all 17 permissions)
  2. `ADMIN` — Full operational access across users, apps, OAuth, audit, and directory (all 17 permissions)
  3. `DEVELOPER` — Client apps, OAuth/OIDC, API keys, read-only users/directory/audit (`app:*`, `oauth:*`, `apikey:*`, `user:read`, `employee:read`, `audit:read`)
  4. `MANAGER` — Team oversight, staff/leave/attendance, user read, audit visibility
  5. `HR` — Employee directory, org structure, schedules, attendance, leave queue, user read/write
  6. `ACCOUNTING` — Staff directory read, audit read
  7. `RECEPTIONIST` — Front-desk staff directory read
  8. `CUSTOMER` — Self-service `/account` portal access only (0 admin permissions)
- **17 Default `resource:action` Permissions**:
  - `user:read`, `user:write`, `user:delete`, `role:read`, `role:write`, `permission:read`, `permission:write`, `employee:read`, `employee:write`, `audit:read`, `app:read`, `app:write`, `oauth:read`, `oauth:write`, `apikey:read`, `apikey:write`, `apikey:delete`.
- **Per-User Permission Overrides**: Explicit `GRANT` or `REVOKE` exceptions computed as `(Role Permissions + User Grants) - User Revocations` (`POST/DELETE /rbac/overrides`, `GET /rbac/users/:userId/permissions`).
- **Dual-Mode Per-App RBAC (`APP_LOCAL` vs `CENTRALIZED`), Role Scoping & Portable JSON (`v0.6.1`–`v0.6.2`)**:
  - `SUPER_ADMIN`, `ADMIN`, and `DEVELOPER` can select **App-Local Roles (`APP_LOCAL`)** or **Centralized Permissions (`CENTRALIZED`)** per OIDC client in `/apps/[code]` or `PATCH /admin/apps/:code`.
  - Both **Roles** (`roles.app_code` via `1700000041000-AddAppCodeToRoles.ts`) and **Permissions** (`app:resource:action` codes) support optional `appCode` isolation (`GET /rbac/roles?appCode=...`, `GET /rbac/permissions?appCode=...`, `_global` for Platform Global defaults), plus `?appCode=` filtering & hydrated `appCodes` on `GET /users`.
  - Includes **Batch Matrix Builder** (`Create Permission → Batch Matrix`), 1-click **App Preset Seed** templates (`clinic:*` / `sc:*`), **RBAC JSON Import / Export** (`GET /rbac/export`, `POST /rbac/import`), automatic `rbac_mode` + `permissions` claims injection in `OidcService`, and `GET /oidc/clients/:code/rbac-mode`.
- **Role-Driven Console Access & Sidebar Visibility**:
  - `allowedDashboardRoles` (stored in `system_config`, configurable in Console) controls which roles can enter the Admin Center vs being redirected to `/account`.
  - `sidebarGroupRoles` + permission checks (`filterNavGroups` in `angkorgate-console/lib/sidebar-visibility.ts`) filter sidebar groups and Portal Hub cards per user.

### 3.7 API Keys Gateway & HMAC Webhooks (`src/api-keys/`, `src/webhooks/`)
- **Scoped API Keys (`/api-keys`, `/admin/api-keys/*`)**:
  - Generates `ag_live_<64-hex>` or `ag_test_<64-hex>` keys (SHA-256 hashed in DB; secret shown once on creation).
  - Supports allowed resources (`employees`, `users`), per-resource HTTP method matrices (`GET`, `POST`, `PATCH`, `DELETE`), **field-level PII projections** (e.g., withholding `dateOfBirth`, `phone`, `nationalId`, `address` on `employees`; `email`, `phone` on `users`), sparse `?fields=...` intersection, per-key rate limits, expiration dates, and instant revocation.
- **HMAC-SHA256 Webhooks (`/webhooks`, `/webhooks/*`)**:
  - Signed with `X-AngkorGate-Signature: sha256=<hex>` using `whsec_*` endpoint secrets.
  - Includes delivery history (`GET /webhooks/:id/deliveries`), connectivity test ping (`POST /webhooks/:id/test`), and delivery retry (`POST /webhooks/deliveries/:deliveryId/retry`).
  - **Verified Emitted Lifecycle Events**:
    - Employee/HR: `employee.onboarded`, `employee.updated`, `employee.terminated`
    - Leave: `leave.requested`, `leave.approved`, `leave.rejected`, `leave.cancelled`
    - Attendance: `attendance.clocked_in`, `attendance.clocked_out`
    - Test: `webhook.test`

### 3.8 Admin Console, Command Palette, Self-Service Portal & White-Label CMS
- **5 Portal Workspaces (`angkorgate-console/lib/portals.ts`)**:
  - **Admin Center (`/dashboard`)**: Cross-portal overview, live metrics, pending leave alerts, quick actions, and recent audit activity.
  - **HR & Workforce Portal (`/employees`, `/attendance`)**: Shown when `enableErpHrModules` is enabled.
  - **Identity & Access Portal (`/users`, `/rbac`, `/apps`, `/oauth-providers`, `/oidc`)**.
  - **Operations & Governance Portal (`/audit`, `/settings/*`, `/system/*`)**.
  - **Developer & API Portal (`/api-keys`, `/webhooks`, `/docs`, `/api-explorer`)**.
- **Global Command Palette (`Cmd + K` / `Ctrl + K`)**:
  - Searches users, employees, and client apps dynamically; jumps to console pages; runs quick actions (**Create API Key**, **Toggle Maintenance Mode**, **Purge Redis/Memory Cache**, **Open Help**).
- **Self-Service Account Portal (`/account`)**:
  - For end users and staff: Profile editing, Security (password change, TOTP MFA, WebAuthn Passkeys, linked social OAuth accounts), Active Sessions (OS/browser/IP + **Revoke All Other Sessions**), and Employee Workspace tab. Supports `?return_url=...&app_name=...` return button for downstream apps.
- **White-Label CMS, Login Templates & Drag-and-Drop Customizer (`/settings/content`, `/settings/content/customizer`, `/terms`, `/privacy`)**:
  - Configure `appName`, `appDescription`, `organizationName`, `logoUrl`, `faviconUrl`, `supportEmail`, `footerText`, `allowedDashboardRoles`, `enableErpHrModules`, `sidebarGroupRoles`, `loginTemplate`, and `loginCustomization` via `GET/PATCH /system/branding`.
  - **5 Switchable Login Templates (`v0.3.0`)**: `minimal` (default), `split-editorial`, `glass-aurora`, `enterprise-bento`, and `terminal-cyber`, resolved in order (`template` prop → `?template=` → `branding.loginTemplate` → `NEXT_PUBLIC_LOGIN_TEMPLATE` → `"minimal"`), with a `?preview=1` floating template & Light/Dark switcher pill.
  - **WordPress-Style Drag-and-Drop Login Customizer (`/settings/content/customizer`)**: Reorder/toggle 8 blocks (`org-badge`, `brand-header`, `announcement`, `credentials-form`, `alternative-auth`, `oauth-providers`, `security-badges`, `legal-footer`) on the live canvas or sidebar, set per-template style overrides (`accentColor`, `backgroundMode`, `backgroundColor`, `cardRadius`, `cardShadow`, `cardWidth`, `cardBlur`, `buttonStyle`), copy overrides (`customHeading`, `customSubheading`, `submitLabel`, `announcementText`, `announcementTone`, `customFooterText`, `showForgotPassword`), `splitDirection` & `showcaseOrder` (`split-editorial` / `enterprise-bento`), and preview across Desktop/Tablet/Mobile & Light/Dark modes.
- **Operations & Developer Tools**:
  - **Audit Logs (`/audit`, `/audit-logs`)**: Tamper-evident trail recorded via `AuditInterceptor` and `@Audit` metadata.
  - **Dual-Bot Live Telegram Alerting (`TelegramAlertService`)**: Bot 1 (**Login & Security Alert Bot**) tracks login success/failure across Password, MFA, Passkey, Magic Link, OTP, and OAuth; Bot 2 (**System Changes Bot**) hooks into `AuditService.log()` to classify `CREATE` / `UPDATE` / `DELETE` mutations with automatic secret scrubbing (`SENSITIVE_KEY_RE`) and `POST /system/runtime-config/test-telegram` test dispatch.
  - **System Health & Cache (`/system/health`, `/system/cache`)**: Core health, Redis vs in-memory status, and cache purge (`POST /system/cache/purge`).
  - **Maintenance Mode**: `MaintenanceMiddleware` pauses public registration and OAuth/OIDC flows with HTTP `503` while keeping admin Console access active.
  - **Interactive Swagger API Explorer (`/api-explorer` in Console, `/api` in Core)**: Includes auto-authorization script on login in Core Swagger UI.
  - **Dev Outbox (`/settings/dev-inbox`, `/system/dev-outbox`)**: Inspects locally captured emails, Magic Links, and Email/SMS OTPs without external mail/SMS providers.

### 3.9 Users Open API & Optional HR/Workforce Modules (`src/users/`, `src/employees/`)
*(HR & Workforce routes are hidden cleanly from the Console UI when `enableErpHrModules` is disabled)*
- **Users Open API (`/users*`)**: Exposes user directory (`GET /users`), detail hydration (`GET /users/:id`), create/invite, status toggles, and admin session controls via `UnifiedAuthGuard` (`x-api-key` + Bearer JWT) and `FieldProjectionInterceptor` (`?fields=...`).
- **HR & Workforce**: Staff directory, one-click **Assign as Staff**, resignation/termination (with `terminationDate` and automatic deactivation of linked auth accounts), hierarchical Org Chart, Departments tree + template seeding (`POST /departments/seed/:template`), Job Titles, Positions + custom attribute schemas (`/attribute-schemas` for `EMPLOYEE_POSITION`), Work Schedules & Overrides, Team Roster, Attendance Policies (multi-session, Wi-Fi/IP CIDR allowlist + `GET /attendance-policies/client-ip`, GPS geofence with interactive Leaflet map picker), Attendance Log correction + soft-delete/restore, Monthly Timesheet & Overtime Summary + CSV export, Leave Requests/Approvals/Policies, Public Holidays, Expiring Employee Documents upload/download, and Employee Self-Service (`/employees/me/*`).

---

## 4. Installation, Configuration & Usage Guide

### 4.1 Prerequisites
- **Node.js** 20+ and **npm**
- **PostgreSQL** 15/16+ and **Redis** 7+ (optional for local dev — SQLite + in-memory cache work out of the box)

### 4.2 Quick Start (From `angkorgate/` Root)

```bash
# 1. Copy .env.example files, generate 64-char hex JWT/MFA secrets, and install Core, Console & SDK dependencies
npm run setup

# 2. Start Core (http://localhost:8080) + Console (http://localhost:4000) in SQLite dev mode
npm run dev

# Or run Core with PostgreSQL + Console
npm run dev:postgres

# Reset local SQLite (or Postgres in non-production) dev database cleanly
npm run migrate:fresh
```

To also install dependencies for the sample apps in `examples/`:
```bash
npm run install:examples
```

### 4.3 Default Dev Accounts & Pre-Seeded OIDC Clients (SQLite Dev Mode)
On first SQLite boot (`DB_TYPE=sqlite`, `CREATE_DEV_ADMIN=true`), `DevBootstrapService` seeds:

- **Default Password**: `process.env.ADMIN_PASSWORD || "admin1234"`
- **Seeded Role Accounts**:
  - `ADMIN`: `admin@angkorgate.local` (or `process.env.ADMIN_EMAIL`)
  - `SUPER_ADMIN`: `super-admin@angkorgate.local`
  - `DEVELOPER`: `developer@angkorgate.local`
  - `MANAGER`: `manager@angkorgate.local`
  - `HR`: `hr@angkorgate.local`
  - `ACCOUNTING`: `accounting@angkorgate.local`
  - `RECEPTIONIST`: `receptionist@angkorgate.local`
  - `CUSTOMER`: `customer@angkorgate.local`
- **Pre-Seeded OIDC Client Apps**:
  - `angkorgate-console` (Public SPA client with PKCE — seeded by default)
  - `demo-app` *(opt-in via `SEED_DEMO_APPS=true`)* (Public client configured for `https://oidcdebugger.com/debug` and `http://localhost:3001/callback`; `clinic-app` removed)

*(In PostgreSQL mode, schema is managed via `npm run migration:run` and first-time admin onboarding uses the Console `/setup` wizard.)*

### 4.4 Environment Configuration

**`angkorgate-core/.env.example`** (Key Variables):
```env
NODE_ENV=development
PORT=8080
APP_WEB_URL=http://localhost:4000
CONSOLE_URL=http://localhost:4000

# Database (sqlite or postgres)
DB_TYPE=sqlite
DB_SQLITE_DATABASE=./dev.sqlite
# DB_HOST=localhost
# DB_PORT=5432
# DB_USERNAME=angkorgate
# DB_PASSWORD=change_me_in_production
# DB_NAME=angkorgate

# Redis (optional)
REDIS_ENABLED=false
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_KEY_PREFIX=angkorgate:

# Secrets & Token Lifetimes
JWT_ACCESS_SECRET=<generated-64-char-hex>
JWT_REFRESH_SECRET=<generated-64-char-hex>
JWT_ACCESS_TTL=3600s
JWT_REFRESH_TTL=180d
MFA_ENCRYPTION_KEY=<generated-64-char-hex>

# OIDC & WebAuthn
OIDC_ISSUER=http://localhost:8080/oidc
WEBAUTHN_RP_NAME=AngkorGate
WEBAUTHN_RP_ID=localhost
WEBAUTHN_ORIGINS=http://localhost:4000,http://localhost:3000,http://localhost:8080,http://127.0.0.1:4000,http://127.0.0.1:3000
```
*(If `OIDC_PRIVATE_KEY` and `OIDC_JWKS` are omitted, `angkorgate-core` generates a 2048-bit RSA key pair on startup at `angkorgate-core/oidc-keys/private.pem`.)*

**`angkorgate-console/.env.example`**:
```env
CORE_API_URL=http://localhost:8080
NEXT_PUBLIC_CORE_API_URL=http://localhost:8080
NEXT_PUBLIC_CONSOLE_URL=http://localhost:4000
# Optional fallback login template: minimal | split-editorial | glass-aurora | enterprise-bento | terminal-cyber
# NEXT_PUBLIC_LOGIN_TEMPLATE=minimal
```

### 4.5 Official SDK & Framework Packages (`packages/*`)

All 5 packages build dual ESM + CJS + `.d.ts` bundles via `tsup` (`npm run build:packages` from root):

1. **`@angkorgate/sdk`** (`packages/sdk`) — Framework-agnostic client with **zero runtime dependencies**:
   - `AngkorGateClient`: `verifyToken()` (local JWKS RS*/PS*/ES* verification, `/oidc/me`, `/oidc/introspect`, and `x-api-key` verification), `getDiscovery()`, `getClientCredentialsToken()`, `introspectToken()`, `revokeToken()`, `getOpenApiSpec()`, direct auth (`login`, `loginMfa`, `register`, `refresh`, `logout`, `logoutAll`, `getMe`, `listSessions`, etc.), Users Open API & app-access helpers (`listUsers`, `getUser`, `createUser`, `inviteUser`, `updateUser`, `deleteUser`, `listUserApps`, `setUserApps`, etc.), plus resource namespaces (`.auth`, `.oidc`, `.employees`, `.users`, `.rbac`, `.webhooks`, `.audit`, `.apiKeys`, `.apps`, `.scopes`, `.system`).
   - OIDC/PKCE helpers: `randomBase64Url`, `createPkceChallenge`, `buildAuthorizationUrl`, `exchangeAuthorizationCode`, `refreshAccessToken`, `buildEndSessionUrl`, `decodeJwtPayload`, `isJwtUnexpired`.
   - RBAC & Webhook helpers: `hasRole`, `hasAnyRole`, `hasAllRoles`, `hasPermission`, `hasAnyPermission`, `hasAllPermissions`, `verifyWebhookSignature`.

2. **`@angkorgate/react`** (`packages/react`) — Drop-in React 18/19 OIDC/PKCE SDK:
   - Provider: `<AngkorGateProvider clientId baseUrl consoleUrl ... />`
   - Hooks: `useAngkorGate()`, `useAuth()`, `useUser()`, `useSession()`, `useRequireAuth()`, `useAuthFetch()` / `createAuthFetch()`.
   - Components: `<AuthLoading>`, `<SignedIn>`, `<SignedOut>`, `<Protect>`, `<SignInButton>`, `<SignOutButton>`, `<RedirectToSignIn>`, `<OidcCallback>`, `<UserButton>`, `<UserProfile>`.

3. **`@angkorgate/nextjs`** (`packages/next`) — Next.js App Router (14+) SDK:
   - Client re-exports from `@angkorgate/react`.
   - Server entrypoint `@angkorgate/nextjs/server`: `angkorgateMiddleware()` (JWT JWKS verification + opaque fallback + transparent refresh), `auth()`, `currentUser()`, `requireAuth()`, `withAngkorGateAuth()`, `verifyAngkorGateRequest()`, `verifyAngkorGateToken()`.

4. **`@angkorgate/express`** (`packages/express`) — Express.js (4.18+ / 5.x) middleware:
   - `createAngkorGateExpress(options)` or standalone `angkorgateAuth()`, `requireRole()`, `requireAllRoles()`, `requirePermission()`, `requireAllPermissions()`, `requireRoleOrPermission()`, and `angkorgateWebhook()` (verifies `X-AngkorGate-Signature`).

5. **`@angkorgate/nestjs`** (`packages/nestjs`) — NestJS (10+) module & guards:
   - `AngkorGateModule.forRoot()` / `forRootAsync()`, `AngkorGateService` (automatic cached M2M token resolution + full SDK namespaces), `AngkorGateAuthGuard`, `AngkorGateRolesGuard`, `AngkorGatePermissionsGuard`, `AngkorGateWebhookGuard`, and decorators (`@Public()`, `@OptionalAuth()`, `@Roles()`, `@RequireAllRoles()`, `@RequirePermissions()`, `@RequireAllPermissions()`, `@CurrentAuthUser()`, `@AngkorGateWebhook()`).

### 4.6 Reference Examples (`examples/*`)
| Directory | Stack | Purpose | Ports |
| :--- | :--- | :--- | :--- |
| `examples/next-js-fetch` | Next.js App Router + `better-sqlite3` | Pure native `fetch` OIDC PKCE + middleware + Todo API (no SDK) | `3001` |
| `examples/next-sdk` | Next.js App Router + `@angkorgate/nextjs` + `better-sqlite3` | Drop-in Next.js middleware, `<Protect>`, `verifyAngkorGateRequest` | `3001` |
| `examples/nest-sdk` | NestJS + `@angkorgate/nestjs` + `@angkorgate/sdk` | Guarded API, CRM/HR sharing, OpenAPI spec, HMAC webhook handler | API port |
| `examples/simple-todo-list` | React (Vite) + Express + TypeORM + SQLite | Full-stack SPA + API using pure `fetch` OIDC PKCE + Swagger (`/docs`) | FE `3001`, BE `4001` |
| `examples/simple-todo-list-sdk` | React (Vite) + Express + TypeORM + SQLite | Full-stack SPA + API using `@angkorgate/react` + `@angkorgate/express` | FE `3001`, BE `4001` |

### 4.7 Single-Command Docker (`start-dev` & `start`) & Reverse Proxy (`Dockerfile`, `docker/`, `docs/nginx-cloudflare-reverse-proxy.md`)

#### Single-Container Architecture (`Dockerfile` + `docker/`)
- **Multi-stage build (`node:22-bookworm-slim`)**:
  - `core-builder`: builds `angkorgate-core` (`npm run build && npm prune --omit=dev`).
  - `console-builder`: builds `angkorgate-console` (`output: "standalone"`) with `NEXT_PUBLIC_CORE_API_URL=__SAME_ORIGIN__` and `NEXT_PUBLIC_CONSOLE_URL=__SAME_ORIGIN__` so `angkorgate-console/lib/env.ts` (`getPublicCoreUrl()`, `getConsoleUrl()`) resolves `window.location.origin` dynamically in the browser — one image works across `127.0.0.1:8080`, `localhost:8080`, custom ports, and reverse proxies without rebuilds.
  - `runtime`: installs `nginx-light`, `tini`, and `curl`, runs `angkorgate-core` on internal `127.0.0.1:8081`, `angkorgate-console` standalone server (`CORE_API_URL=http://127.0.0.1:8081`) on `127.0.0.1:4000`, and Nginx gateway on `:8080` (`EXPOSE 8080`, `VOLUME ["/data"]`).
- **Nginx Gateway Routing (`docker/nginx.conf.template`)**:
  - Preserves `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`, `X-Real-IP`, WebSocket upgrades, and disables proxy buffering on OIDC/auth redirects.
  - Exact disambiguation prevents route collisions on `:8080`: Console keeps `= /oidc`, `= /oidc/discovery`, `= /rbac`, `= /system/health`, `= /system/cache`, `/auth/sso`, `/auth/callback`, `/auth/magic-link`, and browser HTML/RSC/Server-Action requests on shared paths (`/users`, `/employees`, `/webhooks`, `/auth/accept-invite`); Core handles `/.well-known/`, `/oidc/*`, `/api`, `/api/*`, `/api-json`, `/admin/*`, `/auth/*`, `/rbac/*`, `/system/*`, and API requests carrying `Authorization`, `x-api-key`, non-GET non-Server-Action methods, or `application/json` without `text/html`/`RSC`.
- **Keycloak-Style CLI Entrypoint (`docker/entrypoint.sh`)**:
  - Prebuilt multi-arch GHCR image: `ghcr.io/whospiko/angkorgate:latest` (or build locally with `docker build -t angkorgate:latest .`)
  - **Dev Mode (`start-dev`, default)**:
    ```bash
    docker run --rm --pull always -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev
    ```
    Auto-generates and persists `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `MFA_ENCRYPTION_KEY` in `/data/.angkorgate-dev-secrets.env`, symlinks `/app/angkorgate-core/oidc-keys` → `/data/oidc-keys`, sets `DB_TYPE=sqlite`, `DB_SQLITE_DATABASE=/data/angkorgate.sqlite`, `REDIS_ENABLED=false`, `CREATE_DEV_ADMIN=true`, `COOKIE_SECURE=false` (unless `--hostname=https://...`), `TRUST_PROXY=1`, and supports `AG_BOOTSTRAP_ADMIN_EMAIL` / `AG_BOOTSTRAP_ADMIN_PASSWORD` (default `admin@angkorgate.local` / `admin1234`), `--hostname=<url>` (or `AG_PUBLIC_URL`), and `--http-port=<port>`.
  - **Production Mode (`start` — Zero-Env Capable + Optional Explicit Overrides)**:
    In `v0.2.0+` / `v0.3.0`, `start` can launch with **zero environment variables**: `entrypoint.sh` auto-persists `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `MFA_ENCRYPTION_KEY` in `${AG_DATA_DIR}/.angkorgate-secrets.env` (`0600`, where `AG_DATA_DIR` defaults to `/data`), sets `AG_COOKIE_SECURE_AUTO=true` (auto-aligning `COOKIE_SECURE` to `https://` vs `http://` from `--hostname` or `/setup` `serverUrl`), and boots `SetupAppModule` into `/setup` when neither `/data/config.json` nor `DB_HOST`/`DB_SQLITE_DATABASE` is present. Submitting `/setup` tests DB/Redis connectivity, runs all 43 TypeORM migrations (for PostgreSQL, including `1700000039000-AddUserAppAccess.ts`, `1700000040000-AddAppRbacModeAndAppPermissions.ts`, and `1700000041000-AddAppCodeToRoles.ts`), writes `/data/config.json` (`0600` with AES-256-GCM `passwordEncrypted`), and switches live to `AppModule`. Explicit env vars (`DB_*`, `REDIS_*`, `JWT_*`, `MFA_ENCRYPTION_KEY`) always override persisted files, and `entrypoint.sh` runs `typeorm migration:run` on subsequent boots when PostgreSQL is configured (unless `AG_SKIP_MIGRATIONS=true`). `Dockerfile` uses a setup-aware `HEALTHCHECK` (`setupMode: true` skips the `/oidc/.well-known/openid-configuration` probe).
- **Runtime Cookie & Proxy Controls**:
  - `COOKIE_SECURE` / `AG_COOKIE_SECURE_AUTO`: `"false"`/`"0"` allows plain HTTP cookies in `start-dev`; in `start` without explicit `COOKIE_SECURE`, `AG_COOKIE_SECURE_AUTO=true` derives it automatically from `--hostname` or `/setup` `serverUrl`.
  - `TRUST_PROXY` (`angkorgate-core/src/bootstrap/configure-app.ts`): configures Express `app.set('trust proxy', ...)` (`true`, numeric hop count, `false`, or default `1`).

#### Production Container Launch (`start` — Step-by-Step)
In `start` mode (`docker/entrypoint.sh`), `CREATE_DEV_ADMIN` is `false` (no seeded `admin1234` accounts), `CORE_NODE_ENV` defaults to `production`, and `AG_DATA_DIR` defaults to `/data`.

1. **Create an isolated Docker network & private PostgreSQL 16 + Redis 7** (optional if selecting SQLite / In-Memory in `/setup`; no public `5432` or `6379` host ports):
   ```bash
   docker network create angkorgate-net

   docker run -d --name angkorgate-db --network angkorgate-net --restart unless-stopped \
     -e POSTGRES_USER=angkorgate -e POSTGRES_PASSWORD="<db-pass>" -e POSTGRES_DB=angkorgate \
     -v angkorgate_pgdata:/var/lib/postgresql/data postgres:16-alpine

   docker run -d --name angkorgate-redis --network angkorgate-net --restart unless-stopped \
     -v angkorgate_redis:/data redis:7-alpine
   ```
2. **Launch `ghcr.io/whospiko/angkorgate:latest start` with zero env vars** (or pass explicit `DB_*`, `REDIS_*`, `JWT_*`, `MFA_ENCRYPTION_KEY`, `TRUST_PROXY=2`, `COOKIE_SECURE=true`, `--hostname=https://auth.yourdomain.com` overrides):
   ```bash
   docker run -d --name angkorgate --pull always --network angkorgate-net --restart unless-stopped \
     -p 127.0.0.1:8080:8080 \
     -v angkorgate_data:/data \
     -v angkorgate_uploads:/app/angkorgate-core/uploads \
     ghcr.io/whospiko/angkorgate:latest start
   ```
3. **Front with an HTTPS Reverse Proxy** (Nginx / Caddy / Traefik + Cloudflare Full Strict TLS) proxying to `http://127.0.0.1:8080` with `X-Forwarded-Proto`, `X-Forwarded-Host`, `proxy_buffering off` (set `-e TRUST_PROXY=2` if adding an external proxy hop).
4. **Complete First-Time Onboarding at `/setup`**: Open `https://auth.yourdomain.com/setup` to configure Database Settings + Test Database Connection, Cache Settings + Test Redis Connection, General & Application Settings (`Server Base URL`), and the permanent root `ADMIN` account (`SetupModeService.completeSetup()` persists `/data/config.json`, hot-swaps live into `AppModule`, and locks `/setup` with `403`), then configure Mail/SMS/TTLs in **Settings → Environment** (`/settings/environment`) and branding or `enableErpHrModules` in **Settings → Content Management** (`/settings/content`).

#### Kubernetes Multi-Replica Production Blueprint
When running `ghcr.io/whospiko/angkorgate:latest start` with `replicas >= 2` in Kubernetes:
1. **Stateless OIDC Signing Keys**: Supply `OIDC_PRIVATE_KEY` or `OIDC_JWKS` via a Kubernetes `Secret` (`OidcService.resolveJwks()` in `angkorgate-core/src/oidc/services/oidc.service.ts` loads `OIDC_JWKS` or `OIDC_PRIVATE_KEY` before falling back to `oidc-keys/private.pem` on disk) so pods do not generate conflicting RSA keys or require a `ReadWriteMany` PVC.
2. **Race-Free Database Migrations**: Set `AG_SKIP_MIGRATIONS=true` on the `Deployment` pods and run TypeORM migrations once per release in a dedicated Kubernetes `Job` (or init/pre-upgrade hook) executing `node ./node_modules/.bin/typeorm migration:run -d dist/database/data-source.js`.
3. **Shared Distributed State & HR Uploads**: Enable `REDIS_ENABLED=true` (`REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`) so refresh token families, OAuth ephemeral tickets, and 5-minute step-up sudo windows are shared across all pods. If HR employee document uploads are enabled (`enableErpHrModules=true`), mount shared storage (`RWX` PVC) at `/app/angkorgate-core/uploads` (or `EMPLOYEE_DOCS_DIR`).
4. **Proxy, TLS & Cookies**: Set `COOKIE_SECURE=true`, `TRUST_PROXY=true` (or exact proxy hop count such as `2` when fronted by Ingress + internal Nginx), `AG_PUBLIC_URL=https://auth.example.com`, `OIDC_ISSUER=https://auth.example.com/oidc`, `WEBAUTHN_RP_ID=auth.example.com`, and `WEBAUTHN_ORIGINS=https://auth.example.com`.
5. **Health Probes & Ingress**: Configure `readinessProbe` on `GET /system/setup-status` and `livenessProbe` on `GET /oidc/.well-known/openid-configuration` (port `8080`), terminate TLS via `cert-manager`, and set `nginx.ingress.kubernetes.io/proxy-buffer-size: "16k"` (and `"128k"` if large OIDC/cookie headers are expected) on the Ingress.

#### External Nginx + Cloudflare Reverse Proxy (`docs/nginx-cloudflare-reverse-proxy.md`)
- Documents running `angkorgate-core` and `angkorgate-console` inside a private Docker bridge network (`angkorgate-net`) behind Nginx + Cloudflare (`Full (Strict)` SSL mode).
- Nginx routes `/oidc/`, `/api/`, and `/.well-known/` to `angkorgate-core:8080` with `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-Port`, and `proxy_buffering off`, while routing `/` to `angkorgate-console` — eliminating CORS friction and exposing a single origin (`OIDC_ISSUER=https://your-domain/oidc`).

### 4.8 Attendance Network Policy (`docs/network-policy.md`)
- When testing Wi-Fi/IP attendance policies locally (`localhost:4000` → `localhost:8080`), browsers connect over loopback (`127.0.0.1`) rather than the machine's Wi-Fi LAN subnet (`192.168.0.x/24`).
- Core provides `GET /attendance-policies/client-ip` and Console (`/attendance`) includes a **Detect Current IP** button in the Policy Builder so developers can add `127.0.0.1` alongside LAN CIDRs during local testing.

### 4.9 Verification & Testing Commands (From `angkorgate/` Root)
```bash
npm test            # Run Core (Jest), Console (tsx --test), and all 5 SDK package test suites
npm run smoke:sqlite   # Full in-memory SQLite system smoke test in Core
npm run smoke:postgres # PostgreSQL system smoke test
npm run typecheck   # TypeScript check across Console and all 5 SDK packages
npm run lint        # oxlint (Core) + ESLint (Console)
npm run build       # Build SDK packages, Core, and Console
```

### 4.10 API Response Envelope, Error Format & Rate Limits (`src/common/`)
- **Response Envelope (`TransformInterceptor`)**: All Core REST endpoints (except `@SkipTransform()` routes such as `/`, `/.well-known/openid-configuration`, `/oidc/*`, `/auth/oauth/:provider`, and document binary downloads) return:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Resource retrieved successfully",
    "data": {},
    "meta": { "timestamp": "...", "path": "...", "requestId": "...", "durationMs": 4 }
  }
  ```
- **Error Envelope (`AllExceptionsFilter`)**: Errors return `{ "success": false, "statusCode": 4xx|5xx, "message": "...", "error": "...", "details": ..., "meta": { ... } }`. PostgreSQL `QueryFailedError` codes are mapped cleanly (`23505` unique violation → `409 Conflict`, `23503`/`23502`/`23514`/`22P02` → `400 Bad Request`).
- **OpenAPI Spec**: Live OpenAPI 3.0 JSON is served at `GET /api-json` and interactive Swagger UI at `GET /api`.
- **Rate Limiting (`AppThrottlerGuard`)**:
  - Global default: **60 req/min/IP**
  - `POST /auth/login`, `POST /auth/reset-password`, `POST /auth/accept-invite`, `POST /auth/passwordless/*/request`, `POST /auth/mfa/setup`, `POST /auth/mfa/disable`: **5 req/min/IP**
  - `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/mfa/backup-codes/regenerate`, `POST /auth/step-up/email-otp/request`, `POST /auth/email/change-request`: **3 req/min/IP**
  - `POST /auth/resend-verification`, `POST /auth/email/resend`: **2 req/min/IP**
  - `POST /auth/login/mfa`, `POST /auth/verify-email`, `POST /auth/mfa/verify`, `POST /auth/passwordless/*/verify`, `POST /auth/step-up/verify`, `POST /auth/step-up/passkey/verify`, `GET/POST /auth/email/confirm`: **10 req/min/IP**

### 4.11 Complete Live Runtime Settings Reference (`runtime-config.constants.ts`)
43 live-editable keys across 7 categories (sensitive keys encrypted at rest with **AES-256-GCM** using `MFA_ENCRYPTION_KEY` and gated behind Step-Up reveal at `GET /system/runtime-config/:key/reveal`), managed in the Entra-styled **Environment & Providers** console (`/settings/environment`) featuring a left vertical category rail (`lg+`) + mobile pill tabs with live status badges, cross-category search, `?` env key/description tooltips, conditional Mail/SMS provider panels, Dual-Bot Telegram cards with **Send Test Alert** (`POST /system/runtime-config/test-telegram`), live TTL duration pills (`= 1h`, `= 180d`), and a sticky unsaved-changes bar:
- **`mail`**: `MAIL_PROVIDER` (`console` | `smtp`), `MAIL_FROM`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS` *(secret)*
- **`sms`**: `SMS_PROVIDER` (`console` | `twilio` | `webhook`), `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` *(secret)*, `TWILIO_FROM_NUMBER`, `SMS_WEBHOOK_URL`, `SMS_WEBHOOK_SECRET` *(secret)*
- **`telegram`**: `TELEGRAM_LOGIN_BOT_ENABLED` (`false`), `TELEGRAM_LOGIN_BOT_TOKEN` *(secret)*, `TELEGRAM_LOGIN_CHAT_ID`, `TELEGRAM_LOGIN_THREAD_ID`, `TELEGRAM_LOGIN_ALERT_SUCCESS` (`true`), `TELEGRAM_LOGIN_ALERT_FAILURE` (`true`), `TELEGRAM_AUDIT_BOT_ENABLED` (`false`), `TELEGRAM_AUDIT_BOT_TOKEN` *(secret)*, `TELEGRAM_AUDIT_CHAT_ID`, `TELEGRAM_AUDIT_THREAD_ID`, `TELEGRAM_AUDIT_INCLUDE_DELETE` (`true`)
- **`passwordless`**: `PASSWORDLESS_MAGIC_LINK_ENABLED`, `PASSWORDLESS_EMAIL_OTP_ENABLED`, `PASSWORDLESS_SMS_OTP_ENABLED`, `APP_WEB_URL`, `PASSWORDLESS_AUTO_REGISTER`, `PASSWORDLESS_MAGIC_LINK_TTL_MINUTES` (`15`), `PASSWORDLESS_OTP_TTL_MINUTES` (`10`), `PASSWORDLESS_COOLDOWN_SECONDS` (`60`), `PASSWORDLESS_MAX_OTP_ATTEMPTS` (`5`)
- **`webauthn`**: `WEBAUTHN_ENABLED`, `WEBAUTHN_RP_NAME`, `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGINS`
- **`auth`**: `JWT_ACCESS_TTL` (`3600`), `JWT_REFRESH_TTL` (`15552000`), `OIDC_ACCESS_TOKEN_TTL` (`3600`, clamped `60–86400`), `OIDC_REFRESH_TOKEN_TTL` (`15552000`, clamped `300–31536000`), `OIDC_ID_TOKEN_TTL` (`3600`, clamped `60–86400`)
- **`system`**: `MAINTENANCE_MODE` (`false`)

### 4.12 Production Hardening Checklist
1. **Database & Setup**: Set `NODE_ENV=production`, `DB_TYPE=postgres`, `CREATE_DEV_ADMIN=false`, run `npm run migration:run`, and onboard the root admin via `/setup`.
2. **Cryptographic Secrets**: Supply distinct 64-character hex secrets for `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `MFA_ENCRYPTION_KEY`, plus explicit `OIDC_PRIVATE_KEY` or `OIDC_JWKS` for stateless multi-instance deployments.
3. **Distributed Cache**: Enable `REDIS_ENABLED=true` so refresh token families, OAuth ephemeral tickets, and 5-minute step-up sudo windows share state across replicas.
4. **Domain & WebAuthn Alignment**: Match `OIDC_ISSUER`, `APP_WEB_URL`, `CONSOLE_URL`, `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGINS`, `NEXT_PUBLIC_CORE_API_URL`, and `NEXT_PUBLIC_CONSOLE_URL` to your single-origin HTTPS domain.
5. **Reverse Proxy & TLS**: Terminate TLS via Nginx (`proxy_buffering off`, `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-Port`) and Cloudflare **Full (Strict)** SSL (never Flexible).
6. **Pure-IAM Surface Reduction**: Toggle `enableErpHrModules` off in **Settings → Content Management** (`/settings/content`) if HR/Workforce and CRM menus are not needed.

---

## 5. Visual Assets & Console UI Pages Available for Showcase

### 5.1 Existing Static Visual Assets in `angkorgate/`
There are **no pre-captured screenshots** in `angkorgate/`. The existing static visual/font assets are:
- **Brand Logo**: `/Users/hengkakada/FreelaneProject/clinic/angkorgate/angkorgate-console/public/logo.jpeg` (`1.9 MB` JPEG, referenced in root `Readme.md` and `BrandLogo` fallback).
- **Favicon**: `/Users/hengkakada/FreelaneProject/clinic/angkorgate/angkorgate-console/app/favicon.ico` (`25 KB`).
- **Custom Fonts**: `/Users/hengkakada/FreelaneProject/clinic/angkorgate/angkorgate-console/public/fonts/gg-sans/ggsans-{400,500,600,700,800}.woff2` alongside `Google_Sans` and `JetBrains_Mono` loaded via `next/font/google` in `angkorgate-console/app/layout.tsx`.

### 5.2 Console Design System & Tokens (`angkorgate-console/app/globals.css`, `.agents/skills/angkorgate-console-design/SKILL.md`)
- **Framework**: Tailwind CSS v4 + shadcn / Base UI (`base-luma`, `@base-ui/react`) + Remixicon (`@remixicon/react`).
- **Aesthetic**: **Microsoft Entra Admin Center (Fluent 2 Neutral Slate + Entra Blue)** adapted into an **Angular Sharp (`0px` / `rounded-none`) + Pure Flat (`shadow-none`, `1px` `border-border`)** architecture.
- **Palette**:
  - **Light**: `#FAF9F8` background / `#FFFFFF` card / `#F3F2F1` sidebar / `#E1DFDD` border / `#0F6CBD` Entra Blue primary.
  - **Dark**: `#141414` background / `#1F1F1F` card / `#1B1A19` sidebar / `#323130` border / `#4F9DFD` Entra Blue primary.
- **Typography**: `Google Sans` (`--font-sans`, `--font-heading`) for UI and blade headings; `JetBrains Mono` (`--font-mono`) for technical metadata, badges, IDs, and tokens.
- **Shell & Blade Pattern**: `48px` (`h-12`) sticky `SiteHeader` with `AppLauncherMenu`, `⌘K` centered search trigger, theme toggle, and `/system/health` shortcut; `SiteBreadcrumbBar`; `AppSidebar` with `2px` left Entra Blue active indicator (`border-l-2 border-primary bg-primary/10`); and standardized `<EntraPageHeader>` blades across all 19 dashboard routes.

### 5.3 Console UI Routes (`angkorgate-console/app/`)
The Console runs on **`http://localhost:4000`** (with Core on **`http://localhost:8080`**) and exposes these pages for live inspection or screenshot capture:
- **Public & Auth Flows**: `/login` (password, passkeys, magic link/OTP, social OAuth, OIDC interaction prompt), `/setup` (first-time wizard), `/auth/magic-link`, `/auth/accept-invite`, `/docs` (built-in reference), `/terms`, `/privacy`.
- **Self-Service Portal**: `/account` (Profile, Security/MFA/Passkeys/Linked OAuth, Active Sessions, Workspace).
- **Admin Center & Portals**:
  - `/dashboard` — **Tenant Overview** (`EntraPageHeader`, Tenant Essentials grid, RBAC-filtered Common Identity Tasks, KPI metrics, Recent Audit Activity, Portal Hub, `Cmd+K` Command Palette)
  - `/apps` & `/apps/[code]` — OIDC Client Applications, 4-step wizard, dedicated full-width client workspace (`Settings`, `Credentials`, `Scopes`, `Users` assignment, `SDK`, `Simulator`, `Export`), Keycloak JSON import/export, Dual-Secret Rotation
  - `/users` & `/users/[id]` — User management with Target Application scoping (`All Users`, `Global / Unassigned`, per-app `appCodes`), clickable App Access column, invites, application access (`Applications` tab), session revocation, lock/unlock
  - `/rbac` — Roles & Permissions matrix with Target Application scoping, Batch Matrix Builder, App Preset Seed, JSON Import/Export (`GET /rbac/export`, `POST /rbac/import`), and per-user `GRANT`/`REVOKE` overrides
  - `/oauth-providers` — Social identity providers (Google, GitHub, Discord, Microsoft, Telegram, Apple)
  - `/oidc` & `/oidc/discovery` — OIDC provider settings, Discovery JSON & JWKS viewer
  - `/api-keys` — Scoped API Keys & PII field projection builder
  - `/webhooks` — HMAC Webhook endpoints & delivery logs
  - `/api-explorer` — Embedded Swagger OpenAPI explorer
  - `/audit` — Immutable audit log viewer
  - `/settings/content` — White-label branding, `allowedDashboardRoles`, `enableErpHrModules` toggle, `sidebarGroupRoles`, and 5-template Login Picker
  - `/settings/content/customizer` — WordPress-style Drag-and-Drop Login Customizer (block ordering, per-template style/copy overrides, split showcase tiles, Desktop/Tablet/Mobile & Light/Dark preview)
  - `/settings/environment` — Entra-styled Live Runtime Config across 7 categories & 43 keys (vertical category rail + mobile pill tabs, live status badges, cross-category search, `?` tooltips, conditional Mail/SMS cards, **Telegram Alerts** dual-bot cards with **Send Test Alert**, live TTL duration pills, sticky save bar)
  - `/settings/dev-inbox` — Dev Outbox viewer for local Magic Links & OTPs
  - `/system/health` & `/system/cache` — Core health & Redis/Memory cache metrics
  - `/employees` & `/attendance` — HR Staff Directory, Org Chart, Departments, Leave Queue, Attendance & GPS Geofence / IP Policy Builder (when ERP/HR is enabled)

### 5.4 Local Screenshot Capture Feasibility
- **Core (`:8080`) and Console (`:4000`) are running locally right now** in SQLite dev mode (`GET http://localhost:8080/system/setup-status` returns `isInitialized: true`, `http://localhost:4000/login` returns HTTP `200`).
- **Google Chrome** is installed at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` (can be launched headless to capture real screenshots using dev credentials `admin@angkorgate.local` / `admin1234` or `super-admin@angkorgate.local` / `admin1234`).
- **High-value Console screens for showcase & docs**:
  - Already captured in `web/public/images/`: `/dashboard`, `/apps`, `/rbac`, `/api-keys`, `/login`.
  - Additional high-value screens available to capture for both `web` and `doc`: `/account` (self-service portal), `/oauth-providers` (6 social providers), `/audit` (audit trail), `/settings/content` (White-Label CMS & `enableErpHrModules` toggle), `/settings/environment` (live Runtime Config & TTLs), `/settings/dev-inbox` (Dev Outbox), `/api-explorer` (Swagger UI).
- *Note*: The currently running local SQLite instance has custom test branding (`appName: "AngkorGate Phnom Penh"`), whereas fresh installs default to `"AngkorGate"` and `/logo.jpeg`.
