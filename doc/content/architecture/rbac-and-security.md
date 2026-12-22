---
title: RBAC, API Keys & Webhooks
description: Configure AngkorGate RBAC roles, per-user GRANT/REVOKE overrides, dual-secret OIDC client rotation, scoped API keys with PII redaction, and webhooks.
order: 3
---

AngkorGate combines fine-grained **Role-Based Access Control (RBAC)** with **zero-downtime client credential rotation**, **scoped machine API keys**, and **HMAC-SHA256 webhooks**.

## RBAC Model (`src/rbac/`)

@image{src="/images/console-rbac.png" alt="AngkorGate Console Roles and Permissions full-width RBAC workspace with segmented Roles/Permissions switcher, Target Scope policy bar, permission previews, and unified table card" expand}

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
- **`sidebarGroupRoles`**: Controls which Console sidebar groups and Portal Hub cards render for each role (`filterNavGroups` in `apps/console/lib/sidebar-visibility.ts`), paired with server-side route guards.

### Dual-Mode Per-App RBAC (`APP_LOCAL` vs `CENTRALIZED`)

Starting in **`v0.6.1`**, `SUPER_ADMIN`, `ADMIN`, and `DEVELOPER` users can choose how each registered client application (`/apps/[code]` → **Settings → RBAC & Permission Strategy**) resolves authorization:

| Mode | Strategy | What AngkorGate Delivers in OIDC Tokens | Best For |
| --- | --- | --- | --- |
| **`APP_LOCAL`** *(Default — Option A)* | Application-local role mapping | Emits `roles` (e.g., `CLINIC_ADMIN`, `DOCTOR`, `SHORT_COURSE_STAFF`) and `rbac_mode: "APP_LOCAL"` | Multi-role domain apps that map AngkorGate roles to local module/route rules inside code |
| **`CENTRALIZED`** *(Option B)* | Centralized AngkorGate permissions | Automatically attaches the `permissions` scope, emits `rbac_mode: "CENTRALIZED"`, and injects `permissions` (`app:resource:action`) even if only `roles` scope was requested | Apps where admins want to check/uncheck feature permissions centrally in AngkorGate `/rbac` |

### Per-App Role Scoping, Batch Matrix & JSON Import/Export (`v0.6.2`)
To keep multi-application environments clearly separated and easy to automate:

- **Per-App Role Scoping (`appCode` on `roles`)**: Both **Roles** and **Permissions** support optional `appCode` isolation. Built-in `isSystem` roles (`SUPER_ADMIN`, `ADMIN`, etc.) are clearly marked **Platform Global**, while app roles (`CLINIC_MANAGER`, `CLINIC_DOCTOR`, etc.) bind to their target app (`GET /rbac/roles?appCode=...`, `_global` for platform roles). Console `/rbac` includes a full-width **Roles | Permissions** switcher + **Scope** bar synced with `?tab=...&app=...` (plus Action & Resource filters on Permissions), and Console `/users` (`/users?app=...`) provides the matching **Target Application** bar (`All Users`, `Global / Unassigned`, or individual app), **Role** & **Unverified** filters, and a clickable **App Access** column.
- **Duplicate & Copy Workflows (`v0.8.6`)**: Reuse existing policies across applications without retyping:
  - **Duplicate & Copy on Rows (`PermissionsTable` & `RolesTable`)**: Copy any permission or role code to clipboard in 1 click, or click **Duplicate** to pre-fill `Create Permission` (`resource`, `action`, `description`, target `appCode`/`prefix`) or `Create Role` (`_COPY` code, `(Copy)` name, permissions — works even on system roles).
  - **Bulk Clone Permissions (`Create Permission → Copy / Clone`)**: Select permissions from any **App / Global** scope or **Existing Role**, set the target `appCode` & namespace prefix, preview `source.code → target.code` + `Exists (skip)` badges, and create in one batch.
  - **Copy From Existing Role (`Create Role` & `Manage Permissions`)**: Apply an existing role template or click **Merge** / **Replace** inside `Manage Permissions` with automatic `resource:action` remapping into the target app, plus 1-click **Copy Codes**.
- **Batch Matrix Builder**: In Console `/rbac` → **Create Permission → Batch Matrix**, enter comma/newline-separated resources and toggle standard/custom actions (`read`, `write`, `delete`, `manage`, `export`) to generate `prefix:resource:action` combinations in one shot.
- **Portable RBAC JSON Import / Export**: Export scoped or global roles & permissions as versioned `version: "1"` JSON bundles (`GET /rbac/export?appCode=...`) and import across dev/staging/prod idempotently (`POST /rbac/import`) via Console **JSON Import / Export** (file upload, paste, dry-run diff preview, scope override options, and built-in `isSystem` role protection) or via `@angkorgate/sdk`.

### App-Scoped Permissions (`app:resource:action`) & App Preset Seed
To avoid collisions across multiple apps connected to the same AngkorGate instance (for example, Clinic vs ShortCourse both needing `settings:manage` or `reports:read`), permissions support an optional `appCode` and 3-segment `app:resource:action` codes:

- **Permission Formats**: Both platform-level `resource:action` (e.g. `user:read`) and app-scoped `app:resource:action` (e.g. `clinic:patients:read`, `sc:courses:manage`) are accepted by `CreatePermissionDto`, `CreatePermissionSchema`, and `/rbac`.
- **Console Filter & Presets**: In `/rbac` → **Permissions**, filter by **Target Application**, delete obsolete app permissions, or open **Create Permission → App Preset** to seed Clinic (`clinic:*`) or ShortCourse (`sc:*`) templates.
- **REST & SDK Endpoints**:
  - `GET /rbac/roles?appCode=<appCode>` (`_global` for platform roles)
  - `GET /rbac/permissions?appCode=<appCode>` (`_global` for platform permissions)
  - `POST /rbac/permissions/bulk` (idempotent batch creation)
  - `GET /rbac/export?appCode=<appCode>` & `POST /rbac/import` (portable JSON bundle export/import)
  - `DELETE /rbac/permissions/:code`
  - `GET /oidc/clients/:code/rbac-mode` (public metadata endpoint for downstream apps)

## Client Applications, User Access & Dual-Secret Rotation

Managed at **Console → Client Applications** (`/apps` and `/apps/[code]`) and `/admin/apps/*`:

- **4-Step Registration Wizard & Dedicated Client Workspace (`/apps/[code]`)**: Configure Client ID (`appCode`), Confidential vs Public SPA mode, Standard Flow (`authorization_code`), Service Accounts (`client_credentials`), PKCE enforcement (RFC 7636 `S256`), wildcard/regex Redirect URIs, Web Origins, and OIDC Scopes in a full-width multi-tab page (`Settings`, `Credentials`, `Scopes`, `Users`, `SDK`, `Simulator`, `Export`).
- **Per-App User Assignment (`requireAppAssignment`)**: Toggle **Require User Assignment** per client and manage authorized accounts via `/apps/[code]?tab=users`, `/users/[id]?tab=apps`, `/admin/apps/:code/users*`, and `/users/:id/apps`. Unassigned users are blocked at OIDC login, token-login, and silent SSO (`403 APP_ACCESS_DENIED` / `access_denied`), with all assignment mutations recorded in `audit_logs` (`app.users.updated`, `app.user.assigned`, `app.user.revoked`, `user.apps.updated`).
- **1-Click Keycloak JSON Import & Export**: Import existing Keycloak client JSON directly into the wizard or export compliant JSON from the Client Detail Page (`/apps/[code]?tab=export`).
- **Live Redirect Simulator**: Validate candidate callback URLs against configured patterns before deploying.
- **Zero-Downtime Dual-Secret Rotation**: Rotating a confidential client's secret mints a new **Primary Secret** immediately while demoting the previous secret to an **Expiring Secondary Secret** with a live countdown (`1 hour`, `12 hours`, `24 hours`, or `7 days` grace window). Both secrets validate during the grace window so distributed services can roll over without dropped token requests.

## Scoped API Keys & PII Projections (`src/api-keys/`)

For machine-to-machine data sharing and automated integrations, **Console → API Keys** (`/api-keys`, `/api-keys/new`, `/api-keys/[id]/edit`) issues scoped API keys:

- **Key Format**: `ag_live_<64-hex>` or `ag_test_<64-hex>` (stored as SHA-256 hashes; plaintext secret shown once on creation).
- **Resource & Method Matrix (`v0.8.6`)**: Restrict keys across **4 Open API resources**:
  - `employees` (`/employees`, 76 endpoints across directory, departments, job titles, attendance policies, leave requests/policies, attribute schemas — `GET`, `POST`, `PATCH`, `PUT`, `DELETE`)
  - `users` (`/users`, 17 endpoints across directory, invitations, lock/activate, roles, apps, sessions — `GET`, `POST`, `PATCH`, `PUT`, `DELETE`)
  - `roles` (`/rbac/roles`, 10 endpoints across Role Directory and Role Permissions & Assignments — `GET`, `POST`, `PATCH`, `PUT`, `DELETE`, deriving `role:read` / `role:write`)
  - `permissions` (`/rbac/permissions`, 10 endpoints across Permission Registry, `/rbac/export`, `/rbac/import`, and `/rbac/overrides` — `GET`, `POST`, `DELETE`, deriving `permission:read` / `permission:write`)
- **Granular Endpoint Allowlists (`allowedEndpoints`)**: Narrow keys from full resource access down to exact route patterns (e.g. permitting **Staff Directory** `/employees*` while blocking `/attendance-policies*`, or permitting read-only `/rbac/roles` & `/rbac/export` without `/rbac/import`), discovered dynamically via `GET /admin/api-keys/resources` and enforced via specificity-ranked `matchExposedResourceEndpoint()`.
- **Field-Level PII Projections**: Withhold sensitive attributes per API key (e.g., `dateOfBirth`, `phone`, `nationalId`, `address`, `userId`, `appCode`, `employmentType`, `managerId`, `terminationDate`, leave quotas, `positions`, `schedules` on `employees`; `email`, `phone` on `users`; `tenantId`/`rolePermissions` on `roles`) and support sparse `?fields=...` queries intersected with the key's allowlist (automatically skipping non-entity envelopes like `/rbac/export` and `/rbac/permissions/bulk`).
- **Rate Limits, Tenant Scoping & Expiry**: Configure per-key rate limits, workspace/`appCode` isolation via `TenantScopeService`, expiration timestamps, and instant revocation.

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

@linkcard{title="Multi-Tenant Workspaces & Isolation" href="/guides/multi-tenant-workspaces/" description="Isolate apps, roles, permissions, users, API keys, webhooks, and HR records per workspace with OWNER/ADMIN/DEVELOPER/MEMBER delegation."}
@linkcard{title="Security Testing & DevSecOps Verification" href="/architecture/security-and-testing/" description="Inspect AngkorGate's 5-tool DevSecOps pipeline (Gitleaks, Semgrep, Trivy + SBOM, Nuclei/ZAP, Cosign) and 675 automated tests across 100 suites."}
