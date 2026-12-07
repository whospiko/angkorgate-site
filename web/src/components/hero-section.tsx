import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/copy-button";
import { HeroGatewayEmblem } from "@/components/osg-illustrations";
import { QUICKSTART_COMMANDS } from "@/lib/angkorgate-data";

export function HeroSection() {
  return (
    <section className="border-b border-[#e8eaed] bg-[var(--surface-grey)] dark:border-border">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left 7 columns: Google Open Source clean display typography + CTAs + Quickstart */}
          <div className="min-w-0 space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-background px-3 py-1 font-mono text-xs text-muted-foreground dark:border-border">
              <span className="size-2 rounded-full bg-[#34a853]" />
              <span>NestJS 12 Core • Next.js 16 Console • Single-Tenant IAM</span>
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
                platform inspired by Cambodia — bringing OIDC 1.0, OAuth 2.0,
                WebAuthn Passkeys, 5-minute Step-Up Auth, and RBAC to modern
                applications.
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
            </div>

            {/* Clean Quickstart Card */}
            <div
              id="quickstart"
              className="scroll-mt-24 overflow-hidden rounded-[8px] border border-border bg-background shadow-xs"
            >
              <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-2">
                <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                  <Terminal className="size-3.5 text-[#12b5cb]" />
                  <span>Zero-config SQLite quickstart</span>
                </div>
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
                  8 Seeded Roles + 3 OIDC Apps
                </span>
              </div>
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
