"use client";

import { useEffect, useState } from "react";
import { WifiOff, RefreshCw } from "lucide-react";
import { App as CapacitorApp } from "@capacitor/app";
import { Network } from "@capacitor/network";
import { initNativeChrome, isNativeApp } from "@/lib/mobile/capacitor-bridge";
import { useTranslation } from "@/lib/i18n/context";

export function NativeAppInitializer() {
  const { locale } = useTranslation();
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    void initNativeChrome();

    // Web & Native ortak çevrimdışı izleme
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    let removeBackListener: (() => Promise<void>) | null = null;
    let removeNetworkListener: (() => Promise<void>) | null = null;

    if (isNativeApp()) {
      void (async () => {
        try {
          const status = await Network.getStatus();
          setIsOffline(!status.connected);

          const netHandle = await Network.addListener("networkStatusChange", (nextStatus) => {
            setIsOffline(!nextStatus.connected);
          });
          removeNetworkListener = () => netHandle.remove();
        } catch {
          // ignore
        }

        try {
          const backHandle = await CapacitorApp.addListener("backButton", ({ canGoBack }) => {
            if (canGoBack && window.history.length > 1) {
              window.history.back();
            } else {
              void CapacitorApp.minimizeApp();
            }
          });
          removeBackListener = () => backHandle.remove();
        } catch {
          // ignore
        }
      })();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (removeBackListener) void removeBackListener();
      if (removeNetworkListener) void removeNetworkListener();
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[10000] w-[calc(100%-2rem)] max-w-md rounded-2xl bg-slate-900/95 border border-rose-500/40 shadow-2xl p-3.5 flex items-center justify-between gap-3 backdrop-blur-xl mb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
          <WifiOff className="w-4 h-4 text-rose-400" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-white truncate">
            {locale === "en" ? "No Internet Connection" : "İnternet Bağlantısı Yok"}
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            {locale === "en"
              ? "Please reconnect to continue."
              : "Devam etmek için bağlantınızı kontrol edin."}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shrink-0 cursor-pointer min-h-[44px]"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>{locale === "en" ? "Retry" : "Yenile"}</span>
      </button>
    </div>
  );
}

