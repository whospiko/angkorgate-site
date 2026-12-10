---
title: Kubernetes on VPS (K3s + Traefik)
description: Deploy multi-replica AngkorGate on a VPS with K3s, built-in Traefik HelmChartConfig, Cloudflare Full (Strict) TLS or cert-manager DNS-01, PostgreSQL PVC, Redis, and migration Jobs.
order: 6
---

For teams running Kubernetes on one or more bare-metal VPS nodes without a managed cloud load balancer, **K3s** gives you a single-binary Kubernetes control plane with **Traefik** and **ServiceLB** (`:80`/`:443`) built in. This guide covers K3s firewall rules, Traefik `forwardedHeaders` preservation, Cloudflare Full (Strict) TLS, stateful PostgreSQL/Redis, and stateless AngkorGate replicas.

@image{src="/images/k3s-traefik-topology.svg" alt="AngkorGate K3s and Traefik topology on VPS showing Cloudflare proxy, Traefik HelmChartConfig, Service :8080, stateless Deployment replicas, Migration Job, PostgreSQL PVC, and Redis" expand}

## Deployment & Traffic Lifecycle

```d2 title="Migration Job -> Readiness Probe -> Traefik Traffic Flow"
direction: right

Job: "1. Migration Job\ntypeorm migration:run"
PG: "PostgreSQL 16\n(local-path PVC)"
Pod: "2. Stateless Pods\nAG_SKIP_MIGRATIONS=true"
Probe: "3. Readiness Probe\nGET /system/setup-status"
Svc: "Service :8080\n(ClusterIP)"
Traefik: "4. K3s Traefik\nforwardedHeaders + TLS"
CF: "Cloudflare Edge\nFull (Strict)"

Job -> PG: "Applies Schema"
Pod -> Probe: "200 OK Ready"
Traefik -> Svc: "HTTPS -> :8080"
Svc -> Pod: "Balanced Endpoints"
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
Install `cert-manager` and create a Cloudflare API Token `Secret` (`Zone:DNS:Edit` permission) + `ClusterIssuer` so certificates renew automatically even behind Orange Cloud proxy:

```yaml {title="cloudflare-clusterissuer.yaml"}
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
@end
@end

### Deploy PostgreSQL 16 (PVC), Redis 7, Secrets, Migration `Job`, and AngkorGate

Create the backing PostgreSQL 16 `StatefulSet` (using K3s's built-in `local-path` StorageClass) and Redis 7 `Deployment`:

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

Generate the RS256 OIDC private key (`OIDC_PRIVATE_KEY`) and 64-character hex secrets, create `angkorgate-secrets`, run the one-off migration `Job`, and deploy `angkorgate` + Traefik routing:

@terminal{title="Generate RS256 key and hex secrets" frame="macos" prompt="$" comment="#"}
$ openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out oidc-private.pem
$ openssl rand -hex 32   # Generate 3 values: JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, MFA_ENCRYPTION_KEY
@end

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
          image: ghcr.io/whospiko/angkorgate:0.2.1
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
          image: ghcr.io/whospiko/angkorgate:0.2.1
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
@end

Apply in order so PostgreSQL is ready and migrations complete before pods start:

@terminal{title="Apply secrets, database, migration job, and AngkorGate workloads" frame="macos" prompt="$" comment="#"}
$ kubectl apply -f angkorgate-secrets.yaml
$ kubectl apply -f postgres-redis.yaml
$ kubectl -n angkorgate rollout status statefulset/postgres
$ kubectl apply -f angkorgate-migrate-job.yaml
$ kubectl -n angkorgate wait --for=condition=complete job/angkorgate-migrate --timeout=120s
$ kubectl apply -f angkorgate-deployment.yaml
$ kubectl apply -f angkorgate-traefik-ingress.yaml
$ kubectl -n angkorgate rollout status deployment/angkorgate
@end

### Onboarding Mode: Interactive `/setup` vs Declarative GitOps

Choose the replica model that matches how you initialize your first administrator and runtime config:

| Strategy | Replicas | Persistent Volumes | Best For |
| --- | --- | --- | --- |
| **Interactive `/setup` Wizard** | `1` *(during `/setup`)* | `local-path` RWO PVC at `/data` | Single-node K3s VPS quick onboarding |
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
| `502 Bad Gateway` on `/oidc/auth` or `/login` | Upstream response header timeout or pods not yet passing `/system/setup-status` | Ensure `--serversTransport.forwardingTimeouts.responseHeaderTimeout=90s` in `HelmChartConfig` and check `kubectl -n angkorgate logs deploy/angkorgate` |
| Intermittent JWKS / `invalid_token` across pods | `OIDC_PRIVATE_KEY` was omitted from `angkorgate-secrets`, so each pod minted a different RSA key | Generate one PKCS#8 RSA key and inject `OIDC_PRIVATE_KEY` via `angkorgate-secrets` across all replicas |
| `req.ip` logs show Traefik or Cloudflare IP | `TRUST_PROXY` does not match hop count | Set `TRUST_PROXY="3"` behind Cloudflare + Traefik, or `"2"` for DNS-only |

## Next Steps

@linkcard{title="Kubernetes Deployment (Generic Ingress)" href="/installation/kubernetes/" description="Reference standard Kubernetes manifests for Ingress-NGINX clusters."}
@linkcard{title="VPS Hosting (Single-Node Docker + Nginx)" href="/installation/vps-hosting/" description="Prefer Docker Compose + Host Nginx without Kubernetes? Follow the VPS Hosting guide."}
