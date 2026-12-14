import type { Metadata } from "next";
import { headers } from "next/headers";
import { GuestMapMaker } from "@/components/public/guest-map-maker";
import { SITE_URL } from "@/lib/seo/slugs";
import type { GuestLocale, GuestMapMode } from "@/lib/map-maker/guest-map";

export const metadata: Metadata = {
  title: "Türkiye 81 İl & Dünya Gezi Haritanı Çıkar (Üyeliksiz) | AllTripX",
  description:
    "Üyeliksiz 20 saniyede Türkiye’nin 81 ilini veya 175+ dünya ülkesini işaretle, yüzde skorunu ve gezgin rütbeni gör, Instagram Story (9:16) & WhatsApp harita kartını ücretsiz indir.",
  keywords: [
    "türkiye gezilen iller haritası",
    "81 il haritası yap",
    "kaç il gezdim",
    "gezdiğim ülkeler haritası",
    "visited countries map maker",
    "turkey provinces map",
    "travel map story card",
    "AllTripX",
  ],
  alternates: {
    canonical: `${SITE_URL}/map-maker`,
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/map-maker`,
    siteName: "AllTripX",
    title: "Türkiye’nin 81 İlinden Kaçını Gezdin? — 20 Saniyede Üyeliksiz Haritanı Çıkar",
    description:
      "Gezdiğin illeri veya dünya ülkelerini işaretle, rütbeni gör ve HD Instagram Story harita kartını ücretsiz indir.",
    images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Türkiye’nin 81 İlinden Kaçını Gezdin? | AllTripX",
    description:
      "Üyeliksiz 20 saniyede Türkiye 81 il veya dünya gezi haritanı boya ve Story kartını indir.",
    images: [`${SITE_URL}/opengraph-image`],
  },
};

interface MapMakerPageProps {
  searchParams: Promise<{ mode?: string; lang?: string }>;
}

export default async function MapMakerPage({ searchParams }: MapMakerPageProps) {
  const params = await searchParams;
  const headerList = await headers();
  const acceptLang = (headerList.get("accept-language") || "").toLowerCase();

  let initialLocale: GuestLocale = "tr";
  if (params.lang === "en") {
    initialLocale = "en";
  } else if (params.lang === "tr") {
    initialLocale = "tr";
  } else if (acceptLang && !acceptLang.startsWith("tr") && !acceptLang.includes("tr-tr")) {
    initialLocale = "en";
  }

  let initialMode: GuestMapMode = "world";
  if (params.mode === "turkey" || params.mode === "tr") {
    initialMode = "turkey";
  } else if (params.mode === "world" || params.mode === "en") {
    initialMode = "world";
  }

  const webAppJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "AllTripX Free Travel Map Maker (Turkey 81 Provinces & World)",
    url: `${SITE_URL}/map-maker`,
    applicationCategory: "TravelApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Interactive no-signup travel map maker to mark visited Turkish provinces (81) and world countries (175+) and export 1080x1920 Instagram Story PNG cards.",
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Türkiye 81 il ve dünya haritası aracı gerçekten üyeliksiz mi?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Evet. Kayıt olmadan Türkiye’nin 81 ilini veya 175+ dünya ülkesini işaretleyip 1080×1920 Instagram Story ve 1080×1080 kare PNG kartını ücretsiz indirebilirsiniz.",
        },
      },
      {
        "@type": "Question",
        name: "Türkiye ve dünya gezme yüzdem nasıl hesaplanıyor?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Türkiye yüzdesi seçtiğiniz il sayısının 81’e oranı ve 7 bölge kapsamıyla; dünya yüzdesi ise 195 ülke ve 6 kıta üzerinden hesaplanır.",
        },
      },
      {
        "@type": "Question",
        name: "Is this visited countries map maker free without registration?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Yes. Mark visited countries or Turkish provinces right in your browser and download HD Story or Square map cards completely free with zero sign-up.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <GuestMapMaker initialMode={initialMode} initialLocale={initialLocale} />
    </>
  );
}
