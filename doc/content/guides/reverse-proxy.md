---
title: Nginx & Cloudflare Reverse Proxy
description: Deploy AngkorGate Core and Console behind a single HTTPS domain with Nginx, Cloudflare Full (Strict) SSL, proxy buffering off, and Docker bridge.
order: 3
---

For production deployments running separate `angkorgate-core` and `angkorgate-console` processes or containers, place **Nginx** in front of `angkorgate-core` and `angkorgate-console` under a single public origin (for example, `https://auth.example.com`). Both internal services—along with PostgreSQL and Redis—stay isolated inside a private Docker bridge network (`angkorgate-net`).

@note{type="info" title="Using the unified Docker image (`ghcr.io/whospiko/angkorgate:latest`)?"}
The unified GHCR image already runs an internal Nginx gateway on `:8080` that handles `/oidc/*`, `/api/*`, and Console `:4000` routing. If you are deploying the unified image on a single VPS, follow [VPS Hosting](/installation/vps-hosting/) to proxy a single `location /` block to `127.0.0.1:8080` with `TRUST_PROXY=3` (behind Cloudflare) or `TRUST_PROXY=2` (DNS-only).
@end

## Unified Gateway Architecture

```d2 title="Nginx + Cloudflare Unified Reverse Proxy Gateway"
direction: down

Client: "Browser / OIDC Client"
CF: "Cloudflare Edge (WAF / Full Strict SSL)"
Nginx: "Nginx Reverse Proxy (:443)"
Core: "angkorgate-core:8080 (Private)"
Console: "angkorgate-console:4000 (Private)"
DB: "PostgreSQL (:5432)"
Redis: "Redis (:6379)"

Client -> CF: "HTTPS"
CF -> Nginx: "Encrypted Origin HTTPS"
Nginx -> Core: "/oidc/*, /api/*, /.well-known/*"
Nginx -> Console: "/* (UI, SSR, Static Assets)"
Core -> DB: "TypeORM"
Core -> Redis: "Cache & Sessions"
```

### Why Use a Single-Origin Gateway?
1. **Zero Direct Attack Surface**: PostgreSQL, Redis, Core (`:8080`), and Console (`:4000`) bind no public ports.
2. **Zero CORS Friction**: Console and Core share one origin, eliminating cross-origin preflight requests and third-party cookie restrictions.
3. **Strict OIDC Compliance**: `OIDC_ISSUER` (`https://auth.example.com/oidc`) matches the public URL contacted by every client application.

## Nginx Gateway Configuration

`OidcService` configures `oidc.proxy = true`, so `oidc-provider` relies on accurate `X-Forwarded-Proto`, `X-Forwarded-Host`, and `X-Forwarded-Port` headers from Nginx:

```nginx {title="nginx/nginx.conf"}
upstream core_backend {
    server angkorgate-core:8080;
    keepalive 32;
}

upstream console_frontend {
    server angkorgate-console:4000;
    keepalive 32;
}

server {
    listen 80;
    listen [::]:80;
    server_name auth.example.com;

    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name auth.example.com;

    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    add_header X-Content-Type-Options nosniff always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # 1. OIDC Discovery & Protocol Routes -> angkorgate-core
    location /oidc/ {
        proxy_pass http://core_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
        proxy_buffering off;
        proxy_read_timeout 90;
    }

    # 2. REST API Endpoints -> angkorgate-core
    location /api/ {
        proxy_pass http://core_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
    }

    # 3. Well-Known OpenID Configuration -> angkorgate-core
    location /.well-known/ {
        proxy_pass http://core_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
    }

    # 4. Next.js Console & Login UI -> angkorgate-console
    location / {
        proxy_pass http://console_frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;

        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## Cloudflare SSL & DNS Checklist

@steps
### Configure DNS
Create a proxied (Orange Cloud) `A` record pointing `auth.example.com` (or your subdomain) to your server's public IP.

### Set SSL/TLS Mode to Full (Strict)
In the Cloudflare Dashboard under **SSL/TLS**, select **Full (Strict)** and install a Cloudflare Origin CA certificate (or Let's Encrypt cert) at `/etc/nginx/ssl/cert.pem` and `/etc/nginx/ssl/key.pem`.

@note{type="important" title="Avoid Flexible SSL & stray 443 redirects"}
Do not use Cloudflare **Flexible** mode—it sends plain HTTP to Nginx `:80`, triggering an infinite `301` loop and breaking `oidc-provider` HTTPS issuer validation. Also confirm `/etc/nginx/sites-enabled/default` is removed, `/etc/nginx/conf.d/websocket-map.conf` defines `$connection_upgrade`, and your `:443` server block contains no `return 301` directive (`curl -I --resolve auth.example.com:443:127.0.0.1 https://auth.example.com` bypasses Cloudflare to verify Nginx directly).
@end

### Align Environment Variables
Ensure `angkorgate-core` sets `APP_WEB_URL=https://auth.example.com`, `CONSOLE_URL=https://auth.example.com`, `OIDC_ISSUER=https://auth.example.com/oidc`, and `WEBAUTHN_ORIGINS=https://auth.example.com`, while `angkorgate-console` sets `NEXT_PUBLIC_CORE_API_URL=https://auth.example.com`, `NEXT_PUBLIC_CONSOLE_URL=https://auth.example.com`, and `CORE_API_URL=http://angkorgate-core:8080`.
@end

## Optional: Multi-Subdomain Enterprise Topology (`auth.`, `signin.`, `id.`, `profile.`)

@note{type="info" title="Optional: Single-Subdomain Remains the Default"}
Splitting across four subdomains is **completely optional**. If you only configure a single domain (for example `--hostname=https://auth.example.com` or `AG_PUBLIC_URL=https://auth.example.com`) and leave `SIGNIN_URL`, `PROFILE_URL`, and `COOKIE_DOMAIN` unset, AngkorGate continues to serve the Admin Console, Sign-In Portal, Account Portal, and OIDC Issuer from that single host with zero extra settings.
@end

For production deployments that optionally separate administrative access, interactive login flows, OIDC protocol endpoints, and self-service user settings across dedicated subdomains, run AngkorGate behind a single wildcard or multi-host TLS server block:

| Subdomain | Purpose | Key Variable |
| --- | --- | --- |
| `https://auth.example.com` | Identity & Access Admin Console (`/dashboard`, `/apps`, `/rbac`) | `CONSOLE_URL` |
| `https://signin.example.com` | Hosted Login, Registration, Verify Email & OIDC Interactions | `SIGNIN_URL`, `APP_WEB_URL` |
| `https://id.example.com` | OIDC Issuer (`/.well-known/*`, `/oidc/*`) & Core API Gateway | `OIDC_ISSUER=https://id.example.com/oidc`, `PUBLIC_CORE_URL` |
| `https://profile.example.com` | Self-Service Account & Security Portal (`/account`) | `PROFILE_URL` |

### 1. Environment Variables (Docker / Compose / K3s)

Set `COOKIE_DOMAIN` to your parent domain (leading dot) so session cookies (`angkorgate_token`, `angkorgate_refresh_token`, `_interaction`, `_session`) roam securely across all four subdomains, and bind `WEBAUTHN_RP_ID` to the registrable parent domain (`example.com`) so Passkeys work consistently on both `signin.example.com` and `profile.example.com`:

```yaml
services:
  angkorgate:
    image: ghcr.io/whospiko/angkorgate:latest
    ports:
      - "127.0.0.1:8080:8080"
    command: ["start"]
    environment:
      CONSOLE_URL: https://auth.example.com
      SIGNIN_URL: https://signin.example.com
      PROFILE_URL: https://profile.example.com
      PUBLIC_CORE_URL: https://id.example.com
      OIDC_ISSUER: https://id.example.com/oidc
      APP_WEB_URL: https://signin.example.com
      COOKIE_DOMAIN: .example.com
      COOKIE_SECURE: "true"
      WEBAUTHN_RP_ID: example.com
      WEBAUTHN_ORIGINS: https://auth.example.com,https://signin.example.com,https://profile.example.com
      TRUST_PROXY: "1"
```

@note{type="important" title="Passkey RP ID & Parent Domain"}
If `WEBAUTHN_RP_ID` stays on a single subdomain (e.g. `auth.example.com`), browsers will reject passkey registration or login on `signin.example.com` and `profile.example.com`. Setting `WEBAUTHN_RP_ID=example.com` lets every subdomain under `*.example.com` share passkeys cleanly.
@end

### 2. Host Nginx & Cloudflare DNS

Create four DNS `A` records (`auth`, `signin`, `id`, `profile`) pointing to your server IP (Cloudflare Proxied + **SSL/TLS → Full (Strict)** + Origin CA cert covering `*.example.com`), and list all four hosts in your Nginx `:443` `server_name`:

```nginx
server {
    listen 443 ssl http2;
    server_name auth.example.com signin.example.com id.example.com profile.example.com;

    ssl_certificate     /etc/nginx/ssl/origin.pem;
    ssl_certificate_key /etc/nginx/ssl/origin.key;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }
}
```

### 3. Update OAuth & OIDC Endpoints

When configuring external client applications or inbound social providers (Google, GitHub, Discord, Microsoft), use:
- **Social OAuth Redirect URIs**: `https://id.example.com/auth/<provider>/callback`
- **External Client OIDC Issuer / Discovery**: `https://id.example.com/oidc/.well-known/openid-configuration`
