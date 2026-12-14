# AllTripX (TatildeBugün) — Yol Haritası (RoadMap.md)

**Son Güncelleme:** 2026-12-09  
Bu doküman iki ana başlık altında yönetilir:
1. **Uygulama Özellikleri** (Teknik mimari, ürün modülleri, mağaza yayınları ve SWOT ürün fırsatları)
2. **İş Geliştirme** (Stratejik ortaklıklar, Prontotour B2B/Affiliate, sosyal medya kanalları, gelir & büyüme hamleleri)

Referans rakip analizi: **[Swot.md](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/Swot.md)**

---

## 📌 Temel İlkeler
1. **Mobil-First & Sıfır Yatay Kaydırma (Kural 13):** Tüm yeni arayüzler mobilde (360px–430px) kusursuz dikey akışta çalışır.
2. **Sıfır PII & Gizlilik Önceliği (Kural 11):** Fotoğraflar cihazda yerel çözümlenir; public sayfalarda, loglarda ve paylaşım kartlarında kişisel veri sızdırılmaz.
3. **Kişisel Marka Bağımsız, Sistemik Büyüme:** Google SEO (5.158+ sayfa) + ürün içi QR Hikaye Kartları + anonim `@alltripx` marka kanalları + B2B tur operatörü iş birlikleri.

---

# 1. Uygulama Özellikleri

```mermaid
graph TD
    A["Faz 1-6: Fotoğraflı Mekan + Rota + EXIF GPS + Check-in + SEO + 8 Partner ✅"] --> B["Faz 7: v2.13.0 Ödül Cüzdanı (🟡→🟢) + 4 Modlu QR Hikaye Kartı ✅ (Yedekli)"]
    B --> C["Faz 8: Google Play Production (~8 Ara) & App Store v1.0.0 ⏳"]
    C --> D["Faz 9: v2.13.0 Canlıya Alım + 6 Saatlik Travelpayouts Cron 🚀"]
    D --> E["Faz 10-12: Yeme-İçme/Kafe + 👍/👎 Oy + Grup Oylaması + SEO 1.373 Sayfa"]
    E --> F["Faz 13-14 (2027): Geofencing + AllTripX PRO + 3D Video + Photobook"]
```

## ✅ Tamamlanan Uygulama Özellikleri

### 1.1. Mekan Kartlarına Kapak Fotoğrafı & Lightbox (Wikimedia Commons) — ✅ Canlıda
- [x] `fetchWikipediaImage` ([lib/wiki-image.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/wiki-image.ts)) ile **4.377+ fotoğraflı mekan** ve Lightbox modalı.

### 1.2. Şehir Bazlı 1–5 Günlük Akıllı Yürüyüş Rotaları (DB-First Caching) — ✅ Canlıda
- [x] `city_itineraries` DB-öncelikli rota motoru ([lib/actions/itineraries.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/actions/itineraries.ts)), 15k–20k adım kümelemesi ve durak check-in entegrasyonu.

### 1.3. Fotoğraf Tabanlı Kayıpsız EXIF GPS Eşleme (Web + iOS/Android Native) — ✅ Canlıda
- [x] İstemci tarafı `exifreader`/`exifr` ([lib/photo-matcher.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/photo-matcher.ts)) + iOS `PhotoGpsPlugin.swift` + Android `PhotoGpsPlugin.java` (`versionCode 4`, Samsung Galeri uyumlu).

### 1.4. Canlı Şehir GPS Check-in (+100 P) & Puan Motoru — ✅ Canlıda
- [x] Çarpansız düz **+100 Puan**, Master Şehir 0 P, ±10 gün koruması, Keşfet (`/feed`) otomatik paylaşım rozeti ve 213 ülke / ~148.000 offline şehir çözümleyici.

### 1.5. Küresel SEO Motoru (169 Şehir · 5.174 Mekan · 5.158 Sitemap URL) & `/u/@username` — ✅ Canlıda
- [x] Türkiye'nin tüm 81 ili + ~70 dünya şehri üyeliksiz SSR rehberleri, JSON-LD, Esri koyu harita, Google Search Console'da **ilk 5 günde 2.680 indeks & 4.470 gösterim**.

### 1.6. Gelir Altyapısı Faz 1 & 1.5 (8 Aktif Seyahat Ortağı) — ✅ Canlıda (`v2.12.1`)
- [x] `Yesim` (TR BTK-uyumlu + saat dilimi koruması), `Airalo`, `GetYourGuide`, `Aviasales`, `GetRentacar`, `GetTransfer`, `Radical Storage`, `AirHelp` + ana sayfa şehir kartı ikon/tooltip şeridi.

### 1.7. `v2.13.0` Staging Paketi (`feature/v2.13-rewards-wallet-and-story-cards` — GitHub Yedekli) — ✅ Hazır
- [x] **AllTripX Ödül Cüzdanı (`🟡 Sarı → 🟢 Yeşil`) & Dijital Hediye Çeki (Migros, Trendyol, Amazon.com.tr, Amazon Global):** Yalnızca cashback izinli 5 partner (`Yesim`, `Airalo`, `Aviasales`, `GetRentacar`, `AirHelp`), sıfır-PII `sub_id`, Travelpayouts Sync API, 5 sekmeli `/admin/rewards` konsolu ve parametrik eşikler.
- [x] **4 Modlu & QR'lı Gezgin Hikaye Kartı (`9:16` Story & `1:1` Kare PNG):** `Tümü` / `Yurtdışı` / `Yurtiçi` (TR 81 İl %) / `Ülke Seç` (175 ülke GeoJSON), taranabilir mini QR kod + WhatsApp/X tıklanabilir `opengraph-image` kartları.

---

## ⏳ Sıradaki Uygulama Özellikleri & Mağaza Yayınları

### 1.8. Mobil Mağaza Lansmanları (`v1.0.0`) — 🔥 En Yüksek Öncelik
- [x] **Google Play Store Üretim Erişimi Onayı (2026-12-09 — ONAYLANDI! ✅):** 24 saatten kısa sürede ilk seferde Üretim Erişimi alındı!
- [ ] **Google Play Üretim Yayını (`alltripx-v1.0.0-b4-release.aab` — 2026-12-09 20:28 İncelemeye Gönderildi ⏳):** `versionCode 4` (Samsung Galeri 3 katmanlı EXIF GPS okuyuculu) tüm ülkeler için Üretim kanalına yüklendi ve mağaza incelemesine gönderildi (`play.google.com/store/apps/details?id=com.alltripx.app`).
- [x] **Apple App Store `v1.0.0` İncelemeye Gönderildi (2026-12-10 00:18 — `1 Item Submitted` ⏳):** Apple Developer üyeliği 7 dakikada onaylandı, Xcode Cloud (`Xcode 27.2`, iOS `15.0` hedefi, Build 3 `✅ 0 hata`) ile derlenip 174 ülke (Çin hariç), `13+` yaş derecelendirmesi, `App Privacy` yayınlı ve `review@alltripx.com` demo hesabıyla Apple App Review'a gönderildi (`Apple App ID: 6845211644`, ~48 saat içinde sonuç bekleniyor).

### 1.9. `v2.13.0` Canlıya Alım & Otomasyon *(Google Play Onayından Hemen Sonra)*
- [ ] Local test amaçlı eklenen manuel Sarı/Yeşil ve test çek taleplerinin temizlenmesi.
- [ ] `TRAVELPAYOUTS_API_TOKEN` & `REWARD_SYNC_CRON_SECRET` Cloud Run tanımları + ücretsiz **Google Cloud Scheduler** (6 saatte bir `/api/cron/sync-rewards`).
- [ ] `main` birleştirme, Pre-Deploy Quality Gate ve Cloud Run `v2.13.0` deploy (yeni `.aab` gerektirmeden anında Web OTA).

### 1.10. Yeme-İçme / Kafe Keşfi, Akıllı Etiketler & `"Görmeye Değer 👍 / Değmez 👎"` Oylaması *(SWOT — `v2.14.0`)*
- [ ] Mekan sayfalarına tek tık **`Görmeye Değer 👍` / `Değmez 👎`** topluluk oyu ve **"Gezginlerin %94'ü öneriyor"** skoru.
- [ ] Akıllı durum filtre etiketleri: `☔ Yağmurlu Gün`, `🆓 Ücretsiz`, `👨‍👩‍👧 Aile Dostu`, `💎 Gizli Cevher`, `📸 Fotoğraf Noktası` (mobil-first `flex-wrap`).
- [ ] Şehir rehberlerine turistik anıtların yanında topluluk onaylı **Yerel Restoran, Kafe ve Sokak Lezzeti** sekmesi.

### 1.11. Grup Tatili Mekan & Rota Oylaması *(SWOT — `v2.15.0`)*
- [ ] Mevcut **Rota Radarı** & **Arkadaş Sistemi** üzerine 2+ arkadaşla paylaşımlı grup rotası.
- [ ] Grup üyelerinin gidilecek duraklara `👍 / ❤️ / ❌` oyu vererek ortak gün planını 2 dakikada kesinleştirmesi.

### 1.12. SEO İçerik Zenginleştirme (1.373 Bekleyen Sayfa) *(SWOT / Search Console)* — ✅ Hazır (`feature/v2.13-social-showcase`)
- [x] `"Tarandı - şu anda dizine eklenmiş değil"` durumundaki 1.373 mekan sayfasına sıfır AI maliyetle mevcut DB koordinatlarından **"Ziyaret Özeti (Tahmini Süre · En İyi Saat · En Yakın Durak Yürüyüş Dakikası · GPS) · Akıllı Rota Eşleşmesi · 4 Benzersiz SSS (`FAQPage` JSON-LD) · Benzersiz Meta Description"** bloğu eklendi ([lib/seo/place-enrichment.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/seo/place-enrichment.ts)).
- [x] Şehir ve mekan sayfalarına coğrafi mesafeli **6 komşu şehir iç bağlantısı** (`nearbyCities`, örn. Roma → Napoli, Floransa, Bologna, Venedik, Milano, Split) eklendi.

### 1.13. Düşük Pil Tüketimli Mobil Geofencing ("Sarı ➔ Yeşil" Ziyaret Önerisi) *(Mobil `v1.1+`)*
- [ ] Capacitor iOS/Android arka plan mekan yakınlığı tespiti → akşam tek tıkla **"📍 Bugün uğradığın 4 mekanı onayla"** kartı.

### 1.14. 2027 İleri Ürün Paketi: AllTripX PRO, 3D Video, Photobook & Gemini Vision
- [ ] **AllTripX PRO Abonelik (RevenueCat + Web):** Reklamsız deneyim, sınırsız akıllı AI rota, özel harita temaları, çevrimdışı (Offline) harita.
- [ ] **3D Video Rota Animasyonu:** Instagram Reels / TikTok için otomatik hareketli uçak/rota videosu.
- [ ] **Baskılı Seyahat Albümü (Print-on-Demand Photobook):** Yıl sonu harita + fotoğraflardan sert kapaklı kitap.
- [ ] **Gemini Vision AI Görsel Mekan Tanıma:** GPS verisi olmayan fotoğraflardan tarihi yapıyı tanıma.

---

# 2. İş Geliştirme

Bu bölüm; ortaklıklar, tur operatörü anlaşmaları, sosyal medya marka varlığı, reklam/gelir optimizasyonu ve kullanıcı kazanım kanallarını kapsar.

### 2.1. Prontotour Stratejik İş Birliği & Pilot Görüşmesi — 🎯 Hedef: Google Play + `v2.13.0` Canlıya Geçtikten 1–2 Hafta Sonra
> **Stratejik Kural:** İlk masaya *"yatırım/hisse arıyorum"* diye değil, **canlı ve indirilebilir ürün + Prontotour'a doğrudan değer üreten 3 somut iş birliği modeli** ile oturmak. Yatırım/ortaklık masada karşı taraftan gelirse yüksek pazarlık gücüyle değerlendirmek.
- [ ] **Hazırlık (Ön Koşul):** Google Play yayını + `v2.13.0` (Ödül Cüzdanı & QR Hikaye Kartı) canlıda olmalı; görüşme öncesi 1 sayfalık kısa **Prontotour İş Birliği Özeti** hazırlanmalı.
- [ ] **Teklif A — Paket Tur Affiliate Partnerliği:** AllTripX'in 169 şehir rehberine (İtalya, Paris, Balkanlar, Avrupa vb.) **"Prontotour ile Paket Turları Gör"** partner entegrasyonu → satış başı komisyon + kullanıcıya 🟡→🟢 Ödül Cüzdanı puanı.
- [ ] **Teklif B — Tur Yolcularına Ücretsiz Dijital Gezi Pasaportu (Sıfır Maliyetli Büyüme):** Prontotour ile tura çıkan yolculara tur öncesi SMS/E-posta ile *"Gezdiğin yerleri haritana işle, fotoğraflarını eşle, kartını paylaş"* AllTripX daveti → ayda binlerce gerçek gezgin kazanımı.
- [ ] **Teklif C — Yıl Sonu Gezgin Ligi Büyük Ödül Sponsorluğu:** Sezon 1.'sine **"Prontotour'dan Çift Kişilik Avrupa Turu"** ödülü (düşük maliyet, yüksek marka PR'ı ve viral etkileşim).

### 2.2. Sosyal Medya Marka Koruması & Anonim (`@alltripx`) Kanallar — ✅ 4/5 Kanal Kilitlendi
- [x] **Faz A — İsim Hakkı Rezervasyonu (2026-12-06 — Tamamlandı!):** Tüm ana platformlarda birebir **`alltripx`** marka adı `hello@alltripx.com` (ImprovMX yönlendirmeli) ile kilitlendi ve rehber/kişi önerileri kapatıldı:
  - ✅ **Instagram:** `https://www.instagram.com/alltripx`
  - ✅ **YouTube:** `https://www.youtube.com/@alltripx`
  - ✅ **Facebook:** `https://www.facebook.com/alltripx`
  - ✅ **X (Twitter):** `https://x.com/alltripx`
- [x] **Faz A.2 — Uygulama İçi `@alltripx` Linkleri, Google `sameAs` SEO & Sosyal Vitrin Onayı (`feature/v2.13-social-showcase`):** Ana sayfa/rehber/Pasaport resmi kanal barı, `Organization JSON-LD sameAs`, *"Kartımı `@alltripx`'te Paylaşabilirsin"* KVKK açık rıza formu, `/admin/social` (1 tık PNG + hazır TR/EN metin + bildirim) ve Ana Sayfa *"Haftanın Öne Çıkan Gezginleri"* vitrini.
- [ ] **Faz A.3 — TikTok (`@alltripx`):** Alternatif hat ile tek seferlik SMS onayı.
- [ ] **Faz B — Anonim (Faceless) Kısa Video Akışı (Google Play Yayınıyla):** Yüz göstermeden uygulama ekran kayıtlarıyla haftada 2–3 kısa dikey video (Reels + TikTok + YouTube Shorts çapraz paylaşım): *"81 ilin kaçını gezdin?"*, *"Roma 2 günlük 18k adım yürüyüş rotası"*, *"Galerindeki fotoğraflardan 10 saniyede dünya haritanı çıkar"*.
- [ ] **Faz C — Gezgin Toplulukları:** Facebook seyahat gruplarında organik rehber/harita paylaşımları ve 2027'de Meta Business büyüme kampanyaları.

### 2.3. Gelir & Partner Optimizasyonu
- [ ] **Google AdSense Başvurusu (Faz 3 — 1–3 Hafta):** Google Search Console indeksi ve günlük organik trafik olgunlaştığında yalnızca seyahat kategorili, rahatsız etmeyen reklam alanlarının açılması.
- [ ] **Yeni Seyahat Partnerleri:** `Booking.com` onayı gelirse otellerin açılması; Transfer kategorisinde `GetTransfer` yerine cashback izinli alternatifin (`Kiwitaxi` / `Welcome Pickups`) değerlendirilmesi; yerli tur operatörleri (Prontotour sonrası ETS, Jolly, Setur vb.).
- [ ] **Hediye Çeki Otomasyon API (Faz B):** Hediye çeki talepleri büyüdüğünde **Reloadly** veya **Tango Card (Reward Link Turkey + Global)** API entegrasyonuyla sıfır manuel işlemle anlık kod teslimi.

### 2.4. Mikro-Influencer Biyo Elçi Programı & 2027 Ölçekleme
- [ ] **Mikro-Influencer Programı:** 3K–25K takipçili seyahat içerik üreticilerine ücretsiz PRO + biyografilerine koyabilecekleri canlı `/u/@isim` interaktif dünya haritası aracı.
- [ ] **Kurumsal / Turizm Sponsorlukları:** Havayolu, eSIM, seyahat sigortası ve tur operatörü markalarıyla sezonluk Gezgin Ligi ödül sponsorlukları.

### 2.5. Ekip Genişletme, Güvenli Yetkilendirme & Ortak Takip Panosu ([NewEmployee.md](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/NewEmployee.md)) — 🔥 Aktif
- [x] **Onboarding & Yetki Matrisi (`NewEmployee.md`):** GitHub, GCP, Google Search Console, Looker Studio, Google Play, App Store Connect, GoDaddy (Delegate Access), ImprovMX, Resend, Travelpayouts, GetYourGuide, AllTripX `/admin` ve tüm `@alltripx` sosyal kanalları için şifre sızdırmadan yetkilendirme rehberi hazırlandı.
- [ ] **Ekip Üyesi Yetkilendirme (Aile / Ortak):** GitHub Collaborator, Search Console, GCP (`Viewer`), YouTube Studio, Facebook Sayfa ve AllTripX `admin` yetkilerinin tanımlanması + paylaşımlı parola kasası (Apple Parolalar / Bitwarden) kurulumu.
- [ ] **Looker Studio (Google Data Studio) Canlı Pano:** Search Console + trafik + büyüme metriklerini tek ekranda izleyen paylaşılabilir canlı yönetim raporunun kurulması.

### 2.6. Organik Büyüme & Viral Kullanıcı Kazanımı (0 → İlk 1.000 Yabancı Kullanıcı Backlog’u) — 🔥 Aktif
- [x] **1. Üyeliksiz “20 Saniyede Haritanı Çıkar & Paylaş” Viral Aracı (`/haritam` & `/map-maker`):** Kayıt olmadan Türkiye 81 İl (7 bölge) ve Dünya 175+ Ülke (6 kıta) interaktif SVG haritası, 6 kademeli rütbe, 1080×1920 Story & 1080×1080 Kare PNG indirme, QR kodlu viral döngü ve `/register` dönüştürme köprüsü.
- [ ] **2. Hazır Seyahat Toplulukları Lansmanı (⏳ Mağaza Onayları Sonrası):** Facebook Türkiye Gezi Grupları (*Interrail Türkiye, Çok Gezenler Kulübü, Gezginler*), Reddit (`r/TravelMaps`, `r/SideProject`, `r/solotravel`, `r/iosapps`, `r/androidapps`), Ekşi Sözlük ve **Product Hunt / Show HN** lansman paketi.
- [ ] **3. SEO (`v2.13`) Canlıya Alım + İlk 10 Dış Backlink Hamlesi (⏳ Mağaza Onayları Sonrası):** Google Play & App Store mağaza linkleri + Product Hunt, AlternativeTo, Reddit, IndieHackers, Medium/Substack rehber yazıları ile domain otoritesi ve organik Google trafiği hızlandırma.
- [ ] **4. 500 TL Mikro Gerçeklik Reklam Testi (⏳ Mağaza Onayları Sonrası, Opsiyonel):** Animasyon yerine gerçek elde telefonla 10 saniyede Türkiye haritası boyama videosu ile 3 günlük Meta/Google App maliyet testi (CPI ölçümü).

---

## 📊 Master Özet Tablosu

| Kategori | Madde | Durum |
| :--- | :--- | :--- |
| **1. Uygulama Özellikleri** | Faz 1.1–1.6: Fotoğraflı Mekan · Akıllı Rota · Native EXIF GPS · Check-in · SEO 5.158 URL · 8 Partner | ✅ **Canlıda (`v2.12.1`)** |
| **1. Uygulama Özellikleri** | Faz 1.7: Ödül Cüzdanı (🟡→🟢 + Hediye Çeki) · 5 Sekmeli Admin · 4 Modlu & QR'lı Hikaye Kartı | ✅ **Hazır (`feature/v2.13`)** |
| **1. Uygulama Özellikleri** | Faz 1.8–1.9: Google Play (⏳ İncelemede, 8 Ara) · App Store (~15 Ara) · `v2.13.0` Canlıya Alım | ⏳ **Onay Bekleniyor** |
| **1. Uygulama Özellikleri** | Faz 1.10–1.12: Yeme-İçme/Kafe · `👍/👎` Oy · Grup Oylaması · SEO 1.373 Sayfa | 📝 **Planlandı (`v2.14+`)** |
| **1. Uygulama Özellikleri** | Faz 1.13–1.14: Geofencing · AllTripX PRO · 3D Video · Photobook · Gemini Vision | 📅 **2027 Fazı** |
| **2. İş Geliştirme** | Faz 2.2: `@alltripx` Sosyal Medya Marka Koruması (IG, YT, FB, X ✅ · TikTok ⏳) | ✅ **4/5 Kilitlendi** |
| **2. İş Geliştirme** | Faz 2.1: **Prontotour Stratejik İş Birliği** (Affiliate + Tur Yolcusu + Lig Sponsorluğu) | 🎯 **Play + `v2.13` Sonrası** |
| **2. İş Geliştirme** | Faz 2.3–2.4: AdSense · Yeni Partnerler · Hediye Çeki API · Mikro-Influencer Elçiler | 📝 **Planlandı** |
| **2. İş Geliştirme** | Faz 2.5: Ekip Yetkilendirme (`NewEmployee.md`) & Looker Studio Canlı Pano | 🔥 **Aktif** |
| **2. İş Geliştirme** | Faz 2.6: Organik Büyüme & Viral Kazanım (1: `/haritam` ✅ · 2–4: Topluluklar, Backlink, 500 TL Test ⏳) | 🔥 **Aktif** |
