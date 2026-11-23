# AllTripX — Google Play Console v1.0.0 Gönderim Rehberi

Bu rehber, **AllTripX (`com.alltripx.app`) v1.0.0 (versionCode 1 — Satın Almasız / IAP-Free)** sürümünü Google Play Console'a eksiksiz ve tek seferde onay alacak şekilde yüklemeniz için tüm hazır dosya yollarını, metinleri ve form cevaplarını içerir.

---

## 0. Hesap Türü & 14 Gün / 12 Test Kullanıcısı Kontrolü
1. [Google Play Console](https://play.google.com/console) → Sol menü **Account details (Hesap ayrıntıları)** sayfasına girin.
2. **Account type:**
   - **Organization (Kurumsal)** veya **Kasım 2023 öncesi Personal (Kişisel)** hesap ise doğrudan **Production** kanalına yayın yapabilirsiniz.
   - **Kasım 2023 sonrası açılan Personal (Kişisel)** hesap ise, yeni uygulamayı oluşturduğunuzda Dashboard'da **"Test your app with at least 12 testers for 14 days"** şartı görünür. Bu durumda ilk yüklemeyi **Closed Testing (Kapalı Test)** kanalına yapıp en az 12 Gmail hesabını test listesine eklemeniz (14 gün opt-in kalmaları) gerekir.

---

## 1. Hazır Dosyalar (`store/google-play/`)
- **İmzalı Uygulama Paketi (`.aab`):** `store/google-play/alltripx-v1.0.0-release.aab` *(Git'e eklenmez; yalnızca yerel diskinizdedir)*
- **Uygulama İkonu (`512 × 512 px` PNG):** `store/google-play/app-icon-512x512.png`
- **Özellik Grafiği / Feature Graphic (`1024 × 500 px` PNG):** `store/google-play/feature-graphic-1024x500.png`
- **Upload Keystore Yedeği (ÇOK ÖNEMLİ!):**
  - `android/keystore/alltripx-upload.keystore`
  - `android/keystore.properties`
  - Bu iki dosyayı mutlaka güvenli bir şifre yöneticisine / harici yedeğe kaydedin.

---

## 2. Zorunlu URL'ler & İletişim Bilgileri (Tümü Canlıda `HTTP 200`)
- **App Package ID:** `com.alltripx.app`
- **Privacy Policy URL:** `https://alltripx.com/privacy`
- **Account / Data Deletion URL:** `https://alltripx.com/delete-account`
- **Website / Support URL:** `https://alltripx.com/support`
- **Terms of Use URL:** `https://alltripx.com/terms`
- **Developer Support Email:** `hello@alltripx.com`
- **Category:** `Travel & Local` (Seyahat ve Yerel)
- **Free / Paid:** `Free` (Ücretsiz) · **In-App Purchases:** `No` (v1.0.0'da satın alma yok) · **Contains Ads:** `No` (v1.0.0'da reklam yok)

---

## 3. Mağaza Metinleri (Kopyala — Yapıştır)

### İngilizce (English — Default Language: `en-US`)
- **App Name (max 30 chars):**
  `AllTripX: Travel Map & Radar`
- **Short Description (max 80 chars):**
  `Map 213+ countries, plan routes, GPS city check-ins & match with travelers.`
- **Full Description (max 4000 chars):**
```text
AllTripX is your personal world travel map, live trip companion, and explorer network.

MAP YOUR WORLD ACROSS 213+ COUNTRIES
• Pin every country and city you have visited from an offline database of 148,000+ world cities.
• Build multi-stop travel routes (planned or completed) with flight, car, train, and bus legs.
• Switch between vibrant street, satellite, light, and dark map styles.

LIVE CITY GPS CHECK-IN & EXPLORE FEED
• Verify your real-world travels with one-tap Live City GPS Check-in and automatically share moments to the Explore Feed.
• React, comment, and connect with friends, family, and fellow explorers worldwide.
• Built-in safety controls: mute travelers, disconnect anytime, or report objectionable content directly in the app.

ON VACATION COMPANION & PHOTO GPS MATCHING
• Explore curated landmarks, walking itineraries, and custom spots for every stop on your active trip.
• Match vacation photos privately on your device using native EXIF GPS metadata—your photos are never uploaded to our servers.

ROUTE RADAR & TRAVELER PASSPORT
• Discover overlapping travel routes with your trusted network using privacy-first Route Radar.
• Track your Explorer Passport rank, visited country stars, unlockable badges, and transparent community points.

PRIVACY FIRST
• Full control over who can see your name, email, phone, search profile, and radar matches.
• Instant permanent account and data deletion available directly inside Profile Settings.
```

### Türkçe (`tr-TR`)
- **Uygulama Adı (max 30 krk):**
  `AllTripX: Gezi Haritası`
- **Kısa Açıklama (max 80 krk):**
  `213+ ülkeyi haritala, rota çiz, canlı GPS check-in yap ve gezginlerle eşleş.`
- **Tam Açıklama (max 4000 krk):**
```text
AllTripX; kişisel dünya seyahat haritanız, canlı tatil rehberiniz ve gezgin ağınızdır.

213+ ÜLKEDE DÜNYA HARİTANI OLUŞTUR
• 148.000+ dünya şehri arasından gezdiğiniz ülke ve şehirleri haritanıza bayraklarla işleyin.
• Uçak, araba, tren ve otobüs duraklarıyla planlanan veya tamamlanan çok duraklı rotalar oluşturun.
• Farklı harita temalarıyla seyahat geçmişinizi tek bakışta keşfedin.

CANLI ŞEHİR GPS CHECK-IN VE KEŞFET AKIŞI
• Seyahatteyken tek dokunuşla Canlı Şehir GPS Check-in yapın; anılarınız Keşfet akışına otomatik düşsün.
• Arkadaşlarınız, aileniz ve gezginlerle bağlantı kurun, beğeni ve yorumlarla etkileşime geçin.
• Güçlü topluluk güvenliği: dilediğiniz kullanıcıyı gizleyin, bağlantıyı kesin veya uygunsuz içeriği anında bildirin.

TATİLDEYİM REHBERİ VE FOTOĞRAFTAN GPS EŞLEŞTİRME
• Aktif tatilinizdeki şehirlerin ikonik mekanlarını, günlük yürüyüş rotalarını ve kendi favori mekanlarınızı takip edin.
• Tatil fotoğraflarınızdaki GPS konumlarını cihazınızın içinde tamamen yerel olarak tarayıp gezdiğiniz yerleri tek tıkla işaretleyin (fotoğraflarınız sunucuya yüklenmez).

ROTA RADARI VE GEZGİN PASAPORTU
• Rota Radarı ile arkadaşlarınızla çakışan tarih ve şehirleri gizlilik tercihlerinize uygun biçimde görün.
• Gezgin Pasaportu rütbenizi, ülke yıldızlarınızı, rozetlerinizi ve puanlarınızı takip edin.

GİZLİLİK ÖNCELİKLİ
• Ad soyad, e-posta, telefon ve radar görünürlüğünüzü dilediğiniz an Profil ayarlarınızdan yönetin.
• Hesabınızı ve tüm verilerinizi istediğiniz zaman uygulama içinden kalıcı olarak silebilirsiniz.
```

---

## 4. App Content (Uygulama İçeriği) Form Cevapları

### A. App Access (Uygulama Erişimi)
- **Soru:** Are all parts of your app accessible without restrictions?
- **Seçim:** `All or some functionality in my app is restricted` (Giriş gerekiyor) → **Add instructions**
  - **Name:** `Standard Traveler Demo Account`
  - **Username / Email:** `review@alltripx.com`
  - **Password:** *(Yerel `sifreler.md` dosyasındaki `review@alltripx.com` şifresini girin)*
  - **Other instructions:** `Sign in with the email and password above. No OTP or extra verification is required for this reviewer account. You can test the interactive World Map, Live City GPS Check-in, Explore Feed (including Report Content), Route Radar, On Vacation, Traveler Passport, and Profile (including Delete Account).`

### B. Data Safety (Veri Güvenliği Formu)
- **Does your app collect or share any of the required user data types?** → `Yes`
- **Is all of the user data collected by your app encrypted in transit?** → `Yes` (HTTPS / TLS)
- **Account Creation & Deletion:**
  - `Username and password` (Email + Password)
  - `In-app account deletion` → `Yes`
  - `Delete account URL:` `https://alltripx.com/delete-account`
- **Data Types Collected (Shared = No, Collected = Yes, Purpose = App Functionality):**
  1. **Personal info:** Name (Required), Email address (Required), Phone number (Optional), User IDs (Required)
  2. **Location:** Approximate & Precise location (Optional — collected ONLY when user explicitly taps Live City GPS Check-in)
  3. **Photos and videos:** Photos (Optional — profile avatar only; EXIF photo GPS matching runs locally on-device)
  4. **Messages:** Other in-app messages (Optional — traveler chat)
  5. **User-generated content:** Travel pins, routes, notes, comments
- **Data Sold / Third-party Advertising:** `No`

### C. Content Rating (IARC) & Target Audience
- **Target Age Group:** `13-15`, `16-17`, `18 and over` (Çocuklara yönelik DEĞİL — `Not designed for children under 13`)
- **IARC Anketi:**
  - Category: `Social Networking / Communication`
  - Users can interact / share content: `Yes`
  - Users can share location with others: `Yes` (optional city check-in / travel pins)
  - Violence / Sexual / Gambling / Real-money prizes: `No`
  - In-app purchases / Digital goods: `No` (v1.0.0)

### D. Government Apps / Financial Features / Health / News
- Hepsi: `No` (Seyahat ve Sosyal Harita uygulaması)

---

## 5. Ekran Görüntüleri (Telefon)
Google Play en az **2 adet** dikey telefon ekran görüntüsü ister (önerilen: 4–5 adet):
1. **Dünya Haritam** (İtalya/Avrupa rotaları + alt native sekme çubuğu)
2. **Canlı Şehir GPS Check-in Modalı**
3. **Gezgin Akışı (Keşfet)**
4. **Tatildeyim & Mekan Listesi**
5. **Gezgin Pasaportu & Rütbe Karnesi**

