"use client";

import Image from "next/image";
import {
  Boxes,
  CheckCircle2,
  Container,
  Database,
  ExternalLink,
  ServerCog,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyButton } from "@/components/copy-button";
import {
  DOCKER_PROD_COMMANDS,
  DOCKER_PROD_K8S_SNIPPET,
  DOCKER_QUICKSTART_COMMANDS,
} from "@/lib/angkorgate-data";
import { getDocsSiteUrl } from "@/lib/site-config";

const MPRESS_DOCS_URL = getDocsSiteUrl();

const PROD_STEPS = [
  {
    id: "run",
    content: (
      <>
        1. Run{" "}
        <code className="font-mono text-foreground">
          ghcr.io/whospiko/angkorgate:latest start
        </code>{" "}
        (<code className="font-mono text-foreground">--pull always</code>) with zero env vars on{" "}
        <code className="font-mono text-foreground">127.0.0.1:8080:8080</code> and{" "}
        <code className="font-mono text-foreground">-v angkorgate_data:/data</code> (auto-persists{" "}
        <code className="font-mono text-foreground">.angkorgate-secrets.env</code> &amp;{" "}
        <code className="font-mono text-foreground">config.json</code>).
      </>
    ),
  },
  {
    id: "net",
    content: (
      <>
        2. Optional: attach <code className="font-mono text-foreground">postgres:16-alpine</code> &amp;{" "}
        <code className="font-mono text-foreground">redis:7-alpine</code> on{" "}
        <code className="font-mono text-foreground">angkorgate-net</code> (no public{" "}
        <code className="font-mono text-foreground">5432</code>/<code className="font-mono text-foreground">6379</code> ports).
      </>
    ),
  },
  {
    id: "setup",
    content: (
      <>
        3. Open <code className="font-mono text-foreground">/setup</code> in your browser to pick{" "}
        <strong className="text-foreground">PostgreSQL/SQLite</strong> &amp;{" "}
        <strong className="text-foreground">Redis/In-Memory</strong> (optionally linking a{" "}
        <strong className="text-foreground">Kubernetes Secret</strong> via K8s API RBAC,{" "}
        <code className="font-mono text-foreground">/etc/secrets</code> volume, or{" "}
        <code className="font-mono text-foreground">envFrom</code>), set Server URL, and create your Root Admin (locks <code className="font-mono text-foreground">/setup</code> with <code className="font-mono text-foreground">403</code>).
      </>
    ),
  },
  {
    id: "proxy",
    content: (
      <>
        4. Front <code className="font-mono text-foreground">127.0.0.1:8080</code> with Host Nginx (<code className="font-mono text-foreground">websocket-map.conf</code>, remove <code className="font-mono text-foreground">sites-enabled/default</code>, <code className="font-mono text-foreground">http2 on;</code>, HTTP-only before Certbot) + Cloudflare{" "}
        <strong className="text-foreground">Full (Strict)</strong> TLS (never Flexible),{" "}
        <code className="font-mono text-foreground">TRUST_PROXY=2</code> for VPS Nginx / Traefik,{" "}
        <code className="font-mono text-foreground">TRUST_PROXY=3</code> behind Cloudflare Orange Cloud.
      </>
    ),
  },
  {
    id: "overrides",
    content: (
      <>
        5. Optional CI/CD overrides: pass explicit{" "}
        <code className="font-mono text-foreground">DB_*</code>,{" "}
        <code className="font-mono text-foreground">REDIS_*</code>, and 64-hex{" "}
        <code className="font-mono text-foreground">JWT_*</code>/<code className="font-mono text-foreground">MFA_ENCRYPTION_KEY</code> env vars anytime, plus{" "}
        <code className="font-mono text-foreground">-v angkorgate_uploads:/app/angkorgate-core/uploads</code> if HR docs are enabled.
      </>
    ),
  },
];

const FAQS = [
  {
    q: "Does AngkorGate support multi-tenant workspaces?",
    a: "Yes. Starting in v0.8.0, AngkorGate includes Multi-Tenant Workspaces (/tenants & TenantSwitcher) so independent teams or friend projects can manage their own isolated applications, RBAC roles/permissions, users, API keys, webhooks, audit logs, and HR records — with OWNER/ADMIN/DEVELOPER/MEMBER workspace roles, workspace self-registration policy controls, and zero cross-tenant or platform-admin leakage.",
  },
  {
    q: "What is the difference between Docker start-dev and production start?",
    a: "start-dev boots SQLite (/data/angkorgate.sqlite), auto-generates dev secrets, sets CREATE_DEV_ADMIN=true, and seeds admin@angkorgate.local / admin1234. Since v0.2.0, production start also launches with zero environment variables: it auto-persists JWT/MFA secrets to /data/.angkorgate-secrets.env (0600), sets CREATE_DEV_ADMIN=false, auto-detects COOKIE_SECURE (AG_COOKIE_SECURE_AUTO), and boots into /setup so you can configure PostgreSQL or SQLite, Redis or In-Memory, Server URL, and your Root Admin in /data/config.json (explicit env overrides remain supported).",
  },
  {
    q: "Which volumes should I persist in Docker production?",
    a: "Mount -v angkorgate_data:/data (for .angkorgate-secrets.env, AES-256-GCM encrypted config.json, SQLite DB if used, and symlinked /data/oidc-keys/private.pem unless OIDC_PRIVATE_KEY or OIDC_JWKS is passed) AND -v angkorgate_uploads:/app/angkorgate-core/uploads if HR employee documents are enabled.",
  },
  {
    q: "How do I run multiple stateless replicas on Kubernetes without split-brain JWKS or migration races?",
    a: "Provide a shared OIDC_PRIVATE_KEY (or OIDC_JWKS) via a Kubernetes Secret so all pods sign RS256 tokens with the same key, set AG_SKIP_MIGRATIONS=true on Deployment pods after a single Kubernetes migration Job finishes, enable REDIS_ENABLED=true, and set TRUST_PROXY=true and COOKIE_SECURE=true.",
  },
  {
    q: "How do I test Magic Links and OTPs locally without SMTP or Twilio?",
    a: "On fresh boot, Passkeys (WEBAUTHN_ENABLED) and Magic Link / OTP (PASSWORDLESS_*_ENABLED) are disabled (false) by default. Enable them in Console under Settings → Environment (/settings/environment). When Mail/SMS providers are in console mode, DevOutboxService captures generated emails, Magic Links, and 6-digit OTPs in Settings → Dev Outbox (/settings/dev-inbox).",
  },
  {
    q: "Can I hide the HR & Workforce modules for a pure SSO deployment?",
    a: "Yes. Toggle Enable ERP & HR Modules (enableErpHrModules) in Settings → Content Management (/settings/content) to switch cleanly between a lean IAM/OIDC gateway and the full Staff Directory, Attendance, and CRM suite.",
  },
];

export function ArchitectureDeploymentSection() {
  return (
    <section
      id="architecture"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-background py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[708px] space-y-3 text-center">
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Zero-trust token lifecycle &amp; deployment
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            From single-command Docker <code className="font-mono text-sm text-foreground">start-dev</code>{" "}
            to isolated PostgreSQL + Redis production (<code className="font-mono text-sm text-foreground">start</code>)
            and stateless multi-replica Kubernetes.
          </p>
        </div>

        {/* Visual Step-Up & Token Rotation Flow */}
        <div className="mt-10 overflow-hidden rounded-[8px] border border-border bg-[#202124] p-3 sm:p-5">
          <div className="relative aspect-[1200/520] w-full overflow-hidden rounded-[6px]">
            <Image
              src="/images/oidc-stepup-flow.svg"
              alt="AngkorGate OIDC PKCE, RS256 JWKS, Refresh Token Family Reuse Detection, and 5-minute Step-Up Sudo Flow"
              fill
              loading="eager"
              className="object-contain"
            />
          </div>
        </div>

        {/* Interactive Deployment Playbook Tabs */}
        <div
          id="deployment-playbook"
          className="mt-10 rounded-[8px] border border-border bg-background p-4 sm:p-6"
        >
          <Tabs defaultValue="prod" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-lg font-medium text-foreground">
                  Deployment Playbook
                </h3>
                <p className="text-xs text-muted-foreground">
                  Switch between local dev, production Docker (
                  <code className="font-mono text-foreground">start</code>), and
                  stateless Kubernetes — or follow the full{" "}
                  <a
                    href={`${MPRESS_DOCS_URL}/installation/vps-hosting/`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    VPS Hosting
                  </a>{" "}
                  and{" "}
                  <a
                    href={`${MPRESS_DOCS_URL}/installation/kubernetes-vps/`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    K3s + Traefik
                  </a>{" "}
                  guides.
                </p>
              </div>
              <div className="overflow-x-auto pb-1">
                <TabsList className="h-auto w-max justify-start gap-1 rounded-[6px] border border-border bg-muted/60 p-1">
                  <TabsTrigger
                    value="dev"
                    className="rounded-[4px] px-3 py-1.5 font-mono text-xs data-active:bg-background data-active:text-primary"
                  >
                    Docker (start-dev)
                  </TabsTrigger>
                  <TabsTrigger
                    value="prod"
                    className="rounded-[4px] px-3 py-1.5 font-mono text-xs data-active:bg-background data-active:text-primary"
                  >
                    Docker Production (start)
                  </TabsTrigger>
                  <TabsTrigger
                    value="k8s"
                    className="rounded-[4px] px-3 py-1.5 font-mono text-xs data-active:bg-background data-active:text-primary"
                  >
                    Kubernetes
                  </TabsTrigger>
                </TabsList>
              </div>
            </div>

            <TabsContent value="dev" className="mt-0 space-y-3">
              <div className="flex items-center justify-between rounded-t-[6px] border border-b-0 border-border bg-muted/40 px-4 py-2 font-mono text-xs text-muted-foreground">
                <span>Single-container SQLite dev mode on 127.0.0.1:8080</span>
                <CopyButton value={DOCKER_QUICKSTART_COMMANDS} label="Copy" />
              </div>
              <pre className="mt-0 overflow-x-auto rounded-b-[6px] border border-border bg-muted/20 p-4 font-mono text-xs leading-6 text-foreground">
                <code>{DOCKER_QUICKSTART_COMMANDS}</code>
              </pre>
            </TabsContent>

            <TabsContent value="prod" className="mt-0 grid gap-6 lg:grid-cols-12">
              <div className="min-w-0 space-y-2.5 lg:col-span-5">
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-primary">
                  5-Step Production Setup
                </p>
                <ul className="space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                  {PROD_STEPS.map((step) => (
                    <li key={step.id} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#34a853]" />
                      <span>{step.content}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0 overflow-hidden rounded-[6px] border border-border bg-muted/20 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2 font-mono text-xs text-muted-foreground">
                  <span>zero-env start + /setup (or explicit env overrides)</span>
                  <CopyButton value={DOCKER_PROD_COMMANDS} label="Copy" />
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
                  <code>{DOCKER_PROD_COMMANDS}</code>
                </pre>
              </div>
            </TabsContent>

            <TabsContent value="k8s" className="mt-0 space-y-3">
              <div className="flex items-center justify-between rounded-t-[6px] border border-b-0 border-border bg-muted/40 px-4 py-2 font-mono text-xs text-muted-foreground">
                <span>Stateless replicas &gt;= 2 with shared OIDC_PRIVATE_KEY &amp; Migration Job</span>
                <CopyButton value={DOCKER_PROD_K8S_SNIPPET} label="Copy" />
              </div>
              <pre className="mt-0 overflow-x-auto rounded-b-[6px] border border-border bg-muted/20 p-4 font-mono text-xs leading-6 text-foreground">
                <code>{DOCKER_PROD_K8S_SNIPPET}</code>
              </pre>
            </TabsContent>
          </Tabs>
        </div>

        {/* 6-Card Deployment Grid (3x2 on desktop) */}
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card className="osg-card-hover rounded-[8px] border border-border bg-background shadow-none">
            <CardHeader className="space-y-2">
              <div className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#cbf0f8] bg-[#e4f7fb] text-[#007b83] dark:border-[#25525e] dark:bg-[#183840] dark:text-[#24c1e0]">
                <Container className="size-4" />
              </div>
              <CardTitle className="text-base font-medium">
                Single-Command Docker (start-dev &amp; start)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Run{" "}
                <code className="font-mono text-foreground">
                  ghcr.io/whospiko/angkorgate:latest
                </code>{" "}
                in <code className="font-mono text-foreground">start-dev</code>{" "}
                for zero-config SQLite or{" "}
                <code className="font-mono text-foreground">start</code> for
                zero-env production setup.
              </p>
              <p>
                Supports <code className="font-mono text-foreground">--hostname</code>,{" "}
                <code className="font-mono text-foreground">-v angkorgate_data:/data</code>,
                and <code className="font-mono text-foreground">-v angkorgate_uploads:/app/angkorgate-core/uploads</code>.
              </p>
            </CardContent>
          </Card>

          <Card className="osg-card-hover rounded-[8px] border border-border bg-background shadow-none">
            <CardHeader className="space-y-2">
              <div className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#ceead6] bg-[#e6f4ea] text-[#137333] dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995]">
                <Database className="size-4" />
              </div>
              <CardTitle className="text-base font-medium">
                Zero-Config SQLite Dev
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Run <code className="font-mono text-foreground">npm run dev</code>{" "}
                to launch Core (<code className="font-mono">:8080</code>) and
                Console (<code className="font-mono">:4000</code>) against{" "}
                <code className="font-mono">./dev.sqlite</code>.
              </p>
              <p>
                Reset cleanly anytime with{" "}
                <code className="font-mono text-foreground">
                  npm run migrate:fresh
                </code>{" "}
                and verify everything with{" "}
                <code className="font-mono text-foreground">
                  npm run smoke:sqlite
                </code>
                .
              </p>
            </CardContent>
          </Card>

          <Card className="osg-card-hover rounded-[8px] border border-border bg-background shadow-none">
            <CardHeader className="space-y-2">
              <div className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#d2e3fc] bg-[#e8f0fe] text-[#1967d2] dark:border-[#2c4c7a] dark:bg-[#1e3a5f] dark:text-[#8ab4f8]">
                <ServerCog className="size-4" />
              </div>
              <CardTitle className="text-base font-medium">
                PostgreSQL 16 &amp; Redis 7 (Production)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Run <code className="font-mono text-foreground">postgres:16-alpine</code>{" "}
                and <code className="font-mono text-foreground">redis:7-alpine</code>{" "}
                on an isolated <code className="font-mono text-foreground">angkorgate-net</code>{" "}
                bridge with <code className="font-mono text-foreground">REDIS_ENABLED=true</code>.
              </p>
              <p>
                <code className="font-mono text-foreground">start</code> executes
                40 TypeORM migrations and activates <code className="font-mono text-foreground">/setup</code>{" "}
                for Database/Redis testing and Root Admin onboarding (<code className="font-mono">CREATE_DEV_ADMIN=false</code>).
              </p>
            </CardContent>
          </Card>

          <Card className="osg-card-hover rounded-[8px] border border-border bg-background shadow-none">
            <CardHeader className="space-y-2">
              <div className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#e4c6fb] bg-[#f3e8fd] text-[#7627bb] dark:border-[#4b336b] dark:bg-[#34234a] dark:text-[#d7aefb]">
                <Boxes className="size-4" />
              </div>
              <CardTitle className="text-base font-medium">
                Kubernetes Multi-Replica
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Scale stateless <code className="font-mono text-foreground">angkorgate:latest start</code>{" "}
                pods (<code className="font-mono">replicas &gt;= 2</code>) with a
                shared <code className="font-mono text-foreground">OIDC_PRIVATE_KEY</code>{" "}
                K8s Secret, <code className="font-mono text-foreground">REDIS_ENABLED=true</code>,
                and <code className="font-mono text-foreground">TRUST_PROXY</code>.
              </p>
              <p>
                Set <code className="font-mono text-foreground">AG_SKIP_MIGRATIONS=true</code>{" "}
                after a dedicated K8s migration Job, with{" "}
                <code className="font-mono text-foreground">/system/setup-status</code>{" "}
                readiness probes and{" "}
                <code className="font-mono text-foreground">TRUST_PROXY=2</code>{" "}
                (K3s Traefik) or{" "}
                <code className="font-mono text-foreground">3</code> (behind Cloudflare).
              </p>
              <p className="pt-1">
                <a
                  href={`${MPRESS_DOCS_URL}/installation/kubernetes-vps/`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  Kubernetes on VPS (K3s + Traefik) Guide
                  <ExternalLink className="size-3" />
                </a>
              </p>
            </CardContent>
          </Card>

          <Card className="osg-card-hover rounded-[8px] border border-border bg-background shadow-none">
            <CardHeader className="space-y-2">
              <div className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#feefc3] bg-[#fef7e0] text-[#b06000] dark:border-[#594822] dark:bg-[#3d3116] dark:text-[#fdd663]">
                <ShieldAlert className="size-4" />
              </div>
              <CardTitle className="text-base font-medium">
                Nginx + Cloudflare Single Origin
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Front <code className="font-mono text-foreground">127.0.0.1:8080</code>{" "}
                with Host Nginx (<code className="font-mono text-foreground">http2 on;</code>,{" "}
                <code className="font-mono text-foreground">websocket-map.conf</code>, remove{" "}
                <code className="font-mono text-foreground">sites-enabled/default</code>) + Cloudflare{" "}
                <strong className="text-foreground">Full (Strict)</strong> TLS (never Flexible).
              </p>
              <p>
                Set <code className="font-mono text-foreground">TRUST_PROXY=2</code>{" "}
                (VPS Nginx / Traefik) or{" "}
                <code className="font-mono text-foreground">TRUST_PROXY=3</code>{" "}
                (behind Cloudflare Orange Cloud) and{" "}
                <code className="font-mono text-foreground">COOKIE_SECURE=true</code>.
              </p>
              <p className="pt-1">
                <a
                  href={`${MPRESS_DOCS_URL}/installation/vps-hosting/`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  VPS Hosting Guide (Docker + Nginx + Cloudflare)
                  <ExternalLink className="size-3" />
                </a>
              </p>
            </CardContent>
          </Card>

          <Card className="osg-card-hover rounded-[8px] border border-border bg-background shadow-none">
            <CardHeader className="space-y-2">
              <div className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#fad2cf] bg-[#fce8e6] text-[#c5221f] dark:border-[#61312f] dark:bg-[#422120] dark:text-[#f28b82]">
                <SlidersHorizontal className="size-4" />
              </div>
              <CardTitle className="text-base font-medium">
                Pure-IAM vs Full ERP/HR Mode
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Toggle{" "}
                <code className="font-mono text-foreground">
                  enableErpHrModules
                </code>{" "}
                in Content Management (<code className="font-mono">/settings/content</code>)
                to run strictly as a lean SSO/OIDC gateway.
              </p>
              <p>
                Or enable Staff Directory, Attendance (IP allowlist + GPS
                geofence), and Leave Queue anytime.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Technical FAQ Accordion */}
        <div className="mx-auto mt-14 max-w-3xl">
          <h3 className="mb-4 text-center text-xl font-medium tracking-tight text-foreground">
            Architecture &amp; Operations FAQ
          </h3>
          <Accordion className="rounded-[8px] border border-border bg-background px-5">
            {FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger className="text-left text-sm font-medium">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
