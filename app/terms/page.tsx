"use client";

import { PublicPageShell } from "@/components/legal/public-page-shell";
import { useTranslation } from "@/lib/i18n/context";

export default function TermsOfUsePage() {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  return (
    <PublicPageShell
      titleTr="Kullanım Koşulları ve Topluluk Kuralları (EULA)"
      titleEn="Terms of Use & Community Guidelines (EULA)"
      subtitleTr="AllTripX platformunu kullanırken geçerli olan adil kullanım, topluluk güvenliği ve sorumluluk kuralları."
      subtitleEn="Rules governing fair use, community safety, user-generated content, and responsibilities on AllTripX."
      activeRoute="terms"
    >
      {isEn ? (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">1. Acceptance of Terms</h2>
            <p>
              By creating an account or using the AllTripX web, iOS, or Android applications, you agree
              to comply with these Terms of Use and our Privacy Policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">2. User-Generated Content (Zero Tolerance Policy)</h2>
            <p>
              AllTripX maintains a strict <strong>zero-tolerance policy</strong> against objectionable,
              abusive, harassing, hateful, violent, sexually explicit, illegal, or spam content.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li>Users can immediately <strong>Report</strong> any post or traveler and <strong>Mute / Disconnect</strong> abusive accounts directly in the app.</li>
              <li>Reported content is reviewed within 24 hours; violating content is removed and offending accounts are permanently suspended.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">3. Explorer Points & Community Milestones</h2>
            <p>
              Traveler points, badges, and leaderboard rankings on AllTripX are community engagement
              and gamification indicators. Points have no guaranteed cash value, do not represent
              securities, financial instruments, or debt, and cannot be sold or transferred. Automated
              bots, GPS spoofing, or point farming result in point reversal and account termination.
            </p>
            <p className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300">
              <strong>Store Disclaimer:</strong> Apple Inc. and Google LLC are not sponsors of,
              affiliated with, or in any way involved in AllTripX community points, badges, or
              loyalty programs.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">4. Account Termination</h2>
            <p>
              You may permanently delete your account at any time from Profile settings. We reserve
              the right to suspend or terminate accounts that violate these Terms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">5. Contact</h2>
            <p>
              Questions regarding these terms may be sent to{" "}
              <a href="mailto:hello@alltripx.com" className="text-cyan-400 underline">
                hello@alltripx.com
              </a>.
            </p>
          </section>
        </>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">1. Koşulların Kabulü</h2>
            <p>
              AllTripX web, iOS veya Android uygulamalarında hesap oluşturarak veya uygulamayı kullanarak
              bu Kullanım Koşullarını ve Gizlilik Politikamızı kabul etmiş sayılırsınız.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">2. Kullanıcı İçerikleri ve Sıfır Tolerans Politikası</h2>
            <p>
              AllTripX; taciz, nefret söylemi, şiddet, müstehcenlik, yasa dışı paylaşım, sahte bilgi ve
              spam içeriklere karşı <strong>sıfır tolerans politikası</strong> uygular.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-300">
              <li>Kullanıcılar uygulama içinden diledikleri gönderiyi anında <strong>Bildir (Report)</strong> edebilir, ilgili kullanıcıyı <strong>Gizle (Mute)</strong> veya <strong>İlişkiyi Kes</strong> aksiyonlarıyla engelleyebilir.</li>
              <li>Bildirilen içerikler en geç 24 saat içinde incelenir; kural ihlali tespit edilen içerikler kaldırılır ve ilgili hesap kalıcı olarak askıya alınır.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">3. Gezgin Puanları ve Topluluk Kuralları</h2>
            <p>
              AllTripX üzerindeki gezgin puanları, rozetler ve sıralamalar topluluk etkileşimi ve
              motivasyon amaçlıdır. Puanlar kesin nakit taahhüdü, menkul kıymet veya ticari alacak
              niteliği taşımaz; devredilemez veya satılamaz. Bot, sahte GPS veya manipülasyon tespit
              edildiğinde puanlar iptal edilir ve hesap kapatılır.
            </p>
            <p className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300">
              <strong>Mağaza Yasal Şerhi:</strong> Apple Inc. ve Google LLC, AllTripX topluluk puan,
              rozet veya sadakat programlarının sponsoru değildir ve bu programlarla herhangi bir
              bağlantısı veya sorumluluğu bulunmamaktadır.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">4. Hesabın Sonlandırılması</h2>
            <p>
              Hesabınızı dilediğiniz zaman Profil ayarlarınızdan kalıcı olarak silebilirsiniz. AllTripX,
              topluluk kurallarını ihlal eden hesapları askıya alma veya sonlandırma hakkını saklı tutar.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-white">5. İletişim</h2>
            <p>
              Kullanım koşullarıyla ilgili tüm sorularınız için{" "}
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

