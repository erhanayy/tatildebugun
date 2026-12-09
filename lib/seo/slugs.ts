/**
 * AllTripX — Saf SEO Yardımcıları (Slug, Kanonik Şehir Eşleme, Kalite Filtresi & JSON-LD)
 * İstemci, sunucu ve birim testlerden güvenle import edilebilir (DB bağımlılığı yoktur).
 */

import { ALLTRIPX_SOCIAL_SAME_AS } from "@/lib/constants/social";
import { getAppStoreConfig } from "@/lib/constants/app-stores";

export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://alltripx.com").replace(/\/+$/, "");

const TR_CHAR_MAP: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  İ: "i",
  I: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
  ß: "ss",
};

/**
 * Türkçe ve uluslararası karakterleri temiz, SEO uyumlu kebab-case slug'a çevirir.
 * Örn: "Louvre Müzesi" -> "louvre-muzesi", "İstanbul" -> "istanbul"
 */
export function slugifySeo(input: string): string {
  if (!input) return "";
  let replaced = "";
  for (const ch of input.trim()) {
    replaced += TR_CHAR_MAP[ch] ?? ch;
  }
  return replaced
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

/**
 * Farklı dillerde (TR/EN) aynı şehrin mükerrer slug üretmesini engeller.
 * Örn: "Roma" (IT) ve "Rome" (IT) -> aynı kanonik "rome-it" slug'ında birleşir.
 */
const CANONICAL_CITY_ALIASES: Record<string, string> = {
  // İtalya
  "roma:IT": "rome",
  "venedik:IT": "venice",
  "floransa:IT": "florence",
  "milano:IT": "milan",
  "napoli:IT": "naples",
  "torino:IT": "turin",
  "cenova:IT": "genoa",
  // Avrupa
  "londra:GB": "london",
  "atina:GR": "athens",
  "selanik:GR": "thessaloniki",
  "viyana:AT": "vienna",
  "prag:CZ": "prague",
  "budapeste:HU": "budapest",
  "munih:DE": "munich",
  "koln:DE": "cologne",
  "bruksel:BE": "brussels",
  "lizbon:PT": "lisbon",
  "barselona:ES": "barcelona",
  "zurih:CH": "zurich",
  "cenevre:CH": "geneva",
  "kopenhag:DK": "copenhagen",
  "stokholm:SE": "stockholm",
  "varsova:PL": "warsaw",
  "bukres:RO": "bucharest",
  "sofya:BG": "sofia",
  "belgrad:RS": "belgrade",
  "saraybosna:BA": "sarajevo",
  "uskup:MK": "skopje",
  "tiflis:GE": "tbilisi",
  "baku:AZ": "baku",
  "moskova:RU": "moscow",
  "st-petersburg:RU": "saint-petersburg",
  // Orta Doğu & Afrika & Asya
  "bagdat:IQ": "baghdad",
  "kahire:EG": "cairo",
  "marakes:MA": "marrakech",
  "seul:KR": "seoul",
  "singapur:SG": "singapore",
  "pekin:CN": "beijing",
  "sanghay:CN": "shanghai",
  "sidney:AU": "sydney",
  // Türkiye
  "istanbul:TR": "istanbul",
  "izmir:TR": "izmir",
  "kapadokya:TR": "cappadocia",
  "goreme:TR": "cappadocia",
  "canakkale:TR": "canakkale",
  "sanliurfa:TR": "sanliurfa",
  "eskisehir:TR": "eskisehir",
  "mugla:TR": "mugla",
  "nevsehir:TR": "nevsehir",
  "diyarbakir:TR": "diyarbakir",
  "gaziantep:TR": "gaziantep",
};

export function buildCitySlug(cityName: string, countryCode: string): string {
  const cc = countryCode.trim().toUpperCase();
  const baseSlug = slugifySeo(cityName);
  const canonical = CANONICAL_CITY_ALIASES[`${baseSlug}:${cc}`] || baseSlug;
  const ccSlug = slugifySeo(cc);
  return ccSlug ? `${canonical}-${ccSlug}` : canonical;
}

export function buildPlaceSlug(placeName: string): string {
  // Parantez içi ekleri koruyarak ama aşırı uzatmadan temiz slug üret
  const cleaned = placeName.replace(/\s+/g, " ").trim();
  return slugifySeo(cleaned) || "place";
}

const TEST_CITY_PATTERNS = [
  /^test\d*$/i,
  /^deneme\d*$/i,
  /^dummy/i,
  /^sample/i,
  /^asdf/i,
  /^qwer/i,
  /^localhost/i,
  /^foo$/i,
  /^bar$/i,
];

/**
 * Sahte/test şehir kayıtlarının Google'a ve herkese açık sayfalara sızmasını engeller.
 */
export function isQualitySeoCity(cityName: string, placeCount: number): boolean {
  const clean = (cityName || "").trim();
  if (clean.length < 2) return false;
  if (placeCount < 3) return false;
  if (TEST_CITY_PATTERNS.some((re) => re.test(clean))) return false;
  return true;
}

const NON_TOURIST_PLACE_KEYWORDS = [
  // Olumsuz / olay kayıtları
  "bombing",
  "bomb",
  "blast",
  "attack",
  "massacre",
  "shooting",
  "terror",
  "assassination",
  "disaster",
  "earthquake",
  "crash",
  "saldırı",
  "saldiri",
  "patlama",
  "katliam",
  "terör",
  "teror",
  "cinayet",
  "muharebe",
  "kuşatma",
  "kusatma",
  "deprem",
  "yangın",
  "yangin",
  "incident",
  "arson",
  "riot",
  // İdari / altyapı / eğitim / banka / gümrük gürültüsü
  "governorate",
  "municipality",
  "vilayet",
  "belediyesi",
  "belediye başkan",
  "kaymakamlığ",
  "valiliği",
  "courthouse",
  "adliye",
  "tramvayı",
  "tramvayi",
  "sınır kapısı",
  "sinir kapisi",
  "border crossing",
  "gümrük kapısı",
  "police directorate",
  "emniyet müdürlüğü",
  "ilkokulu",
  "ortaokulu",
  "anadolu lisesi",
  "fen lisesi",
  "meslek lisesi",
  "high school",
  "middle school",
  "elementary school",
  "hastanesi",
  "devlet hastanesi",
  "hospital",
  "medical center",
  "metro station",
  "metro istasyonu",
  "tramvay istasyonu",
  "tren istasyonu",
  "railway station",
  "bus station",
  "otogar",
  "embassy of",
  "büyükelçiliği",
  "konsolosluğu",
  "consulate",
  "football club",
  "spor kulübü",
  "election",
  "seçimleri",
  "list of ",
  "listesi",
  "arrondissement of",
  "arrondissement",
  "borough of",
  "mahallesi",
  "ilçesi",
];

/**
 * Wikipedia GeoSearch'ten gelebilecek turistik olmayan (okul, hastane, olay, metro vb.) kayıtları eler.
 */
export function isQualitySeoPlace(placeName: string, cityName?: string): boolean {
  const clean = (placeName || "").trim();
  if (clean.length < 3 || clean.length > 160) return false;
  if (TEST_CITY_PATTERNS.some((re) => re.test(clean))) return false;

  // Türkçe büyük 'İ' -> 'i' dönüşümünde combining dot (\u0307) hatasını önle
  const lower = clean.toLocaleLowerCase("tr-TR").replace(/\u0307/g, "");
  if (cityName && lower === cityName.trim().toLocaleLowerCase("tr-TR").replace(/\u0307/g, "")) {
    return false;
  }
  if (NON_TOURIST_PLACE_KEYWORDS.some((kw) => lower.includes(kw))) return false;
  // Ticari / merkez bankası binalarını ele, ancak nehir kıyısı ("Danube Bank") ve müzeleri ("Bank Museum") koru
  const isBankInstitution =
    /\b(central bank|national bank|savings bank|drummonds bank|commercial bank|reserve bank)\b/i.test(
      lower
    ) ||
    lower.includes("bankası") ||
    lower.includes("bankasi");
  if (isBankInstitution && !lower.includes("museum") && !lower.includes("müze") && !lower.includes("muze")) {
    return false;
  }
  if (
    lower.endsWith(" station") ||
    lower.endsWith(" istasyonu") ||
    lower.endsWith(" durağı") ||
    lower.endsWith(" duragi")
  ) {
    return false;
  }

  return true;
}

export function classifyPoiCategory(
  name: string,
  summary?: string | null
): "monument" | "museum" | "historic" | "nature" | "view" | "other" {
  const text = `${name} ${summary || ""}`.toLowerCase();
  if (
    text.includes("müze") ||
    text.includes("muze") ||
    text.includes("museum") ||
    text.includes("galeri") ||
    text.includes("gallery") ||
    text.includes("louvre")
  ) {
    return "museum";
  }
  if (
    text.includes("saray") ||
    text.includes("palace") ||
    text.includes("palazzo") ||
    text.includes("castle") ||
    text.includes("kale") ||
    text.includes("antik") ||
    text.includes("ancient") ||
    text.includes("ruins") ||
    text.includes("cami") ||
    text.includes("mosque") ||
    text.includes("kilise") ||
    text.includes("church") ||
    text.includes("basilica") ||
    text.includes("bazilika") ||
    text.includes("cathedral") ||
    text.includes("katedral") ||
    text.includes("temple") ||
    text.includes("tapınak") ||
    text.includes("medrese") ||
    text.includes("hamam") ||
    text.includes("manastır") ||
    text.includes("monastery") ||
    text.includes("fortress") ||
    text.includes("hisar") ||
    text.includes("tiyatrosu") ||
    text.includes("amphitheatre")
  ) {
    return "historic";
  }
  if (
    text.includes("park") ||
    text.includes("bahçe") ||
    text.includes("garden") ||
    text.includes("göl") ||
    text.includes("lake") ||
    text.includes("şelale") ||
    text.includes("waterfall") ||
    text.includes("plaj") ||
    text.includes("beach") ||
    text.includes("ada") ||
    text.includes("island") ||
    text.includes("kanyon") ||
    text.includes("canyon") ||
    text.includes("vadi") ||
    text.includes("valley") ||
    text.includes("forest") ||
    text.includes("orman") ||
    text.includes("millî park") ||
    text.includes("national park")
  ) {
    return "nature";
  }
  if (
    text.includes("kule") ||
    text.includes("tower") ||
    text.includes("tepe") ||
    text.includes("hill") ||
    text.includes("seyir") ||
    text.includes("viewpoint") ||
    text.includes("köprü") ||
    text.includes("bridge")
  ) {
    return "view";
  }
  return "monument";
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Schema.org JSON-LD: Ana Sayfa (Organization + WebSite + SearchAction + MobileApplication)
 */
export function buildWebsiteJsonLd() {
  const stores = getAppStoreConfig();
  const isIosLive = stores.ios.status === "live" && Boolean(stores.ios.url);
  const installUrls = isIosLive && stores.ios.url
    ? [stores.android.url, stores.ios.url]
    : [stores.android.url];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "AllTripX",
        alternateName: ["TatildeBugün", "AllTripX Travel Network"],
        url: SITE_URL,
        logo: `${SITE_URL}/apple-icon.png`,
        email: "hello@alltripx.com",
        sameAs: ALLTRIPX_SOCIAL_SAME_AS,
      },
      {
        "@type": "WebSite",
        name: "AllTripX",
        alternateName: "TatildeBugün",
        url: SITE_URL,
        inLanguage: ["tr", "en"],
        description:
          "Tatil, gezi ve rota planlama platformu: interaktif dünya seyahat haritası, şehir ve müze rehberleri, yürüyüş rotaları ve gezgin ağı. Interactive world travel map, city guides, walking routes and explorer network.",
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/destinations?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "MobileApplication",
        name: "AllTripX",
        operatingSystem: isIosLive ? "Android, iOS" : "Android",
        applicationCategory: "TravelApplication",
        url: SITE_URL,
        downloadUrl: stores.android.url,
        installUrl: installUrls.length === 1 ? installUrls[0] : installUrls,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
    ],
  };
}

/**
 * Schema.org JSON-LD: Şehir Rehberi (TouristDestination + ItemList + BreadcrumbList)
 */
export function buildCityJsonLd(params: {
  cityName: string;
  countryName: string;
  citySlug: string;
  description: string;
  imageUrl?: string | null;
  places: Array<{ name: string; placeSlug: string; imageUrl?: string | null }>;
}) {
  const cityUrl = `${SITE_URL}/destinations/${params.citySlug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "AllTripX", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "Destinations",
            item: `${SITE_URL}/destinations`,
          },
          { "@type": "ListItem", position: 3, name: params.cityName, item: cityUrl },
        ],
      },
      {
        "@type": "TouristDestination",
        name: params.cityName,
        description: params.description,
        url: cityUrl,
        ...(params.imageUrl ? { image: params.imageUrl } : {}),
        containedInPlace: {
          "@type": "Country",
          name: params.countryName,
        },
      },
      {
        "@type": "ItemList",
        name: `Top Places to Visit in ${params.cityName}`,
        numberOfItems: params.places.length,
        itemListElement: params.places.slice(0, 20).map((p, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: p.name,
          url: `${cityUrl}/${p.placeSlug}`,
          ...(p.imageUrl ? { image: p.imageUrl } : {}),
        })),
      },
    ],
  };
}

/**
 * Schema.org JSON-LD: Mekan / Müze Detay Sayfası (TouristAttraction + BreadcrumbList + opsiyonel FAQPage)
 */
export function buildPlaceJsonLd(params: {
  placeName: string;
  cityName: string;
  countryName: string;
  citySlug: string;
  placeSlug: string;
  description: string;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  estimatedDurationLabel?: string | null;
  faqItems?: Array<{ question: string; answer: string }>;
}) {
  const cityUrl = `${SITE_URL}/destinations/${params.citySlug}`;
  const placeUrl = `${cityUrl}/${params.placeSlug}`;
  const graph: Array<Record<string, unknown>> = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "AllTripX", item: SITE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: "Destinations",
          item: `${SITE_URL}/destinations`,
        },
        { "@type": "ListItem", position: 3, name: params.cityName, item: cityUrl },
        { "@type": "ListItem", position: 4, name: params.placeName, item: placeUrl },
      ],
    },
    {
      "@type": "TouristAttraction",
      name: params.placeName,
      description: params.description,
      url: placeUrl,
      ...(params.imageUrl ? { image: params.imageUrl } : {}),
      ...(typeof params.latitude === "number" && typeof params.longitude === "number"
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: params.latitude,
              longitude: params.longitude,
            },
          }
        : {}),
      ...(params.estimatedDurationLabel
        ? {
            additionalProperty: [
              {
                "@type": "PropertyValue",
                name: "Estimated Visit Duration",
                value: params.estimatedDurationLabel,
              },
            ],
          }
        : {}),
      address: {
        "@type": "PostalAddress",
        addressLocality: params.cityName,
        addressCountry: params.countryName,
      },
    },
  ];

  if (Array.isArray(params.faqItems) && params.faqItems.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: params.faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

/**
 * Schema.org JSON-LD: Herkese Açık Gezgin Haritası (/u/@username)
 */
export function buildTravelerProfileJsonLd(params: {
  username: string;
  displayName: string;
  bio?: string | null;
  countriesCount: number;
  citiesCount: number;
}) {
  const profileUrl = `${SITE_URL}/u/${params.username}`;
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: profileUrl,
    mainEntity: {
      "@type": "Person",
      name: params.displayName,
      alternateName: `@${params.username}`,
      description:
        params.bio ||
        `AllTripX traveler map: ${params.countriesCount} countries and ${params.citiesCount} cities explored.`,
      url: profileUrl,
    },
  };
}
