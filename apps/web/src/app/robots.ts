import type { MetadataRoute } from "next";

const origin = process.env.WEB_APP_ORIGIN ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Authenticated and transactional surfaces must never be indexed.
        disallow: ["/api/", "/dashboard/", "/onboarding", "/reset-password", "/forgot-password"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}
