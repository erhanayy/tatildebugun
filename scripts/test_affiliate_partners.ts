import "dotenv/config";
import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { affiliateClicks, partnerSettings } from "../lib/db/schema";
import {
  buildPartnerGoPath,
  buildPartnerTargetUrl,
  isAllowedPartnerUrl,
} from "../lib/partners/affiliate";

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
  console.log("=== 💰 ALLTRIPX FAZ 1 TRAVEL AFFILIATE DOĞRULAMA TESTİ ===\n");

  // 1. Open Redirect Allowlist Güvenlik Testleri
  assert(isAllowedPartnerUrl("https://www.airalo.com/italy-esim"), "Resmi Airalo HTTPS URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://airalo.pxf.io/alltripx"), "Resmi Airalo Impact takip URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://www.getyourguide.com/s/?q=Rome"), "Resmi GetYourGuide URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://www.booking.com/searchresults.tr.html"), "Resmi Booking.com URL'si kabul edildi");
  assert(!isAllowedPartnerUrl("http://www.booking.com/searchresults.tr.html"), "HTTP (şifresiz) partner URL'si reddedildi");
  assert(!isAllowedPartnerUrl("https://evil.com/?next=booking.com"), "Açık yönlendirme (evil.com) engellendi");
  assert(!isAllowedPartnerUrl("https://booking.com.evil.com/phish"), "Sahte alt alan adı (booking.com.evil.com) engellendi");
  assert(!isAllowedPartnerUrl("javascript:alert(1)"), "XSS javascript: şeması engellendi");

  // 2. Dinamik Deep-Link Üretimi Testleri
  const airaloUrl = buildPartnerTargetUrl(
    { partner: "airalo", placement: "tatildeyim_banner", country: "IT", city: "Rome", locale: "tr" },
    { affiliateId: "ALLTRIPX2026" }
  );
  assert(
    airaloUrl.startsWith("https://www.airalo.com/italy-esim") && airaloUrl.includes("ref=ALLTRIPX2026"),
    `Airalo İtalya eSIM deep-link doğru üretildi`
  );

  const airaloUkUrl = buildPartnerTargetUrl(
    { partner: "airalo", placement: "tatildeyim_banner", country: "GB-SCT", city: "Edinburgh", locale: "en" },
    { affiliateId: "ALLTRIPX" }
  );
  assert(
    airaloUkUrl.startsWith("https://www.airalo.com/united-kingdom-esim"),
    "İskoçya (GB-SCT) Airalo united-kingdom-esim slug'ına doğru eşlendi"
  );

  const gygUrl = buildPartnerTargetUrl(
    {
      partner: "getyourguide",
      placement: "place_card",
      country: "IT",
      city: "Rome",
      place: "Colosseum",
      locale: "tr",
    },
    { affiliateId: "GYG12345" }
  );
  assert(
    gygUrl.includes("getyourguide.com/s/") &&
      gygUrl.includes("q=Colosseum+Rome") &&
      gygUrl.includes("partner_id=GYG12345") &&
      gygUrl.includes("lc=tr"),
    "GetYourGuide mekan + şehir + partner_id + TR lokalizasyon doğru üretildi"
  );

  const bookingUrl = buildPartnerTargetUrl(
    {
      partner: "booking",
      placement: "route_drawer",
      country: "FR",
      city: "Paris",
      checkin: "2026-12-10",
      checkout: "2026-12-15",
      locale: "en",
    },
    { affiliateId: "998877" }
  );
  assert(
    bookingUrl.includes("booking.com/searchresults.en-gb.html") &&
      bookingUrl.includes("checkin=2026-12-10") &&
      bookingUrl.includes("checkout=2026-12-15") &&
      bookingUrl.includes("aid=998877"),
    "Booking.com tarihli otel + AID deep-link doğru üretildi"
  );

  const customOverrideUrl = buildPartnerTargetUrl(
    { partner: "airalo", placement: "tatildeyim_banner", country: "JP", locale: "en" },
    { customBaseUrl: "https://airalo.pxf.io/c/123456/999/123" }
  );
  assert(
    customOverrideUrl === "https://airalo.pxf.io/c/123456/999/123",
    "Onaylı özel Impact takip URL'si öncelikli olarak kullanıldı"
  );

  const maliciousOverrideFallback = buildPartnerTargetUrl(
    { partner: "airalo", placement: "tatildeyim_banner", country: "IT", locale: "tr" },
    { customBaseUrl: "https://phishing.bad/steal" }
  );
  assert(
    maliciousOverrideFallback.startsWith("https://www.airalo.com/italy-esim"),
    "Onaysız özel URL yoksayılarak güvenli resmi Airalo URL'sine düşüldü"
  );

  // 3. Dahili /api/partners/go Path Builder Testi
  const goPath = buildPartnerGoPath({
    partner: "booking",
    placement: "route_drawer",
    country: "it",
    city: "Milan",
    checkin: "2026-12-01",
    checkout: "2026-12-05",
    locale: "tr",
  });
  assert(
    goPath.startsWith("/api/partners/go?") &&
      goPath.includes("partner=booking") &&
      goPath.includes("country=IT") &&
      goPath.includes("checkin=2026-12-01"),
    "buildPartnerGoPath tarihli ve normalize edilmiş dahili rota üretti"
  );

  // 4. Migrasyon Dosyaları & .env.example (Kural 8 & 9)
  const root = process.cwd();
  assert(
    fs.existsSync(path.join(root, "scripts/create_affiliate_monetization.sql")),
    "Forward SQL migrasyonu mevcut"
  );
  assert(
    fs.existsSync(path.join(root, "scripts/rollback_affiliate_monetization.sql")),
    "Geri alma (rollback) SQL migrasyonu mevcut (Kural 8)"
  );
  const envEx = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  assert(
    envEx.includes("AFFILIATE_AIRALO_ID") &&
      envEx.includes("AFFILIATE_GETYOURGUIDE_ID") &&
      envEx.includes("AFFILIATE_BOOKING_AID"),
    ".env.example yeni partner şablon değişkenlerini içeriyor (Kural 9)"
  );

  // 5. Canlı DB partner_settings & İzole affiliate_clicks Yazma/Silme Testi
  const seeded = await db.select().from(partnerSettings);
  assert(seeded.length >= 4, `partner_settings tablosu 4 partner ile seed edildi (${seeded.length} kayıt)`);

  const [insertedClick] = await db
    .insert(affiliateClicks)
    .values({
      partnerKey: "getyourguide",
      placement: "admin_test",
      countryCode: "IT",
      cityName: "Rome",
      placeName: "Colosseum",
      locale: "tr",
    })
    .returning({ id: affiliateClicks.id });

  try {
    assert(Boolean(insertedClick?.id), "affiliate_clicks tablosuna sıfır-PII tıklama kaydı yazıldı");
  } finally {
    if (insertedClick?.id) {
      await db.delete(affiliateClicks).where(eq(affiliateClicks.id, insertedClick.id));
    }
  }

  const afterCleanup = insertedClick?.id
    ? await db.select({ id: affiliateClicks.id }).from(affiliateClicks).where(eq(affiliateClicks.id, insertedClick.id))
    : [];
  assert(afterCleanup.length === 0, "İzole test tıklama kaydı temizlendi");

  console.log(`\n========================================`);
  console.log(`TOPLAM TEST: ${total} | BAŞARILI: ${passed} | HATALI: ${total - passed}`);
  console.log(`========================================`);
  process.exit(passed === total ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

