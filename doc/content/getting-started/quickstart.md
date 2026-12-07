---
title: Quickstart (5-Minute Setup)
description: Set up environment files, install workspace dependencies, and boot AngkorGate Core and Console locally in SQLite dev mode.
order: 2
---

Get **AngkorGate Core** (`http://localhost:8080`) and **AngkorGate Console** (`http://localhost:4000`) running locally in minutes—without Docker or an external PostgreSQL server.

## Prerequisites

- **Node.js** `20+` and **npm**
- **PostgreSQL 15/16+** and **Redis 7+** *(optional—SQLite + in-memory cache are enabled by default in `.env.example`)*

## Boot the Platform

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

@tabs
[SQLite Dev Mode (Default)]
@terminal{title="Start Core + Console (SQLite)" frame="macos" prompt="$" comment="#"}
$ npm run dev
@end

[PostgreSQL Dev Mode]
@terminal{title="Start Core + Console (PostgreSQL)" frame="macos" prompt="$" comment="#"}
$ npm run migration:run
$ npm run dev:postgres
@end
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

@note{type="tip" title="Installing example apps"}
To also install dependencies for the 5 reference applications under `examples/`, run `npm run install:examples` from the `angkorgate/` root.
@end

## Console Entrypoints

Once `npm run dev` is running, open `http://localhost:4000`:

| Route | Purpose |
| --- | --- |
| `http://localhost:4000/login` | Unified login (email/phone + password, Passkeys, Magic Link/OTP, Social OAuth) |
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

SQLite dev bootstrap also provisions three ready-to-test OIDC clients:

| Client ID (`appCode`) | Client Type | Default Secret / Redirects |
| --- | --- | --- |
| `clinic-app` | Confidential | Secret `your-secret-key`, PKCE enabled, `client_credentials` + `authorization_code` + `refresh_token` |
| `angkorgate-console` | Public SPA | No secret, PKCE required |
| `demo-app` | Public SPA | Configured for `https://oidcdebugger.com/debug` and `http://localhost:3000|3001|4000|5173/callback` |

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
