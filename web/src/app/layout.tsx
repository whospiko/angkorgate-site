import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Roboto, Roboto_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { REPO_URL } from "@/lib/angkorgate-data";
import {
  getSiteUrl,
  OG_IMAGE_PATH,
  SEO_KEYWORDS,
  serializeJsonLd,
  SITE_NAME,
} from "@/lib/site-config";
import "./globals.css";

const displaySans = Plus_Jakarta_Sans({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const roboto = Roboto({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const robotoMono = Roboto_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const siteUrl = getSiteUrl();

const ROOT_TITLE = "AngkorGate IAM — One Gateway. Every Identity.";
const ROOT_DESCRIPTION =
  "Open-source, self-hostable multi-tenant Identity & Access Management (IAM) platform built with NestJS 12 and Next.js 16. Isolated Tenant Workspaces, OIDC 1.0, OAuth 2.0, PKCE, WebAuthn Passkeys, RBAC, Step-Up Auth, Scoped API Keys, and official TypeScript SDKs.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: SITE_NAME,
  title: {
    default: ROOT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: ROOT_DESCRIPTION,
  keywords: SEO_KEYWORDS,
  authors: [{ name: "Heng Kakada", url: REPO_URL }],
  creator: "Heng Kakada",
  publisher: "AngkorGate",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: SITE_NAME,
    locale: "en_US",
    title: ROOT_TITLE,
    description:
      "Self-hosted OIDC 1.0 / OAuth 2.0, PKCE, WebAuthn Passkeys, 5-min Step-Up Sudo, RBAC, Scoped API Keys, and drop-in TypeScript SDKs with zero-config SQLite startup.",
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
    title: ROOT_TITLE,
    description:
      "Open-source, self-hosted Identity & Access Management built with NestJS 12 & Next.js 16.",
    images: [OG_IMAGE_PATH],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/images/angkorgate-logo.jpeg",
  },
};

const ROOT_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: SITE_NAME,
      description: ROOT_DESCRIPTION,
      inLanguage: "en-US",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: SITE_NAME,
      url: siteUrl,
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/images/angkorgate-logo.jpeg`,
      },
      sameAs: [REPO_URL],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${displaySans.variable} ${roboto.variable} ${robotoMono.variable}`}
    >
      <body className="min-h-screen flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(ROOT_JSON_LD) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
