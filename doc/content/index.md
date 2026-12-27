---
title: AngkorGate Documentation
description: Self-hosted open-source IAM platform with OIDC 1.0, OAuth 2.0 PKCE, RBAC, Passkeys, Scoped API Keys, Docker deployment, and TypeScript SDKs.
layout: landing
order: 1
---

@section{variant=hero}
@columns{variant=hero}
@column{variant=hero-copy}
@headline
One Gateway.
Every Identity.
Self-Hosted IAM.
@end

**AngkorGate** is an open-source, multi-tenant Identity & Access Management (IAM) platform built with **NestJS 12**, **Next.js 16**, and **`oidc-provider`**. Ship isolated **Tenant Workspaces**, standards-compliant OIDC 1.0 / OAuth 2.0, WebAuthn Passkeys, TOTP MFA, 5-minute Step-Up Auth, RBAC, scoped API Keys, and HMAC Webhooks with zero-config SQLite dev startup or PostgreSQL + Redis in production.

**Current Release:** [v0.10.0](https://github.com/whospiko/angkorgate/releases/tag/v0.10.0)

@actions
@button[5-Minute Quickstart](/getting-started/quickstart/){primary}
@button[Explore Architecture](/architecture/overview/){secondary}
@end
@end

@column
@terminal{title="Run AngkorGate in one command" frame="macos" prompt="$" comment="#"}
# Option A: Pull & boot from GHCR (Keycloak-style on :8080, no build needed)
$ docker run --rm --pull always -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev

# Option B: Local Node.js dev from source (Core :8080 + Console :4000)
$ git clone https://github.com/whospiko/angkorgate.git && cd angkorgate
$ npm run setup && npm run dev
@end
@end
@end
@end

@section{variant=story}
@columns{variant=story}
@column{variant=story-copy}
## Zero-config local dev. Production-grade control.

Start developing immediately with embedded `better-sqlite3` and automatic dev seeding—no Docker or external database required—or boot production with **zero environment variables** (`start`) and configure PostgreSQL, SQLite, Redis, Server URL, and your root admin right inside the `/setup` web wizard.

- **Multi-Tenant Workspaces & App Ownership Isolation (`v0.8.0`)**: Isolate client apps, RBAC roles/permissions, users, API keys, webhooks, audit logs, and HR records across independent Workspaces (`/tenants`, `TenantSwitcher`, `X-Tenant-Id`) with `OWNER`/`ADMIN`/`DEVELOPER`/`MEMBER` delegation and workspace self-registration policy controls.
- **Keycloak-Grade OIDC 1.0 & OAuth 2.0**: RS256 JWKS, PKCE (RFC 7636), Client Credentials (M2M), Introspection (RFC 7662), Revocation (RFC 7009), and 1-click Keycloak JSON import/export.
- **Microsoft Entra Admin Center Console UI & 5 Login Templates**: Sharp `0px` flat Fluent 2 Console (`#0F6CBD` Entra Blue, `48px` top shell with `⌘K` search, breadcrumb bar, modular vertical rail blades on `/apps/[code]`, unified `/users` directory card with Role & Verification filters, and full-width `/rbac` catalog with `Roles | Permissions` switcher and action filters), paired with 5 switchable login templates (`minimal`, `split-editorial`, `glass-aurora`, `enterprise-bento`, `terminal-cyber`) and a drag-and-drop studio in `/settings/content/customizer`. HR & Workforce features live in the dedicated **[AngkorHR](https://github.com/whospiko/angkorhr)** companion service.
- **Dual-Bot Live Telegram Alerting & Zero-Downtime Ops**: Configure separate **Login & Security** and **System Changes** Telegram bots live in **Settings → Environment & Providers → Telegram Alerts** with AES-256-GCM encryption and per-bot **Send Test Alert** (zero `.env` edits or restarts), alongside dual-secret rotation grace windows (`1h` to `7d`) and live OAuth provider hot-reload.

@button[Read Overview & Highlights](/getting-started/overview/){secondary}
@end

@column{variant=story-visual}
@file-tabs
[core/.env]

```env
PORT=8080
DB_TYPE=sqlite
DB_SQLITE_DATABASE=./dev.sqlite
OIDC_ISSUER=http://localhost:8080/oidc
JWT_ACCESS_TTL=3600s
JWT_REFRESH_TTL=180d
```

[middleware.ts]

```ts
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";

export default angkorgateMiddleware({
  protectedRoutes: ["/dashboard/*"],
  publicRoutes: ["/", "/login", "/callback"],
  loginPath: "/login",
  callbackPath: "/callback",
});
```

[server.ts]

```ts
import { AngkorGateClient } from "@angkorgate/sdk";

const ag = new AngkorGateClient({
  baseUrl: "http://localhost:8080",
  useJwks: true,
});
const user = await ag.verifyToken(token);
```
@end
@end
@end
@end

@section{variant=story}
@columns{variant=story}
@column{variant=story-copy}
## Microsoft Entra-Inspired Console & Self-Service Portal

Manage OIDC clients, RBAC role matrices, scoped API keys, HMAC webhooks, social OAuth providers, drag-and-drop login branding (`/settings/content/customizer`), and 43 live runtime settings—including **Dual-Bot Telegram Alerts**—from the redesigned Fluent 2 Sharp & Flat Next.js 16 Console, or give end users a hosted `/account` portal for Passkeys, MFA, and active session control.

@button[Explore Console & Auth Flows](/guides/auth-and-account-portal/){secondary}
@button[Setup Telegram Alerts](/guides/telegram-alerts/){secondary}
@end

@column{variant=story-visual}
@image{src="/images/console-dashboard.png" alt="AngkorGate Admin Center Console dashboard" expand}
@end
@end
@end

@section{variant=story}
@columns{variant=story}
@column{variant=story-visual}
@image{src="/images/console-tenants.png" alt="AngkorGate Console Workspaces and tenants page with TenantSwitcher" expand}
@end

@column{variant=story-copy}
## Multi-Tenant Workspaces & App-Scoped Control

Isolate client applications, RBAC roles and permissions, users, API keys, webhooks, audit logs, and HR staff records inside independent **Tenant Workspaces** (`/tenants` & `TenantSwitcher`), delegate `OWNER` / `ADMIN` / `DEVELOPER` / `MEMBER` access, and manage per-app OAuth flows and **Self-Registration** policies from `/apps/[code]`.

@button[Explore Multi-Tenant Workspaces](/guides/multi-tenant-workspaces/){secondary}
@button[Connect Your App](/guides/connect-your-app/){secondary}
@end
@end
@end

@section{variant=story}
## Explore the documentation

@cards{cols="2"}
[Getting Started](/getting-started/quickstart/)
Boot AngkorGate in under five minutes using `npm run setup && npm run dev`, explore the 8 seeded dev accounts, and test OIDC Discovery.

---

[Architecture & Core Concepts](/architecture/overview/)
Understand the monorepo topology, OIDC protocol engine, refresh token reuse detection, RBAC matrix, and [Security Testing & DevSecOps](/architecture/security-and-testing/).

---

[Installation & Configuration](/installation/core-and-console/)
Configure Core and Console `.env` variables, Docker `start` / `start-dev`, [VPS Hosting](/installation/vps-hosting/), and [Kubernetes on VPS (K3s + Traefik)](/installation/kubernetes-vps/).

---

[Connect Your App & OAuth 2.0 Flows](/guides/connect-your-app/)
Register an external app in `/apps` and pick the right flow in our [Client Types & OAuth 2.0 Flows](/guides/oauth-client-types/) guide (`SPA / React`, `Confidential Web`, or `M2M Service`) with `@angkorgate/*` SDKs.
@end
@end

@section{variant=story}
## Frequently Asked Questions

### What is AngkorGate IAM?
AngkorGate is an open-source, self-hosted, multi-tenant Identity & Access Management (IAM) platform built on NestJS 12, Next.js 16, and `oidc-provider` v9 with isolated Tenant Workspaces (`/tenants`), standards-compliant OIDC 1.0 / OAuth 2.0, RBAC, and official TypeScript SDKs.

### Does AngkorGate require Docker or PostgreSQL for local development?
No. Local development runs out of the box with embedded SQLite (`better-sqlite3`) and an in-memory cache via `npm run setup && npm run dev`, or in a single container using `docker run ... start-dev`, and promotes to PostgreSQL 16 and Redis 7 in production (`start`).

### Are Passkeys and Magic Links enabled by default on a fresh boot?
No. On a fresh boot, `WEBAUTHN_ENABLED` and `PASSWORDLESS_*_ENABLED` default to `false` so new installs start with password and configured Social OAuth login; administrators can enable Passkeys, Magic Links, Email/SMS OTP, and **Dual-Bot Telegram Alerts** live in **Settings → Environment & Providers** (`/settings/environment`).

### Which OIDC clients are seeded automatically?
A clean boot seeds **only** the first-party `angkorgate-console` client (`demo-app` is opt-in via `SEED_DEMO_APPS=true`). Register external apps directly in `/apps` using the `SPA / React`, `Confidential Web`, or `M2M Service` presets.
@end
