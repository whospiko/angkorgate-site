import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Roboto, Roboto_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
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

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AngkorGate IAM — One Gateway. Every Identity.",
    template: "%s | AngkorGate IAM",
  },
  description:
    "Open-source, self-hostable single-tenant Identity & Access Management (IAM) platform built with NestJS 12 and Next.js 16. OIDC 1.0, OAuth 2.0, WebAuthn Passkeys, RBAC, Step-Up Auth, API Keys, and official SDKs.",
  keywords: [
    "AngkorGate",
    "IAM",
    "OIDC",
    "OAuth 2.0",
    "Passkeys",
    "WebAuthn",
    "RBAC",
    "Self-Hosted Auth",
    "NestJS",
    "Next.js",
  ],
  openGraph: {
    type: "website",
    title: "AngkorGate IAM — One Gateway. Every Identity.",
    description:
      "Self-hosted OIDC 1.0 / OAuth 2.0, WebAuthn Passkeys, 5-min Step-Up Sudo, RBAC, Scoped API Keys, and drop-in TypeScript SDKs with zero-config SQLite startup.",
    images: [
      {
        url: "/images/console-dashboard.png",
        width: 1440,
        height: 900,
        alt: "AngkorGate Admin Center Console Dashboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AngkorGate IAM — One Gateway. Every Identity.",
    description:
      "Open-source, self-hosted Identity & Access Management built with NestJS 12 & Next.js 16.",
    images: ["/images/console-dashboard.png"],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/images/angkorgate-logo.jpeg",
  },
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
