import "dotenv/config";
import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "../lib/db";
import { affiliateClicks, partnerSettings } from "../lib/db/schema";
import {
  buildPartnerGoPath,
  buildPartnerTargetUrl,
  extractViewerCountryCode,
  isAllowedPartnerUrl,
  isBotUserAgent,
  isTurkeyTimezone,
  resolveSmartEsimPartner,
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
  assert(isAllowedPartnerUrl("https://yesim.tech/"), "Resmi Yesim HTTPS URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://yesim.tpo.lu/AbCdEf12"), "Resmi Travelpayouts yesim.tpo.lu kısa linki kabul edildi");
  assert(isAllowedPartnerUrl("https://www.airalo.com/italy-esim"), "Resmi Airalo HTTPS URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://airalo.pxf.io/alltripx"), "Resmi Airalo Impact takip URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://airalo.tpo.lu/lXVvrDvD"), "Resmi Travelpayouts airalo.tpo.lu kısa linki kabul edildi");
  assert(isAllowedPartnerUrl("https://booking.tpx.lt/abc123"), "Resmi Travelpayouts *.tpx.lt kısa linki kabul edildi");
  assert(isAllowedPartnerUrl("https://tp.click/test"), "Resmi Travelpayouts tp.click kısa linki kabul edildi");
  assert(isAllowedPartnerUrl("https://www.getyourguide.com/s/?q=Rome"), "Resmi GetYourGuide URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://www.aviasales.com/"), "Resmi Aviasales URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://aviasales.tpo.lu/abc123"), "Travelpayouts aviasales.tpo.lu kısa linki kabul edildi");
  assert(isAllowedPartnerUrl("https://getrentacar.com/"), "Resmi GetRentacar URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://gettransfer.com/en"), "Resmi GetTransfer URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://www.welcomepickups.com/"), "Resmi Welcome Pickups URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://radicalstorage.com/"), "Resmi Radical Storage URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://www.airhelp.com/"), "Resmi AirHelp URL'si kabul edildi");
  assert(isAllowedPartnerUrl("https://www.booking.com/searchresults.tr.html"), "Resmi Booking.com URL'si kabul edildi");
  assert(!isAllowedPartnerUrl("http://www.booking.com/searchresults.tr.html"), "HTTP (şifresiz) partner URL'si reddedildi");
  assert(!isAllowedPartnerUrl("http://airalo.tpo.lu/lXVvrDvD"), "HTTP (şifresiz) Travelpayouts linki reddedildi");
  assert(!isAllowedPartnerUrl("https://evil-tpo.lu/lXVvrDvD"), "Sahte suffix taklidi (evil-tpo.lu) engellendi");
  assert(!isAllowedPartnerUrl("https://airalo.tpo.lu.evil.com/phish"), "Sahte Travelpayouts alt alan adı engellendi");
  assert(!isAllowedPartnerUrl("https://user:pass@airalo.tpo.lu/lXVvrDvD"), "Kimlik bilgisi içeren URL engellendi");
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

  const customTravelpayoutsUrl = buildPartnerTargetUrl(
    { partner: "airalo", placement: "tatildeyim_banner", country: "IT", locale: "tr" },
    { customBaseUrl: "https://airalo.tpo.lu/lXVvrDvD" }
  );
  assert(
    customTravelpayoutsUrl === "https://airalo.tpo.lu/lXVvrDvD",
    "Onaylı Travelpayouts airalo.tpo.lu kısa linki öncelikli olarak kullanıldı"
  );

  const yesimCustomUrl = buildPartnerTargetUrl(
    { partner: "yesim", placement: "tatildeyim_banner", country: "IT", locale: "tr" },
    { customBaseUrl: "https://yesim.tpo.lu/TestYesim" }
  );
  assert(
    yesimCustomUrl === "https://yesim.tpo.lu/TestYesim",
    "Onaylı Travelpayouts yesim.tpo.lu kısa linki öncelikli olarak kullanıldı"
  );

  const yesimDefaultUrl = buildPartnerTargetUrl(
    { partner: "yesim", placement: "tatildeyim_banner", country: "IT", locale: "tr" },
    { affiliateId: "606643" }
  );
  assert(
    yesimDefaultUrl.startsWith("https://yesim.tech/") && yesimDefaultUrl.includes("ref=606643"),
    "Yesim varsayılan güvenli yönlendirme URL'si doğru üretildi"
  );

  // 2.5. Akıllı Bölge/Dil eSIM Yönlendirme Testleri (TR -> Yesim, Yurtdışı -> Airalo)
  const makeHeaders = (map: Record<string, string>) => ({
    get: (k: string) => map[k.toLowerCase()] ?? null,
  });
  assert(
    extractViewerCountryCode(makeHeaders({ "cf-ipcountry": "tr" })) === "TR",
    "cf-ipcountry=tr başlığı TR olarak normalize edildi"
  );
  assert(
    extractViewerCountryCode(makeHeaders({ "x-appengine-country": "DE" })) === "DE",
    "x-appengine-country=DE başlığı DE olarak okundu"
  );
  assert(
    extractViewerCountryCode(makeHeaders({ "cf-ipcountry": "XX" })) === null,
    "Geçersiz XX ülke kodu yoksayıldı"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo", "booking"],
      viewerCountry: "TR",
      locale: "en",
    }) === "yesim",
    "Türkiye içinden İngilizce arayüzle bile otomatik Yesim seçildi (BTK koruması)"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo", "booking"],
      viewerCountry: "IT",
      locale: "tr",
    }) === "airalo",
    "Yurtdışından (IT) Türkçe arayüzle bağlanan gezgine otomatik Airalo seçildi"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo"],
      viewerCountry: null,
      locale: "tr",
    }) === "yesim",
    "Geo başlığı yoksa TR arayüz için güvenli varsayılan Yesim seçildi"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo"],
      viewerCountry: null,
      locale: "en",
    }) === "airalo",
    "Geo başlığı ve saat dilimi yoksa EN arayüz için Airalo seçildi"
  );
  assert(
    isTurkeyTimezone("Europe/Istanbul") && !isTurkeyTimezone("Europe/Paris"),
    "isTurkeyTimezone Europe/Istanbul'u doğru tanıdı"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo"],
      viewerCountry: null,
      timeZone: "Europe/Istanbul",
      locale: "en",
    }) === "yesim",
    "Cloud Run'da geo başlığı olmasa bile Europe/Istanbul + EN modda Yesim seçildi (BTK koruması)"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo"],
      viewerCountry: null,
      timeZone: "Europe/Paris",
      locale: "en",
    }) === "airalo",
    "Yurtdışı saat dilimi (Europe/Paris) + EN modda Airalo seçildi"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim", "airalo"],
      viewerCountry: null,
      acceptLanguageTr: true,
      locale: "en",
    }) === "yesim",
    "Accept-Language tr-TR başlığı varken EN modda da Yesim seçildi"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["yesim"],
      viewerCountry: "US",
      locale: "en",
    }) === "yesim",
    "Yalnızca Yesim aktifken her yerde Yesim döndü"
  );
  assert(
    resolveSmartEsimPartner({
      enabledPartners: ["booking", "getyourguide"],
      viewerCountry: "TR",
      locale: "tr",
    }) === null,
    "İki eSIM partneri de kapalıyken null döndü"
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

  const homeStripPath = buildPartnerGoPath({
    partner: "flights",
    placement: "home_banner",
    locale: "tr",
    tz: "Europe/Istanbul",
  });
  assert(
    homeStripPath.includes("placement=home_banner") && homeStripPath.includes("tz=Europe%2FIstanbul"),
    "Ana sayfa home_banner yerleşimi ve saat dilimi parametresi doğru üretildi"
  );

  const homeCityCardPath = buildPartnerGoPath({
    partner: "getyourguide",
    placement: "home_city_card",
    country: "FR",
    city: "Paris",
    locale: "en",
    tz: "Europe/Istanbul",
  });
  assert(
    homeCityCardPath.includes("placement=home_city_card") &&
      homeCityCardPath.includes("city=Paris") &&
      homeCityCardPath.includes("country=FR"),
    "Ana sayfa şehir kartı home_city_card yerleşimi şehir/ülke bağlamıyla doğru üretildi"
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
  assert(
    fs.existsSync(path.join(root, "scripts/add_yesim_partner.sql")) &&
      fs.existsSync(path.join(root, "scripts/rollback_yesim_partner.sql")),
    "Yesim ileri ve geri alma (rollback) SQL migrasyonları mevcut (Kural 8)"
  );
  assert(
    fs.existsSync(path.join(root, "scripts/add_phase15_partners.sql")) &&
      fs.existsSync(path.join(root, "scripts/rollback_phase15_partners.sql")),
    "Faz 1.5 ileri ve geri alma (rollback) SQL migrasyonları mevcut (Kural 8)"
  );
  const envEx = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  assert(
    envEx.includes("AFFILIATE_YESIM_ID") &&
      envEx.includes("AFFILIATE_AIRALO_ID") &&
      envEx.includes("AFFILIATE_GETYOURGUIDE_ID") &&
      envEx.includes("AFFILIATE_FLIGHTS_ID") &&
      envEx.includes("AFFILIATE_CAR_RENTAL_ID") &&
      envEx.includes("AFFILIATE_TRANSFER_ID") &&
      envEx.includes("AFFILIATE_LUGGAGE_ID") &&
      envEx.includes("AFFILIATE_FLIGHT_CLAIM_ID") &&
      envEx.includes("AFFILIATE_BOOKING_AID"),
    ".env.example tüm Faz 1 & 1.5 partner şablon değişkenlerini içeriyor (Kural 9)"
  );

  // 5. Canlı DB partner_settings & İzole affiliate_clicks Yazma/Silme Testi
  const seeded = await db.select().from(partnerSettings);
  assert(seeded.length >= 10, `partner_settings tablosu 10 partner ile seed edildi (${seeded.length} kayıt)`);
  assert(
    ["yesim", "flights", "car_rental", "transfer", "luggage", "flight_claim"].every((k) =>
      seeded.some((r) => r.partnerKey === k)
    ),
    "partner_settings tablosunda tüm Faz 1.5 partnerleri mevcut"
  );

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

  // 6. Bot / Crawler Kalkanı & rel="nofollow" Doğrulaması
  assert(isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), "Googlebot engellendi");
  assert(isBotUserAgent("Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"), "Bingbot engellendi");
  assert(isBotUserAgent("Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 Bytespider"), "ByteSpider engellendi");
  assert(isBotUserAgent("Mozilla/5.0 AppleWebKit/537.36 (compatible; GPTBot/1.0)"), "GPTBot engellendi");
  assert(isBotUserAgent("curl/8.7.1"), "curl engellendi");
  assert(isBotUserAgent(""), "Boş User-Agent engellendi");
  assert(
    !isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"),
    "Gerçek iPhone Safari kullanıcıya izin verildi"
  );
  assert(
    !isBotUserAgent("Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"),
    "Gerçek Android Chrome kullanıcıya izin verildi"
  );

  const goRouteSrc = fs.readFileSync(path.join(root, "app/api/partners/go/route.ts"), "utf8");
  assert(
    goRouteSrc.includes("isBotUserAgent") &&
      goRouteSrc.includes("X-Robots-Tag") &&
      goRouteSrc.includes("export async function HEAD"),
    "/api/partners/go sunucu tarafı bot kalkanı, HEAD koruması ve X-Robots-Tag içeriyor"
  );
  const dealsBarSrc = fs.readFileSync(path.join(root, "components/partners/travel-deals-bar.tsx"), "utf8");
  const placeViewSrc = fs.readFileSync(path.join(root, "components/public/place-guide-view.tsx"), "utf8");
  assert(
    dealsBarSrc.includes('rel="nofollow noopener noreferrer sponsored"') &&
      !dealsBarSrc.includes('rel="noopener noreferrer sponsored"') &&
      placeViewSrc.includes('rel="nofollow noopener noreferrer sponsored"'),
    "Tüm partner linkleri rel=\"nofollow noopener noreferrer sponsored\" ile korunuyor"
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

