export interface FeatureItem {
  id: string;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  accent: "indigo" | "emerald" | "amber" | "sky" | "violet" | "rose";
  docsPath?: string;
  docsLabel?: string;
}

export interface GalleryVariant {
  id: string;
  label: string;
  image: string;
  alt: string;
}

export interface GalleryItem {
  id: string;
  label: string;
  title: string;
  route: string;
  image: string;
  alt: string;
  summary: string;
  highlights: string[];
  docsPath?: string;
  docsLabel?: string;
  variants?: GalleryVariant[];
}

export interface SdkTabItem {
  id: string;
  packageName: string;
  framework: string;
  installCmd: string;
  tagline: string;
  highlights: string[];
  filename: string;
  code: string;
}

export interface ConnectStepItem {
  step: string;
  title: string;
  summary: string;
  detail: string;
}

export interface FlowPresetItem {
  name: string;
  clientKind: string;
  useCase: string;
  whenToUse: string;
  howItWorks: string;
  endpointSummary: string;
  sdkSummary: string;
  confidentialClient: boolean;
  authorizationCode: boolean;
  directAccessGrants: boolean;
  serviceAccountsM2m: boolean;
  enforcePkce: boolean;
  credentials: string;
}

export interface ComparisonRow {
  capability: string;
  angkorgate: string;
  keycloak: string;
  saas: string;
  diy: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SecurityMetricItem {
  value: string;
  label: string;
  detail: string;
}

export interface SecurityPipelineGateItem {
  step: string;
  stage: string;
  tool: string;
  badge: string;
  summary: string;
  evidence: string;
}

export interface SecurityControlItem {
  title: string;
  mechanism: string;
  description: string;
}

export interface VerificationSuiteItem {
  target: string;
  suites: string;
  tests: string;
  scope: string;
}

import versionInfo from "./angkorgate-version.json";

export const ANGKORGATE_VERSION = versionInfo.version;
export const ANGKORGATE_SDK_VERSION = versionInfo.sdkVersion;
export const ANGKORGATE_DOCKER_TAG = versionInfo.dockerTag;
export const ANGKORGATE_RELEASE_TAG = versionInfo.tag;
export const ANGKORGATE_RELEASE_URL = versionInfo.releaseUrl;
export const ANGKORGATE_RELEASE_UPDATED_AT = versionInfo.updatedAt;

export const REPO_URL = "https://github.com/whospiko/angkorgate";
export const REPO_GIT_URL = "https://github.com/whospiko/angkorgate.git";

export const QUICKSTART_COMMANDS = `git clone https://github.com/whospiko/angkorgate.git && cd angkorgate

# Generates 64-char hex JWT/MFA secrets & installs Core, Console, and SDKs
npm run setup

# Boot Core (:8080) + Console (:4000) in zero-config SQLite dev mode
npm run dev`;

export const DOCKER_QUICKSTART_COMMANDS = `# Pull & boot Core + Console + Nginx + SQLite on http://127.0.0.1:8080 (no build needed)
docker run --rm --pull always -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev`;

export const DOCKER_PERSISTENT_COMMANDS = `docker run -d --name angkorgate \\
  --pull always \\
  -p 127.0.0.1:8080:8080 \\
  -v angkorgate_data:/data \\
  -e AG_BOOTSTRAP_ADMIN_EMAIL=admin@example.com \\
  -e AG_BOOTSTRAP_ADMIN_PASSWORD=SuperSecretPassword123 \\
  ghcr.io/whospiko/angkorgate:latest start-dev --hostname=http://localhost:8080`;

export const DOCKER_PROD_COMMANDS = `# 1. Zero-env production launch (--pull always avoids stale :latest cache; persists secrets & config.json in /data)
docker network create angkorgate-net

docker run -d --name angkorgate --pull always --network angkorgate-net --restart unless-stopped -p 127.0.0.1:8080:8080 -v angkorgate_data:/data ghcr.io/whospiko/angkorgate:latest start

# 2. Complete setup in your browser at http://127.0.0.1:8080/setup (or https://auth.yourdomain.com/setup):
#    • Database Settings: PostgreSQL or SQLite + live Test Connection
#    • Cache Settings: In-Memory or Redis + live Test Connection
#    • Server URL & Branding + Root Administrator Account (locks /setup with 403 once saved)

# 3. Optional PostgreSQL 16 & Redis 7 containers on angkorgate-net (connect via /setup UI):
docker run -d --name angkorgate-db --network angkorgate-net \\
  --restart unless-stopped -v angkorgate_pgdata:/var/lib/postgresql/data \\
  -e POSTGRES_USER=angkorgate -e POSTGRES_PASSWORD=strong_pg_password \\
  -e POSTGRES_DB=angkorgate postgres:16-alpine

docker run -d --name angkorgate-redis --network angkorgate-net \\
  --restart unless-stopped -v angkorgate_redis:/data redis:7-alpine

# 4. Optional CI/CD env overrides (also mount -v angkorgate_uploads:/app/angkorgate-core/uploads if HR docs enabled):
#    -e DB_TYPE=postgres -e DB_HOST=angkorgate-db -e DB_USERNAME=angkorgate -e DB_PASSWORD=... -e DB_NAME=angkorgate \\
#    -e REDIS_ENABLED=true -e REDIS_HOST=angkorgate-redis -e JWT_ACCESS_SECRET=<64-hex> \\
#    -e JWT_REFRESH_SECRET=<64-hex> -e MFA_ENCRYPTION_KEY=<64-hex> --hostname=https://auth.yourdomain.com`;

export const DOCKER_PROD_K8S_SNIPPET = `# Option A: Single-Node K3s Zero-Env /setup (replicas: 1 + /data PVC)
#   - NO DB_*, REDIS_*, JWT_*, OIDC_PRIVATE_KEY, or Migration Job needed!
#   - Configure PostgreSQL/SQLite & Redis visually at https://auth.yourdomain.com/setup
#   - Optional: enable "Kubernetes Secret Link" in /setup (or Settings -> Environment -> System)
#     to pull credentials live from e.g. angkorgate-uat-secrets (K8s API RBAC, /etc/secrets mount, or envFrom)
#   - Only set proxy/URL envs: AG_PUBLIC_URL, OIDC_ISSUER, TRUST_PROXY=3, COOKIE_SECURE=true
#
# Option B: Kubernetes Multi-Replica Pod Env (replicas >= 2, stateless)
#   - Run one-off TypeORM migration Job first, then set on Deployment pods:
#     image: ghcr.io/whospiko/angkorgate:latest
#     args: ["start", "--hostname=https://auth.yourdomain.com"]
AG_SKIP_MIGRATIONS=true
DB_TYPE=postgres
REDIS_ENABLED=true
TRUST_PROXY=true
COOKIE_SECURE=true
# Shared RS256 signing key from Kubernetes Secret (avoids split-brain JWKS):
OIDC_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----"
# Optional RWX volume at /app/angkorgate-core/uploads if HR employee documents are enabled
# Probes: GET /system/setup-status (readiness), GET /oidc/.well-known/openid-configuration (liveness)`;

export const VPS_HOST_NGINX_SNIPPET = `# 1. Define $connection_upgrade & remove default Nginx site (prevents conflicts)
sudo tee /etc/nginx/conf.d/websocket-map.conf > /dev/null <<'EOF'
map $http_upgrade $connection_upgrade {
    default upgrade;
    ""      close;
}
EOF
sudo rm -f /etc/nginx/sites-enabled/default

# 2. For Certbot Let's Encrypt: start HTTP-only (:80) first, symlink, nginx -t, then run:
#    sudo certbot --nginx -d auth.yourdomain.com
#    (Never reference missing /etc/ssl/cloudflare/origin.pem before creating it.)

# 3. Clean Final /etc/nginx/sites-available/angkorgate.conf (Port 80 redirects, Port 443 proxies; NO return 301 inside 443)
server {
    listen 80;
    listen [::]:80;
    server_name auth.yourdomain.com;

    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name auth.yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/auth.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/auth.yourdomain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;

    client_max_body_size 15m;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host  $host;
        proxy_set_header X-Forwarded-Port  $server_port;
        proxy_set_header Upgrade           $http_upgrade;
        proxy_set_header Connection        $connection_upgrade;
        proxy_buffer_size       16k;
        proxy_buffers           4 16k;
        proxy_buffering         off;
        proxy_request_buffering off;
        proxy_read_timeout      90s;
    }
}

# 4. Set Cloudflare SSL/TLS -> Full (Strict) (NEVER Flexible — avoids 301 loop) & verify:
sudo nginx -t && sudo systemctl reload nginx
curl -I http://127.0.0.1:8080
curl -I --resolve auth.yourdomain.com:443:127.0.0.1 https://auth.yourdomain.com
curl -I https://auth.yourdomain.com`;

export const FEATURE_HIGHLIGHTS: FeatureItem[] = [
  {
    id: "oidc",
    badge: "OIDC 1.0 & OAuth 2.0",
    title: "Standards-Compliant Identity Engine",
    description:
      "Powered by oidc-provider v9 with RS256 JWKS, auto-generated 2048-bit RSA keys, PKCE (RFC 7636), Client Credentials (M2M), Introspection (RFC 7662), and Revocation (RFC 7009).",
    bullets: [
      "Discovery at /.well-known/openid-configuration",
      "Per-app user assignment (requireAppAssignment) & silent SSO isolation",
      "1-click Keycloak JSON Client Import & Export",
    ],
    accent: "indigo",
  },
  {
    id: "passkeys",
    badge: "Passkeys & Passwordless",
    title: "WebAuthn, TOTP MFA & Magic Links",
    description:
      "Opt-in Touch ID, Face ID, and security key passkeys via @simplewebauthn, plus TOTP 2FA with 10 single-use backup codes, Magic Links, and Email/SMS OTP (disabled by default on fresh boot; toggle in Settings → Environment).",
    bullets: [
      "Password-only default on clean boot (WEBAUTHN_ENABLED=false)",
      "Built-in Dev Outbox (/settings/dev-inbox) for local OTP testing",
      "5-attempt brute-force lockout & 5/min login throttling",
    ],
    accent: "emerald",
  },
  {
    id: "step-up",
    badge: "5-Min Step-Up Sudo",
    title: "Step-Up Sudo, Runtime Hardening & SSRF Protection",
    description:
      "Client secrets, OAuth credentials, Telegram bot tokens, and 43 AES-256-GCM runtime configs stay masked behind an audited 5-minute Step-Up window protecting runtime config saves, K8s Secret syncs, cache purges, and outbound webhook/mail tests.",
    bullets: [
      "Step-Up Sudo + @Throttle enforcement across runtime config, K8s sync & test endpoints",
      "Shared SSRF / DNS-rebinding guards blocking cloud metadata & private link-local hosts",
      "Sanitized before/after audit diffs ([REDACTED]), dual-secret rotation & fail-closed prod crypto",
    ],
    accent: "amber",
  },
  {
    id: "telegram-alerts",
    badge: "Dual-Bot Telegram",
    title: "Live Dual-Bot Telegram Alerting",
    description:
      "Stream real-time security alerts to two dedicated @BotFather channels: Bot 1 for Login & Security Alerts (Success + Failure across all auth methods) and Bot 2 for System Changes (Create/Update/Delete audit events) — zero .env edits or redeploy needed.",
    bullets: [
      "AES-256-GCM encrypted bot tokens revealed via 5-min Step-Up",
      "Per-bot Send Test Alert buttons & Forum Topic Thread IDs",
      "Automatic secret scrubbing across audit payloads",
    ],
    accent: "sky",
    docsPath: "/guides/telegram-alerts",
    docsLabel: "Telegram Alerts Guide",
  },
  {
    id: "entra-ui",
    badge: "Multi-Tenant & Entra UI",
    title: "Multi-Tenant Workspaces & Entra UI",
    description:
      "Isolate apps, users, roles, API keys, webhooks, and HR records per Tenant Workspace (/tenants & TenantSwitcher) inside a crisp 0px Entra Admin Center Console UI with platform-admin route boundaries.",
    bullets: [
      "OWNER/ADMIN/DEVELOPER/MEMBER workspace delegation (X-Tenant-Id)",
      "Strict tenant user isolation & workspace-level registration switch",
      "48px Entra shell, stacked forms & role-filtered navigation",
    ],
    accent: "indigo",
    docsPath: "/guides/multi-tenant-workspaces",
    docsLabel: "Multi-Tenant Workspaces Guide",
  },
  {
    id: "rbac",
    badge: "Dual-Mode RBAC & Clone",
    title: "App-Scoped Roles, Copy / Duplicate Workflows & JSON Sync",
    description:
      "Ships with 8 system roles, 17 default permissions, per-app role & permission scoping, Copy / Clone permission workflows from any app or role, 1-click Duplicate Roles & Permissions, Batch Matrix Builder, portable JSON import/export, and GRANT/REVOKE overrides.",
    bullets: [
      "Copy / Clone permissions across apps & roles + 1-click Duplicate Role with resource:action remapping",
      "Per-app RBAC mode (APP_LOCAL vs CENTRALIZED) + Merge/Replace permissions from existing roles",
      "Portable RBAC JSON Import / Export (/rbac/export, /rbac/import) & @angkorgate/sdk",
    ],
    accent: "violet",
  },
  {
    id: "apikeys",
    badge: "Open API Keys & Webhooks",
    title: "Scoped Machine Keys Across Users, HR & RBAC",
    description:
      "Issue SHA-256 hashed ag_live_ and ag_test_ keys across 4 Open API resources (employees, users, roles, permissions) with HTTP method matrices, granular allowedEndpoints filtering, field-level PII projections, rate limits, and HMAC-SHA256 webhooks.",
    bullets: [
      "Full Open API coverage for Employees (76 endpoints), Users (17), Roles (10) & Permissions (10)",
      "Withhold PII fields via key policy & ?fields= sparse projection without breaking bundle envelopes",
      "9 signed lifecycle events, delivery history, test pings & one-click retries",
    ],
    accent: "sky",
  },
  {
    id: "social-cms",
    badge: "Account Portal & Login Studio",
    title: "Google Account-Style /account Portal, 6 OAuth & 5 Themes",
    description:
      "Users manage their profile, cute avatars, verified emails, TOTP 2FA, WebAuthn Passkeys, active sessions, and 6 linked social OAuth providers inside a responsive Google Account-style /account portal alongside 5 Login Templates and a Drag-and-Drop Customizer.",
    bullets: [
      "Two-column Fluent 2 /account shell with ⌘K interactive search, Home overview & grouped setting rows",
      "5 Login Templates (minimal, split-editorial, glass-aurora, enterprise-bento, terminal-cyber)",
      "Drag-and-drop Login Customizer, ?preview=1 switcher pill & enableErpHrModules toggle",
    ],
    accent: "rose",
  },
];

export const CONSOLE_GALLERY: GalleryItem[] = [
  {
    id: "dashboard",
    label: "Admin Center",
    title: "Entra-Inspired Unified Portal Hub & Operations",
    route: "/dashboard",
    image: "/images/console-dashboard.png",
    alt: "AngkorGate Microsoft Entra Admin Center-inspired Console dashboard with #0F6CBD Entra Blue accents, 0px sharp flat cards, TenantSwitcher, and cute admin avatar",
    summary:
      "Redesigned after Microsoft Entra Admin Center with 0px sharp flat geometry, #0F6CBD Entra Blue accents, 48px sticky shell with TenantSwitcher, breadcrumb bar, 2px active rail, EntraPageHeader blades, and five role-filtered portals with Cmd+K search.",
    highlights: [
      "0px sharp flat Fluent 2 Neutral Slate + #0F6CBD Entra Blue palette",
      "Unified portal hierarchy, TenantSwitcher & cute SVG default avatars",
      "Cmd+K command launcher across users, apps & quick actions",
    ],
  },
  {
    id: "tenants",
    label: "Workspaces",
    title: "Multi-Tenant Workspaces & Delegated Ownership",
    route: "/tenants",
    image: "/images/console-tenants.png",
    alt: "AngkorGate Console Workspaces and tenants page showing All Workspaces TenantSwitcher, Default Workspace, role badges, and New Workspace action",
    summary:
      "Create isolated Tenant Workspaces for independent teams, staging environments, or external projects—scoping client apps, RBAC roles, users, API keys, webhooks, audit logs, and HR records without cross-tenant leakage.",
    highlights: [
      "OWNER, ADMIN, DEVELOPER & MEMBER workspace delegation (X-Tenant-Id)",
      "Workspace-level Allow App Self-Registration & active kill switches",
      "Instant TenantSwitcher bar (All Workspaces or focused tenant)",
    ],
    docsPath: "/guides/multi-tenant-workspaces",
    docsLabel: "Read Multi-Tenant Workspaces Guide",
  },
  {
    id: "setup",
    label: "Setup Wizard",
    title: "First-Time Setup Wizard — Database & Cache Settings",
    route: "/setup",
    image: "/images/console-setup.png",
    alt: "AngkorGate /setup wizard showing Database Settings (PostgreSQL/SQLite) and Cache Settings (Redis/In-Memory) with live Test Connection verification",
    summary:
      "Boot production `start` with zero environment variables and configure PostgreSQL or SQLite, Redis or In-Memory cache, optional Kubernetes Secret links (K8s API RBAC, /etc/secrets volume, or envFrom), Server URL, and your Root Admin in one guided form.",
    highlights: [
      "Live Test Connection checks & Kubernetes Secret linking (/setup & Settings)",
      "Persists AES-256-GCM config to /data/config.json (0600)",
      "Zero-downtime live swap & automatic 403 lock post-setup",
    ],
  },
  {
    id: "apps",
    label: "OIDC Clients",
    title: "Client Application Registry, User Access & Dual-Secret Rotation",
    route: "/apps",
    image: "/images/console-apps.png",
    alt: "AngkorGate Client Applications page listing Public SPA and Confidential OIDC clients with PKCE, M2M, and Assigned Only badges",
    summary:
      "Register SPA / React, Confidential Web, or M2M Service clients in a 4-step wizard, manage settings and per-app user access in dedicated /apps/[code] pages, simulate redirect URIs, and rotate secrets without downtime.",
    highlights: [
      "Dedicated /apps/[code] workspace with Settings, Credentials, Scopes, Users, SDK, Simulator & Export tabs",
      "Per-app Require User Assignment toggle to restrict sign-in & silent SSO per client",
      "Expiring secondary secrets (1h–7d grace periods)",
    ],
  },
  {
    id: "app-detail",
    label: "App Detail",
    title: "Modular Client Blades, RBAC Strategy & Registration Policy",
    route: "/apps/[code]",
    image: "/images/console-app-detail.png",
    alt: "AngkorGate Client Detail page featuring modular Entra vertical rail blades, Quick App Template presets, summary KPIs, and Section 4 Self-Registration",
    summary:
      "Navigate complex client configuration cleanly via focused vertical rail blades (Overview, URLs & CORS, Flows & RBAC, Self-Registration, Danger Zone), 1-click SPA/Confidential/M2M templates, Dual-Mode RBAC strategy cards, and sticky Save bar.",
    highlights: [
      "Entra vertical rail breaking settings into scannable sub-panels",
      "1-click Quick App Template & APP_LOCAL vs CENTRALIZED strategy cards",
      "Section 4 Self-Registration, Auto-Enroll & Default Role Assignment",
    ],
    docsPath: "/guides/connect-your-app",
    docsLabel: "Read App Connection Guide",
  },
  {
    id: "oidc-discovery",
    label: "OIDC Discovery",
    title: "Live OpenID Discovery & RS256 JWKS Inspector",
    route: "/oidc/discovery",
    image: "/images/console-oidc-discovery.png",
    alt: "AngkorGate OpenID Discovery view showing published issuer, token, JWKS endpoints, supported scopes, and RS256 public key",
    summary:
      "Inspect published OIDC metadata endpoints, supported scopes (openid, roles, permissions, hr:employee), PKCE S256 capabilities, and active RS256 JWKS keys.",
    highlights: [
      "One-click copy for Issuer, Token & JWKS URIs",
      "Auto-generated 2048-bit RSA key (angkorgate-key-1)",
      "Custom roles & permissions claim namespaces",
    ],
  },
  {
    id: "users",
    label: "User Management",
    title: "User Directory, Role Filters, App Access & Permission Overrides",
    route: "/users & /users/[id]",
    image: "/images/console-users.png",
    alt: "AngkorGate User Management unified directory card showing cute default SVG avatars, Target Application bar, status/verification badges, Role filter, and quick access controls",
    summary:
      "Filter and manage directory users inside a unified table card with Global vs per-app scope filtering (/users?app=...), Unverified & Role filters, cute default SVG avatars, inline Active/Verified status badges, clickable App Access pills, and per-user GRANT/REVOKE overrides.",
    highlights: [
      "Unified search, Active/Inactive/Unverified tabs & Role dropdown",
      "Target Application bar for Global / Unassigned or per-app filtering",
      "Cute kawaii SVG default avatars, MFA inspection & session kill",
    ],
  },
  {
    id: "employees",
    label: "HR & Staff",
    title: "Grouped Organization Hub, Roster & Attendance Portal",
    route: "/employees",
    image: "/images/console-employees.png",
    alt: "AngkorGate HR Portal Organization and Staff directory showing grouped vertical rail (People, Time Off, Structure) and compact HrAppScopeBar filter",
    summary:
      "Navigate Staff Directory, Team Roster, Org Chart, Leave Queue, Public Holidays, Departments, and Job Titles via a grouped vertical rail synced to ?tab= URLs, scoped per Tenant Workspace and client app via HrAppScopeBar.",
    highlights: [
      "Grouped vertical rail (People, Time Off, Structure) with ?tab= URL sync",
      "Compact HrAppScopeBar filtering Shared / Global & app-scoped staff",
      "CSV import/export, Leave Quotas & Attendance Policy cross-links",
    ],
    docsPath: "/guides/api-and-audit",
    docsLabel: "Explore HR & Open APIs",
  },
  {
    id: "rbac",
    label: "RBAC Matrix",
    title: "Roles & Permissions with Duplicate, Copy & Scope Isolation",
    route: "/rbac",
    image: "/images/console-rbac.png",
    alt: "AngkorGate Roles and Permissions full-width workspace with segmented Roles/Permissions switcher, Target Scope policy bar, permission preview tags, and unified table card",
    summary:
      "Switch cleanly between Roles and Permissions across Platform Global vs app-specific scopes in a full-width card—now featuring 1-click Copy Code, Duplicate Role/Permission, Copy / Clone permission matrix from any app or role, Batch Matrix Builder, and JSON Import/Export.",
    highlights: [
      "Duplicate Role/Permission & Copy/Clone across apps with automatic resource:action remapping",
      "Merge or Replace permissions from another role + Copy Codes in Role Permissions",
      "Action/Resource filters, Batch Matrix Builder & portable JSON Import/Export",
    ],
  },
  {
    id: "api-keys",
    label: "API Keys",
    title: "Granular API Keys (Employees, Users, Roles & Permissions)",
    route: "/api-keys",
    image: "/images/console-api-keys.png",
    alt: "AngkorGate API Keys and Integrations page showing SHA-256 hashed ag_live_ key, method policies, and field projections",
    summary:
      "Build ag_live_ or ag_test_ keys in dedicated /api-keys/new & /api-keys/[id]/edit flows across Employees (76 endpoints), Users (17), Roles (10), and Permissions (10) Open APIs with HTTP method matrices, allowedEndpoints filters, and ?fields= projection.",
    highlights: [
      "4 Open API resources: Employees, Users, Roles (/rbac/roles*) & Permissions (/rbac/permissions*)",
      "Granular allowedEndpoints group selection & live View APIs explorer",
      "SHA-256 hashed secrets, rate limits & ?fields= PII field redaction",
    ],
  },
  {
    id: "environment",
    label: "Runtime Config",
    title: "Live Environment & Providers Control Plane",
    route: "/settings/environment",
    image: "/images/console-environment.png",
    alt: "AngkorGate Environment and Providers page with Email, SMS, Telegram Alerts, Passwordless, Passkeys, Sessions, and System configuration",
    summary:
      "Entra-styled settings blade with a vertical category rail, mobile pill tabs, cross-category search, ? info tooltips, conditional Mail/SMS panels, live TTL duration pills, and a sticky unsaved-changes bar.",
    highlights: [
      "7 live categories: Email, SMS, Telegram Alerts, Passwordless, Passkeys, Sessions & System",
      "43 AES-256-GCM encrypted runtime keys with quiet DB badges & Reset",
      "Secret reveal & live updates gated behind 5-minute Step-Up Sudo",
    ],
  },
  {
    id: "telegram-alerts",
    label: "Telegram Alerts",
    title: "Live Dual-Bot Telegram Alerting",
    route: "/settings/environment → Telegram Alerts",
    image: "/images/console-telegram-alerts.png",
    alt: "AngkorGate Console Settings Environment Telegram Alerts tab showing Dual-Bot configuration for Login & Security Alerts and System Changes with Send Test Alert buttons",
    summary:
      "Configure two independent @BotFather channels live in Settings with zero .env edits or server restarts: Bot 1 streams Login & Security Alerts (Success + Failure across Password, MFA, Passkey, Magic Link, OTP, and OAuth) while Bot 2 streams System Changes (Create, Update, and optional Delete/Revoke audit events).",
    highlights: [
      "Dual bots: Login & Security Alert Bot + System Changes Bot (Create/Update/Delete)",
      "AES-256-GCM encrypted tokens + 5-min Step-Up reveal & Forum Topic Thread IDs",
      "Per-bot Send Test Alert buttons (POST /system/runtime-config/test-telegram)",
    ],
    docsPath: "/guides/telegram-alerts",
    docsLabel: "Read Dual-Bot Telegram Alerts Guide",
  },
  {
    id: "content-cms",
    label: "White-Label CMS",
    title: "5 Login Templates, Drag-and-Drop Customizer & CMS",
    route: "/settings/content/customizer",
    image: "/images/console-content-cms.png",
    alt: "AngkorGate Content Management and Branding screen with Live Brand Preview and authorized dashboard roles",
    summary:
      "Pick any of 5 login templates persisted via branding.loginTemplate, then launch the WordPress-style Drag-and-Drop Customizer (/settings/content/customizer) to reorder 8 blocks, style cards, and preview Desktop/Tablet/Mobile in Light or Dark mode.",
    highlights: [
      "Drag-and-drop block reordering (org-badge, announcement, credentials, OAuth, security-badges, legal-footer)",
      "Per-template accent presets/hex, 6 background modes, card radius/shadow/width/blur & button styles",
      "Granular allowedDashboardRoles, /terms & /privacy CMS & enableErpHrModules toggle",
    ],
  },
  {
    id: "login",
    label: "Login Templates",
    title: "5 Switchable Login Templates & Live Preview Pill",
    route: "/login?preview=1",
    image: "/images/login-split-editorial.png",
    alt: "AngkorGate Split Showcase login template with live ?preview=1 template switcher pill",
    summary:
      "Choose from 5 responsive templates (minimal, split-editorial, glass-aurora, enterprise-bento, terminal-cyber) persisted via GET/PATCH /system/branding, with ?preview=1 live switching and per-template loginCustomization overrides.",
    highlights: [
      "Precedence: template prop → ?template= → branding.loginTemplate → NEXT_PUBLIC_LOGIN_TEMPLATE → minimal",
      "Supports password, opt-in Passkeys, Magic Link / OTP & 6 social OAuth providers",
      "Per-template block order, copy overrides, split direction & bento showcase tiles",
    ],
    variants: [
      {
        id: "split-editorial",
        label: "Split Showcase",
        image: "/images/login-split-editorial.png",
        alt: "AngkorGate Split Showcase login template with asymmetric editorial panel and ?preview=1 switcher pill",
      },
      {
        id: "minimal",
        label: "Minimal Centered",
        image: "/images/login-minimal.png",
        alt: "AngkorGate Minimal Centered login template with ambient glow and ?preview=1 switcher pill",
      },
      {
        id: "glass-aurora",
        label: "Aurora Glass",
        image: "/images/login-glass-aurora.png",
        alt: "AngkorGate Aurora Glass login template with atmospheric mesh backdrop and frosted card",
      },
      {
        id: "enterprise-bento",
        label: "Enterprise Bento",
        image: "/images/login-enterprise-bento.png",
        alt: "AngkorGate Enterprise Bento login template with identity security tiles and org status",
      },
      {
        id: "terminal-cyber",
        label: "Command Dev Gate",
        image: "/images/login-terminal-cyber.png",
        alt: "AngkorGate Command Dev Gate login template with architectural grid and monospace telemetry",
      },
      {
        id: "custom-bento",
        label: "Customized Bento",
        image: "/images/login-custom-bento.png",
        alt: "AngkorGate Enterprise Bento customized via Drag-and-Drop Login Customizer with amber outline button and security badges",
      },
    ],
  },
  {
    id: "register",
    label: "Self-Sign-Up",
    title: "App-Scoped Hosted Self-Registration & Enrollment",
    route: "/register?app=angkorgate-console",
    image: "/images/register-minimal.png",
    alt: "AngkorGate hosted self-registration page scoped to AngkorGate Admin Console showing application enrollment notice and password rules",
    summary:
      "Onboard users directly into a client application via /register?app=<appCode> or OIDC screen_hint=signup, enforcing workspace and per-app signup policies, password complexity, email verification, and default role assignment.",
    highlights: [
      "Application-scoped enrollment badge & auto-assign to user_app_access",
      "Respects both workspace allowSelfRegistration & per-app policy",
      "Supports Minimal, Split, Aurora, Bento & Command Dev login themes",
    ],
    docsPath: "/guides/auth-and-account-portal",
    docsLabel: "Hosted Sign-Up & Auth Guide",
  },
  {
    id: "topology",
    label: "Architecture",
    title: "Multi-Tenant Gateway & Storage Topology",
    route: "Core :8080 • Console :4000",
    image: "/images/architecture-topology.svg",
    alt: "AngkorGate system topology diagram connecting SDKs and Edge Proxy to Next.js Console, NestJS Core, SQLite/PostgreSQL, and Redis",
    summary:
      "Zero-config SQLite + in-memory cache out of the box, scaling cleanly to PostgreSQL 16 (48 migrations with Multi-Tenant Workspaces & Granular API Keys), Redis 7, and single-origin Nginx + Cloudflare termination.",
    highlights: [
      "Core NestJS 12 engine on :8080, Console Next.js 16 on :4000",
      "Automatic in-memory LRU fallback when Redis is off",
      "Single-origin Nginx routing eliminates CORS friction",
    ],
  },
];

export const COMPARISON_ROWS: ComparisonRow[] = [
  {
    capability: "Local Setup Time",
    angkorgate: "60s (Docker start-dev or SQLite)",
    keycloak: "Heavy JVM + Docker + Realm setup",
    saas: "Cloud signup + vendor lock-in",
    diy: "Weeks of security boilerplate",
  },
  {
    capability: "Runtime Stack",
    angkorgate: "TypeScript (NestJS 12 + Next.js 16)",
    keycloak: "Java / Quarkus JVM",
    saas: "Proprietary black box",
    diy: "Custom glue code",
  },
  {
    capability: "OIDC 1.0, PKCE & JWKS",
    angkorgate: "Full Discovery, RS256, RFC 7662/7009",
    keycloak: "Full (complex realm XML/JSON)",
    saas: "Yes (tiered pricing)",
    diy: "Partial / risky edge cases",
  },
  {
    capability: "Passkeys, TOTP & Magic Links",
    angkorgate: "Built-in (opt-in via Settings) + Dev Outbox",
    keycloak: "SPI plugins / template edits",
    saas: "Often gated behind paid tiers",
    diy: "High implementation burden",
  },
  {
    capability: "5m Step-Up Sudo & Dual Secrets",
    angkorgate: "Native masked secrets + 1h–7d rotation",
    keycloak: "Manual client secret rotation",
    saas: "Varies by plan",
    diy: "Rarely built",
  },
  {
    capability: "Scoped API Keys + PII Redaction",
    angkorgate: "ag_live_ keys + field projections",
    keycloak: "Not built-in",
    saas: "Separate API gateway needed",
    diy: "Custom middleware",
  },
  {
    capability: "Console UX & Live Alerts",
    angkorgate: "Entra 0px Sharp Flat UI + Live Dual-Bot Telegram Alerts",
    keycloak: "Legacy Admin Console + external event listeners",
    saas: "Hosted dashboard + paid log-stream add-ons",
    diy: "No admin UI or alerting out of the box",
  },
  {
    capability: "White-Label Login & Customizer",
    angkorgate: "5 templates + Drag-and-Drop Customizer Studio",
    keycloak: "Freemarker theme JARs / rebuilds",
    saas: "Basic branding (custom HTML gated)",
    diy: "Hand-coded login pages",
  },
  {
    capability: "Multi-Tenant Workspaces",
    angkorgate: "Native /tenants & TenantSwitcher (zero cross-tenant leakage)",
    keycloak: "Heavy Realms (complex cross-realm wiring)",
    saas: "Enterprise / B2B plan add-ons",
    diy: "Manual tenant_id scoping everywhere",
  },
  {
    capability: "Security & DevSecOps Gates",
    angkorgate: "5-Tool Pipeline (Gitleaks, Semgrep, Trivy + SBOM, DAST, Cosign) + 675 Tests",
    keycloak: "Security advisories + external scanners",
    saas: "Managed vendor compliance",
    diy: "Manual ad-hoc audits",
  },
  {
    capability: "Data Sovereignty & Cost",
    angkorgate: "100% self-hosted, $0 MAU fees",
    keycloak: "Self-hosted, high RAM footprint",
    saas: "Per-MAU pricing + external PII",
    diy: "Self-hosted, high maintenance",
  },
];

export const SECURITY_METRICS: SecurityMetricItem[] = [
  {
    value: "0",
    label: "Secrets & Blocking High/Crit CVEs",
    detail: "Enforced by Gitleaks (.gitleaks.toml) & Trivy FS/Image strict mode",
  },
  {
    value: "675",
    label: "Automated Tests Across 100 Suites",
    detail: "422 Core Jest + 190 Console tests + 63 across 5 @angkorgate/* SDKs",
  },
  {
    value: "5 Tools",
    label: "Lean Open-Source DevSecOps Stack",
    detail: "Gitleaks, Semgrep SAST, Trivy + CycloneDX SBOM, Nuclei/ZAP, Cosign",
  },
  {
    value: "AES-256-GCM",
    label: "Authenticated At-Rest Secrets",
    detail: "Explicit 16-byte auth tag + 5-min Step-Up reveal guard on all keys",
  },
];

export const SECURITY_PIPELINE_GATES: SecurityPipelineGateItem[] = [
  {
    step: "01",
    stage: "Secret Scanning",
    tool: "Gitleaks",
    badge: "--exit-code 1 • --redact",
    summary:
      "Scans source files on every pipeline run using .gitleaks.toml allowlists to block hardcoded JWT keys, tokens, and API credentials before tests start.",
    evidence: "reports/gitleaks.sarif",
  },
  {
    step: "02",
    stage: "SAST Code Analysis",
    tool: "Semgrep",
    badge: "OWASP Top 10 • TS • Node • React",
    summary:
      "Analyzes Core, Console, and SDKs against p/owasp-top-ten, p/typescript, p/nodejs, and p/react rulesets (including AES-GCM authTagLength & workflow sanitization).",
    evidence: "reports/semgrep.sarif",
  },
  {
    step: "03",
    stage: "Dependencies & IaC",
    tool: "Trivy FS & Config",
    badge: "14 Lockfiles • Dockerfile",
    summary:
      "Audits all package-lock.json dependency trees and Docker configuration for fixable HIGH/CRITICAL vulnerabilities under an explicit, expiry-dated .trivyignore policy.",
    evidence: "reports/trivy-fs.sarif",
  },
  {
    step: "04",
    stage: "Container CVEs & SBOM",
    tool: "Trivy Image + CycloneDX",
    badge: "Pre-Push Container Gate",
    summary:
      "Scans the compiled single-container OCI image before GHCR push and generates a CycloneDX Software Bill of Materials (SBOM) for third-party supply-chain inspection.",
    evidence: "reports/sbom-angkorgate.cdx.json",
  },
  {
    step: "05",
    stage: "Live Runtime DAST & Smoke",
    tool: "Nuclei & OWASP ZAP",
    badge: "Isolated Container Bridge",
    summary:
      "Boots the built image on an ephemeral CI bridge network, verifies /system/setup-status, RS256 JWKS, Swagger & /login, then runs live Nuclei & ZAP baseline probes.",
    evidence: "reports/nuclei-dast.jsonl • zap-baseline.json",
  },
  {
    step: "06",
    stage: "Signed Image Delivery",
    tool: "Cosign",
    badge: "ghcr.io/sigstore/cosign",
    summary:
      "Signs pushed GHCR image digests with Cosign v2.4.1 and stamps OCI git revision metadata so self-hosters can cryptographically verify releases before deployment.",
    evidence: "cosign verify --key cosign.pub",
  },
];

export const VERIFICATION_SUITES: VerificationSuiteItem[] = [
  {
    target: "apps/core (NestJS 12)",
    suites: "49 Suites Passed",
    tests: "422 Unit Tests",
    scope: "Step-Up Runtime Config & SSRF Hardening, Roles & Permissions Open API Parity, Multi-Tenant Workspaces & User Isolation, Employees Open API Parity, Granular API Key allowedEndpoints, Per-App HR Scoping, Cute SVG Avatars, OIDC Discovery/JWKS, Dual-Mode RBAC + JSON Import/Export, Passkeys, plus oxlint & 168-check SQLite E2E smoke",
  },
  {
    target: "apps/console (Next.js 16)",
    suites: "45 Suites Passed",
    tests: "190 Tests",
    scope: "RBAC Duplicate/Copy Workflows, StepUpVerificationDialog on Runtime Config & K8s Secret Sync, Google Account-Style /account Portal, Workspaces (/tenants) & TenantSwitcher, Platform-Admin Route Guards, Modular /apps/[code], Grouped /employees, /users & /rbac Helpers, Granular API Keys Builder, 5 Login Templates & Customizer, and tsc --noEmit",
  },
  {
    target: "@angkorgate/* SDKs (5 Packages)",
    suites: "6 Suites Passed",
    tests: "63 Tests",
    scope: "Multi-tenant client.tenants & forTenant() (X-Tenant-Id / X-Tenant-Slug), local RS256/PS256/ES256 JWKS verification, resolveRbacMode & wildcard permissions, PKCE S256 & open-redirect sanitization, M2M token cache & HMAC webhooks",
  },
];

export const SECURITY_RUNTIME_CONTROLS: SecurityControlItem[] = [
  {
    title: "Authenticated AES-256-GCM Secret Storage",
    mechanism: "authTagLength: 16 • Fail-Closed Prod Crypto",
    description:
      "Database/Redis setup credentials, 43 runtime config secrets, TOTP secrets, and Telegram bot tokens use AES-256-GCM with strict 16-byte auth tag validation, hex checks, prototype-pollution guards, and fail-closed production key enforcement.",
  },
  {
    title: "5-Minute Step-Up (\"Sudo\") Mutation & Reveal Guard",
    mechanism: "Passkey • Password • TOTP • Email OTP",
    description:
      "Protects secret reveals plus runtime config edits, K8s Secret linking/syncing, cache purges, and outbound test-mail/sms/telegram calls with 5-minute Step-Up Sudo verification, @Throttle limits, and interactive StepUpVerificationDialog retry flows.",
  },
  {
    title: "SSRF, DNS-Rebinding & K8s Secret Guards",
    mechanism: "url-security.util.ts • k8s-secret-resolver.ts",
    description:
      "Blocks cloud metadata IPs (169.254.169.254, 169.254.170.2, 100.100.100.200, metadata.google.internal, fe80:*), private link-local hosts, and redirects in outbound webhooks while hardening K8s API tokens and mounted_dir symlinks.",
  },
  {
    title: "Live Audit & Automated Secret Scrubbing",
    mechanism: "SENSITIVE_KEY_RE • Sanitized Diffs",
    description:
      "AuditInterceptor and SystemController record verified actor attribution with sanitized before/after diffs ([REDACTED] for secrets, [RESET] for resets) before storing audit records or dispatching Dual-Bot Telegram alerts.",
  },
];

export const CONNECT_APP_STEPS: ConnectStepItem[] = [
  {
    step: "01",
    title: "Register Client & Pick Preset",
    summary: "Console /apps → /apps/[code]",
    detail:
      "Create a client in Console /apps, then open its /apps/[code] workspace to apply a preset (SPA / React, Confidential Web, or M2M Service) and optionally enable Require User Assignment.",
  },
  {
    step: "02",
    title: "Set Redirect URIs, Web Origins & Scopes",
    summary: "Exact callback + CORS + claims",
    detail:
      "Add exact /callback URIs (no wildcards), Post-Logout URIs, CORS Web Origins for SPAs, and openid profile email roles.",
  },
  {
    step: "03",
    title: "Configure Self-Registration & Default Roles",
    summary: "Allow signup, verification & app role auto-assignment",
    detail:
      "In /apps/[code] Section 4, choose whether users can self-register via /register?app=<appCode> or OIDC screen_hint=signup, require email verification, and set App Default Roles with automatic global fallback.",
  },
  {
    step: "04",
    title: "Wire Env Vars & @angkorgate/* SDK",
    summary: "Provider, middleware & guards",
    detail:
      "Configure NEXT_PUBLIC_ANGKORGATE_* or ANGKORGATE_* variables, follow the framework AI Playbook (/ai/*.md), and mount the matching adapter.",
  },
  {
    step: "05",
    title: "Verify via Discovery, JWKS & /oidc/me",
    summary: "RS256 & endpoint health",
    detail:
      "Check /oidc/.well-known/openid-configuration, /oidc/jwks, and UserInfo at /oidc/me, then test login, signup, or M2M client_credentials exchange.",
  },
];

export interface AiAgentPlaybookItem {
  id: string;
  title: string;
  packageName: string;
  summary: string;
  markdownPath: string;
  downloadName: string;
}

export const AI_AGENT_PLAYBOOKS: AiAgentPlaybookItem[] = [
  {
    id: "nextjs",
    title: "Next.js App Router Playbook",
    packageName: "@angkorgate/nextjs",
    summary:
      "Complete instructions for AI coding agents to wire <AngkorGateProvider>, <OidcCallback />, angkorgateMiddleware(), server auth(), and signup screenHint.",
    markdownPath: "/ai/nextjs.md",
    downloadName: "angkorgate-nextjs.md",
  },
  {
    id: "react",
    title: "React SPA Playbook",
    packageName: "@angkorgate/react",
    summary:
      "PKCE SPA integration prompt covering <AngkorGateProvider>, <OidcCallback />, <Protect>, useAuthFetch(), and registration flows.",
    markdownPath: "/ai/react.md",
    downloadName: "angkorgate-react.md",
  },
  {
    id: "express",
    title: "Express 4/5 API Playbook",
    packageName: "@angkorgate/express",
    summary:
      "Drop-in JWT/JWKS bearer middleware, x-api-key verification, RBAC guards, and HMAC raw-body webhook validation.",
    markdownPath: "/ai/express.md",
    downloadName: "angkorgate-express.md",
  },
  {
    id: "nestjs",
    title: "NestJS API Playbook",
    packageName: "@angkorgate/nestjs",
    summary:
      "Async AngkorGateModule setup, AngkorGateAuthGuard, @Roles/@RequirePermissions guards, and M2M client_credentials.",
    markdownPath: "/ai/nestjs.md",
    downloadName: "angkorgate-nestjs.md",
  },
  {
    id: "sdk",
    title: "Core SDK Playbook",
    packageName: "@angkorgate/sdk",
    summary:
      "Zero-dependency OIDC, PKCE, JWKS verification, register(), RFC 7662 introspection, and Open API helpers.",
    markdownPath: "/ai/sdk.md",
    downloadName: "angkorgate-sdk.md",
  },
];

export const OAUTH_FLOW_PRESETS: FlowPresetItem[] = [
  {
    name: "SPA / React",
    clientKind: "Public Client + PKCE (S256)",
    useCase: "Browser SPAs, Vite React, Next.js <AngkorGateProvider>",
    whenToUse:
      "Use for browser-only SPAs (React, Vite, Vue) and client-side Next.js <AngkorGateProvider> apps where a client_secret cannot be kept private.",
    howItWorks:
      "Redirects users to GET /oidc/auth with PKCE (S256), exchanges the code at POST /oidc/token with client_id + code_verifier (token_endpoint_auth_method: none), and loads user claims from GET /oidc/me.",
    endpointSummary: "GET /oidc/auth -> POST /oidc/token (none + PKCE) -> GET /oidc/me",
    sdkSummary: "@angkorgate/react or @angkorgate/nextjs (<AngkorGateProvider> + <OidcCallback />)",
    confidentialClient: false,
    authorizationCode: true,
    directAccessGrants: false,
    serviceAccountsM2m: false,
    enforcePkce: true,
    credentials: "Public clientId only (no client_secret)",
  },
  {
    name: "Confidential Web",
    clientKind: "Confidential + Secret + PKCE (S256)",
    useCase: "Server-side web apps & BFF token exchanges",
    whenToUse:
      "Use for server-rendered web apps and Backend-for-Frontend (BFF) servers (Next.js server, Express, NestJS) that store client_secret safely on the server.",
    howItWorks:
      "Redirects users to GET /oidc/auth with PKCE (S256), exchanges the authorization code server-side at POST /oidc/token using HTTP Basic auth (client_secret_basic) + code_verifier, and reads UserInfo from GET /oidc/me.",
    endpointSummary: "GET /oidc/auth -> POST /oidc/token (Basic + PKCE) -> GET /oidc/me",
    sdkSummary: "@angkorgate/sdk (buildAuthorizationUrl + exchangeAuthorizationCode with clientSecret)",
    confidentialClient: true,
    authorizationCode: true,
    directAccessGrants: false,
    serviceAccountsM2m: false,
    enforcePkce: true,
    credentials: "clientId + clientSecret (Step-Up reveal)",
  },
  {
    name: "M2M Service",
    clientKind: "Confidential + Client Credentials",
    useCase: "Backend microservices using client_credentials",
    whenToUse:
      "Use for headless backend services, cron jobs, and microservice-to-microservice APIs authenticating without a human user session.",
    howItWorks:
      "Calls POST /oidc/token directly with HTTP Basic auth (clientId:clientSecret) and grant_type=client_credentials (no browser redirect or PKCE). APIs verify the RS256 JWT via GET /oidc/jwks or POST /oidc/introspect.",
    endpointSummary: "POST /oidc/token (Basic + grant_type=client_credentials) -> /oidc/jwks",
    sdkSummary: "@angkorgate/sdk (client.getClientCredentialsToken) or @angkorgate/nestjs (AngkorGateService.resolveServiceCredential)",
    confidentialClient: true,
    authorizationCode: false,
    directAccessGrants: false,
    serviceAccountsM2m: true,
    enforcePkce: false,
    credentials: "clientId + clientSecret (Basic auth)",
  },
];

export const OAUTH_ENDPOINT_NOTES = [
  {
    label: "UserInfo Endpoint",
    endpoint: "ALL /oidc/me",
    note: "AngkorGate serves OIDC UserInfo at /oidc/me (not /oidc/userinfo).",
  },
  {
    label: "M2M Client Credentials",
    endpoint: "POST /oidc/token",
    note: "Send HTTP Basic auth (-u \"<clientId>:<clientSecret>\") with grant_type=client_credentials; verify RS256 tokens locally via /oidc/jwks (useJwks: true) or /oidc/introspect.",
  },
  {
    label: "Direct Login vs Password Grant",
    endpoint: "POST /auth/login",
    note: "oidc-provider v9 does not expose grant_type=password on /oidc/token. Direct email/password sign-in uses Core POST /auth/login (client.login({ email, password })). Keep Direct Access Grants OFF for OIDC clients.",
  },
] as const;

export const NEXTJS_APP_ENV_SNIPPET = `NEXT_PUBLIC_ANGKORGATE_URL=http://localhost:8080
NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL=http://localhost:4000
NEXT_PUBLIC_ANGKORGATE_CLIENT_ID=my-next-app
# Optional server-only override inside Docker / VPC:
# ANGKORGATE_URL=http://angkorgate-core:8080`;

export const NEXTJS_APP_WIRING_SNIPPET = `// 1. app/layout.tsx — wrap app with AngkorGateProvider
import { AngkorGateProvider } from "@angkorgate/nextjs";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AngkorGateProvider
          clientId={process.env.NEXT_PUBLIC_ANGKORGATE_CLIENT_ID!}
          baseUrl={process.env.NEXT_PUBLIC_ANGKORGATE_URL!}
          consoleUrl={process.env.NEXT_PUBLIC_ANGKORGATE_CONSOLE_URL}
        >
          {children}
        </AngkorGateProvider>
      </body>
    </html>
  );
}

// 2. app/callback/page.tsx — mount <OidcCallback /> on your registered redirect URI
"use client";
import { OidcCallback } from "@angkorgate/nextjs";
export default function CallbackPage() {
  return <OidcCallback fallbackRedirect="/dashboard" />;
}

// 3. middleware.ts — local JWKS route protection + refresh rotation
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";
export default angkorgateMiddleware({
  protectedRoutes: ["/dashboard/*"],
  publicRoutes: ["/", "/login", "/callback"],
  loginPath: "/login",
  callbackPath: "/callback",
});`;

export const NESTJS_APP_ENV_SNIPPET = `ANGKORGATE_URL=http://localhost:8080
# For M2M Service client_credentials & RFC 7662 introspection:
ANGKORGATE_CLIENT_ID=my-nest-service
ANGKORGATE_CLIENT_SECRET=ag_secret_...
# Optional Scoped API Key for Core Users & Employees Open APIs (x-api-key):
ANGKORGATE_API_KEY=ag_live_...
ANGKORGATE_WEBHOOK_SECRET=whsec_...`;

export const NESTJS_APP_WIRING_SNIPPET = `// app.module.ts — async config + global JWKS verification
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { AngkorGateModule } from "@angkorgate/nestjs";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AngkorGateModule.forRootAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseUrl: config.getOrThrow("ANGKORGATE_URL"),
        clientId: config.get("ANGKORGATE_CLIENT_ID"),
        clientSecret: config.get("ANGKORGATE_CLIENT_SECRET"),
        apiKey: config.get("ANGKORGATE_API_KEY"),
        webhookSecret: config.get("ANGKORGATE_WEBHOOK_SECRET"),
        useJwks: true,
      }),
    }),
  ],
})
export class AppModule {}`;

export const SDK_TABS: SdkTabItem[] = [
  {
    id: "sdk",
    packageName: "@angkorgate/sdk",
    framework: "Core TypeScript SDK",
    installCmd: "npm install @angkorgate/sdk",
    tagline:
      "Zero runtime dependencies. Works on Node.js, Bun, Deno, Edge runtimes, and browsers using Web fetch & crypto.subtle — now with client.tenants & forTenant() workspace scoping.",
    highlights: [
      "Multi-tenant forTenant(), X-Tenant-Id/Slug & client.tenants APIs",
      "Local RS*/PS*/ES* JWKS verification + 30s token cache",
      "M2M client_credentials, PKCE helpers, RBAC checks & webhooks",
    ],
    filename: "auth-client.ts",
    code: `import { AngkorGateClient, hasPermission, hasRole, resolveRbacMode } from "@angkorgate/sdk";

export const angkorgate = new AngkorGateClient({
  baseUrl: process.env.ANGKORGATE_URL ?? "http://localhost:8080",
  clientId: process.env.ANGKORGATE_CLIENT_ID,
  clientSecret: process.env.ANGKORGATE_CLIENT_SECRET,
  useJwks: true, // Local RS256 verification via /oidc/jwks
  issuer: "http://localhost:8080/oidc",
});

// 1. Verify incoming Bearer JWTs, opaque tokens, or x-api-key headers
const user = await angkorgate.verifyToken(bearerOrApiKey);
const isAuthorized =
  resolveRbacMode(user) === "CENTRALIZED"
    ? hasPermission(user, "clinic:patients:read")
    : hasRole(user, "DOCTOR");
if (!isAuthorized) {
  throw new Error("Insufficient permissions");
}

// 2. Query Users, Employees & RBAC Open API with x-api-key & sparse ?fields projection
const directory = await angkorgate.listUsers(process.env.ANGKORGATE_API_KEY!, {
  page: 1,
  limit: 20,
  fields: ["id", "email", "fullName", "roles", "isActive"],
});
const staff = await angkorgate.employees.list(process.env.ANGKORGATE_API_KEY!, {
  appCode: "my-hr-app",
  fields: ["id", "employeeCode", "fullName", "employmentType"],
});
const roles = await angkorgate.rbac.listRoles(process.env.ANGKORGATE_API_KEY!, "my-hr-app");
const perms = await angkorgate.rbac.listPermissions(process.env.ANGKORGATE_API_KEY!, "my-hr-app");

// 3. Acquire an M2M service token via client_credentials (M2M Service preset)
const { access_token } = await angkorgate.getClientCredentialsToken({
  scope: "openid roles",
});`,
  },
  {
    id: "nextjs",
    packageName: "@angkorgate/nextjs",
    framework: "Next.js App Router",
    installCmd: "npm install @angkorgate/nextjs",
    tagline:
      "Drop-in App Router provider & middleware with NEXT_PUBLIC_ANGKORGATE_* env config, local JWKS verification, and transparent refresh rotation.",
    highlights: [
      "NEXT_PUBLIC_ANGKORGATE_URL & NEXT_PUBLIC_ANGKORGATE_CLIENT_ID",
      "<AngkorGateProvider> + <OidcCallback /> + angkorgateMiddleware()",
      "auth(), currentUser(), requireAuth() & withAngkorGateAuth()",
    ],
    filename: "middleware.ts",
    code: `// .env.local: NEXT_PUBLIC_ANGKORGATE_URL, NEXT_PUBLIC_ANGKORGATE_CLIENT_ID
// app/layout.tsx wraps children with <AngkorGateProvider clientId=... baseUrl=... />
import { NextResponse } from "next/server";
import { angkorgateMiddleware } from "@angkorgate/nextjs/server";

export default angkorgateMiddleware({
  protectedRoutes: ["/*"],
  publicRoutes: ["/", "/login", "/callback"],
  loginPath: "/login",
  callbackPath: "/callback",
  afterSignInPath: "/dashboard",
  afterAuth(auth, req) {
    if (
      auth.isAuthenticated &&
      req.nextUrl.pathname.startsWith("/admin") &&
      !auth.hasRole("ADMIN")
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  },
});`,
  },
  {
    id: "react",
    packageName: "@angkorgate/react",
    framework: "React 18 / 19",
    installCmd: "npm install @angkorgate/react",
    tagline:
      "Full OIDC Authorization Code + PKCE provider (SPA / React preset), declarative RBAC components, and authenticated fetch hooks.",
    highlights: [
      "<AngkorGateProvider> validates nonce, iss, aud & exp",
      "<OidcCallback />, <SignedIn>, <SignedOut>, <Protect>, <UserButton>",
      "useAuth(), useUser(), useRequireAuth(), useAuthFetch()",
    ],
    filename: "App.tsx",
    code: `import {
  AngkorGateProvider,
  OidcCallback,
  Protect,
  SignedIn,
  SignedOut,
  SignInButton,
  UserButton,
} from "@angkorgate/react";

export function App() {
  return (
    <AngkorGateProvider
      clientId="my-app" // Registered in Console /apps with SPA / React preset
      baseUrl="http://localhost:8080"
      consoleUrl="http://localhost:4000"
      redirectUri="http://localhost:5173/callback"
    >
      {window.location.pathname === "/callback" && <OidcCallback />}
      <SignedOut>
        <SignInButton />
      </SignedOut>
      <SignedIn>
        <UserButton showRoles />
        <Protect allPermissions={["employee:read"]} fallback={<p>Denied</p>}>
          <ProtectedDashboard />
        </Protect>
      </SignedIn>
    </AngkorGateProvider>
  );
}`,
  },
  {
    id: "express",
    packageName: "@angkorgate/express",
    framework: "Express 4 / 5",
    installCmd: "npm install @angkorgate/express",
    tagline:
      "Ergonomic Express middleware for JWT/API-key verification, role/permission enforcement, and HMAC webhook handlers.",
    highlights: [
      "ag.auth attaches req.authUser from Bearer JWT or x-api-key",
      "requireRole(), requirePermission(), requireRoleOrPermission()",
      "ag.webhook() verifies X-AngkorGate-Signature on rawBody",
    ],
    filename: "server.ts",
    code: `import express from "express";
import { createAngkorGateExpress } from "@angkorgate/express";

const app = express();
app.use(express.json({
  verify: (req, _res, buf) => {
    (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
  },
}));

const ag = createAngkorGateExpress({
  baseUrl: "http://localhost:8080",
  useJwks: true,
  webhookSecret: process.env.ANGKORGATE_WEBHOOK_SECRET,
});

app.get("/me", ag.auth, (req, res) => res.json({ user: req.authUser }));
app.get("/admin", ag.auth, ag.requireRole("ADMIN"), (_req, res) => res.json({ ok: true }));
app.post("/webhooks/angkorgate", ag.webhook({
  onEvent: async (event, _req, res) => res.json({ received: event.event }),
}));`,
  },
  {
    id: "nestjs",
    packageName: "@angkorgate/nestjs",
    framework: "NestJS 10+",
    installCmd: "npm install @angkorgate/nestjs @angkorgate/sdk",
    tagline:
      "Idiomatic NestJS module with global/async config, Auth/RBAC/Webhook guards, decorators, and cached M2M AngkorGateService.",
    highlights: [
      "AngkorGateModule.forRootAsync() with JWKS, M2M & API key support",
      "AngkorGateAuthGuard + AngkorGateRolesGuard + PermissionsGuard",
      "@Public(), @Roles(), @RequirePermissions(), @CurrentAuthUser()",
    ],
    filename: "app.module.ts",
    code: `import { Controller, Get, Module, UseGuards } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import {
  AngkorGateAuthGuard,
  AngkorGateModule,
  AngkorGatePermissionsGuard,
  AngkorGateRolesGuard,
  CurrentAuthUser,
  RequirePermissions,
  Roles,
  type AngkorGateUser,
} from "@angkorgate/nestjs";

@Module({
  imports: [
    AngkorGateModule.forRootAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        baseUrl: config.getOrThrow("ANGKORGATE_URL"),
        clientId: config.get("ANGKORGATE_CLIENT_ID"),
        clientSecret: config.get("ANGKORGATE_CLIENT_SECRET"),
        useJwks: true,
      }),
    }),
  ],
})
export class AppModule {}

@Controller("records")
@UseGuards(AngkorGateAuthGuard, AngkorGateRolesGuard, AngkorGatePermissionsGuard)
export class RecordsController {
  @Get()
  @Roles("ADMIN", "DEVELOPER")
  @RequirePermissions("user:read")
  list(@CurrentAuthUser() user: AngkorGateUser) {
    return { actor: user.sub, roles: user.roles };
  }
}`,
  },
];

export const DEV_ACCOUNTS = [
  { role: "SUPER_ADMIN", email: "super-admin@angkorgate.local", access: "Full platform, RBAC & runtime config (17 perms)" },
  { role: "ADMIN", email: "admin@angkorgate.local", access: "Operational admin across apps, users & audit (17 perms)" },
  { role: "DEVELOPER", email: "developer@angkorgate.local", access: "Apps, OAuth/OIDC, API keys & read-only directory (10 perms)" },
  { role: "MANAGER", email: "manager@angkorgate.local", access: "Team oversight, staff/leave/attendance & audit (6 perms)" },
  { role: "HR", email: "hr@angkorgate.local", access: "Staff directory, schedules, attendance & leaves (4 perms)" },
  { role: "ACCOUNTING", email: "accounting@angkorgate.local", access: "Staff directory read & audit visibility (2 perms)" },
  { role: "RECEPTIONIST", email: "receptionist@angkorgate.local", access: "Front-desk staff directory read (1 perm)" },
  { role: "CUSTOMER", email: "customer@angkorgate.local", access: "Self-service /account portal only (0 admin perms)" },
];

export const API_ENVELOPE_SAMPLE = `{
  "success": true,
  "statusCode": 200,
  "message": "Resource retrieved successfully",
  "data": {
    "sub": "usr_019...",
    "email": "admin@angkorgate.local",
    "roles": ["ADMIN"]
  },
  "meta": {
    "timestamp": "2026-12-07T11:00:00.000Z",
    "path": "/auth/me",
    "requestId": "req_7f8b2a",
    "durationMs": 4
  }
}`;

export const ANGKORGATE_FAQS: FaqItem[] = [
  {
    q: "What is AngkorGate IAM, and how does it compare to Keycloak or Auth0?",
    a: "AngkorGate is an open-source, self-hosted multi-tenant IAM platform built on NestJS 12 (:8080) and Next.js 16 (:4000). Unlike Keycloak's JVM footprint or Auth0's per-MAU SaaS pricing, it starts in seconds with zero-config SQLite, isolated Tenant Workspaces (/tenants), RS256 OIDC 1.0, PKCE, RBAC, 5-minute Step-Up Sudo, and Scoped API Keys with zero MAU fees.",
  },
  {
    q: "Can I start with zero-config SQLite and scale to PostgreSQL and Redis in production?",
    a: "Yes. Running docker run --rm --pull always -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev (or npm run dev) boots Core, Console, and SQLite with automatic in-memory fallback. In v0.2.0+, production start also boots with zero environment variables: mount -v angkorgate_data:/data and complete Database (PostgreSQL or SQLite), Redis, Server URL, and Admin setup in the /setup wizard (persisted to /data/config.json and .angkorgate-secrets.env), or supply explicit env overrides for CI/CD (use --pull always or Compose pull_policy: always with :latest to avoid stale image caches).",
  },
  {
    q: "Are Passkeys and Magic Link / OTP enabled by default on fresh boot?",
    a: "No. On clean boots since v0.2.0, WEBAUTHN_ENABLED (Passkeys) and PASSWORDLESS_MAGIC_LINK_ENABLED, PASSWORDLESS_EMAIL_OTP_ENABLED, and PASSWORDLESS_SMS_OTP_ENABLED default to false so first login uses email/phone and password cleanly. Administrators can toggle them anytime in the redesigned Settings → Environment (/settings/environment) workspace with live status badges, cross-category search, ? tooltips, and a sticky unsaved-changes bar.",
  },
  {
    q: "How do the 5 Login Page Templates and Drag-and-Drop Customizer work?",
    a: "AngkorGate ships 5 switchable templates — minimal, split-editorial, glass-aurora, enterprise-bento, and terminal-cyber — persisted via branding.loginTemplate (GET/PATCH /system/branding) with precedence: template prop → ?template= query → branding.loginTemplate → NEXT_PUBLIC_LOGIN_TEMPLATE → \"minimal\" (plus a ?preview=1 floating switcher pill). In /settings/content/customizer, admins can drag-and-drop reorder 8 blocks (org-badge, brand-header, announcement, credentials-form, alternative-auth, oauth-providers, security-badges, legal-footer), customize accent colors, 6 background modes, card geometry, copy, and Desktop/Tablet/Mobile Light/Dark previews backed by per-template loginCustomization JSON.",
  },
  {
    q: "How does Live Dual-Bot Telegram Alerting work without .env edits or restarts?",
    a: "In Console under Settings → Environment & Providers → Telegram Alerts (/settings/environment), administrators configure two independent @BotFather bots live: Bot 1 (Login & Security Alert Bot) streams sign-in successes and failures across Password, MFA, Passkey, Magic Link, OTP, and OAuth; Bot 2 (System Changes Bot) streams Create, Update, and optional Delete/Revoke audit events with automatic sensitive-key scrubbing. All 11 TELEGRAM_* settings are stored in PostgreSQL/SQLite with AES-256-GCM encryption on bot tokens (gated behind 5-minute Step-Up Verification), support supergroup Forum Topic Thread IDs, and include per-bot Send Test Alert buttons (POST /system/runtime-config/test-telegram) — applying immediately with zero .env edits or redeploys.",
  },
  {
    q: "What changed in the Microsoft Entra Admin Center-inspired Console redesign?",
    a: "angkorgate-console adopts a Fluent 2 Neutral Slate + #0F6CBD Entra Blue (#4F9DFD in dark mode) design system with 0px sharp flat architecture (rounded-none, shadow-none, crisp 1px hairlines), a 48px sticky global shell with centered Cmd+K search, SiteBreadcrumbBar, 2px Entra Blue active sidebar rail, EntraPageHeader blades, and stacked accessible forms across Users, Apps, RBAC, OIDC Discovery, Content Customizer, and Live Environment Settings.",
  },
  {
    q: "How do I connect a Next.js, React, Express, or NestJS application to AngkorGate?",
    a: "Create a client in Console (/apps), open its /apps/[code] page to choose the matching OAuth 2.0 flow preset, configure exact Valid Redirect URIs, Post-Logout Redirect URIs, and CORS Web Origins, and wire the matching official package (@angkorgate/nextjs, @angkorgate/react, @angkorgate/express, @angkorgate/nestjs, or @angkorgate/sdk) with NEXT_PUBLIC_ANGKORGATE_* or ANGKORGATE_* environment variables.",
  },
  {
    q: "How do I restrict which accounts can sign in to specific applications (e.g. App A vs App B)?",
    a: "Open your client in Console (/apps/[code]) and turn on Require User Assignment (requireAppAssignment: true), then assign only authorized users in the Users tab (or via /users/[id]?tab=apps, User create/invite appCodes, or SDK client.apps.assignUser / setUserApps). Unassigned accounts are blocked at OIDC login, token-login, OAuth interaction callbacks, and prompt=none silent SSO with 403 APP_ACCESS_DENIED / access_denied.",
  },
  {
    q: "Can applications choose between App-Local roles and Centralized AngkorGate permissions?",
    a: "Yes. Starting in v0.6.1 (expanded in v0.6.2 with per-app Role scoping, Batch Matrix Builder, and JSON Import/Export), SUPER_ADMIN and DEVELOPER users can select App-Local Roles (APP_LOCAL) or Centralized Permissions (CENTRALIZED) per client in /apps/[code] → Settings. Both Roles and app:resource:action permissions isolate cleanly by appCode vs Platform Global defaults, support portable JSON export/import (/rbac/export, /rbac/import), and inject rbac_mode: \"CENTRALIZED\" plus user permissions into OIDC tokens and /oidc/me (readable via resolveRbacMode(user) and wildcard hasPermission(user, ...) in @angkorgate/sdk).",
  },
  {
    q: "When should I choose SPA / React vs Confidential Web vs M2M Service presets?",
    a: "Choose SPA / React (Confidential Client: OFF, Authorization Code: ON, Enforce PKCE S256: ON) for browser SPAs and client-side <AngkorGateProvider> that cannot protect a client_secret (uses token_endpoint_auth_method: none and /oidc/me for UserInfo); Confidential Web (Confidential Client: ON, Authorization Code: ON, Enforce PKCE S256: ON) for SSR/BFF servers exchanging codes via HTTP Basic auth with client_secret and reading /oidc/me; and M2M Service (Confidential Client: ON, Authorization Code: OFF, Service Accounts M2M: ON, Enforce PKCE S256: OFF) for backend workers calling POST /oidc/token with grant_type=client_credentials. For direct email/password auth against Core, use POST /auth/login rather than OIDC grant_type=password.",
  },
  {
    q: "What automated security testing and DevSecOps checks does AngkorGate run?",
    a: "Every AngkorGate Jenkins release pipeline executes a 5-tool open-source DevSecOps stack inside isolated Docker containers alongside 675 automated tests across 100 suites (422 Core Jest unit tests, 190 Console tests, 63 tests across all 5 @angkorgate/* SDKs, plus 168-check SQLite & live container smoke verification): Gitleaks secret scanning, Semgrep SAST (OWASP Top 10, TypeScript, Node.js, React), Trivy FS/Config dependency & Dockerfile auditing, Trivy Image CVE scanning + CycloneDX SBOM generation (sbom-angkorgate.cdx.json), live Nuclei / OWASP ZAP DAST probing against the booted container, and optional Cosign image digest signing. Through v0.8.6, AngkorGate includes Google Account-style /account portal navigation (v0.8.4), Step-Up Sudo + SSRF/DNS-rebinding hardening on runtime config & K8s Secret sync (v0.8.5), RBAC (roles & permissions) Open API support + Copy/Duplicate Role & Permission workflows (v0.8.6), Multi-Tenant Workspaces (/tenants & TenantSwitcher), strict tenant user isolation, granular API key allowedEndpoints filtering, redesigned Entra Console workspaces, and a clean MIT-licensed OSS layout (apps/core, apps/console).",
  },
  {
    q: "What is the difference between M2M client_credentials and Scoped API Keys (ag_live_)?",
    a: "M2M client_credentials exchanges a clientId and clientSecret at /oidc/token for short-lived RS256 OAuth JWTs verified locally by microservices via /oidc/jwks (useJwks: true). Scoped API Keys (x-api-key: ag_live_... or ag_test_...) are SHA-256 hashed machine keys built in dedicated /api-keys/new & /api-keys/[id]/edit flows for direct Core Open API access across Employees, Users, Roles (/rbac/roles*), and Permissions (/rbac/permissions*) with per-resource HTTP method matrices, granular allowedEndpoints route group filters, and PII field redaction.",
  },
];
