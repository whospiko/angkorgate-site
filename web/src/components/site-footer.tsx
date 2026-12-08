import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ANGKORGATE_RELEASE_TAG,
  ANGKORGATE_RELEASE_URL,
  REPO_URL,
} from "@/lib/angkorgate-data";

export function SiteFooter() {
  return (
    <footer className="bg-background">
      {/* Clean CTA band */}
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-[8px] border border-border bg-[var(--surface-grey)] p-6 sm:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-medium text-[#007b83] dark:text-[#24c1e0]">
                SELF-HOSTED • SINGLE-TENANT • ZERO-CONFIG SQLITE DEV
              </p>
              <h2 className="text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
                Boot your own OIDC &amp; Passkey gateway in 60 seconds.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Run Core on port{" "}
                <code className="font-mono text-foreground">:8080</code> and
                Console on{" "}
                <code className="font-mono text-foreground">:4000</code> with
                pre-seeded RBAC roles, Console OIDC app, and official SDKs for
                Next.js, React, Express, and NestJS.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                render={<Link href="/docs" />}
                className="h-10 gap-2 rounded-[4px] bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <BookOpen className="size-4" />
                Explore documentation
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                render={
                  <a href={REPO_URL} target="_blank" rel="noreferrer" />
                }
                className="h-10 gap-2 rounded-[4px] border-border bg-background px-5 text-sm font-medium text-primary hover:bg-accent"
              >
                GitHub repository
                <ExternalLink className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* opensource.google style clean horizontal link strip */}
      <div className="border-t border-[#e8eaed] dark:border-border">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/images/angkorgate-logo.jpeg"
              alt="AngkorGate Logo"
              width={26}
              height={26}
              loading="eager"
              className="rounded-[4px] border border-border"
            />
            <span className="text-base font-medium text-foreground">
              AngkorGate IAM
            </span>
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            GitHub
          </a>
          <Link
            href="/#console"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Console
          </Link>
          <Link
            href="/#sdks"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            SDKs
          </Link>
          <Link
            href="/#compare"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Compare
          </Link>
          <Link
            href="/#architecture"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Architecture
          </Link>
          <Link
            href="/#faq"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            FAQ
          </Link>
          <Link
            href="/docs"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Documentation
          </Link>
        </div>
      </div>

      {/* Bottom utility bar */}
      <div className="border-t border-[#e8eaed] dark:border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Built by Heng Kakada in Cambodia • MIT License (planned) •
            Contributions closed
          </p>
          <p className="font-mono">
            <a
              href={ANGKORGATE_RELEASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline-offset-4 hover:underline"
            >
              {ANGKORGATE_RELEASE_TAG}
            </a>{" "}
            • Core: NestJS 12 (:8080) • Console: Next.js 16 (:4000)
          </p>
        </div>
      </div>
    </footer>
  );
}
