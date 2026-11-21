# TatildeBugun - Dağıtım ve Canlıya Çıkış Rehberi (Deployment.md)

Bu dokümanda projenin derleme (build), yayınlama (release), altyapı dağıtım (deployment) ve canlı ortam (production/staging) süreçleri yer alır.

---

## 1. Temel Dağıtım Kuralı
> [!IMPORTANT]
> **DAĞITIM (DEPLOYMENT) KURALI:**
> Canlı ortama (Production) veya ara ortamlara (Staging/Test) dağıtım **KESİNLİKLE otomatik olarak yapılmayacaktır**.
> Tüm dağıtım ve bulut altyapı güncellemeleri yalnızca kullanıcının **açık komutu ve onayı** ile yürütülecektir.

---

## 2. Altyapı ve Dağıtım Ortamı
- **Bulut Sağlayıcı:** Google Cloud Platform (GCP)
- **GCP Projesi:** `dernektebugun-492221`
- **Cloud Run Servisi:** `tatilde-bugun`
- **Bölge (Region):** `europe-west1`
- **Canlı Özel Alan Adı (Custom Domain):** `tatilde.bugunai.com`
- **DNS Eşlemesi (Domain Mapping):** `tatilde` ➔ `ghs.googlehosted.com.` (CNAME kaydı)
- **Veritabanı (Cloud SQL):** `Dernek-db-v2` (`34.38.207.47:5432`), PostgreSQL `tatilde-bugun`
- **E-posta Altyapısı:** Resend (`admin@bugunai.com`)

---

## 3. Dağıtım Öncesi Kontrol Listesi (Pre-Deployment Checklist)
1. [x] **Kalite Kapısı (Pre-Deploy Quality Gate):** `npx tsc --noEmit` 0 hata; `npm run build` 13.7s ile 0 hata (Tamamlandı).
2. [x] **Güvenlik Taraması:** `Security.md` ve `Access.md` kurallarına uygunluk, sıfır PII loglama (Tamamlandı).
3. [x] **Konfigürasyon & .env.example:** Canlı URL'ler (`https://tatilde.bugunai.com`) şablonlandı.
4. [x] **Veritabanı Migrasyonları & Rollback:** `places_of_interest` ve `trip_place_visits` canlı Cloud SQL'e uygulandı; `rollback_places_and_visits.sql` hazırlandı.
5. [x] **Kullanıcı Onayı:** Kullanıcının açık talebi (*"tatilde.bugunai.com adresinden çalışır hale getirelim"*) alındı.

---

## 4. Dağıtım Komutları ve Süreç Adımları

### 1. Cloud Run Dağıtımı (europe-west1):
```bash
gcloud run deploy tatilde-bugun \
  --source . \
  --project dernektebugun-492221 \
  --region europe-west1 \
  --allow-unauthenticated \
  --set-env-vars="LIVE_ENV=true,NEXTAUTH_URL=https://tatilde.bugunai.com,NEXT_PUBLIC_APP_URL=https://tatilde.bugunai.com,NEXT_PUBLIC_APP_NAME=TatildeBugün,EMAIL_SENDER=admin@bugunai.com,DATABASE_URL=postgresql://postgres:...@34.38.207.47:5432/tatilde-bugun,AUTH_SECRET=...,RESEND_API_KEY=..."
```

### 2. Alan Adı Eşlemesi (Custom Domain Mapping):
```bash
gcloud beta run domain-mappings create \
  --service tatilde-bugun \
  --domain tatilde.bugunai.com \
  --project dernektebugun-492221 \
  --region europe-west1
```

### 3. DNS CNAME Kaydı:
DNS yönetim panelinde (Cloudflare / Registrar) şu kayıt açılır:
- **Tür:** `CNAME`
- **Ad (Name):** `tatilde`
- **Hedef (Content):** `ghs.googlehosted.com.`

---

## 5. Dağıtım Günlüğü (Deployment History)

| Sürüm | Tarih | Ortam | Değişiklik Özeti | Durum |
| :--- | :--- | :--- | :--- | :--- |
| v2.8.1 | 2026-11-21 | Production (`alltripx.com` — Web + iOS/Android Anlık Yansıma) | Kullanıcının iPhone 16 Pro simülatör testi geri bildirimiyle: 1) **Tek Satırlık Kompakt Mobil Üst Bar:** Üstteki taşan 2. satır ve mükerrer `Profile & Settings` sekmesi kaldırıldı; sağ üstteki **EA / Profil Fotoğrafı** doğrudan `/profile` ekranını açacak şekilde tekilleştirildi, mobilde `[🌴 AllTripX]` + `[🪙 Puan] [TR/EN] [💬] [🔔] [EA]` 360px–430px tüm ekranlara sıfır taşmayla sığdırıldı, 2) **Native Sabit Alt Sekme Çubuğu (`Fixed Bottom Tab Bar`):** Ekranın altına iPhone Home Indicator uyumlu 5 eşit sütunlu (`grid-cols-5`) alt menü (`Harita/Map · Keşfet/Explore · Radar · Tatilde/Vacation · Pasaport/Passport`) ve mobil Profil'e `Çıkış Yap` eklendi, 3) **Mobil Harita & Dashboard Optimizasyonu:** Tek kompakt başlık, genişletilmiş harita (`calc(100svh - 185px)`), birleştirilmiş `🌍 0 · 📍 0` mini istatistik hapı ve kompakt `Rotalar / Geziler / Katman` + sağ alt butonları. Kalite kapısı: `tsc` 0 hata, `next build` 18/18 başarılı. | Canlıda & Aktif (`tatilde-bugun-00032-8kj`) |
| v2.8.0 | 2026-11-21 | Production (`alltripx.com`) + iOS & Android (`v1.0.0` Build `1`) | Kullanıcının açık komutuyla: 1) **Apple App Store & Google Play Zorunlu Uyumlulukları:** Herkese açık (girişsiz) TR/EN `/privacy`, `/terms`, `/support` ve `/delete-account` sayfaları + ana sayfa footer linkleri, `/profile` içine parola + `SİL`/`DELETE` çift onaylı kalıcı hesap silme (`deleteMyAccountAction`), `/feed` `⋮` menüsüne `content_reports` (geri alınabilir SQL migrasyonu) ile **"İçeriği Bildir / Report Content"** + anında gizleme akışı, `/rewards` ekranına Apple Inc. & Google LLC sponsorsuzluk yasal şerhi, 2) **Capacitor 7 Hybrid Native Container (`com.alltripx.app`):** Gelecek web güncellemelerinde mağaza derlemesi gerektirmemesi için 10 yerel eklenti (`app`, `camera`, `geolocation`, `haptics`, `local-notifications`, `network`, `push-notifications`, `share`, `splash-screen`, `status-bar`), Apple/Google uyumlu `Info.plist` & `AndroidManifest.xml` izinleri (canlı konum, bildirim, kamera/foto/video, Photo Picker uyumu), iOS Safe Area (`viewport-fit=cover`), çevrimdışı kabuk (`mobile-shell/`), 1024×1024 ikon ve 2732×2732 splash varlıkları. Kalite kapısı: `tsc` 0 hata, `30/30` mağaza uyumluluk testi, `56/56` puan testi, `13/13` dil testi, `next build` 18/18, **Xcode 16.2 iOS Build SUCCEEDED** (iPhone 16 Pro Simülatörde başlatıldı) ve **Gradle JDK 21 / SDK 35 Android Build SUCCESSFUL** (`Medium_Phone_API_36.1` emülatöründe başlatıldı). | Canlıda & Aktif (`tatilde-bugun-00031-pmq`) |
| v2.7.1 | 2026-11-20 | Production (`alltripx.com`) | Kullanıcının açık komutuyla: 1) **Tatildeyim Görülen Yer Puanlaması (+2 P / -2 P):** Eski `checkin_pin` (+200 P, iadesiz) davranışı kaldırılarak kanonik anahtar (`place_visit:${tripId}:${placeId}`) ve net-bakiye korumasıyla her görülen yer eklemeye **+2 P**, çıkarmaya **-2 P** iade getirildi (`togglePlaceVisit`, `setPlaceRating`, `createCustomPlace`, `batchRecordPlaceVisits`, `deleteTrip`), 2) **Yıla Başlangıç Puanı (%20) & Kural Kartları:** 4 bileşenli baz puan formülü (`Pin×10×%20 + Rota×50×%20 + İlişki×20×%20 + Görülen Yer×2×%20`, kesin tam sayı yuvarlama) ve `/rewards` + `points-modal` TR/EN kural kartları/defter rozetleri güncellendi, 3) **Canlı Test Puanı Temizliği:** Eski sürümde oluşan tekil `+200 P` `checkin_pin` test kaydı silinerek kullanıcı skoru ve 2026 sezon havuzu senkronize edildi. Kalite kapısı: `tsc` 0 hata, `56/56` puan testi, `13/13` dil testi, `next build` 0 hata. | Canlıda & Aktif (`tatilde-bugun-00030-f5j`) |
| v2.7.0 | 2026-11-19 | Production (`alltripx.com`) | Kullanıcının açık komutuyla: 1) **213 Ülke & ~148.000 Offline Dünya Şehri Arama Motoru:** İskoçya (`GB-SCT`), Galler (`GB-WLS`), İngiltere (`GB-ENG`), Kuzey İrlanda (`GB-NIR`) ve 195 BM ülkesi eksiksiz eklendi, `/api/locations/cities` sunucu içi offline indeksle (3–9 ms, 0 KB istemci yükü, Zod doğrulamalı) tüm şehirlere gerçek koordinat ve bayrak desteği sağlandı, 2) **Rota & İlişki Puan Motoru + Yıla Başlangıç Puanı:** Tamamlanan rotalar (+50 P) ve karşılıklı onaylı arkadaş/aile ilişkileri (+20 P, her iki tarafa) net-bakiye korumalı geri almayla (`getReferenceNetPoints`) sertleştirildi; Yıla Başlangıç Puanı formülü (`Pin×10×%20 + Tamamlanan Rota×50×%20 + İlişki×20×%20`) ve kesin tam sayı yuvarlama (`roundPoints`) kural tablolarına (`/rewards` & `points-modal`) işlendi, 3) **Harita Modalları & Çekmeceleri Tam TR/EN:** `CreateTripModal`, `AddVisitModal`, `LocationAutocomplete` (213 ülke İngilizce/Türkçe lokalizasyonu), `TripRoutesDrawer` ve `TripsDrawer` çift dillileştirildi, 4) **Route Radar İlişkiyi Kes (Disconnect):** `Find Travelers`, `Incoming` ve `Outgoing` kartlarına onay modalı ve canlı puan iadesi eklendi. Kalite kapısı: `tsc` 0 hata, `next build` 0 hata, 43/43 puan + 13/13 dil testi başarılı. | Canlıda & Aktif (`tatilde-bugun-00029-vrz`) |
| v2.6.2 | 2026-11-17 | Production (`alltripx.com`) | Kullanıcının onayıyla (1. Tasarım Önerisi): 1) Sol navigasyon sekmeleri tek parça Kapsül Ada (Floating Segmented Dock) içine alındı, 5 ayrı kutu kalabalığı giderildi, 2) Sağ aksiyon barındaki tüm butonlar (Dil, Davet, Zil, Mesaj, Admin, Profil, Çıkış) istisnasız 38x38px birörnek kare kutu formatına bağlandı; Zil ve Mesaj kutu içine alınarak sayaç rozetleri köşeye kusursuz ankrajlandı, 3) Mobilde üst bar sadece Logo + Dil + Bildirim + Profil ile ferahlatılarak sıfır taşma (Rule 13) sağlandı | Canlıda & Aktif (`tatilde-bugun-00028-jmn`) |
| v2.6.1 | 2026-11-17 | Production (`alltripx.com`) | Kullanıcının görsel geri bildirimiyle: 1) Gezgin Dashboard'unda İngilizce seçildiğinde Türkçe kalan tüm başlıklar, butonlar, sayaçlar ve rozet durumları tam iki dilli (EN/TR) yapıldı, 2) Üst barda sağdaki mükerrer Kupa ikonu kaldırıldı, soldaki ana navigasyondaki Kupa ikonu zengin altın sarısı (amber) rengiyle tekilleştirildi, 3) Sol navigasyon sekmelerindeki tüm ikonlara (Harita: Cyan, Keşfet: Emerald, Radar: Purple, Tatildeyim: Rose, Pasaport: Amber) koyu temada boğmayan zarif mücevher renkleri ve hover efektleri uygulandı | Canlıda & Aktif (`tatilde-bugun-00027-dm7`) |
| v2.6.0 | 2026-11-17 | Production (`alltripx.com`) | Kullanıcının telefondan açık komutuyla: 1) Yönetici Dashboard'u (/admin) 4 KPI sayacı ve 4 zaman serisi giriş metriği (DAU, WAU, MAU, YAU), 2) Üye & Gezgin Yönetimi (/admin/users) canlı arama, rol/durum filtreleri ve hesap askıya alma (ban/unban) butonu, 3) Gezgin Pasaportu & Karnesi (/passport) üst bar altın Kupa butonu, parametrik rütbeler (Evliya Çelebi / Grand Voyager), Ana Şehri Dahil Et / Hariç Tut anahtarı, 4) Her 5 ülkeye 1 Yıldız (⭐) kademeli yıldız mimarisi, akışta yazar adı yanında yıldız gösterimi, 4 kapsamlı Sosyal Sıralama (Liderlik Tablosu) ve kilit açılabilir başarım rozetleri, 5) Kural 8 geri alınabilir SQL migrasyonları | Canlıda & Aktif (`tatilde-bugun-00026-fgk`) |
| v2.5.0 | 2026-11-17 | Production (`alltripx.com`) | 1) Keşfet Akışı İlişki Rozetleri & Hızlı Arkadaş Ekleme: Yazar yanında (Arkadaşım/Ailem/Akrabam/Sen) etiketleri, bağlantısızlara '+ Arkadaş Olarak Ekle' butonu, 2) Üç Nokta Menüsü: 'Bağlantıyı Kaldır' ve 'Bu Gezgini Akışımda Gösterme' (mute), 3) Kalıcı Geri Alma & Gizlenen Gezginler Yönetimi: Hem Keşfet (/feed) üst barda hem Profil (/profile) ayarlarında 'Gizlenen Gezginler & Akış Tercihleri' kartı ve yönetim modalı, tek tıkla geri alma (unmute), 4) feed_mutes tablosu ve Kural 8 migrasyonları, 5) Üst bar header z-index z-[1500] yapılarak bildirim menüsü harita butonlarının üzerine çıkarıldı | Canlıda & Aktif (`tatilde-bugun-00025-smc`) |
| v2.4.3 | 2026-11-17 | Production (`alltripx.com`) | HTTP 431 Kök Neden Düzeltmesi: 1) Base64 profil fotoğrafının JWT cookie'ye yazılması engellendi, 2) /api/user/avatar rotası binary buffer ile oluşturuldu, 3) Node.js başlık sınırı 64KB'a yükseltildi (`NODE_OPTIONS='--max-http-header-size=65536'`) | Canlıda & Aktif (`tatilde-bugun-00024-6c2`) |
| v2.4.2 | 2026-11-17 | Production (`alltripx.com`) | 1) Profil Fotoğrafı Anında Otomatik Kaydetme: Fotoğraf kırpıldığı an genel formu beklemeden DB'ye yazan `updateAvatarAction` ve spinner animasyonu, 2) Gezgin Aramada Kendi Profilini Bulma: Kullanıcının kendi hesabını arayıp doğrulayabilmesi, en başa sıralama ve '👤 Sen (Profilin)' rozeti | Canlıda & Aktif (`tatilde-bugun-00023-8td`) |
| v2.4.1 | 2026-11-17 | Production (`alltripx.com`) | Next.js Server Action runtime fix: 'use server' direktifli search-travelers.ts içindeki PRIVACY_LEVELS nesne sabiti lib/constants/privacy.ts altına taşındı, HTTP 500 'invalid-use-server-value' hatası tamamen giderildi | Canlıda & Aktif (`tatilde-bugun-00022-lmb`) |
| v2.4.0 | 2026-11-17 | Production (`alltripx.com`) | 1) Akıllı Gezgin Arama: Boşluksuz (REPLACE) ve Türkçe karakter (TRANSLATE) toleranslı Postgres araması, currentUser.id doğrudan istemci aktarımı, 2) Profil Fotoğrafı Yükleme: HTML5 Canvas merkezden kare (1:1) kırpma ve 256x256 WebP/JPEG sıkıştırmayla DB users.avatar_url kolonunda saklama, 3) Evrensel UserAvatar: Profil kartı, üst bar, arama/radar kartları, sohbet ve bildirimlerde pürüzsüz fotoğraf & emoji render | Canlıda & Aktif (`tatilde-bugun-00021-94n`) |
| v2.3.0 | 2026-11-17 | Production (`alltripx.com`) | Tarayıcı sekme başlığı (Browser Tab / Favicon) marka entegrasyonu: Chrome'daki varsayılan gri dünya simgesi yerine AllTripX'in cyan-to-blue gradyanlı beyaz palmiye logosu vektörel SVG, PNG, ICO ve Apple Touch Icon formatlarında yayına alındı | Canlıda & Aktif (`tatilde-bugun-00020-ndv`) |
| v2.2.0 | 2026-11-16 | Production (`alltripx.com`) | Platform geneli tam çift dilli (TR / EN) yerelleştirme: 1) Explore (/feed) sekme, sayaç, rozet ve reaksiyonlar, 2) Radar (/match) viral davet, rehber tarama ve çakışma kartları, 3) On Vacation (/tatildeyim) canlı rehber kokpiti, rota akışı ve seyahat günlüğü, 4) Bildirimler (bell dropdown) göreceli zaman ve okundu aksiyonları, 5) Gezgin Sohbeti (chat-view & messages) arama ve durumlar, 6) Arkadaşını Davet Et modalı AllTripX sözlük anahtarları | Canlıda & Aktif (`tatilde-bugun-00019-2cj`) |
| v2.1.0 | 2026-11-16 | Production (`alltripx.com`) | Canlı saha test geri bildirimleri: 1) OTP doğrulama ekranına belirgin Hotmail/Outlook Spam/Junk uyarısı ve TR/EN seçici, 2) Çok dilli sözleşmeler (GDPR/KVKK, Kullanıcı Sözleşmesi, Gizlilik Politikası) tam İngilizce/Türkçe metinlerle ve hızlı dil anahtarıyla, 3) Onboarding sihirbazı z-[9995] izolasyonu (harita buton çakışması fix) ve AllTripX markalaması, 4) Harita istatistik rozetleri, rotalar, seyahatler ve tema seçicisinin useTranslation ile anlık dil değişimine bağlanması, context router.refresh() entegrasyonu | Canlıda & Aktif (`tatilde-bugun-00018-hs2`) |
| v2.0.0 | 2026-11-16 | Production (`alltripx.com`) | AllTripX.com küresel marka dönüşümü, Google Cloud Run SSL sertifikasyonu (`CertificateProvisioned: True`), `tatilde.bugunai.com` ve `www.alltripx.com` ➔ `alltripx.com` 301 kalıcı yönlendirme katmanı (`middleware.ts`), çift dilli (TR/EN) interaktif karşılama sayfası (`LandingView`), giriş & kayıt formları dil seçicisi, AllTripX Resend e-posta motoru, Gezgin Arama, Onboarding gizlilik hiyerarşisi ve 15k-20k adım standartlı Paris/Nice/Roma akıllı rota kümeleme mimarisi | Canlıda & Aktif (`tatilde-bugun-00017-hfk`) |
| v1.6.0 | 2026-11-14 | Production (`tatilde.bugunai.com`) | Gezgin Arama (🔍 5. Sekme: İsim, @nickname, e-posta), kayıt ve login anında veritabanı mükerrerlik kontrollü benzersiz @nickname motoru, ilk giriş Onboarding Sihirbazı (81 il seçimi & gizlilik tercihleri), 5 kademeli kapsayıcı paylaşım hiyerarşisi (Herkes > Arkadaş > Akraba > Aile > Gizli) ve profil iletişim görünürlük anahtarları (showFullName, showEmail, showPhone) canlıya alındı | Canlıda & Aktif (`tatilde-bugun-00016-9cv`) |
| v1.5.0 | 2026-11-10 | Production (`tatilde.bugunai.com`) | Windows Chrome/Edge ortamında bayrak emojilerinin boş/beyaz kutu (tofu) çıkması sorunu giderildi; Leaflet harita pinleri, rota durakları, seyahat çekmecesi ve telefon seçiciye tam uyumlu vektörel SVG ve yüksek çözünürlüklü FlagCDN bayrak mimarisi entegre edildi | Canlıda & Aktif (`tatilde-bugun-00015-wn6`) |
| v1.4.2 | 2026-11-09 | Production (`tatilde.bugunai.com`) | Kayıt ve şifre sıfırlama formlarına W3C `autoComplete="new-password"` ve `autoComplete="off"` tanımlanarak tarayıcıların hafızadaki eski parolayı (`071907`) otomatik doldurması engellendi | Canlıda & Aktif (`tatilde-bugun-00014-n2f`) |
| v1.4.1 | 2026-11-09 | Production (`tatilde.bugunai.com`) | Kayıt ve profil formunda telefon kodu varsayılan olarak Türkiye (+90) seçili hale getirildi; doğrulama ve şifre sıfırlama ekranlarındaki iç geliştirici/test ibareleri (`sifreler.md`) kurumsal güvenilirlik gerekçesiyle temizlendi | Canlıda & Aktif (`tatilde-bugun-00013-fk8`) |
| v1.4.0 | 2026-11-09 | Production (`tatilde.bugunai.com`) | Uluslararası tekil telefon desteği (`InternationalPhoneInput`, 16+ ülke bayrak/kod seçici, başında 0 temizleme, Postgres `users_phone_number_unique_idx`), inaktif hesapları silmeden otomatik devralma & taze OTP ile tazeleme (Auto Re-hydration) ve giriş ekranından (`/login`) inaktif hesap kurtarma akışı canlıya alındı | Canlıda & Aktif (`tatilde-bugun-00012-jdn`) |
| v1.3.2 | 2026-11-09 | Production (`tatilde.bugunai.com`) | Resend yeni doğrulanmış alan adı API anahtarı (`RESEND_API_KEY`) Cloud Run ortam değişkenlerine tanımlandı, `bildirim@tatilde.bugunai.com` üzerinden harici alıcılara doğrudan e-posta iletimi aktif edildi | Canlıda & Aktif (`tatilde-bugun-00011-w86`) |
| v1.3.1 | 2026-11-09 | Production (`tatilde.bugunai.com`) | Modüler Yönetim Merkezi (Admin Hub - `/admin`) ana menüsü eklendi, üst bar 🛡️ Kalkan ikonu `/admin` menüsüne bağlandı, Sözleşme & KVKK modül kartı entegre edildi ve `/admin/agreements` sayfasına geri dönüş breadcrumb'ı eklendi | Canlıda & Aktif (`tatilde-bugun-00010-w2g`) |
| v1.3.0 | 2026-11-09 | Production (`tatilde.bugunai.com`) | BurstaBugun tarzı tam kapsamlı KVKK ve Yasal Sözleşme Onay Altyapısı (`contracts`, `user_contracts`), zorunlu kapatılamaz onay modalı (`ContractEnforcer`), Yönetici Sözleşme Yönetim Paneli (`/admin/agreements`), `erhanayyildiz@gmail.com` Admin yetkilendirmesi, yarım kalan kayıtların sıfırdan kaydolabilmesi ve doğrulanmış `bildirim@tatilde.bugunai.com` e-posta motoru | Canlıda & Aktif (`tatilde-bugun-00009-mnw`) |
| v1.2.4 | 2026-11-05 | Production (`tatilde.bugunai.com`) | Samsung Galaxy S24 Ultra hareketli HEIC fotoğraflarındaki `GPS: NaN, NaN` onarımı (`extractCoordinate` ile rasyonel/düz/DMS formatlarından tam koordinat çözümü) | Canlıda & Aktif (`tatilde-bugun-00008-bm7`) |
| v1.2.3 | 2026-11-05 | Production (`tatilde.bugunai.com`) | `exifreader` Tier-1 hibrit motoru ile Samsung Galaxy S24 Ultra Hareketli HEIC (`.heic`) fotoğraflarındaki GPS ayrıştırma desteği, otomatik açılan teşhis kartları ve `.heic,.heif` seçici desteği | Canlıda & Aktif (`tatilde-bugun-00007-5sh`) |
| v1.2.2 | 2026-11-05 | Production (`tatilde.bugunai.com`) | `exifr.gps()` ile EXIF GPS ayrıştırma onarımı, modal içi anlık cihaz/koordinat/mesafe teşhis (Debug) modu, iOS/Android konum rehberi ve tek tıkla Roma Kolezyum örnek fotoğraf testi | Canlıda & Aktif (`tatilde-bugun-00006-h6j`) |
| v1.2.1 | 2026-11-04 | Production (`tatilde.bugunai.com`) | Mobil React Portal mimarisi (ekran donması/bulanık kalma fix), butona tıklandığında anında açılan yerel galeri seçici (UX) ve fotoğraftan tespit edilen yerler için Mavi (Sky Blue) renk kodlama, rozet ve tek tıkla onaylama sistemi | Canlıda & Aktif (`tatilde-bugun-00005-299`) |
| v1.2.0 | 2026-11-04 | Production (`tatilde.bugunai.com`) | Mekan kartları Wikimedia kapak fotoğrafları & Lightbox modalı, DB-first önbellek mimarili 1-5 günlük akıllı yürüyüş rotaları (Roma 5 gün, Bağdat 2 gün), doğrudan rotadan check-in desteği ve istemci tarafı sıfır kotalı EXIF GPS fotoğraf eşleme sihirbazı | Canlıda & Aktif (`tatilde-bugun-00004-znh`) |
| v1.1.0 | 2026-11-02 | Production (`tatilde.bugunai.com`) | Mobil-First tasarım & sıfır yatay kaydırma (Kural 13), zenginleştirilmiş Roma (46) ve Bağdat (21) mekanları, Wikipedia GeoSearch dinamik mekan motoru ve Tatildeyim sadece bugünü kapsayan aktif tatil filtrelemesi | Canlıda & Aktif (`tatilde-bugun-00003-fm5`) |
| v1.0.0 | 2026-10-30 | Production (`tatilde.bugunai.com`) | Cloud Run üzerinde canlı yayına alma (`tatilde-bugun-00002-4qs`), Google Trust Services SSL sertifikası, NextAuth trustHost yapılandırması ve Tatildeyim modülü | Canlıda & Aktif (100% Çalışır Durumda) |
| v0.0.1 | 2026-10-29 | Planlama | Dağıtım altyapı dokümantasyonu oluşturuldu | Hazır |

