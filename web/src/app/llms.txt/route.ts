import {
  ANGKORGATE_DOCKER_TAG,
  ANGKORGATE_RELEASE_TAG,
  ANGKORGATE_RELEASE_URL,
  ANGKORGATE_SDK_VERSION,
  REPO_URL,
} from "@/lib/angkorgate-data";
import { DOCS_SITE_URL, getSiteUrl } from "@/lib/site-config";

export const dynamic = "force-static";

export function GET() {
  const siteUrl = getSiteUrl();

  const body = `# AngkorGate IAM (${ANGKORGATE_RELEASE_TAG})

> Open-source, self-hostable multi-tenant Identity & Access Management (IAM) gateway built with NestJS 12 (:8080) and Next.js 16 (:4000). Provides isolated Tenant Workspaces, OIDC 1.0, OAuth 2.0, PKCE, RS256 JWKS, RBAC, 5-minute Step-Up Sudo, Scoped API Keys, and official TypeScript SDKs.

## Key Facts (${ANGKORGATE_RELEASE_TAG})
- **Release**: [${ANGKORGATE_RELEASE_TAG}](${ANGKORGATE_RELEASE_URL}) • SDK \`v${ANGKORGATE_SDK_VERSION}\` • Docker \`ghcr.io/whospiko/angkorgate:${ANGKORGATE_DOCKER_TAG}\` (or \`:latest\`)
- **Multi-Tenant Workspaces & App Ownership Isolation (\`v0.8.0\`)**: Isolate applications, RBAC roles/permissions, users, API keys, webhooks, audit logs, and optional HR/ERP records per Workspace (\`/tenants\`, \`TenantSwitcher\`, \`X-Tenant-Id\` / \`angkorgate_tenant\`) with \`OWNER\`/\`ADMIN\`/\`DEVELOPER\`/\`MEMBER\` collaborator roles, strict tenant user visibility, workspace self-registration policy controls, and platform-admin route guards (\`enableErpHrModules\` toggles pure-SSO vs Staff/CRM mode).
- **Clean Default Boot**: Seeds 8 system roles and ONLY \`angkorgate-console\` by default (\`demo-app\` is opt-in via \`SEED_DEMO_APPS=true\`; \`clinic-app\` was removed).
- **Secure Auth Defaults**: Passkeys (\`WEBAUTHN_ENABLED\`) and Magic Link / OTP (\`PASSWORDLESS_MAGIC_LINK_ENABLED\`, \`PASSWORDLESS_EMAIL_OTP_ENABLED\`, \`PASSWORDLESS_SMS_OTP_ENABLED\`) default to \`false\` on fresh boot and are enabled on demand in Console \`Settings -> Environment\` (\`/settings/environment\`) across 7 categories (Email, SMS, Telegram Alerts, Passwordless, Passkeys, Sessions, System) covering 43 AES-256-GCM encrypted runtime settings.
- **Microsoft Entra Admin Center-Inspired Console UX/UI**: \`angkorgate-console\` uses a Fluent 2 Neutral Slate + Entra Blue (\`#0F6CBD\` light / \`#4F9DFD\` dark) palette with crisp \`0px\` sharp flat geometry (\`rounded-none\`, \`shadow-none\`, \`1px\` hairlines), \`48px\` global shell + breadcrumb bar + \`2px\` left active sidebar rail, \`EntraPageHeader\` blades, and stacked accessible forms across Users, Apps, RBAC, OIDC Discovery, Content Customizer, and Live Environment Settings.
- **Live Dual-Bot Telegram Alerting**: Configure two independent \`@BotFather\` bots live in \`Settings -> Environment -> Telegram Alerts\` with zero \`.env\` edits or restarts — **Bot 1 (Login & Security Alert Bot)** streams every sign-in success and failure across Password, MFA, Passkey, Magic Link, OTP, and OAuth; **Bot 2 (System Changes Bot)** streams Create, Update, and optional Delete/Revoke audit events with automatic sensitive-key scrubbing. Tokens are encrypted with AES-256-GCM (revealed only behind 5-minute Step-Up Verification), support supergroup Forum \`Topic Thread ID\`s, and include per-bot \`Send Test Alert\` buttons (\`POST /system/runtime-config/test-telegram\`). See [Telegram Alerts Guide](${DOCS_SITE_URL}/guides/telegram-alerts).
- **5 Login Templates & Drag-and-Drop Customizer**: Switch between \`minimal\`, \`split-editorial\`, \`glass-aurora\`, \`enterprise-bento\`, and \`terminal-cyber\` persisted via \`branding.loginTemplate\` (\`GET/PATCH /system/branding\`), with template precedence (\`template\` prop -> \`?template=\` query -> \`branding.loginTemplate\` -> \`NEXT_PUBLIC_LOGIN_TEMPLATE\` -> \`"minimal"\`), \`?preview=1\` floating switcher pill, and a WordPress-style Drag-and-Drop Customizer (\`/settings/content/customizer\`) backed by per-template \`loginCustomization\` JSON.
- **Per-App User Access Assignment & Users Directory Filtering (\`user_app_access\`)**: Enable \`Require User Assignment\` per client in Console \`/apps/[code]\` (or via \`requireAppAssignment\`) so only explicitly assigned users can sign in or complete silent SSO (\`403 APP_ACCESS_DENIED\` / \`access_denied\`). Managed in \`/apps/[code]?tab=users\`, \`/users/[id]?tab=apps\`, Console \`/users?app=...\` (Target Application bar + \`App Access\` column + \`GET /users?appCode=...\`), and \`@angkorgate/sdk\`.
- **Dual-Mode Per-App RBAC (\`APP_LOCAL\` vs \`CENTRALIZED\`), Role Scoping & JSON Import/Export**: \`SUPER_ADMIN\` and \`DEVELOPER\` can toggle \`rbacMode\` per client in \`/apps/[code]\`, isolate both **Roles** (\`roles.app_code\`) and \`app:resource:action\` **Permissions** per app vs Platform Global defaults, generate permissions via **Batch Matrix Builder** or **App Preset Seed**, import/export portable RBAC JSON bundles (\`GET /rbac/export\`, \`POST /rbac/import\`), and rely on automatic \`rbac_mode\` + \`permissions\` OIDC claims injection (\`resolveRbacMode()\`, \`getClientRbacMode()\`, wildcard \`hasPermission()\`).
- **Database Schema**: 47 TypeORM migrations (including \`AddLoginTemplateToSystemConfig\`, \`AddLoginCustomizationToSystemConfig\`, \`AddUserAppAccess\`, \`AddAppRbacModeAndAppPermissions\`, \`AddAppCodeToRoles\`, \`AddRegistrationConfigAndUserFullName\`, \`AddAppCodeToHrEntities\`, and \`AddMultiTenantAndAppOwnership\`).
- **Multi-Tenant, Self-Registration, Cute Avatars & App-Scoped HR (\`v0.6.4\`–\`v0.8.0\`)**: Multi-Tenant Workspaces (\`/tenants\`, \`TenantSwitcher\`) with zero cross-tenant user leakage, hosted self-registration (\`/register?app=<appCode>\` & \`screen_hint=signup\`), email verification (\`/verify-email\`), workspace + per-app default roles (\`autoAssignOnRegister\`), deterministic cute SVG default profile avatars (\`/auth/avatars/cute/:seed\`, \`picture\` OIDC claim), and per-app \`appCode\` isolation across Staff Directory, Departments, Job Titles, Public Holidays, Leave Queue, Team Roster, Org Chart, and Attendance Policies (\`?appCode=...\`, \`user_app_access\` sync, and \`hr:employee\` \`appCode\` claim).
- **OSS Monorepo Layout (\`v0.6.5+\`)**: Clean open-source workspace under \`apps/core\` and \`apps/console\` with root \`LICENSE\` (MIT), \`SECURITY.md\`, \`CHANGELOG.md\`, and \`docker-compose.example.yml\`.
- **Docker Modes & Kubernetes Secret Linking**: \`start-dev\` boots zero-config SQLite + \`admin@angkorgate.local\` / \`admin1234\`; production \`start\` now boots with zero env vars into \`/setup\` (PostgreSQL 16 or SQLite, Redis 7 or In-Memory with live Test Connection, optional **Kubernetes Secret Link** via K8s API RBAC, \`/etc/secrets\` mount, or Pod \`envFrom\`, Server URL, Root Admin), auto-persists 64-hex secrets in \`/data/.angkorgate-secrets.env\` and AES-256-GCM config in \`/data/config.json\`, re-hydrates linked K8s secrets on boot + supports live **Sync Now** in \`Settings -> Environment -> System\`, auto-detects \`COOKIE_SECURE\` (\`AG_COOKIE_SECURE_AUTO\`), sets \`CREATE_DEV_ADMIN=false\`, and supports explicit env overrides + persistent \`/data\` and \`/app/angkorgate-core/uploads\` volumes.
- **Reverse Proxy Hop Counts (\`TRUST_PROXY\`)**: \`TRUST_PROXY=1\` for internal container Nginx (:8080 -> Core :8081 / Console :4000) only; \`TRUST_PROXY=2\` for VPS Nginx or K3s Traefik + internal Nginx; \`TRUST_PROXY=3\` when fronted by Cloudflare Orange Cloud + VPS Nginx or K3s Traefik + internal Nginx.
- **Verified DevSecOps & Test Assurance**: Every Jenkins release pipeline runs Gitleaks secret scanning, Semgrep SAST (\`p/owasp-top-ten\`, \`p/typescript\`, \`p/nodejs\`, \`p/react\`), Trivy FS/Config + Image CVE scans with CycloneDX SBOM generation (\`sbom-angkorgate.cdx.json\`), live Nuclei / OWASP ZAP DAST against the booted container, optional Cosign image signing, and 629 automated tests across 91 suites (401 Core Jest, 166 Console, 62 across 5 \`@angkorgate/*\` SDKs) plus \`smoke:sqlite\` (152 checks). See [Security Testing & DevSecOps](${DOCS_SITE_URL}/architecture/security-and-testing/).
- **3 OAuth 2.0 Flow Presets**: \`SPA / React\` (Public + PKCE S256 for browser SPAs where secrets cannot be stored), \`Confidential Web\` (SSR/BFF + \`client_secret\` + PKCE S256 for server-side token exchange), and \`M2M Service\` (\`client_credentials\` via HTTP Basic auth at \`POST /oidc/token\` for backend services). UserInfo is served at \`ALL /oidc/me\` (not \`/oidc/userinfo\`), and direct email/password login uses Core \`POST /auth/login\` (not OIDC \`grant_type=password\`).

## Web & Documentation Index
- [Overview & Interactive Tour](${siteUrl}/): Architecture, Console Gallery, 4-Step Connect Your App flow, SDK snippets, Security Testing assurance, comparison table, Deployment Playbook, and FAQ.
- [Multi-Tenant Workspaces & Isolation](${DOCS_SITE_URL}/guides/multi-tenant-workspaces/): Isolated Tenant Workspaces, \`OWNER\`/\`ADMIN\`/\`DEVELOPER\`/\`MEMBER\` delegation, \`X-Tenant-Id\` context switching, user visibility isolation, and workspace registration controls.
- [Security Testing & DevSecOps](${DOCS_SITE_URL}/architecture/security-and-testing/): 5-tool DevSecOps pipeline, CycloneDX SBOM, Cosign verification, 629 automated tests, and AES-256-GCM / Step-Up runtime hardening.
- [AI Coding Agent Integration Playbooks](${DOCS_SITE_URL}/guides/ai-agent-integration/): Single-file \`.md\` playbooks you can pass directly to Cursor, Claude Code, Copilot, or Antigravity: [Next.js](/ai/nextjs.md), [React](/ai/react.md), [Express](/ai/express.md), [NestJS](/ai/nestjs.md), [Core SDK](/ai/sdk.md).
- [Developer Documentation Hub](${siteUrl}/docs): Quickstart commands, Dev Accounts, Connect Your Application (3 presets, CORS/Redirect URIs, Next.js & NestJS wiring), Production Docker, and Kubernetes.
- [Full Technical Dossier (llms-full.txt)](${siteUrl}/llms-full.txt): Complete Markdown reference including presets, code snippets, env vars, SDKs, and FAQ.
- [M-Press Documentation Portal](${DOCS_SITE_URL}): Dedicated documentation site including [OAuth Client Types Guide](${DOCS_SITE_URL}/guides/oauth-client-types/), [Connect Your App Guide](${DOCS_SITE_URL}/guides/connect-your-app/), [VPS Hosting Guide](${DOCS_SITE_URL}/installation/vps-hosting/), [Kubernetes Guide](${DOCS_SITE_URL}/installation/kubernetes/), and [Kubernetes on VPS (K3s + Traefik) Guide](${DOCS_SITE_URL}/installation/kubernetes-vps/).
- [VPS Hosting (Docker + Nginx + Cloudflare)](${DOCS_SITE_URL}/installation/vps-hosting/): Single-node Ubuntu/Debian VPS guide running unified \`ghcr.io/whospiko/angkorgate:latest start\` on \`127.0.0.1:8080\`, UFW firewall, host Nginx (\`websocket-map.conf\`, remove \`sites-enabled/default\`, \`http2 on;\`, HTTP-first before \`certbot --nginx\`), Cloudflare Full (Strict) SSL (never Flexible), \`curl --resolve :443:127.0.0.1\` verification, \`/setup\` wizard, and \`TRUST_PROXY=2|3\`.
- [Kubernetes on VPS (K3s + Traefik + Cloudflare)](${DOCS_SITE_URL}/installation/kubernetes-vps/): Single-node K3s UAT (\`SQLite\` + \`/data\` PVC), zero-env \`/setup\` PostgreSQL (\`replicas: 1\` + \`/data\` PVC with zero \`DB_*\` env vars), OR multi-replica stateless HA (\`angkorgate-migrate\` Job, \`AG_SKIP_MIGRATIONS=true\`, shared \`OIDC_PRIVATE_KEY\` Secret) behind K3s Traefik (\`forwardedHeaders\`, \`cert-manager\` DNS-01 / Origin CA) and Cloudflare Full (Strict) with \`TRUST_PROXY=2|3\`.
- [GitHub Repository](${REPO_URL}): Source code, Core, Console, examples, and TypeScript SDK monorepo.

## Official TypeScript Packages (v${ANGKORGATE_SDK_VERSION})
- \`@angkorgate/sdk\`: Zero-dependency client with local JWKS verification (\`useJwks: true\`), M2M \`client_credentials\`, RFC 7662 introspection, PKCE helpers, and HMAC webhooks.
- \`@angkorgate/nextjs\`: App Router \`<AngkorGateProvider>\`, \`<OidcCallback />\`, \`angkorgateMiddleware()\`, and Server Component helpers (\`auth()\`, \`currentUser()\`, \`requireAuth()\`).
- \`@angkorgate/react\`: React 18/19 Authorization Code + PKCE provider, \`<Protect>\`, \`<UserButton>\`, and \`useAuthFetch()\`.
- \`@angkorgate/express\`: Express 4/5 Bearer JWT / \`x-api-key\` middleware, RBAC guards, and raw-body webhook verifier.
- \`@angkorgate/nestjs\`: \`AngkorGateModule.forRootAsync()\`, \`AngkorGateAuthGuard\`, \`AngkorGateRolesGuard\`, \`AngkorGatePermissionsGuard\`, and \`AngkorGateService\`.
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
