"use client";

import React from "react";
import Link from "next/link";
import { Compass, Globe2, MapPin, Sparkles, Trophy } from "lucide-react";
import {
  buildSocialProfileUrl,
  type HomepageFeaturedTravelerDTO,
} from "@/lib/constants/social";

interface FeaturedTravelersStripProps {
  travelers: HomepageFeaturedTravelerDTO[];
  isEn: boolean;
}

export function FeaturedTravelersStrip({ travelers, isEn }: FeaturedTravelersStripProps) {
  if (!travelers || travelers.length === 0) return null;

  return (
    <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isEn ? "Community Spotlight" : "Topluluk Vitrini"}
            </span>
          </div>
          <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight">
            {isEn
              ? "🏆 Featured Travelers of the Week"
              : "🏆 Haftanın Öne Çıkan Gezginleri"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            {isEn
              ? "Verified AllTripX explorers who opted in to share their maps & scores."
              : "Gezi haritasını ve puan kartını paylaşmaya onay veren AllTripX gezginleri."}
          </p>
        </div>

        <Link
          href="/feed"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-extrabold transition-colors"
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span>{isEn ? "Open Explore Feed" : "Keşfet Akışına Git"}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {travelers.map((t) => {
          const localizedDisplayName = t.isAnonymous
            ? isEn
              ? "AllTripX Explorer"
              : "AllTripX Gezgini"
            : t.displayName;
          const initials = (localizedDisplayName.replace(/^@/, "").slice(0, 2) || "AT").toUpperCase();
          return (
            <article
              key={t.id}
              className="rounded-3xl bg-slate-900/85 border border-slate-800 hover:border-amber-500/45 transition-all p-5 flex flex-col justify-between gap-4 shadow-xl"
            >
              <div className="space-y-3">
                {/* Gezgin Başlığı (KVKK: Fotoğraf / İsim / Kullanıcı Kodu tercihlerine %100 uyumlu) */}
                <div className="flex items-center gap-3">
                  {t.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.avatarUrl}
                      alt={localizedDisplayName}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-700 shrink-0"
                    />
                  ) : t.isAnonymous ? (
                    <div
                      className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-800 to-cyan-950 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0"
                      aria-hidden="true"
                    >
                      <Globe2 className="w-6 h-6" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/25 to-emerald-500/25 border border-cyan-500/35 text-cyan-200 font-black text-sm flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-black text-white truncate">
                        {localizedDisplayName}
                      </h3>
                      {t.stars > 0 && (
                        <span className="text-[11px] shrink-0" title={`${t.stars} stars`}>
                          {"⭐".repeat(Math.min(t.stars, 5))}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-bold text-amber-300 truncate">
                      {t.tierIcon} {isEn ? t.tierTitleEn : t.tierTitleTr}
                    </div>
                  </div>
                </div>

                {/* İstatistikler */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800 px-2.5 py-2 text-center">
                    <div className="text-sm font-black text-amber-300 font-mono">
                      {t.score.toLocaleString(isEn ? "en-US" : "tr-TR")}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {isEn ? "Points" : "Puan"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800 px-2.5 py-2 text-center">
                    <div className="text-sm font-black text-cyan-300 font-mono">
                      {t.countryCount}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {isEn ? "Countries" : "Ülke"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800 px-2.5 py-2 text-center">
                    <div className="text-sm font-black text-emerald-300 font-mono">
                      {t.cardScope === "domestic" && t.turkeyCityCount > 0
                        ? `${t.turkeyCityCount}/81`
                        : t.cityCount}
                    </div>
                    <div className="text-[10px] font-bold text-slate-400">
                      {t.cardScope === "domestic" && t.turkeyCityCount > 0
                        ? isEn
                          ? "TR Cities"
                          : "81 İl"
                        : isEn
                        ? "Cities"
                        : "Şehir"}
                    </div>
                  </div>
                </div>

                {/* Kısa Not */}
                {t.userNote && (
                  <p className="text-xs text-slate-300 italic bg-slate-950/70 border border-slate-800/80 rounded-xl px-3 py-2 leading-relaxed">
                    &ldquo;{t.userNote}&rdquo;
                  </p>
                )}

                {/* Gönüllü Sosyal Etiketler */}
                {(t.instagramHandle || t.xHandle || t.youtubeHandle || t.facebookHandle) && (
                  <div className="flex flex-wrap gap-1.5">
                    {t.instagramHandle && (
                      <a
                        href={buildSocialProfileUrl("instagram", t.instagramHandle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-500/10 border border-pink-500/30 text-pink-300 text-[11px] font-bold hover:bg-pink-500/20"
                      >
                        IG @{t.instagramHandle}
                      </a>
                    )}
                    {t.xHandle && (
                      <a
                        href={buildSocialProfileUrl("x", t.xHandle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-bold hover:bg-slate-700"
                      >
                        X @{t.xHandle}
                      </a>
                    )}
                    {t.youtubeHandle && (
                      <a
                        href={buildSocialProfileUrl("youtube", t.youtubeHandle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-bold hover:bg-rose-500/20"
                      >
                        YT @{t.youtubeHandle}
                      </a>
                    )}
                    {t.facebookHandle && (
                      <a
                        href={buildSocialProfileUrl("facebook", t.facebookHandle)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[11px] font-bold hover:bg-blue-500/20"
                      >
                        FB {t.facebookHandle}
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Alt Kısayol Butonları: Haritası + Keşfet Akışı */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                {t.publicMapUrl ? (
                  <Link
                    href={t.publicMapUrl}
                    className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 text-slate-950 text-xs font-extrabold"
                  >
                    <Globe2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? "View Map" : "Haritasını İncele"}</span>
                  </Link>
                ) : (
                  <Link
                    href="/register"
                    className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-extrabold"
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span>{isEn ? "Build Your Map" : "Sen de Haritanı Aç"}</span>
                  </Link>
                )}
                <Link
                  href="/feed"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{isEn ? "Explore Feed" : "Keşfet Akışı"}</span>
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

