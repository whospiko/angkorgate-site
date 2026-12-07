# syntax=docker/dockerfile:1.7

FROM debian:bookworm-slim AS builder
WORKDIR /src

ARG MPRESS_VERSION=v1.0.34
ARG TARGETARCH
ARG DOCS_BASE_URL=
ARG SHOWCASE_URL=

RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && ARCH="${TARGETARCH}" \
    && if [ -z "$ARCH" ]; then \
         case "$(uname -m)" in \
           x86_64) ARCH="amd64" ;; \
           aarch64|arm64) ARCH="arm64" ;; \
           *) echo "Unsupported arch: $(uname -m)" >&2; exit 1 ;; \
         esac; \
       fi \
    && curl -fsSL "https://github.com/leaanthony/mpress/releases/download/${MPRESS_VERSION}/mpress-linux-${ARCH}.tar.gz" \
       | tar -xz -C /usr/local/bin mpress \
    && chmod +x /usr/local/bin/mpress

COPY . .

RUN if [ -n "$DOCS_BASE_URL" ]; then \
      sed -i "s|baseURL: .*|baseURL: ${DOCS_BASE_URL}|" mpress.yaml; \
    fi \
    && if [ -n "$SHOWCASE_URL" ]; then \
      sed -i "/- label: Showcase/{n;s|url: .*|url: ${SHOWCASE_URL}|;}" mpress.yaml; \
    fi \
    && mpress build --strict \
    && mpress check site --json

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /src/site /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
