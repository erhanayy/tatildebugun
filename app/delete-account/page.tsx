"use client";

import Link from "next/link";
import { AlertTriangle, CheckCircle2, Mail, ArrowRight } from "lucide-react";
import { PublicPageShell } from "@/components/legal/public-page-shell";
import { useTranslation } from "@/lib/i18n/context";

export default function DeleteAccountInfoPage() {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  return (
    <PublicPageShell
      titleTr="Hesap ve Kişisel Veri Silme Rehberi"
      titleEn="Account & Personal Data Deletion Guide"
      subtitleTr="AllTripX hesabınızı ve bağlı tüm kişisel verilerinizi istediğiniz zaman uygulama içinden anında ve kalıcı olarak silebilirsiniz."
      subtitleEn="You can permanently delete your AllTripX account and all associated personal data directly inside the app at any time."
      activeRoute="delete-account"
    >
      <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-800/60 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <p className="text-xs text-rose-200 leading-relaxed">
          {isEn
            ? "Account deletion is permanent and irreversible. Once confirmed, your profile, travel map pins, routes, visited places, messages, connections, and points ledger are permanently removed."
            : "Hesap silme işlemi kalıcıdır ve geri alınamaz. Onayladığınızda profiliniz, harita pinleriniz, rotalarınız, görülen mekanlarınız, mesajlarınız, bağlantılarınız ve puan defteriniz kalıcı olarak silinir."}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">
          {isEn ? "Option 1: Instant In-App Deletion (Recommended)" : "1. Seçenek: Uygulama İçinden Anında Silme (Önerilen)"}
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-slate-300">
          <li>{isEn ? "Sign in to your AllTripX account (Web, iOS, or Android)." : "AllTripX hesabınıza giriş yapın (Web, iOS veya Android)."}</li>
          <li>{isEn ? "Open Profile Settings (/profile)." : "Profil Ayarları (/profile) sayfasını açın."}</li>
          <li>{isEn ? "Scroll to the bottom Danger Zone card and tap Delete My Account." : "Sayfanın en altındaki Tehlikeli Bölge kartından Hesabımı Kalıcı Olarak Sil butonuna dokunun."}</li>
          <li>{isEn ? "Enter your password and type DELETE (or SİL) to confirm. Your account and data are deleted immediately." : "Parolanızı girip onay kelimesini (SİL veya DELETE) yazarak onaylayın. Hesabınız ve tüm verileriniz anında silinir."}</li>
        </ol>

        <div className="pt-2">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors min-h-[44px]"
          >
            <span>{isEn ? "Go to Profile Settings" : "Profil Ayarlarına Git"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-white">
          {isEn ? "Data Deleted Upon Account Removal" : "Silinen Veriler Nelerdir?"}
        </h2>
        <ul className="space-y-2">
          {(isEn
            ? [
                "Profile identity (name, username, email, phone number, avatar, bio)",
                "All map visits/pins, planned & completed routes, stops, and visited city places",
                "Friend/family connections, route radar matches, direct messages, comments, and reactions",
                "Explorer points ledger, badges, login logs, and contract acceptance records",
              ]
            : [
                "Profil kimliği (ad soyad, kullanıcı adı, e-posta, telefon numarası, profil fotoğrafı, biyografi)",
                "Tüm harita pinleri, planlanan ve tamamlanan rotalar, duraklar ve görülen şehir mekanları",
                "Arkadaş/aile bağlantıları, rota eşleşmeleri, doğrudan mesajlar, yorumlar ve reaksiyonlar",
                "Gezgin puan defteri, rozetler, giriş kayıtları ve sözleşme onay kayıtları",
              ]
          ).map((item) => (
            <li key={item} className="flex items-start gap-2 text-xs text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">
          {isEn ? "Option 2: Request Deletion via Email" : "2. Seçenek: E-posta ile Silme Talebi"}
        </h2>
        <p className="text-xs text-slate-300">
          {isEn
            ? "If you cannot access your account, send a deletion request from your registered email address to hello@alltripx.com with the subject 'Account Deletion Request'. Your request will be processed within 72 hours."
            : "Hesabınıza erişemiyorsanız, kayıtlı e-posta adresinizden 'Hesap Silme Talebi' başlığıyla hello@alltripx.com adresine e-posta gönderebilirsiniz. Talebiniz en geç 72 saat içinde işleme alınır."}
        </p>
        <a
          href="mailto:hello@alltripx.com?subject=Account%20Deletion%20Request"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-bold transition-colors min-h-[44px]"
        >
          <Mail className="w-4 h-4" />
          <span>hello@alltripx.com</span>
        </a>
      </section>
    </PublicPageShell>
  );
}

