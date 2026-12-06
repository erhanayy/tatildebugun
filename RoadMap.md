# AllTripX (TatildeBugün) — Ürün ve Geliştirme Yol Haritası (RoadMap.md)

**Son Güncelleme:** 2026-12-06  
Bu doküman, **AllTripX** platformunun tamamlanan temel fazlarını, yaklaşan mağaza/gelir kilometre taşlarını ve **[Swot.md](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/Swot.md)** rakip analizinden çıkarılan yüksek getirili fırsat maddelerini içerir.

---

## 📌 Temel İlkeler ve Yaklaşım
1. **Mobil-First & Sıfır Yatay Kaydırma (Kural 13):** Tüm yeni arayüzler mobilde (360px–430px) kusursuz dikey akışta çalışır.
2. **Sıfır PII & Gizlilik Önceliği (Kural 11):** Fotoğraflar cihazda yerel çözümlenir; public sayfalarda, loglarda ve paylaşım kartlarında kişisel veri sızdırılmaz.
3. **Kişisel Marka Bağımsız, Sistemik Büyüme:** Google SEO (5.158+ sayfa) + ürün içi viral paylaşım kartları + 2027'de anonim `@alltripx` marka kanallarıyla sürdürülebilir büyüme.

---

## 🗺️ Güncel Faz Akışı

```mermaid
graph TD
    A["Faz 1-3: Görsel Mekanlar + Akıllı Rotalar + EXIF GPS ✅"] --> B["Faz 4-5: Canlı Check-in + SEO 169 Şehir + Partner Faz 1.5 ✅"]
    B --> C["Faz 6: Google Play Production (~8 Ara) & App Store v1.0.0 ⏳"]
    C --> D["Faz 7: v2.13.0 Ödül Cüzdanı (🟡→🟢) + QR Hikaye Kartı Canlıya 🚀"]
    D --> E["Faz 8: SWOT Fırsatları (Yeme-İçme, 👍/👎 Oy, Grup Oylama, SEO Zenginleştirme)"]
    E --> F["Faz 9 (2027): AdSense + AllTripX PRO + 3D Video + Photobook + @alltripx"]
```

---

## ✅ TAMAMLANAN FAZLAR (Canlıda veya `feature/v2.13` Dalında Hazır)

### 1. Mekan Kartlarına Kapak Fotoğrafı & Lightbox (Wikimedia Commons) — ✅ Tamamlandı
- [x] `fetchWikipediaImage` ([lib/wiki-image.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/wiki-image.ts)) ile **4.377+ fotoğraflı mekan** ve Lightbox modalı canlıda.

### 2. Şehir Bazlı 1–5 Günlük Akıllı Yürüyüş Rotaları (DB-First Caching) — ✅ Tamamlandı
- [x] `city_itineraries` DB-öncelikli rota motoru ([lib/actions/itineraries.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/actions/itineraries.ts)), 15k–20k adım kümelemesi ve durak check-in entegrasyonu canlıda.

### 3. Fotoğraf Tabanlı Kayıpsız EXIF GPS Eşleme (Web + iOS/Android Native) — ✅ Tamamlandı
- [x] İstemci tarafı `exifreader`/`exifr` ([lib/photo-matcher.ts](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/lib/photo-matcher.ts)) + iOS `PhotoGpsPlugin.swift` + Android `PhotoGpsPlugin.java` (`versionCode 4`, Samsung Galeri uyumlu).

### 4. Canlı Şehir GPS Check-in (+100 P) & Puan Motoru — ✅ Tamamlandı
- [x] Çarpansız düz **+100 Puan**, Master Şehir 0 P, ±10 gün koruması, Keşfet (`/feed`) otomatik paylaşım rozeti ve 213 ülke / ~148.000 offline şehir çözümleyici canlıda.

### 5. Küresel SEO Motoru (169 Şehir · 5.174 Mekan · 5.158 Sitemap URL) & `/u/@username` — ✅ Tamamlandı
- [x] Türkiye'nin tüm 81 ili + ~70 dünya şehri üyeliksiz SSR rehberleri, JSON-LD, Esri koyu harita, Google Search Console'da **ilk 5 günde 2.680 indeks & 4.470 gösterim**.

### 6. Gelir Modeli Faz 1 & 1.5 (8 Aktif Seyahat Ortağı) — ✅ Tamamlandı
- [x] `Yesim` (TR BTK-uyumlu + saat dilimi koruması), `Airalo`, `GetYourGuide`, `Aviasales`, `GetRentacar`, `GetTransfer`, `Radical Storage`, `AirHelp` canlıda (`v2.12.1`).

### 7. `v2.13.0` Staging Paketi (`feature/v2.13-rewards-wallet-and-story-cards` — GitHub Yedekli) — ✅ Geliştirildi, Onay Sonrası Canlıya Hazır
- [x] **AllTripX Ödül Cüzdanı (`🟡 Sarı → 🟢 Yeşil`) & Dijital Hediye Çeki (Migros, Trendyol, Amazon.com.tr, Amazon Global):** Yalnızca cashback izinli 5 partner (`Yesim`, `Airalo`, `Aviasales`, `GetRentacar`, `AirHelp`), sıfır-PII `sub_id`, Travelpayouts Sync API, 5 sekmeli `/admin/rewards` konsolu ve parametrik eşikler.
- [x] **4 Modlu & QR'lı Gezgin Hikaye Kartı (`9:16` Story & `1:1` Kare PNG):** `Tümü` / `Yurtdışı` / `Yurtiçi` (TR 81 İl %) / `Ülke Seç` (175 ülke GeoJSON), taranabilir mini QR kod + WhatsApp/X tıklanabilir `opengraph-image` kartları.

---

## ⏳ AKTİF VE YAKLAŞAN KİLOMETRE TAŞLARI

### 8. Mobil Mağaza Lansmanları (`v1.0.0`) — 🔥 En Yüksek Öncelik
- [ ] **8.1. Google Play Store Üretim (Production) Başvurusu (~8 Aralık 2026):**
  - 12/12 kapalı testçinin 14/14. günü dolduğunda `alltripx-v1.0.0-b4-release.aab` (`versionCode 4`) ile başvurunun tamamlanması.
  - `play.google.com → alltripx.com` yüksek otoriteli backlink kazanımı.
- [ ] **8.2. Apple App Store `v1.0.0` Yayını:**
  - Apple ID kurtarma tamamlandığında hazır Xcode Cloud (Xcode 26) kitiyle (`ci_post_clone.sh`) App Store Connect derlemesi ve incelemeye gönderim.

### 9. `v2.13.0` Canlıya Alım & Tam Otomasyon *(Google Play Onayından Hemen Sonra)*
- [ ] **9.1. Local Test Kayıtları Temizliği:** Deneme amaçlı eklenen manuel Sarı/Yeşil ve test çek taleplerinin temizlenmesi.
- [ ] **9.2. Travelpayouts API & Otomatik Cron Kurulumu:** `TRAVELPAYOUTS_API_TOKEN` ve `REWARD_SYNC_CRON_SECRET` Cloud Run tanımları + ücretsiz **Google Cloud Scheduler** (6 saatte bir `/api/cron/sync-rewards`).
- [ ] **9.3. `main` Birleştirme, Uçtan Uca Toptan Test & Cloud Run Deploy (`v2.13.0`):** Yeni `.aab` gerektirmeden tüm Android/iOS kullanıcılarına anında OTA yansıması.

### 10. Google AdSense & Gelir Optimizasyonu (Faz 3) — 📅 1–3 Hafta
- [ ] **10.1. Google AdSense Başvurusu:** İndeks ve günlük organik trafik oturduğunda yalnızca seyahat kategorili, rahatsız etmeyen doğal reklam alanlarının açılması.
- [ ] **10.2. Partner Optimizasyonu:** `Booking.com` onayı gelirse otellerin açılması; Transfer kategorisinde `GetTransfer` yerine cashback izinli alternatifin (`Kiwitaxi` / `Welcome Pickups`) değerlendirilmesi.
- [ ] **10.3. Hediye Çeki Otomasyon API (Faz B):** Hediye çeki talepleri büyüdüğünde **Reloadly** veya **Tango Card (Reward Link Turkey + Global)** API bağlantısıyla sıfır manuel işle anlık dijital kod teslimi.

---

## 🚀 SWOT FIRSATLARINDAN DOĞAN YENİ ÜRÜN FAZLARI ([Swot.md](file:///Users/erhanayyildiz/Desktop/Work/TatildeBugun/Swot.md))

### 11. Yeme-İçme / Kafe Keşfi, Akıllı Etiketler & `"Görmeye Değer 👍 / Değmez 👎"` Oylaması *(Fernia SWOT Fırsatı)*
> **Öncelik:** Yüksek (`v2.14.0`) · **Hedef:** Rakip Fernia'nın en güçlü yanını kapatıp mekan etkileşimini artırmak.
- [ ] **11.1. Hızlı Topluluk Oylaması (`Görmeye Değer 👍` / `Değmez 👎`):** Şehir ve mekan sayfalarında mevcut yıldız puanına ek olarak tek tıkla oy verme ve **"Gezginlerin %94'ü öneriyor"** skoru.
- [ ] **11.2. Akıllı Durum Filtreleri:** Mekanlara ve şehirlere `☔ Yağmurlu Gün`, `🆓 Ücretsiz`, `👨‍👩‍👧 Aile Dostu`, `💎 Gizli Cevher`, `📸 Fotoğraf Noktası` etiketleri ve mobil-first (`flex-wrap`) filtre çubuğu.
- [ ] **11.3. Yeme-İçme & Yerel Kafe Katmanı:** Şehir rehberlerine turistik anıtların yanında topluluk onaylı yerel restoran, kafe ve sokak lezzetleri sekmesi eklenmesi.

### 12. Grup Tatili Mekan & Rota Oylaması *(Fernia + Wanderlog SWOT Fırsatı)*
> **Öncelik:** Orta-Yüksek (`v2.15.0`) · **Hedef:** Mevcut **Rota Radarı** & **Arkadaş Bağlantısı** üzerine sosyal kilit (retention) eklemek.
- [ ] **12.1. Paylaşımlı Grup Rotası:** Bir seyahat rotasına 2+ arkadaş davet etme.
- [ ] **12.2. Mekan Oylama Odası:** Grup üyelerinin gidilecek duraklara `👍 / ❤️ / ❌` oyu vererek ortak gün planını 2 dakikada kesinleştirmesi.

### 13. SEO İçerik Zenginleştirme & 1.373 Bekleyen Sayfayı Dizine Kazandırma *(Search Console + Wanderlog SWOT Fırsatı)*
> **Öncelik:** Orta-Yüksek · **Hedef:** `"Tarandı - şu anda dizine eklenmiş değil"` durumundaki 1.373 sayfayı yeşile çevirmek ve ortalama konumu `36` → ilk `10`'a taşımak.
- [ ] **13.1. Zengin Mekan İçerik Bloğu:** Kısa açıklamalı mekan sayfalarına otomatik **"Yakındaki 5 Mekan (mesafeli) · Tahmini Ziyaret Süresi · En İyi Ziyaret Saati · Harita & Rota Bağlantısı"** eklenmesi (sıfır AI maliyeti, mevcut DB koordinatlarıyla!).
- [ ] **13.2. İç Bağlantı (Internal Linking) Güçlendirmesi:** Şehir sayfaları arası komşu şehir önerileri (*"Roma'ya gidenler Floransa ve Venedik'i de inceledi"*).

### 14. Düşük Pil Tüketimli Mobil Geofencing ("Sarı ➔ Yeşil" Ziyaret Önerisi) *(Polarsteps SWOT Fırsatı)*
> **Öncelik:** Orta (Mobil `v1.1+`) · **Kapsam:** Capacitor iOS & Android
- [ ] **14.1.** Arka planda düşük pil tüketimli mekan yakınlığı tespiti → rahatsız etmeden **Sarı öneri** biriktirme → akşam tek tıkla **"📍 Bugün uğradığın 4 mekanı onayla"** kartı.

### 15. 2027 Büyüme, AllTripX PRO (`v1.1.0+`) & Anonim Marka Lansmanı *(Polarsteps + Strategy.md)*
> **Hedef Dönem:** 2027 (Mobil mağaza onayları ve organik indeks oturduktan sonra)
- [ ] **15.1. AllTripX PRO Abonelik (RevenueCat + Web):** Reklamsız deneyim, sınırsız akıllı AI rota, özel harita temaları, çevrimdışı (Offline) harita.
- [ ] **15.2. 3D Video Rota Animasyonu (Reels / TikTok / Story):** Gezilen rotayı hareketli uçak/araç animasyonuyla dışa aktarma.
- [ ] **15.3. Baskılı Seyahat Albümü (Print-on-Demand Photobook):** Yıl sonu sert kapaklı kişiselleştirilmiş seyahat kitabı.
- [ ] **15.4. Anonim `@alltripx` Sosyal Kanallar & Mikro-Influencer Biyo Elçi Programı:** Kişisel hesapları hiç kullanmadan markanın kendi hesaplarıyla büyüme + 3K–25K mikro seyahat hesaplarına ücretsiz PRO + `/u/@isim` canlı harita biyo aracı.
- [ ] **15.5. (İleri Faz) Gemini Vision AI Görsel Mekan Tanıma:** GPS verisi olmayan fotoğraflardan tarihi yapıyı görselden tanıma.

---

## 📊 Master İlerleme Tablosu

| Faz | Modül / Hedef | Durum |
| :---: | :--- | :--- |
| **1–6** | Fotoğraflı Mekanlar · Akıllı Rotalar · Native PhotoGps · Check-in +100 P · SEO 5.158 URL · 8 Gelir Ortağı | ✅ **Canlıda (`v2.12.1`)** |
| **7** | Ödül Cüzdanı (🟡→🟢 + Hediye Çeki) · 5 Sekmeli Admin · 4 Modlu & QR'lı Hikaye Kartı + OG | ✅ **Hazır (`feature/v2.13` yedekli)** |
| **8** | Google Play Production (~8 Ara) & Apple App Store `v1.0.0` | ⏳ **Sırada (~2 gün)** |
| **9** | Travelpayouts API + 6 Saatlik Cron + `v2.13.0` Canlıya Alım | 📝 **Play Onayı Sonrası** |
| **10** | Google AdSense (Faz 3) · Partner Optimizasyonu · Otomatik Çek API (Faz B) | 📝 **Planlandı** |
| **11** | SWOT Fırsatı: Yeme-İçme/Kafe · `"Görmeye Değer 👍/👎"` · Akıllı Etiketler | 📝 **Planlandı (`v2.14.0`)** |
| **12** | SWOT Fırsatı: Grup Tatili Mekan & Rota Oylaması | 📝 **Planlandı (`v2.15.0`)** |
| **13** | SWOT Fırsatı: SEO Mekan Zenginleştirme (1.373 sayfa) & İç Bağlantı | 📝 **Planlandı** |
| **14–15** | Geofencing · AllTripX PRO · 3D Rota Videosu · Photobook · 2027 `@alltripx` Lansmanı | 📅 **2027 Fazı** |
