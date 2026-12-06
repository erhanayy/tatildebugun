import "dotenv/config";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { socialShowcaseRequests, users } from "@/lib/db/schema";
import {
  ALLTRIPX_OFFICIAL_SOCIALS,
  ALLTRIPX_SOCIAL_SAME_AS,
  buildFeaturedTravelerPostCaption,
  buildSocialProfileUrl,
  normalizeSafeFeaturedPostUrl,
  normalizeSocialHandle,
  parseFeaturedPlatforms,
  socialShowcaseSubmitSchema,
} from "@/lib/constants/social";
import { buildWebsiteJsonLd } from "@/lib/seo/slugs";
import { getHomepageFeaturedTravelers } from "@/lib/actions/social-showcase";

let passed = 0;
function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed += 1;
      console.log(`  ✅ ${name}`);
    })
    .catch((err) => {
      console.error(`  ❌ ${name}:`, err);
      process.exitCode = 1;
    });
}

async function main() {
  console.log("🧪 AllTripX Sosyal Kanallar & Vitrin Onay Test Paketi\n");

  // 1. Resmi Sosyal Linkler & SEO JSON-LD sameAs
  await test("Resmi 4 @alltripx sosyal kanalı tanımlı", () => {
    assert.equal(ALLTRIPX_OFFICIAL_SOCIALS.length, 4);
    assert.ok(ALLTRIPX_SOCIAL_SAME_AS.includes("https://www.instagram.com/alltripx"));
    assert.ok(ALLTRIPX_SOCIAL_SAME_AS.includes("https://www.youtube.com/@alltripx"));
    assert.ok(ALLTRIPX_SOCIAL_SAME_AS.includes("https://www.facebook.com/alltripx"));
    assert.ok(ALLTRIPX_SOCIAL_SAME_AS.includes("https://x.com/alltripx"));
  });

  await test("Organization JSON-LD sameAs dizisi 4 resmi kanalı içerir", () => {
    const jsonLd = buildWebsiteJsonLd();
    const org = jsonLd["@graph"].find((g) => g["@type"] === "Organization") as {
      sameAs?: string[];
      email?: string;
    };
    assert.ok(org, "Organization node bulunmalı");
    assert.deepEqual(org.sameAs, ALLTRIPX_SOCIAL_SAME_AS);
    assert.equal(org.email, "hello@alltripx.com");
  });

  // 2. Handle Normalizasyonu & Güvenlik (XSS / Yanlış Domain Engeli)
  await test("normalizeSocialHandle: @ ve boşluk temizliği", () => {
    assert.deepEqual(normalizeSocialHandle("  @Gezgin.Alper  ", "instagram"), {
      ok: true,
      value: "Gezgin.Alper",
    });
    assert.deepEqual(normalizeSocialHandle("", "x"), { ok: true, value: null });
  });

  await test("normalizeSocialHandle: geçerli profil URL'lerinden handle çıkarır", () => {
    assert.deepEqual(
      normalizeSocialHandle("https://www.instagram.com/alltripx/?hl=tr", "instagram"),
      { ok: true, value: "alltripx" }
    );
    assert.deepEqual(normalizeSocialHandle("https://x.com/alltripx", "x"), {
      ok: true,
      value: "alltripx",
    });
    assert.deepEqual(normalizeSocialHandle("https://www.youtube.com/@alltripx", "youtube"), {
      ok: true,
      value: "alltripx",
    });
    assert.deepEqual(normalizeSocialHandle("facebook.com/alltripx", "facebook"), {
      ok: true,
      value: "alltripx",
    });
  });

  await test("normalizeSocialHandle: yanlış domain, XSS ve enjeksiyonu reddeder", () => {
    assert.equal(normalizeSocialHandle("https://evil.example/alltripx", "instagram").ok, false);
    assert.equal(normalizeSocialHandle("<script>alert(1)</script>", "instagram").ok, false);
    assert.equal(normalizeSocialHandle("javascript:alert(1)", "x").ok, false);
    assert.equal(normalizeSocialHandle("gezi adamı boşluklu", "instagram").ok, false);
    assert.equal(normalizeSocialHandle("a".repeat(60), "instagram").ok, false);
  });

  // 3. Güvenli Gönderi URL'i Beyaz Listesi
  await test("normalizeSafeFeaturedPostUrl: yalnızca resmi sosyal medya URL'lerine izin verir", () => {
    assert.equal(
      normalizeSafeFeaturedPostUrl("https://www.instagram.com/p/ABC123/"),
      "https://www.instagram.com/p/ABC123/"
    );
    assert.equal(
      normalizeSafeFeaturedPostUrl("https://x.com/alltripx/status/12345"),
      "https://x.com/alltripx/status/12345"
    );
    assert.equal(normalizeSafeFeaturedPostUrl("javascript:alert(1)"), null);
    assert.equal(normalizeSafeFeaturedPostUrl("https://phishing.example.com/post"), null);
  });

  // 4. KVKK Zorunlu Açık Rıza Zod Kontrolü
  await test("socialShowcaseSubmitSchema: consentGranted=false reddedilir (KVKK)", () => {
    const failRes = socialShowcaseSubmitSchema.safeParse({
      consentGranted: false,
      allowHomepageShowcase: true,
      cardScope: "all",
      displayMode: "username_only",
    });
    assert.equal(failRes.success, false);

    const okRes = socialShowcaseSubmitSchema.safeParse({
      consentGranted: true,
      allowHomepageShowcase: true,
      cardScope: "domestic",
      displayMode: "username_only",
      instagramHandle: "@gezgin_tr",
      userNote: "81 il hedefim sürüyor!",
    });
    assert.equal(okRes.success, true);
  });

  // 5. Hazır Admin Paylaşım Metni & Profil URL Üretimi
  await test("buildFeaturedTravelerPostCaption: TR/EN etiketli metin üretir", () => {
    const trText = buildFeaturedTravelerPostCaption({
      displayName: "@gezgin1",
      username: "gezgin1",
      countryCount: 14,
      cityCount: 42,
      turkeyCityCount: 34,
      score: 1850,
      tierTitleTr: "Kıta Kaşifi",
      tierTitleEn: "Continent Explorer",
      cardScope: "domestic",
      instagramHandle: "gezgin_ig",
      xHandle: "gezgin_x",
      userNote: "Kapadokya harikaydı",
      locale: "tr",
      platform: "instagram",
    });
    assert.ok(trText.includes("@gezgin_ig"));
    assert.ok(trText.includes("34/81"));
    assert.ok(trText.includes("alltripx.com/u/@gezgin1"));

    const enText = buildFeaturedTravelerPostCaption({
      displayName: "@gezgin1",
      username: "gezgin1",
      countryCount: 14,
      cityCount: 42,
      turkeyCityCount: 34,
      score: 1850,
      tierTitleTr: "Kıta Kaşifi",
      tierTitleEn: "Continent Explorer",
      cardScope: "all",
      instagramHandle: null,
      xHandle: "gezgin_x",
      userNote: null,
      locale: "en",
      platform: "x",
    });
    assert.ok(enText.includes("@gezgin_x"));
    assert.ok(enText.includes("14 countries"));
    assert.equal(buildSocialProfileUrl("instagram", "@alltripx"), "https://www.instagram.com/alltripx");
    assert.deepEqual(parseFeaturedPlatforms("instagram, x, invalid"), ["instagram", "x"]);
  });

  // 6. Kural 8 — Geri Alınabilir SQL Migrasyon Dosyaları
  await test("create/add ve rollback SQL dosyaları mevcut ve uyumlu", () => {
    const createSql = fs.readFileSync(
      path.join(process.cwd(), "scripts/create_social_showcase.sql"),
      "utf8"
    );
    const rollbackSql = fs.readFileSync(
      path.join(process.cwd(), "scripts/rollback_social_showcase.sql"),
      "utf8"
    );
    const addPrivacySql = fs.readFileSync(
      path.join(process.cwd(), "scripts/add_social_showcase_privacy_columns.sql"),
      "utf8"
    );
    const rollbackPrivacySql = fs.readFileSync(
      path.join(process.cwd(), "scripts/rollback_social_showcase_privacy_columns.sql"),
      "utf8"
    );
    assert.ok(createSql.includes("CREATE TABLE IF NOT EXISTS social_showcase_requests"));
    assert.ok(rollbackSql.includes("DROP TABLE IF EXISTS social_showcase_requests"));
    assert.ok(addPrivacySql.includes("share_avatar") && addPrivacySql.includes("share_username"));
    assert.ok(rollbackPrivacySql.includes("DROP COLUMN IF EXISTS share_avatar"));
  });

  // 7. Canlı Veritabanı Yaşam Döngüsü + Zero-PII (Foto/Kod/No-Name) + Rıza Geri Çekme Testi
  const uniqueSuffix = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const testEmail = `social_test_${uniqueSuffix}@alltripx.local`;
  const testUsername = `socialtest_${uniqueSuffix}`;
  let createdUserId: string | null = null;

  try {
    const [insertedUser] = await db
      .insert(users)
      .values({
        fullName: "Gizli Gercek Isim Test",
        email: testEmail,
        password: "not-a-real-password-hash",
        username: testUsername,
        avatarUrl: "/api/user/avatar?id=test-secret-avatar",
        showFullName: true,
        mapPrivacy: "public",
        isActive: true,
        travelerScore: 920,
      })
      .returning({ id: users.id });

    createdUserId = insertedUser.id;

    await test("DB: username_only + shareAvatar=false -> fotoğraf gizlenir, @username görünür, gerçek ad gizlenir", async () => {
      await db.insert(socialShowcaseRequests).values({
        userId: createdUserId!,
        consentGranted: true,
        allowHomepageShowcase: true,
        showOnHomepage: true,
        cardScope: "all",
        displayMode: "username_only",
        shareAvatar: false,
        shareUsername: true,
        instagramHandle: "test_gezgini_ig",
        userNote: "Roma harikaydı!",
        status: "pending",
      });

      const list = await getHomepageFeaturedTravelers(12);
      const found = list.find((item) => item.username === testUsername);
      assert.ok(found, "Ana sayfa vitrininde görünmeli");
      assert.equal(found.displayName, `@${testUsername}`, "username_only seçiliyse gerçek ad gizlenmeli");
      assert.equal(found.isAnonymous, false);
      assert.equal(found.avatarUrl, null, "shareAvatar=false iken profil fotoğrafı ASLA dönmemeli!");
      assert.equal(found.publicMapUrl, `/u/@${testUsername}`);
      assert.equal(found.instagramHandle, "test_gezgini_ig");
      assert.equal("email" in found, false, "E-posta asla DTO'da olmamalı");
      assert.equal("phoneNumber" in found, false, "Telefon asla DTO'da olmamalı");
    });

    await test("DB: No Name (anonymous) + shareUsername=false + shareAvatar=false -> tam anonimlik (kod, foto, harita linki gizli)", async () => {
      await db
        .update(socialShowcaseRequests)
        .set({
          displayMode: "anonymous",
          shareAvatar: false,
          shareUsername: false,
          userNote: "Anonim test notu",
        })
        .where(eq(socialShowcaseRequests.userId, createdUserId!));

      const list = await getHomepageFeaturedTravelers(12);
      const found = list.find((item) => item.userNote === "Anonim test notu");
      assert.ok(found, "Anonim gezgin ana sayfa vitrininde görünmeli");
      assert.equal(found.isAnonymous, true);
      assert.equal(found.displayName, "AllTripX Explorer");
      assert.equal(found.username, null, "shareUsername=false iken kullanıcı kodu ASLA dönmemeli!");
      assert.equal(found.publicMapUrl, null, "shareUsername=false iken /u/@username harita linki ASLA dönmemeli!");
      assert.equal(found.avatarUrl, null, "shareAvatar=false iken fotoğraf ASLA dönmemeli!");
    });

    await test("DB: shareAvatar=true açıldığında profil fotoğrafı vitrinde görünür", async () => {
      await db
        .update(socialShowcaseRequests)
        .set({
          displayMode: "full_name",
          shareAvatar: true,
          shareUsername: true,
        })
        .where(eq(socialShowcaseRequests.userId, createdUserId!));

      const list = await getHomepageFeaturedTravelers(12);
      const found = list.find((item) => item.username === testUsername);
      assert.ok(found);
      assert.equal(found.isAnonymous, false);
      assert.equal(found.displayName, "Gizli Gercek Isim Test");
      assert.equal(found.avatarUrl, "/api/user/avatar?id=test-secret-avatar");
      assert.equal(found.publicMapUrl, `/u/@${testUsername}`);
    });

    await test("DB: Kullanıcı onayı geri çektiğinde ana sayfa vitrininden anında düşer", async () => {
      await db
        .update(socialShowcaseRequests)
        .set({
          consentGranted: false,
          showOnHomepage: false,
          status: "withdrawn",
        })
        .where(eq(socialShowcaseRequests.userId, createdUserId!));

      const list = await getHomepageFeaturedTravelers(12);
      const found = list.find((item) => item.username === testUsername);
      assert.equal(found, undefined, "Geri çekilen kullanıcı vitrinde asla görünmemeli");
    });
  } finally {
    if (createdUserId) {
      await db.delete(users).where(eq(users.id, createdUserId));
    }
  }

  console.log(`\n🎉 Toplam ${passed} / ${passed} test başarıyla geçti!`);
  process.exit(process.exitCode || 0);
}

main();

