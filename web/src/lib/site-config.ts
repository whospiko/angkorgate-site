export const DEFAULT_SITE_URL = "https://angkorgate-web.vercel.app";
export const DOCS_SITE_URL = "https://angkorgate-site-doc.vercel.app";
export const SITE_NAME = "AngkorGate IAM";
export const OG_IMAGE_PATH = "/images/console-dashboard.png";

export const SEO_KEYWORDS = [
  "AngkorGate",
  "AngkorGate IAM",
  "IAM",
  "OIDC 1.0",
  "OAuth 2.0",
  "PKCE",
  "Passkeys",
  "WebAuthn",
  "RBAC",
  "Step-Up Auth",
  "Scoped API Keys",
  "Self-Hosted Auth",
  "NestJS",
  "Next.js",
  "Docker",
];

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function getSiteUrl(): string {
  const explicitUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicitUrl) {
    return normalizeOrigin(explicitUrl);
  }

  const vercelProdUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProdUrl) {
    return normalizeOrigin(vercelProdUrl);
  }

  return DEFAULT_SITE_URL;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
