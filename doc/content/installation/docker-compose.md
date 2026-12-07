---
title: Docker & Production Compose
description: Single-command Keycloak-style Docker container (start-dev & start), CLI flags, /data persistence, and production Docker Compose with PostgreSQL and Redis.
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

## Production Container Launch (`start`)

For production or staging on a single VM/VPS, run the unified `ghcr.io/whospiko/angkorgate:latest` image (`start`) against external **PostgreSQL 16** and **Redis 7** behind a TLS reverse proxy:

@terminal{title="Launch production container with PostgreSQL & Redis" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
  --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -v angkorgate_data:/data \
  -e DB_TYPE=postgres \
  -e DB_HOST=<postgres-host> \
  -e DB_PORT=5432 \
  -e DB_USERNAME=angkorgate \
  -e DB_PASSWORD=<strong-db-password> \
  -e DB_NAME=angkorgate \
  -e REDIS_ENABLED=true \
  -e REDIS_HOST=<redis-host> \
  -e REDIS_PORT=6379 \
  -e JWT_ACCESS_SECRET=<openssl-rand-hex-32> \
  -e JWT_REFRESH_SECRET=<openssl-rand-hex-32> \
  -e MFA_ENCRYPTION_KEY=<openssl-rand-hex-32> \
  ghcr.io/whospiko/angkorgate:latest start --hostname=https://auth.example.com
@end

@note{type="warning" title="Production TLS & secrets"}
Generate all three secrets with `openssl rand -hex 32`, mount `-v angkorgate_data:/data` (or pass `OIDC_PRIVATE_KEY` / `OIDC_JWKS`) to preserve RS256 OIDC signing keys across restarts, keep `COOKIE_SECURE` unset or `"true"`, and place TLS termination (Nginx / Cloudflare **Full (Strict)**) in front of `127.0.0.1:8080`.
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

## Next Steps: Edge TLS & Kubernetes

@linkcard{title="Kubernetes Multi-Replica Deployment Guide" href="/installation/kubernetes/" description="Scale AngkorGate horizontally across stateless pods with OIDC_PRIVATE_KEY secrets, migration Jobs, and Redis."}
@linkcard{title="Nginx & Cloudflare Reverse Proxy Guide" href="/guides/reverse-proxy/" description="Terminate HTTPS in front of AngkorGate with Cloudflare Full (Strict) SSL and X-Forwarded-* headers."}
