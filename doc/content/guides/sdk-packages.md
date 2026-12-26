---
title: Official SDKs & Packages
description: Compare and integrate @angkorgate/sdk, @angkorgate/react, @angkorgate/nextjs, @angkorgate/express, and @angkorgate/nestjs with JWKS and RBAC helpers.
order: 1
---

AngkorGate ships five official TypeScript/JavaScript packages under `packages/`, built with `tsup` as dual ESM + CJS bundles with complete `.d.ts` declarations.

**Current SDK Release:** `v0.9.4`

@note{type="tip" title="AI-Ready Integration Playbooks (.md)"}
Using Cursor, Claude Code, Codex, Windsurf, or Antigravity? Give your coding agent a single ready-made Markdown spec from [AI Agent Integration Playbooks](/guides/ai-agent-integration/) (including raw `/ai/nextjs.md`, `/ai/react.md`, `/ai/express.md`, `/ai/nestjs.md`, and `/ai/sdk.md`) so it wires middleware, callbacks, signup hints, JWKS, and RBAC automatically.
@end

@note{type="tip" title="Register your client before wiring an SDK"}
Follow [Connect Your App](/guides/connect-your-app/) to create an `SPA / React`, `Confidential Web`, or `M2M Service` client in Console `/apps` and configure Redirect URIs, Web Origins, and Scopes first.
@end

## Package Ecosystem Overview

| Package | Version | Target Environment | Key Capabilities |
| --- | --- | --- | --- |
| `@angkorgate/sdk` | `0.9.4` | Any JS/TS runtime (Node, Bun, Deno, Edge, Browsers) | **Zero runtime dependencies**. `AngkorGateClient`, `tenants` & `forTenant()` multi-tenant scoping, local JWKS verification, OIDC PKCE helpers, RBAC helpers, `verifyWebhookSignature` |
| `@angkorgate/react` | `0.9.4` | React 18 / 19 SPAs | `<AngkorGateProvider>`, `<Protect>`, `<UserButton>`, `<UserProfile>`, `<OidcCallback>`, `useAuth()`, `useAuthFetch()` |
| `@angkorgate/nextjs` | `0.9.4` | Next.js 14+ App Router | `angkorgateMiddleware()`, `auth()`, `currentUser()`, `requireAuth()`, `withAngkorGateAuth()`, `verifyAngkorGateRequest()`, plus all React exports |
| `@angkorgate/express` | `0.9.4` | Express 4.18+ / 5.x APIs | `createAngkorGateExpress()`, `angkorgateAuth()`, `requireRole()`, `requirePermission()`, `angkorgateWebhook()` |
| `@angkorgate/nestjs` | `0.9.4` | NestJS 10+ Services | `AngkorGateModule.forRoot()` / `forRootAsync()`, `AngkorGateService`, Guards & Decorators (`@Public()`, `@Roles()`, `@RequirePermissions()`, `@AngkorGateWebhook()`) |

@note{type="tip" title="Building all packages in the monorepo"}
From the `angkorgate/` root directory, run `npm run build:packages` to compile all five packages to `dist/`, and `npm run test:packages` to run their test suites.
@end

## Quickstart by Framework

@tabs
[@angkorgate/sdk]
```ts {title="server.ts"}
import {
  AngkorGateClient,
  buildAuthorizationUrl,
  exchangeAuthorizationCode,
  hasRole,
  verifyWebhookSignature,
} from "@angkorgate/sdk";

const client = new AngkorGateClient({
  baseUrl: "http://localhost:8080",
  clientId: "my-m2m-service",
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET,
  useJwks: true,
  issuer: "http://localhost:8080/oidc",
  tenantSlug: "sokha-labs", // optional X-Tenant-Slug (or tenantId for X-Tenant-Id)
});

// Or derive a workspace-scoped client dynamically:
const wsClient = client.forTenant("sokha-labs");
const workspaces = await client.tenants.list(adminToken);

// Verify a Bearer JWT or ag_live_ / ag_test_ API key
const user = await client.verifyToken(token);
if (hasRole(user, "ADMIN")) {
  console.log("Authorized admin:", user.email);
}

// Start an OIDC PKCE flow
const { url, transaction } = await buildAuthorizationUrl({
  baseUrl: "http://localhost:8080",
  clientId: "my-spa-app",
  redirectUri: "http://localhost:3001/callback",
  scope: "openid profile email roles offline_access",
});

// Verify HMAC webhook signature (X-AngkorGate-Signature)
const valid = await verifyWebhookSignature(
  rawBody,
  signatureHeader,
  process.env.ANGKORGATE_WEBHOOK_SECRET!
);
```

[@angkorgate/react]
```tsx {title="src/App.tsx"}
import {
  AngkorGateProvider,
  AuthLoading,
  Protect,
  SignInButton,
  SignedIn,
  SignedOut,
  UserButton,
  UserProfile,
} from "@angkorgate/react";

export function App() {
  return (
    <AngkorGateProvider
      clientId="my-spa-app"
      baseUrl="http://localhost:8080"
      consoleUrl="http://localhost:4000"
    >
      <AuthLoading>
        <p>Checking session...</p>
      </AuthLoading>

      <SignedOut>
        <SignInButton />
      </SignedOut>

      <SignedIn>
        <UserButton showRoles />
        <UserProfile showRoles showPermissions />
        <Protect
          allRoles={["HR"]}
          allPermissions={["employee:read", "employee:write"]}
          fallback={<p>Insufficient permissions</p>}
        >
          <ProtectedDashboard />
        </Protect>
      </SignedIn>
    </AngkorGateProvider>
  );
}
```

[@angkorgate/nextjs]
```ts {title="middleware.ts"}
import { NextResponse } from "next/server";
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";

export default angkorgateMiddleware({
  protectedRoutes: ["/*"],
  publicRoutes: ["/", "/pricing"],
  loginPath: "/login",
  callbackPath: "/callback",
  afterSignInPath: "/dashboard",
  afterAuth(auth, request) {
    if (
      auth.isAuthenticated &&
      request.nextUrl.pathname.startsWith("/admin") &&
      !auth.hasRole("ADMIN")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  },
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

[@angkorgate/express]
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
  baseUrl: "http://localhost:8080",
  useJwks: true,
  webhookSecret: process.env.ANGKORGATE_WEBHOOK_SECRET,
});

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

[@angkorgate/nestjs]
```ts {title="src/directory.controller.ts"}
import { Controller, Get, Param, Post, Body, UseGuards } from "@nestjs/common";
import {
  AngkorGateAuthGuard,
  AngkorGatePermissionsGuard,
  AngkorGateRolesGuard,
  AngkorGateService,
  AngkorGateWebhook,
  CurrentAuthUser,
  Public,
  RequirePermissions,
  type AngkorGateUser,
} from "@angkorgate/nestjs";

@Controller("directory")
@UseGuards(AngkorGateAuthGuard, AngkorGateRolesGuard, AngkorGatePermissionsGuard)
export class DirectoryController {
  constructor(private readonly angkorGate: AngkorGateService) {}

  @Get("users")
  @RequirePermissions("user:read")
  listUsers(@CurrentAuthUser() user: AngkorGateUser) {
    return this.angkorGate.listUsers({
      page: 1,
      limit: 20,
      fields: ["id", "email", "fullName", "roles", "isActive"],
    });
  }

  @Get("users/:id")
  @RequirePermissions("user:read")
  getUser(@Param("id") id: string) {
    return this.angkorGate.getUser(id, ["id", "email", "fullName", "roles"]);
  }

  @Get("employees")
  @RequirePermissions("employee:read")
  listEmployees() {
    return this.angkorGate.listEmployees({
      appCode: "my-hr-app",
      employmentType: "FULL_TIME",
      status: "ACTIVE",
      fields: ["id", "employeeCode", "fullName", "appCode", "employmentType"],
    });
  }

  @Get("employees/code/:code")
  @RequirePermissions("employee:read")
  getEmployeeByCode(@Param("code") code: string) {
    return this.angkorGate.getEmployeeByCode(code, ["id", "employeeCode", "fullName", "status"]);
  }

  @Post("webhooks")
  @Public()
  @AngkorGateWebhook()
  handleWebhook(@Body() payload: Record<string, unknown>) {
    return { received: true, event: payload.event };
  }
}
```
@end

## Deep Dive: Next.js Server Helpers & Route Handlers

In Next.js App Router, `@angkorgate/nextjs/server` supports both Server Components and Route Handlers with local WebCrypto RS256 JWKS verification, opaque token fallback, and transparent refresh-token rotation:

@explained
```tsx
// app/dashboard/page.tsx
import { auth, requireAuth } from "@angkorgate/nextjs/server"; // (1)

export default async function DashboardPage() {
  const session = await requireAuth({ // (2)
    loginPath: "/login",
    anyRole: ["ADMIN", "DOCTOR"],
  });

  const { user, hasAnyPermission } = await auth(); // (3)

  return (
    <div>
      <h1>Welcome {user?.name ?? session.userId}</h1>
      {hasAnyPermission(["employee:read", "user:read"]) && <p>Directory Access Enabled</p>}
    </div>
  );
}
```

(1) Import server-only helpers from `@angkorgate/nextjs/server`. Set `ANGKORGATE_URL` for internal Docker/VPC Core routing if different from `NEXT_PUBLIC_ANGKORGATE_URL`.

(2) `requireAuth()` enforces authentication and optional RBAC roles/permissions before rendering, redirecting unauthenticated visitors to `loginPath`.

(3) `auth()` reads the verified session and exposes `user`, `userId`, `hasRole()`, and `hasAnyPermission()`.
@end

For API Route Handlers, wrap handlers with `withAngkorGateAuth`:

```ts {title="app/api/staff/[id]/route.ts"}
import { NextResponse } from "next/server";
import { withAngkorGateAuth } from "@angkorgate/nextjs/server";

export const GET = withAngkorGateAuth<{ id: string }>(
  async (_request, { userId, params, hasPermission }) => {
    return NextResponse.json({
      staffId: params.id,
      requestedBy: userId,
      canEdit: hasPermission("employee:write"),
    });
  },
  {
    roles: ["HR", "ADMIN"],
    permission: "employee:read",
  }
);
```

## Resource Namespaces in `@angkorgate/sdk`

`AngkorGateClient` exposes modular namespaces covering every AngkorGate Core module:

- `client.auth` — Login, configurable app-scoped `register(RegisterInput)` (`dateOfBirth?`, `appCode?`, `CoreRegisterResponse`), MFA, Passkeys, Magic Link / OTP, Step-Up, Sessions, OAuth linking
- `client.oidc` & `buildAuthorizationUrl` — Supports `screenHint: "signup"` (`screen_hint=signup`) for Hosted Sign-Up, `/oidc/sso-session`, `/oidc/interaction/:uid*`, `/admin/oidc/settings`
- `client.apps` & `client.scopes` — OIDC client apps (`requireAppAssignment`, `rbacMode`), per-app user assignments (`listUsers`, `setUsers`, `assignUser`, `removeUser`), dual-secret rotation, scopes, plus `client.getClientRbacMode(appCode?)`
- `client.users` & `client.rbac` — Users Open API (`listUsers` with optional `appCode` / `_global` filter, hydrated `appCodes`, `getUser`, `createUser`/`inviteUser` with optional `appCodes`, `listApps`/`setApps`, `updateUser`, `deleteUser`, `?fields=` projection, sessions; plus `client.listUserApps`/`setUserApps` and `AngkorGateService.listUserApps`/`setUserApps` in `@angkorgate/nestjs`) and app-scoped RBAC roles (`listRoles(token, appCode?)`, `appCode` on roles), `app:resource:action` permissions (`listPermissions(token, appCode?)`, `createPermissionsBulk()`, `deletePermission()`), portable JSON bundle sync (`exportBundle(token, appCode?)`, `importBundle(token, input)`), and `GRANT`/`REVOKE` overrides
- `resolveRbacMode(user, fallback?)`, `hasRole()`, `hasPermission()` (supports `*` and `prefix:*` wildcards) — exported from `@angkorgate/sdk` (and re-exported by `@angkorgate/nestjs` / `@angkorgate/express`)
- `client.apiKeys` & `client.webhooks` — Scoped API keys (`employees`, `users`), live `getResources()` endpoint catalog discovery, granular `allowedEndpoints` / `ResourceEndpointMeta` policy support, and webhook deliveries & retries
- `client.audit` & `client.system` — Audit logs, health, branding, runtime config, cache purge
- `client.employees` — Full Employees Open API & HR Workforce wrapper (`list`, `get`, `getByCode`, `getByUserId`, `getDirectReports`, `getOrgChart`, `create`, `update`, `remove`, `exportCsv`, `importBulk`, plus departments, job titles, positions, schedules, attendance policies/logs, and leave requests with `?appCode=`, `?employmentType=`, and `?fields=` projection; mirrored on `AngkorGateService` in `@angkorgate/nestjs`)

## Dual-Mode RBAC Pattern (`APP_LOCAL` vs `CENTRALIZED`)

If your app wants to switch seamlessly between **Option A — App-Local Roles** (`APP_LOCAL`) and **Option B — Centralized AngkorGate Permissions** (`CENTRALIZED`) controlled per client in Console `/apps/[code]`, inspect `resolveRbacMode(user)`:

```ts {title="src/common/app-rbac.helper.ts"}
import { ForbiddenException } from "@nestjs/common";
import { hasAnyRole, hasPermission, resolveRbacMode, type AngkorGateUser } from "@angkorgate/sdk";

export function assertAuthorized(
  user: AngkorGateUser | undefined,
  opts: { roles: string[]; permission: string },
) {
  if (!user) throw new ForbiddenException("Unauthenticated");

  if (resolveRbacMode(user) === "CENTRALIZED") {
    if (hasAnyRole(user, ["SUPER_ADMIN"]) || hasPermission(user, opts.permission)) {
      return true;
    }
    throw new ForbiddenException(`Requires centralized permission: ${opts.permission}`);
  }

  if (hasAnyRole(user, opts.roles)) {
    return true;
  }
  throw new ForbiddenException(`Requires one of roles: ${opts.roles.join(", ")}`);
}
```

## Frequently Asked Questions

### Which `@angkorgate/*` package should I install for my framework?
Use `@angkorgate/nextjs` for Next.js App Router (includes `angkorgateMiddleware`, `auth()`, `requireAuth()`, and React hooks), `@angkorgate/react` for React/Vite SPAs, `@angkorgate/express` for Express APIs, `@angkorgate/nestjs` for NestJS modules/guards, and `@angkorgate/sdk` for any custom JS/TS runtime or M2M client.

### How does offline JWKS verification (`useJwks: true`) work?
When `useJwks: true` is set, `AngkorGateClient` fetches and caches Core's RS256 public keys from `/oidc/jwks` and verifies JWT signatures locally using Web Crypto (`crypto.subtle`) with zero per-request network calls to Core.

### Can the backend SDKs verify both OIDC JWTs and Scoped API Keys?
Yes. `client.verifyToken()` in `@angkorgate/sdk`, `ag.auth` in `@angkorgate/express`, and `AngkorGateAuthGuard` in `@angkorgate/nestjs` accept both `Authorization: Bearer <jwt>` tokens and `x-api-key: ag_live_...` / `ag_test_...` headers through the same RBAC guards.
