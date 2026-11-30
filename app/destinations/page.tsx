import type { Metadata } from "next";
import { getPublicDestinationsIndex } from "@/lib/seo/destinations";
import { SITE_URL } from "@/lib/seo/slugs";
import { DestinationsDirectoryClient } from "@/components/public/destinations-directory-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Şehir Rehberleri & Gezilecek Yerler | World City Guides — AllTripX",
  description:
    "Türkiye ve dünyadan en popüler şehir rehberleri, müzeler, tarihi mekanlar, akıllı yürüyüş rotaları, hızlı geçiş biletleri ve eSIM seçenekleri.",
  alternates: {
    canonical: `${SITE_URL}/destinations`,
  },
  openGraph: {
    title: "AllTripX Şehir Rehberleri & Gezilecek Yerler",
    description:
      "Paris, Roma, İstanbul, Londra, Tokyo ve onlarca şehirde gezilecek yerler, yürüyüş rotaları ve seyahat rehberleri.",
    url: `${SITE_URL}/destinations`,
    siteName: "AllTripX",
    type: "website",
  },
};

export default async function DestinationsIndexPage() {
  const cities = await getPublicDestinationsIndex();
  return <DestinationsDirectoryClient cities={cities} />;
}

