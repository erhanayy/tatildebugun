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
    return { title: "Şehir Rehberi Bulunamadı | AllTripX" };
  }

  const topNames = guide.places
    .slice(0, 4)
    .map((p) => p.name)
    .join(", ");
  const title = `${guide.cityName} Gezi Rehberi & Gezilecek ${guide.places.length} Yer | ${guide.cityName} Travel Guide — AllTripX`;
  const description = `${guide.cityName} (${guide.countryNameTr}) gezilecek yerler: ${topNames} ve daha fazlası. Akıllı yürüyüş rotaları, hızlı geçiş biletleri ve eSIM rehberi.`;
  const canonical = `${SITE_URL}/destinations/${guide.citySlug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "AllTripX",
      type: "article",
      ...(guide.heroImageUrl ? { images: [{ url: guide.heroImageUrl }] } : {}),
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

