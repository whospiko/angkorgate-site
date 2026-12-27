---
title: "Client Types & OAuth 2.0 Flows: SPA vs Confidential vs M2M"
description: Quick-reference guide comparing SPA/React (Public), Confidential Web (SSR/BFF), and M2M Service clients, Console UI presets, PKCE S256, SDK examples, and troubleshooting.
order: 2
---

Choosing the wrong OAuth 2.0 / OIDC client type is the #1 source of token-exchange errors and accidental secret leaks. Use this quick-reference guide to pick between **Public (`SPA / React`)**, **Confidential Web (`SSR / BFF`)**, and **Machine-to-Machine (`M2M Service`)** clients in **AngkorGate**, match the exact toggles in **Console → Client Applications** (`/apps`), and copy working SDK integrations.

## Quick Decision Table ("When to Use Which")

| Client Type | When to Use | Secret & Auth | Grants & PKCE | SDK & Examples |
| --- | --- | --- | --- | --- |
| **`SPA / React`**<br>*(Public Client)* | Browser-rendered apps where all code runs on the user's device and cannot keep a secret | `Confidential Client`: **OFF** (`isPublicClient: true`)<br>**No `client_secret`** · Auth: `none` (`client_id` in form body) | `authorization_code`, `refresh_token`<br>**PKCE `S256` Required** | `@angkorgate/react`, `@angkorgate/nextjs` (`<AngkorGateProvider>`)<br>*Vite React, Vue/Svelte SPA, client Next.js portal* |
| **`Confidential Web`**<br>*(SSR / BFF)* | Server-rendered web apps or Backend-for-Frontend servers exchanging `code` on the backend | `Confidential Client`: **ON** (`isPublicClient: false`)<br>**Yes (`client_secret` server-only)** · Auth: `client_secret_basic` | `authorization_code`, `refresh_token`<br>**PKCE `S256` Recommended** | `@angkorgate/nextjs` (server), `@angkorgate/express`, `@angkorgate/sdk`<br>*Next.js BFF, Express portal, SSR dashboard* |
| **`M2M Service`**<br>*(Service Account)* | Headless backend-to-backend calls with **no human user login** | `Confidential Client`: **ON** (`isPublicClient: false`)<br>**Yes (`client_secret` vault/env)** · Auth: `client_secret_basic` | `client_credentials`, `refresh_token`<br>PKCE not used (**OFF**) | `@angkorgate/sdk`, `@angkorgate/nestjs`<br>*Cron jobs, billing workers, ERP sync services* |
| **Mobile / Desktop**<br>*(Native App)* | Native iOS/Android, Flutter, Electron, or CLI apps installed on user devices | `Confidential Client`: **OFF** (`isPublicClient: true`)<br>**No `client_secret`** · Auth: `none` (`client_id` in form body) | `authorization_code`, `refresh_token`<br>**PKCE `S256` Required** | `@angkorgate/sdk` PKCE helpers or native OIDC<br>*React Native, Flutter, Tauri/Electron, CLIs* |

@note{type="tip" title="Rule of thumb"}
If code runs on a **user's browser or device**, leave `Confidential Client` **OFF** and enforce **PKCE (`S256`)**. If code exchanges tokens on **your own server** for a logged-in user, use **`Confidential Web`**. If **no user logs in**, use **`M2M Service`** (`client_credentials`) or a [Scoped API Key](/architecture/rbac-and-security/).
@end

---

## Console UI Presets & All 5 Toggles Explained

In **Console → Client Applications** (`/apps`), the **Create Client Wizard** (Step 2) initializes new apps with secure interactive defaults (`Confidential Client` **ON**, `Standard Flow` **ON**, `Direct Access Grants` **OFF**, `Service Accounts` **OFF**, `Require PKCE` **ON**; Implicit Flow is permanently disabled).

Inside the Client Detail Page (`/apps/[code]` → **Settings** → **3. OAuth 2.0 & Security Flows**), three **one-click presets** configure all five OAuth flow switches together (alongside the optional **Require User Assignment** gate):

| Quick Preset | `Confidential Client` | `Authorization Code` | `Direct Access Grants` | `Service Accounts (M2M)` | `Enforce PKCE (S256)` |
| --- | --- | --- | --- | --- | --- |
| **`SPA / React`** | **OFF** (`isPublicClient: true`) | **ON** | OFF | OFF | **ON** (`requirePkce: true`) |
| **`Confidential Web`** | **ON** (`isPublicClient: false`) | **ON** | OFF | OFF | **ON** (`requirePkce: true`) |
| **`M2M Service`** | **ON** (`isPublicClient: false`) | OFF | OFF | **ON** (`serviceAccountsEnabled: true`) | OFF (`requirePkce: false`) |

### What Each of the 5 Toggles Does

1. **`Confidential Client`** *(Wizard: `Client Authentication`)*
   - *Console description*: *"Requires `client_secret`. Turn off for browser SPAs."*
   - **ON (`isPublicClient: false`)**: Core generates a `client_secret` and requires HTTP Basic authentication (`client_secret_basic`) at `POST /oidc/token`, `/oidc/introspect`, and `/oidc/revoke`.
   - **OFF (`isPublicClient: true`)**: Public client (`token_endpoint_auth_method: "none"`). No `client_secret` is issued or accepted; clients send `client_id` in the form body with a PKCE `code_verifier`.

2. **`Authorization Code`** *(Wizard: `Standard Flow (Authorization Code)`)*
   - *Console description*: *"Standard OAuth 2.0 browser redirect login flow."*
   - Enables `grant_types: ["authorization_code", "refresh_token"]` (with `offline_access` scope minting refresh tokens) and `response_types: ["code"]` on `/oidc/auth`.

3. **`Direct Access Grants`** *(Wizard: `Direct Access Grants (Resource Owner Password)`)*
   - *Console description*: *"Password grant for trusted first-party apps only."*
   - Records `"password"` in client metadata for compatibility, but does **not** enable `grant_type=password` on `/oidc/token` (see warning below).

4. **`Service Accounts (M2M)`** *(Wizard: `Service Accounts (Client Credentials)`)*
   - *Console description*: *"Client credentials grant for backend microservices."*
   - Enables `grant_type=client_credentials` on `POST /oidc/token` so a confidential backend service can mint RS256 access tokens directly without browser interaction or an end user.

5. **`Enforce PKCE (S256)`** *(Wizard: `Require PKCE`)*
   - *Console description*: *"Enforces RFC 7636 `code_challenge` verification on authorization code exchanges. Recommended."*
   - Sets `requirePkce: true`. Core rejects any `/oidc/auth` or `/oidc/token` authorization code flow that omits a valid SHA-256 `code_challenge` (`code_challenge_method=S256`) and matching `code_verifier`. Leave **ON** for both `SPA / React` and `Confidential Web`.

@note{type="warning" title="Important: Direct login uses /auth/login, not grant_type=password on /oidc/token"}
While toggling **Direct Access Grants** adds `"password"` to client metadata for Keycloak import/export compatibility, AngkorGate's `oidc-provider` v9 engine does **not** expose `grant_type=password` on `POST /oidc/token`. For trusted first-party direct username/password authentication against Core, call `POST /auth/login` (or `client.login({ email, password })` in `@angkorgate/sdk`).
@end

---

## 1. SPA / React (Public Client + PKCE `S256`)

Use the **`SPA / React`** preset when your browser application talks directly to AngkorGate Core from client-side JavaScript (React, Vite, Vue, or client-side `<AngkorGateProvider>`).

### Architecture & Security Model

```d2 title="Public SPA + PKCE S256 Flow"
direction: down

SPA: "Browser SPA (Public Client)"
Core: "AngkorGate Core (/oidc/*)"
Console: "AngkorGate Console (/login)"

SPA -> SPA: "1. Generate code_verifier + S256 code_challenge"
SPA -> Core: "2. GET /oidc/auth (client_id, code_challenge, S256)"
Core -> Console: "3. 302 /login?interaction=uid"
Console -> Core: "4. User signs in -> POST interaction/login"
Core -> SPA: "5. 302 /callback?code=...&state=..."
SPA -> Core: "6. POST /oidc/token (client_id, code, code_verifier; NO secret)"
Core -> SPA: "7. 200 OK { access_token, id_token, refresh_token }"
```

**Why there is no `client_secret` in the browser:** Anything bundled into browser JavaScript (`VITE_*`, `NEXT_PUBLIC_*`, or compiled chunks) can be read in DevTools by anyone visiting your app. Instead of a static secret, **PKCE `S256`** proves that the app calling `POST /oidc/token` is the same browser session that generated the original `code_verifier` before redirecting to `/oidc/auth`.

### Exact Console Settings (`/apps`)

- **Flow Preset**: `SPA / React` (`isPublicClient: true`, `standardFlowEnabled: true`, `requirePkce: true`, `token_endpoint_auth_method: "none"`)
- **Valid Redirect URIs**: `http://localhost:3001/callback`, `https://app.yourdomain.com/callback`
- **Post-Logout Redirect URIs**: `http://localhost:3001`, `https://app.yourdomain.com`
- **Web Origins (CORS)**: `http://localhost:3001`, `https://app.yourdomain.com` *(always register exact origins without trailing slashes)*
- **Allowed Scopes**: `openid profile email roles offline_access`

### Working Examples

@tabs
[@angkorgate/react (`<AngkorGateProvider>` + `<OidcCallback />`)]
Configure `.env.local` (public variables only — never `CLIENT_SECRET`):

```env {title=".env.local"}
VITE_ANGKORGATE_URL=http://localhost:8080
VITE_ANGKORGATE_CONSOLE_URL=http://localhost:4000
VITE_ANGKORGATE_CLIENT_ID=my-spa-app
```

Mount `<AngkorGateProvider>` at the app root and render `<OidcCallback />` on your `/callback` route:

```tsx {title="src/App.tsx"}
import {
  AngkorGateProvider,
  OidcCallback,
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
  useAuthFetch,
} from "@angkorgate/react";

function CallbackRoute() {
  return (
    <OidcCallback
      loadingFallback={<p>Completing sign-in...</p>}
      errorFallback={(msg) => <p>Login failed: {msg}</p>}
      onSuccess={() => window.location.replace("/dashboard")}
    />
  );
}

function Dashboard() {
  const authFetch = useAuthFetch();
  const loadProfile = () => authFetch("http://localhost:4001/me");
  return <button onClick={loadProfile}>Call Backend API</button>;
}

export function App() {
  const isCallback = window.location.pathname === "/callback";

  return (
    <AngkorGateProvider
      clientId={import.meta.env.VITE_ANGKORGATE_CLIENT_ID}
      baseUrl={import.meta.env.VITE_ANGKORGATE_URL}
      consoleUrl={import.meta.env.VITE_ANGKORGATE_CONSOLE_URL}
      redirectUri={`${window.location.origin}/callback`}
    >
      {isCallback ? (
        <CallbackRoute />
      ) : (
        <>
          <SignedOut>
            <SignInButton />
          </SignedOut>
          <SignedIn>
            <UserButton showRoles />
            <Dashboard />
          </SignedIn>
        </>
      )}
    </AngkorGateProvider>
  );
}
```

[@angkorgate/sdk (Manual PKCE Flow)]
Use `buildAuthorizationUrl` and `exchangeAuthorizationCode` for custom frontends, Electron, or vanilla TypeScript apps:

```ts {title="src/auth-pkce.ts"}
import { buildAuthorizationUrl, exchangeAuthorizationCode } from "@angkorgate/sdk";

// Step 1: Redirect user to AngkorGate Core /oidc/auth with PKCE S256
export async function startLogin() {
  const { url, transaction } = await buildAuthorizationUrl({
    baseUrl: "http://localhost:8080",
    clientId: "my-spa-app",
    redirectUri: "http://localhost:3001/callback",
    scope: "openid profile email roles offline_access",
  });

  sessionStorage.setItem("ag_oidc_tx", JSON.stringify(transaction));
  window.location.assign(url);
}

// Step 2: Exchange ?code=... on /callback (no clientSecret passed -> token_endpoint_auth_method: none)
export async function handleCallback(searchParams: URLSearchParams) {
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const raw = sessionStorage.getItem("ag_oidc_tx");
  if (!code || !raw) throw new Error("Missing OIDC code or PKCE transaction");

  const transaction = JSON.parse(raw);
  if (state !== transaction.state) throw new Error("State mismatch");
  sessionStorage.removeItem("ag_oidc_tx");

  const tokens = await exchangeAuthorizationCode({
    baseUrl: "http://localhost:8080",
    clientId: "my-spa-app",
    code,
    redirectUri: transaction.redirectUri,
    codeVerifier: transaction.codeVerifier,
  });

  return tokens; // { access_token, id_token, refresh_token, expires_in }
}
```
@end

---

## 2. Confidential Client (Web / SSR / BFF)

Use the **`Confidential Web`** preset when a trusted server (Next.js Route Handlers/Server Actions, Express BFF, NestJS, Go/Python backend) performs the `/oidc/token` code exchange and holds session tokens in `HttpOnly` cookies.

### Architecture & Security Model

```d2 title="Confidential Web (BFF / SSR) + PKCE S256 Flow"
direction: down

Browser: "User Browser"
BFF: "App Server (Next.js / Express BFF)"
Core: "AngkorGate Core (/oidc/*)"

Browser -> BFF: "1. GET /auth/login"
BFF -> Browser: "2. Store state + code_verifier in HttpOnly cookie -> 302 /oidc/auth"
Browser -> Core: "3. Authenticate on Console -> 302 /api/auth/callback?code=..."
Browser -> BFF: "4. Forward ?code=...&state=..."
BFF -> Core: "5. POST /oidc/token (Basic client_id:client_secret + code_verifier)"
Core -> BFF: "6. 200 OK { access_token, id_token, refresh_token }"
BFF -> Browser: "7. Set HttpOnly session cookies -> 302 /dashboard"
```

**Why `client_secret` stays server-side (`client_secret_basic` + PKCE `S256`):** Combining confidential HTTP Basic authentication (`Authorization: Basic base64(client_id:client_secret)`) with PKCE `S256` gives defense-in-depth—even if an authorization code is intercepted, an attacker cannot exchange it without both your server's `client_secret` and the ephemeral `code_verifier`.

### Zero-Downtime Secret Rotation (`gracePeriodHours`)

Never hard-cut production secrets. In **Console → Client Applications → Credentials**, click **Rotate Secret** and choose a grace window (`1 hour`, `12 hours`, `24 hours`, or `7 days`), or call the admin endpoint directly:

```bash
POST /admin/apps/:code/regenerate-secret?gracePeriodHours=24
```

AngkorGate activates the new **Primary Secret** immediately while keeping the previous secret valid as an **Expiring Secondary Secret** until `secondarySecretExpiresAt` elapses—letting you roll out updated `.env` secrets across replicas with zero dropped `/oidc/token` requests.

### Working Examples

@tabs
[@angkorgate/nextjs (BFF + Middleware + Server Components)]
Keep `ANGKORGATE_CLIENT_SECRET` strictly server-side (never prefix with `NEXT_PUBLIC_`):

```env {title=".env.local"}
ANGKORGATE_URL=http://localhost:8080
ANGKORGATE_CLIENT_ID=my-confidential-web
ANGKORGATE_CLIENT_SECRET=your_revealed_server_secret
NEXT_PUBLIC_ANGKORGATE_URL=http://localhost:8080
NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL=http://localhost:4000
NEXT_PUBLIC_ANGKORGATE_CLIENT_ID=my-confidential-web
```

Exchange the code inside a server-side Route Handler using `clientSecret`, then protect pages and routes with `angkorgateMiddleware`, `requireAuth()`, and `auth()`:

```ts {title="app/api/auth/callback/route.ts"}
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { exchangeAuthorizationCode } from "@angkorgate/sdk";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const tx = JSON.parse(cookieStore.get("ag_pkce_tx")?.value ?? "null");

  if (!code || !tx || state !== tx.state) {
    return NextResponse.redirect(new URL("/login?error=invalid_state", url));
  }

  const tokens = await exchangeAuthorizationCode({
    baseUrl: process.env.ANGKORGATE_URL!,
    clientId: process.env.ANGKORGATE_CLIENT_ID!,
    clientSecret: process.env.ANGKORGATE_CLIENT_SECRET!, // Sends Basic Auth header
    code,
    redirectUri: tx.redirectUri,
    codeVerifier: tx.codeVerifier,
  });

  const res = NextResponse.redirect(new URL("/dashboard", url));
  res.cookies.delete("ag_pkce_tx");
  res.cookies.set("angkorgate_oidc_token", tokens.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return res;
}
```

```ts {title="middleware.ts"}
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";

export default angkorgateMiddleware({
  baseUrl: process.env.ANGKORGATE_URL,
  clientId: process.env.ANGKORGATE_CLIENT_ID,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET,
  protectedRoutes: ["/dashboard/*"],
  publicRoutes: ["/", "/login", "/api/auth/callback"],
  loginPath: "/login",
  callbackPath: "/api/auth/callback",
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

```tsx {title="app/dashboard/page.tsx"}
import { auth, requireAuth } from "@angkorgate/nextjs/server";

export default async function DashboardPage() {
  await requireAuth({ loginPath: "/login", anyRole: ["ADMIN", "STAFF"] });
  const { user, hasPermission } = await auth();

  return (
    <main>
      <h1>Signed in as {user?.email}</h1>
      {hasPermission("user:read") && <p>Users Directory Access Enabled</p>}
    </main>
  );
}
```

[@angkorgate/express (Confidential BFF)]
Use `@angkorgate/sdk` PKCE helpers on server endpoints with `createAngkorGateExpress` protecting APIs:

```ts {title="src/server.ts"}
import express from "express";
import { createAngkorGateExpress } from "@angkorgate/express";
import { buildAuthorizationUrl, exchangeAuthorizationCode } from "@angkorgate/sdk";

const app = express();
const ag = createAngkorGateExpress({
  baseUrl: process.env.ANGKORGATE_URL!,
  clientId: process.env.ANGKORGATE_CLIENT_ID!,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET!,
  useJwks: true,
});

// Store transaction in server session / HttpOnly signed cookie in production
const pendingTx = new Map<string, { codeVerifier: string; redirectUri: string }>();

app.get("/auth/login", async (_req, res) => {
  const { url, transaction } = await buildAuthorizationUrl({
    baseUrl: process.env.ANGKORGATE_URL!,
    clientId: process.env.ANGKORGATE_CLIENT_ID!,
    redirectUri: "http://localhost:4001/auth/callback",
  });
  pendingTx.set(transaction.state, {
    codeVerifier: transaction.codeVerifier,
    redirectUri: transaction.redirectUri,
  });
  res.redirect(url);
});

app.get("/auth/callback", async (req, res, next) => {
  try {
    const code = String(req.query.code || "");
    const state = String(req.query.state || "");
    const tx = pendingTx.get(state);
    if (!code || !tx) return res.status(400).send("Invalid state");
    pendingTx.delete(state);

    const tokens = await exchangeAuthorizationCode({
      baseUrl: process.env.ANGKORGATE_URL!,
      clientId: process.env.ANGKORGATE_CLIENT_ID!,
      clientSecret: process.env.ANGKORGATE_CLIENT_SECRET!, // client_secret_basic
      code,
      redirectUri: tx.redirectUri,
      codeVerifier: tx.codeVerifier,
    });

    res.cookie("ag_access", tokens.access_token, { httpOnly: true, sameSite: "lax" });
    res.redirect("/dashboard");
  } catch (err) {
    next(err);
  }
});

app.get("/api/me", ag.auth, (req, res) => {
  res.json({ user: req.authUser });
});
```

[@angkorgate/sdk (Generic Backend)]
```ts {title="src/bff-exchange.ts"}
import { AngkorGateClient, exchangeAuthorizationCode } from "@angkorgate/sdk";

const client = new AngkorGateClient({
  baseUrl: process.env.ANGKORGATE_URL!,
  clientId: process.env.ANGKORGATE_CLIENT_ID!,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET!,
  useJwks: true,
});

const tokens = await exchangeAuthorizationCode({
  baseUrl: process.env.ANGKORGATE_URL!,
  clientId: process.env.ANGKORGATE_CLIENT_ID!,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET!,
  code: authCodeFromCallback,
  redirectUri: "https://app.yourdomain.com/auth/callback",
  codeVerifier: storedCodeVerifier,
});

const verifiedUser = await client.verifyToken(tokens.access_token);
```
@end

---

## 3. Machine-to-Machine (`M2M Service` / Client Credentials)

Use the **`M2M Service`** preset when a backend worker, cron job, or microservice needs to call another OIDC-protected API **without any human user**.

### Architecture Flow

```d2 title="M2M Client Credentials Flow"
direction: down

Worker: "Service A (Cron / Microservice)"
Core: "AngkorGate Core (/oidc/*)"
Api: "Service B (Protected API)"

Worker -> Core: "1. POST /oidc/token (Basic client_id:client_secret, grant_type=client_credentials)"
Core -> Worker: "2. 200 OK { access_token (RS256 JWT), expires_in }"
Worker -> Api: "3. GET /internal/sync (Authorization: Bearer <token>)"
Api -> Core: "4. Fetch /oidc/jwks once & cache RS256 public key"
Api -> Worker: "5. Verify JWT locally -> 200 OK"
```

@note{type="info" title="M2M OIDC tokens vs Scoped API Keys"}
Use **`M2M Service` (`client_credentials`)** when you want short-lived RS256 OAuth JWTs validated offline against `/oidc/jwks`. Use **Scoped API Keys (`x-api-key: ag_live_...`)** configured in dedicated Console builders (`/api-keys/new`, `/api-keys/[id]/edit`) when you want long-lived machine keys restricted to specific HTTP methods, IAM Open API resources (`users`, `roles`, `permissions`), granular `allowedEndpoints` route groups, rate limits, and field-level PII redaction.
@end

### Working Examples

@tabs
[cURL (`POST /oidc/token`)]
Authenticate using HTTP Basic Auth (`-u "<clientId>:<clientSecret>"`) and `grant_type=client_credentials`:

@terminal{title="Mint & inspect an M2M access token" frame="macos" prompt="$" comment="#"}
$ curl -s -X POST "http://localhost:8080/oidc/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -u "billing-worker:YOUR_M2M_CLIENT_SECRET" \
  -d "grant_type=client_credentials&scope=openid roles" | jq .
@end

[@angkorgate/sdk (`getClientCredentialsToken` + `verifyToken`)]
```ts {title="src/worker.ts"}
import { AngkorGateClient } from "@angkorgate/sdk";

// Service A: Mint an M2M access token
const caller = new AngkorGateClient({
  baseUrl: process.env.ANGKORGATE_URL || "http://localhost:8080",
  clientId: process.env.ANGKORGATE_CLIENT_ID!,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET!,
  useJwks: true,
});

const { access_token, expires_in } = await caller.getClientCredentialsToken({
  scope: "openid roles",
});

// Send Authorization: Bearer <access_token> to Service B
await fetch("http://service-b:4002/internal/reports", {
  headers: { Authorization: `Bearer ${access_token}` },
});

// Service B: Verify incoming Bearer JWT locally against /oidc/jwks
const verifier = new AngkorGateClient({
  baseUrl: process.env.ANGKORGATE_URL || "http://localhost:8080",
  useJwks: true,
});

const callerIdentity = await verifier.verifyToken(access_token);
console.log("Verified M2M subject:", callerIdentity.sub, "expires_in:", expires_in);
```

[@angkorgate/nestjs (`resolveServiceCredential` + `AngkorGateAuthGuard`)]
`AngkorGateService.resolveServiceCredential()` automatically fetches, caches (with a 10-second early refresh buffer), and deduplicates concurrent `client_credentials` token requests per scope:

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
        clientId: config.getOrThrow<string>("ANGKORGATE_CLIENT_ID"),
        clientSecret: config.getOrThrow<string>("ANGKORGATE_CLIENT_SECRET"),
        useJwks: true,
      }),
    }),
  ],
})
export class AppModule {}
```

```ts {title="src/billing-sync.service.ts & controller.ts"}
import { Controller, Get, Injectable, UseGuards } from "@nestjs/common";
import {
  AngkorGateAuthGuard,
  AngkorGateService,
  CurrentAuthUser,
  type AngkorGateUser,
} from "@angkorgate/nestjs";

@Injectable()
export class BillingSyncService {
  constructor(private readonly angkorGate: AngkorGateService) {}

  async pushInvoiceBatch(payload: unknown) {
    // Cached + in-flight deduplicated M2M token for scope "openid roles"
    const token = await this.angkorGate.resolveServiceCredential(undefined, "openid roles");

    return fetch("https://api.internal.local/invoices/sync", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  }
}

@Controller("internal")
@UseGuards(AngkorGateAuthGuard)
export class InternalController {
  @Get("status")
  getStatus(@CurrentAuthUser() caller: AngkorGateUser) {
    return { ok: true, callerSub: caller.sub };
  }
}
```
@end

---

## Common Mistakes & Troubleshooting Cheat Sheet

| Symptom / Error | Likely Cause | Fix |
| --- | --- | --- |
| **`invalid_client`** on `POST /oidc/token` from browser | Left `Confidential Client` **ON**, so `/oidc/token` expects a `client_secret` | Switch the client to the **`SPA / React`** preset (`Confidential Client` **OFF**, `Enforce PKCE` **ON**). |
| **`client_secret` exposed in browser bundle** | Put `ANGKORGATE_CLIENT_SECRET` inside `NEXT_PUBLIC_*` or `VITE_*` | Remove it from client env vars immediately, rotate the secret in `/apps` (**Credentials → Rotate Secret**), and move code exchange to a server route or use `SPA / React`. |
| **`invalid_grant` / PKCE verification failed** | `Enforce PKCE (S256)` is **ON**, but `code_verifier` is missing, regenerated, or `code_challenge_method` was not `S256` | Persist `transaction.codeVerifier` from `buildAuthorizationUrl()` across the redirect (e.g., `sessionStorage` or `HttpOnly` cookie) and pass it verbatim to `exchangeAuthorizationCode()`. |
| **`404 Not Found` on `/oidc/userinfo`** | Standard OIDC guesses `/oidc/userinfo`, but AngkorGate mounts UserInfo at `/oidc/me` | Check `/oidc/.well-known/openid-configuration` (`userinfo_endpoint`) and call `GET /oidc/me` with `Authorization: Bearer <access_token>`. |
| **`unsupported_grant_type` for `grant_type=password` on `/oidc/token`** | `oidc-provider` v9 does not register an ROPC `password` grant on `/oidc/token` (even if `Direct Access Grants` is toggled on) | For first-party password login, call `POST /auth/login` (or `client.login({ email, password })` in `@angkorgate/sdk`), or use Authorization Code + PKCE for user login. |
| **Empty output from `curl -s http://localhost:8080/.well-known/openid-configuration`** | Root `/.well-known/openid-configuration` returns a `302` redirect to `/oidc/.well-known/openid-configuration` | Pass `-L` (`curl -sL http://localhost:8080/.well-known/openid-configuration`) or query `/oidc/.well-known/openid-configuration` directly. |
| **`redirect_uri_mismatch` on `/oidc/auth`** | Trailing slash, `http` vs `https`, `127.0.0.1` vs `localhost`, or missing callback path | Add the exact redirect URI under **Valid Redirect URIs** in `/apps` and test with the **Redirect Simulator** tab. |
| **`unauthorized_client` on `grant_type=client_credentials`** | Tried calling M2M `client_credentials` using a `SPA / React` or `Confidential Web` client | Create a dedicated **`M2M Service`** client in `/apps` (`Confidential Client` **ON**, `Service Accounts (M2M)` **ON**). |
| **`403 APP_ACCESS_DENIED` / `access_denied`** | Client has **Require User Assignment** enabled and the user is not assigned to this client | Assign the user in `/apps/[code]?tab=users` or `/users/[id]?tab=apps`, or sign in with an assigned account. |

## Next Steps

@linkcard{title="Connect Your App to AngkorGate" href="/guides/connect-your-app/" description="Step-by-step walkthrough for registering your client in /apps, configuring Redirect URIs, Web Origins, and rotating secrets."}
@linkcard{title="Official SDKs & Packages" href="/guides/sdk-packages/" description="Full API reference for @angkorgate/sdk, @angkorgate/react, @angkorgate/nextjs, @angkorgate/express, and @angkorgate/nestjs."}
@linkcard{title="OIDC, Passkeys & Step-Up Auth" href="/architecture/oidc-and-auth/" description="Deep dive into /oidc/* endpoints, RS256 JWKS, scopes, refresh token rotation, Passkeys, and Step-Up authentication."}
@linkcard{title="Reference Examples & Testing" href="/guides/examples/" description="Run the 5 full-stack apps in examples/, test PKCE in OIDC Debugger, and run M2M cURL smoke checks."}
