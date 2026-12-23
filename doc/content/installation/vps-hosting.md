---
title: VPS Hosting
description: Deploy AngkorGate on an Ubuntu or Debian VPS with UFW, Docker Compose, Host Nginx reverse proxy to 127.0.0.1:8080, Cloudflare Full (Strict) SSL, and TRUST_PROXY=3.
order: 4
---

Deploy AngkorGate on a single Ubuntu or Debian VPS using the unified container image (`ghcr.io/whospiko/angkorgate:latest start`). Because the unified image already bundles **Internal Nginx (`:8080`)**, **Next.js Console (`:4000`)**, and **NestJS Core (`:8081`)**, your Host Nginx only needs a single `location /` reverse proxy to `http://127.0.0.1:8080`.

@image{src="/images/vps-hosting-topology.svg" alt="AngkorGate VPS hosting topology with Cloudflare Full (Strict) SSL, UFW firewall, Host Nginx, unified container on 127.0.0.1:8080, and private Docker network" expand}

## Proxy Hop Chain & `TRUST_PROXY`

In production behind Cloudflare and Host Nginx, every request crosses three reverse proxies before reaching NestJS Core (`configure-app.ts`). Setting the exact `TRUST_PROXY` hop count ensures `req.ip` resolves the real client IP for `AppThrottlerGuard` rate limiting, audit logs, and attendance CIDR checks—while `oidc-provider` (`oidc.proxy = true`) honors `X-Forwarded-Proto` and `X-Forwarded-Host`.

```d2 title="VPS Request Path & X-Forwarded-For Hop Count"
direction: right

Client: "Browser / App\n(Real Client IP)"
CF: "Cloudflare Proxy\nHop 1 (Orange Cloud)"
HostNginx: "Host Nginx :443\nHop 2 (Origin TLS)"
InnerNginx: "Container Nginx :8080\nHop 3 (Path Routing)"
Core: "AngkorGate Core :8081\nTRUST_PROXY=3"

Client -> CF: "HTTPS (TLS 1.3)"
CF -> HostNginx: "HTTPS Full (Strict)\nX-Forwarded-For"
HostNginx -> InnerNginx: "HTTP 127.0.0.1:8080\nAppends Proxy Hop"
InnerNginx -> Core: "HTTP 127.0.0.1:8081\nParses 3 Hops"
```

## Step-by-Step VPS Deployment

@steps

### Configure VPS prerequisites, SSH access & UFW firewall

Provision an Ubuntu 22.04/24.04 or Debian 12 VPS (minimum 2 vCPU, 2 GB RAM recommended for PostgreSQL + Redis + unified image). If connecting with an SSH `.pem` key (e.g., AWS EC2), lock permissions to `0400` and use the full key path (`chmod 400 /path/to/key.pem && ssh -i /path/to/key.pem ubuntu@<vps-ip>`).

Point your domain (for example, `auth.yourdomain.com`) to the VPS IP, then enable **UFW** allowing only SSH, HTTP, and HTTPS:

@terminal{title="Harden UFW firewall ports" frame="macos" prompt="$" comment="#"}
$ sudo apt-get update && sudo apt-get install -y ufw nginx curl ca-certificates
$ sudo ufw default deny incoming
$ sudo ufw default allow outgoing
$ sudo ufw allow 22/tcp
$ sudo ufw allow 80/tcp
$ sudo ufw allow 443/tcp
$ sudo ufw enable
$ sudo ufw status verbose
@end

@note{type="important" title="Keep internal ports private"}
Never allow `8080`, `5432`, or `6379` in UFW. Bind AngkorGate to `127.0.0.1:8080:8080` and keep PostgreSQL and Redis inside the private `angkorgate-net` Docker bridge network. If you proxy exclusively through Cloudflare, you can further restrict ports `80` and `443` in UFW to [Cloudflare's published IP ranges](https://www.cloudflare.com/ips/).
@end

### Install Docker and create `angkorgate-net` with PostgreSQL & Redis

Install Docker Engine and the Compose plugin, then create an isolated bridge network. PostgreSQL 16 and Redis 7 are optional if you pick SQLite + In-Memory in `/setup`, but strongly recommended for production:

@terminal{title="Install Docker and prepare private network" frame="macos" prompt="$" comment="#"}
$ curl -fsSL https://get.docker.com | sudo sh
$ sudo usermod -aG docker "$USER"
$ newgrp docker

$ docker network create angkorgate-net
@end

### Launch `ghcr.io/whospiko/angkorgate:latest start`

Choose either **Docker Compose** *(recommended for upgrades and repeatability)* or **`docker run`**. Notice the loopback binding (`127.0.0.1:8080:8080`), persistent `/data` and `/app/angkorgate-core/uploads` volumes, `--pull always` / `pull_policy: always`, and `TRUST_PROXY=3` (or `TRUST_PROXY=2` if Cloudflare proxy is off):

@tabs
[Docker Compose (Recommended)]
Create `/opt/angkorgate/docker-compose.yml` and start the stack:

```yaml {title="/opt/angkorgate/docker-compose.yml"}
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: angkorgate
      POSTGRES_PASSWORD: change-this-strong-db-password
      POSTGRES_DB: angkorgate
    volumes:
      - angkorgate_pgdata:/var/lib/postgresql/data
    networks:
      - angkorgate-net
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U angkorgate -d angkorgate"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    volumes:
      - angkorgate_redis:/data
    networks:
      - angkorgate-net
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  angkorgate:
    image: ghcr.io/whospiko/angkorgate:latest
    pull_policy: always
    restart: unless-stopped
    command: ["start", "--hostname=https://auth.yourdomain.com"]
    ports:
      - "127.0.0.1:8080:8080"
    environment:
      # Use 3 behind Cloudflare Proxy + Host Nginx; use 2 for DNS-only (Host Nginx only)
      TRUST_PROXY: "3"
      # Optional Multi-Subdomain Topology (uncomment to separate auth / signin / id / profile):
      # CONSOLE_URL: https://auth.yourdomain.com
      # SIGNIN_URL: https://signin.yourdomain.com
      # PROFILE_URL: https://profile.yourdomain.com
      # PUBLIC_CORE_URL: https://id.yourdomain.com
      # OIDC_ISSUER: https://id.yourdomain.com/oidc
      # APP_WEB_URL: https://signin.yourdomain.com
      # COOKIE_DOMAIN: .yourdomain.com
      # WEBAUTHN_RP_ID: yourdomain.com
      # WEBAUTHN_ORIGINS: https://auth.yourdomain.com,https://signin.yourdomain.com,https://profile.yourdomain.com
      # Optional: pass DB_*/REDIS_* here for IaC, or leave unset to configure via /setup UI
    volumes:
      - angkorgate_data:/data
      - angkorgate_uploads:/app/angkorgate-core/uploads
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - angkorgate-net

volumes:
  angkorgate_pgdata:
  angkorgate_redis:
  angkorgate_data:
  angkorgate_uploads:

networks:
  angkorgate-net:
    external: true
```

@terminal{title="Boot the Compose stack" frame="macos" prompt="$" comment="#"}
$ sudo mkdir -p /opt/angkorgate && cd /opt/angkorgate
$ docker compose up -d
$ docker compose ps
@end

[Docker CLI (`docker run`)]
@terminal{title="Run Postgres, Redis, and AngkorGate via Docker CLI" frame="macos" prompt="$" comment="#"}
$ docker run -d --name angkorgate-db \
  --network angkorgate-net \
  --restart unless-stopped \
  -e POSTGRES_USER=angkorgate \
  -e POSTGRES_PASSWORD=change-this-strong-db-password \
  -e POSTGRES_DB=angkorgate \
  -v angkorgate_pgdata:/var/lib/postgresql/data \
  postgres:16-alpine

$ docker run -d --name angkorgate-redis \
  --network angkorgate-net \
  --restart unless-stopped \
  -v angkorgate_redis:/data \
  redis:7-alpine

$ docker run -d --name angkorgate \
  --pull always \
  --network angkorgate-net \
  --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -e TRUST_PROXY=3 \
  -v angkorgate_data:/data \
  -v angkorgate_uploads:/app/angkorgate-core/uploads \
  ghcr.io/whospiko/angkorgate:latest start --hostname=https://auth.yourdomain.com
@end
@end

### Prepare Host Nginx (`$connection_upgrade` map & remove `default` site)

Before creating the AngkorGate site config, define `$connection_upgrade` globally in `/etc/nginx/conf.d/websocket-map.conf` (so WebSocket upgrades never fail `nginx -t`) and remove Nginx's built-in `default` site so it cannot intercept your domain:

@terminal{title="Create WebSocket map and remove default Nginx site" frame="macos" prompt="$" comment="#"}
$ sudo tee /etc/nginx/conf.d/websocket-map.conf > /dev/null <<'EOF'
map $http_upgrade $connection_upgrade {
    default upgrade;
    ""      close;
}
EOF

$ sudo rm -f /etc/nginx/sites-enabled/default
@end

### Configure Host Nginx & TLS certificate

Create `/etc/nginx/sites-available/angkorgate.conf` proxying `/` to `http://127.0.0.1:8080`. Choose the TLS workflow matching your setup—and **never** reference `/etc/ssl/cloudflare/origin.pem` before creating it, or `nginx -t` and `certbot --nginx` will fail:

@tabs
[Option A: Let's Encrypt (Certbot — Recommended)]
1. **Start with an HTTP-only (`:80`) block** so `nginx -t` passes cleanly before Certbot runs, link it into `sites-enabled`, and temporarily set Cloudflare DNS to **DNS Only (Grey Cloud)** for HTTP-01 verification:

```nginx {title="/etc/nginx/sites-available/angkorgate.conf (Pre-Certbot HTTP)"}
server {
    listen 80;
    listen [::]:80;
    server_name auth.yourdomain.com;

    client_max_body_size 15m;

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
```

@terminal{title="Enable site and issue Let's Encrypt certificate" frame="macos" prompt="$" comment="#"}
$ sudo ln -sf /etc/nginx/sites-available/angkorgate.conf /etc/nginx/sites-enabled/angkorgate.conf
$ sudo nginx -t && sudo systemctl reload nginx

$ sudo apt-get install -y certbot python3-certbot-nginx
$ sudo certbot --nginx -d auth.yourdomain.com
@end

2. **Verify the clean two-block HTTPS config** (using modern `http2 on;` instead of deprecated `listen 443 ssl http2;`, and ensuring **no** `return 301` sits inside the `:443` server block):

```nginx {title="/etc/nginx/sites-available/angkorgate.conf (Final Let's Encrypt)"}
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

        # Prevent header truncation & streaming delays during OIDC/Next.js SSR flows
        proxy_buffer_size       16k;
        proxy_buffers           4 16k;
        proxy_buffering         off;
        proxy_request_buffering off;
        proxy_read_timeout      90s;
    }
}
```

[Option B: Cloudflare Origin CA (15-Year Origin Cert)]
1. Generate an Origin Certificate in Cloudflare (**SSL/TLS → Origin Server → Create Certificate**) for `auth.yourdomain.com` and save both files **before** referencing them in Nginx:

@terminal{title="Save Cloudflare Origin cert & key first" frame="macos" prompt="$" comment="#"}
$ sudo mkdir -p /etc/ssl/cloudflare
$ sudo nano /etc/ssl/cloudflare/origin.pem   # Paste Origin Certificate PEM
$ sudo nano /etc/ssl/cloudflare/origin.key   # Paste Private Key PEM
$ sudo chmod 600 /etc/ssl/cloudflare/origin.key
@end

2. Create `/etc/nginx/sites-available/angkorgate.conf`, link it into `sites-enabled`, and reload Nginx:

```nginx {title="/etc/nginx/sites-available/angkorgate.conf (Cloudflare Origin CA)"}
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

    ssl_certificate     /etc/ssl/cloudflare/origin.pem;
    ssl_certificate_key /etc/ssl/cloudflare/origin.key;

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

        # Prevent header truncation & streaming delays during OIDC/Next.js SSR flows
        proxy_buffer_size       16k;
        proxy_buffers           4 16k;
        proxy_buffering         off;
        proxy_request_buffering off;
        proxy_read_timeout      90s;
    }
}
```

@terminal{title="Link site & reload Nginx" frame="macos" prompt="$" comment="#"}
$ sudo ln -sf /etc/nginx/sites-available/angkorgate.conf /etc/nginx/sites-enabled/angkorgate.conf
$ sudo nginx -t && sudo systemctl reload nginx
@end
@end

@note{type="info" title="Why Host Nginx uses a single upstream (and supports 4 subdomains)"}
Unlike split-container deployments covered in [Nginx & Cloudflare Reverse Proxy](/guides/reverse-proxy/), the unified container's internal Nginx (`:8080`) already preserves outer `X-Forwarded-Proto`/`X-Forwarded-Host`, sets `proxy_buffering off` on `/oidc/`, `/.well-known/`, and `/auth/`, and splits shared paths such as `/users` and `/webhooks` between Core (`:8081`) and Console (`:4000`). Keep Host Nginx as a single `location /` proxy to `127.0.0.1:8080`—and to serve **multi-subdomain production (`auth.`, `signin.`, `id.`, `profile.`)**, simply list all four hostnames on `server_name auth.yourdomain.com signin.yourdomain.com id.yourdomain.com profile.yourdomain.com;`, use a wildcard `*.yourdomain.com` certificate, and uncomment the multi-subdomain `environment` block in `compose.yaml`.
@end

### Configure Cloudflare SSL/TLS, Cache Rules & Verify HTTPS

1. **DNS Record**: In Cloudflare DNS, create an `A` (and optional `AAAA`) record for `auth.yourdomain.com` pointing to your VPS public IP. Enable **Proxied (Orange Cloud)** for WAF/DDoS protection (after Certbot completes if using Option A).
2. **SSL/TLS Mode**: Set **SSL/TLS → Overview** to **Full (Strict)**.

@note{type="important" title="Never use Flexible SSL (causes 301 redirect loops)"}
In **Flexible** mode, Cloudflare connects to your VPS on HTTP port `:80`, which returns `301 https://...` and triggers an infinite `"too many redirections"` loop. Always use **Full (Strict)**, and ensure your Nginx `:443` server block has **no** `return 301 https://$host$request_uri;` directive inside it.
@end

3. **Cloudflare Cache Rule**: Under **Caching → Cache Rules**, add a **Bypass Cache** rule matching `http.request.uri.path` starting with `/oidc`, `/.well-known`, `/api`, `/setup`, `/login`, `/auth`, or `/dashboard` (or bypass cache for the entire `auth.yourdomain.com` hostname) so OAuth callbacks, CSRF/session cookies, and JWKS keys are never cached at the edge.

4. **Match `TRUST_PROXY` to your exact proxy chain**:

| Deployment Path | Hop Chain | `TRUST_PROXY` | Client IP (`req.ip`) Behavior |
| --- | --- | --- | --- |
| Direct container / `start-dev` | Internal Nginx → Core | `1` *(default)* | Reads direct peer IP |
| DNS-only VPS (`Grey Cloud`) | Host Nginx → Internal Nginx → Core | `2` | Strips Host & Internal Nginx |
| Cloudflare (`Orange Cloud`) + VPS | Cloudflare → Host Nginx → Internal Nginx → Core | `3` | Strips CF, Host & Internal Nginx |

5. **Run the 4-step verification checks** (testing local container, Host Nginx `:443` directly bypassing Cloudflare, and the live public Cloudflare endpoint):

@terminal{title="Verify Nginx, local :8080, direct :443, and Cloudflare HTTPS" frame="macos" prompt="$" comment="#"}
# 1. Validate and reload Nginx
$ sudo nginx -t && sudo systemctl reload nginx

# 2. Check local AngkorGate container directly (Expected: HTTP 307 -> /login or /setup)
$ curl -I http://127.0.0.1:8080

# 3. Check Nginx port 443 directly, bypassing Cloudflare (Expected: HTTP 307 -> /login or /setup)
$ curl -I --resolve auth.yourdomain.com:443:127.0.0.1 https://auth.yourdomain.com

# 4. Check live public endpoint through Cloudflare (Expected: HTTP 307 -> /login or /setup)
$ curl -I https://auth.yourdomain.com
@end

### Complete `/setup`, Upgrades & Backups

Open `https://auth.yourdomain.com/setup` to finish onboarding:
1. **Database Settings**: Enter PostgreSQL host `angkorgate-db` (or `postgres` in Compose), port `5432`, user `angkorgate`, your password, and database `angkorgate`. Click **Test Database Connection**.
2. **Cache Settings**: Select **Redis**, enter host `angkorgate-redis` (or `redis` in Compose) and port `6379`, then click **Test Redis Connection**.
3. **General & Application Settings**: Set **Server Base URL** to `https://auth.yourdomain.com` (because `--hostname=https://auth.yourdomain.com` was passed, `AG_COOKIE_SECURE_AUTO=true` automatically enforces `COOKIE_SECURE=true`).
4. **Administrator Account**: Create the permanent root `ADMIN` user. AngkorGate runs all 43 PostgreSQL migrations, saves AES-256-GCM encrypted credentials to `/data/config.json` (`0600`), swaps live into `AppModule`, and locks `/setup` (`403 Forbidden`).

**Upgrades & Backups:**

@terminal{title="Upgrade image and back up PostgreSQL + /data volumes" frame="macos" prompt="$" comment="#"}
# Zero-config upgrade (keeps /data, /uploads, and Postgres intact; runs new migrations on boot)
$ cd /opt/angkorgate && docker compose pull && docker compose up -d

# Back up PostgreSQL database
$ docker compose exec -T postgres pg_dump -U angkorgate -Fc angkorgate > "angkorgate-$(date +%F).dump"

# Back up /data (.angkorgate-secrets.env, config.json, oidc-keys/private.pem)
$ docker run --rm -v angkorgate_data:/data:ro -v "$PWD":/backup alpine \
  tar czf "/backup/angkorgate-data-$(date +%F).tar.gz" -C /data .
@end

@end

## Troubleshooting Checklist

| Symptom | Root Cause | Fix |
| --- | --- | --- |
| `ssh: Permission denied (publickey)` or `No such file` | Relative key path not found or `.pem` permissions too open | Pass full path to `.pem` and run `chmod 400 /path/to/key.pem` |
| `nginx: [emerg] unknown "connection_upgrade" variable` | Missing `$connection_upgrade` map | Create `/etc/nginx/conf.d/websocket-map.conf` with `map $http_upgrade $connection_upgrade` |
| `certbot --nginx` fails (`cannot load certificate "/etc/ssl/cloudflare/origin.pem"`) | Cloudflare Origin CA `:443` block was left in `sites-enabled` before running Certbot | Start with the clean HTTP-only `:80` block first, verify `nginx -t`, then run `certbot --nginx` |
| Domain serves Nginx welcome page instead of AngkorGate | `/etc/nginx/sites-enabled/default` is still active or `angkorgate.conf` is not symlinked | Run `sudo rm -f /etc/nginx/sites-enabled/default`, `ln -sf` `angkorgate.conf`, and reload Nginx |
| `ERR_TOO_MANY_REDIRECTS` / `301 Moved Permanently` loop | Cloudflare SSL/TLS is **Flexible** (hits `:80`) **or** the `:443` server block contains a stray `return 301 https://$host$request_uri;` | Set Cloudflare SSL/TLS to **Full (Strict)**, remove any `return 301` inside `:443`, and test directly via `curl -I --resolve <domain>:443:127.0.0.1 https://<domain>` |
| `nginx: [warn] the "listen ... http2" directive is deprecated` | Legacy `listen 443 ssl http2;` syntax on Nginx 1.25+ | Replace with `listen 443 ssl; listen [::]:443 ssl; http2 on;` |
| Users rate-limited together / wrong IP in audit logs | `TRUST_PROXY` is `1` instead of `2` or `3` | Set `TRUST_PROXY=3` behind Cloudflare + Nginx (`2` if DNS-only) |
| `502 Bad Gateway` on `/oidc/auth` or `/login` | OIDC redirect/cookie headers exceed Nginx's default 4 KB buffer, or container is booting | Keep `proxy_buffer_size 16k;` and `proxy_buffers 4 16k;` in Host Nginx; check `docker compose logs angkorgate` |
| OIDC `redirect_uri` or `issuer` shows `http://` | Outer proxy omitted `X-Forwarded-Proto` or `Server Base URL` uses `http://` | Verify `X-Forwarded-Proto $scheme;` and `X-Forwarded-Host $host;`, and boot with `--hostname=https://auth.yourdomain.com` |

## Next Steps

@linkcard{title="Kubernetes on VPS (K3s + Traefik)" href="/installation/kubernetes-vps/" description="Run multi-replica AngkorGate on VPS nodes with K3s, Traefik HelmChartConfig, and Origin CA or cert-manager TLS."}
@linkcard{title="Docker (start-dev & Production)" href="/installation/docker-compose/" description="Reference all unified container entrypoint flags, /data files, and environment variable overrides."}
