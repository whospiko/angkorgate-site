---
title: AI Agent Integration Playbooks (.md)
description: Ready-to-use Markdown playbooks so developers can hand Next.js, React, Express, NestJS, or @angkorgate/sdk specs directly to AI coding agents (Claude Code, Cursor, Codex, Antigravity).
order: 3
---

In the AI coding era, developers should not have to piece together OIDC settings, middleware matchers, PKCE callbacks, and RBAC guards manually. Hand any single **`.md` Playbook** below directly to **Claude Code**, **Cursor**, **Codex**, **Windsurf**, or **Antigravity**, and let the agent wire AngkorGate (`v0.7.1`) cleanly into your project.

@note{type="tip" title="One-Sentence Prompt for Any AI Coding Agent"}
Save the `.md` file into your repository (or reference its raw URL) and run:
`Read @angkorgate-nextjs.md and integrate AngkorGate IAM login, sign-up, middleware protection, and RBAC into this Next.js App Router project.`
@end

## Downloadable Raw Markdown Playbooks

Each file is served as plain UTF-8 Markdown so both humans and automated CLI agents (`curl`, `@Docs`, or IDE rules) can ingest it directly without HTML noise:

| Framework / Package | Raw `.md` File | What the AI Agent Integrates |
| --- | --- | --- |
| **Next.js App Router (`@angkorgate/nextjs`)** | [`/ai/nextjs.md`](/ai/nextjs.md) | `<AngkorGateProvider>`, `angkorgateMiddleware()`, `/login`, Hosted `/register?app=...` / `screen_hint=signup`, `/callback`, Server `requireAuth()`, API `withAngkorGateAuth()`, `useAuthFetch()` |
| **React SPA (`@angkorgate/react`)** | [`/ai/react.md`](/ai/react.md) | PKCE `<AngkorGateProvider>`, `<SignedIn>` / `<SignedOut>`, `<SignInButton>`, `/register?app=...`, `<Protect>`, `<UserButton>`, `useAuthFetch()` |
| **Express API (`@angkorgate/express`)** | [`/ai/express.md`](/ai/express.md) | `createAngkorGateExpress()`, local JWKS verification, `ag.auth`, `requireRole` / `requirePermission`, Dual-Mode RBAC, `rawBody` HMAC webhooks |
| **NestJS (`@angkorgate/nestjs`)** | [`/ai/nestjs.md`](/ai/nestjs.md) | `AngkorGateModule.forRootAsync()`, `AngkorGateAuthGuard`, `@Roles()`, `@RequirePermissions()`, `@Public()`, `@AngkorGateWebhook()`, `AngkorGateService` |
| **TypeScript Core SDK (`@angkorgate/sdk`)** | [`/ai/sdk.md`](/ai/sdk.md) | Offline `verifyToken()`, `client.auth.register({ appCode })`, `buildAuthorizationUrl({ screenHint: "signup" })`, M2M `client_credentials`, Users Open API |

@terminal{title="Download any playbook directly into your repo with curl" frame="macos" prompt="$" comment="#"}
# Example for Next.js App Router:
$ curl -fsSL https://angkorgate-site-doc.vercel.app/ai/nextjs.md -o angkorgate-nextjs.md

# Or from the Showcase web app:
$ curl -fsSL https://angkorgate-site.vercel.app/ai/nextjs.md -o angkorgate-nextjs.md
@end

## What Every Playbook Enforces Automatically

- **Verified SDK Exports Only**: Exact package boundaries (for instance, keeping `@angkorgate/nextjs/server` strictly out of `"use client"` modules).
- **Zero Secret Leakage**: Ensures public clients (`SPA / React`) never embed `client_secret`, keeps `NEXT_PUBLIC_*` clean, and preserves raw bodies (`rawBody`) for HMAC webhooks.
- **App-Scoped Onboarding (`v0.7.0`)**: Documents `screen_hint=signup`, `/register?app=<clientId>`, `defaultRegisterRoles`, and `autoAssignOnRegister` (`user_app_access`) so newly registered users land in the right app with the right role.
- **Mandatory Post-Edit Verification**: Instructs the agent to run `tsc --noEmit` and `npm run build` after wiring files.

## Inline Quick Preview: Next.js & React Playbook Excerpts

@tabs
[Next.js (`@angkorgate/nextjs`)]
Key workflow the agent follows from [`/ai/nextjs.md`](/ai/nextjs.md):

1. Wraps `app/layout.tsx` with `<AngkorGateProvider clientId=... baseUrl=... consoleUrl=...>`.
2. Creates `middleware.ts` via `angkorgateMiddleware({ protectedRoutes, publicRoutes, loginPath, callbackPath, afterSignInPath, afterAuth })`.
3. Adds `/login`, `/callback`, and optional `/register` sign-up triggers (Hosted `/register?app=...` or `screenHint: "signup"`).
4. Guards Server Components with `requireAuth()` and API Route Handlers with `withAngkorGateAuth()` / `verifyAngkorGateRequest()`.
5. Runs `npx tsc --noEmit && npm run build` to prove zero type or RSC boundary errors.

[React (`@angkorgate/react`)]
Key workflow the agent follows from [`/ai/react.md`](/ai/react.md):

1. Configures `SPA / React` public client in Console `/apps` with exact `Valid Redirect URIs` and `Web Origins (CORS)`.
2. Wraps root with `<AngkorGateProvider>` (PKCE S256, zero `client_secret`).
3. Wires `<SignInButton>`, Hosted `/register?app=<appCode>`, `<Protect>`, `<UserButton showRoles />`, and `useAuthFetch()`.

[Express & NestJS]
Key workflows from [`/ai/express.md`](/ai/express.md) and [`/ai/nestjs.md`](/ai/nestjs.md):

1. Verifies incoming RS256 Bearer JWTs & `x-api-key: ag_live_...` locally against `/oidc/jwks` (`useJwks: true`).
2. Captures raw request body (`rawBody`) before JSON body parsing for `X-AngkorGate-Signature` HMAC webhook verification.
3. Enforces roles/permissions cleanly using Dual-Mode RBAC (`APP_LOCAL` vs `CENTRALIZED`).
@end

## Next Steps

@linkcard{title="Connect Your App to AngkorGate" href="/guides/connect-your-app/" description="Register your client app in Console /apps and configure Redirect URIs, Web Origins, RBAC Strategy, and Default Registration Roles."}
@linkcard{title="Official SDKs & Packages" href="/guides/sdk-packages/" description="Full TypeScript reference for all five @angkorgate/* packages."}
