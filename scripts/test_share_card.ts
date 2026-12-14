/**
 * AllTripX Paylaşılabilir Gezgin Hikaye Kartı (9:16 & 1:1 | Tümü / Yurtdışı / Yurtiçi / Özel Ülke) Doğrulama Testi
 */
import fs from "fs";
import path from "path";
import {
  buildQrMatrix,
  buildSafeCardDisplayName,
  buildSafeCardShareUrl,
  computeTurkeyCoveragePercent,
  computeWorldCoveragePercent,
  createCountryProjector,
  getShareCardCopy,
  projectLatLngToMapBox,
  resolveScopedCardView,
  selectDisplayPolygonsForCountry,
  SHARE_CARD_DIMENSIONS,
  type CountryPolygonsMap,
  type TravelerShareCardData,
} from "../lib/share/traveler-card";

let passed = 0;
let failed = 0;

function assert(cond: boolean, label: string, detail?: string) {
  if (cond) {
    console.log(`✅ [PASS] ${label}`);
    passed++;
  } else {
    console.error(`❌ [FAIL] ${label}${detail ? ` — ${detail}` : ""}`);
    failed++;
  }
}

console.log("=== 📸 ALLTRIPX GEZGİN HİKAYE KARTI (4 MOD + 175 ÜLKE) TESTİ ===\n");

// 1. Boyutlar
assert(
  SHARE_CARD_DIMENSIONS.story.width === 1080 && SHARE_CARD_DIMENSIONS.story.height === 1920,
  "Dikey Hikaye boyutu tam 1080×1920 (9:16)"
);
assert(
  SHARE_CARD_DIMENSIONS.square.width === 1080 && SHARE_CARD_DIMENSIONS.square.height === 1080,
  "Kare Kart boyutu tam 1080×1080 (1:1)"
);

// 2. Sıfır PII / İsim & Harita Gizlilik Koruması
assert(
  buildSafeCardDisplayName(
    { fullName: "Gizli Ad Soyad", showFullName: false, username: "gezgin_ali" },
    "tr"
  ) === "@gezgin_ali",
  "showFullName=false iken gerçek ad-soyad gizlenip @username kullanıldı"
);
assert(
  buildSafeCardDisplayName(
    { fullName: "Gizli Ad Soyad", showFullName: false, username: null },
    "tr"
  ) === "AllTripX Gezgini",
  "showFullName=false ve username yokken güvenli TR fallback döndü"
);
assert(
  buildSafeCardDisplayName(
    { fullName: "Gizli Ad Soyad", showFullName: false, username: null },
    "en"
  ) === "AllTripX Explorer",
  "showFullName=false ve username yokken güvenli EN fallback döndü"
);
const pubUrl = buildSafeCardShareUrl({ username: "erhan", mapPrivacy: "public" });
assert(
  pubUrl.isPersonalMap && pubUrl.displayUrl === "alltripx.com/u/@erhan",
  "mapPrivacy=public iken kişisel /u/@erhan linki gösterildi"
);
const privUrl = buildSafeCardShareUrl({ username: "erhan", mapPrivacy: "friends" });
assert(
  !privUrl.isPersonalMap && privUrl.displayUrl === "alltripx.com",
  "mapPrivacy=friends iken kişisel /u/@erhan linki gizlenip genel alltripx.com kullanıldı"
);

// 3. Dünya & Türkiye 81 İl Kapsama Yüzdeleri
assert(computeWorldCoveragePercent(15) === 7.7, "15 ülke = %7.7 Dünya");
assert(computeTurkeyCoveragePercent(27) === 33.3, "27 il = %33.3 Türkiye (81 il)");
assert(computeTurkeyCoveragePercent(81) === 100, "81 il = %100 Türkiye");

// 4. Statik 175 Ülke Poligon Dosyası & Ana Kara Filtresi
const jsonPath = path.join(process.cwd(), "public/data/world-countries-simple.json");
assert(fs.existsSync(jsonPath), "public/data/world-countries-simple.json mevcut");
const worldPolygons = JSON.parse(fs.readFileSync(jsonPath, "utf8")) as CountryPolygonsMap;
assert(
  Object.keys(worldPolygons).length >= 170 &&
    Boolean(worldPolygons.TR?.length) &&
    Boolean(worldPolygons.IT?.length) &&
    Boolean(worldPolygons.FR?.length) &&
    Boolean(worldPolygons.DE?.length) &&
    Boolean(worldPolygons.US?.length) &&
    Boolean(worldPolygons.JP?.length),
  `175 ülke sınır poligonu yüklendi (TR:${worldPolygons.TR?.length}, IT:${worldPolygons.IT?.length}, FR:${worldPolygons.FR?.length})`
);

// Fransa: Fransız Guyanası (-53 lng) hariç tutulmalı, yalnızca Avrupa ana karası + Korsika kalmalı
const frMainPolys = selectDisplayPolygonsForCountry(worldPolygons.FR, [
  { lat: 48.8566, lng: 2.3522, city: "Paris", countryCode: "FR" },
]);
assert(
  frMainPolys.every((ring) => ring.every(([lng]) => lng > -10)),
  "Fransa tek-ülke yakınlaştırmasında Fransız Guyanası hariç tutuldu (Avrupa ana karası odaklandı)"
);

// Türkiye projeksiyon testi (Anadolu + Trakya harita kutusuna sığmalı)
const box = { x: 100, y: 200, width: 800, height: 400 };
const trPolys = selectDisplayPolygonsForCountry(worldPolygons.TR, [
  { lat: 41.0082, lng: 28.9784, city: "İstanbul", countryCode: "TR" },
]);
assert(trPolys.length === 2, "Türkiye haritası hem Anadolu hem Trakya poligonlarını içerdi");
const trProject = createCountryProjector(trPolys, [], box);
const istPt = trProject(41.0082, 28.9784);
assert(
  istPt.px >= box.x &&
    istPt.px <= box.x + box.width &&
    istPt.py >= box.y &&
    istPt.py <= box.y + box.height,
  `Türkiye projeksiyonu İstanbul'u kutu içine tam yerleştirdi (${Math.round(istPt.px)}, ${Math.round(istPt.py)})`
);

const worldIst = projectLatLngToMapBox(41.0082, 28.9784, box);
assert(worldIst.px > box.x && worldIst.py > box.y, "Dünya projeksiyonu geçerli");

// 5. 4 Kapsam Modu (Tümü / Yurtdışı / Yurtiçi / Özel Ülke) Doğrulaması
const sample: TravelerShareCardData = {
  fullName: "Deneme Gezgin",
  showFullName: false,
  username: "nomad99",
  mapPrivacy: "public",
  baseCountry: "TR",
  countryCount: 3,
  cityCount: 14,
  poiCount: 64,
  totalDays: 45,
  score: 1450,
  stars: 2,
  tierIcon: "🧭",
  tierTitleTr: "Usta Gezgin",
  tierTitleEn: "Master Voyager",
  topCountries: [
    { countryCode: "TR", countryName: "Türkiye", cityCount: 9 },
    { countryCode: "IT", countryName: "İtalya", cityCount: 3 },
    { countryCode: "FR", countryName: "Fransa", cityCount: 2 },
  ],
  pinCoords: [
    { lat: 41.0082, lng: 28.9784, city: "İstanbul", countryCode: "TR" },
    { lat: 41.9028, lng: 12.4964, city: "Roma", countryCode: "IT" },
    { lat: 48.8566, lng: 2.3522, city: "Paris", countryCode: "FR" },
  ],
  visitedCountriesSummary: [
    {
      countryCode: "TR",
      countryName: "Türkiye",
      cityCount: 9,
      totalDays: 20,
      visitCount: 11,
      cities: ["İstanbul", "İzmir", "Antalya", "Mardin"],
      pinCoords: [{ lat: 41.0082, lng: 28.9784, city: "İstanbul", countryCode: "TR" }],
    },
    {
      countryCode: "IT",
      countryName: "İtalya",
      cityCount: 3,
      totalDays: 15,
      visitCount: 4,
      cities: ["Roma", "Floransa", "Venedik"],
      pinCoords: [{ lat: 41.9028, lng: 12.4964, city: "Roma", countryCode: "IT" }],
    },
    {
      countryCode: "FR",
      countryName: "Fransa",
      cityCount: 2,
      totalDays: 10,
      visitCount: 2,
      cities: ["Paris", "Nice"],
      pinCoords: [{ lat: 48.8566, lng: 2.3522, city: "Paris", countryCode: "FR" }],
    },
  ],
  seasonYear: 2026,
};

const vAll = resolveScopedCardView(sample, "all", null, "tr");
assert(
  vAll.mapMode === "world" && vAll.highlightedCountryCodes.length === 3,
  "Tümü modu: Dünya haritası ve 3 boyalı ülke"
);

const vAbroad = resolveScopedCardView(sample, "international", null, "tr");
assert(
  vAbroad.mapMode === "world" &&
    vAbroad.kpis[0].value === "2" &&
    vAbroad.kpis[1].value === "5" &&
    !vAbroad.highlightedCountryCodes.includes("TR"),
  "Yurtdışı modu: TR hariç 2 ülke · 5 şehir · yalnızca yurtdışı ülkeler boyalı"
);

const vDomestic = resolveScopedCardView(sample, "domestic", null, "tr");
assert(
  vDomestic.mapMode === "country" &&
    vDomestic.focusCountryCode === "TR" &&
    vDomestic.coveragePillText.includes("9 / 81 İl") &&
    vDomestic.kpis[0].value === "9",
  "Yurtiçi modu: Türkiye haritası ve 9 / 81 İl metriği"
);

const vItaly = resolveScopedCardView(sample, "country", "IT", "en");
assert(
  vItaly.mapMode === "country" &&
    vItaly.focusCountryCode === "IT" &&
    vItaly.kpis[0].value === "3" &&
    vItaly.kpis[1].value === "15" &&
    vItaly.chips.some((c) => c.includes("Roma")),
  "Özel Ülke (IT, EN) modu: İtalya haritası, 3 şehir, 15 gün ve şehir çipleri doğru"
);

const enCopy = getShareCardCopy(sample, "en", "all", null);
assert(
  enCopy.headerBadge.includes("2026 TRAVELER CARD") && enCopy.statCountries === "COUNTRIES",
  "EN kart metni ve geriye dönük getShareCardCopy doğru"
);

// 6. QR Kod Matrisi & Tıklanabilir OpenGraph Kart Dosyaları
const qrHome = buildQrMatrix("https://alltripx.com");
assert(
  Boolean(qrHome && qrHome.size >= 21 && qrHome.data.length === qrHome.size * qrHome.size),
  `https://alltripx.com QR matrisi doğru üretildi (${qrHome?.size}×${qrHome?.size})`
);
const qrProfile = buildQrMatrix("https://alltripx.com/u/@nomad99");
assert(
  Boolean(qrProfile && qrProfile.size >= 21),
  `https://alltripx.com/u/@nomad99 QR matrisi doğru üretildi (${qrProfile?.size}×${qrProfile?.size})`
);
assert(buildQrMatrix("javascript:alert(1)") === null, "HTTPS olmayan QR hedefi engellendi");
assert(
  fs.existsSync(path.join(process.cwd(), "app/opengraph-image.tsx")) &&
    fs.existsSync(path.join(process.cwd(), "app/u/[username]/opengraph-image.tsx")),
  "WhatsApp / X / LinkedIn tıklanabilir OpenGraph preview kartları mevcut"
);

console.log(`\n========================================`);
console.log(`TOPLAM TEST: ${passed + failed} | BAŞARILI: ${passed} | HATALI: ${failed}`);
console.log(`========================================`);
process.exit(failed > 0 ? 1 : 0);
