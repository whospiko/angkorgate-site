"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bot, Check, Code2, Download, FileText, FolderGit2, KeyRound, Layers, Server, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyButton } from "@/components/copy-button";
import { SectionShapesSdks } from "@/components/osg-illustrations";
import { AI_AGENT_PLAYBOOKS, ANGKORGATE_SDK_VERSION, CONNECT_APP_STEPS, SDK_TABS } from "@/lib/angkorgate-data";

const FEATURED_PROJECT_CARDS = [
  {
    id: "sdk",
    name: "@angkorgate/sdk",
    desc: "Zero-dependency TypeScript client with local JWKS verification, RFC 7662 introspection, PKCE helpers, and HMAC verification.",
    bgClass: "bg-[#e8f0fe] dark:bg-[#1e3a5f]",
    iconColor: "text-[#1a73e8] dark:text-[#8ab4f8]",
    icon: KeyRound,
  },
  {
    id: "nextjs",
    name: "@angkorgate/nextjs",
    desc: "Drop-in App Router middleware with local RS256 verification, transparent refresh rotation, and Server Component helpers.",
    bgClass: "bg-[#e6f4ea] dark:bg-[#193b27]",
    iconColor: "text-[#34a853] dark:text-[#81c995]",
    icon: Layers,
  },
  {
    id: "react",
    name: "@angkorgate/react",
    desc: "Full OIDC Authorization Code + PKCE provider with <Protect>, <SignInButton>, <UserButton>, and authenticated fetch hooks.",
    bgClass: "bg-[#e4f7fb] dark:bg-[#183840]",
    iconColor: "text-[#007b83] dark:text-[#24c1e0]",
    icon: Shield,
  },
  {
    id: "express",
    name: "Express & NestJS",
    desc: "Backend guards and middleware for Bearer JWTs, ag_live_ API keys, role/permission checks, and raw-body HMAC webhooks.",
    bgClass: "bg-[#fef7e0] dark:bg-[#3d3116]",
    iconColor: "text-[#b06000] dark:text-[#fdd663]",
    icon: Server,
  },
];

const EXAMPLES = [
  {
    dir: "examples/next-js-fetch",
    stack: "Next.js + SQLite",
    note: "Pure native fetch OIDC PKCE + middleware (zero SDK)",
  },
  {
    dir: "examples/next-sdk",
    stack: "Next.js + @angkorgate/nextjs",
    note: "Drop-in middleware, <Protect>, verifyAngkorGateRequest",
  },
  {
    dir: "examples/nest-sdk",
    stack: "NestJS + @angkorgate/nestjs",
    note: "Guarded API, CRM/HR sharing & HMAC webhook receiver",
  },
  {
    dir: "examples/simple-todo-list",
    stack: "React + Express (fetch)",
    note: "Full-stack Vite SPA + Express TypeORM using native fetch",
  },
  {
    dir: "examples/simple-todo-list-sdk",
    stack: "React + Express (SDK)",
    note: "@angkorgate/react + @angkorgate/express end-to-end",
  },
];

export function SdkIntegrationSection() {
  const [activeSdk, setActiveSdk] = React.useState(SDK_TABS[0].id);

  const jumpToSdk = (id: string) => {
    setActiveSdk(id);
    document.getElementById("sdk-code-viewer")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <section
      id="sdks"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-background py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split 67/33 header matching opensource.google Projects band */}
        <div className="grid items-center gap-8 md:grid-cols-12">
          <div className="min-w-0 space-y-3 md:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
                Official SDKs &amp; Packages
              </h2>
              <Badge
                variant="outline"
                className="rounded-[4px] border-primary/30 bg-accent font-mono text-xs text-primary"
              >
                v{ANGKORGATE_SDK_VERSION}
              </Badge>
            </div>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
              Five TypeScript packages built with{" "}
              <code className="font-mono text-sm text-foreground">tsup</code>{" "}
              (dual ESM + CJS +{" "}
              <code className="font-mono text-sm text-foreground">.d.ts</code>)
              so frontend SPAs, Next.js servers, and microservices verify
              tokens locally via{" "}
              <code className="font-mono text-sm text-foreground">
                /oidc/jwks
              </code>
              .
            </p>
          </div>
          <div className="flex justify-start md:col-span-4 md:justify-end">
            <SectionShapesSdks />
          </div>
        </div>

        {/* 4-up opensource.google style Pastel-Top Featured Cards */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_PROJECT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Card
                key={card.id}
                className="osg-card-hover flex flex-col overflow-hidden rounded-[8px] border border-border bg-background shadow-none"
              >
                <div
                  className={`flex h-36 items-center justify-center border-b border-border/60 ${card.bgClass}`}
                >
                  <div className="flex size-16 items-center justify-center rounded-2xl bg-background/90 shadow-xs">
                    <Icon className={`size-8 ${card.iconColor}`} />
                  </div>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="font-mono text-lg font-medium text-primary">
                    {card.name}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-0">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {card.desc}
                  </p>
                  <div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => jumpToSdk(card.id)}
                      className="rounded-[4px] border-border bg-background px-4 text-xs font-medium text-primary hover:bg-accent"
                    >
                      View integration
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* 5-Step Connect an External App Strip */}
        <div
          id="connect-app-steps"
          className="mt-10 rounded-[8px] border border-border bg-[var(--surface-grey)] p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-medium tracking-tight text-foreground">
                Connect an External App in 5 Steps
              </h3>
              <p className="text-xs text-muted-foreground">
                Register an OIDC client in Console (<code className="font-mono text-foreground">/apps</code>), configure registration &amp; default roles, and wire the matching SDK.
              </p>
            </div>
            <Link
              href="/docs#connect-app"
              className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
            >
              Full presets &amp; .env guide
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {CONNECT_APP_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-[6px] border border-border bg-background p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-[4px] bg-accent px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                    Step {item.step}
                  </span>
                  <span className="truncate font-mono text-[11px] text-muted-foreground">
                    {item.summary}
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-medium text-foreground">
                  {item.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* AI Coding Agent Integration Playbooks (.md) */}
        <div
          id="ai-agent-playbooks"
          className="mt-6 scroll-mt-24 rounded-[8px] border border-primary/25 bg-accent/35 p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-primary">
                <Bot className="size-3.5" />
                <span>AI-Ready Raw Markdown Playbooks</span>
              </div>
              <h3 className="text-base font-medium tracking-tight text-foreground">
                Drop a Playbook `.md` into Your AI Coding Agent
              </h3>
              <p className="text-xs text-muted-foreground">
                Hand one self-contained Markdown file to Cursor, Claude Code, Copilot, or Antigravity to wire AngkorGate end-to-end without guessing APIs or env vars.
              </p>
            </div>
            <Link
              href="/llms.txt"
              className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
            >
              View /llms.txt index
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {AI_AGENT_PLAYBOOKS.map((playbook) => (
              <div
                key={playbook.id}
                className="flex flex-col justify-between rounded-[6px] border border-border bg-background p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-medium text-primary">
                      {playbook.packageName}
                    </span>
                    <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                  </div>
                  <p className="mt-2 text-sm font-medium text-foreground">
                    {playbook.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {playbook.summary}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-border/60 pt-3">
                  <a
                    href={playbook.markdownPath}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-[4px] border border-border bg-[var(--surface-grey)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    Open .md
                  </a>
                  <a
                    href={playbook.markdownPath}
                    download={playbook.downloadName}
                    title={`Download ${playbook.downloadName}`}
                    className="inline-flex items-center justify-center gap-1 rounded-[4px] border border-primary/30 bg-accent px-2.5 py-1.5 font-mono text-[11px] font-medium text-primary transition-colors hover:bg-primary/15"
                  >
                    <Download className="size-3" />
                    Save
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive 5-Tab SDK Code Viewer */}
        <div id="sdk-code-viewer" className="mt-12 scroll-mt-24">
          <Tabs
            value={activeSdk}
            onValueChange={setActiveSdk}
            className="space-y-5"
          >
            <div className="overflow-x-auto pb-1">
              <TabsList className="h-auto w-max min-w-full justify-start gap-1 rounded-[8px] border border-border bg-muted/60 p-1.5 sm:w-fit">
                {SDK_TABS.map((sdk) => (
                  <TabsTrigger
                    key={sdk.id}
                    value={sdk.id}
                    className="rounded-[4px] px-3.5 py-2 font-mono text-xs data-active:bg-background data-active:text-primary sm:text-sm"
                  >
                    {sdk.packageName}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            {SDK_TABS.map((sdk) => (
              <TabsContent key={sdk.id} value={sdk.id} className="mt-0">
                <div className="grid gap-6 lg:grid-cols-12">
                  <Card className="min-w-0 rounded-[8px] border border-border bg-background shadow-none lg:col-span-5">
                    <CardHeader className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge className="rounded-[4px] bg-accent font-mono text-xs text-primary hover:bg-accent">
                          {sdk.framework}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          v{ANGKORGATE_SDK_VERSION} • ESM + CJS
                        </span>
                      </div>
                      <CardTitle className="font-mono text-xl font-medium text-foreground">
                        {sdk.packageName}
                      </CardTitle>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {sdk.tagline}
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="flex items-center justify-between gap-2 rounded-[6px] border border-border bg-muted/50 px-3.5 py-2.5">
                        <code className="truncate font-mono text-xs text-foreground">
                          $ {sdk.installCmd}
                        </code>
                        <CopyButton value={sdk.installCmd} label="Install" />
                      </div>

                      <ul className="space-y-2.5">
                        {sdk.highlights.map((hl) => (
                          <li
                            key={hl}
                            className="flex items-start gap-2.5 text-sm text-muted-foreground"
                          >
                            <Check className="mt-0.5 size-4 shrink-0 text-[#34a853]" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>

                  <div className="min-w-0 overflow-hidden rounded-[8px] border border-border bg-background shadow-none lg:col-span-7">
                    <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-2.5">
                      <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                        <Code2 className="size-4 text-primary" />
                        <span>{sdk.filename}</span>
                      </div>
                      <CopyButton value={sdk.code} label="Copy snippet" />
                    </div>
                    <pre className="overflow-x-auto p-5 font-mono text-xs leading-6 text-foreground">
                      <code>{sdk.code}</code>
                    </pre>
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        {/* Reference Examples Strip */}
        <div className="mt-10 rounded-[8px] border border-border bg-[var(--surface-grey)] p-6">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <FolderGit2 className="size-4 text-primary" />
              <h3 className="text-sm font-medium tracking-tight text-foreground">
                5 End-to-End Reference Examples in{" "}
                <code className="font-mono">examples/</code>
              </h3>
            </div>
            <span className="font-mono text-xs text-muted-foreground">
              npm run install:examples
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {EXAMPLES.map((ex) => (
              <div
                key={ex.dir}
                className="rounded-[6px] border border-border bg-background p-3.5"
              >
                <p className="font-mono text-xs font-medium text-primary">
                  {ex.dir}
                </p>
                <p className="mt-1 text-xs font-medium text-foreground">
                  {ex.stack}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {ex.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
