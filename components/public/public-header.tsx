"use client";

import Link from "next/link";
import { ArrowRight, Compass, Palmtree } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { SmartAppBanner } from "@/components/shared/smart-app-banner";

interface PublicHeaderProps {
  activePath?: "destinations" | "profile";
}

export function PublicHeader({ activePath }: PublicHeaderProps) {
  const { locale, setLanguage } = useTranslation();
  const isEn = locale === "en";

  return (
    <>
      <SmartAppBanner isEn={isEn} />
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <Link href="/" className="flex items-center gap-2 group min-h-[44px]">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-transform shrink-0">
              <Palmtree className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <span className="text-base sm:text-xl font-black tracking-tight text-white">
              All
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                TripX
              </span>
            </span>
          </Link>

          <Link
            href="/destinations"
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors min-h-[44px] ${
              activePath === "destinations"
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                : "bg-slate-900/80 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>{isEn ? "City Guides" : "Şehir Rehberleri"}</span>
          </Link>

          <Link
            href={isEn ? "/map-maker?mode=world&lang=en" : "/haritam"}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25 transition-colors min-h-[44px]"
          >
            <span>🌍</span>
            <span>{isEn ? "Free Map Maker" : "Üyeliksiz Haritanı Çıkar"}</span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobil Tek Dokunuş Dil Butonu */}
          <button
            type="button"
            onClick={() => setLanguage(isEn ? "tr" : "en")}
            className="sm:hidden inline-flex items-center justify-center gap-1 px-2.5 min-h-[40px] min-w-[44px] rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-200 cursor-pointer"
            aria-label={isEn ? "Türkçe'ye Geç" : "Switch to English"}
          >
            <span>{isEn ? "🇬🇧" : "🇹🇷"}</span>
            <span>{isEn ? "EN" : "TR"}</span>
          </button>

          {/* Masaüstü Dil Değiştirici */}
          <div className="hidden sm:flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all min-h-[36px] cursor-pointer ${
                isEn ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
              aria-label="English"
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("tr")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all min-h-[36px] cursor-pointer ${
                !isEn ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
              aria-label="Türkçe"
            >
              TR
            </button>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center justify-center px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-800 min-h-[40px] sm:min-h-[44px] whitespace-nowrap transition-colors"
          >
            <span className="sm:hidden">{isEn ? "Sign In" : "Giriş"}</span>
            <span className="hidden sm:inline">{isEn ? "Sign In" : "Giriş Yap"}</span>
          </Link>

          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-xl text-xs font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 shadow-md shadow-cyan-500/20 min-h-[40px] sm:min-h-[44px] whitespace-nowrap transition-all"
          >
            <span className="sm:hidden">{isEn ? "Join" : "Katıl"}</span>
            <span className="hidden sm:inline">{isEn ? "Join Free" : "Ücretsiz Katıl"}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </header>
    </>
  );
}

