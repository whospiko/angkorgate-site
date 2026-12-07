import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  return [
    {
      url: `${siteUrl}/`,
      lastModified: new Date("2026-12-07"),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/docs`,
      lastModified: new Date("2026-12-07"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
