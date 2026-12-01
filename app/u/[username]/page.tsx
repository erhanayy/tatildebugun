import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicTravelerProfile } from "@/lib/seo/public-profile";
import { buildTravelerProfileJsonLd, SITE_URL } from "@/lib/seo/slugs";
import { PublicTravelerProfileView } from "@/components/public/public-traveler-profile-view";

export const dynamic = "force-dynamic";

interface PublicUserPageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: PublicUserPageProps): Promise<Metadata> {
  const { username } = await params;
  const profile = await getPublicTravelerProfile(username);
  if (!profile) {
    return {
      title: "Gezgin Haritası Bulunamadı",
      robots: { index: false, follow: false },
    };
  }

  const title = `${profile.displayName} (@${profile.username}) — ${profile.countriesCount} Ülke, ${profile.citiesCount} Şehir Gezi Haritası`;
  const description =
    profile.bio ||
    `${profile.displayName}, AllTripX interaktif dünya haritasında ${profile.countriesCount} ülke ve ${profile.citiesCount} şehir keşfetti (%${profile.worldPercentage}). ${profile.countriesCount} countries & ${profile.citiesCount} cities explored on AllTripX.`;
  const canonical = `${SITE_URL}/u/${profile.username}`;

  return {
    title,
    description,
    keywords: [
      "seyahat haritası",
      "gezi haritası",
      "gezgin pasaportu",
      "tatil rotası",
      "travel map",
      "visited countries",
      profile.username,
    ],
    alternates: { canonical },
    openGraph: {
      title: `${title} | AllTripX`,
      description,
      url: canonical,
      siteName: "AllTripX",
      locale: "tr_TR",
      alternateLocale: ["en_US"],
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | AllTripX`,
      description,
    },
  };
}

export default async function PublicTravelerPage({ params }: PublicUserPageProps) {
  const { username } = await params;
  const profile = await getPublicTravelerProfile(username);
  if (!profile) {
    notFound();
  }

  const jsonLd = buildTravelerProfileJsonLd({
    username: profile.username,
    displayName: profile.displayName,
    bio: profile.bio,
    countriesCount: profile.countriesCount,
    citiesCount: profile.citiesCount,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicTravelerProfileView profile={profile} />
    </>
  );
}

