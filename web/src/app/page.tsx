import { SiteHeader } from "@/components/site-header";
import { HeroSection } from "@/components/hero-section";
import { PillarsSection } from "@/components/pillars-section";
import { ConsoleGallery } from "@/components/console-gallery";
import { SdkIntegrationSection } from "@/components/sdk-integration-section";
import { HighlightsSection } from "@/components/highlights-section";
import { ComparisonSection } from "@/components/comparison-section";
import { ArchitectureDeploymentSection } from "@/components/architecture-deployment-section";
import { SiteFooter } from "@/components/site-footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <SiteHeader />
      <main className="flex-1">
        <HeroSection />
        <PillarsSection />
        <ConsoleGallery />
        <SdkIntegrationSection />
        <HighlightsSection />
        <ComparisonSection />
        <ArchitectureDeploymentSection />
      </main>
      <SiteFooter />
    </div>
  );
}
