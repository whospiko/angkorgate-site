import Link from "next/link";
import { ArrowRight, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ANGKORGATE_FAQS, ANGKORGATE_RELEASE_TAG } from "@/lib/angkorgate-data";

export function FaqSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-[var(--surface-grey)] py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[708px] space-y-3 text-center">
          <Badge
            variant="outline"
            className="gap-1.5 rounded-[4px] border-primary/30 bg-accent font-mono text-xs text-primary"
          >
            <HelpCircle className="size-3.5" />
            Quick Answers
          </Badge>
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Direct technical answers on deployment modes,{" "}
            {ANGKORGATE_RELEASE_TAG} security defaults, Entra-style Console UX,
            Dual-Bot Telegram Alerting, login templates, and SDK integration.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {ANGKORGATE_FAQS.map((item) => (
            <Card
              key={item.q}
              className="min-w-0 rounded-[8px] border border-border bg-[var(--surface-grey)] shadow-none"
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-medium leading-snug text-foreground">
                  <h3>{item.q}</h3>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href="/docs#connect-app"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-primary hover:underline"
          >
            Read the full Connect Your Application &amp; Deployment Reference
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
