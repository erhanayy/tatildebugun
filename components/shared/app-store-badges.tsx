"use client";

import React, { useEffect, useState } from "react";
import { Smartphone, Sparkles } from "lucide-react";
import {
  getAppStoreConfig,
  isCapacitorNativeEnvironment,
} from "@/lib/constants/app-stores";

function GooglePlayIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#34A853"
        d="M3.61 1.814L13.793 12 3.61 22.186a1.73 1.73 0 0 1-.61-1.32V3.134c0-.51.224-.99.61-1.32z"
      />
      <path
        fill="#4285F4"
        d="M17.345 8.448L5.302 1.503a1.75 1.75 0 0 0-1.692.311L13.793 12l3.552-3.552z"
      />
      <path
        fill="#FBBC05"
        d="M20.388 10.203l-3.043-1.755L13.793 12l3.552 3.552 3.043-1.755c1.149-.663 1.149-2.931 0-3.594z"
      />
      <path
        fill="#EA4335"
        d="M13.793 12L3.61 22.186a1.75 1.75 0 0 0 1.692.311l12.043-6.945L13.793 12z"
      />
    </svg>
  );
}

function AppleLogoIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
    </svg>
  );
}

interface AppStoreBadgesProps {
  isEn: boolean;
  variant?: "compact" | "banner";
  align?: "center" | "left";
  className?: string;
}

export function AppStoreBadges({
  isEn,
  variant = "compact",
  align = "center",
  className = "",
}: AppStoreBadgesProps) {
  const [isNative, setIsNative] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);

  useEffect(() => {
    if (isCapacitorNativeEnvironment()) {
      setIsNative(true);
    }
  }, []);

  // Android veya iOS native uygulama içinde mağaza indirme butonlarını gizle (Apple Guideline 2.3.10 & temiz UX)
  if (isNative) return null;

  const stores = getAppStoreConfig();
  const isIosLive = stores.ios.status === "live" && Boolean(stores.ios.url);

  const buttonsBlock = (
    <div
      className={`flex flex-wrap items-center gap-2.5 ${
        align === "left" ? "justify-start" : "justify-center"
      }`}
    >
      {/* Google Play — Aktif Resmi Mağaza Linki */}
      <a
        href={stores.android.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={isEn ? "Get AllTripX on Google Play" : "AllTripX'i Google Play'den İndir"}
        className="group inline-flex items-center gap-2.5 min-h-[48px] px-4 py-2 rounded-xl bg-slate-950/95 hover:bg-slate-900 border border-slate-700 hover:border-emerald-400/60 shadow-md shadow-black/25 transition-all"
      >
        <GooglePlayIcon className="w-6 h-6 shrink-0 transition-transform group-hover:scale-105" />
        <div className="flex flex-col items-start text-left leading-tight">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-emerald-300 transition-colors">
            {isEn ? "GET IT ON" : "HEMEN İNDİR"}
          </span>
          <span className="text-sm font-extrabold text-white">Google Play</span>
        </div>
      </a>

      {/* Apple App Store — Live veya Zarif "Yakında / Coming Soon" */}
      {isIosLive && stores.ios.url ? (
        <a
          href={stores.ios.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isEn ? "Download AllTripX on the App Store" : "AllTripX'i App Store'dan İndir"}
          className="group inline-flex items-center gap-2.5 min-h-[48px] px-4 py-2 rounded-xl bg-slate-950/95 hover:bg-slate-900 border border-slate-700 hover:border-cyan-400/60 shadow-md shadow-black/25 transition-all"
        >
          <AppleLogoIcon className="w-6 h-6 text-white shrink-0 transition-transform group-hover:scale-105" />
          <div className="flex flex-col items-start text-left leading-tight">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-cyan-300 transition-colors">
              {isEn ? "DOWNLOAD ON THE" : "APP STORE'DAN"}
            </span>
            <span className="text-sm font-extrabold text-white">App Store</span>
          </div>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setShowIosTip((prev) => !prev)}
          aria-expanded={showIosTip}
          aria-label={
            isEn ? "AllTripX for iOS — Coming Soon on App Store" : "AllTripX iOS — Yakında App Store'da"
          }
          className="group inline-flex items-center gap-2.5 min-h-[48px] px-4 py-2 rounded-xl bg-slate-950/70 hover:bg-slate-900/90 border border-slate-800 hover:border-slate-600 text-slate-300 transition-all cursor-pointer"
        >
          <AppleLogoIcon className="w-6 h-6 text-slate-300 group-hover:text-white shrink-0 transition-colors" />
          <div className="flex flex-col items-start text-left leading-tight">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              <Sparkles className="w-2.5 h-2.5 shrink-0" />
              {isEn ? "COMING SOON" : "YAKINDA"}
            </span>
            <span className="text-sm font-extrabold text-slate-200 group-hover:text-white transition-colors">
              App Store
            </span>
          </div>
        </button>
      )}
    </div>
  );

  const iosTipBox = showIosTip && !isIosLive && (
    <div
      role="status"
      className={`mt-2.5 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-[11px] sm:text-xs text-cyan-200 leading-relaxed max-w-lg ${
        align === "left" ? "text-left" : "text-center mx-auto"
      }`}
    >
      <span>
        {isEn
          ? "🍎 AllTripX for iOS is launching soon on the App Store! Until then, use Safari → Share → Add to Home Screen for an app-like experience."
          : "🍎 AllTripX iOS uygulamamız çok yakında App Store'da! Şimdilik Safari → Paylaş → Ana Ekrana Ekle ile uygulama gibi kullanabilirsin."}
      </span>
    </div>
  );

  if (variant === "banner") {
    return (
      <section
        aria-label={isEn ? "Download AllTripX Mobile App" : "AllTripX Mobil Uygulamayı İndir"}
        className={`rounded-2xl bg-slate-900/85 border border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${className}`}
      >
        <div className="flex items-start gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-cyan-300" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-white">
              {isEn ? "Take AllTripX in Your Pocket" : "AllTripX Mobil Uygulamayı İndir"}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isEn
                ? "Scan vacation photos on-device via EXIF GPS, check in live (+100 pts) & follow walking city routes."
                : "Fotoğraflarından 10 sn'de haritanı çıkar (sunucuya yüklenmez), canlı check-in ile +100 P kazan."}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-start md:items-end shrink-0">
          {buttonsBlock}
          {iosTipBox}
        </div>
      </section>
    );
  }

  return (
    <div
      className={`flex flex-col ${
        align === "left" ? "items-start" : "items-center"
      } ${className}`}
    >
      {buttonsBlock}
      {iosTipBox}
    </div>
  );
}

