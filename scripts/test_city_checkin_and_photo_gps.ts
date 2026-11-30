import fs from "fs";
import path from "path";
import {
  CITY_CHECKIN_POINTS,
  evaluateCityCheckinEligibility,
  normalizeCityCheckinKey,
} from "../lib/checkin/rules";
import { POINT_RULES } from "../lib/points/engine";
import { matchNativePhotosWithPlaces } from "../lib/photo-matcher";
import type { CityPlaceItem } from "../lib/actions/places";

let total = 0;
let passed = 0;

function assert(cond: boolean, label: string) {
  total++;
  if (cond) {
    passed++;
    console.log(`✅ [PASS] ${label}`);
  } else {
    console.error(`❌ [FAIL] ${label}`);
  }
}

async function main() {
  console.log("=== 📍 ALLTRIPX CANLI ŞEHİR CHECK-IN (+100 P) & NATIVE PHOTO GPS TESTİ ===\n");

  // 1. Puan Kuralı: Çarpansız düz +100 Puan
  assert(POINT_RULES.checkin_pin.base === 100, "checkin_pin taban puanı 100");
  assert(POINT_RULES.checkin_pin.multiplier === 1.0, "checkin_pin çarpanı 1.0 (20x çarpan kaldırıldı)");
  assert(CITY_CHECKIN_POINTS === 100, "CITY_CHECKIN_POINTS sabiti 100");

  const now = new Date("2026-11-21T12:00:00Z");

  // 2. Master Şehir & Ülke (İstanbul, TR) -> 0 Puan
  const homeCheck = evaluateCityCheckinEligibility({
    userBaseCountry: "TR",
    userBaseCity: "İstanbul",
    targetCountryCode: "TR",
    targetCityName: "Istanbul",
    awardedCheckins: [],
    now,
  });
  assert(
    !homeCheck.eligible && homeCheck.points === 0 && homeCheck.reason === "master_location",
    "Master Şehir & Ülke (İstanbul, TR) check-in puanı 0 (akışa düşer)"
  );

  // 3. Farklı Şehir (Milano, IT) -> +100 Puan
  const milanFirst = evaluateCityCheckinEligibility({
    userBaseCountry: "TR",
    userBaseCity: "İstanbul",
    targetCountryCode: "IT",
    targetCityName: "Milano",
    awardedCheckins: [],
    now,
  });
  assert(
    milanFirst.eligible && milanFirst.points === 100 && milanFirst.reason === "eligible",
    "İlk Milano check-in +100 Puan verir"
  );

  // 4. Aynı Şehir (Milano, IT) 4 gün içinde tekrar -> 0 Puan
  const fourDaysAgo = new Date(now.getTime() - 4 * 86400 * 1000);
  const milanRepeat = evaluateCityCheckinEligibility({
    userBaseCountry: "TR",
    userBaseCity: "İstanbul",
    targetCountryCode: "IT",
    targetCityName: "Milano",
    awardedCheckins: [{ cityKey: normalizeCityCheckinKey("IT", "Milano"), createdAt: fourDaysAgo }],
    now,
  });
  assert(
    !milanRepeat.eligible && milanRepeat.points === 0 && milanRepeat.reason === "same_city_cooldown",
    "Milano'da 4 gün sonra tekrar check-in 0 Puan (±10 gün kuralı)"
  );

  // 5. Milano'dan Floransa'ya geçince aynı gün check-in -> +100 Puan!
  const florenceNext = evaluateCityCheckinEligibility({
    userBaseCountry: "TR",
    userBaseCity: "İstanbul",
    targetCountryCode: "IT",
    targetCityName: "Florence",
    awardedCheckins: [{ cityKey: normalizeCityCheckinKey("IT", "Milano"), createdAt: now }],
    now,
  });
  assert(
    florenceNext.eligible && florenceNext.points === 100 && florenceNext.reason === "eligible",
    "Milano'dan Floransa'ya geçince aynı gün +100 Puan verilir"
  );

  // 6. Aynı Şehir (Milano) 11 gün sonra -> +100 Puan!
  const elevenDaysAgo = new Date(now.getTime() - 11 * 86400 * 1000);
  const milanAfter11Days = evaluateCityCheckinEligibility({
    userBaseCountry: "TR",
    userBaseCity: "İstanbul",
    targetCountryCode: "IT",
    targetCityName: "Milano",
    awardedCheckins: [{ cityKey: normalizeCityCheckinKey("IT", "Milano"), createdAt: elevenDaysAgo }],
    now,
  });
  assert(
    milanAfter11Days.eligible && milanAfter11Days.points === 100,
    "Milano'da 11 gün sonra check-in yeniden +100 Puan verir"
  );

  // 7. ±10 gün simetri kontrolü (+5 gün ilerideki kayıt)
  const fiveDaysAhead = new Date(now.getTime() + 5 * 86400 * 1000);
  const milanPlusMinus = evaluateCityCheckinEligibility({
    userBaseCountry: "TR",
    userBaseCity: "İstanbul",
    targetCountryCode: "IT",
    targetCityName: "Milano",
    awardedCheckins: [{ cityKey: normalizeCityCheckinKey("IT", "Milano"), createdAt: fiveDaysAhead }],
    now,
  });
  assert(
    !milanPlusMinus.eligible && milanPlusMinus.points === 0,
    "±10 gün penceresi her iki yönde de çifte puanı engeller"
  );

  // 8. Native PhotoGps Eşleştirme Testi
  const mockPlaces: CityPlaceItem[] = [
    {
      id: "place-colosseum",
      externalApiId: null,
      apiSource: "curated",
      countryCode: "IT",
      cityName: "Rome",
      citySlug: "rome-it",
      name: "Colosseum",
      placeSlug: "colosseum",
      category: "monument",
      description: null,
      summaryTr: null,
      summaryEn: null,
      latitude: 41.8902,
      longitude: 12.4922,
      imageUrl: null,
      isCustom: false,
      createdByUserId: null,
      createdAt: now,
      isVisited: false,
      visitId: null,
      visitedAt: null,
      userRating: null,
      notes: null,
    },
  ];

  const matched = matchNativePhotosWithPlaces(
    [
      {
        fileName: "IMG_1001.HEIC",
        latitude: 41.8905,
        longitude: 12.4924,
        dateTaken: "2026:11:20 14:30:00",
        hasGps: true,
        source: "ios_phasset",
      },
      {
        fileName: "IMG_NO_GPS.JPG",
        hasGps: false,
        source: "android_exif",
      },
      {
        fileName: "IMG_FAR.HEIC",
        latitude: 48.8584,
        longitude: 2.2945,
        hasGps: true,
        source: "ios_phasset",
      },
    ],
    mockPlaces,
    400
  );

  assert(matched[0].matchedPlace?.id === "place-colosseum", "Native HEIC GPS fotoğrafı Colosseum ile <400m eşleşti");
  assert(matched[0].timestamp instanceof Date, "EXIF tarih formatı (YYYY:MM:DD HH:mm:ss) Date nesnesine çevrildi");
  assert(matched[1].debugInfo.status === "no_gps", "GPS olmayan fotoğraf no_gps olarak sınıflandırıldı");
  assert(matched[2].debugInfo.status === "distance_exceeded", "Uzak GPS fotoğrafı distance_exceeded olarak sınıflandırıldı");

  // 8b. Katman 3 (rawBase64 -> ExifReader yedeği) & Redacted Provider Teşhis Testi
  const sampleBase64 = fs.readFileSync(path.join(process.cwd(), "public/samples/rome_colosseum_sample.jpg")).toString("base64");
  const fallbackMatched = matchNativePhotosWithPlaces(
    [
      {
        fileName: "SAMSUNG_MOTION_SAMPLE.JPG",
        hasGps: false,
        source: "android_exif",
        uriAuthority: "com.android.externalstorage.documents",
        mimeType: "image/jpeg",
        exifReadPath: "raw_bytes_js_fallback",
        rawBase64: sampleBase64,
      },
      {
        fileName: "GOOGLE_PHOTOS_REDACTED.JPG",
        hasGps: false,
        source: "android_exif",
        uriAuthority: "com.google.android.apps.photos.contentprovider",
        mimeType: "image/jpeg",
        redactedProviderLikely: true,
      },
    ],
    mockPlaces,
    400
  );
  assert(
    fallbackMatched[0].hasGps && fallbackMatched[0].matchedPlace?.id === "place-colosseum",
    "Katman 3 rawBase64 -> ExifReader yedeği native GPS boş dönse bile gerçek Colosseum GPS'ini çözdü"
  );
  assert(
    fallbackMatched[1].debugInfo.status === "no_gps" && (fallbackMatched[1].errorNote || "").includes("DCIM"),
    "GPS sansürleyen sağlayıcıda (Google Fotoğraflar / MediaDocuments) DCIM/Camera yönlendirmesi üretildi"
  );

  // 9. Native iOS & Android PhotoGps Eklenti Dosyaları Kontrolü
  const root = process.cwd();
  const androidPluginSrc = fs.readFileSync(
    path.join(root, "android/app/src/main/java/com/alltripx/app/PhotoGpsPlugin.java"),
    "utf8"
  );
  assert(fs.existsSync(path.join(root, "ios/App/App/PhotoGpsPlugin.swift")), "iOS PhotoGpsPlugin.swift mevcut");
  assert(fs.existsSync(path.join(root, "ios/App/App/AllTripXViewController.swift")), "iOS AllTripXViewController.swift mevcut");
  assert(
    fs.readFileSync(path.join(root, "ios/App/App/Base.lproj/Main.storyboard"), "utf8").includes("AllTripXViewController"),
    "iOS Main.storyboard AllTripXViewController'a bağlı"
  );
  assert(
    androidPluginSrc.includes("ACTION_GET_CONTENT") &&
      androidPluginSrc.includes("ACTION_OPEN_DOCUMENT") &&
      androidPluginSrc.includes("openFileDescriptor") &&
      androidPluginSrc.includes("MediaStore.getMediaUri") &&
      androidPluginSrc.includes("rawBase64"),
    "Android PhotoGpsPlugin Galeri + Dosyalar çift mod ve 3 katmanlı kayıpsız EXIF (ParcelFileDescriptor + TempFile + rawBase64) mimarisine sahip"
  );
  assert(
    fs.readFileSync(path.join(root, "android/app/src/main/java/com/alltripx/app/MainActivity.java"), "utf8").includes("PhotoGpsPlugin.class"),
    "Android MainActivity PhotoGpsPlugin'i kaydediyor"
  );
  assert(
    fs.readFileSync(path.join(root, "android/app/src/main/AndroidManifest.xml"), "utf8").includes("ACCESS_MEDIA_LOCATION"),
    "Android Manifest ACCESS_MEDIA_LOCATION iznini içeriyor"
  );

  console.log(`\n========================================`);
  console.log(`TOPLAM TEST: ${total} | BAŞARILI: ${passed} | HATALI: ${total - passed}`);
  console.log(`========================================`);
  process.exit(passed === total ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
