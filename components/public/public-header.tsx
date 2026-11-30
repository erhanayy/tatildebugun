"use client";

import Link from "next/link";
import { ArrowRight, Compass, Palmtree } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";

interface PublicHeaderProps {
  activePath?: "destinations" | "profile";
}

export function PublicHeader({ activePath }: PublicHeaderProps) {
  const { locale, setLanguage } = useTranslation();
  const isEn = locale === "en";

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group min-h-[44px]">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-transform">
              <Palmtree className="w-5 h-5" />
            </div>
            <span className="text-lg sm:text-xl font-black tracking-tight text-white">
              All
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                TripX
              </span>
            </span>
          </Link>

          <Link
            href="/destinations"
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors min-h-[44px] ${
              activePath === "destinations"
                ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                : "bg-slate-900/80 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700"
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>{isEn ? "City Guides" : "Şehir Rehberleri"}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Dil Değiştirici */}
          <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-1">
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
            className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-800 min-h-[44px] transition-colors"
          >
            {isEn ? "Sign In" : "Giriş Yap"}
          </Link>

          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 shadow-md shadow-cyan-500/20 min-h-[44px] transition-all"
          >
            <span>{isEn ? "Join Free" : "Ücretsiz Katıl"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

