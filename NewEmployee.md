# AllTripX (TatildeBugün) — Yeni Ekip Üyesi Yetkilendirme & Onboarding Rehberi (NewEmployee.md)

**Son Güncelleme:** 2026-12-07  
**Amaç:** AllTripX projesine yeni katılan bir ekip üyesine / aile ortağına tüm teknik, analitik, mağaza, gelir ve sosyal medya mecralarında **şifre sızdırmadan, en az yetki (Least Privilege) prensibiyle** güvenli erişim verilmesini sağlayan eksiksiz kontrol listesidir.

> [!CAUTION]
> **GÜVENLİK KURALI (Kural 7 & 11):** Bu dosyaya **ASLA gerçek parola, API anahtarı, `.env` içeriği veya kurtarma kodu yazılmaz.** Doğrudan davet desteklemeyen mecralar yalnızca **Apple Parolalar (Paylaşılan Grup)** veya **Bitwarden** gibi uçtan uca şifreli parola yöneticileri üzerinden paylaşılır; WhatsApp / SMS / düz e-posta ile parola gönderilmez.

---

## 1. Yetki Matrisi — Tüm Mecralar (Eksiksiz Liste)

### 1.1. Kod, Geliştirme & Ürün Yönetimi
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **GitHub** (`erhanayy/tatildebugun`) | ❌ Hayır | `Write` (Collaborator) | `Repository → Settings → Collaborators → Add people` → Ekip üyesinin kendi GitHub hesabını davet edin. `main` dalı korumalı kalır; yeni çalışmalar `feature/*` dallarında yapılır. |
| **Yerel Geliştirme Ortamı (`.env`)** | ⚠️ Lokal dosya | Geliştirici | `.env` GitHub'da tutulmaz. Şablon olarak `.env.example` kullanılır; gerçek `.env` yalnızca AirDrop veya şifreli aktarımla cihazına kopyalanır. |
| **Proje Kuralları & Dokümanlar** | ❌ Hayır | Zorunlu Okuma | İlk gün okunacaklar: `AGENTS.md`, `RoadMap.md`, `Swot.md`, `Security.md`, `Analysis.md`. |
| **AllTripX Admin Paneli** (`alltripx.com/admin`) | ❌ Hayır | `admin` rolü | Ekip üyesi normal kullanıcı olarak kayıt olur → Yönetici tarafından hesaba `admin` rolü atanır → Kendi hesabıyla `/admin/users`, `/admin/social`, `/admin/rewards`, `/admin/partners` ve `/admin/agreements` panellerini yönetir. |

---

### 1.2. Bulut Altyapısı, Sunucu & Veritabanı
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **Google Cloud Platform (GCP)** (`dernektebugun-492221` — Cloud Run, Cloud SQL, Logging, Cloud Scheduler) | ❌ Hayır | İlk aşama: `Viewer` (Görüntüleyici)<br>İleri aşama: `Editor` / `Cloud Run Developer` | `console.cloud.google.com → IAM ve Yönetici (IAM & Admin) → Erişim izni ver` → Ekip üyesinin Gmail'i eklenir. **Faturalandırma (Billing Admin) ve Proje Sahibi (Owner) kurucuda kalır.** |
| **Google Cloud SQL (PostgreSQL)** | ⚠️ Bağlantı bilgisi | Lokal `.env` üzerinden | Yalnızca yerel geliştirme gerekiyorsa `.env` içindeki `DATABASE_URL` ile erişir; canlı DB'de geri alınamaz (destructive) işlem öncesi mutlaka snapshot alınır (Kural 8). |

---

### 1.3. Analitik, SEO & Raporlama
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **Google Search Console** (`alltripx.com`) | ❌ Hayır | `Tam (Full)` veya `Kısıtlı (Restricted)` | `Ayarlar → Kullanıcılar ve izinler → Kullanıcı ekle` → Ekip üyesinin Gmail'i eklenir. Tıklamalar, gösterimler, dizin (5.158+ URL) ve sorgular canlı izlenir. |
| **Looker Studio** *(Google Data Studio)* | ❌ Hayır | `Görüntüleyen` veya `Düzenleyen` | `lookerstudio.google.com` üzerinde oluşturulan AllTripX SEO & Trafik panosunda sağ üst **`Paylaş`** butonundan ekip üyesinin Gmail'i eklenir. |
| **Google Analytics (GA4)** *(kurulursa)* | ❌ Hayır | `Görüntüleyici` / `Analist` | `Yönetici → Mülk Erişim Yönetimi → + Kullanıcı ekle` → Ekip üyesinin Gmail'i. |
| **Google AdSense** *(Faz 3 — aktifleşince)* | ❌ Hayır | `Standart Kullanıcı` | `Hesap → Erişim ve yetkilendirme → Kullanıcı yönetimi` *(Ödeme/banka ayarları yalnızca kurucu `Yönetici`de kalır).* |

---

### 1.4. Mobil Uygulama Mağazaları
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **Google Play Console** (`com.alltripx.app`) | ❌ Hayır | `Uygulama İstatistikleri & Sürüm İzleme` (veya `Release Manager`) | `Kullanıcılar ve izinler → Yeni kullanıcı davet et` → Ekip üyesinin Gmail'i. Kapalı test, üretim onayı ve indirme istatistiklerini kendi hesabıyla izler. **Android `.keystore` yalnızca kurucunun Kural 14 kasasında kalır.** |
| **Apple App Store Connect & Xcode Cloud** | ❌ Hayır | `Developer` / `App Manager` | `App Store Connect → Users and Access → +` → Ekip üyesinin Apple ID'si. **Account Holder (Ana Hesap Sahibi) ve sertifika sahipliği kurucuda kalır.** |

---

### 1.5. Alan Adı (Domain) & E-posta Altyapısı
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **GoDaddy** (`alltripx.com` domain & DNS) | ❌ Hayır | `Delegate Access — Yalnızca Ürünler (Products Only)` | `Hesap Ayarları → Yetkili Erişim (Delegate Access) → Erişim için davet et` → Ekip üyesinin kendi GoDaddy hesabına yalnızca DNS/ürün yetkisi verilir. **Alan adı transferi, yenileme ve kredi kartı erişimi kurucuda kalır.** |
| **ImprovMX** (`hello@alltripx.com` gelen e-posta yönlendirme) | ⚠️ Paylaşımlı giriş | Ortak Kasa | Doğrudan ekip daveti yoksa yalnızca şifreli parola yöneticisi (Bitwarden / Apple Parolalar) ile paylaşılır. |
| **Resend** (`hello@alltripx.com` giden OTP & bildirim e-postaları) | ❌ Hayır | `Member` | `Resend Dashboard → Settings → Team → Invite Member` → Ekip üyesinin e-postası davet edilir. |

---

### 1.6. Gelir, Affiliate & Ödül Ortakları
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **Travelpayouts** (Yesim, Airalo, Aviasales, GetRentacar, GetTransfer, Radical Storage, AirHelp) | ⚠️ Paylaşımlı giriş | Ortak Kasa / Raporlama | Gelir/tıklama takibi için şifreli parola yöneticisi üzerinden paylaşılır; **ödeme/IBAN değişikliği yetkisi kurucuda kalır.** |
| **GetYourGuide Partner Portal** | ⚠️ Paylaşımlı giriş | Ortak Kasa | Partner paneli raporları için şifreli parola yöneticisi üzerinden paylaşılır. |
| **Booking.com / Yeni Partnerler / Prontotour** | ❌ / ⚠️ | Rol bazlı | Ekip daveti destekleyenlerde ayrı kullanıcı, desteklemeyenlerde şifreli parola yöneticisi kullanılır. |

---

### 1.7. Resmi `@alltripx` Sosyal Medya & İçerik Kanalları
| Mecra | Şifre Gerekli mi? | Önerilen Başlangıç Rolü | Yetki Nasıl Verilir? |
| :--- | :---: | :--- | :--- |
| **YouTube** (`youtube.com/@alltripx`) | ❌ Hayır | `Editör` veya `Yönetici` | `studio.youtube.com → Ayarlar → İzinler → Davet et` → Ekip üyesinin Gmail'i. |
| **Facebook Sayfası** (`facebook.com/alltripx`) | ❌ Hayır | `İçerik / Görev Erişimi` veya `Facebook Erişimi` | `Ayarlar → Sayfa kurulumu → Sayfa Erişimi → Yeni ekle` → Ekip üyesinin kendi Facebook hesabı. |
| **Instagram** (`instagram.com/alltripx`) | ⚠️ Paylaşımlı giriş *(veya Meta Business Suite)* | Ortak Kasa / Meta Business | Meta Business Suite üzerinden Facebook sayfasına bağlanarak gönderi/Reels planlanabilir; doğrudan giriş gerekiyorsa şifreli parola yöneticisi + paylaşılan 2FA TOTP kullanılır. |
| **X (Twitter)** (`x.com/alltripx`) | ⚠️ Paylaşımlı giriş | Ortak Kasa | Şifreli parola yöneticisi + paylaşılan 2FA TOTP koduyla erişilir. |
| **TikTok** (`@alltripx` — planlanan) | ⚠️ Paylaşımlı giriş | Ortak Kasa | Hesap açıldığında şifreli parola yöneticisine eklenir. |

---

## 2. İlk Gün Onboarding Kontrol Listesi

- [ ] **1. Parola Yöneticisi Kurulumu:** Ortak **Apple Parolalar (Paylaşılan Grup)** veya **Bitwarden** kasası oluşturuldu.
- [ ] **2. Kod & Doküman Erişimi:** GitHub Collaborator daveti kabul edildi; `AGENTS.md`, `RoadMap.md`, `Swot.md` okundu.
- [ ] **3. Analitik & İzleme:** Google Search Console + Looker Studio + Google Cloud (`Viewer`) erişimleri tanımlandı.
- [ ] **4. Uygulama & Mağaza:** AllTripX `admin` rolü ve Google Play Console izleme yetkisi açıldı.
- [ ] **5. Sosyal Medya & İçerik:** YouTube Studio (`Editör`), Facebook Sayfa Erişimi ve Instagram/X güvenli erişimleri test edildi.
- [ ] **6. Güvenlik Teyidi:** Kişisel rehber senkronizasyonunun sosyal medya hesaplarında kapalı olduğu ve hiçbir gizli anahtarın GitHub'a gönderilmeyeceği teyit edildi.

---

## 3. Görev Değişikliği / Ayrılma (Offboarding) Kontrol Listesi
Herhangi bir ekip üyesi projeden ayrıldığında **aynı gün içinde**:
1. GitHub Collaborator, GCP IAM, Google Search Console, Looker Studio, Google Play Console, App Store Connect, GoDaddy Delegate Access, YouTube Studio, Facebook Sayfa ve AllTripX `admin` yetkileri kaldırılır.
2. Paylaşımlı parola kasasındaki mecraların (Instagram, X, Travelpayouts, ImprovMX, `.env` gizli anahtarları) parolaları yenilenir.

