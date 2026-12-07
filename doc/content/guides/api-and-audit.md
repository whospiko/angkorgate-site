---
title: REST API, Swagger & Audit
description: OpenAPI / Swagger explorer, TransformInterceptor and AllExceptionsFilter envelopes, rate limits, Audit Logs, Scopes, and optional HR/CRM modules.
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

### Audit Trail (`src/audit/`, `/audit`)
`AuditInterceptor` and `@Audit` decorators automatically record security-sensitive mutations—client creation, dual-secret rotation, role/permission updates, user lock/unlock, API key issuance, and Step-Up secret reveals—with actor ID, resource, and metadata under `/audit-logs` (searchable at **Console → Audit Logs** `/audit`).

### OIDC Scopes Catalog (`/admin/scopes`)
Manage standard and custom OIDC scope-to-claim mappings (`openid`, `profile`, `email`, `phone`, `roles`, `permissions`, `erp:customer`, `hr:employee`, `offline_access`) via `/admin/scopes` CRUD endpoints.

### System Health & Cache Controls (`/system/health`, `/system/cache`)
- `GET /` & `GET /system/health`: Reports database connectivity, OIDC readiness, and uptime.
- `GET /system/cache` & `POST /system/cache/purge`: Inspect Redis vs in-memory LRU status and purge cached entries (also accessible via the Console `Cmd+K` Command Palette).

## Optional HR, Workforce & CRM Modules

*(Toggle `enableErpHrModules` in **Settings → Content Management** `/settings/content` to show or hide these modules in the Console.)*

- **HR & Workforce (`src/employees/`, `/employees`, `/attendance`)**: Staff Directory, one-click **Assign as Staff**, resignation/termination (auto-deactivating linked auth accounts), Org Chart, Departments tree + template seeding (`POST /departments/seed/:template`), Job Titles, Work Schedules & Overrides, Team Roster, Attendance Policies (IP allowlists + Leaflet GPS geofence), Attendance Log correction, Monthly Timesheet & Overtime Summary + CSV export, Leave Queue & Policies, Public Holidays, and Expiring Employee Documents.
- **Customer CRM (`src/customers/`)**: Customer profiles, contacts, duplicate detection (`GET /customers/duplicates`), customer merge (`POST /customers/merge`), CSV export (`GET /customers/export`), bulk import (`POST /customers/import`), and custom attribute schemas (`/attribute-schemas`).
