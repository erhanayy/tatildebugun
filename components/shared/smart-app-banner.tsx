"use client";

import React, { useEffect, useState } from "react";
import { Palmtree, X } from "lucide-react";
import {
  getAppStoreConfig,
  isCapacitorNativeEnvironment,
} from "@/lib/constants/app-stores";

const DISMISS_STORAGE_KEY = "alltripx_smart_app_banner_dismissed_until";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 gün

type DetectedMobileOs = "android" | "ios" | null;

function detectMobileWebOs(): DetectedMobileOs {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent || "";
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  return null;
}

interface SmartAppBannerProps {
  isEn: boolean;
}

/**
 * Yalnızca mobil web tarayıcılarında (Android Chrome / iOS Safari — iOS live olduğunda)
 * üstte tek satır, kapatılabilir "Uygulamada Aç / İndir" şeridi gösterir.
 * - Capacitor native uygulamanın içindeyken KESİNLİKLE GİZLENİR (Apple Guideline 2.3.10).
 * - Masaüstünde görünmez.
 */
export function SmartAppBanner({ isEn }: SmartAppBannerProps) {
  const [targetStore, setTargetStore] = useState<{
    os: "android" | "ios";
    url: string;
  } | null>(null);

  useEffect(() => {
    if (isCapacitorNativeEnvironment()) return;

    try {
      const dismissedUntil = Number(window.localStorage.getItem(DISMISS_STORAGE_KEY) || "0");
      if (dismissedUntil > Date.now()) return;
    } catch {
      // Gizli sekme vb. durumda localStorage erişilemeyebilir
    }

    const os = detectMobileWebOs();
    if (!os) return;

    const stores = getAppStoreConfig();
    if (os === "android" && stores.android.status === "live") {
      setTargetStore({ os: "android", url: stores.android.url });
    } else if (os === "ios" && stores.ios.status === "live" && stores.ios.url) {
      setTargetStore({ os: "ios", url: stores.ios.url });
    }
  }, []);

  if (!targetStore) return null;

  function handleDismiss() {
    setTargetStore(null);
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now() + DISMISS_TTL_MS));
    } catch {
      // sessiz geç
    }
  }

  const storeName = targetStore.os === "android" ? "Google Play" : "App Store";

  return (
    <div
      role="region"
      aria-label={isEn ? "AllTripX Mobile App" : "AllTripX Mobil Uygulama"}
      className="md:hidden relative z-40 border-b border-cyan-500/25 bg-gradient-to-r from-slate-900 via-cyan-950/80 to-slate-900 px-3 py-2"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label={isEn ? "Dismiss app banner" : "Uygulama şeridini kapat"}
            className="inline-flex items-center justify-center w-9 h-9 -ml-1 rounded-lg text-slate-400 hover:text-white shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 via-teal-400 to-blue-600 flex items-center justify-center text-white shrink-0 shadow-sm">
            <Palmtree className="w-4 h-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-xs font-extrabold text-white truncate">AllTripX</div>
            <div className="text-[11px] text-slate-300 truncate">
              {isEn ? `Free on ${storeName}` : `${storeName}'de Ücretsiz`}
            </div>
          </div>
        </div>

        <a
          href={targetStore.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center min-h-[38px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-extrabold shrink-0 shadow-sm"
        >
          {isEn ? "Get App" : "İndir"}
        </a>
      </div>
    </div>
  );
}

