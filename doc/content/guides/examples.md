---
title: Reference Examples & Testing
description: Run AngkorGate's 5 full-stack example apps in examples/, test OIDC PKCE with OIDC Debugger via SEED_DEMO_APPS=true, and run M2M cURL smoke checks.
order: 2
---

The `examples/` directory contains five complete reference applications comparing pure `fetch` OIDC PKCE integrations against drop-in SDK integrations.

@note{type="tip" title="Public SPA vs Confidential Web vs M2M"}
Not sure whether your app needs a public `SPA / React` client, a `Confidential Web` BFF client, or an `M2M Service` client? Check [Client Types & OAuth 2.0 Flows](/guides/oauth-client-types/) before registering your app.
@end

## Reference Applications (`examples/*`)

| Example | Stack | Auth Integration | Default Ports |
| --- | --- | --- | --- |
| `examples/next-js-fetch` | Next.js App Router + `better-sqlite3` | Pure native `fetch` OIDC PKCE + middleware + Todo API | `3001` |
| `examples/next-sdk` | Next.js App Router + `better-sqlite3` | `@angkorgate/nextjs` (`angkorgateMiddleware`, `<Protect>`, `verifyAngkorGateRequest`) | `3001` |
| `examples/nest-sdk` | NestJS API | `@angkorgate/nestjs` + `@angkorgate/sdk` (CRM/HR sharing, `/openapi`, HMAC `/webhooks`) | API port |
| `examples/simple-todo-list` | React (Vite) + Express + TypeORM + SQLite | Pure `fetch` OIDC PKCE + Express JWT verification + Swagger (`/docs`) | FE `3001`, BE `4001` |
| `examples/simple-todo-list-sdk` | React (Vite) + Express + TypeORM + SQLite | `@angkorgate/react` + `@angkorgate/express` (`angkorgateAuth`, `requireRoleOrPermission`) | FE `3001`, BE `4001` |

### Running an Example App

@tabs
[next-sdk (Next.js App Router)]
@terminal{title="Run examples/next-sdk" frame="macos" prompt="$" comment="#"}
$ cd examples/next-sdk
$ cp .env.example .env.local
$ npm install
$ npm run dev
@end
Open `http://localhost:3001/dashboard`. By default it expects `demo-app` (start Core with `SEED_DEMO_APPS=true`, or register your own `SPA / React` client in `/apps` and set `NEXT_PUBLIC_OIDC_CLIENT_ID`), routes through AngkorGate Console (`http://localhost:4000/login`), and exchanges the PKCE code against `http://localhost:8080/oidc/token`.

[simple-todo-list-sdk (React + Express)]
@terminal{title="Run examples/simple-todo-list-sdk" frame="macos" prompt="$" comment="#"}
# Terminal 1: Express + TypeORM + SQLite backend (:4001)
$ cd examples/simple-todo-list-sdk/backend
$ cp .env.example .env
$ npm install && npm run dev

# Terminal 2: React + Vite frontend (:3001)
$ cd examples/simple-todo-list-sdk/frontend
$ cp .env.example .env.local
$ npm install && npm run dev
@end

[nest-sdk (NestJS API)]
@terminal{title="Run examples/nest-sdk" frame="macos" prompt="$" comment="#"}
$ cd examples/nest-sdk
$ cp .env.example .env
$ npm install
$ npm run typecheck
$ npm run dev
@end
@end

## End-to-End Testing with OIDC Debugger

Because [https://oidcdebugger.com/](https://oidcdebugger.com/) executes OAuth/OIDC requests directly from your browser, it can test `http://localhost:8080` over loopback without needing ngrok or a public tunnel. Either start Core with `SEED_DEMO_APPS=true` to seed `demo-app`, or register a `SPA / React` client in `/apps` with `https://oidcdebugger.com/debug` in **Valid Redirect URIs**.

| Field | Value | Notes |
| --- | --- | --- |
| **Authorize URI** | `http://localhost:8080/oidc/auth` | AngkorGate Core authorize endpoint |
| **Redirect URI** | `https://oidcdebugger.com/debug` | Added on `demo-app` (when `SEED_DEMO_APPS=true`) or your custom client |
| **Client ID** | `demo-app` | Or your registered `SPA / React` client (`client_secret` blank) |
| **Scope** | `openid profile email roles` | Space-separated OIDC scopes |
| **Response type** | `code` | Authorization Code flow |
| **Response mode** | `query` or `form_post` | Both modes supported |
| **Use PKCE?** | Checked (`SHA-256`) | Recommended (`S256` challenge) |
| **Token URI** | `http://localhost:8080/oidc/token` | Token exchange endpoint |

@steps
### Send the authorization request
Click **Send Request** in OIDC Debugger. Your browser redirects to `http://localhost:4000/login?interaction=<uid>`.

### Sign in on AngkorGate Console
Sign in with a dev account such as `admin@angkorgate.local` / `admin1234` (or click a configured social OAuth provider).

### Exchange the code for tokens
AngkorGate redirects back to `https://oidcdebugger.com/debug?code=...`. Click **Exchange code** to inspect the decoded **ID Token** and **Access Token** claims (`sub`, `email`, `roles`).
@end

## Developer cURL Testing Playbook

Verify Core auth, OIDC Discovery, M2M `client_credentials`, UserInfo, and RBAC APIs directly from your terminal:

@terminal{title="cURL verification against localhost:8080" frame="macos" prompt="$" comment="#"}
# 1. Authenticate admin and extract accessToken
$ ADMIN_TOKEN=$(curl -s -X POST "http://localhost:8080/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@angkorgate.local","password":"admin1234"}' | jq -r '.data.accessToken // .accessToken')

# 2. Inspect OIDC Discovery metadata
$ curl -s http://localhost:8080/oidc/.well-known/openid-configuration | jq '{issuer, token_endpoint, jwks_uri}'

# 3. M2M Client Credentials token using an M2M Service client registered in /apps
$ curl -s -X POST "http://localhost:8080/oidc/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -u "my-m2m-service:<YOUR_CLIENT_SECRET>" \
  -d "grant_type=client_credentials&scope=openid roles" | jq .

# 4. Call UserInfo (/oidc/me) with an OIDC access token
$ curl -s "http://localhost:8080/oidc/me" \
  -H "Authorization: Bearer YOUR_OIDC_ACCESS_TOKEN" | jq .

# 5. Query RBAC roles with admin token
$ curl -s "http://localhost:8080/rbac/roles" \
  -H "Authorization: Bearer $ADMIN_TOKEN" | jq .
@end

@note{type="info" title="TransformInterceptor response envelope"}
Core API endpoints (`/auth/login`, `/rbac/roles`, etc.) return `{ success: true, statusCode: 200, data: ... }` via `TransformInterceptor`, whereas standard `/oidc/*` endpoints follow the OpenID Connect JSON wire format directly.
@end

## Related Guides

@linkcard{title="Client Types & OAuth 2.0 Flows" href="/guides/oauth-client-types/" description="Quick-reference guide comparing SPA / React, Confidential Web, and M2M Service presets, SDK snippets, and common mistakes."}
