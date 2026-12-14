import {
  BellRing,
  Check,
  ExternalLink,
  Fingerprint,
  Globe,
  KeyRound,
  LayoutGrid,
  Lock,
  Shield,
  Webhook,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FEATURE_HIGHLIGHTS, type FeatureItem } from "@/lib/angkorgate-data";
import { getDocsSiteUrl } from "@/lib/site-config";

const MPRESS_DOCS_URL = getDocsSiteUrl();

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  oidc: KeyRound,
  passkeys: Fingerprint,
  "step-up": Lock,
  "telegram-alerts": BellRing,
  "entra-ui": LayoutGrid,
  rbac: Shield,
  apikeys: Webhook,
  "social-cms": Globe,
};

const ACCENT_STYLES: Record<FeatureItem["accent"], string> = {
  indigo:
    "bg-[#e8f0fe] text-[#1a73e8] border-[#d2e3fc] dark:bg-[#1e3a5f] dark:text-[#8ab4f8] dark:border-[#2c4c7a]",
  emerald:
    "bg-[#e6f4ea] text-[#137333] border-[#ceead6] dark:bg-[#193b27] dark:text-[#81c995] dark:border-[#255538]",
  amber:
    "bg-[#fef7e0] text-[#b06000] border-[#feefc3] dark:bg-[#3d3116] dark:text-[#fdd663] dark:border-[#594822]",
  violet:
    "bg-[#f3e8fd] text-[#7627bb] border-[#e4c6fb] dark:bg-[#34234a] dark:text-[#d7aefb] dark:border-[#4b336b]",
  sky:
    "bg-[#e4f7fb] text-[#007b83] border-[#cbf0f8] dark:bg-[#183840] dark:text-[#24c1e0] dark:border-[#25525e]",
  rose:
    "bg-[#fce8e6] text-[#c5221f] border-[#fad2cf] dark:bg-[#422120] dark:text-[#f28b82] dark:border-[#61312f]",
};

export function HighlightsSection() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-[var(--surface-grey)] py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[708px] space-y-3 text-center">
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Complete IAM capabilities, verified in TypeScript
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Every protocol flow, security guard, and operational console tool
            runs across{" "}
            <code className="font-mono text-sm text-foreground">
              angkorgate-core
            </code>{" "}
            and{" "}
            <code className="font-mono text-sm text-foreground">
              angkorgate-console
            </code>
            .
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {FEATURE_HIGHLIGHTS.map((item) => {
            const Icon = ICON_MAP[item.id] ?? Shield;
            return (
              <Card
                key={item.id}
                className="osg-card-hover flex flex-col rounded-[8px] border border-border bg-background shadow-none"
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`inline-flex size-10 items-center justify-center rounded-[8px] border ${ACCENT_STYLES[item.accent]}`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <Badge
                      variant="secondary"
                      className="rounded-[4px] font-mono text-[11px] font-medium"
                    >
                      {item.badge}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg font-medium tracking-tight text-foreground">
                    {item.title}
                  </CardTitle>
                  <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto pt-0">
                  <ul className="space-y-2 border-t border-border/70 pt-4">
                    {item.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2 text-xs text-muted-foreground"
                      >
                        <Check className="mt-0.5 size-3.5 shrink-0 text-[#34a853]" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                  {item.docsPath ? (
                    <div className="mt-4 border-t border-border/60 pt-3">
                      <a
                        href={`${MPRESS_DOCS_URL}${item.docsPath}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-medium text-primary hover:underline"
                      >
                        {item.docsLabel ?? "Read guide"}
                        <ExternalLink className="size-3" />
                      </a>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
