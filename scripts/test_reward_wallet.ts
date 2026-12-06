/**
 * AllTripX Ödül Cüzdanı & Dijital Hediye Çeki Doğrulama Testi
 * (🟡 Sarı -> 🟢 Yeşil Akışı, sub_id, Cashback-Kapalı Partner Engeli, Double-Spend Koruması, Parametrik Eşikler)
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { eq, inArray } from "drizzle-orm";
import { db } from "../lib/db";
import {
  affiliateClicks,
  partnerSettings,
  rewardWalletConfig,
  users,
} from "../lib/db/schema";
import { appendSubIdToPartnerUrl } from "../lib/partners/affiliate";
import {
  calculateUserRewardCents,
  createGiftCardRedemptionAtomic,
  fulfillGiftCardRedemption,
  generateClickSubId,
  getDenominationForBrand,
  getUserRewardWalletSummary,
  getWalletConfig,
  rejectGiftCardRedemption,
  updateWalletConfigSchema,
} from "../lib/rewards/wallet";
import { applyTravelpayoutsActionsToWallet } from "../lib/rewards/travelpayouts-sync";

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

async function main() {
  console.log("=== 🎁 ALLTRIPX ÖDÜL CÜZDANI & HEDİYE ÇEKİ DOĞRULAMA TESTİ ===\n");

  // 1. Sıfır-PII sub_id & URL Ekleme Testleri
  const sub1 = generateClickSubId();
  const sub2 = generateClickSubId();
  assert(/^atx_[0-9a-f]{12}$/.test(sub1), `Sıfır-PII sub_id formatı doğru (${sub1})`);
  assert(sub1 !== sub2, "Her tıklamada benzersiz sub_id üretildi");

  const withSub = appendSubIdToPartnerUrl("https://yesim.tpo.lu/cYPlv3vy", sub1);
  assert(
    withSub === `https://yesim.tpo.lu/cYPlv3vy?sub_id=${sub1}`,
    "Travelpayouts *.tpo.lu kısa linkine sub_id doğru eklendi"
  );

  const gygUnchanged = appendSubIdToPartnerUrl(
    "https://www.getyourguide.com/s/?q=Paris&partner_id=D46SPTQ",
    sub1
  );
  assert(
    !gygUnchanged.includes("sub_id="),
    "Travelpayouts dışı (GetYourGuide) URL'sine sub_id eklenmedi"
  );

  const evilUnchanged = appendSubIdToPartnerUrl("https://evil.com/phish", sub1);
  assert(evilUnchanged === "https://evil.com/phish", "İzinsiz alan adına sub_id eklenmedi");

  // 2. Matematiksel Pay Hesabı & Parametrik Eşik Testleri
  assert(
    calculateUserRewardCents(400, 25) === 100,
    "%4 komisyon ($4.00) × %25 pay = tam $1.00 (100 cent)"
  );
  assert(
    calculateUserRewardCents(360, 25) === 90,
    "Yesim $3.60 komisyon × %25 pay = $0.90 (90 cent)"
  );
  assert(calculateUserRewardCents(-50, 25) === 0, "Negatif komisyon 0 döndü");

  const customCfg = {
    minRedemptionTry: 300,
    tier2RedemptionTry: 600,
    minRedemptionUsdCents: 1500,
    tier2RedemptionUsdCents: 3000,
    usdToTryRate: 30,
    enabledBrands: ["migros_tr", "amazon_global"] as Array<"migros_tr" | "amazon_global">,
    lastSyncAt: null,
    lastSyncSummary: "",
    updatedAt: new Date().toISOString(),
  };
  const migrosMin = getDenominationForBrand("migros_tr", "min", customCfg);
  assert(
    migrosMin.displayValue === "300 TL" && migrosMin.amountCents === 1000,
    "Parametrik TR eşiği (300 TL / 30 kur = 1000 cent) doğru hesaplandı"
  );
  const amazonMin = getDenominationForBrand("amazon_global", "min", customCfg);
  assert(
    amazonMin.displayValue === "$15" && amazonMin.amountCents === 1500,
    "Parametrik Global eşiği ($15 = 1500 cent) doğru hesaplandı"
  );

  const invalidCfg = updateWalletConfigSchema.safeParse({
    minRedemptionTry: 500,
    tier2RedemptionTry: 250,
    minRedemptionUsdCents: 1000,
    tier2RedemptionUsdCents: 2500,
    usdToTryRate: 35,
    enabledBrands: ["migros_tr"],
  });
  assert(!invalidCfg.success, "tier2 < min hatalı konfigürasyon Zod tarafından reddedildi");

  // 3. Migrasyon & .env.example (Kural 8 & 9)
  const root = process.cwd();
  assert(
    fs.existsSync(path.join(root, "scripts/create_reward_wallet.sql")),
    "Forward SQL migrasyonu mevcut (scripts/create_reward_wallet.sql)"
  );
  assert(
    fs.existsSync(path.join(root, "scripts/rollback_reward_wallet.sql")),
    "Geri alma SQL migrasyonu mevcut (Kural 8)"
  );
  const envExample = fs.readFileSync(path.join(root, ".env.example"), "utf8");
  assert(
    envExample.includes("TRAVELPAYOUTS_API_TOKEN") &&
      envExample.includes("REWARD_SYNC_CRON_SECRET") &&
      envExample.includes("USD_TO_TRY_DISPLAY_RATE"),
    ".env.example tüm ödül cüzdanı şablon değişkenlerini içeriyor (Kural 9)"
  );

  // 4. Canlı DB Entegrasyon Testi (İzole Test Kullanıcısı — sonunda temizlenir)
  const cfgRows = await db.select().from(rewardWalletConfig).where(eq(rewardWalletConfig.id, 1));
  assert(cfgRows.length === 1, "reward_wallet_config singleton satırı (id=1) DB'de mevcut");

  const pRows = await db.select().from(partnerSettings);
  const cashbackEnabledKeys = pRows
    .filter((p) => p.cashbackEnabled)
    .map((p) => p.partnerKey)
    .sort();
  assert(
    JSON.stringify(cashbackEnabledKeys) ===
      JSON.stringify(["airalo", "car_rental", "flight_claim", "flights", "yesim"]),
    `Yalnızca onaylı 5 partner cashback_enabled=TRUE (${cashbackEnabledKeys.join(", ")})`
  );

  const testEmail = `wallet-test-${Date.now()}@alltripx.local`;
  const [testUser] = await db
    .insert(users)
    .values({
      fullName: "Wallet Test Gezgin",
      email: testEmail,
      password: "test_hash_not_used",
      isActive: true,
      preferredLanguage: "tr",
    })
    .returning({ id: users.id });

  const testSubYesim = generateClickSubId();
  const testSubTransfer = generateClickSubId();
  const testSubFlights = generateClickSubId();

  try {
    await db.insert(affiliateClicks).values([
      {
        userId: testUser.id,
        partnerKey: "yesim",
        placement: "home_city_card",
        countryCode: "TR",
        cityName: "Istanbul",
        locale: "tr",
        subId: testSubYesim,
      },
      {
        userId: testUser.id,
        partnerKey: "transfer",
        placement: "home_city_card",
        countryCode: "IT",
        cityName: "Rome",
        locale: "tr",
        subId: testSubTransfer,
      },
      {
        userId: testUser.id,
        partnerKey: "flights",
        placement: "tatildeyim_banner",
        countryCode: "FR",
        cityName: "Paris",
        locale: "en",
        subId: testSubFlights,
      },
    ]);

    const actYesim = `test_act_yesim_${Date.now()}`;
    const actTransfer = `test_act_transfer_${Date.now()}`;
    const actFlights = `test_act_flights_${Date.now()}`;

    // A) İlk senkron: Yesim processing (🟡 Sarı) + Transfer (cashback kapalı -> atlanmalı!)
    const sync1 = await applyTravelpayoutsActionsToWallet([
      {
        actionId: actYesim,
        subId: testSubYesim,
        state: "processing",
        grossCommissionCents: 400, // $4.00 -> %25 = $1.00 (100c)
        createdAt: new Date(),
      },
      {
        actionId: actTransfer,
        subId: testSubTransfer,
        state: "paid",
        grossCommissionCents: 2000,
        createdAt: new Date(),
      },
    ]);
    assert(
      sync1.createdPendingCount === 1 && sync1.skippedNonCashbackCount === 1,
      "Yesim 🟡 Sarı oluşturuldu, cashback-kapalı GetTransfer atlandı"
    );

    const w1 = await getUserRewardWalletSummary(testUser.id);
    assert(
      w1.pendingCents === 100 && w1.availableCents === 0,
      `Cüzdan özeti: Sarı=$1.00 (${w1.pendingCents}c), Yeşil=$0.00 (${w1.availableCents}c)`
    );

    // B) İdempotency kontrolü: Aynı processing aksiyonu tekrar gelirse mükerrer oluşmamalı
    await applyTravelpayoutsActionsToWallet([
      {
        actionId: actYesim,
        subId: testSubYesim,
        state: "processing",
        grossCommissionCents: 400,
        createdAt: new Date(),
      },
    ]);
    const w1b = await getUserRewardWalletSummary(testUser.id);
    assert(w1b.pendingCents === 100 && w1b.entries.length === 1, "Idempotency korundu (mükerrer kayıt yok)");

    // C) Partner onaylayınca 🟡 Sarı -> 🟢 Yeşil geçişi + Aviasales $40 -> $10 Yeşil
    const sync2 = await applyTravelpayoutsActionsToWallet([
      {
        actionId: actYesim,
        subId: testSubYesim,
        state: "paid",
        grossCommissionCents: 400,
        createdAt: new Date(),
      },
      {
        actionId: actFlights,
        subId: testSubFlights,
        state: "paid",
        grossCommissionCents: 4000, // $40.00 -> %25 = $10.00 (1000c)
        createdAt: new Date(),
      },
    ]);
    assert(sync2.promotedToGreenCount === 2, "Sarı -> Yeşil terfi ve yeni Yeşil kayıt başarılı");

    const w2 = await getUserRewardWalletSummary(testUser.id);
    assert(
      w2.pendingCents === 0 && w2.availableCents === 1100,
      `Güncel bakiye: Sarı=0c, Yeşil=$11.00 (${w2.availableCents}c)`
    );

    // D) Hediye çeki talebi: Yetersiz bakiye engeli ($25 > $11)
    const liveCfg = await getWalletConfig();
    const failBig = await createGiftCardRedemptionAtomic(testUser.id, "amazon_global", "tier2");
    assert(!failBig.success, "Yetersiz Yeşil bakiyede 2. kademe ($25) çek talebi engellendi");

    // E) Geçerli $10 Amazon Global çek talebi
    const okRedeem = await createGiftCardRedemptionAtomic(testUser.id, "amazon_global", "min");
    assert(
      Boolean(okRedeem.success && okRedeem.redemptionId),
      `Geçerli Amazon Global ($10) çek talebi oluşturuldu`
    );

    // F) Double-spend koruması: Kalan $1 ile tekrar $10 talep edilememeli
    const doubleSpend = await createGiftCardRedemptionAtomic(testUser.id, "amazon_global", "min");
    assert(!doubleSpend.success, "Çift harcama (double-spend) engellendi");

    // G) Yönetici reddedince Yeşil bakiye anında iade olmalı
    const rejRes = await rejectGiftCardRedemption({
      redemptionId: okRedeem.redemptionId!,
      adminUserId: testUser.id,
      adminNote: "Test reddi",
    });
    assert(rejRes.success, "Admin talebi reddetti");
    const wAfterRej = await getUserRewardWalletSummary(testUser.id);
    assert(
      wAfterRej.availableCents === 1100,
      `Red sonrası Yeşil bakiye anında $11.00'a iade oldu (${wAfterRej.availableCents}c)`
    );

    // H) Migros TR talebi + Admin kod teslimi
    const migrosReq = await createGiftCardRedemptionAtomic(testUser.id, "migros_tr", "min");
    assert(Boolean(migrosReq.success && migrosReq.redemptionId), "Migros TR dijital çek talebi açıldı");
    const fulfillRes = await fulfillGiftCardRedemption({
      redemptionId: migrosReq.redemptionId!,
      adminUserId: testUser.id,
      voucherCode: "MGRS-TEST-9988-7766",
      voucherInstructions: "Migros uygulamasında kullanın.",
    });
    assert(fulfillRes.success, "Admin dijital çek kodunu teslim etti");

    const wFinal = await getUserRewardWalletSummary(testUser.id);
    const migrosCost = getDenominationForBrand("migros_tr", "min", liveCfg).amountCents;
    const delivered = wFinal.redemptions.find((r) => r.id === migrosReq.redemptionId);
    assert(
      delivered?.status === "fulfilled" &&
        delivered.voucherCode === "MGRS-TEST-9988-7766" &&
        wFinal.availableCents === 1100 - migrosCost,
      "Teslim edilen çek kodu kullanıcıya göründü ve Yeşil bakiye kesin olarak düşüldü"
    );
  } finally {
    // İzole test verilerinin tamamını temizle
    await db
      .delete(affiliateClicks)
      .where(inArray(affiliateClicks.subId, [testSubYesim, testSubTransfer, testSubFlights]));
    await db.delete(users).where(eq(users.id, testUser.id));
    console.log("🧹 İzole test kullanıcısı ve cüzdan test kayıtları temizlendi.");
  }

  console.log(`\n========================================`);
  console.log(`TOPLAM TEST: ${passed + failed} | BAŞARILI: ${passed} | HATALI: ${failed}`);
  console.log(`========================================`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Test çalışma hatası:", err);
  process.exit(1);
});
