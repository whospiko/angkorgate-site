---
title: REST API, Swagger & Audit
description: Explore AngkorGate Swagger / OpenAPI 3.0 specs, TransformInterceptor response envelopes, rate limits, immutable audit logs, and OIDC scopes API.
order: 3
---

Beyond OpenID Connect (`/oidc/*`), `angkorgate-core` exposes a structured NestJS REST API with interactive Swagger documentation, consistent response/error envelopes, per-route rate limiting, and immutable audit logging.

## Interactive Swagger & OpenAPI 3.0 Spec

- **Core Swagger UI**: `http://localhost:8080/api` (includes an auto-authorization script on login inside Swagger UI)
- **Console Embedded Explorer**: **Developer Portal → API Explorer** (`http://localhost:4000/api-explorer`)
- **OpenAPI 3.0 JSON**: `GET http://localhost:8080/api-json` (also fetchable via `client.getOpenApiSpec()` in `@angkorgate/sdk`)

## Response & Error Envelopes (`src/common/`)

@tabs
[Success (`TransformInterceptor`)]
All Core REST endpoints (except `@SkipTransform()` routes like `/`, `/.well-known/openid-configuration`, `/oidc/*`, `/auth/oauth/:provider`, and binary document downloads) wrap payloads consistently:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Resource retrieved successfully",
  "data": {},
  "meta": {
    "timestamp": "2026-12-07T18:00:00.000Z",
    "path": "/rbac/roles",
    "requestId": "req_01J...",
    "durationMs": 4
  }
}
```

[Errors (`AllExceptionsFilter`)]
Exceptions and PostgreSQL `QueryFailedError` codes are normalized into a safe error envelope (`23505` unique violation → `409 Conflict`; `23503`/`23502`/`23514`/`22P02` → `400 Bad Request`):

```json
{
  "success": false,
  "statusCode": 409,
  "message": "Duplicate resource",
  "error": "Conflict",
  "details": null,
  "meta": {
    "timestamp": "2026-12-07T18:00:00.000Z",
    "path": "/users",
    "requestId": "req_01J..."
  }
}
```
@end

## Rate Limiting (`AppThrottlerGuard`)

Core enforces IP-based throttling via `@Throttle` across sensitive authentication endpoints:

| Endpoint Group | Limit |
| --- | --- |
| **Global default** | `60 req / min / IP` |
| `POST /auth/login/mfa`, `/auth/verify-email`, `/auth/mfa/verify`, `/auth/passwordless/*/verify`, `/auth/step-up/verify`, `/auth/step-up/passkey/verify`, `GET/POST /auth/email/confirm` | `10 req / min / IP` |
| `POST /auth/login`, `/auth/reset-password`, `/auth/accept-invite`, `/auth/passwordless/*/request`, `/auth/mfa/setup`, `/auth/mfa/disable` | `5 req / min / IP` |
| `POST /auth/register`, `/auth/forgot-password`, `/auth/mfa/backup-codes/regenerate`, `/auth/step-up/email-otp/request`, `/auth/email/change-request` | `3 req / min / IP` |
| `POST /auth/resend-verification`, `/auth/email/resend` | `2 req / min / IP` |

## Scoped API Keys, Scopes Catalog & Audit Logs

@image{src="/images/console-api-keys.png" alt="AngkorGate Console API Keys manager for scoped ag_live_ and ag_test_ machine keys" expand}

### Dedicated API Key Builder & Granular Endpoint Policies (`/api-keys/new`, `/api-keys/[id]/edit`)
Instead of a cramped modal dialog, Console exposes dedicated full-page flows at `/api-keys/new` and `/api-keys/[id]/edit` backed by `GET /admin/api-keys/resources`:

- **Resource & Method Matrix (`v0.8.6`)**: Enable `employees` (`GET`, `POST`, `PATCH`, `PUT`, `DELETE`), `users` (`GET`, `POST`, `PATCH`, `PUT`, `DELETE`), `roles` (`GET`, `POST`, `PATCH`, `PUT`, `DELETE`), and/or `permissions` (`GET`, `POST`, `DELETE`) independently—automatically deriving `employee:*`, `user:*`, `role:read`/`role:write`, and `permission:read`/`permission:write` permissions.
- **Granular Endpoint Filtering (`allowedEndpoints`)**: Choose **All Endpoints** for full resource access or **Specific APIs** with 1-click capability group selection (for example, granting **Staff Directory** `/employees*` without **Attendance Policies** `/attendance-policies*`, or permitting read-only `/rbac/roles` & `/rbac/export`), enforced server-side via specificity-ranked `matchExposedResourceEndpoint()`.
- **Interactive API Catalog (`View APIs`) & Field Projections**: Inspect every exposed method/path per resource, redact PII fields (`fields`), and copy generated `@angkorgate/sdk` usage snippets directly.

### Audit Trail (`src/audit/`, `/audit`)
`AuditInterceptor`, `@Audit` decorators, and `SystemController` automatically record security-sensitive mutations—client creation, dual-secret rotation, role/permission updates, user lock/unlock, API key issuance, runtime config edits (with verified `actorId` attribution and sanitized `[REDACTED]` / `[RESET]` before/after diffs), and Step-Up reveals—under `/audit-logs` (searchable in the Entra-styled **Console → Audit Logs** blade `/audit`).

### Dual-Bot Live Telegram Alerting (`TelegramAlertService`)
`AuditService.log()` also forwards structural `CREATE`, `UPDATE`, and optional `DELETE` / `REVOKE` mutations asynchronously to Bot 2 (**System Changes Bot**), while authentication services (`auth`, `passkey`, `passwordless`, `oauth`) stream login successes and failures to Bot 1 (**Login & Security Alert Bot**). Sensitive metadata keys (`password`, `secret`, `token`, `apiKey`, `privateKey`, `mfaSecret`, `hash`, `rawKey`, `backupCodes`) are scrubbed automatically, and test alerts can be triggered via `POST /system/runtime-config/test-telegram`. See [Dual-Bot Live Telegram Alerts](/guides/telegram-alerts/) for setup and key reference.

### OIDC Scopes Catalog (`/admin/scopes`)
Manage standard and custom OIDC scope-to-claim mappings (`openid`, `profile`, `email`, `phone`, `roles`, `permissions`, `hr:employee`, `offline_access`) via `/admin/scopes` CRUD endpoints.

### System Health & Cache Controls (`/system/health`, `/system/cache`)
- `GET /` & `GET /system/health`: Reports database connectivity, OIDC readiness, and uptime.
- `GET /system/cache` & `POST /system/cache/purge`: Inspect Redis vs in-memory LRU status and purge cached entries (also accessible via the Console `Cmd+K` Command Palette).
- `POST /system/runtime-config/test-telegram`: Send an immediate test alert for `channel: "login"` or `"audit"` (`app:write` permission).

## Users, Employees & RBAC Open API (`src/users/`, `src/employees/`, `src/rbac/`)

External microservices can call `/users*`, `/employees*`, `/rbac/roles*`, and `/rbac/permissions*` via **`x-api-key: ag_live_...`** (or `Authorization: Bearer`) with `UnifiedAuthGuard`, per-resource HTTP method policies (`GET`, `POST`, `PATCH`, `PUT`, `DELETE`), granular `allowedEndpoints` route filtering, `TenantScopeService` `appCode`/`tenantId` isolation, and `FieldProjectionInterceptor` (`?fields=...`):

- **Users & App Access Open API (`src/users/`, `src/apps/`, `/users*`, `/admin/apps*`)**: List/search users (`GET /users`), fetch user details (`GET /users/:id` with linked employee `fullName` & `oauthProviders`), create/invite users (`POST /users`, `POST /users/invite` with optional `appCodes`), manage per-app user access (`GET/PUT /users/:id/apps`, `GET/PUT /admin/apps/:code/users`, `POST/DELETE /admin/apps/:code/users/:userId`), update/activate/deactivate/unlock accounts, and manage user sessions (`GET /users/:id/sessions`, `/users/:id/sessions/revoke-*`).
- **RBAC Open API (`src/rbac/`, `/rbac/roles*`, `/rbac/permissions*`)**: Manage app-scoped or global roles (`GET/POST /rbac/roles`, `GET/PATCH/DELETE /rbac/roles/:id`, role-permission assignments, and user role assign/unassign/assign-bulk) and permissions (`GET/POST /rbac/permissions`, `POST /rbac/permissions/bulk`, `GET/DELETE /rbac/permissions/:code`, portable `/rbac/export`, `/rbac/import`, and user `/rbac/overrides`), with `@ApiSecurity('apiKeyAuth')` and entity `?fields=` projection while preserving `/rbac/export` and `/rbac/permissions/bulk` envelopes.
- **Employees & Workforce Open API (`src/employees/`, `/employees*`, `@ApiSecurity('apiKeyAuth')`)**: *(Toggle `enableErpHrModules` in **Settings → Content Management** `/settings/content` to show or hide in Console.)* Full Open API parity across all **12 HR & Employee controllers** (`/employees`, `/departments`, `/job-titles`, `/attendance-policies`, `/leave-requests`, `/leave-policies`, `/attribute-schemas`): query staff with `QueryEmployeesDto` (`?appCode=<appCode|_global>`, `?employmentType=`, `?fields=...`), look up staff via `GET /employees/by-code/:code`, `GET /employees/by-user/:userId`, `GET /employees/:id`, `GET /employees/:id/direct-reports`, and `GET /employees/org-chart`, manage onboarding/termination (`terminationDate` + auto-deactivate linked auth account), positions, schedules & overrides, attendance logs/timesheets + CSV export, and leaves with automatic `user_app_access` synchronization and `hr:employee` OIDC claims.

@image{src="/images/console-employees.png" alt="AngkorGate HR Portal Organization & Staff hub showing grouped vertical rail (People, Time Off, Structure) and compact HrAppScopeBar Target Application filter" expand}
