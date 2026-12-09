import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_GOOGLE_PLAY_URL,
  GOOGLE_PLAY_PACKAGE_ID,
  getAppStoreConfig,
  sanitizeStoreUrl,
} from "../lib/constants/app-stores";
import { buildWebsiteJsonLd } from "../lib/seo/slugs";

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

function run() {
  console.log("🚀 AllTripX Mobil Mağaza Rozetleri (Google Play + App Store) Birim Testi...\n");

  // 1. Varsayılan Konfigürasyon (Android Live + iOS Coming Soon)
  const def = getAppStoreConfig({ androidUrl: "", iosUrl: "" });
  assert(def.android.status === "live", "Android varsayılan olarak live durumunda");
  assert(
    def.android.url === DEFAULT_GOOGLE_PLAY_URL &&
      def.android.url.includes(`id=${GOOGLE_PLAY_PACKAGE_ID}`),
    "Android varsayılan URL resmi com.alltripx.app paketini gösteriyor"
  );
  assert(
    def.ios.status === "coming_soon" && def.ios.url === null,
    "iOS env boşken zarif coming_soon durumunda (kırık link yok)"
  );

  // 2. iOS Onaylandığında Tek Env Değişkeniyle Aktivasyon
  const bothLive = getAppStoreConfig({
    androidUrl: DEFAULT_GOOGLE_PLAY_URL,
    iosUrl: "https://apps.apple.com/app/id6740001234",
  });
  assert(
    bothLive.ios.status === "live" &&
      bothLive.ios.url === "https://apps.apple.com/app/id6740001234",
    "Geçerli apps.apple.com URL girildiğinde iOS anında live oluyor"
  );

  // 3. Güvenlik / XSS / Yanlış Host Koruması
  assert(
    sanitizeStoreUrl("javascript:alert(1)", "apps.apple.com") === null,
    "XSS javascript: protokolü reddediliyor"
  );
  assert(
    sanitizeStoreUrl("http://apps.apple.com/app/id123", "apps.apple.com") === null,
    "HTTP (güvensiz) mağaza URL'i reddediliyor"
  );
  assert(
    sanitizeStoreUrl("https://evil.example.com/app/id123", "apps.apple.com") === null,
    "Resmi apps.apple.com dışı alan adı reddediliyor"
  );
  assert(
    sanitizeStoreUrl("https://evil.example.com/store", "play.google.com") === null,
    "Resmi play.google.com dışı alan adı reddediliyor"
  );

  // 4. Schema.org MobileApplication JSON-LD Doğrulaması
  const webLd = buildWebsiteJsonLd();
  const mobileApp = webLd["@graph"].find(
    (node) => (node as { "@type"?: string })["@type"] === "MobileApplication"
  ) as
    | {
        "@type": string;
        name: string;
        operatingSystem: string;
        applicationCategory: string;
        downloadUrl: string;
        offers?: { price: string };
      }
    | undefined;
  assert(Boolean(mobileApp), "buildWebsiteJsonLd() içinde MobileApplication düğümü var");
  assert(
    mobileApp?.applicationCategory === "TravelApplication" &&
      mobileApp?.downloadUrl === DEFAULT_GOOGLE_PLAY_URL &&
      mobileApp?.offers?.price === "0",
    "MobileApplication TravelApplication, ücretsiz (price=0) ve resmi Google Play URL içeriyor"
  );

  // 5. Kural 9 (.env.example) & Kural 13 (Mobile-First) & Apple Guideline 2.3.10 Native Koruması
  const root = process.cwd();
  const envEx = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  assert(
    envEx.includes("NEXT_PUBLIC_ANDROID_STORE_URL") &&
      envEx.includes("NEXT_PUBLIC_IOS_APP_STORE_URL"),
    ".env.example her iki mağaza değişkenini şablon olarak içeriyor (Kural 9)"
  );

  const badgeSrc = fs.readFileSync(
    path.join(root, "components/shared/app-store-badges.tsx"),
    "utf8"
  );
  assert(
    badgeSrc.includes("isCapacitorNativeEnvironment") && badgeSrc.includes("if (isNative) return null"),
    "Capacitor native uygulama içinde mağaza rozetleri otomatik gizleniyor (Apple Guideline 2.3.10)"
  );
  assert(
    badgeSrc.includes("min-h-[48px]") &&
      badgeSrc.includes("flex-wrap") &&
      !badgeSrc.includes("overflow-x-auto") &&
      !badgeSrc.includes("overflow-x-scroll"),
    "Mobil-First, min 48px dokunma hedefi ve sıfır yatay kaydırma kurallarına uyumlu (Kural 13)"
  );

  // 6. 4 Yüksek Dönüşümlü Sayfada Entegrasyon Kontrolü
  const integratedFiles = [
    "components/landing/landing-view.tsx",
    "components/public/city-guide-view.tsx",
    "components/public/place-guide-view.tsx",
    "components/public/public-traveler-profile-view.tsx",
  ];
  for (const rel of integratedFiles) {
    const src = fs.readFileSync(path.join(root, rel), "utf8");
    assert(src.includes("AppStoreBadges"), `AppStoreBadges entegre edildi: ${rel}`);
  }

  // 7. SmartAppBanner, PWA Manifest, HD OpenGraph & Release Checklist Doğrulaması
  const smartBannerSrc = fs.readFileSync(
    path.join(root, "components/shared/smart-app-banner.tsx"),
    "utf8"
  );
  assert(
    smartBannerSrc.includes("isCapacitorNativeEnvironment") &&
      smartBannerSrc.includes("md:hidden"),
    "SmartAppBanner yalnızca mobil webde görünür ve Capacitor native içinde gizlenir"
  );
  assert(
    fs.existsSync(path.join(root, "app/manifest.ts")),
    "PWA Web App Manifest (app/manifest.ts) mevcut"
  );
  const layoutSrc = fs.readFileSync(path.join(root, "app/layout.tsx"), "utf8");
  assert(
    layoutSrc.includes('url: "/opengraph-image"') && layoutSrc.includes("1200"),
    "app/layout.tsx HD 1200x630 /opengraph-image kartını kullanıyor"
  );
  assert(
    fs.existsSync(path.join(root, "RELEASE_v2.13_CHECKLIST.md")),
    "Canlıya çıkış kontrol listesi (RELEASE_v2.13_CHECKLIST.md) mevcut"
  );

  console.log(`\n📊 Sonuç: ${passed} PASS / ${failed} FAIL`);
  if (failed > 0) process.exit(1);
}

run();

