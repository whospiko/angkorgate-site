# AngkorGate Site

Showcase website and technical documentation portal for **AngkorGate IAM** — an open-source, self-hosted, single-tenant Identity & Access Management (IAM) and Federated Identity Broker platform ([`whospiko/angkorgate`](https://github.com/whospiko/angkorgate)).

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
├── angkorgate-overview.md    # Complete codebase overview & technical reference
└── .gitignore                # Root ignore rules
```

## Tech Stack

| Project | Stack |
| :--- | :--- |
| **`web/`** | Next.js `16.5.0` (App Router), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), shadcn + Base UI (`@base-ui/react`), `lucide-react`, `next-themes`, `pnpm` (`12.23.0`) |
| **`doc/`** | M-Press Markdown documentation generator (`starlight` layout preset, built-in search `Mod+K`, accessibility controls `Mod+A`, knowledge server) |

## Getting Started

### 1. Run the Showcase Website (`web/`)

```bash
cd web
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) for the showcase home page and [http://localhost:3000/docs](http://localhost:3000/docs) for the in-app Documentation Hub.

> **Note:** `web/src/app/docs/page.tsx` links to the M-Press documentation portal via `NEXT_PUBLIC_DOCS_URL`, defaulting to `http://localhost:4173`.

### 2. Run the Documentation Portal (`doc/`)

Requires the `mpress` CLI installed on your `PATH`. Run on port `4173` so it matches `web/`'s default `NEXT_PUBLIC_DOCS_URL` and avoids conflicting with Next.js on `:3000`:

```bash
cd doc
mpress dev --port 4173
```

Open [http://localhost:4173](http://localhost:4173) to browse the M-Press documentation site.

## Build & Validation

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
- **Guides & Tutorials**: Official SDKs (`@angkorgate/sdk`, React, Next.js, Express, NestJS), Account Portal & passwordless auth, REST API / Swagger / audit trail, reference examples, Nginx & Cloudflare reverse proxy, attendance network policies

## Related Project

- **AngkorGate IAM Platform**: [https://github.com/whospiko/angkorgate](https://github.com/whospiko/angkorgate)
