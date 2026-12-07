import Image from "next/image";
import {
  Boxes,
  Container,
  Database,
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

const FAQS = [
  {
    q: "Is AngkorGate multi-tenant?",
    a: "No. AngkorGate is intentionally designed as a focused, single-tenant IAM gateway. Multi-tenancy is explicitly listed as a non-feature so your roles, OIDC scopes, branding CMS, and security policies remain clean and predictable.",
  },
  {
    q: "Do I need PostgreSQL or Redis just to evaluate locally?",
    a: "No. Run docker run --rm -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev (or npm run dev) in default SQLite mode. DevBootstrapService automatically creates the schema, seeds 8 role accounts, 19 permissions, 9 OIDC scopes, and 3 OIDC apps (clinic-app, angkorgate-console, demo-app), while caching falls back to an in-memory LRU store.",
  },
  {
    q: "How do I run multiple stateless replicas on Kubernetes without split-brain JWKS or migration races?",
    a: "Provide a shared OIDC_PRIVATE_KEY (or OIDC_JWKS) via a Kubernetes Secret so all pods sign RS256 tokens with the same key, set AG_SKIP_MIGRATIONS=true on Deployment pods after a single Kubernetes migration Job finishes, enable REDIS_ENABLED=true, and set TRUST_PROXY=true and COOKIE_SECURE=true.",
  },
  {
    q: "How does AngkorGate handle RSA keys for OIDC RS256 signing?",
    a: "If OIDC_PRIVATE_KEY and OIDC_JWKS are omitted, angkorgate-core automatically generates a 2048-bit RSA key pair on startup at angkorgate-core/oidc-keys/private.pem (symlinked to /data/oidc-keys in Docker) and serves the public keys at /oidc/jwks.",
  },
  {
    q: "How do I test Magic Links and OTPs locally without SMTP or Twilio?",
    a: "When Mail/SMS providers are in console mode, AngkorGate's DevOutboxService captures generated emails, Magic Links, and 6-digit OTPs so you can inspect them directly in Console under Settings → Dev Outbox (/settings/dev-inbox).",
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
      className="scroll-mt-20 border-b border-[#e8eaed] bg-[var(--surface-grey)] py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[708px] space-y-3 text-center">
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Zero-trust token lifecycle &amp; deployment
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            From single-command Docker <code className="font-mono text-sm text-foreground">start-dev</code>{" "}
            and SQLite to Docker Compose and stateless multi-replica Kubernetes
            in production.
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

        {/* 6-Card Deployment Grid (3x2 on desktop) */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
                  docker run --rm -p 127.0.0.1:8080:8080 ghcr.io/whospiko/angkorgate:latest start-dev
                </code>{" "}
                for Console, Core, OIDC, and SQLite on a single origin.
              </p>
              <p>
                Supports <code className="font-mono text-foreground">--hostname</code>,{" "}
                <code className="font-mono text-foreground">-v angkorgate_data:/data</code>,{" "}
                <code className="font-mono text-foreground">AG_BOOTSTRAP_ADMIN_*</code>,
                and <code className="font-mono text-foreground">start</code> for
                production.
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
                PostgreSQL 16 &amp; Redis 7 (<code className="font-mono">start</code>)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
              <p>
                Switch to production with{" "}
                <code className="font-mono text-foreground">
                  ghcr.io/whospiko/angkorgate:latest start
                </code>{" "}
                against external PostgreSQL 16 and Redis 7 (
                <code className="font-mono">REDIS_ENABLED=true</code>).
              </p>
              <p>
                Runs 33 TypeORM migrations and encrypts DB runtime secrets at
                rest with <code className="font-mono text-foreground">AES-256-GCM</code>.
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
                Scale stateless <code className="font-mono text-foreground">ghcr.io/whospiko/angkorgate:latest start</code>{" "}
                pods (<code className="font-mono">replicas &gt;= 2</code>) with a
                shared <code className="font-mono text-foreground">OIDC_PRIVATE_KEY</code>{" "}
                K8s Secret, <code className="font-mono text-foreground">REDIS_ENABLED=true</code>,
                and <code className="font-mono text-foreground">TRUST_PROXY</code>.
              </p>
              <p>
                Set <code className="font-mono text-foreground">AG_SKIP_MIGRATIONS=true</code>{" "}
                after a dedicated K8s migration Job, with{" "}
                <code className="font-mono text-foreground">/system/setup-status</code>{" "}
                readiness probes.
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
                Route <code className="font-mono text-foreground">/oidc/</code>,{" "}
                <code className="font-mono text-foreground">/api/</code>, and{" "}
                <code className="font-mono text-foreground">/.well-known/</code>{" "}
                to Core and <code className="font-mono text-foreground">/</code>{" "}
                to Console with <code className="font-mono">oidc.proxy = true</code>.
              </p>
              <p>
                Eliminates cross-origin cookie/CORS issues behind{" "}
                <code className="font-mono text-foreground">
                  OIDC_ISSUER=https://your-domain/oidc
                </code>
                .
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
                geofence), Leave Queue, and Customer CRM anytime.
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
