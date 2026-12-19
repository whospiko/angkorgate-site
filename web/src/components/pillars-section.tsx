import {
  PillarIconBlue,
  PillarIconGreen,
  PillarIconYellow,
} from "@/components/osg-illustrations";

const PILLARS = [
  {
    title: "Deploy",
    subtitle: "Zero-config local dev",
    description:
      "Boot Core (:8080) and Console (:4000) in seconds with SQLite, auto-seeded roles, Console OIDC client, and built-in Dev Outbox — then scale to PostgreSQL 16 and Redis 7.",
    icon: PillarIconBlue,
  },
  {
    title: "Authenticate",
    subtitle: "OIDC 1.0 & Passkeys",
    description:
      "Standard Discovery, RS256 JWKS, PKCE, Client Credentials, plus opt-in WebAuthn Passkeys, TOTP MFA, Magic Links (disabled by default on fresh boot), and 6 social OAuth providers.",
    icon: PillarIconYellow,
  },
  {
    title: "Govern",
    subtitle: "Multi-Tenant, RBAC & Live Alerts",
    description:
      "Isolate apps, users, roles, keys, and HR per Tenant Workspace (/tenants), guard 43 AES-256-GCM settings behind 5-min Step-Up Sudo, and stream Dual-Bot Telegram alerts.",
    icon: PillarIconGreen,
  },
];

export function PillarsSection() {
  return (
    <section
      id="pillars"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-background py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[708px] space-y-4 text-center">
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Built for every engineering team
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            AngkorGate pairs a high-security NestJS Core engine with an Entra
            Admin Center-inspired Next.js Console and Self-Service Account Portal
            — giving teams Keycloak-grade identity without heavy operational
            overhead.
          </p>
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex flex-col items-center space-y-3 px-2 text-center"
              >
                <Icon />
                <h3 className="text-xl font-medium tracking-tight text-foreground">
                  {pillar.title}
                </h3>
                <p className="font-mono text-xs text-primary">
                  {pillar.subtitle}
                </p>
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
