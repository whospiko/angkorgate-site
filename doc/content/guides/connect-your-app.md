---
title: Connect Your App to AngkorGate
description: Register an OIDC client in /apps, pick SPA/React, Confidential Web, or M2M Service presets, set Redirect URIs and Web Origins, and wire @angkorgate/* SDKs.
order: 1
---

Registering and connecting an external application to **AngkorGate** (`v0.8.6`) takes four steps: switch into your target Workspace in **Console → Workspaces** (or stay in **Default Workspace**), create a client application in **Console → Client Applications** (`/apps`), configure Redirect URIs / Web Origins / Scopes / RBAC / Self-Registration inside the modular `/apps/[code]` vertical rail blades, wire your `.env` and `@angkorgate/*` SDK, and verify OIDC Discovery and secret rotation.

@note{type="info" title="Clean default client bootstrap"}
On a clean boot, AngkorGate seeds **only** the first-party `angkorgate-console` client (`demo-app` is opt-in via `SEED_DEMO_APPS=true`, and `clinic-app` is no longer seeded). Always register a dedicated client in `/apps` for each external frontend or backend service.
@end

## Step 1: Register a Client & Choose the Right Flow Preset

Open **Console → Client Applications** (`/apps`), click **+ Register Client**, give your app a lowercase kebab-case **Client ID** (`appCode`, such as `my-web-portal` or `orders-service`), then open its dedicated page (`/apps/[code]`) and select the matching preset in **3. OAuth 2.0 & Security Flows**:

| Preset | Confidential Client | Authorization Code | Direct Access Grants | Service Accounts (M2M) | Enforce PKCE (`S256`) | Best For |
| --- | --- | --- | --- | --- | --- | --- |
| **`SPA / React`** | OFF (`isPublicClient: true`) | **ON** | OFF | OFF | **ON** | Browser React/Vite SPAs & Next.js apps using client-side `<AngkorGateProvider>` (no `client_secret`) |
| **`Confidential Web`** | **ON** (`isPublicClient: false`) | **ON** | OFF | OFF | **ON** | Server-side BFF / SSR web apps exchanging `code` with `client_secret` on the backend |
| **`M2M Service`** | **ON** (`isPublicClient: false`) | OFF | OFF | **ON** | OFF | Backend workers, cron jobs, & microservices authenticating via `client_credentials` |

@note{type="tip" title="Not sure which client type to pick?"}
See [Client Types & OAuth 2.0 Flows: SPA vs Confidential vs M2M](/guides/oauth-client-types/) for a full decision matrix, all 5 Console flow toggles explained (including `/auth/login` vs `grant_type=password`), copy-paste `@angkorgate/*` snippets, and a troubleshooting cheat sheet.
@end

### M2M `client_credentials` vs Scoped API Keys vs JWKS

- **Local JWT Verification (`useJwks: true`)**: Backend APIs (Express, NestJS, Next.js Route Handlers) verify incoming `Authorization: Bearer <access_token>` headers locally against `/oidc/jwks` using `AngkorGateClient`—zero round-trips per request.
- **OIDC M2M (`M2M Service` / `client_credentials`)**: Use when a backend service needs a short-lived RS256 OAuth access token from `POST /oidc/token` to call another OIDC-protected API.
- **Scoped API Keys (`x-api-key: ag_live_...`)**: Issue in **Console → API Keys** (`/api-keys`) when an integration needs long-lived machine credentials scoped to specific Open API resources (`employees`, `users`, `roles`, `permissions`), HTTP methods (`GET`, `POST`, `PATCH`, `PUT`, `DELETE`), granular `allowedEndpoints` allowlists, rate limits, and field-level PII redaction. `@angkorgate/sdk`, `@angkorgate/express`, and `@angkorgate/nestjs` accept both `Authorization: Bearer <jwt>` and `x-api-key: ag_live_...`.

@note{type="warning" title="Keep browser SPAs and backend M2M clients separate"}
Never embed a `client_secret` in browser JavaScript or reuse a browser `SPA / React` client ID for backend `client_credentials` calls. Register one `SPA / React` client for your frontend and a separate `M2M Service` client (or Scoped API Key) for each backend service.
@end

## Step 2: Configure Redirect URIs, Web Origins & Scopes

In the wizard or dedicated Client Detail Page (`/apps/[code]`, **Settings**, **Scopes**, & **Users** tabs), configure the exact boundaries for your application:

@steps
### Valid Redirect URIs (`validRedirectUris`)
Add the **exact** callback URL(s) your app listens on—for example `http://localhost:3001/callback` in local dev and `https://app.yourdomain.com/callback` in production. **Avoid wildcards (`/*`)** so authorization codes can never be redirected to an unintended path or subdomain, and verify your patterns with the built-in **Redirect Simulator** tab.

### Post-Logout Redirect URIs (`validPostLogoutRedirectUris`)
Add the exact landing URL(s) users should return to after RP-Initiated Logout (`GET /oidc/session/end`), such as `http://localhost:3001` and `https://app.yourdomain.com`.

### Web Origins (`webOrigins` — CORS)
Add every browser origin (scheme + host + port, no trailing slash, e.g. `http://localhost:3001` or `https://app.yourdomain.com`) that executes OIDC PKCE calls from the browser. `OidcService` enforces `clientBasedCORS`, so missing `webOrigins` triggers CORS failures when your SPA posts to `/oidc/token`.

### Allowed OIDC Scopes
Attach the scopes your application is permitted to request:
- **Standard defaults**: `openid profile email roles offline_access`
- **Optional scopes**: `permissions` (effective RBAC strings — auto-attached when `rbacMode` is `CENTRALIZED`), `phone`, and `hr:employee` (HR summary claim including `employeeCode`, `appCode`, `departmentCode`, and `jobTitleCode`)

### RBAC & Permission Strategy (`APP_LOCAL` vs `CENTRALIZED`)
In `/apps/[code]` → **Settings → 3. Capabilities & Flows**, `SUPER_ADMIN` and `DEVELOPER` accounts can switch how your application resolves permissions:
1. **Option A — App-Local Roles (`APP_LOCAL`, default)**: Assign app-specific roles (for example `CLINIC_ADMIN`, `DOCTOR`, `SHORT_COURSE_STAFF`) in `/rbac` and map those roles to routes inside your app.
2. **Option B — Centralized Permissions (`CENTRALIZED`)**: Open `/rbac?tab=permissions&app=<appCode>`, create or bulk-seed `app:resource:action` permissions (such as `clinic:patients:read`, `sc:courses:manage`), assign them to roles or per-user overrides, and switch the app's RBAC Strategy to **Centralized Permissions**. AngkorGate will inject `rbac_mode: "CENTRALIZED"` and `permissions` directly into OIDC tokens.

### Per-App Self-Registration & Default Roles (`v0.7.0`)
Control how new users sign up directly into your application inside `/apps/[code]` → **Settings → 4. Self-Registration & Default Role Assignment**:
1. Toggle **Allow Self-Registration** (`registrationEnabled`), **Require Email Verification** (`emailVerificationRequired`), and **Auto-Enroll in Application** (`autoAssignOnRegister`, which adds new users to `user_app_access` for this app automatically).
2. Choose **Default Role(s) Assigned on Registration** (`defaultRegisterRoles`) from either app-scoped roles (`roles.app_code = <appCode>`) or global roles (falling back to global `defaultRegisterRoles` / `CUSTOMER` when unset).
3. Link users straight to `/register?app=<appCode>`, or pass **`screen_hint=signup`** in your OIDC authorization URL (`buildAuthorizationUrl({ ..., screenHint: "signup" })`) to open Hosted Sign-Up for that client.

@image{src="/images/console-app-detail.png" alt="AngkorGate Console /apps/[code] modular detail page showing vertical rail navigation (Overview, URLs & CORS, Flows & RBAC, Self-Registration, Danger Zone), Quick App Template presets, and summary cards" expand}

@image{src="/images/register-minimal.png" alt="AngkorGate hosted self-registration page scoped to an OIDC client application" expand}

### Per-App User Access Assignment (Optional)
If you host multiple apps on one AngkorGate gateway (for example, `clinic-app` and `shortcourse-app`) and want accounts isolated per application:
1. Enable **Require User Assignment** (`requireAppAssignment: true`) in `/apps/[code]` → **Settings** (or **Users** tab).
2. Assign authorized accounts in the **Users** tab (`/apps/[code]?tab=users`), on a user's **Applications** tab (`/users/[id]?tab=apps`), or by passing `appCodes` when creating/inviting users (or enable `autoAssignOnRegister` when self-registration should enroll users into that app automatically).
3. Unassigned users are blocked with `403 APP_ACCESS_DENIED` on login and `access_denied` on `prompt=none` silent SSO.
@end

## Step 3: Wire Environment Variables & SDK Code

Install or link the official package(s) for your stack (`@angkorgate/nextjs`, `@angkorgate/react`, `@angkorgate/express`, `@angkorgate/nestjs`, or `@angkorgate/sdk`), then configure environment variables and code:

@tabs
[Next.js (`@angkorgate/nextjs`)]
Create `.env.local` in your Next.js App Router project:

```env {title=".env.local"}
NEXT_PUBLIC_ANGKORGATE_URL=http://localhost:8080
NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL=http://localhost:4000
NEXT_PUBLIC_ANGKORGATE_CLIENT_ID=my-nextjs-app
# Optional if server-side container/VPC URL differs from browser URL:
# ANGKORGATE_URL=http://angkorgate-core:8080
```

Wrap your root layout with `<AngkorGateProvider>`, protect routes in `middleware.ts`, and expose `/login` and `/callback`:

```tsx {title="app/layout.tsx"}
import { AngkorGateProvider } from "@angkorgate/nextjs";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AngkorGateProvider
          clientId={process.env.NEXT_PUBLIC_ANGKORGATE_CLIENT_ID!}
          baseUrl={process.env.NEXT_PUBLIC_ANGKORGATE_URL!}
          consoleUrl={process.env.NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL!}
        >
          {children}
        </AngkorGateProvider>
      </body>
    </html>
  );
}
```

```ts {title="middleware.ts"}
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";

export default angkorgateMiddleware({
  protectedRoutes: ["/dashboard/*"],
  publicRoutes: ["/", "/login", "/callback"],
  loginPath: "/login",
  callbackPath: "/callback",
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

```tsx {title="app/callback/page.tsx"}
"use client";

import { useAngkorGate } from "@angkorgate/nextjs";

export default function CallbackPage() {
  const { error } = useAngkorGate();
  if (error) return <p>Authentication failed: {error}</p>;
  return <p>Completing sign-in...</p>;
}
```

[React SPA (`@angkorgate/react`)]
Configure Vite/SPA environment variables using an `SPA / React` client:

```env {title=".env.local"}
VITE_ANGKORGATE_URL=http://localhost:8080
VITE_ANGKORGATE_CONSOLE_URL=http://localhost:4000
VITE_ANGKORGATE_CLIENT_ID=my-spa-app
VITE_API_URL=http://localhost:4001
```

```tsx {title="src/App.tsx"}
import {
  AngkorGateProvider,
  Protect,
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
  useAuthFetch,
} from "@angkorgate/react";

function Dashboard() {
  const authFetch = useAuthFetch();
  // Automatically attaches Authorization: Bearer <accessToken>
  const loadProfile = () => authFetch(`${import.meta.env.VITE_API_URL}/me`);
  return <button onClick={loadProfile}>Load Profile</button>;
}

export function App() {
  return (
    <AngkorGateProvider
      clientId={import.meta.env.VITE_ANGKORGATE_CLIENT_ID}
      baseUrl={import.meta.env.VITE_ANGKORGATE_URL}
      consoleUrl={import.meta.env.VITE_ANGKORGATE_CONSOLE_URL}
      redirectUri={`${window.location.origin}/callback`}
    >
      <SignedOut>
        <SignInButton />
      </SignedOut>
      <SignedIn>
        <UserButton showRoles />
        <Protect anyRole={["ADMIN", "MANAGER"]} fallback={<p>Access denied</p>}>
          <Dashboard />
        </Protect>
      </SignedIn>
    </AngkorGateProvider>
  );
}
```

[Express (`@angkorgate/express`)]
Configure your backend `.env` and attach `createAngkorGateExpress`:

```env {title=".env"}
PORT=4001
ANGKORGATE_URL=http://localhost:8080
ANGKORGATE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

```ts {title="src/index.ts"}
import express from "express";
import { createAngkorGateExpress } from "@angkorgate/express";

const app = express();
app.use(
  express.json({
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);

const ag = createAngkorGateExpress({
  baseUrl: process.env.ANGKORGATE_URL!,
  useJwks: true,
  webhookSecret: process.env.ANGKORGATE_WEBHOOK_SECRET,
});

// Accepts Bearer JWTs and scoped x-api-key headers
app.get("/me", ag.auth, (req, res) => {
  res.json({ user: req.authUser });
});

app.get("/admin", ag.auth, ag.requireRole("ADMIN"), (_req, res) => {
  res.json({ ok: true });
});

app.post(
  "/webhooks/angkorgate",
  ag.webhook({
    onEvent: async (event, _req, res) => {
      res.json({ received: true, event: event.event });
    },
  })
);
```

[NestJS (`@angkorgate/nestjs`)]
Configure `.env` and register `AngkorGateModule.forRootAsync` with `ConfigService`:

```env {title=".env"}
ANGKORGATE_URL=http://localhost:8080
ANGKORGATE_API_KEY=ag_live_your_scoped_key
ANGKORGATE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

```ts {title="src/app.module.ts"}
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { AngkorGateModule } from "@angkorgate/nestjs";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AngkorGateModule.forRootAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseUrl: config.getOrThrow<string>("ANGKORGATE_URL"),
        apiKey: config.get<string>("ANGKORGATE_API_KEY"),
        webhookSecret: config.get<string>("ANGKORGATE_WEBHOOK_SECRET"),
        useJwks: true,
      }),
    }),
  ],
})
export class AppModule {}
```

[TypeScript SDK (`@angkorgate/sdk`)]
Use `AngkorGateClient` for M2M `client_credentials` token minting, local JWKS verification, or manual PKCE flows:

```ts {title="src/client.ts"}
import { AngkorGateClient, buildAuthorizationUrl } from "@angkorgate/sdk";

const m2mClient = new AngkorGateClient({
  baseUrl: process.env.ANGKORGATE_URL || "http://localhost:8080",
  clientId: process.env.ANGKORGATE_CLIENT_ID,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET,
  useJwks: true,
});

// 1. Mint an M2M access token (requires M2M Service preset)
const tokenSet = await m2mClient.getClientCredentialsToken({
  scope: "openid roles",
});

// 2. Verify incoming Bearer JWT or x-api-key (ag_live_ / ag_test_)
const user = await m2mClient.verifyToken(incomingToken);

// 3. Call Users & Employees Open APIs with x-api-key + sparse ?fields projection
const directory = await m2mClient.listUsers(process.env.ANGKORGATE_API_KEY!, {
  page: 1,
  limit: 20,
  fields: ["id", "email", "fullName", "roles", "isActive"],
});

// 3. Or initiate PKCE manually for custom runtimes
const { url, transaction } = await buildAuthorizationUrl({
  baseUrl: "http://localhost:8080",
  clientId: "my-spa-app",
  redirectUri: "http://localhost:3001/callback",
  scope: "openid profile email roles offline_access",
});
```
@end

@note{type="tip" title="Single-origin Docker & production URLs"}
When running the unified AngkorGate container (`start-dev` or `start --hostname=https://auth.yourdomain.com`), both Core API/OIDC and Console UI share a single origin (`http://127.0.0.1:8080` locally or `https://auth.yourdomain.com` in production), so set both `NEXT_PUBLIC_ANGKORGATE_URL` and `NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL` to that same base URL.
@end

## Step 4: Verify Discovery, Step-Up Secrets & Dual-Secret Rotation

@steps
### Verify OIDC Discovery and JWKS
Confirm Core publishes your issuer metadata and RS256 signing keys before testing login:

@terminal{title="Verify OIDC Discovery, JWKS & Client RBAC Mode" frame="macos" prompt="$" comment="#"}
$ curl -sL http://localhost:8080/.well-known/openid-configuration | jq '{issuer, authorization_endpoint, token_endpoint, userinfo_endpoint, jwks_uri}'
$ curl -s http://localhost:8080/oidc/jwks | jq '.keys | length'
$ curl -s http://localhost:8080/oidc/clients/my-web-app/rbac-mode
@end

Note that AngkorGate's `userinfo_endpoint` is `/oidc/me` (not `/oidc/userinfo`), and root `/.well-known/openid-configuration` redirects (`302`) to `/oidc/.well-known/openid-configuration` (so use `-L` with `curl`).

### Reveal Confidential Secrets via Step-Up ("Sudo")
For `Confidential Web` and `M2M Service` clients, secrets are masked (`••••••••`) in `/apps`. Click **Reveal** in the **Credentials** tab (or **Integration Snippets**), complete the **5-minute Step-Up** verification (`password`, `totp`, `passkey`, or `email_otp`), and copy the secret into your backend `.env`.

### Rotate Secrets Without Downtime
In the Client Detail Page (`/apps/[code]`) → **Credentials** tab, choose a grace window (`1 hour`, `12 hours`, `24 hours`, or `7 days`) and click **Rotate Secret**. AngkorGate activates a new **Primary Secret** while keeping the previous secret valid as an **Expiring Secondary Secret** until the countdown expires, allowing rolling service deployments without dropped `/oidc/token` requests.
@end

## Frequently Asked Questions

### When should I choose `SPA / React` vs `Confidential Web` vs `M2M Service`?
Choose **`SPA / React`** for browser apps and Next.js `<AngkorGateProvider>` clients that cannot hold a secret (`isPublicClient: true`, PKCE `S256` enforced); choose **`Confidential Web`** for server-rendered backends that exchange authorization codes using a `client_secret`; and choose **`M2M Service`** for daemon workers or microservices using `client_credentials` without user login.

### Why isn't `demo-app` seeded by default since `v0.0.3`?
Starting in `v0.0.3`, clean installations seed **only** the first-party `angkorgate-console` client (`clinic-app` was removed) to avoid leaving default test credentials or public callback URIs active. Start Core with `SEED_DEMO_APPS=true` in local dev if you want `demo-app` for `examples/*` or OIDC Debugger.

### What is the difference between Redirect URIs and Web Origins (CORS)?
**Valid Redirect URIs** (`validRedirectUris`) whitelist the exact `/callback` URL where Core redirects with `?code=...` after login, whereas **Web Origins** (`webOrigins`) whitelist the browser origin (`scheme://host:port`) permitted by `clientBasedCORS` to make cross-origin `POST /oidc/token` PKCE requests from browser JavaScript.

### When should I use Scoped API Keys vs M2M `client_credentials`?
Use **`M2M Service` (`client_credentials`)** when a service needs short-lived RS256 OAuth JWTs validated via `/oidc/jwks`. Use **Scoped API Keys (`x-api-key: ag_live_...`)** from `/api-keys` when you need long-lived machine credentials restricted to specific HTTP methods, Open API resources (`employees`, `users`), rate limits, and field-level PII redaction.

### How do I isolate which accounts can log into each application on one AngkorGate instance?
Enable **Require User Assignment** on each client (`/apps/[code]` → **Settings** or **Users** tab), then assign only the accounts allowed in that app. AngkorGate blocks unassigned users at OIDC login, token-login, OAuth brokering callbacks, and silent SSO (`prompt=none`).

### Should my app use App-Local Roles (`APP_LOCAL`) or Centralized Permissions (`CENTRALIZED`)?
Leave **RBAC & Permission Strategy** on **`APP_LOCAL`** (default) when your backend maps app-scoped AngkorGate roles (like `CLINIC_ADMIN`, `DOCTOR`, or `SHORT_COURSE_STAFF`) to its own route rules; switch to **`CENTRALIZED`** when you want to toggle granular `app:resource:action` permissions in Console `/rbac` and have AngkorGate emit `rbac_mode: "CENTRALIZED"` + `permissions` automatically in OIDC tokens.

## Next Steps

@linkcard{title="Client Types & OAuth 2.0 Flows" href="/guides/oauth-client-types/" description="Compare SPA / React (Public), Confidential Web (SSR/BFF), and M2M Service flows with architecture diagrams, SDK recipes, and troubleshooting."}
@linkcard{title="Official SDKs & Packages" href="/guides/sdk-packages/" description="Full API overview of @angkorgate/sdk, @angkorgate/react, @angkorgate/nextjs, @angkorgate/express, and @angkorgate/nestjs."}
@linkcard{title="Keycloak Migration & Hardening" href="/installation/production-and-migration/" description="Import/export Keycloak client JSON, test redirects, and review the production troubleshooting matrix."}
