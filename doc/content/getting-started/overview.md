---
title: Overview & Highlights
description: What AngkorGate is, its single-tenant design philosophy, core capabilities, and verified technology stack.
order: 1
---

![AngkorGate Brand Mark](/images/angkorgate-logo.jpeg)

**AngkorGate** {badge.success:self-hosted} {badge.info:single-tenant} is an open-source Identity & Access Management (IAM) and Federated Identity Broker platform inspired by Cambodian architectural heritage (`https://github.com/whospiko/angkorgate.git`, authored by Heng Kakada, `MIT License (planned)`). It pairs a high-security **NestJS 12 Core Engine** (`angkorgate-core`) with a **Next.js 16 Admin Console & Self-Service Account Portal** (`angkorgate-console`) and five official TypeScript/JavaScript SDK packages (`packages/*`).

@image{src="/images/console-dashboard.png" alt="AngkorGate Admin Center dashboard showing portal workspaces and live metrics" expand}

@note{type="info" title="Single-Tenant by Design"}
AngkorGate is intentionally engineered as a focused, single-tenant IAM gateway. Multi-tenancy is explicitly out of scope so every deployment stays lean, predictable, and easy to self-host.
@end

## Why Developers Choose AngkorGate

- **Instant Local Startup**: `angkorgate-core` supports `better-sqlite3` out of the box. Running `npm run setup && npm run dev` bootstraps the schema, 8 system roles, 19 permissions, 9 OIDC scopes, the first-party `angkorgate-console` client, and verified dev accounts—without needing Docker or PostgreSQL (`demo-app` is opt-in via `SEED_DEMO_APPS=true`).
- **Standards-Compliant OIDC 1.0 & OAuth 2.0**: Built on `oidc-provider` v9 with RS256 JWT signing, JWKS, Authorization Code + PKCE (RFC 7636), Client Credentials (M2M), Refresh Token Rotation with reuse detection, Token Introspection (RFC 7662), Token Revocation (RFC 7009), and RP-Initiated Logout.
- **Keycloak-Friendly Migration**: Register clients via a 4-step wizard with 1-click flow presets (`SPA / React`, `Confidential Web`, `M2M Service`), import or export Keycloak client JSON, test redirect patterns in a live simulator, and rotate secrets with zero-downtime dual-secret grace windows (`1h`, `12h`, `24h`, `7d`).
- **Modern Passwordless & Step-Up Security**: Supports WebAuthn/FIDO2 Passkeys (`@simplewebauthn/server` v14), TOTP 2FA with 10 backup codes, Magic Links, Email/SMS OTP, a built-in Dev Outbox (`/settings/dev-inbox`), and a **5-minute Step-Up ("Sudo") window** before revealing any secret.
- **Zero-Dependency Core SDK & Framework Adapters**: `@angkorgate/sdk` uses standard Web `fetch` and `crypto.subtle` with zero runtime dependencies, complemented by `@angkorgate/react`, `@angkorgate/nextjs`, `@angkorgate/express`, and `@angkorgate/nestjs`.
- **Pure-IAM or Full ERP/HR Mode**: Toggle **Enable ERP & HR Modules** (`enableErpHrModules`) in **Settings → Content Management** (`/settings/content`) to run strictly as an SSO/OIDC gateway or enable Staff Directory, Attendance (IP allowlist + GPS geofence), Leave Queue, and Customer CRM.

## Capability Comparison

@matrix{highlight="AngkorGate"}
| Capability | AngkorGate | Traditional Heavy IAM |
| --- | --- | --- |
| Zero-config SQLite local dev | ✓ | ✗ |
| OIDC 1.0 + PKCE + RS256 JWKS | ✓ | ✓ |
| Dual-secret zero-downtime rotation | ✓ | ~ |
| WebAuthn Passkeys + TOTP + Magic Link | ✓ | ~ |
| 5-min Step-Up secret reveal | ✓ | ✗ |
| Zero-dep TypeScript SDK + framework adapters | ✓ | ✗ |
| Dynamic OAuth provider hot-reload | ✓ | ✗ |
| Optional white-label CMS & ERP/HR toggle | ✓ | ✗ |
@end

## Verified Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend Core (`angkorgate-core`)** | NestJS 12, TypeScript, TypeORM, `oidc-provider` v9, `@simplewebauthn/server` v14, Passport.js, `jose`, `bcrypt`, `otplib`, `nodemailer`, `qrcode`, `@nestjs/swagger`, `@nestjs/throttler` |
| **Frontend Console (`angkorgate-console`)** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn / Base UI (`@base-ui/react`), Remixicon, `next-themes`, `zod`, `leaflet` |
| **Databases** | SQLite (`better-sqlite3`, local dev) / PostgreSQL 15–16+ (`pg` + 33 TypeORM migrations, production) |
| **Cache & Sessions** | Redis (`ioredis`) with automatic in-memory LRU fallback when `REDIS_ENABLED=false` |
| **SDK Packaging** | `tsup` (dual ESM + CJS + `.d.ts`), Node `tsx --test`, Web `fetch` & Web Crypto `crypto.subtle` |

## Next Steps

@linkcard{title="5-Minute Quickstart" href="/getting-started/quickstart/" description="Install dependencies, boot Core and Console in SQLite dev mode, and inspect your OIDC Discovery endpoint."}
@linkcard{title="System Architecture" href="/architecture/overview/" description="Explore the monorepo layout, module boundaries, and request topology."}
