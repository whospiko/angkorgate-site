---
title: AngkorGate Documentation
description: One Gateway. Every Identity. Open-source, self-hostable IAM with OIDC 1.0, Passkeys, RBAC, Step-Up Auth, and full-stack TypeScript SDKs.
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

**AngkorGate** is an open-source, single-tenant Identity & Access Management (IAM) platform built with **NestJS 12**, **Next.js 16**, and **`oidc-provider`**. Ship standards-compliant OIDC 1.0 / OAuth 2.0, WebAuthn Passkeys, TOTP MFA, 5-minute Step-Up Auth, RBAC, scoped API Keys, and HMAC Webhooks with zero-config SQLite dev startup or PostgreSQL + Redis in production.

@actions
@button[5-Minute Quickstart](/getting-started/quickstart/){primary}
@button[Explore Architecture](/architecture/overview/){secondary}
@end
@end

@column
@terminal{title="Clone & boot AngkorGate locally (SQLite dev mode)" frame="macos" prompt="$" comment="#"}
# Clone repository & generate secrets + install dependencies
$ git clone https://github.com/whospiko/angkorgate.git && cd angkorgate
$ npm run setup
Environment files ready.

# Start Core (:8080) + Console (:4000) together
$ npm run dev
AngkorGate Core running on http://localhost:8080
AngkorGate Console running on http://localhost:4000
@end
@end
@end
@end

@section{variant=story}
@columns{variant=story}
@column{variant=story-copy}
## Zero-config local dev. Production-grade control.

Start developing immediately with embedded `better-sqlite3` and automatic dev seeding—no Docker or external database required—then promote seamlessly to **PostgreSQL 15/16+** and **Redis** (`ioredis`) via TypeORM migrations.

- **Keycloak-Grade OIDC 1.0 & OAuth 2.0**: RS256 JWKS, PKCE (RFC 7636), Client Credentials (M2M), Introspection (RFC 7662), Revocation (RFC 7009), and 1-click Keycloak JSON import/export.
- **Passwordless, Passkeys & Step-Up ("Sudo")**: FIDO2 WebAuthn Passkeys, Magic Links, Email/SMS OTP with a built-in Dev Outbox, and masked secrets gated behind a 5-minute Step-Up window.
- **Zero-Downtime Operations**: Dual-secret rotation grace windows (`1h` to `7d`), live OAuth provider hot-reload, and runtime config encrypted at rest with AES-256-GCM.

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
## Unified Admin Console & Self-Service Portal

Manage OIDC clients, RBAC role matrices, scoped API keys, HMAC webhooks, social OAuth providers, and live runtime config from the Next.js 16 Console—or give end users a hosted `/account` portal for Passkeys, MFA, and active session control.

@button[Explore Console & Auth Flows](/guides/auth-and-account-portal/){secondary}
@end

@column{variant=story-visual}
@image{src="/images/console-dashboard.png" alt="AngkorGate Admin Center Console dashboard" expand}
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
Understand the monorepo topology, OIDC protocol engine, refresh token reuse detection, RBAC matrix, and webhook delivery model.

---

[Installation & Configuration](/installation/core-and-console/)
Configure Core and Console `.env` variables, database modes, WebAuthn origins, white-label CMS branding, and Docker Compose.

---

[Official SDKs & Guides](/guides/sdk-packages/)
Integrate `@angkorgate/sdk`, `@angkorgate/react`, `@angkorgate/nextjs`, `@angkorgate/express`, and `@angkorgate/nestjs`, or configure Nginx + Cloudflare.
@end
@end
