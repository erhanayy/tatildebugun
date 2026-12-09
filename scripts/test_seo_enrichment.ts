import fs from "node:fs";
import path from "node:path";
import {
  buildPlaceFaqItems,
  buildPlaceVisitEssentials,
  buildRichPlaceMetaDescription,
  estimateWalkingMinutes,
  findPlaceRouteMatch,
  formatCoordinates,
  formatDistanceWithWalk,
} from "../lib/seo/place-enrichment";
import { buildPlaceJsonLd, isQualitySeoPlace } from "../lib/seo/slugs";
import { getPublicCityGuide, getPublicPlaceGuide } from "../lib/seo/destinations";

let passed = 0;
let failed = 0;

function assert(cond: boolean, label: string) {
  if (cond) {
    console.log(`✅ PASS: ${label}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${label}`);
    failed++;
  }
}

async function run() {
  console.log("🚀 AllTripX SEO İçerik Zenginleştirme (0 AI Maliyeti) Birim Testi...\n");

  const root = process.cwd();

  // 1. SIFIR AI & SIFIR HARİCİ AĞ ÇAĞRISI GARANTİSİ
  const enrichSrc = fs.readFileSync(path.join(root, "lib/seo/place-enrichment.ts"), "utf8");
  assert(
    !enrichSrc.includes("fetch(") &&
      !enrichSrc.toLowerCase().includes("openai") &&
      !enrichSrc.toLowerCase().includes("gemini") &&
      !enrichSrc.toLowerCase().includes("anthropic"),
    "lib/seo/place-enrichment.ts %100 deterministik: sıfır AI / sıfır harici fetch çağrısı"
  );

  // 2. Yürüme süresi & mesafe + koordinat formatlama
  assert(estimateWalkingMinutes(0.45) === 6, "450 m -> ~6 dk yürüyüş");
  assert(estimateWalkingMinutes(1.5) === 20, "1.5 km -> ~20 dk yürüyüş");
  assert(
    formatDistanceWithWalk(0.45, false) === "450 m · ~6 dk yürüyüş",
    "TR yürüme mesafesi formatı doğru"
  );
  assert(
    formatDistanceWithWalk(1.2, true) === "1.2 km · ~16 min walk",
    "EN yürüme mesafesi formatı doğru"
  );
  assert(
    formatCoordinates(41.8902, 12.4922) === "41.8902° N, 12.4922° E",
    "GPS koordinat formatı doğru"
  );

  // 3. Kategori & Rota Tabanlı Ziyaret Özeti
  const museumEss = buildPlaceVisitEssentials("museum");
  assert(
    museumEss.durationMin === 90 && museumEss.durationMax === 120,
    "Müze kategorisi için 90-120 dk öneri üretildi"
  );
  const customEss = buildPlaceVisitEssentials("monument", 60);
  assert(
    customEss.durationMin === 51 && customEss.durationMax === 69,
    "Rota durağı estimatedMinutes (60 dk) varsa dinamik aralık hesaplandı"
  );

  // 4. Yürüyüş Rotası Eşleşmesi
  const match = findPlaceRouteMatch("Colosseum", "p1", [
    {
      dayNumber: 1,
      title: "Antik Roma",
      estimatedSteps: 16500,
      stops: [
        { orderIndex: 0, placeId: "p0", name: "Arch of Constantine" },
        { orderIndex: 1, placeId: "p1", name: "Colosseum", estimatedMinutes: 90 },
        { orderIndex: 2, placeId: "p2", name: "Roman Forum" },
      ],
    },
  ]);
  assert(
    match !== null &&
      match.dayNumber === 1 &&
      match.stopNumber === 2 &&
      match.prevStopName === "Arch of Constantine" &&
      match.nextStopName === "Roman Forum",
    "Rota eşleşmesi gün, durak sırası, önceki ve sonraki durağı buldu"
  );

  // 5. 4 Benzersiz SSS & Benzersiz Meta Description
  const faqs = buildPlaceFaqItems({
    placeName: "Colosseum",
    cityName: "Rome",
    countryNameTr: "İtalya",
    countryNameEn: "Italy",
    latitude: 41.8902,
    longitude: 12.4922,
    totalCityPlaces: 84,
    totalItineraryDays: 3,
    essentials: museumEss,
    routeMatch: match,
    nearbyPlaces: [
      { name: "Roman Forum", distanceKm: 0.45 },
      { name: "Palatine Hill", distanceKm: 0.6 },
    ],
  });
  assert(faqs.length === 4, "Her mekan için 4 benzersiz SSS üretildi");
  assert(
    faqs[0].answerTr.includes("41.8902° N") && faqs[0].answerTr.includes("Roman Forum"),
    "SSS #1 gerçek GPS koordinatı ve en yakın mekan mesafesini içeriyor"
  );
  assert(
    faqs[3].answerTr.includes("1. Gün") && faqs[3].answerTr.includes("Roman Forum"),
    "SSS #4 yürüyüş rotası gün/durak bilgisini içeriyor"
  );

  const meta1 = buildRichPlaceMetaDescription({
    placeName: "Colosseum",
    cityName: "Rome",
    countryNameTr: "İtalya",
    existingSummary: null,
    essentials: museumEss,
    nearestPlace: { name: "Roman Forum", distanceKm: 0.45 },
    totalCityPlaces: 84,
  });
  const meta2 = buildRichPlaceMetaDescription({
    placeName: "Pantheon",
    cityName: "Rome",
    countryNameTr: "İtalya",
    existingSummary: null,
    essentials: buildPlaceVisitEssentials("monument"),
    nearestPlace: { name: "Piazza Navona", distanceKm: 0.35 },
    totalCityPlaces: 84,
  });
  assert(
    meta1 !== meta2 && meta1.length <= 160 && meta1.includes("Roman Forum"),
    "Özetsiz iki mekan bile tamamen benzersiz ve ≤160 karakter meta description alıyor"
  );

  // 6. Schema.org FAQPage + TouristAttraction JSON-LD
  const ld = buildPlaceJsonLd({
    placeName: "Colosseum",
    cityName: "Rome",
    countryName: "Italy",
    citySlug: "rome-it",
    placeSlug: "colosseum",
    description: "Ancient amphitheatre",
    latitude: 41.8902,
    longitude: 12.4922,
    estimatedDurationLabel: "90–120 min",
    faqItems: faqs.map((f) => ({ question: f.questionTr, answer: f.answerTr })),
  });
  const faqNode = ld["@graph"].find((n) => n["@type"] === "FAQPage") as
    | { "@type": string; mainEntity?: unknown[] }
    | undefined;
  assert(
    ld["@graph"].length === 3 && Boolean(faqNode) && faqNode?.mainEntity?.length === 4,
    "buildPlaceJsonLd() Breadcrumb + TouristAttraction + 4 sorulu FAQPage üretiyor"
  );

  // 7. Canlı DB Doğrulaması: Roma Şehir & Mekan Rehberi + Komşu Şehirler
  const rome = await getPublicCityGuide("rome-it");
  assert(
    rome !== null && rome.nearbyCities.length >= 4,
    `Roma şehir rehberi komşu şehir iç bağlantılarını döndü (${rome?.nearbyCities.map((c) => c.cityName).join(", ")})`
  );
  if (rome && rome.places[0]) {
    const placeData = await getPublicPlaceGuide("rome-it", rome.places[0].placeSlug);
    assert(
      placeData !== null &&
        placeData.faqItems.length === 4 &&
        placeData.nearbyCities.length >= 4 &&
        Boolean(placeData.visitEssentials.durationLabelTr),
      `Canlı mekan sayfası (${rome.places[0].name}) ziyaret özeti, 4 SSS ve komşu şehirlerle zenginleştirildi`
    );
  }

  // 8. Kural 13 Kontrolü (Sıfır Yatay Kaydırma)
  const placeViewSrc = fs.readFileSync(
    path.join(root, "components/public/place-guide-view.tsx"),
    "utf8"
  );
  const cityViewSrc = fs.readFileSync(
    path.join(root, "components/public/city-guide-view.tsx"),
    "utf8"
  );
  assert(
    !placeViewSrc.includes("overflow-x-auto") &&
      !placeViewSrc.includes("overflow-x-scroll") &&
      !cityViewSrc.includes("overflow-x-auto") &&
      !cityViewSrc.includes("overflow-x-scroll"),
    "Şehir ve mekan rehberlerinde yatay kaydırma yok (Kural 13)"
  );
  assert(
    placeViewSrc.includes("ShareGuideButton") && cityViewSrc.includes("ShareGuideButton"),
    "Şehir ve mekan rehberlerinde tek tık Paylaş butonu entegre"
  );
  const sitemapSrc = fs.readFileSync(path.join(root, "app/sitemap.ts"), "utf8");
  assert(
    sitemapSrc.includes("todayUtc"),
    "sitemap.ts sabit gün başı UTC lastModified kullanıyor"
  );

  // 9. Sıkılaştırılmış Turistik Olmayan Wikipedia Gürültü Filtresi (0 Yanlış Pozitif)
  assert(!isQualitySeoPlace("Ikedaya incident", "Kyoto"), "Olay kaydı (Ikedaya incident) elendi");
  assert(!isQualitySeoPlace("Drummonds Bank", "London"), "Banka kaydı (Drummonds Bank) elendi");
  assert(!isQualitySeoPlace("İtalya Bankası", "Rome"), "Merkez bankası (İtalya Bankası) elendi");
  assert(!isQualitySeoPlace("Tweed Courthouse", "New York"), "Adliye binası (Tweed Courthouse) elendi");
  assert(!isQualitySeoPlace("Öncüpınar Sınır Kapısı", "Kilis"), "Sınır kapısı elendi");
  assert(!isQualitySeoPlace("Marfin bank arson", "Athens"), "Kundaklama olayı elendi");
  assert(
    isQualitySeoPlace("Shoes on the Danube Bank", "Budapest"),
    "Gerçek turistik anıt (Shoes on the Danube Bank) korundu"
  );
  assert(
    isQualitySeoPlace("Museum of the National Bank of Belgium", "Brussels"),
    "Gerçek müze (Museum of the National Bank of Belgium) korundu"
  );
  assert(
    isQualitySeoPlace("Tarihî Sinop Cezaevi", "Sinop"),
    "Gerçek tarihi müze (Tarihî Sinop Cezaevi) korundu"
  );

  console.log(`\n📊 Sonuç: ${passed} PASS / ${failed} FAIL`);
  if (failed > 0) process.exit(1);
  process.exit(0);
}

run().catch((err) => {
  console.error("Test hatası:", err);
  process.exit(1);
});

