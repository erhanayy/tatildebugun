import type { Metadata } from "next";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { LandingView } from "@/components/landing/landing-view";
import { getPublicDestinationsIndex, type PublicDestinationCard } from "@/lib/seo/destinations";
import { getHomepageFeaturedTravelers } from "@/lib/actions/social-showcase";
import type { HomepageFeaturedTravelerDTO } from "@/lib/constants/social";
import { buildWebsiteJsonLd, SITE_URL } from "@/lib/seo/slugs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "AllTripX | Tatil, Gezi Haritası, Şehir Rehberleri & Travel Map",
  },
  description:
    "Tatil ve gezi rotalarını planla, üyeliksiz şehir ve müze rehberlerini keşfet, interaktif dünya haritanda pinle, canlı check-in ile +100 puan kazan. Plan trips, explore free city guides & map your world.",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: "AllTripX | Tatil, Gezi Haritası, Şehir Rehberleri & Travel Map",
    description:
      "Gezilecek yerler, akıllı yürüyüş rotaları, fotoğraf GPS mekan eşleme, interaktif dünya haritası ve Gezgin Ligi.",
    url: SITE_URL,
    siteName: "AllTripX",
    locale: "tr_TR",
    alternateLocale: ["en_US"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AllTripX | Tatil, Gezi Haritası, Şehir Rehberleri & Travel Map",
    description:
      "Tatil, gezi, rota ve şehir rehberleri tek platformda. Travel map, walking itineraries & explorer league.",
  },
};

export default async function HomePage() {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  let cities: PublicDestinationCard[] = [];
  let featuredTravelers: HomepageFeaturedTravelerDTO[] = [];
  try {
    [cities, featuredTravelers] = await Promise.all([
      getPublicDestinationsIndex(),
      getHomepageFeaturedTravelers(6),
    ]);
  } catch {
    cities = [];
    featuredTravelers = [];
  }

  const jsonLd = buildWebsiteJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingView cities={cities} featuredTravelers={featuredTravelers} />
    </>
  );
}
