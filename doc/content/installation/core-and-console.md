---
title: Core & Console Setup
description: Configure AngkorGate Core and Console .env variables, SQLite vs PostgreSQL migrations, Redis caching, WebAuthn origins, and white-label CMS settings.
order: 1
---

AngkorGate consists of two primary applications configured via `.env` files (auto-scaffolded from `.env.example` when you run `npm run setup`) plus live runtime configuration stored encrypted in the database.

## Environment Files

@tabs
[Core (apps/core/.env)]
```env {title="apps/core/.env.example"}
# Server & URLs
NODE_ENV=development
PORT=8080
APP_WEB_URL=http://localhost:4000
CONSOLE_URL=http://localhost:4000

# Database (sqlite for local dev, postgres for production)
DB_TYPE=sqlite
DB_SQLITE_DATABASE=./dev.sqlite
DB_LOGGING=false

# PostgreSQL (used when DB_TYPE=postgres)
# DB_HOST=localhost
# DB_PORT=5432
# DB_USERNAME=angkorgate
# DB_PASSWORD=change_me_in_production
# DB_NAME=angkorgate

# Redis Cache & Distributed Sessions (optional in local dev)
REDIS_ENABLED=false
REDIS_HOST=localhost
REDIS_PORT=6379
# REDIS_PASSWORD=
REDIS_DB=0
REDIS_KEY_PREFIX=angkorgate:
REDIS_DEFAULT_TTL=300

# JWT & Encryption Secrets (auto-generated 64-char hex by npm run setup)
JWT_ACCESS_SECRET=<64-char-hex>
JWT_REFRESH_SECRET=<64-char-hex>
JWT_ACCESS_TTL=3600s
JWT_REFRESH_TTL=180d
MFA_ENCRYPTION_KEY=<64-char-hex>

# OIDC Provider
OIDC_ISSUER=http://localhost:8080/oidc
# OIDC_PRIVATE_KEY=
# OIDC_JWKS=

# WebAuthn / Passkeys
WEBAUTHN_RP_NAME=AngkorGate
WEBAUTHN_RP_ID=localhost
WEBAUTHN_ORIGINS=http://localhost:4000,http://localhost:3000,http://localhost:8080,http://127.0.0.1:4000,http://127.0.0.1:3000

# Passwordless (Magic Link & OTP)
PASSWORDLESS_MAGIC_LINK_TTL_MINUTES=15
PASSWORDLESS_OTP_TTL_MINUTES=10
PASSWORDLESS_COOLDOWN_SECONDS=60
PASSWORDLESS_MAX_OTP_ATTEMPTS=5
PASSWORDLESS_AUTO_REGISTER=false
```

[Console (apps/console/.env)]
```env {title="apps/console/.env.example"}
CORE_API_URL=http://localhost:8080
NEXT_PUBLIC_CORE_API_URL=http://localhost:8080
NEXT_PUBLIC_CONSOLE_URL=http://localhost:4000
```
@end

### Console Environment Variables Explained
- **`CORE_API_URL`**: Server-side Core API URL used by Next.js Server Actions and Route Handlers (for example, `http://angkorgate-core:8080` inside Docker).
- **`NEXT_PUBLIC_CORE_API_URL`**: Browser-facing Core API URL used for OAuth initiation and client redirects.
- **`NEXT_PUBLIC_CONSOLE_URL`**: Public base URL of `angkorgate-console` used for post-auth redirects (ideal for custom ports, reverse proxies, or tunnels).

@note{type="important" title="Keep APP_WEB_URL, CONSOLE_URL, and WEBAUTHN_ORIGINS aligned"}
Whenever you change the Console domain or port, update `APP_WEB_URL`, `CONSOLE_URL`, and `WEBAUTHN_ORIGINS` (plus `WEBAUTHN_RP_ID` for production hostnames) in `apps/core/.env`, and `NEXT_PUBLIC_CONSOLE_URL` in `apps/console/.env`.
@end

## Database Modes & Migrations

@tabs
[SQLite (Local Dev)]
SQLite requires zero external services:
1. Keep `DB_TYPE=sqlite` and `DB_SQLITE_DATABASE=./dev.sqlite` (or `:memory:` for ephemeral tests).
2. Start Core with `npm run dev` (or `npm run dev:core`).
3. `DevBootstrapService` automatically creates tables and seeds roles, permissions, scopes, dev accounts, and sample OIDC clients.

[PostgreSQL / Production Setup (`v0.3.0+`)]
For production deployments with PostgreSQL 15/16+:
1. **Zero-Env `/setup` Mode (Recommended for Single-Node Docker)**: Launch `ghcr.io/whospiko/angkorgate:latest start` with `-v angkorgate_data:/data` and open `/setup` in the browser to test PostgreSQL & Redis connectivity, persist `/data/config.json` (`0600`) + `/data/.angkorgate-secrets.env`, and run all 48 TypeORM migrations automatically.
2. **Manual `.env` + `migration:run` (Source / IaC)**: Set `DB_TYPE=postgres`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_NAME` in `apps/core/.env`, then run the 48 TypeORM migrations from the `angkorgate/` root:

@terminal{title="Run PostgreSQL migrations" frame="macos" prompt="$" comment="#"}
$ npm run migration:run
@end

3. Start Core and Console (`npm run dev:postgres` for dev, or `npm run build && npm run start` for production).
4. Visit `/setup` in the Console to create the root administrator account (database/cache cards are omitted when `DB_HOST` is already set).
@end

## Live Runtime Configuration & White-Label CMS

Beyond `.env`, administrators can configure operational settings directly from the Console without restarts:

### Settings → Environment (`/settings/environment`)
- Live-configurable **JWT & OIDC token lifetimes** (`3600s` access/ID, `180d` refresh by default)
- **SMTP Mail** (`MAIL_PROVIDER`, host, port, credentials) and **SMS** (`twilio` or `webhook`)
- **WebAuthn Passkeys** and **Passwordless** (`PASSWORDLESS_MAGIC_LINK_TTL_MINUTES`, `PASSWORDLESS_OTP_TTL_MINUTES`, `PASSWORDLESS_COOLDOWN_SECONDS`, `PASSWORDLESS_MAX_OTP_ATTEMPTS`, `PASSWORDLESS_AUTO_REGISTER`)
- **Maintenance Mode** (`MaintenanceMiddleware` pauses public signups and OIDC/OAuth flows with HTTP `503` while keeping Admin Console access open)
- Sensitive values are encrypted at rest with **AES-256-GCM** and require a 5-minute Step-Up check to reveal.

### Settings → Content Management (`/settings/content` & `/settings/content/customizer`)
- **White-Label Branding**: Customize `appName`, `appDescription`, `organizationName`, `logoUrl`, `faviconUrl`, `supportEmail`, `footerText`, and CMS-driven `/terms` and `/privacy` legal pages.
- **Login Templates & Drag-and-Drop Customizer (`v0.3.0`)**: Switch across 5 login templates (`minimal`, `split-editorial`, `glass-aurora`, `enterprise-bento`, `terminal-cyber`) and customize per-template block order, styles, copy, and showcase tiles at `/settings/content/customizer`.
- **Pure IAM Scope (Companion: AngkorHR)**: AngkorGate runs purely as an IAM/OIDC gateway. Workforce management (Employees, Staff Directory, Departments, Job Titles, Holidays, Leaves, and Attendance Policies) lives in the standalone **[AngkorHR](https://github.com/whospiko/angkorhr)** companion service. *(The legacy `enableErpHrModules` database column is kept only for migration compatibility.)*
- **Role Governance**: Manage `allowedDashboardRoles` and `sidebarGroupRoles`.
