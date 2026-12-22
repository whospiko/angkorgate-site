"use client";

import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Container, ExternalLink, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyButton } from "@/components/copy-button";
import { HeroGatewayEmblem } from "@/components/osg-illustrations";
import {
  ANGKORGATE_DOCKER_TAG,
  ANGKORGATE_RELEASE_TAG,
  ANGKORGATE_RELEASE_URL,
  DOCKER_QUICKSTART_COMMANDS,
  QUICKSTART_COMMANDS,
} from "@/lib/angkorgate-data";
import { getDocsSiteUrl } from "@/lib/site-config";

const MPRESS_DOCS_URL = getDocsSiteUrl();

export function HeroSection() {
  return (
    <section className="border-b border-[#e8eaed] bg-[var(--surface-grey)] dark:border-border">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left 7 columns: Google Open Source clean display typography + CTAs + Quickstart */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-background px-3 py-1 font-mono text-xs text-muted-foreground dark:border-border">
                <span className="size-2 rounded-full bg-[#34a853]" />
                <span>NestJS 12 Core • Next.js 16 Console • Single-Command Docker</span>
              </div>
              <a
                href={ANGKORGATE_RELEASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-accent px-3 py-1 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/10"
              >
                <span>Latest {ANGKORGATE_RELEASE_TAG}</span>
              </a>
              <Link
                href="/#security"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#ceead6] bg-[#e6f4ea] px-3 py-1 font-mono text-xs font-medium text-[#137333] transition-colors hover:bg-[#ceead6]/70 dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995] dark:hover:bg-[#255538]/70"
              >
                <span className="size-1.5 rounded-full bg-[#34a853]" />
                <span>Multi-Tenant • 5-Tool DevSecOps • 675 Tests</span>
              </Link>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl font-normal tracking-tight text-foreground sm:text-5xl lg:text-[54px] lg:leading-[1.12]">
                AngkorGate IAM
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                <strong className="font-medium text-foreground">
                  One Gateway. Every Identity.
                </strong>{" "}
                An open-source, self-hostable Identity &amp; Access Management
                platform inspired by Cambodia — pairing{" "}
                <strong className="font-medium text-foreground">
                  Multi-Tenant Workspaces, RBAC Copy/Duplicate &amp; Scoped Open APIs
                </strong>{" "}
                with a Microsoft Entra Admin Center Console UI, Google
                Account-style <code className="font-mono text-sm">/account</code>{" "}
                portal, Live Dual-Bot Telegram Alerting, OIDC 1.0, Passkeys,
                SSRF-hardened Step-Up Sudo, and 5 Login Templates.
              </p>
            </div>

            {/* Rounded-4px Google-style buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                render={<Link href="/docs" />}
                className="h-10 rounded-[4px] bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Learn more
              </Button>
              <Button
                variant="outline"
                size="lg"
                render={<Link href="/#sdks" />}
                className="h-10 rounded-[4px] border-border bg-background px-5 text-sm font-medium text-primary hover:bg-accent"
              >
                Explore SDKs
              </Button>
              <Button
                variant="outline"
                size="lg"
                render={<Link href="/#console" />}
                className="h-10 rounded-[4px] border-border bg-background px-5 text-sm font-medium text-foreground hover:bg-muted"
              >
                Inspect Console
              </Button>
              <a
                href={`${MPRESS_DOCS_URL}/guides/telegram-alerts`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-[4px] border border-primary/25 bg-accent px-4 text-sm font-medium text-primary transition-colors hover:bg-primary/10"
              >
                <span>Telegram Alerts Guide</span>
                <ExternalLink className="size-3.5" />
              </a>
            </div>

            {/* Tabbed Quickstart Card (Docker start-dev vs Local Node) */}
            <div
              id="quickstart"
              className="scroll-mt-24 overflow-hidden rounded-[8px] border border-border bg-background shadow-xs"
            >
              <Tabs defaultValue="docker" className="gap-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-3 py-2">
                  <TabsList className="h-8 bg-transparent p-0">
                    <TabsTrigger
                      value="docker"
                      className="gap-1.5 rounded-[4px] px-2.5 py-1 font-mono text-xs data-active:bg-background data-active:text-primary"
                    >
                      <Container className="size-3.5 text-[#12b5cb]" />
                      Docker (start-dev)
                    </TabsTrigger>
                    <TabsTrigger
                      value="local"
                      className="gap-1.5 rounded-[4px] px-2.5 py-1 font-mono text-xs data-active:bg-background data-active:text-primary"
                    >
                      <Terminal className="size-3.5 text-primary" />
                      Local Node (SQLite)
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="docker" className="mt-0">
                  <div className="flex items-center justify-between border-b border-border/60 px-4 py-1.5">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Single-container gateway (Nginx + Core + Console + SQLite)
                    </span>
                    <CopyButton value={DOCKER_QUICKSTART_COMMANDS} label="Copy" />
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
                    <code>{DOCKER_QUICKSTART_COMMANDS}</code>
                  </pre>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border bg-muted/30 px-4 py-2 font-mono text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#34a853]" />
                      Unified UI + OIDC + API: 127.0.0.1:8080
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#34a853]" />
                      Auto-seeded admin@angkorgate.local
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#34a853]" />
                      GHCR tag: {ANGKORGATE_DOCKER_TAG}
                    </span>
                  </div>
                </TabsContent>

                <TabsContent value="local" className="mt-0">
                  <div className="flex items-center justify-between border-b border-border/60 px-4 py-1.5">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Zero-config monorepo dev mode
                    </span>
                    <CopyButton value={QUICKSTART_COMMANDS} label="Copy" />
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
                    <code>{QUICKSTART_COMMANDS}</code>
                  </pre>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-border bg-muted/30 px-4 py-2 font-mono text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#34a853]" />
                      Core API :8080
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#34a853]" />
                      Console UI :4000
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="size-3.5 text-[#34a853]" />
                      8 Seeded Roles + Console OIDC App
                    </span>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Right 5 columns: Geometric Google Open Source Emblem + Framed Console Preview */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="flex justify-center">
              <HeroGatewayEmblem className="h-44 w-auto sm:h-52" />
            </div>

            <div className="overflow-hidden rounded-[8px] border border-border bg-background p-2 shadow-sm">
              <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
                <span className="font-mono text-[11px] text-muted-foreground">
                  angkorgate-console • /dashboard
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#007b83] dark:text-[#24c1e0]">
                  <span className="size-1.5 rounded-full bg-[#34a853]" />
                  Live UI
                </span>
              </div>
              <div className="relative mt-1.5 aspect-[16/10] w-full overflow-hidden rounded-[6px] bg-zinc-950">
                <Image
                  src="/images/console-dashboard.png"
                  alt="AngkorGate Admin Center Console Dashboard"
                  fill
                  loading="eager"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
