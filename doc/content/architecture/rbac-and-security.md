---
title: RBAC, API Keys & Webhooks
description: Configure AngkorGate RBAC roles, per-user GRANT/REVOKE overrides, dual-secret OIDC client rotation, scoped API keys with PII redaction, and webhooks.
order: 3
---

AngkorGate combines fine-grained **Role-Based Access Control (RBAC)** with **zero-downtime client credential rotation**, **scoped machine API keys**, and **HMAC-SHA256 webhooks**.

## RBAC Model (`src/rbac/`)

@image{src="/images/console-rbac.png" alt="AngkorGate Console Roles and Permissions RBAC management matrix" expand}

### 8 Default System Roles
`SeedRbac` provisions eight built-in system roles:

| Role | Intended Persona | Default Permission Scope |
| --- | --- | --- |
| `SUPER_ADMIN` | Platform owner | All 17 permissions + unrestricted security, RBAC & system config |
| `ADMIN` | Operations administrator | All 17 permissions across users, apps, OAuth, audit & directory |
| `DEVELOPER` | Application engineer | `app:*`, `oauth:*`, `apikey:*`, plus `user:read`, `employee:read`, `audit:read` |
| `MANAGER` | Team lead | Staff, leave, attendance oversight, user read, audit visibility |
| `HR` | People & workforce admin | Employee directory, org chart, schedules, attendance, leave queue, user read/write |
| `ACCOUNTING` | Finance & audit | Staff directory read, audit read |
| `RECEPTIONIST` | Front-desk operations | Staff directory read |
| `CUSTOMER` | End user | Self-service `/account` portal access only (`0` admin permissions) |

### 17 Default `resource:action` Permissions
- **Users**: `user:read`, `user:write`, `user:delete`
- **RBAC**: `role:read`, `role:write`, `permission:read`, `permission:write`
- **Directory & HR**: `employee:read`, `employee:write`
- **OIDC & OAuth**: `app:read`, `app:write`, `oauth:read`, `oauth:write`
- **Developer & Audit**: `apikey:read`, `apikey:write`, `apikey:delete`, `audit:read`

### Per-User `GRANT` / `REVOKE` Overrides
Beyond role inheritance, administrators can attach user-level exceptions via `POST /rbac/overrides` and `DELETE /rbac/overrides`. Effective permissions (`GET /rbac/users/:userId/permissions`) are evaluated deterministically as:

```text
Effective Permissions = (Role Permissions ∪ User GRANTs) − User REVOKEs
```

### Role-Driven Console Access & Sidebar Visibility
- **`allowedDashboardRoles`**: Stored in `system_config` and configurable under **Settings → Content Management** (`/settings/content`). Users without an allowed role are routed cleanly to `/account`.
- **`sidebarGroupRoles`**: Controls which Console sidebar groups and Portal Hub cards render for each role (`filterNavGroups` in `angkorgate-console/lib/sidebar-visibility.ts`), paired with server-side route guards.

## Client Applications, User Access & Dual-Secret Rotation

Managed at **Console → Client Applications** (`/apps` and `/apps/[code]`) and `/admin/apps/*`:

- **4-Step Registration Wizard & Dedicated Client Workspace (`/apps/[code]`)**: Configure Client ID (`appCode`), Confidential vs Public SPA mode, Standard Flow (`authorization_code`), Service Accounts (`client_credentials`), PKCE enforcement (RFC 7636 `S256`), wildcard/regex Redirect URIs, Web Origins, and OIDC Scopes in a full-width multi-tab page (`Settings`, `Credentials`, `Scopes`, `Users`, `SDK`, `Simulator`, `Export`).
- **Per-App User Assignment (`requireAppAssignment`)**: Toggle **Require User Assignment** per client and manage authorized accounts via `/apps/[code]?tab=users`, `/users/[id]?tab=apps`, `/admin/apps/:code/users*`, and `/users/:id/apps`. Unassigned users are blocked at OIDC login, token-login, and silent SSO (`403 APP_ACCESS_DENIED` / `access_denied`), with all assignment mutations recorded in `audit_logs` (`app.users.updated`, `app.user.assigned`, `app.user.revoked`, `user.apps.updated`).
- **1-Click Keycloak JSON Import & Export**: Import existing Keycloak client JSON directly into the wizard or export compliant JSON from the Client Detail Page (`/apps/[code]?tab=export`).
- **Live Redirect Simulator**: Validate candidate callback URLs against configured patterns before deploying.
- **Zero-Downtime Dual-Secret Rotation**: Rotating a confidential client's secret mints a new **Primary Secret** immediately while demoting the previous secret to an **Expiring Secondary Secret** with a live countdown (`1 hour`, `12 hours`, `24 hours`, or `7 days` grace window). Both secrets validate during the grace window so distributed services can roll over without dropped token requests.

## Scoped API Keys & PII Projections (`src/api-keys/`)

For machine-to-machine data sharing and automated integrations, **Console → API Keys** (`/api-keys`) issues scoped API keys:

- **Key Format**: `ag_live_<64-hex>` or `ag_test_<64-hex>` (stored as SHA-256 hashes; plaintext secret shown once on creation).
- **Resource & Method Matrix**: Restrict keys to specific Open API resources (`employees`, `users`) and HTTP methods (`GET`, `POST`, `PATCH`, `DELETE`).
- **Field-Level PII Projections**: Withhold sensitive attributes per API key (e.g., `dateOfBirth`, `phone`, `nationalId`, `address` on `employees`; `email`, `phone` on `users`) and support sparse `?fields=...` queries intersected with the key's allowlist.
- **Rate Limits & Expiry**: Configure per-key rate limits, expiration timestamps, and instant revocation.

@note{type="tip" title="Verifying API keys in your services"}
`@angkorgate/sdk`, `@angkorgate/express`, and `@angkorgate/nestjs` verify both `Authorization: Bearer <jwt>` and `x-api-key: ag_live_...` headers through the same middleware and guards.
@end

## HMAC-SHA256 Webhooks (`src/webhooks/`)

Managed at **Console → Webhooks** (`/webhooks`):

- Every delivery is signed with `X-AngkorGate-Signature: sha256=<hex>` using the endpoint's `whsec_*` secret.
- Includes delivery history (`GET /webhooks/:id/deliveries`), connectivity test ping (`POST /webhooks/:id/test`), and manual retry (`POST /webhooks/deliveries/:deliveryId/retry`).

### Verified Emitted Lifecycle Events
| Category | Event Names |
| --- | --- |
| **Employee / HR** | `employee.onboarded`, `employee.updated`, `employee.terminated` |
| **Leave** | `leave.requested`, `leave.approved`, `leave.rejected`, `leave.cancelled` |
| **Attendance** | `attendance.clocked_in`, `attendance.clocked_out` |
| **Diagnostics** | `webhook.test` |

## Account Lockout, Rate Limiting & Audit Trail

- **Brute-Force Protection**: 5 consecutive failed logins trigger a 15-minute lockout (`lockedUntil`), returning `403 Forbidden` until expiry or admin unlock (`PATCH /users/:id/unlock`).
- **Rate Limiting**: Global `AppThrottlerGuard` (default 60 requests/minute/IP).
- **Audit Trail**: `AuditInterceptor` and `@Audit` metadata record administrative mutations (client registration, secret rotation, role updates, user lock/unlock, Step-Up reveals) in `audit_logs`, searchable at `/audit`.

@linkcard{title="Security Testing & DevSecOps Verification" href="/architecture/security-and-testing/" description="Inspect AngkorGate's 5-tool DevSecOps pipeline (Gitleaks, Semgrep, Trivy + SBOM, Nuclei/ZAP, Cosign) and 494 automated tests."}
