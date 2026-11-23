# AllTripX — Apple App Store Connect v1.0.0 Gönderim Rehberi

Bu rehber, **AllTripX (`com.alltripx.app`) v1.0.0 (Satın Almasız / IAP-Free)** iOS sürümünü **Apple Developer Program (\$99/yıl)** + **Ücretsiz Apple Xcode Cloud (Xcode 26 + iOS 26 SDK)** üzerinden **TestFlight** ve **App Store**'a tek seferde onay alacak şekilde göndermeniz için tüm hazır bilgileri içerir.

---

## 0. Apple Developer Hesabı & Xcode Cloud (Xcode 26 + iOS 26 SDK)

> **ÖNEMLİ (28 Nisan 2026 Apple Kuralı):** App Store Connect yalnızca **Xcode 26 / iOS 26 SDK** ile derlenen ikili dosyaları kabul eder. Yerel Mac'inizdeki macOS 14 / Xcode 16.2'yi yükseltmenize **gerek yoktur** — Apple Developer üyeliğinize **ayda 25 saat ÜCRETSİZ Xcode Cloud** dahildir!

### A. Apple Developer Program Kaydı (İlk Kez)
1. En hızlı onay için web yerine **iPhone'unuzdaki "Apple Developer" uygulamasından** (kimlik doğrulamalı) başvurun *(çoğunlukla dakikalar–birkaç saat içinde onaylanır)*.
2. Bireysel (Individual) \$99/yıl üyeliği tamamlayın.
3. Apple Developer hesabınız aktif olunca [App Store Connect](https://appstoreconnect.apple.com) sayfasına girin.

### B. App Store Connect'te Uygulama Oluşturma
1. **Apps → `+` → New App:**
   - **Platforms:** `iOS`
   - **Name:** `AllTripX: Travel Map & Radar`
   - **Primary Language:** `English (U.S.)`
   - **Bundle ID:** `com.alltripx.app` *(Önce [developer.apple.com → Identifiers](https://developer.apple.com/account/resources/identifiers/list) üzerinden `App IDs → App → Explicit Bundle ID: com.alltripx.app` oluşturun)*
   - **SKU:** `alltripx-ios-v1`
   - **User Access:** `Full Access`

### C. Xcode Cloud ile Otomatik Derleme & TestFlight'a Yükleme (\$0 Ek Maliyet)
1. Önce yerel son değişikliklerin GitHub'a (`main`) pushlandığından emin olun.
2. **App Store Connect → AllTripX → Xcode Cloud → Get Started:**
   - GitHub hesabınızı (`erhanayy/tatildebugun`) bağlayın.
   - **Workspace:** `ios/App/App.xcworkspace` *(otomatik algılanır)*
   - **Scheme:** `App` *(paylaşımlı `App.xcscheme` hazır)*
   - **Environment → Xcode Version:** **`Latest Release (Xcode 26.x)`** · **macOS:** **`Latest Release`**
   - **Action:** `Archive - iOS` → **Deployment Preparation:** `TestFlight and App Store`
   - **Post-Actions:** `TestFlight Internal Testing` (ve/veya `External Testing`) ekleyin.
   - Repodaki `ios/App/ci_scripts/ci_post_clone.sh` otomatik olarak `npm ci && npx cap sync ios` + `pod install` çalıştırır.
3. **Start Build**'e basın → ~5 dakika içinde **Xcode 26 + iOS 26 SDK** ile derlenip otomatik imzalanarak **TestFlight & App Store**'a düşer!
4. *(İsteğe bağlı — Kural 14 Yedekleme)*: Eğer App Store Connect API Key (`.p8`) veya manuel sertifika (`.p12` / `.mobileprovision`) oluşturursanız `/Users/erhanayyildiz/Desktop/Work/AllTripX/ios-signing/` kasasına yedekleyin.

---

## 1. Hazır Dosyalar (`store/apple-app-store/`)
- **iOS Uygulama İkonu:** `ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` (`1024×1024`, şeffaflık yok `hasAlpha: no`)
- **Privacy Manifest:** `ios/App/App/PrivacyInfo.xcprivacy` (Xcode projesine bağlı)
- **Xcode Cloud Script:** `ios/App/ci_scripts/ci_post_clone.sh`
- **6.9" iPhone Ekran Görüntüleri (`1320×2868` PNG):**
  - İngilizce (`en-US`): `store/apple-app-store/screenshots/en/`
  - Türkçe (`tr`): `store/apple-app-store/screenshots/tr/`
- **Hedef Cihaz:** Yalnızca iPhone (`TARGETED_DEVICE_FAMILY = 1`) → iPad ekran görüntüsü **gerekmez**!

---

## 2. Zorunlu URL'ler & Temel Ayarlar
- **Bundle ID:** `com.alltripx.app`
- **Privacy Policy URL:** `https://alltripx.com/privacy`
- **Support URL:** `https://alltripx.com/support`
- **Marketing URL (isteğe bağlı):** `https://alltripx.com`
- **Primary Category:** `Travel`
- **Secondary Category (isteğe bağlı):** `Social Networking`
- **Price:** `Free` (`\$0.00`)
- **In-App Purchases:** Yok (v1.0.0 IAP-Free)
- **Export Compliance:** `Info.plist` içinde `ITSAppUsesNonExemptEncryption = false` tanımlı (standart HTTPS/TLS yalnızca muaf şifreleme).

---

## 3. Mağaza Metinleri (Kopyala — Yapıştır)

### İngilizce (`English (U.S.)` — Primary Language)
- **Name (max 30 chars):**
  `AllTripX: Travel Map & Radar`
- **Subtitle (max 30 chars):**
  `World Map, GPS Check-in & Feed`
- **Promotional Text (max 170 chars):**
  `Pin 213+ countries, plan multi-stop routes, verify real travels with Live City GPS Check-in, and match overlapping trips with friends.`
- **Keywords (max 100 chars, comma-separated, NO spaces after commas):**
  `travel,map,trip,planner,countries,visited,passport,vacation,itinerary,check-in,radar,world,tracker`
- **Description (max 4000 chars):**
```text
AllTripX is your personal world travel map, live trip companion, and explorer network.

MAP YOUR WORLD ACROSS 213+ COUNTRIES
• Pin every country and city you have visited from an offline database of 148,000+ world cities.
• Build multi-stop travel routes (planned or completed) with flight, car, train, and bus legs.
• Switch between vibrant street, satellite, light, and dark map styles.

LIVE CITY GPS CHECK-IN & EXPLORE FEED
• Verify your real-world travels with one-tap Live City GPS Check-in and automatically share moments to the Explore Feed.
• React, comment, and connect with friends, family, and fellow explorers worldwide.
• Built-in community safety: mute travelers, disconnect anytime, or report objectionable content directly inside the app.

ON VACATION COMPANION & ON-DEVICE PHOTO GPS MATCHING
• Explore curated landmarks, walking itineraries, and custom spots for every stop on your active trip.
• Match vacation photos privately on your iPhone using native EXIF GPS metadata—your photos are never uploaded to our servers.

ROUTE RADAR & TRAVELER PASSPORT
• Discover overlapping travel routes with your trusted network using privacy-first Route Radar.
• Track your Explorer Passport rank, visited country stars, unlockable badges, and transparent community points.

PRIVACY FIRST
• Full control over who can see your name, email, phone, search profile, and radar matches.
• Instant permanent account and data deletion available directly inside Profile Settings.
```

### Türkçe (`Turkish` — İkinci Dil Ekle)
- **Ad (max 30 krk):**
  `AllTripX: Gezi Haritası`
- **Alt Başlık (max 30 krk):**
  `Dünya Haritam, Rota & Check-in`
- **Tanıtım Metni (max 170 krk):**
  `213+ ülkeyi haritala, çok duraklı rotalar çiz, canlı GPS Check-in yap, tatildeki mekanlarını fotoğraftan eşleştir ve arkadaşlarınla buluş.`
- **Anahtar Kelimeler (max 100 krk):**
  `seyahat,tatil,harita,gezi,rota,pasaport,ülke,şehir,planlama,rehber,gezgin,radar,check-in,dünya`
- **Açıklama (max 4000 krk):**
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
• Tatil fotoğraflarınızdaki GPS konumlarını iPhone'unuzun içinde tamamen yerel olarak tarayıp gezdiğiniz yerleri tek tıkla işaretleyin (fotoğraflarınız sunucuya yüklenmez).

ROTA RADARI VE GEZGİN PASAPORTU
• Rota Radarı ile arkadaşlarınızla çakışan tarih ve şehirleri gizlilik tercihlerinize uygun biçimde görün.
• Gezgin Pasaportu rütbenizi, ülke yıldızlarınızı, rozetlerinizi ve puanlarınızı takip edin.

GİZLİLİK ÖNCELİKLİ
• Ad soyad, e-posta, telefon ve radar görünürlüğünüzü dilediğiniz an Profil ayarlarınızdan yönetin.
• Hesabınızı ve tüm verilerinizi istediğiniz zaman uygulama içinden kalıcı olarak silebilirsiniz.
```

---

## 4. App Store Review Bilgileri (App Review Information)
- **Sign-in required:** ✅ İşaretle
  - **Username:** `review@alltripx.com`
  - **Password:** *(Yerel `sifreler.md` dosyasındaki `review@alltripx.com` şifresi)*
- **Contact Information:**
  - **First / Last Name:** Erhan Ayyıldız
  - **Phone:** *(Kendi telefon numaranız — yalnızca Apple Review ekibi görür, mağazada yayınlanmaz)*
  - **Email:** `info@alltripx.com`
- **Notes (Reviewer Notları — Aynen Kopyala):**
```text
Demo Reviewer Account: review@alltripx.com (standard non-admin user, onboarding & policies already accepted, sample Rome & Paris pins and 1 route pre-loaded, no OTP required).

Key features to review:
1. Interactive World Map & Routes (/dashboard)
2. Live City GPS Check-in (uses Location When In Use only when user taps Check-in)
3. Explore Feed (/feed) with built-in UGC moderation: Mute User & Report Content (Guideline 1.2)
4. On Vacation Companion (/tatildeyim): Native on-device Photo GPS EXIF matching — photos are processed 100% locally on-device and never uploaded.
5. Profile (/profile): Instant Permanent Account Deletion (Guideline 5.1.1(v)) under Danger Zone.
6. Community Points (/points): Completely free community loyalty points (no in-app purchases, no real-money prizes, non-sponsored disclaimer displayed).
```

---

## 5. App Privacy (Veri Gizliliği — Nutrition Labels)
- **Do you or your third-party partners collect data from this app?** → `Yes`
- **Data Types (Hepsi: Purpose = `App Functionality`, Linked to User = `Yes`, Tracking = `No`):**
  1. **Contact Info:** `Name`, `Email Address`, `Phone Number`
  2. **Location:** `Precise Location`, `Coarse Location` *(Live City GPS Check-in)*
  3. **User Content:** `Photos or Videos` *(profile avatar only)*, `Other User Content` *(pins, routes, comments, in-app messages)*
  4. **Identifiers:** `User ID`
- **Tracking:** `No` (Hiçbir reklam SDK'sı veya 3. parti izleme yok!)

---

## 6. Age Rating & EU Digital Services Act (DSA)
- **Age Rating:** Tüm şiddet/kumar/yetişkin içerik sorularına `None`, **"Unrestricted Web Access"** = `No`, **"User-Generated Content / Social Networking"** ilgili soruları dürüstçe cevaplayın → genelde **`12+`** (veya `13+`) çıkar.
- **Digital Services Act (AB):** Bireysel / ticari olmayan geliştirici olarak **"I am not a trader under EU law"** (veya AB dışındaki ülkelerde dağıtım) seçebilirsiniz.
- **Copyright:** `© 2026 AllTripX`

