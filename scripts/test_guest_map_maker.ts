import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TURKEY_PROVINCES } from "../lib/turkey-cities";
import { resolveScopedCardView } from "../lib/share/traveler-card";
import {
  buildGuestChallengeCaption,
  buildGuestTurkeyShareCardData,
  buildGuestWorldShareCardData,
  computeGuestPotentialRewards,
  computeTurkeyRegionStats,
  computeWorldContinentStats,
  COUNTRY_TO_CONTINENT,
  getGuestWorldCountries,
  getTurkeyRank,
  getWorldRank,
  parseStoredGuestMapState,
  POPULAR_TURKEY_PLATES,
  projectRingsToSvgPath,
  sanitizeGuestDisplayName,
} from "../lib/map-maker/guest-map";

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`✅ ${name}`);
  } catch (err) {
    console.error(`❌ ${name}`);
    throw err;
  }
}

// 1. GeoJSON 175 ülke tam kapsamı
test("world-countries-simple.json içindeki tüm 175 ülke COUNTRY_TO_CONTINENT içinde tanımlı", () => {
  const geoPath = path.join(process.cwd(), "public/data/world-countries-simple.json");
  const geo = JSON.parse(fs.readFileSync(geoPath, "utf8")) as Record<string, number[][][]>;
  const geoKeys = Object.keys(geo);
  assert.equal(geoKeys.length, 175);
  const missing = geoKeys.filter((k) => !COUNTRY_TO_CONTINENT[k]);
  assert.deepEqual(missing, []);
});

test("getGuestWorldCountries tüm 175 ülkeyi bayrak, TR/EN ad ve kıta ile döndürür (TR + KKTC dahil)", () => {
  const list = getGuestWorldCountries();
  assert.equal(list.length, 175);
  const tr = list.find((c) => c.code === "TR");
  const kktc = list.find((c) => c.code === "KKTC");
  assert.ok(tr && tr.nameTr === "Türkiye" && tr.nameEn === "Turkey");
  assert.ok(kktc && kktc.nameTr.includes("KKTC") && kktc.continent === "europe");
});

// 2. Türkiye 81 il & 7 bölge matematiği
test("TURKEY_PROVINCES 81 il ve 7 bölgeyi tam kapsar", () => {
  assert.equal(TURKEY_PROVINCES.length, 81);
  const allPlates = TURKEY_PROVINCES.map((p) => p.plate);
  const stats = computeTurkeyRegionStats(allPlates);
  assert.equal(stats.coveredRegions, 7);
  assert.equal(stats.totalRegions, 7);
  const totalFromRegions = Object.values(stats.byRegion).reduce((acc, r) => acc + r.total, 0);
  assert.equal(totalFromRegions, 81);
});

test("computeTurkeyRegionStats seçilen illere göre doğru bölge sayısı hesaplar", () => {
  // 34 İstanbul (Marmara), 35 İzmir (Ege), 7 Antalya (Akdeniz)
  const stats = computeTurkeyRegionStats([34, 35, 7]);
  assert.equal(stats.coveredRegions, 3);
  assert.equal(stats.byRegion["Marmara"].selected, 1);
  assert.equal(stats.byRegion["Ege"].selected, 1);
  assert.equal(stats.byRegion["Akdeniz"].selected, 1);
  assert.equal(stats.byRegion["Karadeniz"].selected, 0);
});

test("POPULAR_TURKEY_PLATES 10 benzersiz geçerli plaka içerir", () => {
  assert.equal(POPULAR_TURKEY_PLATES.length, 10);
  assert.equal(new Set(POPULAR_TURKEY_PLATES).size, 10);
  for (const p of POPULAR_TURKEY_PLATES) {
    assert.ok(p >= 1 && p <= 81);
  }
});

// 3. Dünya 6 kıta matematiği
test("computeWorldContinentStats 6 kıtayı doğru hesaplar", () => {
  const stats = computeWorldContinentStats(["TR", "JP", "US", "BR", "EG", "AU"]);
  assert.equal(stats.coveredContinents, 6);
  assert.equal(stats.totalContinents, 6);
});

// 4. Rütbe basamakları
test("getTurkeyRank tüm 7 rütbe basamağını doğru döndürür", () => {
  assert.equal(getTurkeyRank(0).titleTr, "Haritanı İşaretle");
  assert.equal(getTurkeyRank(3).titleTr, "Yeni Kâşif");
  assert.equal(getTurkeyRank(10).titleTr, "Yol Tutkunu");
  assert.equal(getTurkeyRank(25).titleTr, "Anadolu Gezgini");
  assert.equal(getTurkeyRank(40).titleTr, "Türkiye Ustası");
  assert.equal(getTurkeyRank(60).titleTr, "81 İl Avcısı");
  assert.equal(getTurkeyRank(81).titleTr, "Efsane Evliya Çelebi");
});

test("getWorldRank tüm 7 rütbe basamağını doğru döndürür", () => {
  assert.equal(getWorldRank(0).titleEn, "Start Mapping");
  assert.equal(getWorldRank(2).titleEn, "First Stamp");
  assert.equal(getWorldRank(10).titleEn, "Border Hopper");
  assert.equal(getWorldRank(20).titleEn, "Globe Trotter");
  assert.equal(getWorldRank(40).titleEn, "Continent Explorer");
  assert.equal(getWorldRank(70).titleEn, "Master Nomad");
  assert.equal(getWorldRank(120).titleEn, "Planet Legend");
});

// 5. İsim temizleme (Kural 11 & XSS temizliği)
test("sanitizeGuestDisplayName tehlikeli karakterleri temizler ve 28 karakterle sınırlar", () => {
  assert.equal(sanitizeGuestDisplayName("  <Erhan>   Ayyıldız  "), "Erhan Ayyıldız");
  assert.equal(sanitizeGuestDisplayName("a".repeat(60)).length, 28);
});

// 6. Türkiye Story kartı verisi & özel 6 KPI (Olası Puan + Olası Getiri) / QR hedefi
test("buildGuestTurkeyShareCardData doğru 6 KPI (Olası Puan + Getiri dahil) ve /haritam QR URL'si üretir", () => {
  const cardData = buildGuestTurkeyShareCardData([34, 6, 35, 7], "@gezgin_erhan", "tr");
  const view = resolveScopedCardView(cardData, "domestic", "TR", "tr");
  assert.equal(view.displayName, "@gezgin_erhan");
  assert.equal(view.shareUrl.displayUrl, "alltripx.com/haritam");
  assert.equal(view.shareUrl.fullUrl, "https://alltripx.com/haritam");
  assert.equal(view.kpis.length, 6);
  assert.equal(view.kpis[0].value, "4");
  assert.equal(view.kpis[2].value, "4 / 7");
  assert.equal(view.kpis[3].value, "77");
  assert.ok(view.kpis[4].value.includes("+450"));
  assert.ok(view.kpis[5].value.includes("₺"));
  assert.ok(view.ctaPrompt.includes("kaydol"));
  assert.equal(view.pins.length, 4);
});

test("computeGuestPotentialRewards dünya ve Türkiye için muhafazakâr getiri ve yüksek puan hesaplar", () => {
  assert.deepEqual(computeGuestPotentialRewards("world", 0), {
    potentialPoints: 0,
    estimatedAnnualEur: 0,
    estimatedAnnualTry: 0,
  });
  const w8 = computeGuestPotentialRewards("world", 8);
  assert.equal(w8.potentialPoints, 1250);
  assert.equal(w8.estimatedAnnualTry, 350);
  assert.equal(w8.estimatedAnnualEur, 9);

  // Üst tavan koruması (asla abartılı taahhüt oluşmaz)
  const w80 = computeGuestPotentialRewards("world", 80);
  assert.equal(w80.estimatedAnnualTry, 1500);

  const t20 = computeGuestPotentialRewards("turkey", 20);
  assert.equal(t20.potentialPoints, 2050);
  assert.equal(t20.estimatedAnnualTry, 300);
});

test("buildGuestTurkeyShareCardData boş isimde güvenli varsayılan isim kullanır", () => {
  const cardData = buildGuestTurkeyShareCardData([34], "", "en");
  const view = resolveScopedCardView(cardData, "domestic", "TR", "en");
  assert.equal(view.displayName, "AllTripX Explorer");
  assert.equal(view.shareUrl.displayUrl, "alltripx.com/map-maker");
});

// 7. Dünya Story kartı verisi & özel 6 KPI
test("buildGuestWorldShareCardData dünya 6 KPI (Olası Puan + Getiri) ve kıta sayısını doğru üretir", () => {
  const cardData = buildGuestWorldShareCardData(["TR", "IT", "FR", "JP"], "Erhan", "tr");
  const view = resolveScopedCardView(cardData, "all", null, "tr");
  assert.equal(view.displayName, "Erhan");
  assert.equal(view.highlightedCountryCodes.length, 4);
  assert.equal(view.kpis.length, 6);
  assert.equal(view.kpis[0].value, "4");
  assert.equal(view.kpis[2].value, "2 / 6");
  assert.equal(view.kpis[3].value, "191");
  assert.ok(view.kpis[4].value.includes("+650"));
  assert.ok(view.kpis[5].value.includes("₺"));
});

// 8. Viral meydan okuma metinleri
test("buildGuestChallengeCaption TR/EN doğru link ve skor içerir", () => {
  const trCap = buildGuestChallengeCaption("turkey", 34, "tr");
  assert.ok(trCap.includes("34"));
  assert.ok(trCap.includes("https://alltripx.com/haritam"));

  const enCap = buildGuestChallengeCaption("world", 18, "en");
  assert.ok(enCap.includes("18 countries"));
  assert.ok(enCap.includes("https://alltripx.com/map-maker?mode=world"));
});

// 9. Zod localStorage ayrıştırma güvenliği (Kural 10)
test("parseStoredGuestMapState geçersiz JSON veya bozuk veride sıfır hata ile boş state döner", () => {
  assert.deepEqual(parseStoredGuestMapState("not-json"), {
    turkeyPlates: [],
    worldCodes: [],
    displayName: "",
  });
  assert.deepEqual(
    parseStoredGuestMapState(JSON.stringify({ turkeyPlates: [999], worldCodes: ["TR"] })),
    { turkeyPlates: [], worldCodes: [], displayName: "" }
  );
  const valid = parseStoredGuestMapState(
    JSON.stringify({
      turkeyPlates: [34, 34, 6],
      worldCodes: ["tr", "IT", "INVALID_CODE"],
      displayName: "  <Test>  ",
    })
  );
  assert.deepEqual(valid.turkeyPlates, [34, 6]);
  assert.deepEqual(valid.worldCodes, ["TR", "IT"]);
  assert.equal(valid.displayName, "Test");
});

// 10. SVG projeksiyon yolu
test("projectRingsToSvgPath geçerli SVG M/L/Z yolu üretir", () => {
  const d = projectRingsToSvgPath(
    [
      [
        [29, 41],
        [30, 41],
        [30, 40],
      ],
    ],
    (lat, lng) => ({ x: lng * 10, y: lat * 10 })
  );
  assert.equal(d, "M290.0,410.0L300.0,410.0L300.0,400.0Z");
});

console.log(`\n🎉 TÜM TESTLER GEÇTİ: ${passed} / ${passed} PASS`);

