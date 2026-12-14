import type { MetadataRoute } from "next";
import { getPublicSitemapEntries } from "@/lib/seo/destinations";
import { SITE_URL } from "@/lib/seo/slugs";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticUrls: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    {
      url: `${SITE_URL}/destinations`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/map-maker`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.95,
    },
    { url: `${SITE_URL}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/support`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];

  try {
    const { cities, places, travelers } = await getPublicSitemapEntries();

    const cityUrls: MetadataRoute.Sitemap = cities.map((c) => ({
      url: `${SITE_URL}/destinations/${c.citySlug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

    const placeUrls: MetadataRoute.Sitemap = places.slice(0, 10000).map((p) => ({
      url: `${SITE_URL}/destinations/${p.citySlug}/${p.placeSlug}`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

    const travelerUrls: MetadataRoute.Sitemap = travelers.map((t) => ({
      url: `${SITE_URL}/u/${encodeURIComponent(t.username)}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    }));

    return [...staticUrls, ...cityUrls, ...placeUrls, ...travelerUrls];
  } catch (err) {
    console.warn("[sitemap] DB okuma uyarısı:", err instanceof Error ? err.message : "unknown");
    return staticUrls;
  }
}

