---
title: Docker (start-dev & Production)
description: Run AngkorGate in Docker using single-command start-dev or zero-env production start with the /setup web wizard, persistent /data config, PostgreSQL 16, and Redis 7.
order: 3
---

AngkorGate ships a unified multi-stage `Dockerfile` alongside `docker/entrypoint.sh` and `docker/nginx.conf.template`, bundling **AngkorGate Core** (internal `:8081`), **AngkorGate Console** (Next.js standalone on internal `:4000`), and an **Nginx gateway** on `:8080` inside one portable container image.

## Single-Command Quickstart (`start-dev`)

Run AngkorGate locally with one command—just like Keycloak's `start-dev`—with zero external dependencies:

@terminal{title="Pull & run AngkorGate in Docker start-dev mode" frame="macos" prompt="$" comment="#"}
# Pull & boot Core + Console + SQLite + Nginx on http://127.0.0.1:8080
$ docker run --rm --pull always -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev

# Optional: build from source locally instead of pulling GHCR
# docker build -t angkorgate:latest .
@end

> Pin to the current release tag for reproducible deployments: `ghcr.io/whospiko/angkorgate:0.9.0` (or keep `--pull always` / Docker Compose `pull_policy: always` with `:latest` so stale local caches never run old builds).

### Persisting `/data` & Customizing Bootstrap Admin

Mount `/data` to retain `/data/angkorgate.sqlite`, auto-generated secrets (`/data/.angkorgate-dev-secrets.env`), and RSA signing keys (`/data/oidc-keys`) across container restarts:

@terminal{title="Run persistent start-dev with custom bootstrap admin" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
  --pull always \
  -p 127.0.0.1:8080:8080 \
  -v angkorgate_data:/data \
  -e AG_BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
  -e AG_BOOTSTRAP_ADMIN_PASSWORD=SuperSecretPassword123 \
  ghcr.io/whospiko/angkorgate:latest start-dev --hostname=http://localhost:8080
@end

## Entrypoint Commands, Flags & Environment Variables

| Option / Variable | Mode | Default / Behavior |
| --- | --- | --- |
| `start-dev` | Dev *(default)* | SQLite (`/data/angkorgate.sqlite`), `REDIS_ENABLED=false`, `CREATE_DEV_ADMIN=true`, auto-generated secrets persisted in `/data/.angkorgate-dev-secrets.env` |
| `start` | Production | Zero-env capable: auto-persists secrets in `/data/.angkorgate-secrets.env` (`0600`) and boots into `/setup` (`SetupAppModule`) if neither `/data/config.json` nor explicit `DB_HOST` / `DB_SQLITE_DATABASE` is present; runs PG migrations once PostgreSQL is configured |
| `--hostname=<url>` | Both | Sets `AG_PUBLIC_URL`, `OIDC_ISSUER=<url>/oidc`, `APP_WEB_URL`, `CONSOLE_URL`, `PUBLIC_CORE_URL`, `WEBAUTHN_RP_ID`, and `WEBAUTHN_ORIGINS` |
| `--http-port=<port>` | Both | Overrides the Nginx gateway listen port (defaults to `PORT=8080`) |
| `AG_BOOTSTRAP_ADMIN_EMAIL` / `ADMIN_EMAIL` | `start-dev` | Override seeded admin account email (defaults to `admin@angkorgate.local`) |
| `AG_BOOTSTRAP_ADMIN_PASSWORD` / `ADMIN_PASSWORD` | `start-dev` | Override seeded admin password (defaults to `admin1234`) |
| `AG_DATA_DIR` | Both | Persistent data directory inside the container (defaults to `/data` when writable) for `.angkorgate-secrets.env`, `config.json`, `oidc-keys/`, and SQLite |
| `AG_COOKIE_SECURE_AUTO` / `COOKIE_SECURE` | Both | In `start`, if `COOKIE_SECURE` is unset, `AG_COOKIE_SECURE_AUTO=true` automatically aligns `COOKIE_SECURE` to the `--hostname` or `/setup` Server Base URL (`https://` → `true`, `http://` → `false`); `start-dev` defaults to `false` unless `--hostname=https://...` |
| `TRUST_PROXY` | Both | Defaults to `1` so Core honors `X-Forwarded-*` headers from the internal Nginx gateway |

@note{type="info" title="Same-origin routing without CORS friction"}
Inside the unified container, Nginx (`docker/nginx.conf.template`) routes OIDC (`/.well-known/`, `/oidc/auth`, `/oidc/token`, `/oidc/me`, `/oidc/jwks`, etc.), Swagger (`/api`, `/api-json`), and Core REST APIs to `127.0.0.1:8081`, while routing UI pages (`/` , `/login`, `/dashboard`, `/account`, `/oidc`, `/oidc/discovery`, `/system/health`, `/system/cache`, etc.) to Next.js standalone on `127.0.0.1:4000`—with content-negotiation rules for shared prefixes like `/users`, `/webhooks`, `/employees`, and `/attendance`.
@end

## Production on Docker (`start`)

In `start` mode, `docker/entrypoint.sh` sets `CORE_NODE_ENV=production` and `CREATE_DEV_ADMIN=false` (no `admin1234` dev accounts are seeded), ensures cryptographic secrets exist in `/data/.angkorgate-secrets.env` (`0600`), and uses a setup-aware `HEALTHCHECK` (skipping `/oidc/.well-known/openid-configuration` while `setupMode: true`). You can either launch with **zero environment variables** and finish setup at `/setup`, or supply explicit `DB_*` / `REDIS_*` / `JWT_*` overrides for automated CI/CD or IaC deployments.

@steps
### Create an isolated Docker network, PostgreSQL 16 & Redis 7 *(optional if choosing SQLite / In-Memory in `/setup`)*

Keep database and cache ports strictly private inside `angkorgate-net` (do **not** expose `5432` or `6379` to the host):

@terminal{title="Step 1: Private network, Postgres 16 & Redis 7" frame="macos" prompt="$" comment="#"}
$ docker network create angkorgate-net

$ docker run -d --name angkorgate-db \
  --network angkorgate-net \
  --restart unless-stopped \
  -e POSTGRES_USER=angkorgate \
  -e POSTGRES_PASSWORD=<strong-db-password> \
  -e POSTGRES_DB=angkorgate \
  -v angkorgate_pgdata:/var/lib/postgresql/data \
  postgres:16-alpine

$ docker run -d --name angkorgate-redis \
  --network angkorgate-net \
  --restart unless-stopped \
  -v angkorgate_redis:/data \
  redis:7-alpine
@end

### Launch `ghcr.io/whospiko/angkorgate:latest start`

@tabs
[Zero-Env (`start` + `/setup` Wizard)]
Mount `/data` (persists `.angkorgate-secrets.env`, `config.json`, `oidc-keys/private.pem`, and optional SQLite) and `/app/angkorgate-core/uploads` (persists HR `employee-documents`), bind to `127.0.0.1:8080:8080`, and start with **no database or secret env vars**:

@terminal{title="Step 2: Start production container in Setup Mode" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
  --pull always \
  --network angkorgate-net \
  --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -v angkorgate_data:/data \
  -v angkorgate_uploads:/app/angkorgate-core/uploads \
  ghcr.io/whospiko/angkorgate:latest start
@end

[Explicit Env Overrides (IaC / CI/CD)]
Explicit environment variables always take precedence over `/data/config.json` and `/data/.angkorgate-secrets.env`. Generate three 64-char hex secrets (`openssl rand -hex 32`) and pass your database, Redis, and proxy configuration directly:

@terminal{title="Step 2 (Optional): Start with explicit env-var overrides" frame="macos" prompt="$" comment="#"}
$ JWT_ACCESS_SECRET=$(openssl rand -hex 32)
$ JWT_REFRESH_SECRET=$(openssl rand -hex 32)
$ MFA_ENCRYPTION_KEY=$(openssl rand -hex 32)

$ docker run -d --name angkorgate \
  --pull always \
  --network angkorgate-net \
  --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -v angkorgate_data:/data \
  -v angkorgate_uploads:/app/angkorgate-core/uploads \
  -e DB_TYPE=postgres \
  -e DB_HOST=angkorgate-db \
  -e DB_PORT=5432 \
  -e DB_USERNAME=angkorgate \
  -e DB_PASSWORD=<strong-db-password> \
  -e DB_NAME=angkorgate \
  -e REDIS_ENABLED=true \
  -e REDIS_HOST=angkorgate-redis \
  -e REDIS_PORT=6379 \
  -e JWT_ACCESS_SECRET="$JWT_ACCESS_SECRET" \
  -e JWT_REFRESH_SECRET="$JWT_REFRESH_SECRET" \
  -e MFA_ENCRYPTION_KEY="$MFA_ENCRYPTION_KEY" \
  -e TRUST_PROXY=2 \
  -e COOKIE_SECURE=true \
  ghcr.io/whospiko/angkorgate:latest start --hostname=https://auth.yourdomain.com
@end
@end

@note{type="info" title="What start mode handles automatically"}
On first boot without `/data/config.json` or `DB_HOST`, `start` auto-generates `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `MFA_ENCRYPTION_KEY` into `/data/.angkorgate-secrets.env` (`0600`) and boots `SetupAppModule`. On subsequent restarts—or when explicit PostgreSQL env vars are passed—it reads `/data/config.json` (`0600`), runs pending TypeORM migrations (`typeorm migration:run` unless `AG_SKIP_MIGRATIONS=true`), auto-generates RS256 OIDC keys under `/data/oidc-keys/private.pem` (unless `OIDC_PRIVATE_KEY` or `OIDC_JWKS` is injected), and aligns `OIDC_ISSUER`, `APP_WEB_URL`, `CONSOLE_URL`, and `WEBAUTHN_ORIGINS`.
@end

### Front `127.0.0.1:8080` with an HTTPS Reverse Proxy

Terminate TLS in front of `127.0.0.1:8080` using **Nginx**, **Caddy**, or **Cloudflare Full (Strict)** SSL. Ensure your proxy forwards `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`, sets `proxy_buffering off` for OIDC authorization redirects, and set `-e TRUST_PROXY=2` (for direct Host Nginx) or `-e TRUST_PROXY=3` (behind Cloudflare Proxy + Host Nginx) so Core resolves real client IPs accurately. See the [VPS Hosting](/installation/vps-hosting/) guide for a complete UFW + Host Nginx + Cloudflare setup.

### Complete `/setup` Database, Cache, URL & Admin Onboarding

Open `https://auth.yourdomain.com/setup` (or `http://127.0.0.1:8080/setup` for local evaluation) to configure your instance interactively:
1. **Database Settings**: Select **PostgreSQL** or **SQLite** (`/data/angkorgate.sqlite`) and click **Test Database Connection**.
2. **Cache Settings**: Select **In-Memory** or **Redis** and click **Test Redis Connection**.
3. **General & Application Settings**: Set your **Application Name**, **Server Base URL** (`https://auth.yourdomain.com`), and optional branding. Setting an `https://` Server Base URL automatically enables `COOKIE_SECURE=true` via `AG_COOKIE_SECURE_AUTO` (unless `COOKIE_SECURE` was explicitly set).
4. **Administrator Account**: Create the permanent root `ADMIN` user. Core runs the 40 TypeORM migrations (for PostgreSQL), writes `/data/config.json` (`0600` with AES-256-GCM `passwordEncrypted`), swaps live into full `AppModule` without restarting the container, and locks `/setup` (`403 Forbidden`).

@image{src="/images/console-setup.png" alt="AngkorGate /setup wizard showing Database Settings, Redis Cache Settings, and Test Connection checks" expand}

After onboarding, configure SMTP mail, SMS (Twilio/webhook), and token TTLs under **Settings → Environment** (`/settings/environment`), and toggle `enableErpHrModules` (Pure-IAM vs ERP/HR mode) under **Settings → Content Management** (`/settings/content`).
@end

## Bare-Metal Production Build & Launch

When running directly on Node.js 20+ without containers:

@steps
### Build all packages and apps

@terminal{title="Build SDKs, Core, and Console" frame="macos" prompt="$" comment="#"}
$ npm run build
@end

### Apply PostgreSQL migrations

@terminal{title="Run database migrations" frame="macos" prompt="$" comment="#"}
$ npm run migration:run
@end

### Start production processes

@terminal{title="Start Core + Console in production mode" frame="macos" prompt="$" comment="#"}
$ npm run start
@end
@end

## Frequently Asked Questions

### What is the difference between Docker `start-dev` and `start` mode?
`start-dev` boots an all-in-one development container backed by SQLite (`/data/angkorgate.sqlite`), auto-generated secrets, `CREATE_DEV_ADMIN=true` (seeded `admin1234` dev accounts), and `COOKIE_SECURE=false` for local HTTP testing. `start` enforces `NODE_ENV=production` and `CREATE_DEV_ADMIN=false`: when launched with zero environment variables it persists secrets in `/data/.angkorgate-secrets.env` and boots into the `/setup` web wizard (saving encrypted settings in `/data/config.json` and auto-detecting `COOKIE_SECURE` from `Server Base URL`), while still honoring explicit `DB_*`, `REDIS_*`, and `JWT_*` env overrides when provided.

### How do I reset `/data` or refresh `:latest` cleanly after an image upgrade?
Use `--pull always` (or `docker pull ghcr.io/whospiko/angkorgate:latest` / Compose `pull_policy: always`) before recreating containers so Docker does not keep running a previously cached `:latest` image. In local `start-dev` testing, stop the container and remove its named volume (`docker rm -f angkorgate && docker volume rm angkorgate_data`) before starting the new image so SQLite, `/data/.angkorgate-dev-secrets.env`, and `/data/oidc-keys` are re-initialized cleanly. In production `start` mode, keep `angkorgate_data`, `angkorgate_uploads`, and PostgreSQL volumes intact so `/data/config.json`, `/data/.angkorgate-secrets.env`, and `/data/oidc-keys` survive upgrades; `entrypoint.sh` runs pending PostgreSQL migrations automatically on boot.

### Are Passkeys and Magic Link / OTP enabled by default on a fresh boot?
No. Both `WEBAUTHN_ENABLED` and `PASSWORDLESS_*_ENABLED` default to `false` on a fresh `v0.3.0` boot in `start-dev` and `start` modes. Enable them live from **Settings → Environment** (`/settings/environment`) after configuring your domain, `WEBAUTHN_RP_ID`, and SMTP/SMS transport.

### Optional: Can I split Admin Console, Sign-In, OIDC Issuer, and Account Portal across subdomains?
Yes—as an **optional** enterprise topology. Single-subdomain (`--hostname=https://auth.yourdomain.com`) remains the default when `SIGNIN_URL`, `PROFILE_URL`, and `COOKIE_DOMAIN` are left unset. When you want dedicated hostnames on a single container, pass `CONSOLE_URL=https://auth.yourdomain.com`, `SIGNIN_URL=https://signin.yourdomain.com`, `PROFILE_URL=https://profile.yourdomain.com`, `PUBLIC_CORE_URL=https://id.yourdomain.com`, `OIDC_ISSUER=https://id.yourdomain.com/oidc`, `APP_WEB_URL=https://signin.yourdomain.com`, `COOKIE_DOMAIN=.yourdomain.com`, and `WEBAUTHN_RP_ID=yourdomain.com`. The container `entrypoint.sh` automatically expands `WEBAUTHN_ORIGINS` across all four origins when left unset. See [Multi-Subdomain Enterprise Topology](/guides/reverse-proxy/#optional-multi-subdomain-enterprise-topology-auth-signin-id-profile) for the complete Nginx + DNS config.

## Next Steps: VPS, Edge TLS & Kubernetes

@linkcard{title="VPS Hosting (Ubuntu/Debian + Nginx + Cloudflare)" href="/installation/vps-hosting/" description="Deploy the unified Docker image on a VPS behind UFW, Host Nginx on 127.0.0.1:8080, and Cloudflare Full (Strict) SSL."}
@linkcard{title="Kubernetes Multi-Replica Deployment Guide" href="/installation/kubernetes/" description="Scale AngkorGate horizontally across stateless pods with OIDC_PRIVATE_KEY secrets, migration Jobs, and Redis."}
@linkcard{title="Nginx & Cloudflare Reverse Proxy Guide" href="/guides/reverse-proxy/" description="Terminate HTTPS in front of split-container Core and Console builds with Cloudflare Full (Strict) SSL."}
