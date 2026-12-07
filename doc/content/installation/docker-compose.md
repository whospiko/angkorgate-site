---
title: Docker & Production Compose
description: Single-command Keycloak-style Docker container (start-dev & start), CLI flags, /data persistence, and production Docker Compose with PostgreSQL and Redis.
order: 3
---

AngkorGate ships a unified multi-stage `Dockerfile` alongside `docker/entrypoint.sh` and `docker/nginx.conf.template`, bundling **AngkorGate Core** (internal `:8081`), **AngkorGate Console** (Next.js standalone on internal `:4000`), and an **Nginx gateway** on `:8080` inside one portable container image.

## Single-Command Quickstart (`start-dev`)

Run AngkorGate locally with one command—just like Keycloak's `start-dev`—with zero external dependencies:

@terminal{title="Build & run AngkorGate in Docker start-dev mode" frame="macos" prompt="$" comment="#"}
# 1. Build the unified image from the repository root
$ docker build -t angkorgate:latest .

# 2. Boot Core + Console + SQLite + Nginx on http://127.0.0.1:8080
$ docker run --rm -p 127.0.0.1:8080:8080 angkorgate:latest start-dev
@end

### Persisting `/data` & Customizing Bootstrap Admin

Mount `/data` to retain `/data/angkorgate.sqlite`, auto-generated secrets (`/data/.angkorgate-dev-secrets.env`), and RSA signing keys (`/data/oidc-keys`) across container restarts:

@terminal{title="Run persistent start-dev with custom bootstrap admin" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate \
  -p 127.0.0.1:8080:8080 \
  -v angkorgate_data:/data \
  -e AG_BOOTSTRAP_ADMIN_EMAIL=admin@example.com \
  -e AG_BOOTSTRAP_ADMIN_PASSWORD=SuperSecretPassword123 \
  angkorgate:latest start-dev --hostname=http://localhost:8080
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

## Production Docker Compose (`docker-compose.example.yaml`)

For production or staging, pair the unified `angkorgate:latest` image (`command: ["start"]`) with **PostgreSQL 16** and **Redis 7** using [`docker-compose.example.yaml`](https://github.com/whospiko/angkorgate/blob/main/docker-compose.example.yaml):

@terminal{title="Launch production Compose stack" frame="macos" prompt="$" comment="#"}
$ docker compose -f docker-compose.example.yaml up --build
@end

```yaml {title="docker-compose.example.yaml"}
services:
  angkorgate-db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: angkorgate
      POSTGRES_PASSWORD: change_me_in_production
      POSTGRES_DB: angkorgate
    volumes:
      - angkorgate_pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U angkorgate -d angkorgate"]
      interval: 5s
      timeout: 5s
      retries: 10

  angkorgate-redis:
    image: redis:7-alpine
    restart: unless-stopped
    volumes:
      - angkorgate_redis:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 5s
      retries: 10

  angkorgate:
    build:
      context: .
      dockerfile: Dockerfile
    image: angkorgate:latest
    command: ["start"]
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:8080"
    environment:
      DB_TYPE: postgres
      DB_HOST: angkorgate-db
      DB_PORT: 5432
      DB_USERNAME: angkorgate
      DB_PASSWORD: change_me_in_production
      DB_NAME: angkorgate
      REDIS_ENABLED: "true"
      REDIS_HOST: angkorgate-redis
      REDIS_PORT: 6379
      JWT_ACCESS_SECRET: replace_with_64_char_hex_jwt_access_secret_min_32_chars_0001
      JWT_REFRESH_SECRET: replace_with_64_char_hex_jwt_refresh_secret_min_32_chars_002
      MFA_ENCRYPTION_KEY: replace_with_64_char_hex_mfa_encryption_key_min_32_chars_03
      AG_PUBLIC_URL: http://localhost:8080
      OIDC_ISSUER: http://localhost:8080/oidc
      # Set COOKIE_SECURE=false only for plain HTTP local testing; leave unset/true behind HTTPS TLS
      COOKIE_SECURE: "false"
    volumes:
      - angkorgate_data:/data
    depends_on:
      angkorgate-db:
        condition: service_healthy
      angkorgate-redis:
        condition: service_healthy

volumes:
  angkorgate_pgdata:
  angkorgate_redis:
  angkorgate_data:
```

@note{type="warning" title="Production TLS & secrets"}
Before exposing `start` mode on a public domain, replace the example secrets with `openssl rand -hex 32` values, update `AG_PUBLIC_URL` and `OIDC_ISSUER` to your `https://` origin, remove `COOKIE_SECURE: "false"`, and place TLS termination (Nginx / Cloudflare **Full (Strict)**) in front of port `8080`.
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
