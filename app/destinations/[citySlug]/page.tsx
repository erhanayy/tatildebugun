import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicCityGuide } from "@/lib/seo/destinations";
import { buildCityJsonLd, SITE_URL } from "@/lib/seo/slugs";
import { CityGuideView } from "@/components/public/city-guide-view";

export const dynamic = "force-dynamic";

interface CityPageProps {
  params: Promise<{ citySlug: string }>;
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  const { citySlug } = await params;
  const guide = await getPublicCityGuide(citySlug);
  if (!guide) {
    return { title: "Şehir Rehberi Bulunamadı" };
  }

  const topNames = guide.places
    .slice(0, 4)
    .map((p) => p.name)
    .join(", ");
  const title = `${guide.cityName} Gezi Rehberi, Tatil & Gezilecek ${guide.places.length} Yer | ${guide.cityName} Travel Guide`;
  const description = `${guide.cityName} (${guide.countryNameTr}) gezilecek yerler, tatil ve gezi rotası: ${topNames} ve daha fazlası. Akıllı yürüyüş rotaları, hızlı geçiş biletleri ve eSIM. Top ${guide.places.length} places to visit & walking itinerary in ${guide.cityName}, ${guide.countryNameEn}.`;
  const canonical = `${SITE_URL}/destinations/${guide.citySlug}`;

  return {
    title,
    description,
    keywords: [
      `${guide.cityName} gezilecek yerler`,
      `${guide.cityName} gezi rehberi`,
      `${guide.cityName} tatil`,
      `${guide.cityName} rota`,
      `${guide.cityName} yürüyüş rotası`,
      `${guide.countryNameTr} gezi`,
      `${guide.countryNameTr} tatil`,
      `${guide.cityName} travel guide`,
      `${guide.cityName} places to visit`,
      `${guide.cityName} itinerary`,
      `${guide.cityName} vacation`,
      `${guide.cityName} things to do`,
      `${guide.countryNameEn} eSIM`,
      `${guide.cityName} tickets`,
    ],
    alternates: { canonical },
    openGraph: {
      title: `${title} | AllTripX`,
      description,
      url: canonical,
      siteName: "AllTripX",
      locale: "tr_TR",
      alternateLocale: ["en_US"],
      type: "article",
      ...(guide.heroImageUrl ? { images: [{ url: guide.heroImageUrl, alt: guide.cityName }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | AllTripX`,
      description,
      ...(guide.heroImageUrl ? { images: [guide.heroImageUrl] } : {}),
    },
  };
}

export default async function CityGuidePage({ params }: CityPageProps) {
  const { citySlug } = await params;
  const guide = await getPublicCityGuide(citySlug);
  if (!guide) {
    notFound();
  }

  const jsonLd = buildCityJsonLd({
    cityName: guide.cityName,
    countryName: guide.countryNameEn,
    citySlug: guide.citySlug,
    description: `Explore ${guide.places.length} top landmarks, museums, and smart walking routes in ${guide.cityName}, ${guide.countryNameEn}.`,
    imageUrl: guide.heroImageUrl,
    places: guide.places.map((p) => ({
      name: p.name,
      placeSlug: p.placeSlug,
      imageUrl: p.imageUrl,
    })),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CityGuideView guide={guide} />
    </>
  );
}

