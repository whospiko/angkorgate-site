import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { HeroSection } from "@/components/hero-section";
import { PillarsSection } from "@/components/pillars-section";
import { ConsoleGallery } from "@/components/console-gallery";
import { SdkIntegrationSection } from "@/components/sdk-integration-section";
import { HighlightsSection } from "@/components/highlights-section";
import { SecurityAssuranceSection } from "@/components/security-assurance-section";
import { ComparisonSection } from "@/components/comparison-section";
import { ArchitectureDeploymentSection } from "@/components/architecture-deployment-section";
import { FaqSection } from "@/components/faq-section";
import { SiteFooter } from "@/components/site-footer";
import {
  ANGKORGATE_FAQS,
  ANGKORGATE_VERSION,
  REPO_URL,
} from "@/lib/angkorgate-data";
import {
  getSiteUrl,
  OG_IMAGE_PATH,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/site-config";

const HOME_TITLE = "AngkorGate IAM — One Gateway. Every Identity.";
const HOME_DESCRIPTION =
  "Self-hosted multi-tenant Identity & Access Management (IAM) gateway backed by a 5-tool DevSecOps pipeline (Gitleaks, Semgrep SAST, Trivy + CycloneDX SBOM, Nuclei/ZAP DAST, Cosign) and 652 automated tests — pairing Multi-Tenant Workspaces & App Ownership Isolation with a Microsoft Entra Admin Center-inspired Console UI, Live Dual-Bot Telegram Alerting, OIDC 1.0, OAuth 2.0, PKCE, App-Scoped Self-Registration & Default Roles, Per-App HR & Organization Scoping, Employees Open API Parity, Granular API Keys, Cute SVG Default Avatars, Dual-Mode RBAC, 5-minute Step-Up Auth, 5 customizable Login Templates, and multi-tenant TypeScript SDKs.";

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE_PATH,
        width: 1440,
        height: 900,
        alt: "AngkorGate Admin Center Console Dashboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
};

export default function HomePage() {
  const siteUrl = getSiteUrl();

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}/#software`,
        name: SITE_NAME,
        url: siteUrl,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Linux, macOS, Windows, Docker",
        softwareVersion: ANGKORGATE_VERSION,
        license: "https://opensource.org/licenses/MIT",
        codeRepository: REPO_URL,
        description: HOME_DESCRIPTION,
        screenshot: `${siteUrl}${OG_IMAGE_PATH}`,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        author: {
          "@type": "Person",
          name: "Heng Kakada",
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: ANGKORGATE_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(homeJsonLd) }}
      />
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <PillarsSection />
        <ConsoleGallery />
        <SdkIntegrationSection />
        <HighlightsSection />
        <SecurityAssuranceSection />
        <ComparisonSection />
        <ArchitectureDeploymentSection />
        <FaqSection />
      </main>
      <SiteFooter />
    </div>
  );
}
