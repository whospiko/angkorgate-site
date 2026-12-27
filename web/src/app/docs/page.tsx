import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  ExternalLink,
  KeyRound,
  Minus,
  PlugZap,
  Server,
  Shield,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CopyButton } from "@/components/copy-button";
import {
  ANGKORGATE_DOCKER_TAG,
  ANGKORGATE_RELEASE_TAG,
  ANGKORGATE_RELEASE_URL,
  ANGKORGATE_RELEASE_UPDATED_AT,
  ANGKORGATE_SDK_VERSION,
  DEV_ACCOUNTS,
  DOCKER_PERSISTENT_COMMANDS,
  DOCKER_PROD_COMMANDS,
  DOCKER_PROD_K8S_SNIPPET,
  VPS_HOST_NGINX_SNIPPET,
  DOCKER_QUICKSTART_COMMANDS,
  NESTJS_APP_ENV_SNIPPET,
  NESTJS_APP_WIRING_SNIPPET,
  NEXTJS_APP_ENV_SNIPPET,
  NEXTJS_APP_WIRING_SNIPPET,
  OAUTH_ENDPOINT_NOTES,
  OAUTH_FLOW_PRESETS,
  QUICKSTART_COMMANDS,
  REPO_URL,
} from "@/lib/angkorgate-data";
import {
  getDocsSiteUrl,
  getSiteUrl,
  OG_IMAGE_PATH,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/site-config";

const DOCS_TITLE = "Documentation Hub";
const DOCS_DESCRIPTION =
  "Quickstart commands, seeded dev accounts, Connect Your Application OAuth 2.0 flow presets, Next.js and NestJS SDK wiring, and production Docker and Kubernetes deployment guides for AngkorGate IAM.";

export const metadata: Metadata = {
  title: DOCS_TITLE,
  description: DOCS_DESCRIPTION,
  alternates: {
    canonical: "/docs",
  },
  openGraph: {
    type: "article",
    url: "/docs",
    siteName: SITE_NAME,
    title: `${DOCS_TITLE} | ${SITE_NAME}`,
    description: DOCS_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1440,
        height: 900,
        alt: "AngkorGate IAM Developer Documentation Hub",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${DOCS_TITLE} | ${SITE_NAME}`,
    description: DOCS_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
};

const MPRESS_DOCS_URL = getDocsSiteUrl();

const CORE_ENV_SNIPPET = `NODE_ENV=development
PORT=8080
APP_WEB_URL=http://localhost:4000
CONSOLE_URL=http://localhost:4000
DB_TYPE=sqlite
DB_SQLITE_DATABASE=./dev.sqlite
REDIS_ENABLED=false
JWT_ACCESS_TTL=3600s
JWT_REFRESH_TTL=180d
OIDC_ISSUER=http://localhost:8080/oidc`;

const CONSOLE_ENV_SNIPPET = `CORE_API_URL=http://localhost:8080
NEXT_PUBLIC_CORE_API_URL=http://localhost:8080
NEXT_PUBLIC_CONSOLE_URL=http://localhost:4000`;

export default function DocsHubPage() {
  const siteUrl = getSiteUrl();

  const docsJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        "@id": `${siteUrl}/docs#article`,
        headline: "AngkorGate Developer Documentation Hub",
        description: DOCS_DESCRIPTION,
        url: `${siteUrl}/docs`,
        dateModified: ANGKORGATE_RELEASE_UPDATED_AT,
        author: {
          "@type": "Person",
          name: "Heng Kakada",
        },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: siteUrl,
        },
      },
      {
        "@type": "HowTo",
        "@id": `${siteUrl}/docs#howto`,
        name: "Deploy AngkorGate IAM and Connect Your Application",
        description:
          "Boot AngkorGate with Docker or Node, register an OIDC client with the right flow preset, wire @angkorgate/* SDKs, and deploy to production.",
        step: [
          {
            "@type": "HowToStep",
            position: 1,
            name: "Quickstart AngkorGate Core and Console",
            url: `${siteUrl}/docs#quickstart`,
            text: "Boot Core (:8080) and Console (:4000) via Docker start-dev or local Node SQLite mode.",
          },
          {
            "@type": "HowToStep",
            position: 2,
            name: "Connect Your Application",
            url: `${siteUrl}/docs#connect-app`,
            text: "Register an OIDC client in Console /apps, pick SPA / React, Confidential Web, or M2M Service preset, set exact Redirect URIs, Web Origins, and scopes, and wire @angkorgate/nextjs or @angkorgate/nestjs.",
          },
          {
            "@type": "HowToStep",
            position: 3,
            name: "Deploy Production Docker or Kubernetes",
            url: `${siteUrl}/docs#deployment`,
            text: "Run zero-env start mode (or explicit PostgreSQL 16 + Redis 7 env overrides) with persistent /data volume, optional HTTPS reverse proxy, and /setup wizard onboarding.",
          },
        ],
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(docsJsonLd) }}
      />
      <SiteHeader />
      <main className="flex-1">
        {/* Top grey header band */}
        <section className="border-b border-[#e8eaed] bg-[var(--surface-grey)] py-12 sm:py-16 dark:border-border">
          <div className="mx-auto max-w-5xl space-y-5 px-4 sm:px-6 lg:px-8">
            <Button
              variant="ghost"
              size="sm"
              render={<Link href="/" />}
              className="gap-1.5 rounded-[4px] px-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              Back to Overview
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <Badge className="rounded-[4px] bg-accent font-mono text-xs text-primary hover:bg-accent">
                AngkorGate Docs Hub
              </Badge>
              <a
                href={ANGKORGATE_RELEASE_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[4px] border border-primary/30 bg-background px-2.5 py-0.5 font-mono text-xs text-primary hover:bg-accent"
              >
                Release {ANGKORGATE_RELEASE_TAG} • SDK v{ANGKORGATE_SDK_VERSION}
                <ExternalLink className="size-3" />
              </a>
              <Badge variant="outline" className="rounded-[4px] bg-background font-mono text-xs">
                GHCR :{ANGKORGATE_DOCKER_TAG}
              </Badge>
              <Badge variant="outline" className="rounded-[4px] bg-background font-mono text-xs">
                Core :8080 • Console :4000
              </Badge>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[4px] border border-border bg-background px-2.5 py-0.5 font-mono text-xs text-primary hover:bg-accent"
              >
                github.com/whospiko/angkorgate
                <ExternalLink className="size-3" />
              </a>
            </div>

            <h1 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              AngkorGate Developer Documentation
            </h1>
            <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
              Launch the dedicated M-Press documentation site or reference the
              verified quickstart, environment config, and seeded SQLite dev
              accounts below.
            </p>

            {/* 3 Portal Cards */}
            <div className="grid gap-4 pt-2 md:grid-cols-3">
              <Card className="osg-card-hover overflow-hidden rounded-[8px] border border-border bg-background shadow-none">
                <div className="flex h-16 items-center gap-2.5 border-b border-border/60 bg-[#e8f0fe] px-5 dark:bg-[#1e3a5f]">
                  <BookOpen className="size-5 text-[#1a73e8] dark:text-[#8ab4f8]" />
                  <span className="font-mono text-xs font-medium text-[#1967d2] dark:text-[#8ab4f8]">
                    M-Press Site
                  </span>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-medium">
                    M-Press Documentation
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    Structured guides, tutorials, SDK references, and search
                    built with M-Press in{" "}
                    <code className="font-mono">angkorgate-site/doc</code>.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <a
                    href={MPRESS_DOCS_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[4px] bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Open M-Press Docs
                    <ExternalLink className="size-3.5" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/guides/ai-agent-integration/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-primary/30 bg-accent px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
                  >
                    AI Agent Integration Playbooks (.md)
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href="/ai/nextjs.md"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  >
                    Raw Next.js Agent Prompt (/ai/nextjs.md)
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/installation/vps-hosting/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  >
                    VPS Hosting: Docker + Nginx + Cloudflare
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/installation/kubernetes-vps/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  >
                    Kubernetes on VPS: K3s + Traefik + Cloudflare
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/architecture/security-and-testing/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-[#ceead6] bg-[#e6f4ea] px-3 text-xs font-medium text-[#137333] transition-colors hover:bg-[#ceead6]/70 dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995]"
                  >
                    Security Testing &amp; DevSecOps
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/installation/kubernetes/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  >
                    Kubernetes Deployment Guide
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL}/guides/telegram-alerts`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  >
                    Dual-Bot Live Telegram Alerts Guide
                    <ExternalLink className="size-3" />
                  </a>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    Serve locally: <code>cd doc &amp;&amp; mpress dev --port 4173</code>
                  </p>
                </CardContent>
              </Card>

              <Card className="osg-card-hover overflow-hidden rounded-[8px] border border-border bg-background shadow-none">
                <div className="flex h-16 items-center gap-2.5 border-b border-border/60 bg-[#e6f4ea] px-5 dark:bg-[#193b27]">
                  <Server className="size-5 text-[#137333] dark:text-[#81c995]" />
                  <span className="font-mono text-xs font-medium text-[#137333] dark:text-[#81c995]">
                    Console API Explorer
                  </span>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-medium">
                    Console Swagger Explorer
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    Interactive API explorer and OIDC discovery inspector built into{" "}
                    <code className="font-mono">angkorgate-console</code>.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="rounded-[6px] border border-border bg-muted/50 px-3 py-2 font-mono text-xs text-foreground">
                    http://localhost:4000/api-explorer
                  </p>
                </CardContent>
              </Card>

              <Card className="osg-card-hover overflow-hidden rounded-[8px] border border-border bg-background shadow-none">
                <div className="flex h-16 items-center gap-2.5 border-b border-border/60 bg-[#fef7e0] px-5 dark:bg-[#3d3116]">
                  <Shield className="size-5 text-[#b06000] dark:text-[#fdd663]" />
                  <span className="font-mono text-xs font-medium text-[#b06000] dark:text-[#fdd663]">
                    OpenAPI &amp; OIDC
                  </span>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-medium">
                    Swagger &amp; Discovery
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    OpenAPI 3.0 spec with auto-auth in Core and standard OIDC
                    discovery metadata.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-1.5 font-mono text-[11px] text-muted-foreground">
                  <p>http://localhost:8080/api</p>
                  <p>http://localhost:8080/api-json</p>
                  <p>http://localhost:8080/oidc/.well-known/openid-configuration</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Reference Sections on white band */}
        <section className="bg-background py-12 sm:py-16">
          <div className="mx-auto max-w-5xl space-y-12 px-4 sm:px-6 lg:px-8">
            {/* Quickstart */}
            <div id="quickstart" className="scroll-mt-24 space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-2xl font-normal tracking-tight">
                    <Terminal className="size-5 text-primary" />
                    1. Single-Command Docker &amp; Local Quickstart
                  </h2>
                  <CopyButton value={DOCKER_QUICKSTART_COMMANDS} label="Copy Docker" />
                </div>
                <pre className="overflow-x-auto rounded-[8px] border border-border bg-[var(--surface-grey)] p-4 font-mono text-xs leading-6 text-foreground">
                  <code>{DOCKER_QUICKSTART_COMMANDS}</code>
                </pre>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-xs text-muted-foreground">
                    Persistent <code>/data</code> volume + custom bootstrap admin &amp; <code>--hostname</code>:
                  </span>
                  <CopyButton value={DOCKER_PERSISTENT_COMMANDS} label="Copy" />
                </div>
                <pre className="overflow-x-auto rounded-[8px] border border-border bg-[var(--surface-grey)] p-4 font-mono text-xs leading-6 text-foreground">
                  <code>{DOCKER_PERSISTENT_COMMANDS}</code>
                </pre>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-medium text-muted-foreground">
                    Or run directly from source in SQLite dev mode (Core :8080 + Console :4000):
                  </span>
                  <CopyButton value={QUICKSTART_COMMANDS} label="Copy Node" />
                </div>
                <pre className="overflow-x-auto rounded-[8px] border border-border bg-[var(--surface-grey)] p-4 font-mono text-xs leading-6 text-foreground">
                  <code>{QUICKSTART_COMMANDS}</code>
                </pre>
              </div>
            </div>

            {/* Seeded Dev Accounts */}
            <div id="dev-accounts" className="scroll-mt-24 space-y-4">
              <div className="space-y-1">
                <h2 className="text-2xl font-normal tracking-tight">
                  2. Default Dev Accounts (SQLite Boot)
                </h2>
                <p className="text-sm text-muted-foreground">
                  Clean SQLite boot seeds all 8 system roles with default password{" "}
                  <code className="rounded-[4px] bg-muted px-1.5 py-0.5 font-mono text-foreground">
                    admin1234
                  </code>{" "}
                  and the Console OIDC client (<code className="font-mono">angkorgate-console</code>);{" "}
                  <code className="font-mono">demo-app</code> is opt-in via{" "}
                  <code className="font-mono">SEED_DEMO_APPS=true</code>. Passkeys (
                  <code className="font-mono">WEBAUTHN_ENABLED</code>) and Magic Link / OTP (
                  <code className="font-mono">PASSWORDLESS_*_ENABLED</code>) are disabled (
                  <code className="font-mono">false</code>) by default on fresh boot and can be enabled in{" "}
                  <code className="font-mono">Settings → Environment</code> (alongside Live Dual-Bot Telegram Alerting).
                </p>
              </div>
              <div className="overflow-x-auto rounded-[8px] border border-border bg-background">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-[var(--surface-grey)] font-mono text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Capabilities</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/80">
                    {DEV_ACCOUNTS.map((acc) => (
                      <tr key={acc.role} className="hover:bg-muted/30">
                        <td className="px-4 py-2.5 font-mono font-medium text-primary">
                          {acc.role}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-foreground">
                          {acc.email}
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground">
                          {acc.access}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Connect Your Application */}
            <div id="connect-app" className="min-w-0 scroll-mt-24 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-2xl font-normal tracking-tight">
                    <PlugZap className="size-5 text-primary" />
                    3. Connect Your Application
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Create a client in Console (<code className="font-mono">/apps</code>), select the OAuth 2.0 flow preset matching your runtime, configure redirect URIs &amp; CORS Web Origins, and wire the SDK.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/guides/oauth-client-types/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-primary/30 bg-accent px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent/80"
                  >
                    OAuth Client Types Guide
                    <ExternalLink className="size-3.5" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/guides/connect-your-app`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent"
                  >
                    Full Connect Your App Guide
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              </div>

              {/* 3 OAuth 2.0 Flow Presets */}
              <div className="overflow-hidden rounded-[8px] border border-border bg-background">
                <div className="border-b border-border bg-[var(--surface-grey)] px-4 py-2.5 font-mono text-xs text-muted-foreground">
                  OAuth 2.0 &amp; Security Flow Presets (Console → /apps → Section 3)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-xs">
                    <thead className="border-b border-border bg-muted/40 font-mono text-[11px] text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2.5">Preset</th>
                        <th className="px-3 py-2.5">Confidential Client</th>
                        <th className="px-3 py-2.5">Authorization Code</th>
                        <th className="px-3 py-2.5">Direct Access Grants</th>
                        <th className="px-3 py-2.5">Service Accounts (M2M)</th>
                        <th className="px-3 py-2.5">Enforce PKCE (S256)</th>
                        <th className="px-4 py-2.5">Credentials &amp; Use Case</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/80">
                      {OAUTH_FLOW_PRESETS.map((preset) => {
                        const renderToggle = (enabled: boolean) =>
                          enabled ? (
                            <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#e6f4ea] px-2 py-0.5 font-mono text-[11px] font-medium text-[#137333] dark:bg-[#193b27] dark:text-[#81c995]">
                              <Check className="size-3" /> ON
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-[4px] bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                              <Minus className="size-3" /> OFF
                            </span>
                          );
                        return (
                          <tr key={preset.name} className="hover:bg-muted/20">
                            <td className="px-4 py-3 font-mono font-medium text-primary">
                              {preset.name}
                            </td>
                            <td className="px-3 py-3">{renderToggle(preset.confidentialClient)}</td>
                            <td className="px-3 py-3">{renderToggle(preset.authorizationCode)}</td>
                            <td className="px-3 py-3">{renderToggle(preset.directAccessGrants)}</td>
                            <td className="px-3 py-3">{renderToggle(preset.serviceAccountsM2m)}</td>
                            <td className="px-3 py-3">{renderToggle(preset.enforcePkce)}</td>
                            <td className="px-4 py-3 text-muted-foreground">
                              <span className="block font-medium text-foreground">{preset.useCase}</span>
                              <span className="font-mono text-[11px]">{preset.credentials}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* When to Use Which: SPA vs Confidential Client vs M2M Service */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-medium tracking-tight text-foreground">
                      SPA vs Confidential Client vs M2M Service — When to Use Which
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Match your Console <code className="font-mono text-foreground">/apps</code> preset to whether the runtime can safely hold a <code className="font-mono text-foreground">client_secret</code> and whether a human signs in.
                    </p>
                  </div>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/guides/oauth-client-types/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
                  >
                    /guides/oauth-client-types/
                    <ExternalLink className="size-3" />
                  </a>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  {OAUTH_FLOW_PRESETS.map((preset) => {
                    const toggleTags = [
                      { label: "Confidential", on: preset.confidentialClient },
                      { label: "Auth Code", on: preset.authorizationCode },
                      { label: "Direct Grants", on: preset.directAccessGrants },
                      { label: "M2M", on: preset.serviceAccountsM2m },
                      { label: "PKCE S256", on: preset.enforcePkce },
                    ];

                    return (
                      <Card
                        key={preset.name}
                        className="flex min-w-0 flex-col rounded-[8px] border border-border bg-background shadow-none"
                      >
                        <CardHeader className="space-y-1.5 pb-2">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <CardTitle className="font-mono text-sm font-medium text-primary">
                              {preset.name}
                            </CardTitle>
                            <Badge
                              variant="outline"
                              className="rounded-[4px] font-mono text-[10px]"
                            >
                              {preset.clientKind}
                            </Badge>
                          </div>
                          <CardDescription className="text-xs leading-relaxed">
                            {preset.whenToUse}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col justify-between space-y-3 text-xs leading-relaxed text-muted-foreground">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap gap-1">
                              {toggleTags.map((t) => (
                                <span
                                  key={t.label}
                                  className={
                                    t.on
                                      ? "rounded-[4px] bg-[#e6f4ea] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#137333] dark:bg-[#193b27] dark:text-[#81c995]"
                                      : "rounded-[4px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                                  }
                                >
                                  {t.label}: {t.on ? "ON" : "OFF"}
                                </span>
                              ))}
                            </div>
                            <p>
                              <strong className="text-foreground">How it works:</strong>{" "}
                              {preset.howItWorks}
                            </p>
                          </div>
                          <div className="space-y-1.5 border-t border-border/70 pt-2.5">
                            <p className="font-mono text-[11px] text-foreground">
                              {preset.endpointSummary}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              <strong className="text-foreground">SDK:</strong>{" "}
                              {preset.sdkSummary}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>

                <div className="grid gap-3 rounded-[8px] border border-border bg-[var(--surface-grey)] p-4 text-xs md:grid-cols-3">
                  {OAUTH_ENDPOINT_NOTES.map((item) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {item.label}
                        </span>
                        <code className="rounded-[4px] bg-background px-1.5 py-0.5 font-mono text-[11px] text-primary">
                          {item.endpoint}
                        </code>
                      </div>
                      <p className="leading-relaxed text-muted-foreground">
                        {item.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Redirect URIs, Web Origins, Scopes & API Key vs M2M Separation */}
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="min-w-0 rounded-[8px] border border-border bg-background shadow-none">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      Redirect URIs, Web Origins &amp; Scopes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                    <p>
                      <strong className="text-foreground">Valid Redirect URIs:</strong> Register exact callback URLs (e.g., <code className="font-mono text-foreground">http://localhost:3000/callback</code>) — avoid wildcards in production.
                    </p>
                    <p>
                      <strong className="text-foreground">Post-Logout Redirect URIs:</strong> Add allowed return URLs for RP-Initiated Logout (<code className="font-mono text-foreground">/oidc/session/end</code>).
                    </p>
                    <p>
                      <strong className="text-foreground">Web Origins (CORS):</strong> Required for browser SPAs (<code className="font-mono text-foreground">http://localhost:5173</code>, <code className="font-mono text-foreground">https://app.example.com</code>) so PKCE <code className="font-mono text-foreground">POST /oidc/token</code> passes CORS.
                    </p>
                    <p>
                      <strong className="text-foreground">Scopes:</strong> Default <code className="font-mono text-foreground">openid profile email roles offline_access</code>; optionally add <code className="font-mono text-foreground">permissions</code> or <code className="font-mono text-foreground">phone</code>.
                    </p>
                  </CardContent>
                </Card>

                <Card className="min-w-0 rounded-[8px] border border-border bg-background shadow-none">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-sm font-medium">
                      <KeyRound className="size-4 text-primary" />
                      API Keys (<code className="font-mono">x-api-key</code>) vs M2M <code className="font-mono">client_credentials</code>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                    <p>
                      <strong className="text-foreground">Keep Browser &amp; Backend Clients Separate:</strong> Never put a <code className="font-mono text-foreground">client_secret</code> or <code className="font-mono text-foreground">ag_live_</code> key in client-side code. Use <code className="font-mono text-foreground">SPA / React</code> in browsers and <code className="font-mono text-foreground">M2M Service</code> on servers.
                    </p>
                    <p>
                      <strong className="text-foreground">M2M <code className="font-mono text-foreground">client_credentials</code>:</strong> Issues short-lived OAuth JWTs (<code className="font-mono text-foreground">Authorization: Bearer ...</code>) verified locally by microservices via <code className="font-mono text-foreground">/oidc/jwks</code> (<code className="font-mono text-foreground">useJwks: true</code>).
                    </p>
                    <p>
                      <strong className="text-foreground">Scoped API Keys (<code className="font-mono text-foreground">x-api-key: ag_live_...</code>):</strong> Machine keys built in dedicated <code className="font-mono text-foreground">/api-keys/new</code> &amp; <code className="font-mono text-foreground">/api-keys/[id]/edit</code> flows for direct Core Users, Roles &amp; Permissions Open API access with HTTP method matrices, granular <code className="font-mono text-foreground">allowedEndpoints</code> group filters, and PII field redaction.
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Copyable .env & Starter Wiring for Next.js & NestJS */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0 space-y-4">
                  <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                      <span>Next.js App — .env.local (@angkorgate/nextjs)</span>
                      <CopyButton value={NEXTJS_APP_ENV_SNIPPET} label="Copy" />
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                      <code>{NEXTJS_APP_ENV_SNIPPET}</code>
                    </pre>
                  </div>
                  <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                      <span>Next.js Starter — Provider + Callback + Middleware</span>
                      <CopyButton value={NEXTJS_APP_WIRING_SNIPPET} label="Copy" />
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                      <code>{NEXTJS_APP_WIRING_SNIPPET}</code>
                    </pre>
                  </div>
                </div>

                <div className="min-w-0 space-y-4">
                  <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                      <span>NestJS API — .env (@angkorgate/nestjs)</span>
                      <CopyButton value={NESTJS_APP_ENV_SNIPPET} label="Copy" />
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                      <code>{NESTJS_APP_ENV_SNIPPET}</code>
                    </pre>
                  </div>
                  <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background">
                    <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                      <span>NestJS Starter — AngkorGateModule.forRootAsync</span>
                      <CopyButton value={NESTJS_APP_WIRING_SNIPPET} label="Copy" />
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                      <code>{NESTJS_APP_WIRING_SNIPPET}</code>
                    </pre>
                  </div>
                </div>
              </div>
            </div>

            {/* Environment Variables & Deployment */}
            <div id="deployment" className="scroll-mt-24 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-2xl font-normal tracking-tight">
                    4. Docker Production (start), Kubernetes &amp; Environment
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Unified image runs internal Nginx on <code className="font-mono text-foreground">:8080</code>. Set{" "}
                    <code className="font-mono text-foreground">TRUST_PROXY=1</code> (internal Nginx only),{" "}
                    <code className="font-mono text-foreground">TRUST_PROXY=2</code> (VPS Nginx or K3s Traefik), or{" "}
                    <code className="font-mono text-foreground">TRUST_PROXY=3</code> (behind Cloudflare Orange Cloud).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/guides/ai-agent-integration/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-primary/30 bg-accent px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
                  >
                    AI Agent Integration Playbooks (.md)
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href="/ai/nextjs.md"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[4px] border border-border bg-background px-3 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  >
                    Raw Next.js Agent Prompt (/ai/nextjs.md)
                    <ExternalLink className="size-3" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/installation/vps-hosting/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-primary/30 bg-accent px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent/80"
                  >
                    VPS Hosting: Docker + Nginx + Cloudflare
                    <ExternalLink className="size-3.5" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/installation/kubernetes-vps/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-primary/30 bg-accent px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent/80"
                  >
                    Kubernetes on VPS: K3s + Traefik + Cloudflare
                    <ExternalLink className="size-3.5" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/architecture/security-and-testing/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#ceead6] bg-[#e6f4ea] px-3 py-1.5 text-xs font-medium text-[#137333] hover:bg-[#ceead6]/70 dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995]"
                  >
                    Security Testing &amp; DevSecOps
                    <ExternalLink className="size-3.5" />
                  </a>
                  <a
                    href={`${MPRESS_DOCS_URL.replace(/\/+$/, "")}/installation/kubernetes/`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-3 py-1.5 text-xs font-medium text-primary hover:bg-accent"
                  >
                    Full Kubernetes Guide
                    <ExternalLink className="size-3.5" />
                  </a>
                </div>
              </div>

              <div className="overflow-hidden rounded-[8px] border border-border bg-background">
                <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                  <span>Docker Production (start) — Zero-Env /setup Wizard + Persistent /data + Optional Overrides</span>
                  <CopyButton value={DOCKER_PROD_COMMANDS} label="Copy" />
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                  <code>{DOCKER_PROD_COMMANDS}</code>
                </pre>
              </div>

              <div className="overflow-hidden rounded-[8px] border border-border bg-background">
                <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                  <span>VPS Host Nginx + Let&apos;s Encrypt / Cloudflare Full (Strict) TLS</span>
                  <CopyButton value={VPS_HOST_NGINX_SNIPPET} label="Copy" />
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                  <code>{VPS_HOST_NGINX_SNIPPET}</code>
                </pre>
              </div>

              <div className="overflow-hidden rounded-[8px] border border-border bg-background">
                <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                  <span>Kubernetes (Zero-Env /setup PVC or Multi-Replica HA)</span>
                  <CopyButton value={DOCKER_PROD_K8S_SNIPPET} label="Copy" />
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                  <code>{DOCKER_PROD_K8S_SNIPPET}</code>
                </pre>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background">
                  <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                    <span>apps/core/.env</span>
                    <CopyButton value={CORE_ENV_SNIPPET} label="Copy" />
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                    <code>{CORE_ENV_SNIPPET}</code>
                  </pre>
                </div>
                <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background">
                  <div className="flex items-center justify-between border-b border-border bg-[var(--surface-grey)] px-4 py-2 font-mono text-xs text-muted-foreground">
                    <span>apps/console/.env</span>
                    <CopyButton value={CONSOLE_ENV_SNIPPET} label="Copy" />
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-6">
                    <code>{CONSOLE_ENV_SNIPPET}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
