import {
  ANGKORGATE_DOCKER_TAG,
  ANGKORGATE_FAQS,
  ANGKORGATE_RELEASE_TAG,
  ANGKORGATE_RELEASE_UPDATED_AT,
  ANGKORGATE_RELEASE_URL,
  ANGKORGATE_SDK_VERSION,
  ANGKORGATE_VERSION,
  COMPARISON_ROWS,
  CONNECT_APP_STEPS,
  DEV_ACCOUNTS,
  DOCKER_PERSISTENT_COMMANDS,
  DOCKER_PROD_COMMANDS,
  DOCKER_PROD_K8S_SNIPPET,
  VPS_HOST_NGINX_SNIPPET,
  DOCKER_QUICKSTART_COMMANDS,
  FEATURE_HIGHLIGHTS,
  NESTJS_APP_ENV_SNIPPET,
  NESTJS_APP_WIRING_SNIPPET,
  NEXTJS_APP_ENV_SNIPPET,
  NEXTJS_APP_WIRING_SNIPPET,
  OAUTH_ENDPOINT_NOTES,
  OAUTH_FLOW_PRESETS,
  QUICKSTART_COMMANDS,
  REPO_URL,
  SDK_TABS,
  SECURITY_PIPELINE_GATES,
  SECURITY_RUNTIME_CONTROLS,
  VERIFICATION_SUITES,
} from "@/lib/angkorgate-data";
import { DOCS_SITE_URL, getSiteUrl } from "@/lib/site-config";

export const dynamic = "force-static";

export function GET() {
  const siteUrl = getSiteUrl();

  const presetsTable = [
    "| Preset | Confidential Client | Authorization Code | Direct Access Grants | Service Accounts (M2M) | Enforce PKCE (S256) | Credentials & Use Case |",
    "| :--- | :---: | :---: | :---: | :---: | :---: | :--- |",
    ...OAUTH_FLOW_PRESETS.map(
      (p) =>
        `| ${p.name} | ${p.confidentialClient ? "ON" : "OFF"} | ${p.authorizationCode ? "ON" : "OFF"} | ${p.directAccessGrants ? "ON" : "OFF"} | ${p.serviceAccountsM2m ? "ON" : "OFF"} | ${p.enforcePkce ? "ON" : "OFF"} | ${p.useCase} (${p.credentials}) |`
    ),
  ].join("\n");

  const devAccountsTable = [
    "| Role | Email | Capabilities |",
    "| :--- | :--- | :--- |",
    ...DEV_ACCOUNTS.map((a) => `| ${a.role} | \`${a.email}\` | ${a.access} |`),
  ].join("\n");

  const comparisonTable = [
    "| Capability | AngkorGate IAM | Keycloak | Managed SaaS (Auth0/Clerk) | DIY Auth |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...COMPARISON_ROWS.map(
      (r) => `| ${r.capability} | ${r.angkorgate} | ${r.keycloak} | ${r.saas} | ${r.diy} |`
    ),
  ].join("\n");

  const featuresMd = FEATURE_HIGHLIGHTS.map(
    (f) =>
      `### ${f.title} (${f.badge})\n${f.description}\n${f.bullets.map((b) => `- ${b}`).join("\n")}`
  ).join("\n\n");

  const stepsMd = CONNECT_APP_STEPS.map(
    (s) => `${Number(s.step)}. **${s.title}** (${s.summary}) — ${s.detail}`
  ).join("\n");

  const sdksMd = SDK_TABS.map(
    (sdk) =>
      `### \`${sdk.packageName}\` (${sdk.framework})\n${sdk.tagline}\n\nInstall: \`${sdk.installCmd}\`\n\n${sdk.highlights.map((h) => `- ${h}`).join("\n")}\n\n\`\`\`ts\n// ${sdk.filename}\n${sdk.code}\n\`\`\``
  ).join("\n\n");

  const clientTypesGuidanceMd = OAUTH_FLOW_PRESETS.map(
    (p) =>
      `- **${p.name}** (\`${p.clientKind}\` — Confidential Client: ${p.confidentialClient ? "ON" : "OFF"}, Authorization Code: ${p.authorizationCode ? "ON" : "OFF"}, Direct Access Grants: ${p.directAccessGrants ? "ON" : "OFF"}, Service Accounts M2M: ${p.serviceAccountsM2m ? "ON" : "OFF"}, Enforce PKCE S256: ${p.enforcePkce ? "ON" : "OFF"}): ${p.whenToUse} Flow: ${p.howItWorks} Endpoints: \`${p.endpointSummary}\`. SDK: ${p.sdkSummary}.`
  ).join("\n");

  const endpointNotesMd = OAUTH_ENDPOINT_NOTES.map(
    (n) => `- **${n.label}** (\`${n.endpoint}\`): ${n.note}`
  ).join("\n");

  const faqsMd = ANGKORGATE_FAQS.map((f) => `### ${f.q}\n${f.a}`).join("\n\n");

  const securityGatesMd = SECURITY_PIPELINE_GATES.map(
    (g) => `${Number(g.step)}. **${g.stage} (\`${g.tool}\`)** [${g.badge}] — ${g.summary} Evidence: \`${g.evidence}\``
  ).join("\n");

  const suitesMd = VERIFICATION_SUITES.map(
    (s) => `- **${s.target}**: ${s.suites} (${s.tests}) — ${s.scope}`
  ).join("\n");

  const controlsMd = SECURITY_RUNTIME_CONTROLS.map(
    (c) => `- **${c.title}** (\`${c.mechanism}\`): ${c.description}`
  ).join("\n");

  const body = `# AngkorGate IAM — Complete Technical Dossier (${ANGKORGATE_RELEASE_TAG})

- **Version**: \`${ANGKORGATE_VERSION}\` (Release: ${ANGKORGATE_RELEASE_URL}, Updated: ${ANGKORGATE_RELEASE_UPDATED_AT})
- **SDK Version**: \`v${ANGKORGATE_SDK_VERSION}\`
- **Docker Image**: \`ghcr.io/whospiko/angkorgate:${ANGKORGATE_DOCKER_TAG}\` / \`ghcr.io/whospiko/angkorgate:latest\`
- **Web Portal**: ${siteUrl}/
- **Docs Hub**: ${siteUrl}/docs
- **M-Press Docs**: ${DOCS_SITE_URL}
- **VPS Hosting Guide (Docker + Nginx + Cloudflare)**: ${DOCS_SITE_URL}/installation/vps-hosting/
- **Kubernetes on VPS (K3s + Traefik + Cloudflare)**: ${DOCS_SITE_URL}/installation/kubernetes-vps/
- **Kubernetes Guide**: ${DOCS_SITE_URL}/installation/kubernetes/
- **OAuth Client Types Guide**: ${DOCS_SITE_URL}/guides/oauth-client-types/
- **Connect Your App Guide**: ${DOCS_SITE_URL}/guides/connect-your-app/
- **Dual-Bot Live Telegram Alerts Guide**: ${DOCS_SITE_URL}/guides/telegram-alerts
- **Security Testing & DevSecOps Guide**: ${DOCS_SITE_URL}/architecture/security-and-testing/
- **Repository**: ${REPO_URL}

---

## 1. Platform Overview & Defaults (${ANGKORGATE_RELEASE_TAG})

AngkorGate IAM is an open-source, self-hostable multi-tenant Identity & Access Management platform combining a **NestJS 12 Core API (:8080)** and **Next.js 16 Console & Self-Service Account Portal (:4000)**.

Important \`${ANGKORGATE_RELEASE_TAG}\` defaults & capabilities:
- **Multi-Tenant Workspaces & Delegated Ownership (\`v0.8.0\`)**: Isolate applications, RBAC roles/permissions, users, API keys, webhooks, audit logs, and optional HR/ERP resources across independent Workspaces (\`/tenants\`, \`TenantSwitcher\`, \`X-Tenant-Id\` / \`angkorgate_tenant\`) with \`OWNER\`, \`ADMIN\`, \`DEVELOPER\`, and \`MEMBER\` roles, strict workspace user isolation, workspace-level self-registration policy controls, and server-side platform-admin route guards (\`/oauth-providers\`, \`/settings/*\`, \`/system/*\`).
- **Seeded Clients**: Clean boot seeds all 8 system roles and ONLY \`angkorgate-console\` by default. \`demo-app\` is opt-in via \`SEED_DEMO_APPS=true\`. (\`clinic-app\` was removed.)
- **Authentication Defaults & Environment Control Plane**: Passkeys (\`WEBAUTHN_ENABLED\`) and Magic Link / OTP (\`PASSWORDLESS_MAGIC_LINK_ENABLED\`, \`PASSWORDLESS_EMAIL_OTP_ENABLED\`, \`PASSWORDLESS_SMS_OTP_ENABLED\`) default to \`false\` on fresh boot. Enable and configure 43 AES-256-GCM runtime settings across 7 categories (Email, SMS, Telegram Alerts, Passwordless, Passkeys, Sessions, System) in \`Settings -> Environment\` (\`/settings/environment\`) featuring a vertical category rail + mobile pill tabs with live status badges, cross-category search, \`?\` info tooltips, conditional provider panels, live TTL duration pills, and a sticky unsaved-changes bar.
- **Microsoft Entra Admin Center-Inspired Console UX/UI (\`v0.8.2\`)**: \`angkorgate-console\` adopts a Fluent 2 Neutral Slate + Entra Blue (\`#0F6CBD\` light / \`#4F9DFD\` dark) palette with \`0px\` sharp flat architecture (\`rounded-none\`, \`shadow-none\`, crisp \`1px\` \`border-border\` hairlines), \`48px\` sticky top shell with centered \`Cmd+K\` search, \`SiteBreadcrumbBar\`, \`EntraPageHeader\` blades, modular vertical rails on App Detail (\`/apps/[code]\`) and Organization & Staff (\`/employees\`), unified filter/table cards on Users (\`/users\`), and a full-width RBAC workspace (\`/rbac\`) with action/resource filters.
- **Live Dual-Bot Telegram Alerting**: Configure two independent \`@BotFather\` bots live in \`Settings -> Environment -> Telegram Alerts\` with zero \`.env\` edits or server restarts (11 \`TELEGRAM_*\` keys). **Bot 1 (Login & Security Alert Bot)** streams login successes and failures across Password, MFA, Passkey, Magic Link, OTP, and OAuth. **Bot 2 (System Changes Bot)** streams Create, Update, and optional Delete/Revoke audit events via \`AuditService\` with automatic sensitive-key scrubbing. Bot tokens are encrypted with AES-256-GCM at rest, revealed only behind 5-minute Step-Up Verification, support optional supergroup Forum \`Topic Thread ID\`s (\`message_thread_id\`), and include per-bot \`Send Test Alert\` buttons (\`POST /system/runtime-config/test-telegram\`). Full setup guide: ${DOCS_SITE_URL}/guides/telegram-alerts.
- **5 Switchable Login Page Templates**: \`minimal\`, \`split-editorial\`, \`glass-aurora\`, \`enterprise-bento\`, and \`terminal-cyber\` persisted via \`branding.loginTemplate\` (\`GET/PATCH /system/branding\`). Resolution precedence: \`template\` prop -> \`?template=\` query -> \`branding.loginTemplate\` -> \`NEXT_PUBLIC_LOGIN_TEMPLATE\` -> \`"minimal"\`, plus a \`?preview=1\` floating template & theme switcher pill.
- **WordPress-Style Drag-and-Drop Login Customizer (\`/settings/content/customizer\`)**: Backed by per-template \`loginCustomization\` JSON on \`SystemConfig\`. Supports live canvas or inspector drag-and-drop block reordering (\`org-badge\`, \`brand-header\`, \`announcement\`, \`credentials-form\`, \`alternative-auth\`, \`oauth-providers\`, \`security-badges\`, \`legal-footer\`), per-template style controls (accent color presets/hex, background mode \`default|aurora|grid|dots|gradient|solid\`, card radius/shadow/width/blur, button style \`solid|gradient|outline\`), copy overrides, split direction & showcase tile ordering, and Desktop/Tablet/Mobile + Light/Dark preview.
- **Per-App Access, RBAC Copy/Duplicate & Open API Parity**: Toggle \`requireAppAssignment\` (\`user_app_access\`) for client login/SSO isolation, filter Console \`/users\` (\`/users?app=...\`) & \`GET /users?appCode=...\` across Global / Unassigned vs assigned apps, isolate both Roles (\`roles.app_code\`) and \`app:resource:action\` Permissions by app, clone permissions across apps or roles in \`CreatePermissionDialog\` (\`Copy / Clone\`), duplicate roles/permissions in 1 click, import/export JSON bundles (\`/rbac/export\`, \`/rbac/import\`), and expose all 4 resources (**Employees**, **Users**, **Roles**, **Permissions**) through scoped API keys & \`?fields=\` projection.
- **Google Account-Style \`/account\` Portal & Step-Up Runtime Hardening (\`v0.8.4\`–\`v0.8.5\`)**: Responsive two-column \`/account\` portal with \`⌘K\` interactive search, grouped editors, and TOTP 2FA lifecycle; plus 5-minute Step-Up Sudo + \`@Throttle\` on \`/system/runtime-config\`, Kubernetes Secret sync, cache purges, and outbound tests, fail-closed prod encryption key validation, sanitized before/after audit diffs, and shared SSRF / DNS-rebinding guards (\`url-security.util.ts\`).
- **Self-Registration, Verification, Cute Avatars & App-Scoped HR**: App-scoped hosted registration (\`/register?app=<appCode>\` & OIDC \`screen_hint=signup\`), email verification (\`/verify-email\`), per-app default roles (\`autoAssignOnRegister\`) with global fallback in Console \`/apps/[code]\` Section 4 & \`/settings/content\`, deterministic cute SVG default profile avatars (\`/auth/avatars/cute/:seed\`, exposed via \`picture\` OIDC claim), and per-app \`appCode\` scoping across HR & Organization Portal (\`/employees\`, \`/attendance\`, \`?appCode=...\`, automatic \`user_app_access\` sync, and \`hr:employee\` \`appCode\` claim).
- **OSS Monorepo Layout**: Applications live cleanly under \`apps/core\` and \`apps/console\` alongside \`packages/*\`, \`examples/*\`, root \`LICENSE\` (MIT), \`SECURITY.md\`, \`CHANGELOG.md\`, and \`docker-compose.example.yml\`.
- **Database Migrations**: 48 TypeORM migrations (including \`AddLoginTemplateToSystemConfig\`, \`AddLoginCustomizationToSystemConfig\`, \`AddUserAppAccess\`, \`AddAppRbacModeAndAppPermissions\`, \`AddAppCodeToRoles\`, \`AddRegistrationConfigAndUserFullName\`, \`AddAppCodeToHrEntities\`, \`AddMultiTenantAndAppOwnership\`, and \`AddApiKeyAllowedEndpoints\`).
- **Production vs Dev Mode & Kubernetes Secret Linking**: \`start-dev\` boots zero-config SQLite with \`admin@angkorgate.local\` / \`admin1234\`. Production \`start\` boots with zero env vars into \`/setup\` (Database: PostgreSQL 16 or SQLite, Cache: Redis 7 or In-Memory with live Test Connection, optional **Kubernetes Secret Link** via \`k8s_api\` RBAC \`get\`, \`/etc/secrets\` volumeMount, or \`envFrom\` + live **Sync Now** in \`/settings/environment\`, Server URL, Root Admin), auto-persists secrets in \`/data/.angkorgate-secrets.env\` (\`0600\`) and AES-256-GCM config in \`/data/config.json\`, sets \`CREATE_DEV_ADMIN=false\`, auto-detects \`COOKIE_SECURE\` (\`AG_COOKIE_SECURE_AUTO\`), and honors explicit env overrides when supplied.

---

## 2. Quickstart, Docker Production & Kubernetes

### Docker Quickstart (\`start-dev\`)
\`\`\`bash
${DOCKER_QUICKSTART_COMMANDS}
\`\`\`

### Persistent Docker Dev
\`\`\`bash
${DOCKER_PERSISTENT_COMMANDS}
\`\`\`

### Local Source Quickstart (SQLite)
\`\`\`bash
${QUICKSTART_COMMANDS}
\`\`\`

### Production on Docker (\`start\`)
\`\`\`bash
${DOCKER_PROD_COMMANDS}
\`\`\`

### Kubernetes Multi-Replica (stateless \`replicas >= 2\`)
\`\`\`env
${DOCKER_PROD_K8S_SNIPPET}
\`\`\`

### VPS Hosting (Docker + Nginx + Cloudflare Full Strict SSL)
- **Guide**: [VPS Hosting Guide](${DOCS_SITE_URL}/installation/vps-hosting/)
- **Architecture**: Single-node Ubuntu/Debian VPS running unified \`ghcr.io/whospiko/angkorgate:latest start\` bound to \`127.0.0.1:8080\` (internal Nginx -> Core \`:8081\` + Console \`:4000\`), UFW allowing \`22/tcp\`, \`80/tcp\`, \`443/tcp\`, host Nginx reverse proxy to \`http://127.0.0.1:8080\`, and Cloudflare Full (Strict) SSL / Let's Encrypt or Origin CA with persistent \`/data\` and \`/app/angkorgate-core/uploads\` volumes and \`/setup\` wizard onboarding.
- **Verified Host Nginx Rules**: Define \`$connection_upgrade\` in \`/etc/nginx/conf.d/websocket-map.conf\`, remove \`/etc/nginx/sites-enabled/default\`, start HTTP-only before \`certbot --nginx\` (never reference missing \`origin.pem\`), use modern \`http2 on;\` in \`:443\` with **no** \`return 301\` inside \`:443\`, set Cloudflare SSL/TLS to **Full (Strict)** (never Flexible), and verify with \`curl -I --resolve <domain>:443:127.0.0.1 https://<domain>\`.

\`\`\`nginx
${VPS_HOST_NGINX_SNIPPET}
\`\`\`

### Kubernetes on VPS (K3s + Traefik + Cloudflare DNS)
- **Guide**: [Kubernetes on VPS (K3s + Traefik) Guide](${DOCS_SITE_URL}/installation/kubernetes-vps/) & [Repository K8s + Cloudflare Guide](https://github.com/whospiko/angkorgate/blob/main/docs/kubernetes-cloudflare.md)
- **UAT Environment (\`SQLite\` + \`/data\` PVC)**: Single-pod \`angkorgate-uat\` Deployment (\`replicas: 1\`, \`strategy: Recreate\`, \`2Gi\` \`local-path\` PVC at \`/data\`) running SQLite (\`/data/angkorgate.sqlite\`) + In-Memory cache behind Cloudflare Full (Strict) and \`cert-manager\` DNS-01 (\`TRUST_PROXY=3\`, \`COOKIE_SECURE=true\`).
- **Zero-Env \`/setup\` Mode (Single-Node K3s PostgreSQL, \`replicas: 1\` + \`/data\` PVC)**: Mount a \`local-path\` PVC at \`/data\` and omit \`DB_*\`, \`REDIS_*\`, \`JWT_*\`, \`OIDC_PRIVATE_KEY\`, and migration Jobs — connect PostgreSQL (\`postgres.angkorgate.svc.cluster.local:5432\`) or SQLite + Redis visually at \`/setup\` (persisted in \`/data/config.json\` & \`/data/.angkorgate-secrets.env\`).
- **Multi-Replica HA (\`replicas >= 2\`)**: Single- or multi-VPS K3s cluster using built-in Traefik (\`forwardedHeaders.trustedIPs\`, \`Ingress\`/\`IngressRoute\`, \`cert-manager\` or Cloudflare Origin Cert Secret) routing to \`Service :8080\`, backed by PostgreSQL 16 + Redis 7, a dedicated \`angkorgate-migrate\` Job, and stateless \`Deployment\` pods (\`AG_SKIP_MIGRATIONS=true\`, shared \`OIDC_PRIVATE_KEY\` Secret).

### Reverse Proxy Hop Counts (\`TRUST_PROXY\`)
- \`TRUST_PROXY=1\`: Internal container Nginx only (direct container access or \`start-dev\`).
- \`TRUST_PROXY=2\`: VPS Nginx + internal container Nginx, or K3s Traefik + internal container Nginx (direct DNS without Cloudflare proxy).
- \`TRUST_PROXY=3\`: Cloudflare (Orange Cloud) + VPS Nginx or K3s Traefik + internal container Nginx.

---

## 3. Default Dev Accounts (SQLite \`start-dev\`, Password: \`admin1234\`)

${devAccountsTable}

---

## 4. Connect Your Application (4-Step Guide & OAuth 2.0 Flow Presets)

${stepsMd}

### OAuth 2.0 & Security Flow Presets (Console \`/apps\` → Section 3)

${presetsTable}

### When to Use Which Client Type (SPA vs Confidential Web vs M2M Service)

See full guide: [OAuth Client Types Guide](${DOCS_SITE_URL}/guides/oauth-client-types/)

${clientTypesGuidanceMd}

### OIDC Endpoints & Grant Notes (\`/oidc/me\` & \`POST /auth/login\` vs \`client_credentials\`)

${endpointNotesMd}
- **Discovery & JWKS**: \`GET /oidc/.well-known/openid-configuration\` (root \`/.well-known/openid-configuration\` redirects here) and \`GET /oidc/jwks\` (RS256).
- **Introspection & Revocation**: \`POST /oidc/introspect\` (RFC 7662) and \`POST /oidc/revoke\` (RFC 7009).

### Redirect URIs, Post-Logout, Web Origins & Scopes
- **Valid Redirect URIs**: Exact callback URLs (e.g., \`http://localhost:3000/callback\`, \`https://app.example.com/callback\`) — avoid wildcards in production.
- **Post-Logout Redirect URIs**: Allowed return URLs for RP-Initiated Logout (\`/oidc/session/end\`).
- **Web Origins (CORS)**: Required for browser SPAs (\`http://localhost:5173\`, \`https://app.example.com\`) so PKCE \`POST /oidc/token\` passes CORS preflight.
- **Scopes**: Default \`openid profile email roles offline_access\`; optional \`permissions\`, \`hr:employee\`.

### API Keys (\`x-api-key\`) vs M2M \`client_credentials\`
- Keep browser SPA clients (\`SPA / React\`) strictly separate from backend M2M clients (\`M2M Service\`). Never expose \`client_secret\` or \`ag_live_\` keys in browser code.
- **M2M \`client_credentials\`**: Exchanges \`clientId\` + \`clientSecret\` at \`/oidc/token\` for RS256 OAuth JWTs verified locally via \`/oidc/jwks\` (\`useJwks: true\`).
- **Scoped API Keys (\`x-api-key: ag_live_...\`)**: SHA-256 hashed machine keys built in dedicated Console \`/api-keys/new\` & \`/api-keys/[id]/edit\` flows for direct Core Users (\`/users*\`) and Employees (\`/employees*\`, all 12 HR controllers via \`@ApiSecurity('apiKeyAuth')\`, \`GET /employees/by-code/:code\`) Open API access with HTTP method matrices, granular \`allowedEndpoints\` route group filtering (via \`GET /admin/api-keys/resources\`), and PII field redaction (\`?fields=...\`).

### Next.js Starter (\`@angkorgate/nextjs\`)
\`\`\`env
${NEXTJS_APP_ENV_SNIPPET}
\`\`\`

\`\`\`tsx
${NEXTJS_APP_WIRING_SNIPPET}
\`\`\`

### NestJS Starter (\`@angkorgate/nestjs\`)
\`\`\`env
${NESTJS_APP_ENV_SNIPPET}
\`\`\`

\`\`\`ts
${NESTJS_APP_WIRING_SNIPPET}
\`\`\`

---

## 5. Official TypeScript SDKs (v${ANGKORGATE_SDK_VERSION}) & AI Agent Playbooks (\`.md\`)

AI coding agent playbooks (pass raw \`.md\` URL directly to your coding agent):
- Next.js (\`@angkorgate/nextjs\`): ${siteUrl}/ai/nextjs.md
- React (\`@angkorgate/react\`): ${siteUrl}/ai/react.md
- Express (\`@angkorgate/express\`): ${siteUrl}/ai/express.md
- NestJS (\`@angkorgate/nestjs\`): ${siteUrl}/ai/nestjs.md
- Core SDK (\`@angkorgate/sdk\`): ${siteUrl}/ai/sdk.md

${sdksMd}

---

## 6. Core Capabilities & Comparison

${featuresMd}

### Platform Comparison

${comparisonTable}

### Verified Security Testing & DevSecOps Pipeline

${securityGatesMd}

#### Automated Test Suites & Runtime Smoke
${suitesMd}
- **SQLite & Single-Container Smoke**: Verifies uninitialized \`/system/setup-status\`, first-run setup + permanent \`403\` lock, \`/auth/me\`, RS256 JWKS, Swagger \`/api-json\`, disabled default Passkeys/Magic Link posture, and Console \`/login\` HTTP \`200\`.

#### Runtime Cryptographic & Access Hardening
${controlsMd}

---

## 7. Frequently Asked Questions

${faqsMd}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
