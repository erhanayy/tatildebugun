# 🚀 AllTripX `v2.13.0` Canlıya Çıkış Kontrol Listesi (`RELEASE_v2.13_CHECKLIST.md`)

**Hedef Sürüm:** `v2.13.0` (`feature/v2.13-social-showcase` → `main` → Cloud Run `tatilde-bugun`)  
**Tetikleyici Koşul:** Google Play Console'da `com.alltripx.app` (`versionCode 4`) durumunun **"Yayında (Available on Google Play)"** olması.

> [!IMPORTANT]
> **Kural 2 & 3 Hatırlatması:** Bu listedeki GitHub push, merge ve Cloud Run deploy adımları **asla otomatik çalışmaz**; her aşama kullanıcının açık onayıyla sırayla yürütülür.

---

## 📦 Bu Sürümle Canlıya Çıkacak 7 Ana Paket (`main` `v2.12.1` → `v2.13.0`)
1. **AllTripX Ödül Cüzdanı (`🟡 Sarı → 🟢 Yeşil`) & Dijital Hediye Çeki:** Onaylı 5 partner (`Yesim`, `Airalo`, `Aviasales`, `GetRentacar`, `AirHelp`), sıfır-PII `sub_id`, Travelpayouts Sync API, `/api/cron/sync-rewards`, 5 sekmeli `/admin/rewards` konsolu, Migros/Trendyol/Amazon.com.tr/Amazon Global çek talebi.
2. **4 Modlu & QR'lı Gezgin Hikaye Kartı + OG Kartları:** `9:16` Story & `1:1` Kare PNG (`Tümü` / `Yurtdışı` / `Yurtiçi 81 İl %` / `Ülke Seç`), 175 ülke GeoJSON, mini QR kod, `/opengraph-image` ve `/u/[username]/opengraph-image`.
3. **Resmi `@alltripx` Sosyal Kanallar & KVKK Sosyal Vitrin:** Ana sayfa/rehber/Pasaport sosyal link barı, Google `Organization sameAs`, 3 bağımsız gizlilik anahtarlı (`No Name` / Fotoğraf / Kullanıcı Kodu) rıza formu, `/admin/social` kuyruğu ve Ana Sayfa *"Haftanın Öne Çıkan Gezginleri"* vitrini.
4. **Google Play & Apple App Store Mağaza Rozetleri + Mobil Smart App Banner:** `com.alltripx.app` aktif indirme linkleri, iOS *"Yakında"* (env ile tek tıkla aktif), Capacitor native koruma (Apple Guideline 2.3.10), `MobileApplication` JSON-LD.
5. **Sıfır AI Maliyetli SEO İçerik Zenginleştirme (1.373 Bekleyen Sayfa):** Mekan ziyaret özeti (süre, en iyi saat, yürüme dakikası, GPS), yürüyüş rotası eşleşmesi, 4 benzersiz SSS + `FAQPage` JSON-LD, benzersiz meta açıklamaları ve 6 komşu şehir iç link ağı.
6. **SEO Hız, PWA Manifest & Paylaşım UX:** `1200×630` HD `/opengraph-image` layout bağlantısı, `app/manifest.ts` PWA desteği, 10 dk bellek içi şehir/dizin önbelleği, temiz günlük `sitemap.xml` `lastModified` ve tek tık *"Rehberi Paylaş"* butonları.
7. **Dokümantasyon & Operasyon:** `Swot.md`, `NewEmployee.md`, `RoadMap.md`, `marketing/videos/PUBLISH_CALENDAR.md` (Alex & Celine kaynakları).

---

## ✅ Faz 1 — Mağaza Ön Kontrolü
- [ ] Google Play Console'da `com.alltripx.app` (`versionCode 4`) **"Yayında (Available on Google Play)"** olarak görünüyor.
- [ ] `https://play.google.com/store/apps/details?id=com.alltripx.app` bağlantısı mobil tarayıcıda **HTTP 200** ile açılıyor ve *"Yükle"* butonu görünüyor.

---

## ✅ Faz 2 — Veritabanı (Cloud SQL) Doğrulama & Test Kaydı Temizliği
> *(Not: Tüm SQL migrasyonları daha önce Cloud SQL'e uygulandı; canlıya çıkmadan önce yalnızca varlık teyidi ve local test verisi temizliği yapılır.)*

- [ ] **Tablo Varlık Teyidi (Cloud SQL `tatildebugun`):**
  - `reward_settings`, `reward_transactions`, `gift_card_requests`, `reward_sync_logs` (`scripts/create_reward_wallet.sql`)
  - `social_showcase_requests` + `display_mode`, `share_avatar`, `share_username` kolonları (`scripts/create_social_showcase.sql` & `scripts/add_social_showcase_privacy_columns.sql`)
- [ ] **Local Test & Eski Bot Kayıtlarının Temizlenmesi (ÖNEMLİ!):**
  - Local test sırasında manuel eklenen deneme `🟡 Sarı / 🟢 Yeşil` ödül satırlarını ve test hediye çeki taleplerini Cloud SQL'den temizle.
  - Deneme amaçlı oluşturulan test `social_showcase_requests` kaydı varsa kontrol et / temizle.
  - Bot Kalkanı öncesinde crawler'ların `affiliate_clicks` tablosuna yazdığı anonim bot satırlarını (`WHERE user_id IS NULL`) temizle ki `/admin/partners` yalnızca gerçek insan tıklamalarını göstersin.
- [ ] **Veritabanı Yedeği (Kural 8):** Deploy öncesi Cloud SQL otomatik/manuel snapshot durumunu kontrol et.

---

## ✅ Faz 3 — Google Cloud Run Ortam Değişkenleri & Cloud Scheduler Cron
- [ ] **Cloud Run (`tatilde-bugun`, `europe-west1`) Env Değişkenleri Kontrol & Güncelleme:**
  - `TRAVELPAYOUTS_API_TOKEN` *(Travelpayouts panelinden alınan gerçek token — gizli!)*
  - `REWARD_SYNC_CRON_SECRET` *(en az 32 karakterlik rastgele gizli anahtar)*
  - `USD_TO_TRY_DISPLAY_RATE="35"` *(veya güncel kur)*
  - `NEXT_PUBLIC_ANDROID_STORE_URL="https://play.google.com/store/apps/details?id=com.alltripx.app"`
  - `NEXT_PUBLIC_IOS_APP_STORE_URL="https://apps.apple.com/app/id6845211644"` *(Apple App Review onaylandığı an doldurulacak — boşken zarif "Yakında" görünür)*
- [ ] **Google Cloud Scheduler (Ücretsiz 3 Job Kotası İçi):**
  - Ad: `alltripx-sync-rewards-6h`
  - Zamanlama: `0 */6 * * *` (her 6 saatte bir)
  - Hedef: `POST https://alltripx.com/api/cron/sync-rewards`
  - Header: `Authorization: Bearer <REWARD_SYNC_CRON_SECRET>`
  - Deploy sonrası **Run now** ile ilk başarılı senkronizasyonu (`/admin/rewards` → Senkron Logları) doğrula.

---

## ✅ Faz 4 — Pre-Deploy Quality Gate (Kural 12 — Zorunlu)
Tüm testler **0 hata** ile geçmeden deploy başlatılmaz:
```bash
npx tsc --noEmit
npx tsx scripts/test_reward_wallet.ts
npx tsx scripts/test_share_card.ts
npx tsx scripts/test_social_showcase.ts
npx tsx scripts/test_app_store_badges.ts
npx tsx scripts/test_seo_enrichment.ts
npx tsx scripts/test_seo_destinations.ts
NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1 DATABASE_URL="" npm run build
```
- [ ] `npx tsc --noEmit` → **0 hata**
- [ ] Tüm 6 birim test paketi → **%100 PASS**
- [ ] `npm run build` → **0 hata**

---

## ✅ Faz 5 — Git Merge & Cloud Run `v2.13.0` Canlı Dağıtımı
- [ ] Kullanıcı onayıyla `feature/v2.13-social-showcase` → `main` merge edilir ve `origin/main` push edilir (**`github.md`** işlenir).
- [ ] Kullanıcı onayıyla `gcloud run deploy tatilde-bugun --source . --region europe-west1 --project dernektebugun-492221` çalıştırılır (**`Deployment.md`** işlenir).
- [ ] `v2.13.0` git tag etiketi (opsiyonel) oluşturulur.

---

## ✅ Faz 6 — Canlı Smoke Testleri (`https://alltripx.com`)
- [ ] **Ana Sayfa (`/`):** `Haftanın Öne Çıkan Gezginleri`, Google Play & App Store (Yakında) rozetleri, `@alltripx` sosyal linkleri, mobil tarayıcıda üst Smart App Banner görünüyor.
- [ ] **Android Native Uygulama İçinden Kontrol:** Uygulama içinden açıldığında **Google Play / App Store butonları ve Smart App Banner GİZLİ** görünüyor (Capacitor koruması).
- [ ] **Şehir & Mekan Rehberi (`/destinations/rome-it` & bir mekan):** Ziyaret özeti, yürüme dakikalı yakın mekanlar, 4 SSS, 6 komşu şehir kartı, tek tık *"Rehberi Paylaş"* ve mağaza banner'ı kusursuz çalışıyor.
- [ ] **PWA & SEO:** `/manifest.webmanifest`, `/opengraph-image`, `/sitemap.xml` ve Google Rich Results Test (`MobileApplication` + `FAQPage` + `Organization sameAs`) hatasız dönüyor.
- [ ] **Ödül Cüzdanı & Admin:** `/rewards`, `/passport` (4 modlu QR Hikaye Kartı + KVKK vitrin onayı), `/admin/rewards`, `/admin/social` erişilebilir ve hatasız.

---

## ✅ Faz 7 — Lansman Sonrası Hızlı Büyüme Hamleleri (İlk 48 Saat & ~15 Aralık)
- [ ] **Google Search Console:** `sitemap.xml` yeniden gönder + 3–5 örnek zenginleştirilmiş mekan sayfası için *"Dizine eklenmesini iste"* tıkla (1.373 bekleyen sayfanın taranmasını hızlandırır).
- [ ] **Android Deep Link (`/.well-known/assetlinks.json`):** Play Console → *Kurulum → Uygulama imzalama* ekranından SHA-256 parmak izini al ve `public/.well-known/assetlinks.json` ekle (WhatsApp linkleri doğrudan Android uygulamasını açsın).
- [ ] **Sosyal Biyografi Linkleri:** `@alltripx` YouTube / X / Facebook / Instagram biyografilerine Google Play indirme bilgisini ekle.
- [ ] **Apple App Store (~15 Aralık 2026 Sonrası):**
  1. Apple ID kurtarma açıldığında Xcode Cloud (Xcode 26) ile App Store'a gönder.
  2. Apple onaylandığında Cloud Run'da yalnızca `NEXT_PUBLIC_IOS_APP_STORE_URL="https://apps.apple.com/app/id..."` değişkenini gir → sitedeki tüm iOS butonları & Smart App Banner anında aktifleşir!
  3. Apple Team ID ile `public/.well-known/apple-app-site-association` ekle (iOS Universal Links).

