# AngkorGate Site

Showcase website and technical documentation portal for **AngkorGate IAM** — an open-source, self-hosted, multi-tenant Identity & Access Management (IAM) and Federated Identity Broker platform ([`whospiko/angkorgate`](https://github.com/whospiko/angkorgate)).

## Repository Structure

```text
angkorgate-site/
├── web/                      # Next.js 16 showcase website & Docs Hub (port 3000)
│   ├── src/app/              # App Router pages (/, /docs, robots.ts, sitemap.ts)
│   ├── src/components/       # Showcase sections, console gallery, SDK tabs, UI primitives
│   ├── src/lib/              # AngkorGate showcase data & utilities
│   ├── public/images/        # Console & product showcase screenshots
│   └── package.json          # pnpm scripts (dev, build, start, lint)
├── doc/                      # M-Press documentation site (Starlight preset)
│   ├── content/              # Markdown docs (getting-started, architecture, installation, guides)
│   ├── static/               # Brand SVGs and documentation images
│   ├── custom.css            # Custom M-Press theme styles
│   └── mpress.yaml           # M-Press site, nav, search, and knowledge configuration
├── deploy/
│   ├── nginx/                # Host Nginx reverse proxy (angkorgate.example.com & doc-angkorgate.example.com)
│   └── k8s/                  # Kubernetes manifests (Deployment, Service, Ingress)
├── Jenkinsfile               # Declarative Jenkins CI/CD pipeline -> GHCR
├── docker-compose.yml        # Production 2-container stack (web :3000, doc :8081)
├── .env.docker.example       # Docker Compose environment template
├── angkorgate-overview.md    # Complete codebase overview & technical reference
└── .gitignore                # Root ignore rules
```

## Tech Stack

| Project | Stack |
| :--- | :--- |
| **`web/`** | Next.js `16.5.0` (App Router), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), shadcn + Base UI (`@base-ui/react`), `lucide-react`, `next-themes`, `pnpm` (`12.23.0`) |
| **`doc/`** | M-Press Markdown documentation generator (`starlight` layout preset, built-in search `Mod+K`, accessibility controls `Mod+A`, knowledge server) |

## Getting Started (Local Development)

### 1. Run the Showcase Website (`web/`)

```bash
cd web
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) for the showcase home page and [http://localhost:3000/docs](http://localhost:3000/docs) for the in-app Documentation Hub.

> **Note:** `web/src/app/docs/page.tsx` links to the M-Press documentation portal via `NEXT_PUBLIC_DOCS_URL`, defaulting to `http://localhost:4173` in development and `https://doc-angkorgate.example.com` in production.

### 2. Run the Documentation Portal (`doc/`)

Requires the `mpress` CLI installed on your `PATH`. Run on port `4173` so it matches `web/`'s default `NEXT_PUBLIC_DOCS_URL` and avoids conflicting with Next.js on `:3000`:

```bash
cd doc
mpress dev --port 4173
```

Open [http://localhost:4173](http://localhost:4173) to browse the M-Press documentation site.

## Production Deployment (Docker Compose + Host Nginx + Cloudflare)

`angkorgate-site` ships with a 2-container production stack (`web` + `doc`) on an isolated `angkorgate-site-net` bridge network with `no-new-privileges:true` and loopback-only host bindings:

- **Showcase (`web`)**: `ghcr.io/whospiko/angkorgate-site-web:latest` -> `127.0.0.1:${WEB_PORT:-3000}:3000` (healthcheck `/`)
- **Docs (`doc`)**: `ghcr.io/whospiko/angkorgate-site-doc:latest` -> `127.0.0.1:${DOC_PORT:-8081}:8080` (healthcheck `/healthz` — host port `8081` avoids colliding with AngkorGate Core on `:8080`)

### 1. Docker Compose Quickstart

```bash
cp .env.docker.example .env
# Edit .env if customizing ports or local build-time URLs
docker compose pull && docker compose up -d
# Or build locally with your domain build-args:
# docker compose up -d --build
```

Verify both containers report healthy:

```bash
docker compose ps
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/
curl -fsS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3000/docs
curl -fsS http://127.0.0.1:8081/healthz
```

Validate the Compose configuration against `.env.docker.example`:

```bash
docker-compose -f docker-compose.yml --env-file .env.docker.example config -q
```

### 2. Host Nginx (`angkorgate.example.com` & `doc-angkorgate.example.com`)

1. Install the WebSocket map and site reverse proxy configs from `deploy/nginx/`:
   ```bash
   sudo cp deploy/nginx/websocket-map.conf  /etc/nginx/conf.d/websocket-map.conf
   sudo cp deploy/nginx/angkorgate-site.conf /etc/nginx/sites-available/angkorgate-site.conf
   ```
2. Update `angkorgate.example.com` and `doc-angkorgate.example.com` (plus TLS certificate paths for Let's Encrypt/Certbot or Cloudflare Origin CA) in `/etc/nginx/sites-available/angkorgate-site.conf`, then enable and reload:
   ```bash
   sudo ln -s /etc/nginx/sites-available/angkorgate-site.conf /etc/nginx/sites-enabled/angkorgate-site.conf
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. If proxying through Cloudflare, set **SSL/TLS** mode to **Full (strict)**.

### 3. Jenkins CI/CD -> GHCR

Declarative [`Jenkinsfile`](./Jenkinsfile) runs on `agent { label 'docker-agent' }` with zero host Node/pnpm/mpress dependencies:

- **Parameters**: `PUSH_TO_GHCR` (`true`), `SITE_URL` (`https://angkorgate.example.com`), `DOCS_URL` (`https://doc-angkorgate.example.com`), `IMAGE_TAG` (`''`), `MULTI_ARCH` (`false`), `RUN_SMOKE_TEST` (`true`) with strict input validation.
- **Test & Build**: Parallel Docker `builder` builds running `pnpm lint` + `tsc --noEmit` (`web`) and `mpress build --strict` + `mpress check site --json` (`doc`).
- **Smoke Test**: Boots `web` and `doc` on a per-build isolated bridge network (`angkorgate-site-ci-${BUILD_NUMBER}`) with zero host port collisions and verifies `web` (`:3000/` and `:3000/docs` -> `200`) and `doc` (`:8080/healthz` and `:8080/` -> `200`).
- **GHCR Push**: Authenticates to `ghcr.io` using Jenkins username/password credential ID `'ghcr-credentials'` (`--password-stdin`) and pushes `ghcr.io/whospiko/angkorgate-site-web` and `ghcr.io/whospiko/angkorgate-site-doc` (single-arch or `docker buildx` `linux/amd64,linux/arm64` when `MULTI_ARCH=true`), followed by full `post { always }` cleanup.

## Build & Validation (Local CLI)

### Showcase (`web/`)

```bash
cd web
pnpm lint      # Run ESLint
pnpm build     # Production Next.js build
pnpm start     # Serve the production build
```

### Documentation (`doc/`)

```bash
cd doc
mpress check           # Validate links and docs structure
mpress build --strict  # Build static site into doc/site/
```

## Documentation Coverage (`doc/content/`)

- **Getting Started**: Overview & highlights, 5-minute quickstart
- **Architecture & Core Concepts**: System architecture, OIDC / Passkeys / Step-Up auth, RBAC / API Keys / Webhooks
- **Installation & Configuration**: Core & Console setup, environment & runtime config, Docker Compose, Kubernetes multi-replica deployment, Keycloak migration & hardening
- **Guides & Tutorials**: Official SDKs (`@angkorgate/sdk`, React, Next.js, Express, NestJS), Account Portal & passwordless auth, REST API / Swagger / audit trail, Dual-Bot Live Telegram Alerting (`/guides/telegram-alerts`), reference examples, Nginx & Cloudflare reverse proxy, and AngkorHR migration notice for attendance network policies

## Related Project

- **AngkorGate IAM Platform**: [https://github.com/whospiko/angkorgate](https://github.com/whospiko/angkorgate)
- **AngkorHR Companion Service (HR & Workforce)**: [https://github.com/whospiko/angkorhr](https://github.com/whospiko/angkorhr) — Employees, Staff Directory, Attendance, Schedules, Leave Queue, and Departments live in AngkorHR (out of scope for IAM), connected via OAuth 2.0 / OIDC & Shared Users.
