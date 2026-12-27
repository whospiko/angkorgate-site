---
title: Multi-Tenant Workspaces & Isolation
description: Organize teams, client applications, RBAC policies, users, API keys, webhooks, audit logs, and HR records inside isolated AngkorGate Tenant Workspaces.
order: 2
---

**AngkorGate** (`v0.8.0+`) supports **Multi-Tenant Workspaces**, allowing platform operators to host independent teams, staging/production environments, or external partner projects on a single AngkorGate instance without cross-tenant data exposure.

@image{src="/images/console-tenants.png" alt="AngkorGate Console Workspaces and tenants page showing the All Workspaces TenantSwitcher and Default Workspace controls" expand}

## How Tenant Workspaces Work

Every isolated workspace is backed by the `tenants` and `tenant_members` schema (`1700000045000-AddMultiTenantAndAppOwnership.ts`):

| Concept | Behavior |
| :--- | :--- |
| **Tenant / Workspace (`tenants`)** | Identified by UUID `id` and lowercase slug (e.g., `sokha-labs`, `dara-clinic`). Clean boots include a built-in `default` workspace (`Default Workspace`). |
| **Collaborator Roles (`tenant_members`)** | `OWNER`, `ADMIN`, `DEVELOPER`, and `MEMBER` roles scoped exclusively to that workspace. |
| **Platform Administrators (`SUPER_ADMIN` / `ADMIN`)** | Retain global platform visibility across **All Workspaces** (`_global`) as well as platform operations (`/oauth-providers`, `/settings/*`, `/system/*`). |
| **Workspace-Scoped Admins (`DEVELOPER`, Workspace `OWNER` / `ADMIN`)** | Automatically restricted to their own workspaces and applications—blocked from viewing sibling tenants, global system config, OAuth provider secrets, or unrelated users. |

---

## What Is Isolated Per Workspace?

Switching active workspace context (via Console **Tenant Switcher**, `angkorgate_tenant` cookie, or `X-Tenant-Id` / `X-Tenant-Slug` request headers) scopes reads and writes across:

1. **OIDC / OAuth 2.0 Client Applications (`/apps`, `/apps/[code]`)**
   - New applications bind to the active workspace's `tenantId` and `ownerUserId`.
   - Delegated developers only list, inspect, or edit applications belonging to workspaces they own or manage.
2. **RBAC Roles & Permissions (`/rbac`)**
   - Custom roles and `app:resource:action` permissions bind to `tenantId` alongside app scoping (`appCode`).
   - User role pickers dynamically load all live roles (global + app/tenant-scoped) while blocking workspace members from privilege-escalating to platform `SUPER_ADMIN` or `ADMIN`.
3. **Users & Invitations (`/users`)**
   - `TenantScopeService.getVisibleUserIds()` strictly limits workspace owners and developers to users with `primaryTenantId` in their workspaces or app/tenant membership in their apps—preventing platform admin or cross-tenant directory enumeration.
4. **Scoped API Keys (`/api-keys`), Webhooks (`/webhooks`), & Audit Logs (`/audit`)**
   - API keys, signed webhook endpoints/deliveries, and audit history stay isolated within the workspace that created them.
5. **HR & Workforce (Companion: AngkorHR)**
   - Employee records, Staff Directory, Departments, Job Titles, Public Holidays, Schedules, Leave Requests, and Attendance Policies live in the standalone **[AngkorHR](https://github.com/whospiko/angkorhr)** service and inherit tenant/app scoping via `X-Tenant-Id` and `ANGKORGATE_CLIENT_ID`.

---

## Workspace-Level Self-Registration Policy

In Console **Workspaces (`/tenants`)**, each workspace provides two switches:

- **Workspace Active (`isActive`)**: Suspends self-registration across apps in the workspace when turned off.
- **Allow App Self-Registration (`allowSelfRegistration`)**:
  - **ON (`true`) or Inherit (`null`)**: Customer sign-up (`POST /auth/register`, `GET /system/auth-methods?app=...`, `/register?app=...`) follows each client application's own **Self-Registration & Default Roles** settings (`/apps/[code]` Section 4).
  - **OFF (`false`)**: Acts as a workspace-level kill switch—blocks self-registration across **all** applications inside that workspace and displays a **`SIGN-UP OFF`** badge in `/tenants`.

@note{type="tip" title="Troubleshooting 403 Self-Registration Disabled"}
If an app has **Allow Self-Registration** ON in `/apps/[code]` but `POST /auth/register` returns `403`, check **Workspaces (`/tenants`)** to ensure **Allow App Self-Registration** is enabled on the parent workspace.
@end

---

## Context Switching via Console, Cookies, and Headers

- **Console Header (`TenantSwitcher`)**: Updates the `angkorgate_tenant` cookie (`All Workspaces` for platform admins, or a specific workspace ID for focused work).
- **Direct API Calls**: Pass `X-Tenant-Id: <tenant-uuid>` or `X-Tenant-Slug: <slug>` on REST requests to `/apps`, `/users`, `/rbac`, `/api-keys`, `/webhooks`, `/audit-logs`, or `/tenants`.
- **TypeScript SDK (`@angkorgate/sdk`, `@angkorgate/nestjs`)**: Configure `tenantId` / `tenantSlug` on `AngkorGateClient`, call `client.forTenant("sokha-labs")` to scope requests dynamically, and manage workspaces/collaborators via `client.tenants` (`list`, `create`, `update`, `delete`, `listMembers`, `addMember`, `updateMemberRole`, `removeMember`).

@api{method="GET" path="/tenants"}
Lists workspaces accessible to the authenticated actor along with `memberRole`, `appCount`, and `memberCount`.
@end

@api{method="POST" path="/tenants"}
Creates an isolated workspace (`slug`, `name`, optional `description`, `allowSelfRegistration`) and assigns the caller as `OWNER`.
@end

@api{method="POST" path="/tenants/:idOrSlug/members"}
Invites or adds an existing user by `email` or `userId` with role `OWNER`, `ADMIN`, `DEVELOPER`, or `MEMBER`.
@end
