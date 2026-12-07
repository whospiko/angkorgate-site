---
title: Docker Compose & Production
description: Containerized deployment architecture, updating docker-compose.example.yaml for current Console ports/env vars, and production build commands.
order: 2
---

For production and staging environments, run **PostgreSQL 16**, **Redis 7**, **AngkorGate Core**, and **AngkorGate Console** together behind a TLS-terminating reverse proxy.

## Sample `docker-compose.yaml` Reference

The repository includes `docker-compose.example.yaml` as a starting blueprint.

@note{type="warning" title="Important notes about docker-compose.example.yaml"}
The checked-in `docker-compose.example.yaml` is an older template that:
- Maps `angkorgate-console` to port `3000` and passes `NEXT_PUBLIC_API_URL` instead of current `CORE_API_URL`, `NEXT_PUBLIC_CORE_API_URL`, and `NEXT_PUBLIC_CONSOLE_URL`
- Leaves `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` blank for you to populate
- Expects you to provide `Dockerfile`s inside `angkorgate-core/` and `angkorgate-console/` (none are committed by default)
@end

Use the updated Compose configuration below when deploying current builds of Core (`:8080`) and Console (`:4000`):

```yaml {title="docker-compose.yaml (updated for current Core & Console)"}
version: '3.8'

networks:
  angkorgate-net:
    driver: bridge

services:
  angkorgate-db:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_USER: ${DB_USERNAME}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME}
    volumes:
      - db-data:/var/lib/postgresql/data
    networks:
      - angkorgate-net

  angkorgate-redis:
    image: redis:7-alpine
    restart: always
    networks:
      - angkorgate-net

  angkorgate-core:
    build: ./angkorgate-core
    restart: always
    ports:
      - "8080:8080"
    environment:
      - NODE_ENV=production
      - PORT=8080
      - DB_TYPE=postgres
      - DB_HOST=angkorgate-db
      - DB_PORT=5432
      - DB_NAME=${DB_NAME}
      - DB_USERNAME=${DB_USERNAME}
      - DB_PASSWORD=${DB_PASSWORD}
      - JWT_ACCESS_SECRET=${JWT_ACCESS_SECRET}
      - JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
      - MFA_ENCRYPTION_KEY=${MFA_ENCRYPTION_KEY}
      - APP_WEB_URL=${CONSOLE_PUBLIC_URL}
      - CONSOLE_URL=${CONSOLE_PUBLIC_URL}
      - OIDC_ISSUER=${CORE_PUBLIC_URL}/oidc
      - REDIS_ENABLED=true
      - REDIS_HOST=angkorgate-redis
      - REDIS_PORT=6379
    networks:
      - angkorgate-net
    depends_on:
      - angkorgate-db
      - angkorgate-redis

  angkorgate-console:
    build: ./angkorgate-console
    restart: always
    ports:
      - "4000:4000"
    environment:
      - NODE_ENV=production
      - PORT=4000
      - CORE_API_URL=http://angkorgate-core:8080
      - NEXT_PUBLIC_CORE_API_URL=${CORE_PUBLIC_URL}
      - NEXT_PUBLIC_CONSOLE_URL=${CONSOLE_PUBLIC_URL}
    networks:
      - angkorgate-net
    depends_on:
      - angkorgate-core

volumes:
  db-data:
```

## Production Build & Launch (Bare Metal / PM2)

When running directly on Node.js 20+ without containers:

@steps
### Build all packages and apps

@terminal{title="Build SDKs, Core, and Console" frame="macos" prompt="$" comment="#"}
$ npm run build
@end

### Apply PostgreSQL migrations

@terminal{title="Run database migrations" frame="macos" prompt="$" comment="#"}
$ npm run migration:run
@end

### Start production processes

@terminal{title="Start Core + Console in production mode" frame="macos" prompt="$" comment="#"}
$ npm run start
@end
@end

## Next Step: Shield Internal Services

For production internet exposure, keep `angkorgate-db`, `angkorgate-redis`, `angkorgate-core`, and `angkorgate-console` private inside `angkorgate-net` and terminate TLS at an edge reverse proxy.

@linkcard{title="Nginx & Cloudflare Reverse Proxy Guide" href="/guides/reverse-proxy/" description="Expose Core and Console under one HTTPS origin with zero CORS friction and full OIDC compliance."}
