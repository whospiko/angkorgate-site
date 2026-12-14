import { Check, Gauge, Terminal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CopyButton } from "@/components/copy-button";
import {
  API_ENVELOPE_SAMPLE,
  COMPARISON_ROWS,
  DEV_ACCOUNTS,
} from "@/lib/angkorgate-data";

const SEEDED_CLIENTS = [
  {
    id: "angkorgate-console",
    type: "Public SPA (PKCE • Default)",
    note: "Seeded on clean boot — Admin Center & /account portal on :4000",
  },
  {
    id: "demo-app",
    type: "Public SPA (Opt-In: SEED_DEMO_APPS=true)",
    note: "Optional test client for oidcdebugger.com & localhost:3000/5173",
  },
];

export function ComparisonSection() {
  return (
    <section
      id="compare"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-[var(--surface-grey)] py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[708px] space-y-3 text-center">
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Why teams choose AngkorGate
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            Self-hosted control without Keycloak JVM overhead, Auth0 per-MAU
            pricing, or hand-rolled JWT authentication boilerplate.
          </p>
        </div>

        {/* Clean Hairline Comparison Table */}
        <div className="mt-10 overflow-x-auto rounded-[8px] border border-border bg-background">
          <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
            <thead className="border-b border-border bg-[var(--surface-grey)]">
              <tr>
                <th className="px-4 py-3.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Capability
                </th>
                <th className="bg-[#e8f0fe] px-4 py-3.5 font-medium text-[#1967d2] dark:bg-[#1e3a5f] dark:text-[#8ab4f8]">
                  AngkorGate IAM
                </th>
                <th className="px-4 py-3.5 font-medium text-foreground">
                  Keycloak
                </th>
                <th className="px-4 py-3.5 font-medium text-foreground">
                  Managed SaaS (Auth0/Clerk)
                </th>
                <th className="px-4 py-3.5 font-medium text-foreground">
                  DIY Auth
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/80">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.capability} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {row.capability}
                  </td>
                  <td className="bg-[#e8f0fe]/45 px-4 py-3 font-medium text-foreground dark:bg-[#1e3a5f]/35">
                    <span className="inline-flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-[#34a853]" />
                      <span>{row.angkorgate}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.keycloak}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.saas}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{row.diy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SQLite Dev Sandbox & Core API Envelope */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <Card className="min-w-0 rounded-[8px] border border-border bg-background shadow-none lg:col-span-6">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="gap-1.5 rounded-[4px] bg-[#e8f0fe] font-mono text-xs text-[#1967d2] dark:bg-[#1e3a5f] dark:text-[#8ab4f8]"
                >
                  <Terminal className="size-3.5" />
                  SQLite Dev Sandbox
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  Password: admin1234
                </span>
              </div>
              <CardTitle className="text-lg font-medium">
                Seeded Roles, Console Client &amp; Dev Outbox
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Clean SQLite boot seeds all 8 system roles and{" "}
                <code className="font-mono text-foreground">
                  angkorgate-console
                </code>{" "}
                (<code className="font-mono text-foreground">demo-app</code> is
                opt-in via{" "}
                <code className="font-mono text-foreground">
                  SEED_DEMO_APPS=true
                </code>
                ). Passkeys &amp; Magic Link / OTP start disabled (
                <code className="font-mono text-foreground">false</code>);
                enable them in{" "}
                <code className="font-mono text-foreground">
                  /settings/environment
                </code>{" "}
                and inspect local OTPs in{" "}
                <code className="font-mono text-foreground">
                  /settings/dev-inbox
                </code>
                .
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-2">
                {DEV_ACCOUNTS.slice(0, 4).map((acc) => (
                  <div
                    key={acc.role}
                    className="rounded-[6px] border border-border bg-muted/40 p-2.5"
                  >
                    <p className="font-mono text-[11px] font-semibold text-primary">
                      {acc.role}
                    </p>
                    <p className="truncate font-mono text-xs text-foreground">
                      {acc.email}
                    </p>
                  </div>
                ))}
              </div>
              <div className="space-y-2 rounded-[6px] border border-border bg-muted/30 p-3">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Default &amp; Opt-In OIDC Clients
                </p>
                {SEEDED_CLIENTS.map((client) => (
                  <div
                    key={client.id}
                    className="flex flex-wrap items-center justify-between gap-1 text-xs"
                  >
                    <code className="font-mono font-medium text-foreground">
                      {client.id}
                    </code>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {client.type}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="min-w-0 rounded-[8px] border border-border bg-background shadow-none lg:col-span-6">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant="secondary"
                  className="gap-1.5 rounded-[4px] bg-[#e6f4ea] font-mono text-xs text-[#137333] dark:bg-[#193b27] dark:text-[#81c995]"
                >
                  <Gauge className="size-3.5" />
                  Core API Envelope &amp; Swagger
                </Badge>
                <CopyButton value={API_ENVELOPE_SAMPLE} label="Copy JSON" />
              </div>
              <CardTitle className="text-lg font-medium">
                Predictable REST Responses, OpenAPI &amp; Throttling
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Explore interactive Swagger at{" "}
                <code className="font-mono text-foreground">
                  http://localhost:8080/api
                </code>{" "}
                or raw OpenAPI JSON at{" "}
                <code className="font-mono text-foreground">/api-json</code>.
                Built-in{" "}
                <code className="font-mono text-foreground">
                  AppThrottlerGuard
                </code>{" "}
                enforces 60 req/min globally (5/min login, 3/min register).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-[6px] border border-border bg-muted/40 p-3.5 font-mono text-xs leading-5 text-foreground">
                <code>{API_ENVELOPE_SAMPLE}</code>
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
