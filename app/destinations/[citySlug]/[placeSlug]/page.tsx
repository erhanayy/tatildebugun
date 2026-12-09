import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicPlaceGuide } from "@/lib/seo/destinations";
import { buildRichPlaceMetaDescription } from "@/lib/seo/place-enrichment";
import { buildPlaceJsonLd, SITE_URL } from "@/lib/seo/slugs";
import { PlaceGuideView } from "@/components/public/place-guide-view";

export const dynamic = "force-dynamic";

interface PlacePageProps {
  params: Promise<{ citySlug: string; placeSlug: string }>;
}

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const { citySlug, placeSlug } = await params;
  const data = await getPublicPlaceGuide(citySlug, placeSlug);
  if (!data) {
    return { title: "Mekan Bulunamadı" };
  }

  const summary = buildRichPlaceMetaDescription({
    placeName: data.place.name,
    cityName: data.cityName,
    countryNameTr: data.countryNameTr,
    existingSummary:
      data.place.summaryTr || data.place.summaryEn || data.place.description || null,
    essentials: data.visitEssentials,
    nearestPlace: data.nearbyPlaces[0]
      ? { name: data.nearbyPlaces[0].name, distanceKm: data.nearbyPlaces[0].distanceKm }
      : null,
    totalCityPlaces: data.totalCityPlaces,
  });

  const title = `${data.place.name}, ${data.cityName} — Gezi Rehberi, Rota & Bilet`;
  const canonical = `${SITE_URL}/destinations/${data.citySlug}/${data.place.placeSlug}`;

  return {
    title,
    description: summary.slice(0, 160),
    keywords: [
      data.place.name,
      `${data.place.name} ${data.cityName}`,
      `${data.place.name} bilet`,
      `${data.place.name} gezi rehberi`,
      `${data.place.name} nerede`,
      `${data.cityName} gezilecek yerler`,
      `${data.cityName} tatil`,
      `${data.cityName} rota`,
      `${data.place.name} tickets`,
      `${data.place.name} guide`,
      `${data.cityName} travel guide`,
      `${data.cityName} attractions`,
    ],
    alternates: { canonical },
    openGraph: {
      title: `${title} | AllTripX`,
      description: summary.slice(0, 200),
      url: canonical,
      siteName: "AllTripX",
      locale: "tr_TR",
      alternateLocale: ["en_US"],
      type: "article",
      ...(data.place.imageUrl ? { images: [{ url: data.place.imageUrl, alt: data.place.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | AllTripX`,
      description: summary.slice(0, 200),
      ...(data.place.imageUrl ? { images: [data.place.imageUrl] } : {}),
    },
  };
}

export default async function PlaceGuidePage({ params }: PlacePageProps) {
  const { citySlug, placeSlug } = await params;
  const data = await getPublicPlaceGuide(citySlug, placeSlug);
  if (!data) {
    notFound();
  }

  const jsonLd = buildPlaceJsonLd({
    placeName: data.place.name,
    cityName: data.cityName,
    countryName: data.countryNameEn,
    citySlug: data.citySlug,
    placeSlug: data.place.placeSlug,
    description:
      data.place.summaryEn ||
      data.place.summaryTr ||
      data.place.description ||
      buildRichPlaceMetaDescription({
        placeName: data.place.name,
        cityName: data.cityName,
        countryNameTr: data.countryNameTr,
        existingSummary: null,
        essentials: data.visitEssentials,
        nearestPlace: data.nearbyPlaces[0]
          ? { name: data.nearbyPlaces[0].name, distanceKm: data.nearbyPlaces[0].distanceKm }
          : null,
        totalCityPlaces: data.totalCityPlaces,
      }),
    imageUrl: data.place.imageUrl,
    latitude: data.place.latitude,
    longitude: data.place.longitude,
    estimatedDurationLabel: data.visitEssentials.durationLabelEn,
    faqItems: data.faqItems.map((f) => ({
      question: f.questionTr,
      answer: f.answerTr,
    })),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PlaceGuideView data={data} />
    </>
  );
}

