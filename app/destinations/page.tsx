import type { Metadata } from "next";
import { getPublicDestinationsIndex } from "@/lib/seo/destinations";
import { SITE_URL } from "@/lib/seo/slugs";
import { DestinationsDirectoryClient } from "@/components/public/destinations-directory-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tatil & Gezi Rehberleri, Gezilecek Yerler | World City Guides",
  description:
    "Türkiye ve dünyadan en popüler tatil ve şehir rehberleri, gezilecek yerler, müzeler, akıllı yürüyüş rotaları, hızlı geçiş biletleri ve eSIM seçenekleri. Free city travel guides, top places to visit & walking routes.",
  keywords: [
    "tatil yerleri",
    "gezi rehberi",
    "şehir rehberleri",
    "gezilecek yerler",
    "gezi rotaları",
    "yürüyüş rotası",
    "tatil önerileri",
    "müze rehberi",
    "city guides",
    "places to visit",
    "travel itineraries",
    "vacation destinations",
    "walking routes",
    "tourist attractions",
  ],
  alternates: {
    canonical: `${SITE_URL}/destinations`,
  },
  openGraph: {
    title: "Tatil & Gezi Rehberleri, Gezilecek Yerler | AllTripX",
    description:
      "Paris, Roma, İstanbul, Londra, Tokyo ve onlarca şehirde gezilecek yerler, yürüyüş rotaları ve seyahat rehberleri.",
    url: `${SITE_URL}/destinations`,
    siteName: "AllTripX",
    locale: "tr_TR",
    alternateLocale: ["en_US"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Tatil & Gezi Rehberleri, Gezilecek Yerler | AllTripX",
    description:
      "Türkiye ve dünyadan şehir rehberleri, yürüyüş rotaları ve ikonik mekanlar. World city guides & walking routes.",
  },
};

export default async function DestinationsIndexPage() {
  const cities = await getPublicDestinationsIndex();
  return <DestinationsDirectoryClient cities={cities} />;
}

