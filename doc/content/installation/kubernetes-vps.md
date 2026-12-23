---
title: Kubernetes on VPS (K3s + Traefik)
description: Deploy multi-replica AngkorGate on a VPS with K3s, built-in Traefik HelmChartConfig, Cloudflare Full (Strict) TLS or cert-manager DNS-01, PostgreSQL PVC, Redis, and migration Jobs.
order: 6
---

For teams running Kubernetes on one or more bare-metal VPS nodes without a managed cloud load balancer, **K3s** gives you a single-binary Kubernetes control plane with **Traefik** and **ServiceLB** (`:80`/`:443`) built in.

@note{type="tip" title="Do I need database env vars in my K3s YAML?"}
**No — not for single-node / `replicas: 1` K3s deployments.** Mount a K3s `local-path` `PersistentVolumeClaim` at `/data` and omit all `DB_*`, `REDIS_*`, `JWT_*`, `MFA_ENCRYPTION_KEY`, and migration `Job` YAML. AngkorGate automatically persists generated secrets in `/data/.angkorgate-secrets.env` and your encrypted DB/Redis config in `/data/config.json` once you finish `https://auth.yourdomain.com/setup`. You only need explicit `DB_*` / `OIDC_PRIVATE_KEY` env vars when scaling to **stateless `replicas >= 2`** without a shared `RWX` `/data` volume.
@end

This guide covers K3s firewall rules, Traefik `forwardedHeaders` preservation, Cloudflare Full (Strict) TLS, and both **Zero-Env `/setup` (`replicas: 1` + `/data` PVC)** and **Multi-Replica HA (`replicas: 2+`)** configurations.

@image{src="/images/k3s-traefik-topology.svg" alt="AngkorGate K3s and Traefik topology on VPS showing Cloudflare proxy, Traefik HelmChartConfig, Service :8080, Deployment replicas, optional Migration Job, PostgreSQL PVC, and Redis" expand}

## Deployment & Traffic Lifecycle

```d2 title="Zero-Env /setup vs Stateless Multi-Replica Flow"
direction: right

Setup: "Option A: replicas=1 + /data PVC\nZero DB env -> configure in /setup"
Job: "Option B: replicas>=2 (HA)\nMigration Job + DB_* + OIDC_PRIVATE_KEY"
Pod: "AngkorGate Pod (:8080)\nghcr.io/whospiko/angkorgate:latest"
Probe: "Readiness Probe\nGET /system/setup-status"
Svc: "Service :8080\n(ClusterIP)"
Traefik: "K3s Traefik\nforwardedHeaders + TLS"
CF: "Cloudflare Edge\nFull (Strict)"

Setup -> Pod: "/data persists config.json"
Job -> Pod: "AG_SKIP_MIGRATIONS=true"
Pod -> Probe: "200 OK Ready"
Traefik -> Svc: "HTTPS -> :8080"
Svc -> Pod: "ClusterIP Endpoints"
CF -> Traefik: ":443 Origin TLS"
```

## Step-by-Step K3s Deployment

@steps

### Install K3s on VPS and configure UFW

Allow SSH, HTTP, and HTTPS publicly. Restrict Kubernetes API port `6443/tcp` strictly to your administrator IP (and allow `8472/udp` between cluster nodes only if joining additional VPS workers for Flannel VXLAN):

@terminal{title="Configure UFW and install K3s with built-in Traefik" frame="macos" prompt="$" comment="#"}
$ sudo apt-get update && sudo apt-get install -y ufw curl ca-certificates
$ sudo ufw default deny incoming
$ sudo ufw default allow outgoing
$ sudo ufw allow 22/tcp
$ sudo ufw allow 80/tcp
$ sudo ufw allow 443/tcp
# Restrict kubectl API access to your admin IP only:
$ sudo ufw allow from <YOUR_ADMIN_IP> to any port 6443 proto tcp
$ sudo ufw enable

# Install K3s (ships embedded Traefik Ingress Controller + ServiceLB on :80/:443)
$ curl -sfL https://get.k3s.io | sh -

# Export kubeconfig for your shell
$ mkdir -p ~/.kube
$ sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
$ sudo chown "$USER":"$USER" ~/.kube/config
$ chmod 600 ~/.kube/config

$ kubectl get nodes
$ kubectl -n kube-system get pods -l app.kubernetes.io/name=traefik
@end

### Configure Traefik `HelmChartConfig` (`forwardedHeaders` & timeouts)

By default, Traefik drops `X-Forwarded-Proto`, `X-Forwarded-Host`, and `X-Forwarded-For` from untrusted peers. On a VPS behind Cloudflare and K3s ServiceLB, create a `HelmChartConfig` manifest so K3s's built-in Traefik trusts Cloudflare's edge CIDRs and internal cluster/RFC1918 subnets, and keeps a `90s` upstream response header timeout:

```yaml {title="/var/lib/rancher/k3s/server/manifests/traefik-config.yaml"}
apiVersion: helm.cattle.io/v1
kind: HelmChartConfig
metadata:
  name: traefik
  namespace: kube-system
spec:
  valuesContent: |-
    ports:
      web:
        forwardedHeaders:
          trustedIPs:
            - "10.0.0.0/8"
            - "172.16.0.0/12"
            - "192.168.0.0/16"
            # Cloudflare IPv4 & IPv6 ranges (verify current list at cloudflare.com/ips)
            - "173.245.48.0/20"
            - "103.21.244.0/22"
            - "103.22.200.0/22"
            - "103.31.4.0/22"
            - "141.101.64.0/18"
            - "108.162.192.0/18"
            - "190.93.240.0/20"
            - "188.114.96.0/20"
            - "197.234.240.0/22"
            - "198.41.128.0/17"
            - "162.158.0.0/15"
            - "104.16.0.0/13"
            - "104.24.0.0/14"
            - "172.64.0.0/13"
            - "131.0.72.0/22"
            - "2400:cb00::/32"
            - "2606:4700::/32"
            - "2803:f800::/32"
            - "2405:b500::/32"
            - "2405:8100::/32"
            - "2a06:98c0::/29"
            - "2c0f:f248::/32"
      websecure:
        forwardedHeaders:
          trustedIPs:
            - "10.0.0.0/8"
            - "172.16.0.0/12"
            - "192.168.0.0/16"
            - "173.245.48.0/20"
            - "103.21.244.0/22"
            - "103.22.200.0/22"
            - "103.31.4.0/22"
            - "141.101.64.0/18"
            - "108.162.192.0/18"
            - "190.93.240.0/20"
            - "188.114.96.0/20"
            - "197.234.240.0/22"
            - "198.41.128.0/17"
            - "162.158.0.0/15"
            - "104.16.0.0/13"
            - "104.24.0.0/14"
            - "172.64.0.0/13"
            - "131.0.72.0/22"
            - "2400:cb00::/32"
            - "2606:4700::/32"
            - "2803:f800::/32"
            - "2405:b500::/32"
            - "2405:8100::/32"
            - "2a06:98c0::/29"
            - "2c0f:f248::/32"
    additionalArguments:
      - "--serversTransport.forwardingTimeouts.responseHeaderTimeout=90s"
```

@terminal{title="Apply Traefik HelmChartConfig and wait for Helm rollout" frame="macos" prompt="$" comment="#"}
$ sudo tee /var/lib/rancher/k3s/server/manifests/traefik-config.yaml >/dev/null <<'EOF'
# Paste the HelmChartConfig YAML above
EOF
$ kubectl -n kube-system wait --for=condition=complete job/helm-install-traefik --timeout=120s
$ kubectl -n kube-system rollout status deployment/traefik
@end

Match `TRUST_PROXY` in your AngkorGate `Deployment` to your DNS setup:
- **Behind Cloudflare Proxy (Orange Cloud)**: `TRUST_PROXY="3"` (Cloudflare → K3s Traefik → Internal Nginx → Core).
- **Direct DNS (Grey Cloud / no Cloudflare proxy)**: `TRUST_PROXY="2"` (K3s Traefik → Internal Nginx → Core).

### Configure Cloudflare DNS and TLS Secret

Point `auth.yourdomain.com` (`A`/`AAAA`) to your VPS IP and set Cloudflare **SSL/TLS** to **Full (Strict)**. Never use **Flexible** SSL.

@tabs
[Option A: Cloudflare Origin CA Secret (Fastest on VPS)]
Generate a 15-year Origin Certificate in Cloudflare (**SSL/TLS → Origin Server → Create Certificate**) for `auth.yourdomain.com`, save `origin.pem` and `origin.key`, and import them into the `angkorgate` namespace:

@terminal{title="Create namespace and Cloudflare Origin TLS Secret" frame="macos" prompt="$" comment="#"}
$ kubectl create namespace angkorgate
$ kubectl -n angkorgate create secret tls angkorgate-tls \
  --cert=origin.pem \
  --key=origin.key
@end

[Option B: cert-manager DNS-01 (Automated Let's Encrypt)]
Install `cert-manager` and create a Cloudflare API Token `Secret` (`Zone:DNS:Edit` permission scoped to your domain) + `ClusterIssuer` so certificates renew automatically even behind Orange Cloud proxy.

@note{type="warning" title="Keep live Cloudflare API tokens out of Git"}
`cloudflare-clusterissuer.yaml` below uses the placeholder `replace-with-cloudflare-dns-edit-token`. **You must replace that placeholder before applying** (otherwise Cloudflare rejects ACME DNS-01 challenges with `Error: 6003 / 6111`), and **never commit a file containing your real token**. Either create the `Secret` imperatively with `kubectl create secret` (recommended — keeps the token out of YAML completely) or run `git update-index --skip-worktree cloudflare-clusterissuer.yaml` on your server.
@end

**Step 1 — Create a scoped Cloudflare API Token**: In **Cloudflare Dashboard → My Profile → API Tokens → Create Token**, select the **Edit zone DNS** template and scope **Zone Resources** to `Include → Specific zone → yourdomain.com`.

**Step 2 — Apply `cert-manager`, the `Secret`, and `ClusterIssuer`**:

```yaml {title="cloudflare-clusterissuer.yaml"}
# Option 1 (Imperative secret — recommended): Omit this Secret block and run:
#   kubectl -n cert-manager create secret generic cloudflare-api-token \
#     --from-literal=api-token='<YOUR_CLOUDFLARE_DNS_EDIT_TOKEN>'
#
# Option 2 (Inline YAML): Replace placeholder locally ONLY (never commit real token to Git):
apiVersion: v1
kind: Secret
metadata:
  name: cloudflare-api-token
  namespace: cert-manager
type: Opaque
stringData:
  api-token: replace-with-cloudflare-dns-edit-token
---
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    email: ops@yourdomain.com
    server: https://acme-v02.api.letsencrypt.org/directory
    privateKeySecretRef:
      name: letsencrypt-prod-account-key
    solvers:
      - dns01:
          cloudflare:
            apiTokenSecretRef:
              name: cloudflare-api-token
              key: api-token
```

@terminal{title="Install cert-manager and apply ClusterIssuer" frame="macos" prompt="$" comment="#"}
$ kubectl create namespace angkorgate
$ kubectl apply -f https://github.com/cert-manager/cert-manager/releases/latest/download/cert-manager.yaml
$ kubectl -n cert-manager rollout status deployment/cert-manager-webhook
$ kubectl apply -f cloudflare-clusterissuer.yaml

# Optional: verify the stored token has no trailing newline or whitespace
$ kubectl get secret cloudflare-api-token -n cert-manager \
  -o jsonpath='{.data.api-token}' | base64 -d | cat -A; echo
@end
@end

### Deploy AngkorGate on K3s (`/setup` Zero-Env Mode or Multi-Replica HA)

Choose between **Option A (Recommended on single-node VPS)** — where AngkorGate boots with zero database env vars and you connect PostgreSQL/SQLite + Redis visually in `/setup` — or **Option B** for multi-node stateless `replicas >= 2`.

@tabs
[Option A: Zero-Env /setup + /data PVC (Recommended, No DB Env)]
When deploying `replicas: 1` on a K3s node with a `local-path` `PersistentVolumeClaim` at `/data`, **you do not need `DB_*`, `REDIS_*`, `JWT_*`, `MFA_ENCRYPTION_KEY`, `OIDC_PRIVATE_KEY`, or a migration `Job` in AngkorGate's YAML**.

*(Optional)* If you want PostgreSQL 16 + Redis 7 inside K3s (instead of SQLite + In-Memory cache), apply `postgres-redis.yaml` first — `postgres-secret` is used **only** by the PostgreSQL container, not injected into AngkorGate:

```yaml {title="postgres-redis.yaml"}
apiVersion: v1
kind: Secret
metadata:
  name: postgres-secret
  namespace: angkorgate
type: Opaque
stringData:
  POSTGRES_USER: angkorgate
  POSTGRES_DB: angkorgate
  POSTGRES_PASSWORD: replace-with-strong-postgres-password
---
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: angkorgate
spec:
  selector:
    app: postgres
  ports:
    - port: 5432
      targetPort: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: angkorgate
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: postgres
          image: postgres:16-alpine
          ports:
            - containerPort: 5432
          envFrom:
            - secretRef:
                name: postgres-secret
          volumeMounts:
            - name: pgdata
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
    - metadata:
        name: pgdata
      spec:
        accessModes: ["ReadWriteOnce"]
        storageClassName: local-path
        resources:
          requests:
            storage: 10Gi
---
apiVersion: v1
kind: Service
metadata:
  name: redis
  namespace: angkorgate
spec:
  selector:
    app: redis
  ports:
    - port: 6379
      targetPort: 6379
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  namespace: angkorgate
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
        - name: redis
          image: redis:7-alpine
          ports:
            - containerPort: 6379
```

Next, create `angkorgate-setup-deployment.yaml` with **zero database or JWT env vars** — just `/data` PVC (`local-path`) and your reverse proxy/hostname settings (`Recreate` strategy ensures clean single-writer handoff on RWO PVC upgrades):

```yaml {title="angkorgate-setup-deployment.yaml"}
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: angkorgate-data
  namespace: angkorgate
spec:
  accessModes: ["ReadWriteOnce"]
  storageClassName: local-path
  resources:
    requests:
      storage: 5Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: angkorgate
  namespace: angkorgate
spec:
  replicas: 1
  strategy:
    type: Recreate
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
          imagePullPolicy: Always
          args: ["start"]
          ports:
            - containerPort: 8080
              name: http
          env:
            - name: AG_PUBLIC_URL
              value: https://auth.yourdomain.com
            - name: OIDC_ISSUER
              value: https://auth.yourdomain.com/oidc
            - name: TRUST_PROXY
              value: "3" # Use "2" if Cloudflare proxy is OFF (grey cloud)
            - name: COOKIE_SECURE
              value: "true"
          volumeMounts:
            - name: data
              mountPath: /data
          readinessProbe:
            httpGet:
              path: /system/setup-status
              port: 8080
            initialDelaySeconds: 15
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /system/setup-status
              port: 8080
            initialDelaySeconds: 30
            periodSeconds: 20
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: angkorgate-data
---
apiVersion: v1
kind: Service
metadata:
  name: angkorgate
  namespace: angkorgate
spec:
  selector:
    app: angkorgate
  ports:
    - name: http
      port: 8080
      targetPort: 8080
```

In `/setup`, enable **0. Kubernetes Secret Link (Optional)** to pull `DB_PASSWORD`, `REDIS_PASSWORD`, or `JWT_*` directly from a Kubernetes `Secret` (e.g. `angkorgate-uat-secrets`) via **Kubernetes API** (least-privilege `Role` `get` on `resourceNames`), **Mounted Volume** (`/etc/secrets`), or **Pod `envFrom`** — and click **Sync Now** anytime inside **Settings → Environment → System** after rotating keys with `kubectl`:

```yaml {title="angkorgate-uat-secrets-rbac.yaml"}
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: angkorgate-uat-secrets-reader
  namespace: angkorgate-uat
rules:
  - apiGroups: [""]
    resources: ["secrets"]
    resourceNames: ["angkorgate-uat-secrets"]
    verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: angkorgate-uat-secrets-reader-binding
  namespace: angkorgate-uat
subjects:
  - kind: ServiceAccount
    name: default
    namespace: angkorgate-uat
roleRef:
  kind: Role
  name: angkorgate-uat-secrets-reader
  apiGroup: rbac.authorization.k8s.io
```

[Option B: Multi-Replica Stateless HA (replicas >= 2, Declarative Env)]
For multi-replica clusters (`replicas >= 2`) without a shared `ReadWriteMany` (`RWX`) `/data` volume, supply database/Redis credentials, `OIDC_PRIVATE_KEY`, and run a dedicated pre-deploy migration `Job` so every pod shares identical state:

```yaml {title="postgres-redis.yaml"}
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: angkorgate
spec:
  selector:
    app: postgres
  ports:
    - port: 5432
      targetPort: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: angkorgate
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: postgres
          image: postgres:16-alpine
          ports:
            - containerPort: 5432
          env:
            - name: POSTGRES_USER
              value: angkorgate
            - name: POSTGRES_DB
              value: angkorgate
            - name: POSTGRES_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: angkorgate-secrets
                  key: DB_PASSWORD
          volumeMounts:
            - name: pgdata
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
    - metadata:
        name: pgdata
      spec:
        accessModes: ["ReadWriteOnce"]
        storageClassName: local-path
        resources:
          requests:
            storage: 10Gi
---
apiVersion: v1
kind: Service
metadata:
  name: redis
  namespace: angkorgate
spec:
  selector:
    app: redis
  ports:
    - port: 6379
      targetPort: 6379
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: redis
  namespace: angkorgate
spec:
  replicas: 1
  selector:
    matchLabels:
      app: redis
  template:
    metadata:
      labels:
        app: redis
    spec:
      containers:
        - name: redis
          image: redis:7-alpine
          ports:
            - containerPort: 6379
```

Generate the RS256 OIDC private key (`OIDC_PRIVATE_KEY`) and 64-character hex secrets before applying:

```bash
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out oidc-private.pem
openssl rand -hex 32   # Repeat 3x for JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, MFA_ENCRYPTION_KEY
```

```yaml {title="angkorgate-secrets.yaml"}
apiVersion: v1
kind: Secret
metadata:
  name: angkorgate-secrets
  namespace: angkorgate
type: Opaque
stringData:
  DB_USERNAME: angkorgate
  DB_PASSWORD: replace-with-strong-postgres-password
  JWT_ACCESS_SECRET: replace-with-64-char-hex
  JWT_REFRESH_SECRET: replace-with-64-char-hex
  MFA_ENCRYPTION_KEY: replace-with-64-char-hex
  OIDC_PRIVATE_KEY: |
    -----BEGIN PRIVATE KEY-----
    ...paste-pkcs8-private-key-from-oidc-private.pem...
    -----END PRIVATE KEY-----
```

```yaml {title="angkorgate-migrate-job.yaml"}
apiVersion: batch/v1
kind: Job
metadata:
  name: angkorgate-migrate
  namespace: angkorgate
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
              value: postgres.angkorgate.svc.cluster.local
            - name: DB_PORT
              value: "5432"
            - name: DB_NAME
              value: angkorgate
          envFrom:
            - secretRef:
                name: angkorgate-secrets
```

```yaml {title="angkorgate-deployment.yaml"}
apiVersion: apps/v1
kind: Deployment
metadata:
  name: angkorgate
  namespace: angkorgate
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
          imagePullPolicy: Always
          args: ["start"]
          ports:
            - containerPort: 8080
              name: http
          env:
            - name: DB_TYPE
              value: postgres
            - name: DB_HOST
              value: postgres.angkorgate.svc.cluster.local
            - name: DB_PORT
              value: "5432"
            - name: DB_NAME
              value: angkorgate
            - name: REDIS_ENABLED
              value: "true"
            - name: REDIS_HOST
              value: redis.angkorgate.svc.cluster.local
            - name: REDIS_PORT
              value: "6379"
            - name: AG_SKIP_MIGRATIONS
              value: "true"
            - name: AG_PUBLIC_URL
              value: https://auth.yourdomain.com
            - name: OIDC_ISSUER
              value: https://auth.yourdomain.com/oidc
            - name: TRUST_PROXY
              value: "3"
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
              path: /system/setup-status
              port: 8080
            initialDelaySeconds: 30
            periodSeconds: 20
---
apiVersion: v1
kind: Service
metadata:
  name: angkorgate
  namespace: angkorgate
spec:
  selector:
    app: angkorgate
  ports:
    - name: http
      port: 8080
      targetPort: 8080
```

[Option C: UAT Environment (SQLite + Zero External DB)]
For a dedicated **UAT / QA namespace** (`angkorgate-uat` at `https://uat-auth.yourdomain.com`) without provisioning PostgreSQL or Redis, deploy a single pod with a `2Gi` `local-path` PVC at `/data` and `strategy: Recreate`.

Choose either:
- **`args: ["start"]` (Production-Parity UAT)**: Complete `/setup` choosing **SQLite** (`/data/angkorgate.sqlite`) and **In-Memory Cache** — tests the exact production flow.
- **`args: ["start-dev"]` (Seeded QA Sandbox)**: Pre-seeds all 8 RBAC test accounts (`admin@angkorgate.local`, `developer@angkorgate.local`, `customer@angkorgate.local`, etc.). Always override `AG_BOOTSTRAP_ADMIN_PASSWORD` via a Secret when exposing UAT publicly behind Cloudflare.

```yaml {title="angkorgate-uat-sqlite.yaml"}
apiVersion: v1
kind: Namespace
metadata:
  name: angkorgate-uat
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: angkorgate-uat-data
  namespace: angkorgate-uat
spec:
  accessModes: ["ReadWriteOnce"]
  storageClassName: local-path
  resources:
    requests:
      storage: 2Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: angkorgate
  namespace: angkorgate-uat
spec:
  replicas: 1
  strategy:
    type: Recreate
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
          imagePullPolicy: Always
          # Use ["start"] for production-parity /setup SQLite, or ["start-dev"] for 8 seeded QA accounts
          args: ["start"]
          ports:
            - containerPort: 8080
              name: http
          env:
            - name: AG_PUBLIC_URL
              value: https://uat-auth.yourdomain.com
            - name: OIDC_ISSUER
              value: https://uat-auth.yourdomain.com/oidc
            - name: TRUST_PROXY
              value: "3"
            - name: COOKIE_SECURE
              value: "true"
          volumeMounts:
            - name: data
              mountPath: /data
          readinessProbe:
            httpGet:
              path: /system/setup-status
              port: 8080
            initialDelaySeconds: 15
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /system/setup-status
              port: 8080
            initialDelaySeconds: 30
            periodSeconds: 20
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: angkorgate-uat-data
---
apiVersion: v1
kind: Service
metadata:
  name: angkorgate
  namespace: angkorgate-uat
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
  namespace: angkorgate-uat
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  ingressClassName: traefik
  tls:
    - hosts:
        - uat-auth.yourdomain.com
      secretName: angkorgate-uat-tls
  rules:
    - host: uat-auth.yourdomain.com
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

Expose `Service :8080` through Traefik using either a standard Kubernetes **`Ingress`** or a Traefik **`IngressRoute` + `Middleware`**:

@tabs
[Standard Ingress (Recommended)]
```yaml {title="angkorgate-traefik-ingress.yaml"}
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: angkorgate
  namespace: angkorgate
  annotations:
    # Remove cert-manager annotation if using Option A (manual Origin CA Secret)
    cert-manager.io/cluster-issuer: letsencrypt-prod
spec:
  ingressClassName: traefik
  tls:
    - hosts:
        - auth.yourdomain.com
      secretName: angkorgate-tls
  rules:
    - host: auth.yourdomain.com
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

[Traefik IngressRoute CRD + Middleware]
```yaml {title="angkorgate-ingressroute.yaml"}
apiVersion: traefik.io/v1alpha1
kind: Middleware
metadata:
  name: angkorgate-security-headers
  namespace: angkorgate
spec:
  headers:
    sslRedirect: true
    contentTypeNosniff: true
    referrerPolicy: strict-origin-when-cross-origin
---
apiVersion: traefik.io/v1alpha1
kind: IngressRoute
metadata:
  name: angkorgate
  namespace: angkorgate
spec:
  entryPoints:
    - websecure
  routes:
    - match: Host(`auth.yourdomain.com`)
      kind: Rule
      middlewares:
        - name: angkorgate-security-headers
      services:
        - name: angkorgate
          port: 8080
  tls:
    secretName: angkorgate-tls
```

[Optional: Multi-Subdomain IngressRoute (auth / signin / id / profile)]
```yaml {title="angkorgate-multi-subdomain.yaml"}
# Optional (single-host auth.yourdomain.com remains the default when omitted).
# Add to Deployment env alongside TRUST_PROXY="3" & COOKIE_SECURE="true":
#   CONSOLE_URL=https://auth.yourdomain.com
#   SIGNIN_URL=https://signin.yourdomain.com
#   PROFILE_URL=https://profile.yourdomain.com
#   PUBLIC_CORE_URL=https://id.yourdomain.com
#   OIDC_ISSUER=https://id.yourdomain.com/oidc
#   APP_WEB_URL=https://signin.yourdomain.com
#   COOKIE_DOMAIN=.yourdomain.com
#   WEBAUTHN_RP_ID=yourdomain.com
#   WEBAUTHN_ORIGINS=https://auth.yourdomain.com,https://signin.yourdomain.com,https://profile.yourdomain.com
apiVersion: traefik.io/v1alpha1
kind: IngressRoute
metadata:
  name: angkorgate
  namespace: angkorgate
spec:
  entryPoints:
    - websecure
  routes:
    - match: Host(`auth.yourdomain.com`) || Host(`signin.yourdomain.com`) || Host(`id.yourdomain.com`) || Host(`profile.yourdomain.com`)
      kind: Rule
      middlewares:
        - name: angkorgate-security-headers
      services:
        - name: angkorgate
          port: 8080
  tls:
    # Cloudflare Origin CA or cert-manager Secret covering *.yourdomain.com
    secretName: angkorgate-tls
```
@end

Apply the manifests matching your chosen option:

@tabs
[Option A: Apply Zero-Env /setup Stack]
@terminal{title="Apply backing services (optional), /data PVC deployment, and Ingress" frame="macos" prompt="$" comment="#"}
# Optional if using PostgreSQL + Redis in K3s (skip if choosing SQLite + Memory in /setup):
$ kubectl apply -f postgres-redis.yaml
$ kubectl -n angkorgate rollout status statefulset/postgres

# Deploy AngkorGate (zero DB env vars) + Traefik Ingress:
$ kubectl apply -f angkorgate-setup-deployment.yaml
$ kubectl apply -f angkorgate-traefik-ingress.yaml
$ kubectl -n angkorgate rollout status deployment/angkorgate
@end

Then open `https://auth.yourdomain.com/setup` in your browser:
- **Database**: Choose **PostgreSQL** (`Host`: `postgres.angkorgate.svc.cluster.local`, `Port`: `5432`, `Database`/`Username`/`Password` from `postgres-secret`) — or **SQLite** (`/data/angkorgate.sqlite`) — and click **Test Connection**.
- **Cache**: Choose **Redis** (`Host`: `redis.angkorgate.svc.cluster.local`, `Port`: `6379`) — or **In-Memory**.
- **Server URL & Root Admin**: Enter `https://auth.yourdomain.com` and your Root Administrator account, then save. AngkorGate runs migrations, encrypts credentials into `/data/config.json`, locks `/setup` (`403`), and transitions live with zero restarts.

[Option B: Apply Multi-Replica HA Stack]
@terminal{title="Apply secrets, database, migration job, and AngkorGate replicas" frame="macos" prompt="$" comment="#"}
$ kubectl apply -f angkorgate-secrets.yaml
$ kubectl apply -f postgres-redis.yaml
$ kubectl -n angkorgate rollout status statefulset/postgres
$ kubectl apply -f angkorgate-migrate-job.yaml
$ kubectl -n angkorgate wait --for=condition=complete job/angkorgate-migrate --timeout=120s
$ kubectl apply -f angkorgate-deployment.yaml
$ kubectl apply -f angkorgate-traefik-ingress.yaml
$ kubectl -n angkorgate rollout status deployment/angkorgate
@end

[Option C: Apply SQLite UAT Stack]
@terminal{title="Apply UAT SQLite PVC, Ingress TLS, and inspect OIDC discovery" frame="macos" prompt="$" comment="#"}
$ kubectl apply -f angkorgate-uat-sqlite.yaml
$ kubectl -n angkorgate-uat rollout status deployment/angkorgate
$ kubectl get certificate,certificaterequest -n angkorgate-uat

# Verify HTTPS OIDC Discovery behind Cloudflare Full (Strict):
$ curl -fsS https://uat-auth.yourdomain.com/oidc/.well-known/openid-configuration | grep -E '"issuer"|"jwks_uri"'

# Snapshot UAT SQLite database locally before destructive QA tests:
$ UAT_POD=$(kubectl -n angkorgate-uat get pod -l app=angkorgate -o jsonpath='{.items[0].metadata.name}')
$ kubectl -n angkorgate-uat cp "$UAT_POD:/data/angkorgate.sqlite" ./uat-backup.sqlite
@end
@end

### Onboarding Mode: Interactive `/setup` vs Declarative GitOps

Choose the replica model that matches how you initialize your first administrator and runtime config:

| Strategy | Replicas | Persistent Volumes | Best For |
| --- | --- | --- | --- |
| **UAT (`SQLite` + `/data` PVC)** | `1` (`Recreate`) | `local-path` RWO PVC at `/data` | UAT / QA environments with instant SQLite snapshot & reset |
| **Interactive `/setup` (`PostgreSQL`)** | `1` *(during `/setup`)* | `local-path` RWO PVC at `/data` | Single-node K3s VPS production without DB env vars in YAML |
| **Declarative GitOps (`DB_*` + `OIDC_PRIVATE_KEY`)** | `2+` *(stateless)* | None required *(RWX only if HR uploads)* | Multi-replica HA & CI/CD rollouts |

@note{type="tip" title="Scaling from /setup to multi-replica HA"}
If you onboard interactively via `https://auth.yourdomain.com/setup`, run `replicas: 1` with a `/data` `ReadWriteOnce` PVC so only one pod holds `/data/config.json`. Once onboarding completes, export your `DB_*`, `JWT_*`, `MFA_ENCRYPTION_KEY`, and `/data/oidc-keys/private.pem` into `angkorgate-secrets`, remove the `/data` PVC dependency, and scale `replicas: 2+` cleanly.
@end

@end

## Troubleshooting K3s + Traefik

| Symptom | Root Cause | Fix |
| --- | --- | --- |
| OIDC `redirect_uri` or discovery uses `http://` | Traefik stripped `X-Forwarded-Proto` because `trustedIPs` lacked Cloudflare or ServiceLB CIDRs | Apply `HelmChartConfig` with `forwardedHeaders.trustedIPs`, restart Traefik, and verify `AG_PUBLIC_URL` & `OIDC_ISSUER` use `https://` |
| `ERR_TOO_MANY_REDIRECTS` | Cloudflare SSL/TLS is **Flexible** while Traefik redirects HTTP to HTTPS | Set Cloudflare SSL/TLS to **Full (Strict)** |
| **Error 526** (`CN=TRAEFIK DEFAULT CERT`) | `angkorgate-tls` never reached `READY: True` (commonly due to placeholder/malformed `cloudflare-api-token`) | Replace token in `cert-manager` namespace, delete failed `CertificateRequest`, and verify `Certificate` becomes `True` (see runbook below) |
| `502 Bad Gateway` on `/oidc/auth` or `/login` | Upstream response header timeout or pods not yet passing `/system/setup-status` | Ensure `--serversTransport.forwardingTimeouts.responseHeaderTimeout=90s` in `HelmChartConfig` and check `kubectl -n angkorgate logs deploy/angkorgate` |
| Intermittent JWKS / `invalid_token` across pods | `OIDC_PRIVATE_KEY` was omitted from `angkorgate-secrets`, so each pod minted a different RSA key | Generate one PKCS#8 RSA key and inject `OIDC_PRIVATE_KEY` via `angkorgate-secrets` across all replicas |
| `req.ip` logs show Traefik or Cloudflare IP | `TRUST_PROXY` does not match hop count | Set `TRUST_PROXY="3"` behind Cloudflare + Traefik, or `"2"` for DNS-only |

## TLS & Cloudflare Error 526 Troubleshooting (K3s + cert-manager)

### Symptom
- Visiting `https://auth.yourdomain.com` behind Cloudflare (**Full (Strict)** SSL mode) returns **Error 526: Invalid SSL certificate**, even though router/firewall port forwarding (`80`/`443` → `<NODE_IP>`) and the `angkorgate` `Ingress` are active.
- Direct TLS inspection against Traefik shows Traefik's fallback self-signed certificate (`CN=TRAEFIK DEFAULT CERT`) instead of your Let's Encrypt certificate:

```bash
curl -vkI --resolve auth.yourdomain.com:443:<NODE_IP> https://auth.yourdomain.com
```

### Root Cause
`cloudflare-clusterissuer.yaml` initialized `cloudflare-api-token` in the `cert-manager` namespace with the placeholder value `replace-with-cloudflare-dns-edit-token` (or with trailing newlines/invalid permissions). When `cert-manager` attempted the DNS-01 challenge for `_acme-challenge.auth.yourdomain.com`, Cloudflare rejected the API call with:

```text
Error: 6003: Invalid request headers <- 6111: Invalid format for Authorization header
```

Because the ACME challenge stayed pending, the `angkorgate-tls` Secret never populated (`READY: False`), causing Traefik to serve `CN=TRAEFIK DEFAULT CERT` — which Cloudflare **Full (Strict)** rejects with **Error 526**.

### Resolution

@steps
### Generate a scoped Cloudflare API Token
In **Cloudflare Dashboard → My Profile → API Tokens → Create Token**, use the **Edit zone DNS** template and set **Zone Resources** to `Include → Specific zone → yourdomain.com`.

### Update the `cloudflare-api-token` Secret safely
Either create the `Secret` imperatively without placing the live token in a tracked YAML file (recommended), or apply your local updated YAML and verify there are no trailing newlines:

```bash
# Recommended: create/replace the Secret directly without writing it to Git
kubectl -n cert-manager delete secret cloudflare-api-token --ignore-not-found
kubectl -n cert-manager create secret generic cloudflare-api-token \
  --from-literal=api-token='<YOUR_CLOUDFLARE_DNS_EDIT_TOKEN>'

# Optional: inspect stored bytes (must NOT end with $ trailing newline or whitespace)
kubectl get secret cloudflare-api-token -n cert-manager \
  -o jsonpath='{.data.api-token}' | base64 -d | cat -A; echo
```

### Force `cert-manager` to retry the DNS-01 challenge
Delete the failed `CertificateRequest` so `cert-manager` immediately creates a new ACME order using the updated token:

```bash
kubectl get certificaterequest -n angkorgate
kubectl delete certificaterequest angkorgate-tls-1 -n angkorgate
```

### Verify issuance & Traefik TLS certificate
Confirm `Certificate`, `CertificateRequest`, `Order`, and `Challenge` transition cleanly (`READY: True`), then inspect the certificate served directly by Traefik:

```bash
kubectl get certificate,certificaterequest,order,challenge -n angkorgate
curl -vkI --resolve auth.yourdomain.com:443:<NODE_IP> https://auth.yourdomain.com
```
@end

@note{type="caution" title="Repository Hygiene"}
Do **not** commit `cloudflare-clusterissuer.yaml` after inserting a live Cloudflare API token. Keep the placeholder in Git and either manage the secret imperatively via `kubectl create secret generic cloudflare-api-token -n cert-manager --from-literal=api-token='<TOKEN>'`, store secrets in `*.secret.yaml` / `*.local.yaml` (ignored in `.gitignore`), or mark the file with `git update-index --skip-worktree cloudflare-clusterissuer.yaml` on your server.
@end

## Next Steps

@linkcard{title="Kubernetes Deployment (Generic Ingress)" href="/installation/kubernetes/" description="Reference standard Kubernetes manifests for Ingress-NGINX clusters."}
@linkcard{title="VPS Hosting (Single-Node Docker + Nginx)" href="/installation/vps-hosting/" description="Prefer Docker Compose + Host Nginx without Kubernetes? Follow the VPS Hosting guide."}
