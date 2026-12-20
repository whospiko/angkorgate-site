#!/usr/bin/env sh
set -eu

MPRESS_VERSION="${MPRESS_VERSION:-v1.0.34}"

if ! command -v mpress >/dev/null 2>&1; then
  OS="$(uname -s | tr '[:upper:]' '[:lower:]')"
  RAW_ARCH="$(uname -m)"
  case "$RAW_ARCH" in
    x86_64|amd64) ARCH="amd64" ;;
    arm64|aarch64) ARCH="arm64" ;;
    *) echo "Unsupported arch: $RAW_ARCH" >&2; exit 1 ;;
  esac

  BIN_DIR="/tmp/mpress-bin"
  mkdir -p "$BIN_DIR"
  curl -fsSL "https://github.com/leaanthony/mpress/releases/download/${MPRESS_VERSION}/mpress-${OS}-${ARCH}.tar.gz" \
    | tar -xz -C "$BIN_DIR" mpress
  chmod +x "$BIN_DIR/mpress"
  PATH="$BIN_DIR:$PATH"
  export PATH
fi

EFFECTIVE_DOCS_URL="${DOCS_BASE_URL:-}"
if [ -z "$EFFECTIVE_DOCS_URL" ] && [ -n "${VERCEL_PROJECT_PRODUCTION_URL:-}" ]; then
  EFFECTIVE_DOCS_URL="https://${VERCEL_PROJECT_PRODUCTION_URL}"
fi
EFFECTIVE_DOCS_URL="${EFFECTIVE_DOCS_URL%/}"
EFFECTIVE_SHOWCASE_URL="${SHOWCASE_URL:-}"
EFFECTIVE_SHOWCASE_URL="${EFFECTIVE_SHOWCASE_URL%/}"

BACKUP_FILE=""
cleanup() {
  if [ -n "$BACKUP_FILE" ] && [ -f "$BACKUP_FILE" ]; then
    mv "$BACKUP_FILE" mpress.yaml
  fi
}
trap cleanup EXIT INT TERM

if [ -n "$EFFECTIVE_DOCS_URL" ] || [ -n "$EFFECTIVE_SHOWCASE_URL" ]; then
  BACKUP_FILE="$(mktemp)"
  cp mpress.yaml "$BACKUP_FILE"
  TMP_YAML="$(mktemp)"
  DOCS_URL="$EFFECTIVE_DOCS_URL" SHOWCASE_TARGET="$EFFECTIVE_SHOWCASE_URL" awk '
    {
      if (in_showcase && $0 ~ /^[[:space:]]*url:[[:space:]]*/) {
        if (ENVIRON["SHOWCASE_TARGET"] != "") {
          sub(/url:.*/, "url: " ENVIRON["SHOWCASE_TARGET"])
        }
        in_showcase = 0
      } else if ($0 ~ /^[[:space:]]*-[[:space:]]*label:[[:space:]]*Showcase[[:space:]]*$/) {
        in_showcase = 1
      } else if (in_showcase && $0 ~ /^[[:space:]]*-[[:space:]]*label:/) {
        in_showcase = 0
      }
      if ($0 ~ /^[[:space:]]*baseURL:[[:space:]]*/ && ENVIRON["DOCS_URL"] != "") {
        sub(/baseURL:.*/, "baseURL: " ENVIRON["DOCS_URL"])
      }
      print
    }
  ' mpress.yaml > "$TMP_YAML"
  mv "$TMP_YAML" mpress.yaml
fi

mpress build --strict
mpress check site --json
