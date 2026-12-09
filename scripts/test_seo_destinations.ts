import "dotenv/config";
import fs from "fs";
import path from "path";
import {
  buildCityJsonLd,
  buildCitySlug,
  buildPlaceJsonLd,
  buildPlaceSlug,
  buildTravelerProfileJsonLd,
  buildWebsiteJsonLd,
  classifyPoiCategory,
  haversineKm,
  isQualitySeoCity,
  isQualitySeoPlace,
  slugifySeo,
} from "../lib/seo/slugs";
import {
  getPublicCityGuide,
  getPublicDestinationsIndex,
  getPublicPlaceGuide,
  getPublicSitemapEntries,
} from "../lib/seo/destinations";
import {
  getPublicTravelerProfile,
  normalizePublicUsername,
} from "../lib/seo/public-profile";
import { WAVE1_CITIES } from "../lib/seo/wave1-cities";

let total = 0;
let passed = 0;

function assert(condition: boolean, label: string) {
  total++;
  if (condition) {
    passed++;
    console.log(`✅ [PASS] ${label}`);
  } else {
    console.error(`❌ [FAIL] ${label}`);
  }
}

async function main() {
  console.log("=== 🌐 ALLTRIPX SEO REHBERLERİ & PAYLAŞILABİLİR HARİTA DOĞRULAMA TESTİ ===\n");

  // 1. Slug & Kanonik Şehir Eşleme Testleri
  assert(slugifySeo("Louvre Müzesi") === "louvre-muzesi", "Türkçe karakterli mekan slug doğru üretildi (louvre-muzesi)");
  assert(slugifySeo("Şanlıurfa Göbeklitepe") === "sanliurfa-gobeklitepe", "Ş/ı/ö/ü transliterasyonu doğru çalıştı");
  assert(buildCitySlug("Roma", "IT") === "rome-it", "Roma (IT) kanonik rome-it slug'ına eşlendi");
  assert(buildCitySlug("Rome", "IT") === "rome-it", "Rome (IT) de aynı kanonik rome-it slug'ına eşlendi");
  assert(buildCitySlug("İstanbul", "TR") === "istanbul-tr", "İstanbul (TR) -> istanbul-tr");
  assert(buildCitySlug("Londra", "GB") === "london-gb", "Londra (GB) -> london-gb");
  assert(buildCitySlug("Bağdat", "IQ") === "baghdad-iq", "Bağdat (IQ) -> baghdad-iq");
  assert(buildPlaceSlug("Ayasofya-i Kebir Cami-i Şerifi") === "ayasofya-i-kebir-cami-i-serifi", "Uzun mekan adı temiz slug üretti");

  // 2. Kalite & Gürültü Filtresi Testleri
  assert(!isQualitySeoCity("test3", 10), "test3 sahte şehir filtrelendi");
  assert(!isQualitySeoCity("Paris", 2), "3'ten az mekanlı zayıf şehir filtrelendi");
  assert(isQualitySeoCity("Paris", 25), "25 mekanlı Paris SEO'ya uygun kabul edildi");
  assert(isQualitySeoPlace("Louvre Museum", "Paris"), "Louvre Museum geçerli turistik mekan");
  assert(isQualitySeoPlace("Ayasofya", "İstanbul"), "Ayasofya geçerli turistik mekan");
  assert(!isQualitySeoPlace("Paris", "Paris"), "Şehir adıyla birebir aynı mekan elendi");
  assert(!isQualitySeoPlace("Kadıköy Devlet Hastanesi", "İstanbul"), "Hastane kaydı elendi");
  assert(!isQualitySeoPlace("Taksim Metro İstasyonu", "İstanbul"), "Metro istasyonu elendi");
  assert(!isQualitySeoPlace("2015 Paris Attacks", "Paris"), "Olumsuz olay kaydı elendi");

  // 3. Kategori & Mesafe & JSON-LD Testleri
  assert(classifyPoiCategory("Louvre Museum") === "museum", "Louvre -> museum");
  assert(classifyPoiCategory("Topkapı Sarayı") === "historic", "Topkapı Sarayı -> historic");
  assert(classifyPoiCategory("Gülhane Parkı") === "nature", "Gülhane Parkı -> nature");
  const distRomeToParis = haversineKm(41.9028, 12.4964, 48.8566, 2.3522);
  assert(distRomeToParis > 1050 && distRomeToParis < 1150, `Haversine mesafesi doğru (${Math.round(distRomeToParis)} km)`);

  const cityLd = buildCityJsonLd({
    cityName: "Paris",
    countryName: "France",
    citySlug: "paris-fr",
    description: "Paris guide",
    places: [{ name: "Louvre Museum", placeSlug: "louvre-museum" }],
  });
  assert(cityLd["@graph"].length === 3, "Şehir JSON-LD 3 şema düğümü içeriyor (Breadcrumb, TouristDestination, ItemList)");

  const placeLd = buildPlaceJsonLd({
    placeName: "Louvre Museum",
    cityName: "Paris",
    countryName: "France",
    citySlug: "paris-fr",
    placeSlug: "louvre-museum",
    description: "Historic museum",
    latitude: 48.8606,
    longitude: 2.3376,
  });
  assert(placeLd["@graph"].length === 2, "Mekan JSON-LD Breadcrumb + TouristAttraction içeriyor");

  const profileLd = buildTravelerProfileJsonLd({
    username: "erhan",
    displayName: "Erhan",
    countriesCount: 21,
    citiesCount: 65,
  });
  assert(profileLd["@type"] === "ProfilePage", "Gezgin haritası JSON-LD ProfilePage tipinde");

  const webLd = buildWebsiteJsonLd();
  assert(
    webLd["@graph"].length === 3 &&
      webLd["@graph"][0]["@type"] === "Organization" &&
      webLd["@graph"][1]["@type"] === "WebSite" &&
      webLd["@graph"][2]["@type"] === "MobileApplication",
    "Ana sayfa JSON-LD Organization + WebSite (+ SearchAction) + MobileApplication şemasını üretiyor"
  );

  // 4. Kullanıcı Adı Normalizasyonu & Wave 1 Katalog Kontrolü
  assert(normalizePublicUsername("@Erhan") === "erhan", "@Erhan -> erhan");
  assert(normalizePublicUsername("%40erhan_tr") === "erhan_tr", "URL-encoded %40erhan_tr -> erhan_tr");
  assert(WAVE1_CITIES.length >= 145, `Dalga 1 kataloğu en az 145 şehir içeriyor (${WAVE1_CITIES.length} şehir)`);
  const trCount = WAVE1_CITIES.filter((c) => c.countryCode === "TR").length;
  assert(trCount >= 81, `Dalga 1 kataloğu Türkiye'nin 81 ilini kapsıyor (${trCount} TR şehri)`);

  // 5. Dosya & Kural 8 Migrasyon & Auth Erişim Kontrolü
  const root = process.cwd();
  const requiredFiles = [
    "scripts/add_seo_places_columns.sql",
    "scripts/rollback_seo_places_columns.sql",
    "app/destinations/page.tsx",
    "app/destinations/[citySlug]/page.tsx",
    "app/destinations/[citySlug]/[placeSlug]/page.tsx",
    "app/u/[username]/page.tsx",
    "app/sitemap.ts",
    "app/robots.ts",
    "components/landing/landing-demo-map.tsx",
  ];
  for (const rel of requiredFiles) {
    assert(fs.existsSync(path.join(root, rel)), `Dosya mevcut: ${rel}`);
  }

  const landingSrc = fs.readFileSync(path.join(root, "components/landing/landing-view.tsx"), "utf8");
  assert(
    landingSrc.includes("/privacy") &&
      landingSrc.includes("/terms") &&
      landingSrc.includes("/support") &&
      landingSrc.includes("/delete-account"),
    "Yeni ana sayfa footer'ı mağaza zorunlu yasal linklerini koruyor"
  );
  assert(
    landingSrc.includes("LandingDemoMap") && landingSrc.includes("setTryModal"),
    "Ana sayfada interaktif demo harita ve üyeliksiz deneme -> kayıt/giriş modalı mevcut"
  );
  const demoMapSrc = fs.readFileSync(path.join(root, "components/landing/landing-demo-map.tsx"), "utf8");
  const pubMapSrc = fs.readFileSync(path.join(root, "components/public/public-traveler-map.tsx"), "utf8");
  assert(
    !demoMapSrc.includes("cartocdn.com") &&
      !pubMapSrc.includes("cartocdn.com") &&
      demoMapSrc.includes("World_Dark_Gray_Base") &&
      pubMapSrc.includes("World_Dark_Gray_Base"),
    "Demo ve paylaşılabilir gezgin haritaları ücretsiz/API-anahtarsız Esri Dark Gray katmanını kullanıyor (Carto API KEY filigranı yok)"
  );

  const layoutSrc = fs.readFileSync(path.join(root, "app/layout.tsx"), "utf8");
  const envEx = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  assert(
    layoutSrc.includes('"tatil"') &&
      layoutSrc.includes('"gezi"') &&
      layoutSrc.includes('"rota"') &&
      layoutSrc.includes('"travel"') &&
      layoutSrc.includes('"vacation"') &&
      layoutSrc.includes("max-image-preview"),
    "app/layout.tsx iki dilli TR/EN anahtar kelimeler (tatil, gezi, rota, travel, vacation) ve Google max-image-preview etiketini içeriyor"
  );
  assert(
    envEx.includes("NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION"),
    ".env.example Google Search Console doğrulama şablon değişkenini içeriyor (Kural 9)"
  );

  const authCfg = fs.readFileSync(path.join(root, "auth.config.ts"), "utf8");
  assert(
    !authCfg.includes('"/destinations"') && !authCfg.includes('"/u"'),
    "/destinations ve /u rotaları auth.config.ts isProtected duvarının dışında (herkese açık)"
  );

  // 6. Canlı DB SEO Rehber & Sitemap Doğrulaması
  const indexCities = await getPublicDestinationsIndex();
  assert(indexCities.length >= 10, `Canlı DB'de en az 10 kaliteli şehir rehberi hazır (${indexCities.length} şehir)`);
  assert(
    indexCities.filter((c) => typeof c.latitude === "number" && typeof c.longitude === "number").length >= 10,
    "Demo dünya haritası için en az 10 şehrin gerçek koordinatı mevcut"
  );
  assert(
    !indexCities.some((c) => c.cityName.toLowerCase().startsWith("test")),
    "Test şehirleri herkese açık /destinations dizinine sızmıyor"
  );

  const parisGuide = await getPublicCityGuide("paris-fr");
  assert(Boolean(parisGuide && parisGuide.places.length >= 15), `Paris rehberi hazır (${parisGuide?.places.length ?? 0} mekan)`);

  const romeGuide = await getPublicCityGuide("rome-it");
  assert(Boolean(romeGuide && romeGuide.places.length >= 15), `Roma/Rome birleşik kanonik rehberi hazır (${romeGuide?.places.length ?? 0} mekan)`);

  if (parisGuide && parisGuide.places.length > 0) {
    const firstPlace = parisGuide.places[0];
    const placeData = await getPublicPlaceGuide("paris-fr", firstPlace.placeSlug);
    assert(
      Boolean(placeData && placeData.place.name === firstPlace.name && placeData.nearbyPlaces.length > 0),
      `Mekan detay sayfası + yakındaki mekanlar çalışıyor (${firstPlace.name})`
    );
  }

  const sitemapEntries = await getPublicSitemapEntries();
  assert(
    sitemapEntries.cities.length >= 10 && sitemapEntries.places.length >= 100,
    `Sitemap zengin içerik üretiyor (${sitemapEntries.cities.length} şehir, ${sitemapEntries.places.length} mekan, ${sitemapEntries.travelers.length} gezgin)`
  );

  // 7. Public Traveler Profile Sıfır-PII & Olmayan Kullanıcı Koruması
  const missingProfile = await getPublicTravelerProfile("nonexistent_user_xyz_999");
  assert(missingProfile === null, "Var olmayan kullanıcı için güvenli null döndü");

  if (sitemapEntries.travelers.length > 0) {
    const sampleUser = sitemapEntries.travelers[0].username;
    const pubProfile = await getPublicTravelerProfile(`@${sampleUser}`);
    assert(Boolean(pubProfile && pubProfile.username === sampleUser), `Herkese açık gezgin haritası (@${sampleUser}) yüklendi`);
    const serialized = JSON.stringify(pubProfile);
    assert(
      !serialized.includes('"email"') && !serialized.includes('"phoneNumber"') && !serialized.includes('"password"'),
      "Public traveler profile yanıtında sıfır PII (email/phone/password yok)"
    );
  }

  console.log(`\n========================================`);
  console.log(`TOPLAM TEST: ${total} | BAŞARILI: ${passed} | HATALI: ${total - passed}`);
  console.log(`========================================`);
  process.exit(passed === total ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

