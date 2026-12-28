import type { MetadataRoute } from "next";

const origin = process.env.WEB_APP_ORIGIN ?? "http://localhost:3000";

/** Only publicly reachable, indexable routes are listed. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${origin}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/login`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${origin}/signup`, lastModified, changeFrequency: "monthly", priority: 0.8 },
  ];
}
