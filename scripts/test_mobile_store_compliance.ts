import "dotenv/config";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { db } from "../lib/db";
import { users, contentReports, visits, userPointsLedger } from "../lib/db/schema";
import { eq } from "drizzle-orm";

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
  console.log("=== 📱 ALLTRIPX MOBİL v1.0.0 & MAĞAZA UYUMLULUK DOĞRULAMA TESTİ ===\n");

  const root = process.cwd();

  // 1. Public Store Legal/Support Routes
  const publicPages = [
    "app/privacy/page.tsx",
    "app/terms/page.tsx",
    "app/support/page.tsx",
    "app/delete-account/page.tsx",
  ];
  for (const rel of publicPages) {
    assert(fs.existsSync(path.join(root, rel)), `Herkese açık mağaza sayfası mevcut: ${rel}`);
  }

  // auth.config.ts public routes kontrolü
  const authCfg = fs.readFileSync(path.join(root, "auth.config.ts"), "utf8");
  assert(
    !authCfg.includes('"/privacy"') &&
      !authCfg.includes('"/terms"') &&
      !authCfg.includes('"/support"') &&
      !authCfg.includes('"/delete-account"'),
    "Yasal/destek sayfaları giriş zorunluluğu (isProtected) dışında ve herkese açık"
  );

  // 2. Capacitor & Native Assets Kontrolü
  const capCfg = fs.readFileSync(path.join(root, "capacitor.config.ts"), "utf8");
  assert(capCfg.includes('appId: "com.alltripx.app"'), "Capacitor appId com.alltripx.app tanımlı");
  assert(capCfg.includes('appName: "AllTripX"'), "Capacitor appName AllTripX tanımlı");
  assert(capCfg.includes("https://alltripx.com"), "Capacitor HTTPS canlı sunucu adresi tanımlı");
  assert(fs.existsSync(path.join(root, "mobile-shell/index.html")), "Çevrimdışı yedek kabuk (mobile-shell/index.html) mevcut");

  // 3. iOS Native Proje, Info.plist, PrivacyInfo.xcprivacy & Xcode Cloud
  const plist = fs.readFileSync(path.join(root, "ios/App/App/Info.plist"), "utf8");
  const pbxproj = fs.readFileSync(path.join(root, "ios/App/App.xcodeproj/project.pbxproj"), "utf8");
  assert(plist.includes("ITSAppUsesNonExemptEncryption"), "iOS Info.plist ITSAppUsesNonExemptEncryption tanımlı");
  assert(plist.includes("NSPhotoLibraryUsageDescription"), "iOS Info.plist fotoğraf kütüphanesi izni tanımlı");
  assert(plist.includes("NSPhotoLibraryAddUsageDescription"), "iOS Info.plist galeriye kaydetme izni tanımlı");
  assert(plist.includes("NSCameraUsageDescription"), "iOS Info.plist kamera izni tanımlı");
  assert(!plist.includes("NSMicrophoneUsageDescription"), "iOS Info.plist kullanılmayan mikrofon iznini içermiyor (Apple Reviewer uyumu)");
  assert(plist.includes("<string>arm64</string>") && !plist.includes("<string>armv7</string>"), "iOS Info.plist modern arm64 gereksinimi tanımlı");
  assert(plist.includes("NSLocationWhenInUseUsageDescription"), "iOS Info.plist canlı konum (WhenInUse) izni tanımlı");
  assert(!plist.includes("NSLocationAlwaysAndWhenInUseUsageDescription"), "iOS Info.plist gereksiz arka plan konum izni içermiyor (Apple reddi önlemi)");
  assert(
    fs.existsSync(path.join(root, "ios/App/App/PrivacyInfo.xcprivacy")) &&
      pbxproj.includes("PrivacyInfo.xcprivacy in Resources"),
    "iOS Apple PrivacyInfo.xcprivacy manifesti mevcut ve Xcode projesine bağlı"
  );
  assert(
    pbxproj.includes("TARGETED_DEVICE_FAMILY = 1;") && !pbxproj.includes('TARGETED_DEVICE_FAMILY = "1,2"'),
    "iOS v1.0.0 yalnızca iPhone hedefli (TARGETED_DEVICE_FAMILY = 1)"
  );
  assert(
    fs.existsSync(path.join(root, "ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme")),
    "iOS paylaşımlı Xcode scheme (App.xcscheme) Xcode Cloud için hazır"
  );
  assert(
    fs.existsSync(path.join(root, "ios/App/ci_scripts/ci_post_clone.sh")),
    "iOS Apple Xcode Cloud post-clone scripti (ci_post_clone.sh) hazır"
  );
  assert(
    fs.existsSync(path.join(root, "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png")),
    "iOS 1024x1024 AppIcon varlığı üretildi"
  );

  // 4. Android Native Proje & build.gradle
  const gradle = fs.readFileSync(path.join(root, "android/app/build.gradle"), "utf8");
  const varsGradle = fs.readFileSync(path.join(root, "android/variables.gradle"), "utf8");
  const manifest = fs.readFileSync(path.join(root, "android/app/src/main/AndroidManifest.xml"), "utf8");
  assert(gradle.includes('applicationId "com.alltripx.app"'), "Android applicationId com.alltripx.app tanımlı");
  assert(gradle.includes('versionName "1.0.0"'), "Android versionName 1.0.0 tanımlı");
  assert(/versionCode\s+[3-9]\d*/.test(gradle), "Android versionCode >= 3 tanımlı");
  assert(varsGradle.includes("targetSdkVersion = 36"), "Android targetSdkVersion 36 (Google Play 2026 güncel)");
  assert(manifest.includes('android:allowBackup="false"'), "Android allowBackup güvenlik ayarı kapalı");
  assert(manifest.includes("ACCESS_FINE_LOCATION") && manifest.includes("POST_NOTIFICATIONS") && manifest.includes("android.permission.CAMERA"), "Android Manifest canlı konum, bildirim ve kamera/video izinleri container içinde hazır");
  assert(!manifest.includes("READ_MEDIA_IMAGES") && !manifest.includes("READ_MEDIA_VIDEO"), "Android 13+ Google Play Photo Picker politikasına tam uyumlu (gereksiz READ_MEDIA izni yok)");
  assert(
    fs.existsSync(path.join(root, "android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png")),
    "Android xxxhdpi uygulama ikonu üretildi"
  );

  // 5. Rewards Apple & Google Yasal Şerhi
  const rewardsView = fs.readFileSync(path.join(root, "components/rewards/rewards-view.tsx"), "utf8");
  assert(
    rewardsView.includes("Apple Inc.") && rewardsView.includes("Google LLC"),
    "Rewards ekranında Apple Inc. & Google LLC sponsorsuzluk yasal şerhi mevcut"
  );

  // 6. Veritabanı UGC Report & Cascade Account Deletion İzole Testi
  const suffix = Date.now().toString(36);
  const hash = await bcrypt.hash("TempPass123!", 10);
  const [tmpUser] = await db
    .insert(users)
    .values({
      fullName: "Mobile Compliance Test",
      email: `mobile-test-${suffix}@example.invalid`,
      username: `mobtest_${suffix}`,
      password: hash,
      isActive: true,
    })
    .returning({ id: users.id });

  try {
    const [tmpVisit] = await db
      .insert(visits)
      .values({
        userId: tmpUser.id,
        countryCode: "FR",
        countryName: "Fransa",
        cityName: "Paris",
        latitude: 48.8566,
        longitude: 2.3522,
        dateType: "exact",
      })
      .returning({ id: visits.id });

    const [tmpReport] = await db
      .insert(contentReports)
      .values({
        reporterId: tmpUser.id,
        targetType: "visit",
        targetId: tmpVisit.id,
        reason: "spam",
        details: "Automated compliance test",
      })
      .returning({ id: contentReports.id });

    assert(Boolean(tmpReport?.id), "content_reports tablosuna UGC bildirimi yazılabiliyor");

    await db.insert(userPointsLedger).values({
      userId: tmpUser.id,
      actionType: "create_pin",
      basePoints: 10,
      multiplier: 1.0,
      finalPoints: 10,
      referenceId: tmpVisit.id,
      referenceType: "visit",
      year: 2026,
      description: "Compliance test pin",
    });

    // Hesabı sil ve cascade temizliğini doğrula
    await db.delete(users).where(eq(users.id, tmpUser.id));

    const remainingReports = await db
      .select({ id: contentReports.id })
      .from(contentReports)
      .where(eq(contentReports.id, tmpReport.id));
    const remainingVisits = await db
      .select({ id: visits.id })
      .from(visits)
      .where(eq(visits.id, tmpVisit.id));
    const remainingLedger = await db
      .select({ id: userPointsLedger.id })
      .from(userPointsLedger)
      .where(eq(userPointsLedger.userId, tmpUser.id));

    assert(remainingReports.length === 0, "Hesap silinince bağlı content_reports kayıtları cascade ile temizleniyor");
    assert(remainingVisits.length === 0, "Hesap silinince bağlı visits kayıtları cascade ile temizleniyor");
    assert(remainingLedger.length === 0, "Hesap silinince bağlı user_points_ledger kayıtları cascade ile temizleniyor");
  } finally {
    await db.delete(users).where(eq(users.id, tmpUser.id));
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
