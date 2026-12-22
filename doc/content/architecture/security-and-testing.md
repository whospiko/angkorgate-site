---
title: Security Testing & DevSecOps
description: Verify AngkorGate IAM automated security gates, SAST/SCA/DAST scanners, CycloneDX SBOM generation, Cosign image signing, and 675-test verification suites across 100 suites.
order: 4
---

**AngkorGate IAM** {badge.success:DevSecOps verified} {badge.info:v0.8.6} runs a transparent, reproducible security verification pipeline before container images are promoted to GitHub Container Registry (`ghcr.io/whospiko/angkorgate`).

Instead of relying on manual checklists or opaque security claims, every build in [`Jenkinsfile`](https://github.com/whospiko/angkorgate/blob/main/Jenkinsfile) runs isolated Docker scanners alongside full unit, schema, SDK, SQLite smoke, and live container DAST checks.

## Verification Summary Matrix

| Layer | Tool / Runner | Verified Scope & Gate | Output Artifact |
| --- | --- | --- | --- |
| **Secret Scanning** | `zricethezav/gitleaks` | Full source tree (`--no-git --redact --exit-code 1`) with `.gitleaks.toml` fixture allowlists; fails immediately on leaks | `reports/gitleaks.sarif` |
| **SAST Code Analysis** | `semgrep/semgrep` | `p/owasp-top-ten`, `p/typescript`, `p/nodejs`, `p/react` across Core, Console, and SDKs (`--error` in strict mode) | `reports/semgrep.sarif` |
| **SCA & Dockerfile Audit** | `aquasec/trivy` (`trivy fs`) | Audits all 14 `package-lock.json` lockfiles and `Dockerfile` for fixable `HIGH,CRITICAL` CVEs & misconfigs (`--ignore-unfixed`) | `reports/trivy-fs.sarif` |
| **Container CVEs & SBOM** | `aquasec/trivy` (`trivy image`) | Scans the compiled single-container production image prior to GHCR push and emits a full CycloneDX BOM | `reports/sbom-angkorgate.cdx.json`, `reports/trivy-image.sarif` |
| **Core Unit & Protocol Tests** | Jest (`apps/core`) | **49 suites / 422 tests** (incl. Step-Up runtime config & SSRF hardening, Roles/Permissions & Employees Open API, granular `allowedEndpoints`, & API key catalog), TypeScript `nest build`, `oxlint --type-aware`, and `npm run smoke:sqlite` (168/168 checks) | Console / CI pass |
| **Console UI & Schema Tests** | Node test runner (`apps/console`) | **45 suites / 190 tests** covering RBAC Copy/Duplicate workflows (`rbac-clone.helpers.test.ts`), Google Account `/account` navigation, `StepUpVerificationDialog` runtime flows, Workspaces/TenantSwitcher, Platform-Admin Route Guards, Modular `/apps/[code]` & Grouped `/employees` Navigation, Granular API Keys Builder, Dynamic RBAC Roles, Zod config/app/auth/RBAC/HR schemas, 5 Login Templates & Customizer, and `tsc --noEmit` | Console / CI pass |
| **Official TypeScript SDKs** | Node `tsx --test` (`packages/*`) | **6 suites / 63 tests** across `@angkorgate/sdk`, `react`, `nextjs`, `express`, `nestjs` + `npm pack --dry-run` | Published tarball check |
| **Live Runtime Smoke & DAST** | `projectdiscovery/nuclei` + `OWASP ZAP` | Boots live `start-dev` container on isolated bridge network; verifies OIDC/JWKS, Swagger, `/login`, then probes live HTTP endpoints | `reports/nuclei-dast.jsonl`, `reports/zap-baseline.json` |
| **Supply-Chain Image Signing** | `ghcr.io/sigstore/cosign` | Signs pushed GHCR digest when `SIGN_IMAGE_COSIGN=true` and embeds `org.opencontainers.image.revision` OCI labels | `cosign verify` signature |

## 6-Gate Jenkins DevSecOps Pipeline

```text
[Git Push / Tag]
   ├──▶ Gate 01: Gitleaks (--redact --exit-code 1)
   ├──▶ Gate 02: Semgrep SAST (OWASP Top 10, TS, Node.js, React)
   └──▶ Gate 03: Trivy FS & Config (14 lockfiles + Dockerfile)
           │
           ▼
   [Parallel Test & Build in Clean Node 24 Containers]
   ├──▶ Core: oxlint, 49 Jest suites (422 tests), nest build, smoke:sqlite (168 checks)
   ├──▶ Console: Next.js standalone build, tsc --noEmit, 45 suites (190 tests)
   └──▶ SDKs: typecheck, 6 suites (63 tests), tsup build, npm pack --dry-run
           │
           ▼
   [Production Single-Container Build]
   ├──▶ Gate 04: Trivy Image CVE scan + CycloneDX SBOM (sbom-angkorgate.cdx.json)
   └──▶ Gate 05: Live Smoke Boot + Nuclei / OWASP ZAP Baseline DAST
           │
           ▼
   [GHCR Push + Gate 06: Cosign Digest Sign + Site/npm Release]
```

### 1. Shift-Left Secret Scanning (`Gitleaks`)
Gitleaks runs before any Node build or test executes (`--redact` ensures matched secret previews are scrubbed from CI logs). Synthetic unit-test placeholders, `.env.*.example` templates, and CI smoke-test hex constants are explicitly scoped in `.gitleaks.toml`. Any unexpected token, private key, or credential immediately halts the build with exit code `1`.

### 2. Static Application Security Testing (`Semgrep`)
Semgrep inspects application source code across four rule packs:
- `p/owasp-top-ten`
- `p/typescript`
- `p/nodejs`
- `p/react`

All real findings flagged during pipeline hardening—such as enforcing explicit `authTagLength: 16` on AES-256-GCM decryption and eliminating unsafe dynamic command interpolation—are fixed in application source rather than suppressed globally. When `DEVSECOPS_STRICT=true`, any blocking SAST finding fails the release pipeline.

### 3. Dependency & Dockerfile Auditing (`Trivy FS` + Governance Policy)
Trivy scans every `package-lock.json` tree (`--scanners vuln,misconfig --severity HIGH,CRITICAL --ignore-unfixed`) alongside `Dockerfile` and `docker/nginx.conf.template`. Any temporary exception in `.trivyignore` must document an explicit rule ID, owner, rationale, and expiration date:

```text
# .trivyignore — Senior DevSecOps Policy:
# Every entry MUST include the CVE/rule ID, reason, owner, and review expiry date.
DS-0002  # expires:2027-06-01 owner:platform-team reason:single-container entrypoint initializes /data and nginx.conf before dropping worker user
```

### 4. Container CVE Scanning & CycloneDX SBOM (`Trivy Image`)
Before pushing `ghcr.io/whospiko/angkorgate:<tag>`, the pipeline exports a machine-readable **CycloneDX Software Bill of Materials** (`reports/sbom-angkorgate.cdx.json`) and scans OS + application packages for fixable `HIGH` and `CRITICAL` CVEs (`reports/trivy-image.sarif`).

### 5. Isolated Live DAST (`Nuclei` & `OWASP ZAP Baseline`)
Unlike static-only pipelines, AngkorGate boots the compiled production single-container stack on a dedicated per-build Docker bridge network (`angkorgate-ci-<build>`), waits for readiness on `:8080`, verifies functional smoke paths:
- `GET /system/setup-status`
- `GET /oidc/.well-known/openid-configuration` (verifies `"jwks_uri"`)
- `GET /oidc/jwks` (verifies `"RS256"`)
- `GET /api-json` (verifies OpenAPI schema)
- `GET /login` (verifies HTTP `200`)

It then points `projectdiscovery/nuclei` (`-tags misconfig,exposure,headers,cve -severity medium,high,critical`) and optionally `OWASP ZAP Baseline` (`zap-baseline.py`) directly at the running gateway.

### 6. Cryptographic Image Signing (`Cosign`)
For production attestation workflows, setting `SIGN_IMAGE_COSIGN=true` signs the exact GHCR image digest with `ghcr.io/sigstore/cosign/cosign:v2.4.1` using Jenkins credential `cosign-private-key`, enabling cluster admission controllers or VPS operators to verify provenance via `cosign verify`.

## Application-Level Security Hardening

Beyond CI scanners, AngkorGate enforces defense-in-depth inside core runtime modules:

- **Authenticated AES-256-GCM Encryption (`authTagLength: 16`)**: Runtime config secrets (`/data/config.json` DB/Redis setup secrets, 43 Console runtime secrets, TOTP secrets, and Dual-Bot Telegram tokens) use AES-256-GCM with random initialization vectors, fail-closed production encryption key checks, strict hex validation, prototype-pollution guards, CRLF/control-char rejection, and strict 16-byte authentication tag validation.
- **5-Minute Step-Up ("Sudo") Reveal & Mutation Guard**: Plaintext secrets are never returned on list/read endpoints (masked as `••••••••`). Revealing secrets plus mutating `PATCH /system/runtime-config`, Kubernetes Secret links (`test`/`put`/`sync`), `POST /system/cache/purge`, and outbound test endpoints (`test-mail`, `test-sms`, `test-telegram`) require an active verified 5-minute Step-Up session (`@Throttle` rate-limited) and record sanitized before/after diffs (`[REDACTED]` / `[RESET]`) with verified `actorId` attribution.
- **SSRF, DNS-Rebinding & Kubernetes Secret Guards (`url-security.util.ts`)**: Outbound webhook/SMS URLs block cloud metadata IPs (`169.254.169.254`, `169.254.170.2`, `100.100.100.200`, `metadata.google.internal`, `fe80:*`), DNS rebinding, and redirects; `k8s-secret-resolver.ts` blocks forwarding in-cluster ServiceAccount tokens to custom `apiServerUrl` hosts and restricts `mounted_dir` to allowlisted directories with symlink-escape and file-size guards.
- **Refresh Token Reuse Detection & Account Lockout**: Refresh token rotation invalidates leaked token families on replay detection, paired with a 5-attempt / 15-minute account lockout (`403 Forbidden`) and global `AppThrottlerGuard`.
- **Automated Secret Redaction (`SENSITIVE_KEY_RE`)**: Audit metadata (`AuditInterceptor`) and live Dual-Bot Telegram alerts scrub `password`, `token`, `secret`, `privateKey`, and `apiKey` fields before persistence or dispatch.
- **Strict Redirect & Token Verification in SDKs**: `@angkorgate/sdk`, `@angkorgate/react`, and `@angkorgate/nextjs` enforce strict local RS256/PS256/ES256 signature verification against `/oidc/jwks` (`alg=none` rejected), `nonce`/`iss`/`aud`/`exp` validation, and open-redirect sanitization on post-login redirects.

## Self-Verify Locally or Before Production Rollout

Inspect and run the same test suites locally against a fresh clone:

@terminal{title="Verify tests, SQLite smoke, and signed image provenance" frame="macos" prompt="$" comment="#"}
# 1. Verify Core unit tests (49 suites / 422 tests) & lint
$ npm --prefix apps/core test && npm --prefix apps/core run lint

# 2. Boot SQLite E2E smoke test (setup lock, OIDC discovery, RBAC modes, Step-Up runtime config, Employees/Users/Roles/Permissions Open API)
$ DB_TYPE=sqlite DB_SQLITE_DATABASE=:memory: REDIS_ENABLED=false \
  npm --prefix apps/core run smoke:sqlite

# 3. Verify Console schemas/UI (45 suites / 190 tests) & all 5 SDKs (63 tests)
$ npm --prefix apps/console run typecheck && npm --prefix apps/console test
$ for pkg in sdk react next express nestjs; do npm --prefix "packages/$pkg" test; done

# 4. Verify Cosign signature on signed production releases (when public key is distributed)
$ cosign verify --key cosign.pub ghcr.io/whospiko/angkorgate:v0.5.0
@end

@note{type="tip" title="Reporting a Security Issue"}
If you discover a vulnerability or misconfiguration in AngkorGate, avoid posting exploit details on public issues first—report it privately to the maintainer (`whospiko`) so a patched release can ship through the verified pipeline.
@end

@linkcard{title="RBAC, API Keys & Webhooks" href="/architecture/rbac-and-security/" description="Configure 8 system roles, GRANT/REVOKE overrides, dual-secret rotation, and PII-redacted ag_live_ keys."}
@linkcard{title="VPS Hosting (Docker + Nginx + Cloudflare)" href="/installation/vps-hosting/" description="Deploy the verified container behind UFW, Host Nginx TLS, and Cloudflare Full (Strict)."}
