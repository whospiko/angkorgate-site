"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { BookOpen, ExternalLink, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { REPO_URL } from "@/lib/angkorgate-data";

const NAV_LINKS = [
  { href: "/#pillars", label: "Overview" },
  { href: "/#console", label: "Console" },
  { href: "/#sdks", label: "SDKs" },
  { href: "/#features", label: "Capabilities" },
  { href: "/#security", label: "Security" },
  { href: "/#compare", label: "Compare" },
  { href: "/#architecture", label: "Architecture" },
  { href: "/docs", label: "Documentation" },
];

export function SiteHeader() {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#e8eaed] bg-background/95 backdrop-blur-sm dark:border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="relative size-8 overflow-hidden rounded-[6px] border border-border">
              <Image
                src="/images/angkorgate-logo.jpeg"
                alt="AngkorGate Logo"
                fill
                loading="eager"
                className="object-cover"
              />
            </div>
            <span className="text-[19px] font-normal tracking-tight text-foreground">
              AngkorGate <span className="text-muted-foreground">IAM</span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[4px] px-3 py-1.5 text-sm font-normal text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <ThemeToggle />

          <div className="hidden sm:flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              render={
                <a href={REPO_URL} target="_blank" rel="noreferrer" />
              }
              className="h-9 gap-1.5 rounded-[4px] border-border bg-background px-3.5 text-sm font-medium text-primary hover:bg-accent"
            >
              <span>GitHub</span>
              <ExternalLink className="size-3.5" />
            </Button>
            <Button
              size="sm"
              render={<Link href="/docs" />}
              className="h-9 gap-1.5 rounded-[4px] bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              <BookOpen className="size-3.5" />
              Read docs
            </Button>
          </div>

          <div className="lg:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Open navigation menu"
                    className="size-8 rounded-[4px]"
                  />
                }
              >
                <Menu className="size-4" />
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2.5">
                    <Image
                      src="/images/angkorgate-logo.jpeg"
                      alt="AngkorGate"
                      width={28}
                      height={28}
                      loading="eager"
                      className="rounded-[6px]"
                    />
                    <span className="font-normal">AngkorGate IAM</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-1.5">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="rounded-[4px] px-3 py-2 text-sm font-normal text-foreground hover:bg-muted"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                    <Button
                      variant="outline"
                      render={
                        <a
                          href={REPO_URL}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => setOpen(false)}
                        />
                      }
                      className="w-full justify-center gap-2 rounded-[4px] text-primary"
                    >
                      GitHub
                      <ExternalLink className="size-3.5" />
                    </Button>
                    <Button
                      render={
                        <Link href="/docs" onClick={() => setOpen(false)} />
                      }
                      className="w-full justify-center gap-2 rounded-[4px]"
                    >
                      <BookOpen className="size-3.5" />
                      Read docs
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
