"use client";

import Link from "next/link";
import { Palmtree, ArrowLeft, Globe, ShieldCheck, FileText, LifeBuoy, Trash2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";

interface PublicPageShellProps {
  titleTr: string;
  titleEn: string;
  subtitleTr: string;
  subtitleEn: string;
  activeRoute: "privacy" | "terms" | "support" | "delete-account";
  lastUpdated?: string;
  children: React.ReactNode;
}

export function PublicPageShell({
  titleTr,
  titleEn,
  subtitleTr,
  subtitleEn,
  activeRoute,
  lastUpdated = "2026-11-21",
  children,
}: PublicPageShellProps) {
  const { locale, setLanguage } = useTranslation();
  const isEn = locale === "en";

  const navItems = [
    {
      key: "privacy" as const,
      href: "/privacy",
      label: isEn ? "Privacy Policy" : "Gizlilik Politikası",
      icon: ShieldCheck,
    },
    {
      key: "terms" as const,
      href: "/terms",
      label: isEn ? "Terms of Use" : "Kullanım Koşulları",
      icon: FileText,
    },
    {
      key: "support" as const,
      href: "/support",
      label: isEn ? "Support" : "Destek",
      icon: LifeBuoy,
    },
    {
      key: "delete-account" as const,
      href: "/delete-account",
      label: isEn ? "Delete Account" : "Hesap Silme",
      icon: Trash2,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 pt-[env(safe-area-inset-top)]">
        <div className="max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 group min-h-[44px]"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Palmtree className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-black text-base tracking-tight text-white block leading-none">
                AllTripX
              </span>
              <span className="text-[10px] font-semibold text-cyan-400">
                alltripx.com
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage(isEn ? "tr" : "en")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer min-h-[44px]"
              aria-label="Toggle Language"
            >
              <Globe className="w-4 h-4 text-cyan-400" />
              <span>{isEn ? "TR" : "EN"}</span>
            </button>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isEn ? "Open App" : "Uygulamaya Dön"}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 sm:py-10 space-y-6">
        {/* Route Tabs (flex-wrap, zero horizontal scroll) */}
        <nav className="flex flex-wrap gap-2" aria-label="Legal Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === activeRoute;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all min-h-[44px] ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/40"
                    : "bg-slate-900/70 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Page Header */}
        <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 sm:p-8 space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {isEn ? titleEn : titleTr}
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            {isEn ? subtitleEn : subtitleTr}
          </p>
          <p className="text-xs text-slate-500 pt-1">
            {isEn ? `Last updated: ${lastUpdated}` : `Son güncelleme: ${lastUpdated}`}
          </p>
        </section>

        {/* Body */}
        <article className="rounded-3xl bg-slate-900/60 border border-slate-800 p-6 sm:p-8 space-y-6 text-sm text-slate-300 leading-relaxed">
          {children}
        </article>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} AllTripX. {isEn ? "All rights reserved." : "Tüm hakları saklıdır."}</span>
          <a
            href="mailto:hello@alltripx.com"
            className="text-cyan-400 hover:text-cyan-300 font-semibold"
          >
            hello@alltripx.com
          </a>
        </div>
      </footer>
    </div>
  );
}

