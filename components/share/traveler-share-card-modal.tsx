"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Download,
  Globe2,
  Home,
  Link2,
  MapPin,
  Plane,
  Share2,
  ShieldCheck,
  Smartphone,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/context";
import { OfficialSocialLinks } from "@/components/social/official-social-links";
import { SocialShowcaseOptIn } from "@/components/social/social-showcase-optin";
import {
  countryCodeToFlagEmoji,
  normalizeCountryKey,
  renderTravelerShareCardCanvas,
  resolveScopedCardView,
  type CountryPolygonsMap,
  type ShareCardFormat,
  type ShareCardScope,
  type TravelerShareCardData,
} from "@/lib/share/traveler-card";

let cachedWorldPolygons: CountryPolygonsMap | null = null;
let polygonsFetchPromise: Promise<CountryPolygonsMap | null> | null = null;

async function loadWorldPolygons(): Promise<CountryPolygonsMap | null> {
  if (cachedWorldPolygons) return cachedWorldPolygons;
  if (!polygonsFetchPromise) {
    polygonsFetchPromise = fetch("/data/world-countries-simple.json")
      .then((res) => (res.ok ? (res.json() as Promise<CountryPolygonsMap>) : null))
      .then((data) => {
        if (data) cachedWorldPolygons = data;
        return data;
      })
      .catch(() => null)
      .finally(() => {
        polygonsFetchPromise = null;
      });
  }
  return polygonsFetchPromise;
}

interface TravelerShareCardModalProps {
  open: boolean;
  onClose: () => void;
  data: TravelerShareCardData;
}

export function TravelerShareCardModal({
  open,
  onClose,
  data,
}: TravelerShareCardModalProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const normalizedLocale: "tr" | "en" = isEn ? "en" : "tr";

  const [mounted, setMounted] = useState(false);
  const [format, setFormat] = useState<ShareCardFormat>("story");
  const [scope, setScope] = useState<ShareCardScope>("all");
  const [worldPolygons, setWorldPolygons] = useState<CountryPolygonsMap | null>(
    () => cachedWorldPolygons
  );
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sharing, setSharing] = useState(false);

  const visitedCountries = useMemo(
    () => data.visitedCountriesSummary || [],
    [data.visitedCountriesSummary]
  );
  const homeCode = normalizeCountryKey(data.baseCountry || "TR") || "TR";
  const abroadCountries = useMemo(
    () => visitedCountries.filter((c) => normalizeCountryKey(c.countryCode) !== homeCode),
    [visitedCountries, homeCode]
  );

  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(
    () => abroadCountries[0]?.countryCode || visitedCountries[0]?.countryCode || homeCode
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!worldPolygons) {
      loadWorldPolygons().then((loaded) => {
        if (loaded) setWorldPolygons(loaded);
      });
    }
  }, [open, worldPolygons]);

  useEffect(() => {
    if (!open || !mounted) return;
    const canvas = canvasRef.current || document.createElement("canvas");
    canvasRef.current = canvas;
    renderTravelerShareCardCanvas(
      canvas,
      data,
      format,
      normalizedLocale,
      scope,
      selectedCountryCode,
      worldPolygons
    );
    try {
      setPreviewUrl(canvas.toDataURL("image/png"));
    } catch {
      setPreviewUrl("");
    }
  }, [open, mounted, data, format, normalizedLocale, scope, selectedCountryCode, worldPolygons]);

  if (!open || !mounted) return null;

  const view = resolveScopedCardView(data, scope, selectedCountryCode, normalizedLocale);
  const safeSlug = (data.username || "traveler").replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase();
  const scopeSlug =
    scope === "country" ? (selectedCountryCode || "country").toLowerCase() : scope;
  const fileName = `alltripx-${scopeSlug}-${format}-${safeSlug || "card"}.png`;
  const homeFlag = countryCodeToFlagEmoji(homeCode);

  async function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    try {
      await navigator.clipboard.writeText(view.shareUrl.fullUrl);
    } catch {
      // ignore clipboard errors
    }
    toast.success(
      isEn
        ? `Card downloaded & ${view.shareUrl.displayUrl} copied! Paste into Instagram Story's Link sticker.`
        : `Kart indirildi ve ${view.shareUrl.displayUrl} linki panoya kopyalandı! Instagram Hikaye'de "Bağlantı" çıkartmasına yapıştırabilirsin.`
    );
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(view.shareUrl.fullUrl);
      setCopiedLink(true);
      toast.success(
        isEn
          ? `Link copied (${view.shareUrl.displayUrl})! Paste into Story Link sticker or WhatsApp.`
          : `Link kopyalandı (${view.shareUrl.displayUrl})! Instagram Bağlantı etiketine veya WhatsApp'a yapıştırabilirsin.`
      );
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      toast.info(view.shareUrl.fullUrl);
    }
  }

  async function handleNativeShare() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSharing(true);

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );

      if (blob && typeof navigator !== "undefined" && typeof navigator.share === "function") {
        const file = new File([blob], fileName, { type: "image/png" });
        const canShareFiles =
          typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

        if (canShareFiles) {
          await navigator.share({
            files: [file],
            title: isEn ? "My AllTripX Traveler Card" : "AllTripX Gezgin Karnem",
            text: view.shareCaption,
          });
          setSharing(false);
          return;
        }
      }

      handleDownload();
      try {
        await navigator.clipboard.writeText(view.shareCaption);
      } catch {
        // ignore
      }
      toast.info(
        isEn
          ? "Card saved & caption copied — paste directly into your Story or chat!"
          : "Kart indirildi ve paylaşım metni kopyalandı — doğrudan Hikaye veya sohbete yapıştırabilirsin!"
      );
    } catch (err) {
      if (!(err instanceof Error && err.name === "AbortError")) {
        handleDownload();
      }
    } finally {
      setSharing(false);
    }
  }

  async function handleCopyCaption() {
    try {
      await navigator.clipboard.writeText(view.shareCaption);
      setCopiedCaption(true);
      toast.success(isEn ? "Share caption copied!" : "Paylaşım metni kopyalandı!");
      setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      toast.info(view.shareCaption);
    }
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-[9998] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? "Shareable Traveler Story Card" : "Paylaşılabilir Gezgin Hikaye Kartı"}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-3xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden my-auto">
        {/* Üst Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-base sm:text-lg font-black text-white truncate">
              {isEn ? "📸 Shareable Traveler Card" : "📸 Gezgin Hikaye Kartı"}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              {isEn
                ? "Switch between All, Abroad, Domestic, or any visited country map."
                : "Tümü, Yurtdışı, Yurtiçi veya gezdiğin özel bir ülkenin haritasını seçip paylaş."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? "Close" : "Kapat"}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="p-4 sm:p-6 space-y-3.5">
          {/* 1. Kapsam Seçici: Tümü / Yurtdışı / Yurtiçi / Ülke Seç (Kural 13: flex-wrap) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                scope === "all"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              <Globe2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "All World" : "Tümü"}</span>
            </button>

            <button
              type="button"
              onClick={() => setScope("international")}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                scope === "international"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              <Plane className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Abroad" : "Yurtdışı"}</span>
            </button>

            <button
              type="button"
              onClick={() => setScope("domestic")}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                scope === "domestic"
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isEn ? `Domestic ${homeFlag}` : `Yurtiçi ${homeFlag}`}
              </span>
            </button>

            {visitedCountries.length > 0 && (
              <button
                type="button"
                onClick={() => setScope("country")}
                className={`inline-flex items-center gap-1.5 min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                  scope === "country"
                    ? "bg-emerald-500 text-slate-950 border-emerald-400"
                    : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                }`}
              >
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? "Pick Country" : "Ülke Seç"}</span>
              </button>
            )}
          </div>

          {/* Özel Ülke Seçici (yalnızca "Ülke Seç" aktifken) */}
          {scope === "country" && visitedCountries.length > 0 && (
            <div className="p-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto">
              {visitedCountries.map((c) => {
                const selected = normalizeCountryKey(selectedCountryCode) === normalizeCountryKey(c.countryCode);
                return (
                  <button
                    key={c.countryCode}
                    type="button"
                    onClick={() => setSelectedCountryCode(c.countryCode)}
                    className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
                      selected
                        ? "bg-cyan-500/20 text-cyan-200 border-cyan-400"
                        : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <span>{countryCodeToFlagEmoji(c.countryCode)}</span>
                    <span>{c.countryName}</span>
                    <span className="text-[10px] opacity-75">({c.cityCount})</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 2. Format Seçici + Gizlilik Rozeti */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFormat("story")}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                  format === "story"
                    ? "bg-gradient-to-r from-cyan-400 to-teal-300 text-slate-950 border-cyan-300"
                    : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? "Story (9:16)" : "Dikey Hikaye (9:16)"}</span>
              </button>

              <button
                type="button"
                onClick={() => setFormat("square")}
                className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                  format === "square"
                    ? "bg-gradient-to-r from-cyan-400 to-teal-300 text-slate-950 border-cyan-300"
                    : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                }`}
              >
                <Square className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? "Square (1:1)" : "Kare Kart (1:1)"}</span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Zero PII" : "Sıfır Kişisel Veri"}</span>
            </span>
          </div>

          {/* 3. Canlı PNG Önizleme */}
          <div className="flex items-center justify-center bg-slate-950/85 border border-slate-800 rounded-2xl p-3">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt={isEn ? "AllTripX Traveler Card Preview" : "AllTripX Gezgin Kartı Önizlemesi"}
                className={`rounded-2xl shadow-2xl border border-slate-800 object-contain ${
                  format === "story" ? "max-h-[420px] w-auto" : "max-h-[360px] w-auto"
                }`}
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                {isEn ? "Generating card..." : "Kart hazırlanıyor..."}
              </div>
            )}
          </div>

          {/* 4. Aksiyon Butonları */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={sharing || !previewUrl}
              onClick={handleNativeShare}
              className="flex-1 min-w-[165px] inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 disabled:opacity-60 text-slate-950 text-xs sm:text-sm font-black shadow-lg shadow-cyan-500/20 cursor-pointer"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>{isEn ? "Share (Story / WhatsApp)" : "Paylaş (Hikaye / WhatsApp)"}</span>
            </button>

            <button
              type="button"
              disabled={!previewUrl}
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0 text-cyan-400" />
              <span>{isEn ? "Download PNG" : "PNG İndir"}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-bold cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Link2 className="w-4 h-4" />
              )}
              <span>{isEn ? "Copy Link" : "Linki Kopyala"}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCaption}
              className="inline-flex items-center justify-center gap-1.5 min-h-[48px] px-3 py-2.5 rounded-2xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
            >
              {copiedCaption ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4 text-slate-400" />
              )}
              <span>{isEn ? "Caption" : "Metin"}</span>
            </button>
          </div>

          {/* 5. Instagram Story Tıklanabilir Link İpucu + @alltripx Etiket */}
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 px-3.5 py-2.5 text-[11px] text-slate-400 leading-relaxed space-y-2">
            <div>
              {isEn ? (
                <>
                  <span className="text-cyan-300 font-bold">💡 Clickable Link Tip:</span> The card includes a scannable{" "}
                  <strong className="text-slate-200">QR code</strong>. On Instagram Story, paste your auto-copied link into{" "}
                  <strong className="text-slate-200">Stickers → Link</strong> and tag{" "}
                  <strong className="text-pink-300">@alltripx</strong> so we can repost you!
                </>
              ) : (
                <>
                  <span className="text-cyan-300 font-bold">💡 Tıklanabilir Link İpucu:</span> Kartta taranabilir{" "}
                  <strong className="text-slate-200">QR kod</strong> bulunur. Instagram Hikaye&apos;de linki{" "}
                  <strong className="text-slate-200">Çıkartmalar → Bağlantı</strong> etiketine yapıştır ve{" "}
                  <strong className="text-pink-300">@alltripx</strong> etiketle, biz de paylaşalım!
                </>
              )}
            </div>
            <OfficialSocialLinks isEn={isEn} variant="compact" />
          </div>

          {/* 6. Kartımı @alltripx Hesaplarında Paylaşabilirsin (İsteğe Bağlı Açık Rıza) */}
          <SocialShowcaseOptIn
            defaultScope={scope}
            defaultCountryCode={scope === "country" ? selectedCountryCode : null}
            compact
          />
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
