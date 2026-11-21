"use client";

import Link from "next/link";
import { PublicPageShell } from "@/components/legal/public-page-shell";
import { useTranslation } from "@/lib/i18n/context";

export default function PrivacyPolicyPage() {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  return (
    <PublicPageShell
      titleTr="Gizlilik Politikası ve KVKK Aydınlatma Metni"
      titleEn="Privacy Policy & GDPR / KVKK Notice"
      subtitleTr="AllTripX olarak kişisel verilerinizin güvenliğine, şeffaflığa ve gizlilik tercihlerinize tam saygı gösteriyoruz."
      subtitleEn="At AllTripX, we protect your personal data with strict security, transparency, and full user control."
      activeRoute="privacy"
    >
      {isEn ? (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">1. Data We Collect</h2>
            <p>
              When you register and use AllTripX (web, iOS, and Android apps), we process only the data
              necessary to provide the travel map and explorer network experience:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li><strong>Account Information:</strong> Full name, unique username (@nickname), email address, optional phone number, preferred language, and hashed password.</li>
              <li><strong>Travel Content:</strong> Visited countries, cities, travel pins, planned or completed itineraries, visited landmarks, ratings, notes, and optional profile avatar.</li>
              <li><strong>Social Interactions:</strong> Friend/family/relative connections, route match notifications, comments, reactions, direct messages, and mute/report preferences.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">2. Location & Photo EXIF Metadata</h2>
            <p>
              AllTripX never tracks your background location. Optional photo GPS matching in the
              <em> On Vacation (Tatildeyim)</em> module reads EXIF GPS coordinates <strong>locally on your device</strong>;
              your raw photos are never uploaded to AllTripX servers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">3. Visibility & Privacy Controls</h2>
            <p>
              You control who can see your full name, email, phone number, search discoverability,
              and route radar matches (Public, Friends, Relatives, Family, or Private) at any time
              from your Profile settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">4. Data Storage & Third-Party Services</h2>
            <p>
              Data is hosted securely on Google Cloud Platform (Europe region) with encrypted connections
              (TLS/HTTPS). Transactional verification emails are delivered via Resend. We never sell your
              personal data to third parties or data brokers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">5. Your Rights & Account Deletion</h2>
            <p>
              Under GDPR and Turkish KVKK (Law No. 6698), you may access, export, update, or permanently
              delete your account and all associated travel records at any time directly inside the app
              (<strong>Profile → Delete My Account</strong>) or by reviewing our{" "}
              <Link href="/delete-account" className="text-cyan-400 underline hover:text-cyan-300">
                Account Deletion Guide
              </Link>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">6. Contact</h2>
            <p>
              For privacy questions or data requests, contact us at{" "}
              <a href="mailto:hello@alltripx.com" className="text-cyan-400 underline">
                hello@alltripx.com
              </a>.
            </p>
          </section>
        </>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">1. İşlenen Kişisel Veriler</h2>
            <p>
              AllTripX web, iOS ve Android uygulamalarını kullandığınızda yalnızca dünya seyahat haritası
              ve gezgin ağı hizmetini sunmak için gerekli veriler işlenir:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li><strong>Hesap Bilgileri:</strong> Ad soyad, benzersiz kullanıcı adı (@nickname), e-posta adresi, isteğe bağlı telefon numarası, dil tercihi ve şifrelenmiş (bcrypt) parola özeti.</li>
              <li><strong>Seyahat İçerikleri:</strong> Ziyaret edilen ülke ve şehirler, harita pinleri, planlanan/tamamlanan rotalar, görülen mekanlar, puan/notlar ve isteğe bağlı profil fotoğrafı.</li>
              <li><strong>Sosyal Etkileşimler:</strong> Arkadaş/aile/akraba bağlantıları, rota eşleşmeleri, yorumlar, reaksiyonlar, mesajlar ile gizleme ve içerik bildirim tercihleri.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">2. Konum ve Fotoğraf EXIF Verileri</h2>
            <p>
              AllTripX arka planda konum takibi yapmaz. <em>Tatildeyim</em> modülündeki isteğe bağlı
              fotoğraf GPS eşleştirme özelliği, fotoğrafın konum bilgisini <strong>yalnızca cihazınızın içinde</strong> okur;
              fotoğraflarınız sunucularımıza yüklenmez.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">3. Gizlilik ve Görünürlük Kontrolleri</h2>
            <p>
              Ad soyad, e-posta, telefon görünürlüğü ile arama ve rota radarı gizlilik seviyenizi
              (Herkes, Arkadaşlar, Akrabalar, Aile veya Gizli) Profil ayarlarınızdan dilediğiniz an değiştirebilirsiniz.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">4. Veri Güvenliği ve Üçüncü Taraf Hizmetler</h2>
            <p>
              Verileriniz Google Cloud Platform (Avrupa bölgesi) altyapısında şifreli bağlantılarla (TLS/HTTPS)
              saklanır. Doğrulama e-postaları Resend üzerinden iletilir. Kişisel verileriniz üçüncü taraflara
              veya veri simsarlarına kesinlikle satılmaz.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">5. KVKK & GDPR Haklarınız ve Hesap Silme</h2>
            <p>
              6698 sayılı KVKK ve GDPR kapsamında verilerinize erişebilir, güncelleyebilir veya hesabınızı
              ve tüm bağlı kayıtlarınızı uygulama içinden (<strong>Profil → Hesabımı Kalıcı Olarak Sil</strong>)
              anında silebilirsiniz. Detaylar için{" "}
              <Link href="/delete-account" className="text-cyan-400 underline hover:text-cyan-300">
                Hesap Silme Rehberi
              </Link>{" "}
              sayfamızı inceleyebilirsiniz.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">6. İletişim</h2>
            <p>
              Gizlilik ve KVKK başvurularınız için{" "}
              <a href="mailto:hello@alltripx.com" className="text-cyan-400 underline">
                hello@alltripx.com
              </a>{" "}
              adresinden bize ulaşabilirsiniz.
            </p>
          </section>
        </>
      )}
    </PublicPageShell>
  );
}

