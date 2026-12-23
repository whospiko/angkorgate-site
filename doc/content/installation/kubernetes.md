---
title: Kubernetes Deployment
description: Deploy stateless multi-replica AngkorGate pods on Kubernetes with shared OIDC_PRIVATE_KEY secrets, TypeORM migration Jobs, Redis, and TLS Ingress.
order: 5
---

AngkorGate's unified container (`ghcr.io/whospiko/angkorgate:latest start`) can scale horizontally across multiple Kubernetes pods (`replicas >= 2`) without shared `ReadWriteMany` (`RWX`) volumes—provided you supply a shared OIDC signing key, enable Redis, and run PostgreSQL migrations in a dedicated `Job`.

@note{type="info" title="Running Kubernetes on a bare-metal VPS?"}
If you are deploying **K3s with built-in Traefik and ServiceLB** on a VPS (instead of Ingress-NGINX on a managed cluster), see [Kubernetes on VPS (K3s + Traefik)](/installation/kubernetes-vps/) for `HelmChartConfig` `forwardedHeaders`, Cloudflare Origin CA / `cert-manager` DNS-01 TLS, and `TRUST_PROXY=3`.
@end

## Multi-Replica Architecture

```d2 title="Stateless Multi-Replica AngkorGate Kubernetes Topology"
direction: down

Ingress: "Ingress Controller (TLS + cert-manager)\nproxy-buffer-size: 16k"
Service: "Kubernetes Service (:8080)"
Pod1: "AngkorGate Pod 1 (:8080)\nghcr.io/whospiko/angkorgate:latest start"
Pod2: "AngkorGate Pod 2 (:8080)\nghcr.io/whospiko/angkorgate:latest start"
Secret: "K8s Secret\nOIDC_PRIVATE_KEY + JWT/MFA Secrets"
Job: "Pre-Deploy Migration Job\ntypeorm migration:run"
PG: "PostgreSQL (:5432)"
Redis: "Redis (:6379)"

Ingress -> Service: "HTTPS -> HTTP :8080"
Service -> Pod1: "Load Balance"
Service -> Pod2: "Load Balance"
Secret -> Pod1: "Env Injection"
Secret -> Pod2: "Env Injection"
Job -> PG: "Schema Migrations"
Pod1 -> PG: "TypeORM Queries"
Pod2 -> PG: "TypeORM Queries"
Pod1 -> Redis: "Sessions, Step-Up, Rate Limits"
Pod2 -> Redis: "Sessions, Step-Up, Rate Limits"
```

## Key Design Decisions for Multi-Replica Pods

@tabs
[OIDC Signing Key]
By default, `OidcService` (`src/oidc/services/oidc.service.ts`) generates an RSA-2048 key at `oidc-keys/private.pem` on local disk if no key env is provided. Across `2+` pods without shared storage, each pod would mint a different key and cause **split-brain JWKS signature failures**.

Inject **`OIDC_PRIVATE_KEY`** (PKCS#8 PEM) or **`OIDC_JWKS`** (JSON `{ "keys": [...] }`) from a Kubernetes `Secret` into every pod so all replicas sign and advertise the identical RSA key—no `RWX` PVC required.

[Migration Job]
In `start` mode, `docker/entrypoint.sh` automatically runs `typeorm migration:run` before starting Core unless `AG_SKIP_MIGRATIONS=true` is set.

Set **`AG_SKIP_MIGRATIONS="true"`** on all `Deployment` pods and run migrations once via a Kubernetes `Job` (or Helm pre-upgrade hook) so concurrent pods never race on schema migrations.

[Proxy & Cookies]
Behind a Kubernetes Ingress + internal container Nginx gateway, traffic crosses two proxies. Set **`TRUST_PROXY="2"`** (or `"true"`) so Core honors the client's real IP and `X-Forwarded-Proto: https` header, and set **`COOKIE_SECURE="true"`** for HTTPS sessions.

[Redis Cache]
Set **`REDIS_ENABLED="true"`** so refresh-token reuse detection families, 60-second OAuth login tickets, and 5-minute Step-Up ("Sudo") windows are shared across every replica.

[HR Document Uploads]
If `enableErpHrModules` is enabled and staff upload documents, `EmployeeDocumentsService` writes files to `/app/angkorgate-core/uploads/employee-documents` (`EMPLOYEE_DOCS_DIR`). Mount a shared `ReadWriteMany` (`RWX`) PVC at `/app/angkorgate-core/uploads`; Pure-IAM deployments require zero shared PVCs.
@end

## Kubernetes Manifests

@steps
### Generate RSA signing key and application secrets

Generate a PKCS#8 RSA-2048 private key and 64-character hex secrets locally before creating the Kubernetes `Secret`:

@terminal{title="Generate RSA key and hex secrets" frame="macos" prompt="$" comment="#"}
$ openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out oidc-private.pem
$ openssl rand -hex 32   # Repeat for JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, MFA_ENCRYPTION_KEY
@end

### Create the Secret (angkorgate-secrets.yaml)

@note{type="tip" title="Link Kubernetes Secrets from /setup without envFrom"}
If you deploy single-replica `/data` PVC setups via `/setup`, you can keep `Deployment` YAML free of `envFrom` and instead link `angkorgate-secrets` inside **0. Kubernetes Secret Link** on `/setup` (via Pod ServiceAccount RBAC `get`, `/etc/secrets` volumeMount, or `envFrom`), then click **Sync Now** inside **Settings → Environment → System** whenever keys rotate.
@end

```yaml {title="angkorgate-secrets.yaml"}
apiVersion: v1
kind: Secret
metadata:
  name: angkorgate-secrets
type: Opaque
stringData:
  DB_USERNAME: angkorgate
  DB_PASSWORD: replace-with-strong-postgres-password
  JWT_ACCESS_SECRET: replace-with-64-char-hex
  JWT_REFRESH_SECRET: replace-with-64-char-hex
  MFA_ENCRYPTION_KEY: replace-with-64-char-hex
  # PKCS#8 PEM private key shared across all stateless pods (prevents split-brain JWKS)
  OIDC_PRIVATE_KEY: |
    -----BEGIN PRIVATE KEY-----
    ...your-2048-bit-pkcs8-private-key...
    -----END PRIVATE KEY-----
```

### Run Database Migrations via Job (angkorgate-migrate-job.yaml)

```yaml {title="angkorgate-migrate-job.yaml"}
apiVersion: batch/v1
kind: Job
metadata:
  name: angkorgate-migrate
spec:
  backoffLimit: 3
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: migrate
          image: ghcr.io/whospiko/angkorgate:latest
          command: ["/bin/sh", "-c"]
          args:
            - cd /app/angkorgate-core && NODE_ENV=production ./node_modules/.bin/typeorm migration:run -d dist/database/data-source.js
          env:
            - name: DB_TYPE
              value: postgres
            - name: DB_HOST
              value: postgres.database.svc.cluster.local
            - name: DB_PORT
              value: "5432"
            - name: DB_NAME
              value: angkorgate
          envFrom:
            - secretRef:
                name: angkorgate-secrets
```

### Deploy Stateless Replicas (angkorgate-deployment.yaml)

```yaml {title="angkorgate-deployment.yaml"}
apiVersion: apps/v1
kind: Deployment
metadata:
  name: angkorgate
spec:
  replicas: 2
  selector:
    matchLabels:
      app: angkorgate
  template:
    metadata:
      labels:
        app: angkorgate
    spec:
      containers:
        - name: angkorgate
          image: ghcr.io/whospiko/angkorgate:latest
          args: ["start"]
          ports:
            - containerPort: 8080
              name: http
          env:
            - name: DB_TYPE
              value: postgres
            - name: DB_HOST
              value: postgres.database.svc.cluster.local
            - name: DB_PORT
              value: "5432"
            - name: DB_NAME
              value: angkorgate
            - name: REDIS_ENABLED
              value: "true"
            - name: REDIS_HOST
              value: redis.cache.svc.cluster.local
            - name: REDIS_PORT
              value: "6379"
            - name: AG_SKIP_MIGRATIONS
              value: "true"
            - name: AG_PUBLIC_URL
              value: https://auth.example.com
            - name: OIDC_ISSUER
              value: https://auth.example.com/oidc
            - name: TRUST_PROXY
              value: "2"
            - name: COOKIE_SECURE
              value: "true"
          envFrom:
            - secretRef:
                name: angkorgate-secrets
          readinessProbe:
            httpGet:
              path: /system/setup-status
              port: 8080
            initialDelaySeconds: 15
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /oidc/.well-known/openid-configuration
              port: 8080
            initialDelaySeconds: 30
            periodSeconds: 20
```

### Expose via Service and TLS Ingress (angkorgate-ingress.yaml)

```yaml {title="angkorgate-ingress.yaml"}
apiVersion: v1
kind: Service
metadata:
  name: angkorgate
spec:
  selector:
    app: angkorgate
  ports:
    - name: http
      port: 8080
      targetPort: 8080
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: angkorgate
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/proxy-buffer-size: "16k"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - auth.example.com
      secretName: angkorgate-tls
  rules:
    - host: auth.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: angkorgate
                port:
                  number: 8080
```
@end

@note{type="tip" title="Why proxy-buffer-size: 16k matters"}
OpenID Connect authorization redirects, Next.js RSC responses, and session cookies can exceed the default 4 KB Nginx Ingress header buffer. Setting `nginx.ingress.kubernetes.io/proxy-buffer-size: "16k"` prevents `502 Bad Gateway` errors during `/oidc/auth` and `/login` callbacks. If using `cert-manager` DNS-01 behind Cloudflare, keep live API tokens out of tracked YAML (`kubectl create secret generic ...`) and see [TLS & Cloudflare Error 526 Troubleshooting](/installation/kubernetes-vps/#tls--cloudflare-error-526-troubleshooting-k3s--cert-manager) if you see `TRAEFIK DEFAULT CERT`.
@end

## Optional: Multi-Subdomain Ingress (`auth.`, `signin.`, `id.`, `profile.`)

Single-subdomain (`auth.example.com`) remains the default. If you optionally want to separate the Admin Console, Sign-In Portal, OIDC Issuer, and Account Portal onto dedicated hostnames without splitting Deployments, add those env vars to your `Deployment` (`COOKIE_DOMAIN=.example.com`, `WEBAUTHN_RP_ID=example.com`) and point all four Ingress hosts at the same `angkorgate:8080` Service:

```yaml {title="angkorgate-multi-subdomain.yaml"}
# Deployment env additions:
#   CONSOLE_URL: https://auth.example.com
#   SIGNIN_URL: https://signin.example.com
#   PROFILE_URL: https://profile.example.com
#   PUBLIC_CORE_URL: https://id.example.com
#   OIDC_ISSUER: https://id.example.com/oidc
#   APP_WEB_URL: https://signin.example.com
#   COOKIE_DOMAIN: .example.com
#   WEBAUTHN_RP_ID: example.com
#   WEBAUTHN_ORIGINS: https://auth.example.com,https://signin.example.com,https://profile.example.com
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: angkorgate
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/proxy-buffer-size: "16k"
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - auth.example.com
        - signin.example.com
        - id.example.com
        - profile.example.com
      secretName: angkorgate-tls
  rules:
    - host: auth.example.com
      http: &angkorgate_paths
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: angkorgate
                port:
                  number: 8080
    - host: signin.example.com
      http: *angkorgate_paths
    - host: id.example.com
      http: *angkorgate_paths
    - host: profile.example.com
      http: *angkorgate_paths
```

## UAT (SQLite) vs Production (PostgreSQL) Behind Cloudflare

| Setting | UAT (`SQLite` + `/data` PVC) | Production (`PostgreSQL 16` + `Redis 7`) |
| --- | --- | --- |
| **Database** | SQLite (`/data/angkorgate.sqlite`) + In-Memory cache (`REDIS_ENABLED=false`) | PostgreSQL 16 + Redis 7 (`REDIS_ENABLED=true`) |
| **Replicas & Strategy** | `replicas: 1`, `strategy: { type: Recreate }` (`local-path` / `RWO` PVC) | `replicas: 1` (`/setup` + `/data` PVC) OR `replicas >= 2` (stateless + `Job`) |
| **Cloudflare SSL/TLS** | **Full (Strict)** (never Flexible) | **Full (Strict)** (never Flexible) |
| **`TRUST_PROXY`** | `"3"` behind Cloudflare Orange Cloud (`"2"` for Grey Cloud DNS-only) | `"3"` behind Cloudflare Orange Cloud (`"2"` for Grey Cloud DNS-only) |
| **`COOKIE_SECURE`** | `"true"` | `"true"` |

For complete UAT SQLite YAML + PostgreSQL + Cloudflare DNS-01 manifests, see [`docs/kubernetes-cloudflare.md`](https://github.com/whospiko/angkorgate/blob/main/docs/kubernetes-cloudflare.md) or the [K3s + Traefik Guide](/installation/kubernetes-vps/).

## Next Steps

@linkcard{title="Kubernetes on VPS (K3s + Traefik)" href="/installation/kubernetes-vps/" description="Deploy AngkorGate on a VPS with K3s, Traefik HelmChartConfig, Cloudflare Full (Strict) TLS, and PostgreSQL PVC."}
