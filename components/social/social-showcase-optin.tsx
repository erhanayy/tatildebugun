"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/context";
import {
  getMySocialShowcaseRequest,
  upsertMySocialShowcaseRequest,
  withdrawMySocialShowcaseRequest,
} from "@/lib/actions/social-showcase";
import type {
  SocialDisplayMode,
  SocialShowcaseRequestDTO,
} from "@/lib/constants/social";
import type { ShareCardScope } from "@/lib/share/traveler-card";

interface SocialShowcaseOptInProps {
  defaultScope?: ShareCardScope;
  defaultCountryCode?: string | null;
  compact?: boolean;
}

export function SocialShowcaseOptIn({
  defaultScope = "all",
  defaultCountryCode = null,
  compact = false,
}: SocialShowcaseOptInProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [existing, setExisting] = useState<SocialShowcaseRequestDTO | null>(null);

  const [consentChecked, setConsentChecked] = useState(false);
  const [allowHomepage, setAllowHomepage] = useState(true);
  const [displayMode, setDisplayMode] = useState<SocialDisplayMode>("username_only");
  const [shareAvatar, setShareAvatar] = useState(false);
  const [shareUsername, setShareUsername] = useState(true);
  const [instagramHandle, setInstagramHandle] = useState("");
  const [xHandle, setXHandle] = useState("");
  const [facebookHandle, setFacebookHandle] = useState("");
  const [youtubeHandle, setYoutubeHandle] = useState("");
  const [userNote, setUserNote] = useState("");

  useEffect(() => {
    let alive = true;
    getMySocialShowcaseRequest()
      .then((res) => {
        if (!alive) return;
        setExisting(res);
        if (res) {
          setConsentChecked(res.consentGranted && res.status !== "withdrawn");
          setAllowHomepage(res.allowHomepageShowcase);
          setDisplayMode(res.displayMode);
          setShareAvatar(Boolean(res.shareAvatar));
          setShareUsername(Boolean(res.shareUsername));
          setInstagramHandle(res.instagramHandle || "");
          setXHandle(res.xHandle || "");
          setFacebookHandle(res.facebookHandle || "");
          setYoutubeHandle(res.youtubeHandle || "");
          setUserNote(res.userNote || "");
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const isActiveOptIn = Boolean(
    existing && existing.consentGranted && existing.status !== "withdrawn"
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consentChecked) {
      toast.error(
        isEn
          ? "Please confirm your sharing consent first."
          : "Lütfen önce paylaşım onay kutusunu işaretleyin."
      );
      return;
    }

    setSaving(true);
    try {
      const res = await upsertMySocialShowcaseRequest({
        consentGranted: true,
        allowHomepageShowcase: allowHomepage,
        cardScope: defaultScope,
        countryCode: defaultScope === "country" ? defaultCountryCode : null,
        displayMode,
        shareAvatar,
        shareUsername,
        instagramHandle: instagramHandle.trim() || null,
        xHandle: xHandle.trim() || null,
        facebookHandle: facebookHandle.trim() || null,
        youtubeHandle: youtubeHandle.trim() || null,
        userNote: userNote.trim() || null,
      });

      if (!res.success || !res.data) {
        toast.error(res.error || (isEn ? "Could not save request." : "Talep kaydedilemedi."));
        return;
      }

      setExisting(res.data);
      setExpanded(false);
      toast.success(
        isEn
          ? "You're in the @alltripx spotlight queue! We'll notify you when featured."
          : "Harika! Kartın @alltripx paylaşım sırasına alındı. Paylaşıldığında bildirim göndereceğiz!"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleWithdraw() {
    setWithdrawing(true);
    try {
      const res = await withdrawMySocialShowcaseRequest();
      if (!res.success || !res.data) {
        toast.error(res.error || (isEn ? "Could not withdraw consent." : "Onay geri çekilemedi."));
        return;
      }
      setExisting(res.data);
      setConsentChecked(false);
      setExpanded(false);
      toast.info(
        isEn
          ? "Your sharing consent has been withdrawn and removed from the showcase."
          : "Paylaşım onayın geri çekildi ve vitrin sırasından kaldırıldı."
      );
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <div
      className={`rounded-2xl border transition-colors ${
        isActiveOptIn
          ? "bg-gradient-to-br from-emerald-950/40 via-slate-900/90 to-slate-950 border-emerald-500/35"
          : "bg-gradient-to-br from-amber-950/25 via-slate-900/90 to-slate-950 border-amber-500/30"
      } ${compact ? "p-3.5" : "p-4 sm:p-5"}`}
    >
      {/* Üst Başlık & Aç/Kapa */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 text-left cursor-pointer min-h-[44px]"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isActiveOptIn
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-amber-500/15 border-amber-500/40 text-amber-300"
            }`}
          >
            {isActiveOptIn ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs sm:text-sm font-extrabold text-white">
                {isEn
                  ? "Feature My Card on @alltripx"
                  : "Kartımı @alltripx Hesaplarında Paylaşabilirsin"}
              </span>
              {!loading && isActiveOptIn && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-black text-emerald-200">
                  {existing?.status === "featured"
                    ? isEn
                      ? "Featured 🎉"
                      : "Paylaşıldı 🎉"
                    : isEn
                    ? "In Queue ✓"
                    : "Onaylı • Sırada ✓"}
                </span>
              )}
              {!loading && existing?.showOnHomepage && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[10px] font-black text-amber-200">
                  {isEn ? "Homepage Spotlight ⭐" : "Ana Sayfa Vitrini ⭐"}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              {isActiveOptIn
                ? isEn
                  ? "You opted in to be tagged on @alltripx official channels. Tap to edit handles or withdraw anytime."
                  : "Onayın aktif. Sosyal medya @adresini güncellemek veya onayı tek tıkla geri çekmek için tıkla."
                : isEn
                ? "Optional: Let @alltripx share your Traveler Card & tag your social handle (Instagram, X, Facebook, YouTube)."
                : "İsteğe bağlı: Puan & Gezi Kartının @alltripx resmi hesaplarında seni etiketleyerek paylaşılmasına izin ver."}
            </p>
          </div>
        </div>

        <span className="w-8 h-8 rounded-lg bg-slate-800/80 text-slate-300 flex items-center justify-center shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {/* Paylaşılan Post Linki varsa hemen göster */}
      {existing?.featuredPostUrl && isActiveOptIn && !expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-emerald-300">
            {isEn ? "🎉 Your card was featured by @alltripx!" : "🎉 Kartın @alltripx'te paylaşıldı!"}
          </span>
          <a
            href={existing.featuredPostUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-200 text-[11px] font-bold"
          >
            <span>{isEn ? "View Post" : "Paylaşımı Gör"}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* Açılır Form */}
      {expanded && (
        <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-slate-800 space-y-3.5">
          {/* Etiketlenecek Sosyal Medya Hesapları (Tümü opsiyonel) */}
          <div className="space-y-2">
            <div className="text-[11px] font-extrabold text-slate-200">
              {isEn
                ? "Your Social Handles to Tag (All Optional)"
                : "Seni Etiketlememiz İçin Sosyal Hesapların (Tümü İsteğe Bağlı)"}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-400">Instagram</span>
                <input
                  type="text"
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@kullaniciadin"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs text-white placeholder:text-slate-600 outline-none"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-400">X (Twitter)</span>
                <input
                  type="text"
                  value={xHandle}
                  onChange={(e) => setXHandle(e.target.value)}
                  placeholder="@kullaniciadin"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs text-white placeholder:text-slate-600 outline-none"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-400">Facebook</span>
                <input
                  type="text"
                  value={facebookHandle}
                  onChange={(e) => setFacebookHandle(e.target.value)}
                  placeholder="facebook.com/..."
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs text-white placeholder:text-slate-600 outline-none"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-400">YouTube</span>
                <input
                  type="text"
                  value={youtubeHandle}
                  onChange={(e) => setYoutubeHandle(e.target.value)}
                  placeholder="@kanaladin"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs text-white placeholder:text-slate-600 outline-none"
                />
              </label>
            </div>
          </div>

          {/* Kişisel Veri & Gizlilik Tercihleri (İsim, Fotoğraf, Kullanıcı Kodu) */}
          <div className="space-y-3 rounded-2xl bg-slate-950/70 border border-slate-800 p-3.5">
            <div className="space-y-1.5">
              <div className="text-[11px] font-extrabold text-slate-200">
                {isEn
                  ? "1. Name Shown on Shared Card & Web Spotlight"
                  : "1. Kartta ve Web Vitrininde Görünecek İsim"}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDisplayMode("anonymous");
                    setShareUsername(false);
                    setShareAvatar(false);
                  }}
                  className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    displayMode === "anonymous"
                      ? "bg-emerald-500/20 text-emerald-200 border-emerald-400"
                      : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {isEn ? "🕶️ No Name (Anonymous)" : "🕶️ İsimsiz (Anonim / No Name)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDisplayMode("username_only");
                    setShareUsername(true);
                  }}
                  className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    displayMode === "username_only"
                      ? "bg-cyan-500/20 text-cyan-200 border-cyan-400"
                      : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {isEn ? "🏷️ Only @username" : "🏷️ Sadece Kullanıcı Kodum (@username)"}
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode("full_name")}
                  className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    displayMode === "full_name"
                      ? "bg-cyan-500/20 text-cyan-200 border-cyan-400"
                      : "bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {isEn ? "👤 My Full Name" : "👤 Adım Soyadım"}
                </button>
              </div>
            </div>

            {/* 2. Profil Fotoğrafı Paylaş / Paylaşma */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              <div className="space-y-0.5 min-w-[180px] flex-1">
                <div className="text-[11px] font-bold text-slate-200">
                  {isEn ? "2. Share My Profile Photo" : "2. Profil Fotoğrafımı Paylaş"}
                </div>
                <p className="text-[10px] text-slate-500">
                  {isEn
                    ? "Off by default — when off, a neutral globe icon is shown instead of your photo."
                    : "Varsayılan kapalıdır — kapalıyken fotoğrafın yerine anonim gezgin simgesi görünür."}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShareAvatar(false)}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                    !shareAvatar
                      ? "bg-slate-800 text-white border-slate-600"
                      : "bg-slate-950 text-slate-500 border-slate-800"
                  }`}
                >
                  {isEn ? "Don't Share" : "Paylaşma"}
                </button>
                <button
                  type="button"
                  onClick={() => setShareAvatar(true)}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                    shareAvatar
                      ? "bg-cyan-500/20 text-cyan-200 border-cyan-400"
                      : "bg-slate-950 text-slate-500 border-slate-800"
                  }`}
                >
                  {isEn ? "Share" : "Paylaş"}
                </button>
              </div>
            </div>

            {/* 3. Kullanıcı Kodu (@username) & Harita Linki Paylaş / Paylaşma */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
              <div className="space-y-0.5 min-w-[180px] flex-1">
                <div className="text-[11px] font-bold text-slate-200">
                  {isEn
                    ? "3. Share My Username (@code) & Public Map Link"
                    : "3. Kullanıcı Kodumu (@username) ve Harita Linkimi Paylaş"}
                </div>
                <p className="text-[10px] text-slate-500">
                  {isEn
                    ? "When off, your @username and /u/@username map link are completely hidden (generic alltripx.com link is used)."
                    : "Kapalıyken @kullanıcıadın ve /u/@kullanıcıadın harita linkin gizlenir (genel alltripx.com linki kullanılır)."}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setShareUsername(false);
                    if (displayMode === "username_only") {
                      setDisplayMode("anonymous");
                    }
                  }}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                    !shareUsername
                      ? "bg-slate-800 text-white border-slate-600"
                      : "bg-slate-950 text-slate-500 border-slate-800"
                  }`}
                >
                  {isEn ? "Don't Share" : "Paylaşma"}
                </button>
                <button
                  type="button"
                  onClick={() => setShareUsername(true)}
                  className={`min-h-[38px] px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                    shareUsername
                      ? "bg-cyan-500/20 text-cyan-200 border-cyan-400"
                      : "bg-slate-950 text-slate-500 border-slate-800"
                  }`}
                >
                  {isEn ? "Share" : "Paylaş"}
                </button>
              </div>
            </div>
          </div>

          {/* Kısa Gezgin Notu */}
          <label className="space-y-1 block">
            <span className="text-[11px] font-bold text-slate-400">
              {isEn
                ? "Short Traveler Quote (Optional, max 280 chars)"
                : "Kısa Gezgin Notu (İsteğe bağlı — ör. En sevdiğim şehir Roma!)"}
            </span>
            <textarea
              rows={2}
              maxLength={280}
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              placeholder={
                isEn
                  ? "My favorite route so far is Rome & Kyoto!"
                  : "En unutulmaz rotam Roma & Kapadokya oldu!"
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 focus:border-cyan-500 text-xs text-white placeholder:text-slate-600 outline-none resize-none"
            />
          </label>

          {/* Ana Sayfa Vitrini Tercihi */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={allowHomepage}
              onChange={(e) => setAllowHomepage(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-amber-400 shrink-0"
            />
            <span className="text-[11px] text-slate-300 leading-relaxed">
              {isEn
                ? "Also allow my card to appear in the \"Featured Travelers of the Week\" spotlight on alltripx.com."
                : "Kartım alltripx.com ana sayfasındaki \"Haftanın Öne Çıkan Gezginleri\" vitrininde de gösterilebilir."}
            </span>
          </label>

          {/* Zorunlu KVKK / Açık Rıza Onayı */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/35 cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-400 shrink-0"
            />
            <span className="text-[11px] text-emerald-100 leading-relaxed">
              <strong className="inline-flex items-center gap-1 text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 inline" />
                {isEn ? "Explicit Consent:" : "Açık Onay:"}
              </strong>{" "}
              {isEn
                ? "I allow AllTripX to share my Traveler Score & Map Card (without email/phone) on official @alltripx social channels and tag the handles I provided. I can withdraw anytime."
                : "E-posta ve telefonum paylaşılmaksızın, Puan & Gezi Haritası Kartımın resmi @alltripx sosyal medya hesaplarında (Instagram, X, Facebook, YouTube) ve verdiğim kullanıcı adlarıyla etiketlenerek paylaşılmasına onay veriyorum. İstediğim zaman geri çekebilirim."}
            </span>
          </label>

          {/* Aksiyon Butonları */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving || !consentChecked}
              className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 disabled:opacity-50 text-slate-950 text-xs font-black cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {isActiveOptIn
                  ? isEn
                    ? "Update My Consent & Handles"
                    : "Tercih & Adreslerimi Güncelle"
                  : isEn
                  ? "Approve & Join @alltripx Queue"
                  : "Onayla & Paylaşım Sırasına Gir"}
              </span>
            </button>

            {isActiveOptIn && (
              <button
                type="button"
                disabled={withdrawing}
                onClick={handleWithdraw}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {withdrawing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>{isEn ? "Withdraw Consent" : "Onayı Geri Çek"}</span>
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

