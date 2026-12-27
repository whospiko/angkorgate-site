---
title: System Architecture
description: Explore the AngkorGate monorepo topology, NestJS Core IAM modules, Next.js Admin Console workspaces, SQLite/PostgreSQL storage, and Redis cache.
order: 1
---

AngkorGate is structured as a modular monorepo combining the **Core IAM Engine**, **Admin Console & Account Portal**, **Official SDK Packages**, and **Reference Examples**.

## Monorepo Layout

@filetree
angkorgate/
  package.json  Root workspace orchestrator (setup, dev, build, test, lint, migrations)
  LICENSE  MIT open-source license
  CHANGELOG.md  Keep-a-Changelog release history
  SECURITY.md  Vulnerability disclosure policy
  docker-compose.example.yml  Quick-start single-container & Postgres/Redis compose template
  Dockerfile  3-stage single-container gateway build (Core + Console + Nginx)
  docker/  Keycloak-style entrypoint (start-dev, start) and Nginx routing template
  apps/
    core/  NestJS 12 IAM Engine (port 8080)
      src/
        api-keys/  Scoped API keys (ag_live_ / ag_test_), granular allowedEndpoints, & PII field projections
        apps/  OIDC/OAuth 2.0 client registry, user_app_access isolation & dual-secret rotation
        audit/  Immutable audit trail interceptor & query endpoints
        auth/  Local auth, configurable self-registration, cute SVG avatars, MFA, Passkeys, Passwordless, Step-Up, Sessions
        bootstrap/  Two-phase startup configuration, runtime-env loader, and AES-256-GCM config persistence
        cache/  Redis (ioredis) with automatic in-memory LRU fallback
        common/  Filters, TransformInterceptor, RequestIdMiddleware, AppThrottlerGuard, cute-avatar generator
        config/  Environment & database configuration loader
        database/  TypeORM data-source & incremental migrations
        notifications/  Mail (console/SMTP), SMS (console/Twilio/webhook), DevOutbox
        oauth/  Social Identity Brokering (Google, GitHub, Discord, Microsoft, Telegram, Apple)
        oidc/  OpenID Connect 1.0 & OAuth 2.0 Provider (oidc-provider v9) + interaction registration
        rbac/  Roles, resource:action & app:resource:action permissions, GRANT/REVOKE overrides, guards
        scopes/  Dynamic OIDC scope-to-claim catalog
        setup/  Zero-env SetupAppModule, DB/Redis probe endpoints, & live AppModule swap
        system/  First-time setup, branding CMS, registration defaults, runtime config (AES-256-GCM), maintenance
        tenants/  Multi-Tenant Workspaces, membership delegation, TenantContextMiddleware & TenantScopeService
        users/  Users Open API (x-api-key + field projection), tenant-scoped lifecycle, invites, sessions
        webhooks/  HMAC-SHA256 lifecycle webhooks with delivery logs & retries
      test/  Unit tests, PostgreSQL e2e suite, SQLite & Postgres smoke tests
    console/  Next.js 16 App Router Console & /account Portal (port 4000)
      app/  App Router routes (/login, /register, /verify-email, /setup, /dashboard, /account, /apps, /apps/[code], /api-keys/new, /api-keys/[id]/edit, /users/[id], /rbac, etc.)
      components/  shadcn / Base UI primitives, AppSidebar, PortalHub, BrandLogo, UserAvatar, SecretDisplayField
      features/  Feature-sliced UI modules + Server Actions
      lib/  API client, portal definitions, sidebar visibility, env helpers
      middleware.ts  Route protection & transparent refresh-token rotation
  packages/  Official SDKs (sdk, react, next, express, nestjs)
  examples/  5 full-stack sample apps (next-js-fetch, next-sdk, nest-sdk, simple-todo-list*)
  docs/  Reverse proxy, network policy, and release reference guides
@end

## Runtime Request Topology

```d2 title="AngkorGate Request Flow Across Clients, Console, Core, and Storage"
direction: down

Browser: "User Browser / Mobile App"
Downstream: "Downstream Service (Next.js / Express / NestJS)"
Console: "angkorgate-console (:4000) — Next.js 16 SSR & UI"
Core: "angkorgate-core (:8080) — NestJS 12 + oidc-provider"
DB: "PostgreSQL / SQLite"
Cache: "Redis / In-Memory LRU"

Browser -> Console: "UI, /login?interaction=uid, /register?interaction=uid"
Browser -> Core: "OIDC /oidc/auth & WebAuthn"
Downstream -> Core: "/oidc/token, /oidc/jwks, /oidc/me, x-api-key"
Console -> Core: "Server Actions -> REST APIs"
Core -> DB: "TypeORM Queries & Entities"
Core -> Cache: "Token Families, Step-Up, Rate Limits"
```

## Core Design Patterns

### Response Envelope & Serialization
All Core API responses pass through `TransformInterceptor`, wrapping payloads in a consistent `{ success, statusCode, data }` structure. The Console's `apiClient` and `@angkorgate/sdk` automatically unwrap this envelope.

### Two-Phase Boot & Zero-Downtime Setup Switch (`src/bootstrap/` & `src/setup/`)
In `src/main.ts`, Core loads `<dataDir>/.angkorgate-secrets.env` and `<dataDir>/config.json` (`loadRuntimeEnv()`) before importing `AppModule`. When `NODE_ENV=production` and neither `/data/config.json` nor explicit `DB_HOST` / `DB_SQLITE_DATABASE` is present (`isSetupModeRequired()`), Core boots the lightweight `SetupAppModule` (`GET /system/setup-status`, `POST /system/setup/test-connection`, `POST /system/setup`) behind an HTTP request-handler bridge. Submitting `/setup` tests connectivity, runs pending PostgreSQL migrations, persists `/data/config.json` (`0600` with AES-256-GCM `passwordEncrypted`), initializes the full `AppModule`, creates the root `ADMIN` user, and atomically swaps `activeHandler` in-process without restarting the container.

### Dual Storage Engine (SQLite + PostgreSQL)
- **Development (`DB_TYPE=sqlite`)**: Uses `better-sqlite3` (`./dev.sqlite` or `:memory:`, or `/data/angkorgate.sqlite` when selected via `/setup` in single-node mode). `DevBootstrapService` automatically creates tables and seeds roles, permissions, scopes, dev users, and `angkorgate-console` on dev boots.
- **Production (`DB_TYPE=postgres`)**: Connects via `pg` and enforces schema state through 48 versioned TypeORM migrations (`npm run migration:run` or automated during `/setup` and `entrypoint.sh`).

### Cache Abstraction with Graceful Fallback
`CacheService` uses Redis (`ioredis`) when `REDIS_ENABLED=true` and automatically falls back to an in-memory LRU cache when Redis is disabled—preserving refresh token family tracking, ephemeral OAuth tickets (`60s` TTL), and Step-Up windows (`5m` TTL) across both modes.

### Console Portal Workspaces
`apps/console` organizes administration into five role-aware workspaces (`apps/console/lib/portals.ts`):

| Portal Workspace | Key Routes | Visibility Control |
| --- | --- | --- |
| **Admin Center (Tenant Overview)** | `/dashboard` | `allowedDashboardRoles` |
| **Identity & Access** | `/users`, `/rbac`, `/apps`, `/oauth-providers`, `/oidc` | `sidebarGroupRoles` + RBAC permissions |
| **Developer & API** | `/api-keys`, `/webhooks`, `/docs`, `/api-explorer` | `sidebarGroupRoles` + RBAC permissions |
| **Operations & Governance** | `/audit`, `/settings/content`, `/settings/content/customizer`, `/settings/environment`, `/settings/dev-inbox`, `/system/health`, `/system/cache` | `sidebarGroupRoles` + RBAC permissions |

> **Scope note:** AngkorGate is strictly an **Identity & Access Management (IAM)** platform. HR, employees, staff directory, attendance, schedules, leaves, and organization structure are out of scope for IAM and live in the dedicated **[AngkorHR](https://github.com/whospiko/angkorhr)** companion service, connected via OAuth 2.0 / OIDC & Shared Users.
