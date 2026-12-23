# AngkorGate Core SDK (`@angkorgate/sdk`) — AI Coding Agent Integration Playbook

> **How to use this file:** Give this `.md` to your AI coding agent when building custom Node, Bun, Deno, Edge Worker, CLI, or M2M integrations using `@angkorgate/sdk`.

---

## Agent Mission & Verified APIs

`@angkorgate/sdk` has **zero runtime dependencies** and runs on standard `fetch` + `crypto.subtle`.

```bash
npm install @angkorgate/sdk
```

> **URL Note (`v0.8.8`):** `baseUrl` should always point to AngkorGate **Core / OIDC** (e.g. `http://localhost:8080`, `https://id.example.com` in multi-subdomain deployments, or your internal Docker/K8s Core URL).

### 1. Local RS256 JWKS Token Verification & Introspection

```ts
import {
  AngkorGateClient,
  hasAnyRole,
  hasPermission,
  resolveRbacMode,
  verifyWebhookSignature,
} from "@angkorgate/sdk";

const ag = new AngkorGateClient({
  baseUrl: process.env.ANGKORGATE_URL || "http://localhost:8080",
  clientId: process.env.ANGKORGATE_CLIENT_ID,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET,
  useJwks: true,
});

// Verify OIDC RS256 JWT or x-api-key (ag_live_ / ag_test_)
const user = await ag.verifyToken(incomingToken);

if (resolveRbacMode(user) === "CENTRALIZED") {
  if (!hasPermission(user, "orders:write")) throw new Error("Forbidden");
} else {
  if (!hasAnyRole(user, ["ADMIN", "STAFF"])) throw new Error("Forbidden");
}
```

### 2. App-Scoped Registration & Auth (`v0.7.0+`)

```ts
// Register a user directly into a specific application (assigns app's configured defaultRegisterRoles & enrolls user_app_access)
const result = await ag.auth.register({
  fullName: "Sokha Chan",
  email: "sokha@example.com",
  password: "StrongPassword!2026",
  appCode: "my-portal-app",
});
```

### 3. OIDC PKCE Authorization URL & Signup Hint (`screenHint: "signup"`)

```ts
import { buildAuthorizationUrl, exchangeAuthorizationCode } from "@angkorgate/sdk";

const { url, transaction } = await buildAuthorizationUrl({
  baseUrl: "http://localhost:8080",
  clientId: "my-spa-app",
  redirectUri: "http://localhost:3000/callback",
  scope: "openid profile email roles offline_access",
  screenHint: "signup", // Omit for normal sign-in; "signup" opens Hosted Register UI (routes to SIGNIN_URL in v0.8.8)
});
```

### 4. Multi-Tenant Workspaces (`v0.8.0+`)

```ts
const tenantScoped = new AngkorGateClient({
  baseUrl: "http://localhost:8080",
  tenantSlug: "sokha-labs", // or tenantId: "<uuid>" -> sends X-Tenant-Slug / X-Tenant-Id
  useJwks: true,
});

// Or derive a workspace-scoped client from an existing instance:
const sokhaClient = ag.forTenant("sokha-labs");

// Manage workspaces & collaborators (requires Admin Bearer JWT, not x-api-key):
const workspaces = await ag.tenants.list(adminToken);
await ag.tenants.addMember(adminToken, "sokha-labs", {
  email: "dev@sokha.com",
  role: "DEVELOPER",
});
```

### 5. M2M `client_credentials` & Users / Employees / RBAC Open API

```ts
const tokenSet = await ag.getClientCredentialsToken({ scope: "openid roles" });

const users = await ag.listUsers(process.env.ANGKORGATE_API_KEY!, {
  appCode: "my-portal-app",
  page: 1,
  limit: 20,
  fields: ["id", "email", "fullName", "avatarUrl", "roles", "isActive"],
});

// Employees Open API (via x-api-key with `employees` resource + optional allowedEndpoints)
const staff = await ag.employees.list(process.env.ANGKORGATE_API_KEY!, {
  appCode: "my-hr-app",
  employmentType: "FULL_TIME",
  fields: ["id", "employeeCode", "fullName", "appCode", "employmentType"],
});
const oneStaff = await ag.employees.getByCode(
  process.env.ANGKORGATE_API_KEY!,
  "EMP-001",
  ["id", "employeeCode", "fullName", "status"],
);

// RBAC Open API (`v0.8.6+`, via x-api-key with `roles` / `permissions` enabled)
const appRoles = await ag.rbac.listRoles(process.env.ANGKORGATE_API_KEY!, "my-portal-app");
const appPerms = await ag.rbac.listPermissions(process.env.ANGKORGATE_API_KEY!, "my-portal-app");

// Discover exposed resources & granular endpoints (requires Admin Bearer JWT):
const catalog = await ag.apiKeys.getResources(adminToken);
```

---

## Important Endpoint Notes
- OIDC Discovery: `GET /.well-known/openid-configuration` (302 -> `/oidc/.well-known/openid-configuration`)
- UserInfo endpoint: `ALL /oidc/me` (not `/oidc/userinfo`)
- Multi-Tenant Headers: `X-Tenant-Id` (UUID) or `X-Tenant-Slug` (slug), plus `GET/POST /tenants`, `PATCH/DELETE /tenants/:idOrSlug`, and `/tenants/:idOrSlug/members` (Bearer JWT)
- Auth Methods Policy Check: `ag.system.getAuthMethods("my-portal-app")` (`GET /system/auth-methods?app=...`)
- Avatars: public `GET /auth/avatars/cute/:seed` & `user.picture` OIDC claim (`profile` scope)
- HR Claim & Employees Open API (`hr:employee`): `employee` object includes `id`, `employeeCode`, `appCode`, `employmentStatus`, `employmentType`, `fullName`, `departmentCode`, and `jobTitleCode`; all 12 HR controllers accept `x-api-key` (`@ApiSecurity('apiKeyAuth')`), granular `allowedEndpoints`, `?fields=` sparse projection, and `?appCode=<appCode|_global>` (`/employees`, `/employees/by-code/:code`, `/departments`, `/job-titles`, `/employees/holidays`, `/attendance-policies`, `/leave-requests`)
- Webhooks: validate raw request body against `X-AngkorGate-Signature` via `verifyWebhookSignature(rawBody, sig, secret)`
