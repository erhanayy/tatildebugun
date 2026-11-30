import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/slugs";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/destinations", "/destinations/", "/u/", "/privacy", "/terms", "/support"],
        disallow: [
          "/admin",
          "/admin/",
          "/api/",
          "/dashboard",
          "/feed",
          "/match",
          "/messages",
          "/profile",
          "/passport",
          "/rewards",
          "/points",
          "/tatildeyim",
          "/change-password",
          "/verify-otp",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}

