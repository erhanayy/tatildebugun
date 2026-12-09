"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Compass,
  Globe2,
  MapPin,
  Share2,
  Star,
  Trophy,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import type { PublicTravelerProfileData } from "@/lib/seo/public-profile";
import { PublicHeader } from "./public-header";
import { AppStoreBadges } from "@/components/shared/app-store-badges";

const PublicTravelerMap = dynamic(
  () => import("./public-traveler-map").then((m) => m.PublicTravelerMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[340px] sm:h-[440px] rounded-3xl border border-slate-800 bg-slate-900/80 animate-pulse flex items-center justify-center text-xs text-slate-500">
        Harita yükleniyor...
      </div>
    ),
  }
);

interface PublicTravelerProfileViewProps {
  profile: PublicTravelerProfileData;
}

export function PublicTravelerProfileView({ profile }: PublicTravelerProfileViewProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [copied, setCopied] = useState(false);

  async function handleCopyShareLink() {
    try {
      const shareUrl =
        typeof window !== "undefined"
          ? window.location.href
          : `https://alltripx.com/u/${profile.username}`;
      if (navigator.share) {
        await navigator.share({
          title: `${profile.displayName} — AllTripX`,
          text: isEn
            ? `${profile.displayName} has explored ${profile.countriesCount} countries and ${profile.citiesCount} cities on AllTripX!`
            : `${profile.displayName} AllTripX'te ${profile.countriesCount} ülke ve ${profile.citiesCount} şehir keşfetti!`,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Kullanıcı paylaşımı iptal etti
    }
  }

  const initials = profile.displayName
    .replace(/^@/, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-x-hidden">
      <PublicHeader activePath="profile" />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 space-y-8">
        {/* Gezgin Kartı */}
        <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/50 border border-slate-800 p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {profile.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-cyan-500/40 shrink-0"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 font-black text-2xl flex items-center justify-center shrink-0">
                  {initials || "AX"}
                </div>
              )}

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                    {profile.displayName}
                  </h1>
                  {profile.stars > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>
                        {profile.stars} {isEn ? "Star" : "Yıldız"}
                      </span>
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-cyan-400 font-semibold">@{profile.username}</p>
                {profile.bio && (
                  <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed pt-1">
                    {profile.bio}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{isEn ? "Link Copied!" : "Link Kopyalandı!"}</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-cyan-400" />
                  <span>{isEn ? "Share Map" : "Haritayı Paylaş"}</span>
                </>
              )}
            </button>
          </div>

          {/* 4 KPI Özeti */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>{isEn ? "Countries" : "Ülke"}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white mt-1">
                {profile.countriesCount}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isEn ? "Cities" : "Şehir"}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-300 mt-1">
                {profile.citiesCount}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-blue-400" />
                <span>{isEn ? "World Explored" : "Dünya Keşfi"}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-blue-300 mt-1">
                %{profile.worldPercentage}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                <span>{isEn ? "Traveler Score" : "Gezgin Puanı"}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-amber-300 mt-1">
                {profile.travelerScore.toLocaleString(isEn ? "en-US" : "tr-TR")}
              </div>
            </div>
          </div>
        </section>

        {/* İnteraktif Dünya Haritası */}
        <section className="space-y-3">
          <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
            <Globe2 className="w-5 h-5 text-cyan-400" />
            <span>{isEn ? "Interactive Travel Map" : "İnteraktif Seyahat Haritası"}</span>
          </h2>
          <PublicTravelerMap pins={profile.pins} isEn={isEn} />
        </section>

        {/* Keşfedilen Ülke ve Şehirler */}
        {profile.countries.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-400" />
              <span>
                {isEn
                  ? `Visited Countries & Cities (${profile.countriesCount})`
                  : `Gezilen Ülke ve Şehirler (${profile.countriesCount})`}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {profile.countries.map((c) => (
                <div
                  key={c.countryCode}
                  className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-white">
                      {isEn ? c.countryNameEn : c.countryNameTr}
                    </h3>
                    <span className="text-[11px] font-bold text-cyan-400">
                      {c.cities.length} {isEn ? "city" : "şehir"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.cities.map((city) =>
                      city.hasSeoGuide ? (
                        <Link
                          key={city.citySlug}
                          href={`/destinations/${city.citySlug}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-xs font-semibold transition-colors"
                        >
                          <span>{city.cityName}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      ) : (
                        <span
                          key={city.citySlug}
                          className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 text-xs"
                        >
                          {city.cityName}
                        </span>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Viral Dönüşüm CTA */}
        <section className="rounded-3xl bg-gradient-to-r from-cyan-950/75 via-slate-900 to-teal-950/65 border border-cyan-500/30 p-6 sm:p-10 text-center space-y-3">
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            {isEn
              ? "Build Your Own Shareable World Map in 60 Seconds"
              : "60 Saniyede Kendi Paylaşılabilir Dünya Haritanı Oluştur"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            {isEn
              ? "Pin countries you visited, explore smart city walking guides, match travel routes with friends, and earn points."
              : "Gezdiğin ülkeleri işaretle, akıllı şehir rehberlerini keşfet, fotoğraf GPS'i ile mekan eşleştir ve haritanı arkadaşlarınla paylaş."}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 min-h-[44px]"
            >
              <span>{isEn ? "Create My Map — Free" : "Haritamı Oluştur — Ücretsiz"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 min-h-[44px]"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>{isEn ? "Browse City Guides" : "Şehir Rehberlerini Keşfet"}</span>
            </Link>
          </div>
          <div className="pt-3 border-t border-white/10">
            <AppStoreBadges isEn={isEn} variant="compact" align="center" />
          </div>
        </section>
      </main>
    </div>
  );
}

