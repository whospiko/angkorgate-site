---
title: Keycloak Migration & Hardening
description: Migrate OIDC clients from Keycloak via JSON import/export, pick OAuth flow presets, rotate dual secrets, and apply production hardening checklists.
order: 4
---

AngkorGate simplifies migrating existing OIDC workloads from Keycloak and hardening self-hosted deployments for production.

## Client Management & Keycloak Migration (`/apps`)

@image{src="/images/console-apps.png" alt="AngkorGate Console Client Applications screen showing seeded public and confidential clients" expand}

### 4-Step Client Registration Wizard
Click **+ Register Client** in **Console → Client Applications** (`/apps`):

@steps
### General Settings
Enter a unique `Client ID` (`appCode`, such as `my-web-app` or `mobile-app`), display name, and description.

### Capabilities & Flows (or 1-Click Presets)
Use the 3 quick flow presets on the Client Detail Page (`/apps/[code]` → **Settings** → **3. OAuth 2.0 & Security Flows**) or toggle flags manually (including **Require User Assignment** to restrict sign-in to assigned users):

| Preset | Confidential | Auth Code | Direct Access | Service Accounts (M2M) | Enforce PKCE (`S256`) |
| --- | --- | --- | --- | --- | --- |
| **`SPA / React`** | OFF | ON | OFF | OFF | ON |
| **`Confidential Web`** | ON | ON | OFF | OFF | ON |
| **`M2M Service`** | ON | OFF | OFF | ON | OFF |

### Redirect URIs & Web Origins
Configure exact callback URLs (for example, `http://localhost:3001/callback` or `https://app.example.com/callback`, avoiding wildcards), Post-Logout Redirect URIs, and allowed CORS Web Origins. Test candidate URLs right away in the Client Detail Page → **Simulator** tab.

### Scopes & Instant Secret Reveal
Attach OIDC scopes (`openid`, `profile`, `email`, `roles`, `permissions`, `offline_access`). Confidential clients immediately mint a 64-character secret with 1-click copy.
@end

### 1-Click Keycloak JSON Import & Export
- **Import**: Open **+ Register Client**, click **Import JSON**, paste your Keycloak client export JSON, and click **Prefill Form** to populate client ID, flows, redirect URIs, and origins automatically.
- **Export**: Open any client's detail page (`/apps/[code]`) → **Export** tab to copy or download a Keycloak-compatible client definition.

### Zero-Downtime Dual-Secret Rotation
Avoid synchronized microservice restarts when rotating confidential client credentials:

1. Open the Client Detail Page (`/apps/[code]`) → **Credentials** tab.
2. Select a grace window: **`1 hour`**, **`12 hours`**, **`24 hours`**, or **`7 days`**.
3. Click **Rotate Secret** (gated behind Step-Up verification if revealing secrets).
4. AngkorGate mints a new **Primary Secret** while keeping the previous secret active as an **Expiring Secondary Secret** with a live countdown—both validate against `/oidc/token` and `/oidc/introspect` until the grace window expires.

## Production Hardening Checklist

@steps
### Lock Down Database & Onboarding
In `v0.8.0`, `NODE_ENV=production` and `CREATE_DEV_ADMIN=false` are enforced in Docker `start` mode (no `admin1234` dev accounts are seeded). Choose either **Zero-Env Setup Mode** (`start` boots `SetupAppModule` at `/setup`, tests DB/Redis, runs all 48 TypeORM migrations, persists `/data/config.json`, and locks `/setup` with `403` afterward) or **Explicit Env Provisioning** (`DB_TYPE=postgres` + `npm run migration:run`, or a dedicated Kubernetes migration `Job` with `AG_SKIP_MIGRATIONS=true` on pods, followed by admin onboarding at `/setup`).

### Persist Signing Keys, Secrets & HR Document Uploads
In zero-env `start` mode, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `MFA_ENCRYPTION_KEY` are auto-generated and saved to `/data/.angkorgate-secrets.env` (`0600`) on first boot; for IaC/multi-replica deployments, inject explicit 64-character hex secrets (`openssl rand -hex 32`) instead. Mount `-v angkorgate_data:/data` (or pass `OIDC_PRIVATE_KEY` / `OIDC_JWKS` for stateless multi-replica pods) and mount `-v angkorgate_uploads:/app/angkorgate-core/uploads` (or set `EMPLOYEE_DOCS_DIR`) if HR employee document uploads are enabled.

### Enable Redis Distributed Cache
Select **Redis** in the `/setup` wizard (with live **Test Redis Connection**) or set `REDIS_ENABLED=true` explicitly via env vars so refresh-token reuse detection families, 60-second OAuth tickets, and 5-minute Step-Up windows stay synchronized across Core replicas.

### Align Public Domain, Proxy Trust & Cookies
Set your **Server Base URL** during `/setup` (or pass `--hostname=https://auth.yourdomain.com` / `AG_PUBLIC_URL`, `OIDC_ISSUER`, `APP_WEB_URL`, `CONSOLE_URL`, `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGINS`). Single-subdomain deployment stays the default; for **optional multi-subdomain setups** (`auth.`, `signin.`, `id.`, `profile.`), also set `SIGNIN_URL`, `PROFILE_URL`, `PUBLIC_CORE_URL`, `COOKIE_DOMAIN=.yourdomain.com`, and `WEBAUTHN_RP_ID=yourdomain.com` so OIDC/Console session cookies and Passkeys work seamlessly across subdomains. In `start` mode, `AG_COOKIE_SECURE_AUTO=true` automatically sets `COOKIE_SECURE=true` for `https://` URLs unless overridden, and `TRUST_PROXY=2` (`3` behind Cloudflare) should be set when fronted by an external reverse proxy plus the container's Nginx gateway.

### Terminate TLS via Nginx + Cloudflare Full (Strict)
Keep Core (`:8080`), Console (`:4000`), PostgreSQL, and Redis on a private Docker bridge network behind Nginx (`proxy_buffering off` and `X-Forwarded-*` headers) and Cloudflare **Full (Strict)** SSL (never Flexible).

### Minimize Unneeded Surface Area
If you are deploying strictly as an SSO/OIDC gateway, toggle `enableErpHrModules` off under **Settings → Content Management** (`/settings/content`).
@end

@linkcard{title="Connect Your App Guide" href="/guides/connect-your-app/" description="End-to-end walkthrough for SPA/React, Confidential Web, and M2M Service presets, Redirect URIs, Web Origins, and @angkorgate/* SDKs."}
@linkcard{title="Kubernetes Multi-Replica Deployment Guide" href="/installation/kubernetes/" description="Deploy stateless AngkorGate pods with OIDC_PRIVATE_KEY secrets, migration Jobs, Redis, and Ingress TLS."}

## Troubleshooting Matrix

| Symptom / Error | Root Cause | Resolution |
| --- | --- | --- |
| **CORS error on `POST /oidc/token`** | Origin not whitelisted in client's Web Origins | Add the browser origin in **Console → Client Applications → Web Origins** (`clientBasedCORS` in `OidcService`). |
| **`redirect_uri_mismatch`** | Callback URL does not match `valid_redirect_uris` | Add the exact URI or wildcard pattern (e.g., `http://localhost:3001/*`) and verify in the **Redirect Simulator** tab. |
| **`invalid_client` (`401`)** | Missing/wrong `client_secret` on confidential client, or secret sent for public client | Verify `client_id` matches `appCode`; leave `client_secret` blank when `is_public_client: true`. |
| **`PKCE verification failed`** | Missing or mismatched `code_verifier` on `/oidc/token` | Generate an `S256` challenge from `code_verifier` (`createPkceChallenge`) and send the unhashed `code_verifier`. |
| **Redirected to wrong Console port** | `CONSOLE_URL` or `APP_WEB_URL` out of sync in `apps/core/.env` | Set both `APP_WEB_URL=http://localhost:4000` and `CONSOLE_URL=http://localhost:4000` (or your HTTPS origin). |
| **`Error 401: deleted_client` on Google OAuth** | Google OAuth client deleted or stale credentials | Create fresh Google Web App credentials with redirect `http://localhost:8080/auth/oauth/google/callback` (or HTTPS origin) and update **Console → OAuth Providers**. |
| **`403 Forbidden: Invalid redirect URL`** | Redirect URL origin not permitted by `OauthRedirectService` | Use relative paths or origins matching `CONSOLE_URL` / `APP_WEB_URL` / whitelisted console origins. |
| **Bounced to `/login?unauthorized=1`** | User lacks an allowed role in `allowedDashboardRoles`, cookies weren't bound to redirect, or `COOKIE_DOMAIN` missing in subdomain setup | Verify user roles in `/rbac` (e.g., `ADMIN`), use `/account` for end-user self-service, and set `COOKIE_DOMAIN=.yourdomain.com` when splitting `auth.`, `signin.`, and `profile.` subdomains. |
| **`403 APP_ACCESS_DENIED` / `access_denied`** | Client has **Require User Assignment** enabled and user is not in `user_app_access` | Assign the user in `/apps/[code]?tab=users` or `/users/[id]?tab=apps`, or sign in with an assigned account. |
