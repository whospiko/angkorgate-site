---
title: Docker (start-dev & Production)
description: Run AngkorGate in Docker using single-command start-dev or 5-step production start with PostgreSQL 16, Redis 7, persistent volumes, and /setup.
order: 3
---

AngkorGate ships a unified multi-stage `Dockerfile` alongside `docker/entrypoint.sh` and `docker/nginx.conf.template`, bundling **AngkorGate Core** (internal `:8081`), **AngkorGate Console** (Next.js standalone on internal `:4000`), and an **Nginx gateway** on `:8080` inside one portable container image.

## Single-Command Quickstart (`start-dev`)

Run AngkorGate locally with one command—just like Keycloak's `start-dev`—with zero external dependencies:

@terminal{title="Pull & run AngkorGate in Docker start-dev mode" frame="macos" prompt="$" comment="#"}
# Pull & boot Core + Console + SQLite + Nginx on http://127.0.0.1:8080
$ docker run --rm -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev

# Optional: build from source locally instead of pulling GHCR
# docker build -t angkorgate:latest .
@end

> Pin to the current release tag for reproducible deployments: `ghcr.io/whospiko/angkorgate:0.1.0`

### Persisting `/data` & Customizing Bootstrap Admin

Mount `/data` to retain `/data/angkorgate.sqlite`, auto-generated secrets (`/data/.angkorgate-dev-secrets.env`), and RSA signing keys (`/data/oidc-keys`) across container restarts:

@terminal{title="Run persistent start-dev with custom bootstrap admin" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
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
| `start` | Production | Requires explicit `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MFA_ENCRYPTION_KEY`, and external database config (`DB_TYPE=postgres` by default); runs migrations before boot |
| `--hostname=<url>` | Both | Sets `AG_PUBLIC_URL`, `OIDC_ISSUER=<url>/oidc`, `APP_WEB_URL`, `CONSOLE_URL`, `PUBLIC_CORE_URL`, `WEBAUTHN_RP_ID`, and `WEBAUTHN_ORIGINS` |
| `--http-port=<port>` | Both | Overrides the Nginx gateway listen port (defaults to `PORT=8080`) |
| `AG_BOOTSTRAP_ADMIN_EMAIL` / `ADMIN_EMAIL` | `start-dev` | Override seeded admin account email (defaults to `admin@angkorgate.local`) |
| `AG_BOOTSTRAP_ADMIN_PASSWORD` / `ADMIN_PASSWORD` | `start-dev` | Override seeded admin password (defaults to `admin1234`) |
| `COOKIE_SECURE` | Both | Defaults to `false` in `start-dev` for plain HTTP `127.0.0.1` testing (or `true` when `--hostname=https://...`) |
| `TRUST_PROXY` | Both | Defaults to `1` so Core honors `X-Forwarded-*` headers from the internal Nginx gateway |

@note{type="info" title="Same-origin routing without CORS friction"}
Inside the unified container, Nginx (`docker/nginx.conf.template`) routes OIDC (`/.well-known/`, `/oidc/auth`, `/oidc/token`, `/oidc/me`, `/oidc/jwks`, etc.), Swagger (`/api`, `/api-json`), and Core REST APIs to `127.0.0.1:8081`, while routing UI pages (`/` , `/login`, `/dashboard`, `/account`, `/oidc`, `/oidc/discovery`, `/system/health`, `/system/cache`, etc.) to Next.js standalone on `127.0.0.1:4000`—with content-negotiation rules for shared prefixes like `/users`, `/webhooks`, `/employees`, and `/attendance`.
@end

## Production on Docker (`start`)

In `start` mode, `docker/entrypoint.sh` sets `CORE_NODE_ENV=production`, `DB_TYPE=postgres`, `CREATE_DEV_ADMIN=false` (no `admin1234` dev accounts are seeded), and `REDIS_ENABLED=false` unless explicitly enabled. Follow these five steps to deploy on a production VM/VPS:

@steps
### Create an isolated Docker network, PostgreSQL 16 & Redis 7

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

### Generate 3 cryptographic 64-character hex secrets

Generate distinct secrets for JWT signing and AES-256-GCM encryption:

@terminal{title="Step 2: Generate 64-char hex secrets" frame="macos" prompt="$" comment="#"}
$ JWT_ACCESS_SECRET=$(openssl rand -hex 32)
$ JWT_REFRESH_SECRET=$(openssl rand -hex 32)
$ MFA_ENCRYPTION_KEY=$(openssl rand -hex 32)
@end

### Launch `ghcr.io/whospiko/angkorgate:latest start`

Bind the unified gateway strictly to `127.0.0.1:8080:8080`, mount both `/data` (persists `/data/oidc-keys/private.pem`) and `/app/angkorgate-core/uploads` (persists HR `employee-documents` disk storage), enable Redis, and set `TRUST_PROXY=2` + `COOKIE_SECURE=true`:

@terminal{title="Step 3: Start production AngkorGate container" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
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

@note{type="info" title="What start mode handles automatically"}
On boot, `start` runs pending TypeORM migrations (`typeorm migration:run` unless `AG_SKIP_MIGRATIONS=true`), auto-generates and persists RS256 OIDC keys under `/data/oidc-keys/private.pem` (unless `OIDC_PRIVATE_KEY` or `OIDC_JWKS` is injected), and aligns `OIDC_ISSUER`, `APP_WEB_URL`, `CONSOLE_URL`, and `WEBAUTHN_ORIGINS` to `https://auth.yourdomain.com`.
@end

### Front `127.0.0.1:8080` with an HTTPS Reverse Proxy

Terminate TLS in front of `127.0.0.1:8080` using **Nginx**, **Caddy**, or **Cloudflare Full (Strict)** SSL. Ensure your proxy forwards `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Forwarded-For`, and sets `proxy_buffering off` for OIDC authorization redirects.

### Complete First-Time `/setup` Onboarding & Post-Setup Config

Because `CREATE_DEV_ADMIN=false` in `start` mode, no default `admin1234` accounts exist:
1. Visit `https://auth.yourdomain.com/setup` to create your initial `SUPER_ADMIN` / `ADMIN` account.
2. Configure SMTP mail, SMS (Twilio/webhook), and token TTLs under **Settings → Environment** (`/settings/environment`).
3. Customize branding and toggle `enableErpHrModules` (Pure-IAM vs ERP/HR mode) under **Settings → Content Management** (`/settings/content`).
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
`start-dev` boots an all-in-one development container backed by SQLite (`/data/angkorgate.sqlite`), auto-generated secrets, `CREATE_DEV_ADMIN=true` (seeded `admin1234` dev accounts), and `COOKIE_SECURE=false` for local HTTP testing. `start` enforces `NODE_ENV=production`, `DB_TYPE=postgres`, `CREATE_DEV_ADMIN=false` (first-time onboarding at `/setup`), explicit JWT/MFA secrets, and `COOKIE_SECURE=true` behind HTTPS.

### How do I reset `/data` cleanly after an image upgrade?
In local `start-dev` testing, stop the container and remove its named volume (`docker rm -f angkorgate && docker volume rm angkorgate_data`) before starting the new image so SQLite, `/data/.angkorgate-dev-secrets.env`, and `/data/oidc-keys` are re-initialized cleanly. In production `start` mode, keep `angkorgate_data`, `angkorgate_uploads`, and PostgreSQL volumes intact; `entrypoint.sh` runs pending TypeORM migrations automatically on boot.

### Are Passkeys and Magic Link / OTP enabled by default on a fresh boot?
No. Both `WEBAUTHN_ENABLED` and `PASSWORDLESS_*_ENABLED` default to `false` on a fresh `v0.0.3` boot in `start-dev` and `start` modes. Enable them live from **Settings → Environment** (`/settings/environment`) after configuring your domain, `WEBAUTHN_RP_ID`, and SMTP/SMS transport.

## Next Steps: Edge TLS & Kubernetes

@linkcard{title="Kubernetes Multi-Replica Deployment Guide" href="/installation/kubernetes/" description="Scale AngkorGate horizontally across stateless pods with OIDC_PRIVATE_KEY secrets, migration Jobs, and Redis."}
@linkcard{title="Nginx & Cloudflare Reverse Proxy Guide" href="/guides/reverse-proxy/" description="Terminate HTTPS in front of AngkorGate with Cloudflare Full (Strict) SSL and X-Forwarded-* headers."}
