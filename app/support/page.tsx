"use client";

import Link from "next/link";
import { Mail, MessageSquare, ShieldCheck, Trash2 } from "lucide-react";
import { PublicPageShell } from "@/components/legal/public-page-shell";
import { useTranslation } from "@/lib/i18n/context";

export default function SupportPage() {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  return (
    <PublicPageShell
      titleTr="AllTripX Destek ve Yardım Merkezi"
      titleEn="AllTripX Support & Help Center"
      subtitleTr="Hesabınız, seyahat haritanız veya mobil uygulamalar hakkında her türlü soru ve destek talebiniz için yanınızdayız."
      subtitleEn="We are here to help with your account, travel map, route radar, and mobile apps."
      activeRoute="support"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-cyan-400 font-bold">
            <Mail className="w-5 h-5" />
            <span>{isEn ? "Direct Email Support" : "E-posta Desteği"}</span>
          </div>
          <p className="text-xs text-slate-400">
            {isEn
              ? "Average response time is within 24 hours."
              : "Taleplerinize ortalama 24 saat içinde dönüş yapılır."}
          </p>
          <a
            href="mailto:hello@alltripx.com"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors min-h-[44px]"
          >
            hello@alltripx.com
          </a>
        </div>

        <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-rose-400 font-bold">
            <Trash2 className="w-5 h-5" />
            <span>{isEn ? "Account & Data Deletion" : "Hesap ve Veri Silme"}</span>
          </div>
          <p className="text-xs text-slate-400">
            {isEn
              ? "Delete your account instantly in Profile or view full deletion instructions."
              : "Hesabınızı Profil ekranından anında silebilir veya silme rehberini inceleyebilirsiniz."}
          </p>
          <Link
            href="/delete-account"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors min-h-[44px]"
          >
            {isEn ? "View Deletion Guide" : "Silme Rehberini Gör"}
          </Link>
        </div>
      </div>

      <section className="space-y-3 pt-2">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-cyan-400" />
          <span>{isEn ? "Frequently Asked Questions" : "Sık Sorulan Sorular"}</span>
        </h2>

        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <h3 className="font-bold text-white text-sm">
              {isEn ? "I didn't receive my verification email (OTP)." : "Doğrulama kodum (OTP) e-posta kutuma gelmedi."}
            </h3>
            <p className="text-xs text-slate-400">
              {isEn
                ? "Please check your Spam/Junk folder (especially for Hotmail/Outlook addresses). If it is still missing, tap Resend Code or write to hello@alltripx.com."
                : "Lütfen Spam / Gereksiz klasörünüzü (özellikle Hotmail/Outlook hesaplarında) kontrol edin. Hâlâ göremiyorsanız Kodu Yeniden Gönder butonunu kullanın veya hello@alltripx.com adresine yazın."}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <h3 className="font-bold text-white text-sm">
              {isEn ? "How do I report inappropriate content or block a traveler?" : "Uygunsuz bir paylaşımı nasıl bildirir veya kullanıcıyı engellerim?"}
            </h3>
            <p className="text-xs text-slate-400">
              {isEn
                ? "Open the three-dot menu (⋮) on any post in Explore Feed to Report Content, Hide Traveler (Mute), or Disconnect immediately. Our moderation team reviews every report within 24 hours."
                : "Gezgin Akışı'ndaki herhangi bir gönderinin sağ üstündeki üç nokta (⋮) menüsünden İçeriği Bildir, Gezgini Gizle veya İlişkiyi Kes seçeneklerini anında kullanabilirsiniz."}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-1">
            <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{isEn ? "Are my photos uploaded during GPS matching?" : "GPS fotoğraf eşleştirme sırasında fotoğraflarım sunucuya yükleniyor mu?"}</span>
            </h3>
            <p className="text-xs text-slate-400">
              {isEn
                ? "No. EXIF GPS coordinates are read locally inside your device browser/app. Your photos remain private on your phone."
                : "Hayır. Fotoğraflardaki EXIF GPS koordinatları tamamen cihazınızın içinde okunur; fotoğraf dosyaları sunucuya gönderilmez."}
            </p>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}

