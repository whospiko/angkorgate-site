"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SectionShapesConsole } from "@/components/osg-illustrations";
import { CONSOLE_GALLERY } from "@/lib/angkorgate-data";
import { getDocsSiteUrl } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const MPRESS_DOCS_URL = getDocsSiteUrl();

export function ConsoleGallery() {
  const [activeTab, setActiveTab] = React.useState(CONSOLE_GALLERY[0].id);
  const [activeVariants, setActiveVariants] = React.useState<
    Record<string, string>
  >({});

  return (
    <section
      id="console"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-[var(--surface-grey)] py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Split 67/33 section header matching opensource.google */}
        <div className="grid items-center gap-8 md:grid-cols-12">
          <div className="min-w-0 space-y-3 md:col-span-8">
            <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              AngkorGate Console &amp; Architecture
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
              Real screenshots captured directly from the Microsoft Entra Admin
              Center-inspired{" "}
              <code className="font-mono text-sm text-foreground">
                angkorgate-console
              </code>{" "}
              (:4000) — featuring 0px sharp flat blades, #0F6CBD Entra Blue
              accents, unified admin portals, live Dual-Bot Telegram Alerts,
              OIDC Discovery, RBAC, API Keys, and 5 switchable Login Templates.
            </p>
          </div>
          <div className="flex justify-start md:col-span-4 md:justify-end">
            <SectionShapesConsole />
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="mt-10 space-y-5"
        >
          <div className="overflow-x-auto pb-1">
            <TabsList className="h-auto w-max min-w-full justify-start gap-1 rounded-[8px] border border-border bg-background p-1.5 sm:w-fit">
              {CONSOLE_GALLERY.map((item) => (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="rounded-[4px] px-3.5 py-2 text-xs font-medium data-active:bg-accent data-active:text-primary sm:text-sm"
                >
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {CONSOLE_GALLERY.map((item) => {
            const variants = item.variants;
            const selectedVariantId = variants?.length
              ? activeVariants[item.id] ?? variants[0].id
              : null;
            const currentVariant = variants?.find(
              (v) => v.id === selectedVariantId
            );
            const displayImage = currentVariant?.image ?? item.image;
            const displayAlt = currentVariant?.alt ?? item.alt;

            return (
              <TabsContent key={item.id} value={item.id} className="mt-0">
                <Card className="osg-card-hover overflow-hidden rounded-[8px] border border-border bg-background shadow-none">
                  <CardContent className="p-0">
                    <div className="grid lg:grid-cols-12">
                      {/* Screenshot / Visual */}
                      <div className="min-w-0 border-b border-border bg-[#202124] p-3 sm:p-5 lg:col-span-8 lg:border-r lg:border-b-0">
                        <div className="mb-3 flex items-center justify-between rounded-[6px] border border-white/10 bg-black/30 px-3 py-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="size-2.5 rounded-full bg-[#ea4335]" />
                            <span className="size-2.5 rounded-full bg-[#fbbc04]" />
                            <span className="size-2.5 rounded-full bg-[#34a853]" />
                          </div>
                          <span className="font-mono text-[11px] text-zinc-300">
                            {currentVariant && item.id === "login"
                              ? `/login?template=${currentVariant.id === "custom-bento" ? "enterprise-bento" : currentVariant.id}&preview=1`
                              : item.route}
                          </span>
                          <span className="font-mono text-[10px] text-[#81c995]">
                            verified
                          </span>
                        </div>
                        {variants?.length ? (
                          <div className="mb-3 flex flex-wrap items-center gap-1.5">
                            {variants.map((variant) => {
                              const isSelected =
                                variant.id === selectedVariantId;
                              return (
                                <button
                                  key={variant.id}
                                  type="button"
                                  onClick={() =>
                                    setActiveVariants((prev) => ({
                                      ...prev,
                                      [item.id]: variant.id,
                                    }))
                                  }
                                  className={cn(
                                    "rounded-[4px] border px-2.5 py-1 font-mono text-[11px] transition-colors",
                                    isSelected
                                      ? "border-[#8ab4f8]/60 bg-[#1e3a5f] text-[#8ab4f8]"
                                      : "border-white/10 bg-black/30 text-zinc-300 hover:border-white/25 hover:text-white"
                                  )}
                                >
                                  {variant.label}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] border border-white/10 bg-zinc-950">
                          <Image
                            src={displayImage}
                            alt={displayAlt}
                            fill
                            loading="eager"
                            className="object-contain object-top"
                          />
                        </div>
                      </div>

                    {/* Details side panel */}
                    <div className="flex min-w-0 flex-col justify-between p-6 sm:p-8 lg:col-span-4">
                      <div className="space-y-4">
                        <Badge
                          variant="secondary"
                          className="rounded-[4px] bg-[#e4f7fb] font-mono text-xs text-[#007b83] dark:bg-[#1b363d] dark:text-[#24c1e0]"
                        >
                          {item.route}
                        </Badge>
                        <h3 className="text-xl font-medium tracking-tight text-foreground sm:text-2xl">
                          {item.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {item.summary}
                        </p>
                        <ul className="space-y-2.5 pt-2">
                          {item.highlights.map((hl) => (
                            <li
                              key={hl}
                              className="flex items-start gap-2.5 text-sm text-foreground"
                            >
                              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#34a853]" />
                              <span>{hl}</span>
                            </li>
                          ))}
                        </ul>
                        {item.docsPath ? (
                          <div className="pt-2">
                            <a
                              href={`${MPRESS_DOCS_URL}${item.docsPath}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-[4px] border border-primary/30 bg-accent px-3 py-1.5 font-mono text-xs font-medium text-primary transition-colors hover:bg-primary/10"
                            >
                              {item.docsLabel ?? "Read documentation"}
                              <ExternalLink className="size-3.5" />
                            </a>
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-8 rounded-[6px] border border-border bg-muted/50 p-3.5 font-mono text-xs text-muted-foreground">
                        Includes hosted{" "}
                        <span className="font-semibold text-foreground">
                          /account
                        </span>{" "}
                        self-service portal for end users (passkeys, TOTP MFA,
                        active sessions &amp; OAuth linking).
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            );
          })}
        </Tabs>

        {/* Thumbnail switcher strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CONSOLE_GALLERY.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "group overflow-hidden rounded-[8px] border bg-background p-2 text-left transition-all",
                  isActive
                    ? "border-primary ring-2 ring-primary/25"
                    : "border-border hover:border-primary/50"
                )}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-zinc-950">
                  <Image
                    src={item.image}
                    alt={item.label}
                    fill
                    loading="eager"
                    className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-1 px-0.5">
                  <span className="truncate text-xs font-medium text-foreground">
                    {item.label}
                  </span>
                  <span className="truncate font-mono text-[10px] text-muted-foreground">
                    {item.route.startsWith("/") ? item.route : "diagram"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
