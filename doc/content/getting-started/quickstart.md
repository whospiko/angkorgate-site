---
title: Quickstart (5-Minute Setup)
description: Boot AngkorGate IAM locally in five minutes using Docker start-dev or SQLite npm run dev, inspect seeded dev accounts, and test OIDC Discovery.
order: 2
---

Get **AngkorGate Core** (`http://localhost:8080`) and **AngkorGate Console** (`http://localhost:4000`) running locally in minutes—without Docker or an external PostgreSQL server.

## Prerequisites

- **Node.js** `20+` and **npm**
- **PostgreSQL 15/16+** and **Redis 7+** *(optional—SQLite + in-memory cache are enabled by default in `.env.example`)*

## Boot the Platform

Choose either **Single-Command Docker (`start-dev`)** for a Keycloak-style all-in-one container on `http://127.0.0.1:8080`, or **Local Source Dev** for live hot-reload across Core (`:8080`) and Console (`:4000`).

@tabs
[Docker (`start-dev`)]
@steps
### Pull & run in one command (no build required)

Pull the prebuilt multi-arch image (`linux/amd64` and `linux/arm64`) from GitHub Container Registry and boot Core, Console, SQLite, and Nginx on port `8080`:

@terminal{title="Pull & run single-command start-dev" frame="macos" prompt="$" comment="#"}
$ docker run --rm -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev
@end

### Optional: persist `/data` & customize bootstrap admin

Mount `/data` to persist `/data/angkorgate.sqlite`, auto-generated secrets, and OIDC signing keys across restarts, and optionally pass `AG_BOOTSTRAP_ADMIN_EMAIL` / `AG_BOOTSTRAP_ADMIN_PASSWORD`:

@terminal{title="Persistent Docker start-dev" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
  -p 127.0.0.1:8080:8080 \
  -v angkorgate_data:/data \
  -e AG_BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
  -e AG_BOOTSTRAP_ADMIN_PASSWORD=SuperSecretPassword123 \
  ghcr.io/whospiko/angkorgate:latest start-dev --hostname=http://localhost:8080
@end

### Verify the single-origin endpoints

All UI, OIDC, and API routes are served cleanly from `http://127.0.0.1:8080`:
- **Console & Login**: `http://127.0.0.1:8080/login`
- **Admin Dashboard**: `http://127.0.0.1:8080/dashboard`
- **Account Portal**: `http://127.0.0.1:8080/account`
- **OIDC Discovery**: `http://127.0.0.1:8080/.well-known/openid-configuration` (redirects to `/oidc/.well-known/openid-configuration`)
- **Swagger API**: `http://127.0.0.1:8080/api` (`GET /api-json` for OpenAPI 3.0 JSON)
@end

[Local Source (`npm run dev`)]
@steps
### Run workspace setup

From the `angkorgate/` repository root, run `npm run setup`. This copies `.env.example` into `angkorgate-core/.env` and `angkorgate-console/.env`, auto-generates 64-character hex secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MFA_ENCRYPTION_KEY`), and installs dependencies for Core, Console, and all 5 SDK packages.

@terminal{title="Clone and setup workspace" frame="macos" prompt="$" comment="#"}
$ git clone https://github.com/whospiko/angkorgate.git
$ cd angkorgate
$ npm run setup
Environment files ready.
@end

### Start Core and Console in dev mode

Launch both `angkorgate-core` (NestJS on port `8080`) and `angkorgate-console` (Next.js on port `4000`) together in SQLite dev mode:

@terminal{title="Start Core + Console (SQLite)" frame="macos" prompt="$" comment="#"}
$ npm run dev
@end

For PostgreSQL dev mode instead of SQLite:

@terminal{title="Start Core + Console (PostgreSQL)" frame="macos" prompt="$" comment="#"}
$ npm run migration:run
$ npm run dev:postgres
@end

### Verify the endpoints

Confirm that OIDC Discovery and Console are live:

@terminal{title="Verify Core OIDC Discovery" frame="macos" prompt="$" comment="#"}
$ curl -s http://localhost:8080/oidc/.well-known/openid-configuration | jq .issuer
"http://localhost:8080/oidc"
@end

### Resetting the local database (optional)

Whenever you want a clean slate in non-production environments, reset the local dev database with:

@terminal{title="Reset dev database" frame="macos" prompt="$" comment="#"}
$ npm run migrate:fresh
@end
@end
@end

@note{type="tip" title="Installing example apps"}
To also install dependencies for the 5 reference applications under `examples/`, run `npm run install:examples` from the `angkorgate/` root.
@end

## Console Entrypoints

Once `npm run dev` is running, open `http://localhost:4000`:

| Route | Purpose |
| --- | --- |
| `http://localhost:4000/login` | Unified login (email/phone + password & Social OAuth by default; enable Passkeys and Magic Link/OTP in **Settings → Environment**) |
| `http://localhost:4000/dashboard` | Admin Center Portal Hub, KPI metrics, Quick Actions, and `Cmd+K` Command Palette |
| `http://localhost:4000/account` | End-user Self-Service Account Portal (profile, MFA, Passkeys, active sessions) |
| `http://localhost:4000/docs` | Built-in Console quick reference |
| `http://localhost:8080/api` | Interactive Core Swagger / OpenAPI 3.0 documentation |

@image{src="/images/console-login.png" alt="AngkorGate Console unified sign-in page" expand}

## Default Seeded Dev Accounts

On first SQLite boot (`DB_TYPE=sqlite`, `CREATE_DEV_ADMIN=true`), `DevBootstrapService` automatically seeds all **8 system roles** with verified accounts using default password **`admin1234`** (override via `ADMIN_PASSWORD` / `ADMIN_EMAIL`):

| Role | Default Dev Email | Access Scope |
| --- | --- | --- |
| `SUPER_ADMIN` | `super-admin@angkorgate.local` | Unrestricted platform, security, RBAC, and runtime config (all 19 permissions) |
| `ADMIN` | `admin@angkorgate.local` | Full operational access across users, apps, OAuth, audit, and directory (all 19 permissions) |
| `DEVELOPER` | `developer@angkorgate.local` | Client apps, OAuth/OIDC, API keys, and read-only directory/audit |
| `MANAGER` | `manager@angkorgate.local` | Team oversight, staff/leave/attendance, customer CRM, audit read |
| `HR` | `hr@angkorgate.local` | Employee directory, org structure, schedules, attendance, leave queue |
| `ACCOUNTING` | `accounting@angkorgate.local` | Customer CRM read, staff directory read, audit read |
| `RECEPTIONIST` | `receptionist@angkorgate.local` | Front-desk customer CRM read/write, staff directory read |
| `CUSTOMER` | `customer@angkorgate.local` | Self-service `/account` portal access only (`0` admin permissions) |

@note{type="warning" title="PostgreSQL mode uses /setup"}
When running against PostgreSQL (`DB_TYPE=postgres`), schema is managed with `npm run migration:run` and first-time admin onboarding uses the interactive Console `/setup` wizard instead of automatic dev account seeding.
@end

## Pre-Seeded OIDC Client Applications

On a clean `v0.0.3` boot (SQLite or PostgreSQL), AngkorGate seeds **only** the first-party Admin Console client (`angkorgate-console`):

| Client ID (`appCode`) | Client Type | Default Behavior |
| --- | --- | --- |
| `angkorgate-console` | Public SPA | Auto-seeded (`isPublicClient: true`, PKCE required) for Console sign-in |
| `demo-app` *(opt-in)* | Public SPA | Seeded **only** when `SEED_DEMO_APPS=true`; whitelists `https://oidcdebugger.com/debug` and `http://localhost:3001/callback` |

@note{type="tip" title="Connecting your own application"}
`clinic-app` is no longer seeded in `v0.0.3`. Register your own `SPA / React`, `Confidential Web`, or `M2M Service` client in **Console → Client Applications** (`/apps`) by following the [Connect Your App](/guides/connect-your-app/) guide.
@end

## Verification & Quality Scripts

From the `angkorgate/` root directory:

@terminal{title="Run tests, smoke suite, typecheck, lint, and build" frame="macos" prompt="$" comment="#"}
# Unit tests across Core (Jest), Console (tsx --test), and all 5 SDK packages
$ npm test

# In-memory SQLite full-system smoke test in Core
$ npm run smoke:sqlite

# TypeScript check across Console and all 5 SDK packages
$ npm run typecheck

# Linting (oxlint on Core, ESLint on Console)
$ npm run lint

# Full production build (SDK packages, Core, and Console)
$ npm run build
@end
