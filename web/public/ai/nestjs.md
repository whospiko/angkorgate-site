# AngkorGate + NestJS Microservice — AI Coding Agent Integration Playbook

> **How to use this file:** Give this `.md` to your AI coding agent and say:
> *"Read `@angkorgate-nestjs.md` and wire AngkorGateModule, global/route auth & RBAC guards, and verified webhook handlers into this NestJS service."*

---

## Agent Mission & Execution Rules

1. Inspect `package.json`, `src/app.module.ts`, and `src/main.ts` before editing.
2. Use **`@angkorgate/nestjs`** (`AngkorGateModule.forRootAsync`, `AngkorGateService`, Guards & Decorators).
3. If implementing `@AngkorGateWebhook()`, enable `rawBody: true` in `NestFactory.create(AppModule, { rawBody: true })`.
4. Verify with `npm run build` and existing unit tests (`npm test`).

---

## Step 1: Install & Environment Variables

```bash
npm install @angkorgate/nestjs
```

`.env`:
```env
# Public Core/OIDC URL (or internal Core URL in Docker/K8s; e.g. https://id.example.com in v0.8.8 multi-subdomain)
ANGKORGATE_URL=http://localhost:8080
ANGKORGATE_CLIENT_ID=my-m2m-service
ANGKORGATE_CLIENT_SECRET=your-client-secret
ANGKORGATE_API_KEY=ag_live_...
ANGKORGATE_WEBHOOK_SECRET=whsec_...
# Optional workspace scoping (v0.8.0+):
# ANGKORGATE_TENANT_SLUG=sokha-labs
```

---

## Step 2: Wire `AngkorGateModule` (`src/app.module.ts`)

```ts
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { AngkorGateModule } from "@angkorgate/nestjs";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AngkorGateModule.forRootAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseUrl: config.get<string>("ANGKORGATE_URL", "http://localhost:8080"),
        tenantSlug: config.get<string>("ANGKORGATE_TENANT_SLUG"),
        clientId: config.get<string>("ANGKORGATE_CLIENT_ID"),
        clientSecret: config.get<string>("ANGKORGATE_CLIENT_SECRET"),
        apiKey: config.get<string>("ANGKORGATE_API_KEY"),
        webhookSecret: config.get<string>("ANGKORGATE_WEBHOOK_SECRET"),
        useJwks: true,
      }),
    }),
  ],
})
export class AppModule {}
```

---

## Step 3: Guard Controllers & Consume Open APIs / Webhooks

```ts
import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  AngkorGateAuthGuard,
  AngkorGatePermissionsGuard,
  AngkorGateRolesGuard,
  AngkorGateService,
  AngkorGateWebhook,
  CurrentAuthUser,
  Public,
  RequirePermissions,
  Roles,
  type AngkorGateUser,
} from "@angkorgate/nestjs";

@Controller("api")
@UseGuards(AngkorGateAuthGuard, AngkorGateRolesGuard, AngkorGatePermissionsGuard)
export class ApiController {
  constructor(private readonly angkorGate: AngkorGateService) {}

  // Accepts OIDC Bearer JWT or x-api-key (x-api-key resolves with roles ["DEVELOPER", "API_KEY"] and permissions [])
  @Get("me")
  getMe(@CurrentAuthUser() user: AngkorGateUser) {
    return {
      id: user.id,
      email: user.email,
      avatarUrl: user.picture ?? user.avatarUrl ?? null,
      roles: user.roles,
      permissions: user.permissions,
    };
  }

  // @Roles / @RequirePermissions enforce user or M2M JWT claims (x-api-key callers lack user permissions and get 403)
  @Get("users")
  @Roles("ADMIN")
  @RequirePermissions("user:read")
  listUsers() {
    return this.angkorGate.listUsers({
      page: 1,
      limit: 20,
      fields: ["id", "email", "fullName", "avatarUrl", "roles", "isActive"],
    });
  }

  @Get("employees")
  @Roles("ADMIN", "HR")
  @RequirePermissions("employee:read")
  listEmployees() {
    return this.angkorGate.listEmployees({
      appCode: "my-hr-app",
      employmentType: "FULL_TIME",
      fields: ["id", "employeeCode", "fullName", "appCode", "employmentType"],
    });
  }

  @Get("employees/:code")
  @RequirePermissions("employee:read")
  getEmployeeByCode(@Param("code") code: string) {
    return this.angkorGate.getEmployeeByCode(code, [
      "id",
      "employeeCode",
      "fullName",
      "status",
    ]);
  }

  @Get("rbac-catalog")
  @Roles("ADMIN")
  async getRbacCatalog() {
    // Raw SDK resource getters (rbac, tenants, apps, etc.) require an explicit credential:
    const cred = await this.angkorGate.resolveServiceCredential();
    const [roles, permissions] = await Promise.all([
      this.angkorGate.rbac.listRoles(cred, "my-app"),
      this.angkorGate.rbac.listPermissions(cred, "my-app"),
    ]);
    return { roles, permissions };
  }

  @Post("webhooks/angkorgate")
  @Public()
  @AngkorGateWebhook()
  onWebhook(@Body() payload: { event: string; data: unknown }) {
    return { received: true, event: payload.event };
  }
}
```

And in `src/main.ts`, ensure `rawBody: true` is passed if `@AngkorGateWebhook()` is used:
```ts
const app = await NestFactory.create(AppModule, { rawBody: true });
```

### Multi-Tenant Scoping & RBAC Open API (`v0.8.0+` / `v0.8.6+`)
- Pass `tenantId` or `tenantSlug` inside `AngkorGateModule.forRootAsync(...)`, or call `this.angkorGate.forTenant("sokha-labs")` to scope REST calls (`X-Tenant-Id` / `X-Tenant-Slug`).
- `this.angkorGate.tenants` manages workspaces using an **Admin Bearer JWT** (`this.angkorGate.tenants.list(adminJwt)` — Core `/tenants` endpoints require Bearer JWT, not `x-api-key`).
- Top-level service wrappers (`listUsers`, `listEmployees`, `getEmployeeByCode`, etc.) call `resolveServiceCredential()` automatically. Sub-resource getters like `this.angkorGate.rbac` expect the credential as the first argument (`const cred = await this.angkorGate.resolveServiceCredential(); await this.angkorGate.rbac.listRoles(cred, "my-app")`).

---

## Verification Checklist
1. `npm run build` succeeds.
2. `@Public()` excludes public health & webhook routes when guards are registered globally or per controller.
3. Unauthenticated calls return `401` and insufficient roles/permissions return `403`.
