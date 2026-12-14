"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Coins,
  Compass,
  Footprints,
  Globe2,
  MapPin,
  Palmtree,
  Plus,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { TravelDealsBar } from "@/components/partners/travel-deals-bar";
import { OfficialSocialLinks } from "@/components/social/official-social-links";
import { AppStoreBadges } from "@/components/shared/app-store-badges";
import { SmartAppBanner } from "@/components/shared/smart-app-banner";
import { FeaturedTravelersStrip } from "@/components/landing/featured-travelers-strip";
import type { PublicDestinationCard } from "@/lib/seo/destinations";
import type { HomepageFeaturedTravelerDTO } from "@/lib/constants/social";

const LandingDemoMap = dynamic(
  () => import("./landing-demo-map").then((m) => m.LandingDemoMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[320px] sm:h-[410px] rounded-3xl border border-slate-800 bg-slate-900/80 animate-pulse flex items-center justify-center text-xs text-slate-400">
        Harita yükleniyor...
      </div>
    ),
  }
);

type TryActionKind = "pin" | "route" | "radar" | "league";

interface TryActionModalState {
  kind: TryActionKind;
  coords?: { lat: number; lng: number };
}

interface LandingViewProps {
  cities?: PublicDestinationCard[];
  featuredTravelers?: HomepageFeaturedTravelerDTO[];
}

export function LandingView({ cities = [], featuredTravelers = [] }: LandingViewProps) {
  const { locale, setLanguage } = useTranslation();
  const isEn = locale === "en";

  const [searchQuery, setSearchQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [tryModal, setTryModal] = useState<TryActionModalState | null>(null);

  const totalPlaces = useMemo(
    () => cities.reduce((sum, c) => sum + c.placeCount, 0),
    [cities]
  );

  const topCountries = useMemo(() => {
    const map = new Map<string, { code: string; name: string; count: number }>();
    for (const c of cities) {
      const prev = map.get(c.countryCode);
      if (prev) {
        prev.count++;
      } else {
        map.set(c.countryCode, {
          code: c.countryCode,
          name: isEn ? c.countryNameEn : c.countryNameTr,
          count: 1,
        });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, isEn ? "en" : "tr"))
      .slice(0, 8);
  }, [cities, isEn]);

  const displayedCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = cities.filter((c) => {
      if (countryFilter !== "ALL" && c.countryCode !== countryFilter) return false;
      if (!q) return true;
      return (
        c.cityName.toLowerCase().includes(q) ||
        c.countryNameTr.toLowerCase().includes(q) ||
        c.countryNameEn.toLowerCase().includes(q) ||
        c.topPlaces.some((p) => p.toLowerCase().includes(q))
      );
    });
    return q || countryFilter !== "ALL" ? matched.slice(0, 12) : matched.slice(0, 9);
  }, [cities, countryFilter, searchQuery]);

  const modalCopy = useMemo(() => {
    if (!tryModal) return null;
    switch (tryModal.kind) {
      case "pin":
        return {
          badge: isEn ? "+10 Traveler Points" : "+10 Gezgin Puanı",
          title: isEn
            ? "Save This Pin to Your Personal World Map"
            : "Bu Pini Kendi Dünya Haritana Kaydet",
          desc: tryModal.coords
            ? isEn
              ? `You tapped (${tryModal.coords.lat.toFixed(2)}, ${tryModal.coords.lng.toFixed(
                  2
                )}). Join AllTripX free in 30 seconds to pin countries, track your discovery %, and earn points!`
              : `Haritada (${tryModal.coords.lat.toFixed(2)}, ${tryModal.coords.lng.toFixed(
                  2
                )}) noktasını seçtin! 30 saniyede ücretsiz katıl, bu pini haritana işle ve +10 Gezgin Puanı kazan.`
            : isEn
              ? "Create your free travel map in 30 seconds, pin visited cities (+10 pts), and unlock star ranks!"
              : "30 saniyede ücretsiz haritanı aç, gezdiğin şehirleri pinle (+10 P), canlı check-in yap (+100 P) ve yıldız rütbelerini aç!",
        };
      case "route":
        return {
          badge: isEn ? "+50 Route Points • Photo GPS" : "+50 Rota Puanı • Fotoğraf GPS",
          title: isEn
            ? "Build Smart Walking Routes & Match Your Photos"
            : "Akıllı Yürüyüş Rotanı Çiz & Fotoğraflarını Eşleştir",
          desc: isEn
            ? "Plan multi-day city itineraries, auto-match visited museums directly from your phone photos' GPS, and earn +50 pts per completed trip!"
            : "Günlük akıllı yürüyüş rotaları oluştur, telefonundaki fotoğrafların GPS verisinden gezdiğin mekanları tek dokunuşta eşleştir (+2 P/mekan, +50 P/rota)!",
        };
      case "radar":
        return {
          badge: isEn ? "Smart Route Radar • +20 Points" : "Akıllı Rota Radarı • +20 Puan",
          title: isEn
            ? "Match With Friends Traveling to the Same City"
            : "Aynı Tarihte Aynı Şehre Giden Gezginlerle Eşleş",
          desc: isEn
            ? "Add your upcoming trip dates and get notified automatically when friends or fellow explorers overlap in the same city."
            : "Gelecek tatil tarihlerini ekle; arkadaşların veya diğer gezginlerle aynı şehirde çakıştığında anında bildirim al ve haberleş!",
        };
      case "league":
        return {
          badge: isEn ? "2026 Explorer League • +50 Welcome Bonus" : "2026 Gezgin Ligi • +50 Hoşgeldin Puanı",
          title: isEn
            ? "Claim Your Rank on the Traveler Leaderboard"
            : "Gezgin Ligi Liderlik Tablosunda Yerini Al",
          desc: isEn
            ? "Earn +100 pts per live city GPS check-in, unlock a Gold Star every 5 countries, and compete with friends in the 2026 Season!"
            : "Canlı şehir GPS check-in ile +100 Puan topla, her 5 ülkede 1 Altın Yıldız aç ve 2026 Sezonu'nda arkadaşlarınla liderlik yarışı yap!",
        };
    }
  }, [tryModal, isEn]);

  return (
    <main className="min-h-screen flex flex-col bg-slate-950 text-white relative overflow-x-hidden selection:bg-cyan-500 selection:text-slate-950">
      {/* Arka Plan Ambient Işıklar */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[460px] bg-gradient-to-b from-cyan-600/15 via-teal-500/10 to-transparent blur-[130px] pointer-events-none" />

      {/* Mobil Web Üst Uygulama Şeridi (Yalnızca Mobil Tarayıcı · Native App İçinde Gizli) */}
      <SmartAppBanner isEn={isEn} />

      {/* Üst Menü / Navbar (Mobilde Tek Satır, Taşmasız — Kural 13) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group min-h-[44px]">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform shrink-0">
                <Palmtree className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-base sm:text-xl font-black tracking-tight text-white leading-none">
                  All
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                    TripX
                  </span>
                </span>
                <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 mt-0.5 hidden sm:block">
                  Global Travel Network
                </span>
              </div>
            </Link>

            <Link
              href={isEn ? "/map-maker?mode=world&lang=en" : "/haritam"}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-extrabold min-h-[44px] transition-colors"
            >
              <Globe2 className="w-4 h-4 text-emerald-300 shrink-0" />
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

            {/* Masaüstü Çift Dil Seçici */}
            <div className="hidden sm:flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all min-h-[36px] cursor-pointer ${
                  isEn ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"
                }`}
                aria-label="Switch to English"
              >
                🇬🇧 EN
              </button>
              <button
                type="button"
                onClick={() => setLanguage("tr")}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all min-h-[36px] cursor-pointer ${
                  !isEn ? "bg-cyan-500 text-slate-950" : "text-slate-400 hover:text-white"
                }`}
                aria-label="Türkçe'ye Geç"
              >
                🇹🇷 TR
              </button>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-200 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-800 min-h-[40px] sm:min-h-[44px] whitespace-nowrap transition-colors"
            >
              <span className="sm:hidden">{isEn ? "Sign In" : "Giriş"}</span>
              <span className="hidden sm:inline">{isEn ? "Sign In" : "Giriş Yap"}</span>
            </Link>

            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 shadow-md shadow-cyan-500/20 min-h-[40px] sm:min-h-[44px] whitespace-nowrap transition-all"
            >
              <span className="sm:hidden">{isEn ? "Join" : "Katıl"}</span>
              <span className="hidden sm:inline">{isEn ? "Join Free" : "Ücretsiz Katıl"}</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      {/* 1. KOMPAKT HERO + PUAN/YARIŞ ŞERİDİ + CANLI ARAMA */}
      <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6 sm:pt-10 pb-6 text-center space-y-3.5 sm:space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-[11px] sm:text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>
            {isEn
              ? "Map • Explore Free • Earn Points • Compete"
              : "Haritala · Keşfet · Puan Topla · Yarış"}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.12] text-white max-w-4xl mx-auto">
          {isEn ? (
            <>
              Map Your World.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-500">
                Match Routes & Compete.
              </span>
            </>
          ) : (
            <>
              Dünyanı Haritala.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-blue-500">
                Rotalarını Eşleştir & Yarış.
              </span>
            </>
          )}
        </h1>

        <p className="text-xs sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {isEn
            ? "Explore free city & museum guides now, pin your travels on an interactive world map, earn +100 pts per live check-in, unlock star ranks, and climb the Traveler Leaderboard."
            : "Şehir ve müze rehberlerini hemen üyeliksiz keşfet; gezdiğin yerleri haritana pinle, canlı check-in ile +100 Puan kazan, yıldız rütbelerini aç ve Gezgin Ligi'nde arkadaşlarınla yarış."}
        </p>

        {/* Puan & Oyun Vurgusu Şeridi (Kural 13: flex-wrap) */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-0.5">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
            <MapPin className="w-3 h-3" />
            {isEn ? "City Check-in +100 pts" : "Şehir Check-in +100 P"}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[11px] font-bold">
            <Footprints className="w-3 h-3" />
            {isEn ? "Trip Route +50 pts" : "Rota +50 P"}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[11px] font-bold">
            <Users className="w-3 h-3" />
            {isEn ? "Travel Buddy +20 pts" : "Yol Arkadaşı +20 P"}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold">
            <Plus className="w-3 h-3" />
            {isEn ? "Pin +10 pts" : "Pin +10 P"}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
            <Trophy className="w-3 h-3" />
            {isEn ? "Star Ranks & Leaderboard" : "Yıldız Rütbesi & Liderlik Yarışı"}
          </span>
        </div>

        {/* Canlı Arama Kutusu */}
        <div className="max-w-2xl mx-auto pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? "Search city, country or landmark (e.g. Paris, Louvre, Rome, Istanbul)..."
                  : "Şehir, ülke veya mekan ara (ör. Paris, Louvre, Roma, İstanbul)..."
              }
              className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-2xl bg-slate-900/95 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500 shadow-lg"
            />
          </div>
          <button
            type="button"
            onClick={() => setTryModal({ kind: "pin" })}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 shadow-lg shadow-cyan-500/20 min-h-[48px] shrink-0 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{isEn ? "Pin My Map (+10 pts)" : "Haritama Pin Ekle (+10 P)"}</span>
          </button>
        </div>

        {/* Üyeliksiz 20 Saniyede Viral Harita Yapıcı Hızlı Giriş Bandı */}
        <div className="max-w-2xl mx-auto pt-1 flex flex-wrap items-center justify-center gap-2">
          <Link
            href={isEn ? "/map-maker?mode=world&lang=en" : "/haritam"}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 border border-emerald-400/40 text-emerald-200 text-xs sm:text-sm font-extrabold min-h-[44px] shadow-md shadow-emerald-950/40 transition-all"
          >
            <span>🌍</span>
            <span>
              {isEn
                ? "No Sign-Up: Build Your World & Turkey Map Story Card in 20s"
                : "Üyeliksiz: 20 Saniyede Dünya & 81 İl Haritanı Çıkar · Puan & Getirini Gör"}
            </span>
            <ArrowRight className="w-4 h-4 text-emerald-300 shrink-0" />
          </Link>
        </div>
      </section>

      {/* 2. DOĞRUDAN ANA SAYFADA FOTOĞRAFLI ŞEHİR REHBERLERİ VİTRİNİ */}
      {cities.length > 0 && (
        <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                <Compass className="w-3.5 h-3.5" />
                <span>
                  {isEn
                    ? `Free City & Museum Guides • ${cities.length} Cities · ${totalPlaces.toLocaleString("en-US")}+ Spots`
                    : `Üyeliksiz Şehir & Müze Rehberleri • ${cities.length} Şehir · ${totalPlaces.toLocaleString("tr-TR")}+ Mekan`}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                {isEn ? "Explore Top Destinations Right Now" : "Popüler Destinasyonları Hemen Keşfet"}
              </h2>
            </div>

            <Link
              href="/destinations"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-bold min-h-[44px] transition-colors"
            >
              <span>
                {isEn ? `All ${cities.length} City Guides` : `Tüm ${cities.length} Şehir Rehberi`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Ülke Filtreleri (flex-wrap, sıfır yatay kaydırma) */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCountryFilter("ALL")}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                countryFilter === "ALL"
                  ? "bg-cyan-500 text-slate-950 border-cyan-400"
                  : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              {isEn ? "Popular" : "Popüler"}
            </button>
            {topCountries.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCountryFilter(c.code)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  countryFilter === c.code
                    ? "bg-cyan-500 text-slate-950 border-cyan-400"
                    : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700"
                }`}
              >
                {c.name} ({c.count})
              </button>
            ))}
          </div>

          {displayedCities.length === 0 ? (
            <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-8 text-center text-sm text-slate-400">
              {isEn
                ? "No matching city or landmark found. Try Paris, Rome, Istanbul or London."
                : "Eşleşen şehir veya mekan bulunamadı. Paris, Roma, İstanbul veya Londra deneyin."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {displayedCities.map((city) => {
                const countryLabel = isEn ? city.countryNameEn : city.countryNameTr;
                return (
                  <article
                    key={city.citySlug}
                    className="rounded-3xl bg-slate-900/85 border border-slate-800 hover:border-cyan-500/45 transition-all duration-200 flex flex-col shadow-xl"
                  >
                    <Link
                      href={`/destinations/${city.citySlug}`}
                      className="group flex-1 flex flex-col"
                    >
                      <div className="relative h-40 sm:h-44 rounded-t-3xl bg-gradient-to-br from-slate-800 via-slate-900 to-cyan-950 overflow-hidden">
                        {city.heroImageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={city.heroImageUrl}
                            alt={`${city.cityName}, ${countryLabel}`}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Globe2 className="w-12 h-12 text-cyan-500/30" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                          <div>
                            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                              {countryLabel}
                            </span>
                            <h3 className="text-lg sm:text-xl font-black text-white leading-tight">
                              {city.cityName}
                            </h3>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-950/85 border border-white/15 text-[11px] font-bold text-emerald-300 shrink-0">
                            {city.placeCount} {isEn ? "spots" : "mekan"}
                          </span>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5">
                          {city.topPlaces.map((p) => (
                            <span
                              key={p}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300"
                            >
                              <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                              <span className="truncate max-w-[165px]">{p}</span>
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-bold text-cyan-400 group-hover:text-cyan-300">
                          <span>{isEn ? "Open Free Guide & Routes" : "Rehberi & Rotaları Aç"}</span>
                          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </Link>

                    <TravelDealsBar
                      cityName={city.cityName}
                      countryCode={city.countryCode}
                      placement="home_city_card"
                      variant="icons"
                    />
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. İNTERAKTİF DEMO DÜNYA HARİTASI ("TIKLA & DENE") */}
      <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-10 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              <Globe2 className="w-3.5 h-3.5" />
              <span>{isEn ? "Interactive Live Map Preview" : "Canlı İnteraktif Harita Önizlemesi"}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {isEn
                ? "Try the World Map — Click a City or Drop a Pin"
                : "Dünya Haritasını Dene — Şehre Tıkla veya Pin Bırak"}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setTryModal({ kind: "pin" })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-extrabold min-h-[44px] cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isEn ? "Try Adding Your First Pin (+10 pts)" : "İlk Pinini Ekle (+10 Puan)"}</span>
          </button>
        </div>

        <LandingDemoMap
          cities={cities}
          isEn={isEn}
          onTryPinDrop={(coords) => setTryModal({ kind: "pin", coords })}
        />
      </section>

      {/* 4. 2x2 CANLI ÜRÜN, ROTA, EŞLEŞME & GEZGİN LİGİ OYUN VİTRİNİ */}
      <section className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-bold uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" />
            <span>
              {isEn ? "Travel Turned Into a Game" : "Seyahat Et, Puan Topla, Yarış"}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            {isEn
              ? "Your Map, Routes, Matches & Leaderboard — All in One"
              : "Harita, Rota, Eşleşme ve Gezgin Ligi Tek Platformda"}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Kart 1: Dijital Pasaport & Yıldız Rütbesi */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 transition-colors flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                    <Globe2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white">
                      {isEn ? "Digital Passport & Star Ranks" : "Dijital Pasaport & Yıldız Rütbesi"}
                    </h3>
                    <p className="text-[11px] text-cyan-400 font-semibold">
                      {isEn ? "1 Gold Star for every 5 countries" : "Her 5 ülkeye ⭐ 1 Altın Yıldız"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-[11px] font-bold text-cyan-300">
                  +10 P / Pin
                </span>
              </div>

              {/* Mini Pasaport UI Önizlemesi */}
              <div className="p-4 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span className="ml-1 text-white">
                      {isEn ? "Grand Voyager" : "Evliya Çelebi"}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-cyan-300">%10.8 {isEn ? "World" : "Dünya"}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-base font-black text-white">21</div>
                    <div className="text-[10px] text-slate-400">{isEn ? "Countries" : "Ülke"}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-base font-black text-emerald-300">65</div>
                    <div className="text-[10px] text-slate-400">{isEn ? "Cities" : "Şehir"}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-base font-black text-amber-300">4 ⭐</div>
                    <div className="text-[10px] text-slate-400">{isEn ? "Stars" : "Yıldız"}</div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTryModal({ kind: "pin" })}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-extrabold cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? "Start Pinning Your Countries" : "Ülkelerini İşaretlemeye Başla"}</span>
            </button>
          </div>

          {/* Kart 2: Akıllı Yürüyüş Rotası & Fotoğraf GPS */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/40 transition-colors flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
                    <Footprints className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white">
                      {isEn ? "Smart Routes & Photo GPS Match" : "Akıllı Rota & Fotoğraf GPS Eşleme"}
                    </h3>
                    <p className="text-[11px] text-blue-400 font-semibold">
                      {isEn ? "Auto-detect landmarks from your camera roll" : "Fotoğraf galerinden mekanları tek dokunuşta bul"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/25 text-[11px] font-bold text-blue-300">
                  +50 P
                </span>
              </div>

              {/* Mini Rota & Fotoğraf GPS UI Önizlemesi */}
              <div className="p-4 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">
                    {isEn ? "Rome • Day 1 Walking Plan" : "Roma • 1. Gün Yürüyüş Rotası"}
                  </span>
                  <span className="text-[11px] text-slate-400">4.2 km • ~15k {isEn ? "steps" : "adım"}</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
                    1. Colosseum ✓
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 font-semibold inline-flex items-center gap-1">
                    <Camera className="w-3 h-3" />
                    2. Pantheon (8m GPS)
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300">
                    3. Trevi Fountain
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  {isEn
                    ? "100% on-device EXIF GPS scan — your photos never leave your phone."
                    : "%100 cihaz içi EXIF GPS taraması — fotoğrafların sunucuya yüklenmez."}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTryModal({ kind: "route" })}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 text-blue-300 text-xs font-extrabold cursor-pointer transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>{isEn ? "Plan My Trip & Try Photo GPS" : "Rotamı Planla & Fotoğraf GPS Dene"}</span>
            </button>
          </div>

          {/* Kart 3: Rota Radarı (Gezgin Eşleşmesi) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 transition-colors flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                    <Radar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white">
                      {isEn ? "Smart Route Radar" : "Akıllı Rota Radarı (Eşleşme)"}
                    </h3>
                    <p className="text-[11px] text-purple-300 font-semibold">
                      {isEn ? "Instant date & city overlap alerts" : "Aynı tarih & şehir çakışmasında anlık eşleşme"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/10 border border-purple-500/25 text-[11px] font-bold text-purple-300">
                  +20 P
                </span>
              </div>

              {/* Mini Radar Eşleşme Önizlemesi (Anonim örnek) */}
              <div className="p-4 rounded-2xl bg-slate-950/85 border border-purple-500/25 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{isEn ? "Paris • Apr 14 – 18" : "Paris • 14 – 18 Nisan"}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                    {isEn ? "2 Matches!" : "2 Çakışma!"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200">
                    <span className="w-5 h-5 rounded-full bg-cyan-500/25 text-cyan-300 text-[10px] font-black flex items-center justify-center">
                      E.A
                    </span>
                    <span>{isEn ? "Friend • 4 days overlap" : "Arkadaşın • 4 gün ortak"}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200">
                    <span className="w-5 h-5 rounded-full bg-purple-500/25 text-purple-300 text-[10px] font-black flex items-center justify-center">
                      S.K
                    </span>
                    <span>{isEn ? "Explorer • 2 days" : "Gezgin • 2 gün"}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    {isEn
                      ? "Full privacy control: Public, Friends Only, or Hidden."
                      : "Tam gizlilik kontrolü: Herkes, Sadece Arkadaşlar veya Gizli."}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTryModal({ kind: "radar" })}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/35 text-purple-300 text-xs font-extrabold cursor-pointer transition-colors"
            >
              <Radar className="w-4 h-4" />
              <span>{isEn ? "Activate Route Radar" : "Rota Radarını Aç"}</span>
            </button>
          </div>

          {/* Kart 4: 🏆 Gezgin Ligi, Canlı Check-in (+100 P) & Liderlik Yarışı */}
          <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-slate-900/90 via-slate-900/85 to-amber-950/35 border border-amber-500/30 hover:border-amber-400/50 transition-colors flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-white">
                      {isEn ? "Explorer League & Live Check-in" : "Gezgin Ligi & Liderlik Yarışı"}
                    </h3>
                    <p className="text-[11px] text-amber-300 font-semibold">
                      {isEn ? "Compete with friends & 2026 Season Pool" : "Arkadaşlarınla yarış & 2026 Sezon Havuzu"}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] font-black text-amber-300">
                  <Coins className="w-3.5 h-3.5" />
                  +100 P
                </span>
              </div>

              {/* Mini Liderlik Tablosu Önizlemesi (Anonim baş harfler — Sıfır PII) */}
              <div className="p-3.5 rounded-2xl bg-slate-950/85 border border-slate-800 space-y-2">
                {[
                  { rank: "🥇", name: "A.Y.", stars: "⭐⭐⭐⭐", pts: "3,420" },
                  { rank: "🥈", name: "E.K.", stars: "⭐⭐⭐", pts: "2,890" },
                  { rank: "🥉", name: "M.S.", stars: "⭐⭐", pts: "2,150" },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span>{row.rank}</span>
                      <span className="font-mono font-bold text-white">{row.name}</span>
                      <span className="text-[10px]">{row.stars}</span>
                    </div>
                    <span className="font-mono font-black text-amber-300">{row.pts} PTS</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTryModal({ kind: "league" })}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer transition-all"
            >
              <Trophy className="w-4 h-4" />
              <span>{isEn ? "Join the 2026 League (+50 Welcome Pts)" : "2026 Gezgin Ligi'ne Katıl (+50 Hoşgeldin P)"}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4.5. HAFTANIN ÖNE ÇIKAN GEZGİNLERİ (Admin Onaylı + Keşfet Akışı Kısayolu) */}
      <FeaturedTravelersStrip travelers={featuredTravelers} isEn={isEn} />

      {/* 5. ALT EYLEM ÇAĞRISI */}
      <section className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full text-center">
        <div className="p-7 sm:p-12 rounded-3xl bg-gradient-to-tr from-cyan-950/65 via-slate-900 to-slate-950 border border-cyan-500/30 shadow-2xl space-y-4">
          <h3 className="text-2xl sm:text-3xl font-black text-white">
            {isEn
              ? "Ready to Pin Your First Country & Claim +50 Points?"
              : "İlk Ülkeni Pinleyip +50 Hoşgeldin Puanını Almaya Hazır mısın?"}
          </h3>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            {isEn
              ? "Create your free AllTripX passport in 30 seconds — map your travels, share your /u/@username world map, and climb the leaderboard."
              : "30 saniyede ücretsiz AllTripX pasaportunu aç; haritanı oluştur, paylaşılabilir /u/@kullanıcıadı linkini al ve liderlik tablosunda yüksel."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm sm:text-base font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 shadow-xl shadow-cyan-500/25 min-h-[48px]"
            >
              <span>{isEn ? "Join AllTripX — Free" : "Hemen Katıl — Ücretsiz"}</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 min-h-[48px]"
            >
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>{isEn ? "Browse All Guides" : "Tüm Rehberleri Gör"}</span>
            </Link>
          </div>
          <div className="pt-3 border-t border-white/10">
            <AppStoreBadges isEn={isEn} variant="compact" align="center" />
          </div>
        </div>
      </section>

      {/* Footer (Apple & Google Mağaza zorunlu yasal linkleri eksiksiz korunur) */}
      <footer className="relative z-10 border-t border-white/10 bg-slate-950 py-8 px-4 sm:px-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Resmi @alltripx Sosyal Medya Kanalları & Mobil Uygulama */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-white text-sm">
                All<span className="text-cyan-400">TripX</span>
              </span>
              <span className="text-slate-600">|</span>
              <span>© 2026 AllTripX Platform. {isEn ? "All rights reserved." : "Tüm hakları saklıdır."}</span>
            </div>
            <OfficialSocialLinks isEn={isEn} variant="footer" />
          </div>

          <AppStoreBadges isEn={isEn} variant="compact" align="center" />

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-slate-400">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`hover:text-white transition-colors cursor-pointer ${isEn ? "text-cyan-400 font-bold" : ""}`}
            >
              English
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setLanguage("tr")}
              className={`hover:text-white transition-colors cursor-pointer ${!isEn ? "text-cyan-400 font-bold" : ""}`}
            >
              Türkçe
            </button>
            <span>•</span>
            <Link href="/destinations" className="hover:text-white transition-colors">
              {isEn ? "City Guides" : "Şehir Rehberleri"}
            </Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-white transition-colors">
              {isEn ? "Privacy" : "Gizlilik"}
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              {isEn ? "Terms" : "Koşullar"}
            </Link>
            <span>•</span>
            <Link href="/support" className="hover:text-white transition-colors">
              {isEn ? "Support" : "Destek"}
            </Link>
            <span>•</span>
            <Link href="/delete-account" className="hover:text-white transition-colors">
              {isEn ? "Delete Account" : "Hesap Silme"}
            </Link>
            <span>•</span>
            <Link href="/login" className="hover:text-white transition-colors">
              {isEn ? "Sign In" : "Giriş Yap"}
            </Link>
            <span>•</span>
            <Link href="/register" className="hover:text-white transition-colors">
              {isEn ? "Sign Up" : "Kayıt Ol"}
            </Link>
          </div>
        </div>
      </footer>

      {/* Üyeliksiz Deneme -> Kayıt / Giriş Yönlendirme Modalı */}
      {tryModal && modalCopy && (
        <div
          className="fixed inset-0 z-[2000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTryModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-3xl bg-slate-900 border border-cyan-500/40 shadow-2xl p-6 space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTryModal(null)}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-2.5 pr-8">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-extrabold">
                <Coins className="w-3.5 h-3.5" />
                <span>{modalCopy.badge}</span>
              </span>
              <h3 className="text-xl font-black text-white leading-snug">{modalCopy.title}</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{modalCopy.desc}</p>
            </div>

            <div className="space-y-2.5 pt-1">
              <Link
                href="/register"
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 text-slate-950 text-sm font-extrabold shadow-lg shadow-cyan-500/20"
              >
                <span>{isEn ? "Create Free Account" : "Ücretsiz Hesap Oluştur"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full inline-flex items-center justify-center min-h-[46px] px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold"
              >
                {isEn ? "I Already Have an Account — Sign In" : "Zaten Üyeyim — Giriş Yap"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
