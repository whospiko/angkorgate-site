import {
  BadgeCheck,
  CheckCircle2,
  Code2,
  Container,
  ExternalLink,
  FileCode2,
  KeyRound,
  Lock,
  PackageCheck,
  Radar,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ANGKORGATE_RELEASE_TAG,
  REPO_URL,
  SECURITY_METRICS,
  SECURITY_PIPELINE_GATES,
  SECURITY_RUNTIME_CONTROLS,
  VERIFICATION_SUITES,
} from "@/lib/angkorgate-data";
import { getDocsSiteUrl } from "@/lib/site-config";

const MPRESS_DOCS_URL = getDocsSiteUrl().replace(/\/+$/, "");

const GATE_ICONS = {
  "01": KeyRound,
  "02": Code2,
  "03": PackageCheck,
  "04": Container,
  "05": Radar,
  "06": BadgeCheck,
} as const;

export function SecurityAssuranceSection() {
  return (
    <section
      id="security"
      className="scroll-mt-20 border-b border-[#e8eaed] bg-background py-16 sm:py-24 dark:border-border"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mx-auto max-w-[760px] space-y-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ceead6] bg-[#e6f4ea] px-3 py-1 font-mono text-xs font-medium text-[#137333] dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995]">
            <ShieldCheck className="size-3.5" />
            <span>Verified DevSecOps Assurance • {ANGKORGATE_RELEASE_TAG}</span>
          </div>
          <h2 className="text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
            Security testing you can verify before deploying
          </h2>
          <p className="text-base leading-relaxed text-muted-foreground">
            An identity gateway must prove its integrity transparently. Every
            release build runs a 5-tool open-source DevSecOps gate inside isolated
            containers alongside 675 automated suite tests, runtime E2E smoke
            probes, CycloneDX SBOM generation, and optional Cosign image signing.
          </p>
        </div>

        {/* Verified Security & Test KPI Strip */}
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SECURITY_METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-[8px] border border-border bg-[var(--surface-grey)] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-2xl font-medium tracking-tight text-foreground sm:text-[26px]">
                  {metric.value}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex size-2.5 rounded-full bg-[#34a853]"
                />
              </div>
              <p className="mt-2 text-sm font-medium text-foreground">
                {metric.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {metric.detail}
              </p>
            </div>
          ))}
        </div>

        {/* 6-Stage Lean DevSecOps Pipeline Flow */}
        <div className="mt-10 rounded-[8px] border border-border bg-[var(--surface-grey)] p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Terminal className="size-4 text-primary" />
                <h3 className="text-lg font-medium tracking-tight text-foreground">
                  Automated Jenkins DevSecOps Pipeline (Docker-Isolated)
                </h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Shift-left secret scanning, SAST, SCA, container CVE auditing,
                live container DAST, and signed OCI delivery.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="rounded-[4px] border-border bg-background px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground"
              >
                DEVSECOPS_STRICT=true
              </Badge>
              <Badge
                variant="outline"
                className="rounded-[4px] border-[#ceead6] bg-[#e6f4ea] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#137333] dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995]"
              >
                SARIF + CycloneDX SBOM
              </Badge>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SECURITY_PIPELINE_GATES.map((gate) => {
              const Icon =
                GATE_ICONS[gate.step as keyof typeof GATE_ICONS] ?? ShieldCheck;
              return (
                <div
                  key={gate.step}
                  className="flex flex-col justify-between rounded-[8px] border border-border bg-background p-5 transition-colors hover:border-primary/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2">
                        <span className="inline-flex size-7 items-center justify-center rounded-[6px] border border-[#d2e3fc] bg-[#e8f0fe] text-[#1a73e8] dark:border-[#2c4c7a] dark:bg-[#1e3a5f] dark:text-[#8ab4f8]">
                          <Icon className="size-3.5" />
                        </span>
                        <span className="font-mono text-xs font-medium text-muted-foreground">
                          Gate {gate.step}
                        </span>
                      </div>
                      <Badge
                        variant="outline"
                        className="rounded-[4px] border-border bg-[var(--surface-grey)] px-2 py-0.5 font-mono text-[11px] font-normal text-muted-foreground"
                      >
                        {gate.tool}
                      </Badge>
                    </div>

                    <h4 className="mt-3.5 text-base font-medium tracking-tight text-foreground">
                      {gate.stage}
                    </h4>
                    <p className="mt-1 font-mono text-[11px] text-primary">
                      {gate.badge}
                    </p>
                    <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                      {gate.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-border pt-3 font-mono text-[11px] text-[#137333] dark:text-[#81c995]">
                    <CheckCircle2 className="size-3.5 shrink-0 text-[#34a853]" />
                    <span className="truncate">{gate.evidence}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Verification Split: Automated Test Suites vs Runtime Hardening */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left 6 columns: Test Suites & Live Smoke */}
          <div className="flex flex-col justify-between rounded-[8px] border border-border bg-[var(--surface-grey)] p-6 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-[#34a853]" />
                  <h3 className="text-lg font-medium tracking-tight text-foreground">
                    Verified Test Suites &amp; Live Smoke Checks
                  </h3>
                </div>
                <Badge
                  variant="outline"
                  className="rounded-[4px] border-[#ceead6] bg-[#e6f4ea] px-2 py-0.5 font-mono text-[11px] font-medium text-[#137333] dark:border-[#255538] dark:bg-[#193b27] dark:text-[#81c995]"
                >
                  100 Suites • 675 Tests
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Every push verifies Core backend logic, Console SSR/schema
                contracts, and all five published{" "}
                <code className="font-mono text-xs text-foreground">
                  @angkorgate/*
                </code>{" "}
                SDKs inside clean Node 24 containers before image promotion.
              </p>

              <div className="space-y-3 pt-1">
                {VERIFICATION_SUITES.map((suite) => (
                  <div
                    key={suite.target}
                    className="rounded-[6px] border border-border bg-background p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-foreground">
                        {suite.target}
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <span className="rounded-[4px] bg-[#e6f4ea] px-2 py-0.5 font-medium text-[#137333] dark:bg-[#193b27] dark:text-[#81c995]">
                          {suite.suites}
                        </span>
                        <span className="rounded-[4px] border border-border bg-[var(--surface-grey)] px-2 py-0.5 text-foreground">
                          {suite.tests}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {suite.scope}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-[6px] border border-border bg-background p-3.5 text-xs leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">
                Runtime E2E Smoke (<code className="font-mono">smoke:sqlite</code>{" "}
                + Container Boot):{" "}
              </span>
              Verifies uninitialized{" "}
              <code className="font-mono text-foreground">
                /system/setup-status
              </code>
              , setup completion + permanent{" "}
              <code className="font-mono text-foreground">403</code> lock,{" "}
              <code className="font-mono text-foreground">/auth/me</code>, RS256
              JWKS, Swagger{" "}
              <code className="font-mono text-foreground">/api-json</code>,
              disabled default Passkey/Magic Link posture, and{" "}
              <code className="font-mono text-foreground">/login</code>{" "}
              <code className="font-mono text-foreground">200</code>.
            </div>
          </div>

          {/* Right 6 columns: Cryptographic & Protocol Controls */}
          <div className="flex flex-col justify-between rounded-[8px] border border-border bg-[var(--surface-grey)] p-6 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Lock className="size-4 text-primary" />
                  <h3 className="text-lg font-medium tracking-tight text-foreground">
                    Cryptographic &amp; Access Hardening
                  </h3>
                </div>
                <Badge
                  variant="outline"
                  className="rounded-[4px] border-border bg-background px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground"
                >
                  Defense in Depth
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Static SAST rules and protocol boundaries are hardened directly in
                application code—never disabled to silence scanners.
              </p>

              <div className="space-y-3 pt-1">
                {SECURITY_RUNTIME_CONTROLS.map((ctrl) => (
                  <div
                    key={ctrl.title}
                    className="rounded-[6px] border border-border bg-background p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {ctrl.title}
                      </span>
                      <span className="font-mono text-[11px] text-primary">
                        {ctrl.mechanism}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {ctrl.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Trust Verification Links */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <a
                href={`${MPRESS_DOCS_URL}/architecture/security-and-testing/`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <ShieldCheck className="size-3.5" />
                <span>Read Security Testing Docs</span>
                <ExternalLink className="size-3" />
              </a>
              <a
                href={`${REPO_URL}/blob/main/Jenkinsfile`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <FileCode2 className="size-3.5 text-muted-foreground" />
                <span>Inspect Jenkinsfile &amp; Policies</span>
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
