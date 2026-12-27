---
title: Overview & Highlights
description: Learn what AngkorGate IAM is, how its multi-tenant NestJS and Next.js workspace architecture works, and when to choose it over Keycloak or Auth0.
order: 1
---

![AngkorGate Brand Mark](/images/angkorgate-logo.jpeg)

**AngkorGate** {badge.success:self-hosted} {badge.info:multi-tenant} is an open-source (`MIT License`), self-hosted Identity & Access Management (IAM) and OIDC 1.0 / OAuth 2.0 platform (`https://github.com/whospiko/angkorgate.git`, authored by Heng Kakada). Built with a **NestJS 12 Core Engine** (`apps/core`), a **Next.js 16 Admin Console & `/account` Portal** (`apps/console`), and five official TypeScript SDK packages (`@angkorgate/sdk`, `@angkorgate/react`, `@angkorgate/nextjs`, `@angkorgate/express`, `@angkorgate/nestjs`), AngkorGate provides a single-container TypeScript alternative to heavy Java IAM servers and hosted SaaS auth.

@image{src="/images/console-dashboard.png" alt="AngkorGate Admin Center dashboard showing portal workspaces and live metrics" expand}

@note{type="info" title="Multi-Tenant Workspaces Included (v0.8.0+)"}
AngkorGate supports isolated **Tenant Workspaces** (`/tenants` & `TenantSwitcher`) so independent teams or external friend projects can manage their own apps, users, RBAC roles/permissions, API keys, webhooks, audit logs, and HR records with `OWNER` / `ADMIN` / `DEVELOPER` / `MEMBER` delegation—without seeing platform admins or sibling workspaces. See [Multi-Tenant Workspaces & Isolation](/guides/multi-tenant-workspaces/).
@end

@image{src="/images/console-tenants.png" alt="AngkorGate Console Workspaces and tenants screen with TenantSwitcher and workspace role delegation" expand}

## Why Developers Choose AngkorGate

- **Instant Local Startup & Zero-Env Production `/setup`**: `angkorgate-core` supports `better-sqlite3` out of the box—running `npm run setup && npm run dev` bootstraps the schema, 8 system roles, 17 permissions, 8 OIDC scopes, the first-party `angkorgate-console` client, and verified dev accounts without Docker or PostgreSQL (`demo-app` is opt-in via `SEED_DEMO_APPS=true`). In production (`start`), Core's **Setup Mode** (`src/setup/`) boots with zero environment variables into `/setup` to test & persist PostgreSQL/SQLite and Redis settings, generate `/data` secrets, and hot-swap live with no container restart.
- **Standards-Compliant OIDC 1.0 & OAuth 2.0**: Built on `oidc-provider` v9 with RS256 JWT signing, JWKS, Authorization Code + PKCE (RFC 7636), Client Credentials (M2M), Refresh Token Rotation with reuse detection, Token Introspection (RFC 7662), Token Revocation (RFC 7009), and RP-Initiated Logout.
- **Keycloak-Friendly Migration**: Register clients via a 4-step wizard with 1-click flow presets (`SPA / React`, `Confidential Web`, `M2M Service`), import or export Keycloak client JSON, test redirect patterns in a live simulator, and rotate secrets with zero-downtime dual-secret grace windows (`1h`, `12h`, `24h`, `7d`).
- **Modern Passwordless & Step-Up Security**: Supports WebAuthn/FIDO2 Passkeys (`@simplewebauthn/server` v14), TOTP 2FA with 10 backup codes, Magic Links, Email/SMS OTP, a built-in Dev Outbox (`/settings/dev-inbox`), and a **5-minute Step-Up ("Sudo") window** before revealing any secret.
- **Microsoft Entra Admin Center Console UI/UX**: Redesigned in Fluent 2 Neutral Slate + Entra Blue (`#0F6CBD` light / `#4F9DFD` dark) with `0px` angular sharp geometry (`rounded-none`), pure flat elevation (`shadow-none`) with crisp `1px` borders, a `48px` sticky top shell (`⌘K` global search, theme toggle, health shortcut), breadcrumb bar, `2px` left-accent active sidebar, standardized `<EntraPageHeader>` blades across all dashboard routes, and a **Tenant Overview** home (`/dashboard`) featuring Tenant Essentials and RBAC-filtered Common Identity Tasks.
- **Dual-Bot Live Telegram Alerting**: Stream authentication successes and failures (Password, MFA, Passkey, Magic Link, OTP, OAuth) to Bot 1 (**Login & Security Alert Bot**) and administrative `CREATE` / `UPDATE` / `DELETE` mutations to Bot 2 (**System Changes Bot**). Configured live in **Settings → Environment & Providers → Telegram Alerts** with AES-256-GCM at-rest token encryption, Step-Up reveal, secret scrubbing, and per-bot **Send Test Alert** buttons—zero `.env` edits or restarts required. See [Dual-Bot Live Telegram Alerts](/guides/telegram-alerts/).
- **5 Login Page Templates & Drag-and-Drop Customizer**: Switch between `minimal`, `split-editorial`, `glass-aurora`, `enterprise-bento`, and `terminal-cyber` (`branding.loginTemplate`), test live via `?preview=1`, and customize block ordering, showcase tiles, style tokens, and copy in **Settings → Content Management → Customizer** (`/settings/content/customizer`).
- **Environment & Providers Console (`/settings/environment`)**: Responsive vertical category rail and mobile pill tabs across **7 categories and 43 live keys** (`Email`, `SMS`, `Telegram Alerts`, `Passwordless`, `Passkeys`, `Sessions`, `System`) with live status badges, cross-category search, `?` tooltips for raw env keys, conditional Mail/SMS cards, live TTL duration pills, and a sticky unsaved-changes bar.
- **Zero-Dependency Core SDK & Framework Adapters**: `@angkorgate/sdk` uses standard Web `fetch` and `crypto.subtle` with zero runtime dependencies, complemented by `@angkorgate/react`, `@angkorgate/nextjs`, `@angkorgate/express`, and `@angkorgate/nestjs`.
- **Pure IAM Scope (Companion: AngkorHR)**: AngkorGate is strictly an **Identity & Access Management (IAM)** gateway (Users, Roles, Permissions, OAuth 2.0/OIDC, Passkeys, MFA, API Keys, Webhooks, Audit Logs, Multi-Tenant Workspaces). HR/Workforce modules (Employees, Staff Directory, Attendance, Schedules, Leave Queue, Org Chart) live in the standalone **[AngkorHR](https://github.com/whospiko/angkorhr)** companion service connected via OAuth 2.0 / OIDC & Shared Users.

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
| Dual-Bot live Telegram login & audit alerts | ✓ | ✗ |
| Entra-inspired sharp flat Console UI | ✓ | ✗ |
| 5 login templates & drag-and-drop customizer | ✓ | ✗ |
| Multi-tenant Workspaces & delegated ownership | ✓ | ~ |
| Optional white-label CMS & companion AngkorHR | ✓ | ✗ |
@end

## Verified Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend Core (`angkorgate-core`)** | NestJS 12, TypeScript, TypeORM, `oidc-provider` v9, `@simplewebauthn/server` v14, Passport.js, `jose`, `bcrypt`, `otplib`, `nodemailer`, `qrcode`, `@nestjs/swagger`, `@nestjs/throttler` |
| **Frontend Console (`angkorgate-console`)** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn / Base UI (`@base-ui/react`), Remixicon, `next-themes`, `zod`, `leaflet` |
| **Databases** | SQLite (`better-sqlite3`, local dev or single-node `/setup`) / PostgreSQL 15–16+ (`pg` + 48 TypeORM migrations, production) |
| **Cache & Sessions** | Redis (`ioredis`) with automatic in-memory LRU fallback when `REDIS_ENABLED=false` |
| **SDK Packaging** | `tsup` (dual ESM + CJS + `.d.ts`), Node `tsx --test`, Web `fetch` & Web Crypto `crypto.subtle` |

## When to Choose AngkorGate vs Keycloak or Auth0

- **Choose AngkorGate over Keycloak** when you want a TypeScript/Node.js IAM stack with zero-config SQLite local startup (`start-dev`), lower memory footprint than JVM realms, built-in `@angkorgate/*` framework adapters, and 1-click Keycloak client JSON import/export for migration.
- **Choose AngkorGate over Auth0 / Clerk** when you need full data residency and self-hosting (`ghcr.io/whospiko/angkorgate:latest` on Docker or Kubernetes), zero per-MAU SaaS pricing, isolated Multi-Tenant Workspaces, and direct control over RS256 JWKS signing keys.
- **Choose Keycloak instead** if your organization strictly requires SAML 2.0 / Kerberos federation out of the box or an existing JVM extension ecosystem.

## Next Steps

@linkcard{title="5-Minute Quickstart" href="/getting-started/quickstart/" description="Install dependencies, boot Core and Console in SQLite dev mode, and inspect your OIDC Discovery endpoint."}
@linkcard{title="Multi-Tenant Workspaces & Isolation" href="/guides/multi-tenant-workspaces/" description="Create isolated workspaces for teams or partner apps, delegate OWNER/DEVELOPER access, and control workspace signup policy."}
@linkcard{title="AI Agent Integration Playbooks (.md)" href="/guides/ai-agent-integration/" description="Copy or download self-contained Markdown specs for Next.js, React, Express, NestJS, and TypeScript AI coding agents."}
@linkcard{title="Security Testing & DevSecOps" href="/architecture/security-and-testing/" description="Review the 5-tool DevSecOps pipeline, CycloneDX SBOM, Cosign signing, and 675 verified automated tests across 100 suites."}
