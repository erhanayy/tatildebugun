"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  Footprints,
  Globe2,
  Landmark,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { PlaceTicketButton, TravelDealsBar } from "@/components/partners/travel-deals-bar";
import type { PublicCityGuideData } from "@/lib/seo/destinations";
import { PublicHeader } from "./public-header";
import { OfficialSocialLinks } from "@/components/social/official-social-links";
import { AppStoreBadges } from "@/components/shared/app-store-badges";
import { ShareGuideButton } from "./share-guide-button";

interface CityGuideViewProps {
  guide: PublicCityGuideData;
}

const CATEGORY_LABELS: Record<string, { tr: string; en: string }> = {
  ALL: { tr: "Tümü", en: "All" },
  museum: { tr: "Müzeler", en: "Museums" },
  historic: { tr: "Tarihi", en: "Historic" },
  monument: { tr: "Anıtlar", en: "Landmarks" },
  nature: { tr: "Doğa & Park", en: "Nature & Parks" },
  view: { tr: "Manzara & Meydan", en: "Views & Squares" },
};

export function CityGuideView({ guide }: CityGuideViewProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [selectedCat, setSelectedCat] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeDay, setActiveDay] = useState<number>(guide.itineraries[0]?.dayNumber ?? 1);

  const countryLabel = isEn ? guide.countryNameEn : guide.countryNameTr;

  const availableCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of guide.places) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    return ["ALL", "museum", "historic", "monument", "nature", "view"].filter(
      (c) => c === "ALL" || (counts.get(c) || 0) > 0
    );
  }, [guide.places]);

  const filteredPlaces = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return guide.places.filter((p) => {
      if (selectedCat !== "ALL" && p.category !== selectedCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.summaryTr || "").toLowerCase().includes(q) ||
        (p.summaryEn || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      );
    });
  }, [guide.places, searchTerm, selectedCat]);

  const activeItinerary = guide.itineraries.find((it) => it.dayNumber === activeDay);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-x-hidden">
      <PublicHeader activePath="destinations" />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 space-y-8">
        {/* Breadcrumb + Tek Tık Paylaş */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            <Link href="/" className="hover:text-cyan-300 py-1">
              AllTripX
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <Link href="/destinations" className="hover:text-cyan-300 py-1">
              {isEn ? "City Guides" : "Şehir Rehberleri"}
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-slate-200 font-semibold">{guide.cityName}</span>
          </nav>
          <ShareGuideButton
            title={isEn ? `${guide.cityName} Travel Guide — AllTripX` : `${guide.cityName} Gezi Rehberi — AllTripX`}
            text={
              isEn
                ? `Explore ${guide.places.length} top sights & smart walking routes in ${guide.cityName} on AllTripX!`
                : `${guide.cityName} için ${guide.places.length} mekan ve hazır yürüyüş rotaları AllTripX'te!`
            }
            url={`https://alltripx.com/destinations/${guide.citySlug}`}
            isEn={isEn}
          />
        </div>

        {/* Hero Kartı */}
        <section className="relative rounded-3xl overflow-hidden border border-slate-800 bg-slate-900/90">
          <div className="relative h-56 sm:h-72 bg-gradient-to-br from-cyan-950 via-slate-900 to-slate-950">
            {guide.heroImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={guide.heroImageUrl}
                alt={`${guide.cityName}, ${countryLabel}`}
                className="w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 sm:left-8 sm:right-8 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-[11px] font-bold uppercase tracking-wider">
                  {countryLabel}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-white/15 text-emerald-300 text-[11px] font-bold">
                  {guide.places.length} {isEn ? "Top Places" : "Gezilecek Yer"}
                </span>
                {guide.itineraries.length > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-white/15 text-amber-300 text-[11px] font-bold">
                    {guide.itineraries.length} {isEn ? "Day Walking Plan" : "Günlük Yürüyüş Rotası"}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                {isEn
                  ? `${guide.cityName} Travel Guide`
                  : `${guide.cityName} Gezi Rehberi`}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                {isEn
                  ? `Discover the best landmarks, museums, walking itineraries, skip-the-line tickets, and eSIM data plans in ${guide.cityName}, ${countryLabel}.`
                  : `${guide.cityName} (${countryLabel}) bölgesindeki en ikonik mekanlar, müzeler, akıllı yürüyüş rotaları, hızlı geçiş biletleri ve eSIM seçenekleri.`}
              </p>
            </div>
          </div>
        </section>

        {/* Affiliate Seyahat Fırsatları Şeridi (TR -> Yesim, Yurtdışı -> Airalo, GYG, Booking) */}
        <TravelDealsBar
          cityName={guide.cityName}
          countryCode={guide.countryCode}
          placement="tatildeyim_banner"
          variant="banner"
        />

        {/* Akıllı Günlük Yürüyüş Rotaları (Varsa) */}
        {guide.itineraries.length > 0 && (
          <section className="rounded-3xl bg-slate-900/75 border border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                <h2 className="text-lg sm:text-xl font-extrabold text-white">
                  {isEn ? "Smart Walking Itineraries" : "Akıllı Günlük Yürüyüş Rotaları"}
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {guide.itineraries.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setActiveDay(it.dayNumber)}
                    className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      activeDay === it.dayNumber
                        ? "bg-amber-500 text-slate-950 border-amber-400"
                        : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {isEn ? `Day ${it.dayNumber}` : `${it.dayNumber}. Gün`}
                  </button>
                ))}
              </div>
            </div>

            {activeItinerary && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="text-base font-bold text-white">{activeItinerary.title}</h3>
                    {activeItinerary.description && (
                      <p className="text-xs text-slate-400 mt-0.5">{activeItinerary.description}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
                      <Footprints className="w-3.5 h-3.5 text-cyan-400" />
                      {(activeItinerary.totalDistanceMeters / 1000).toFixed(1)} km
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      ~{Math.max(1, Math.round(activeItinerary.estimatedDurationMinutes / 60))}{" "}
                      {isEn ? "hrs" : "saat"}
                    </span>
                  </div>
                </div>

                <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeItinerary.stops.map((stop, idx) => (
                    <li
                      key={`${stop.name}-${idx}`}
                      className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/80"
                    >
                      <span className="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="font-bold text-sm text-white">{stop.name}</div>
                        {stop.walkingTip && (
                          <p className="text-xs text-slate-400 leading-relaxed">{stop.walkingTip}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

        {/* Gezilecek Yerler Kataloğu */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <Landmark className="w-5 h-5 text-cyan-400" />
              <span>
                {isEn
                  ? `Top Places to Visit in ${guide.cityName}`
                  : `${guide.cityName} Gezilecek Yerler (${filteredPlaces.length})`}
              </span>
            </h2>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isEn ? "Filter landmarks..." : "Mekan ara..."}
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-cyan-500 focus:outline-none text-xs text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Kategori Filtreleri (Kural 13: flex-wrap) */}
          <div className="flex flex-wrap gap-2">
            {availableCategories.map((cat) => {
              const label = CATEGORY_LABELS[cat] || { tr: cat, en: cat };
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    selectedCat === cat
                      ? "bg-cyan-500 text-slate-950 border-cyan-400"
                      : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  {isEn ? label.en : label.tr}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlaces.map((place) => {
              const summary = isEn
                ? place.summaryEn || place.summaryTr || place.description
                : place.summaryTr || place.summaryEn || place.description;
              const catLabel = CATEGORY_LABELS[place.category]
                ? isEn
                  ? CATEGORY_LABELS[place.category].en
                  : CATEGORY_LABELS[place.category].tr
                : place.category;

              return (
                <article
                  key={place.id}
                  className="rounded-2xl overflow-hidden bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 transition-colors flex flex-col"
                >
                  <Link
                    href={`/destinations/${guide.citySlug}/${place.placeSlug}`}
                    className="block relative h-40 bg-slate-950 overflow-hidden group"
                  >
                    {place.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={place.imageUrl}
                        alt={`${place.name} - ${guide.cityName}`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-950">
                        <MapPin className="w-8 h-8 text-slate-700" />
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-slate-950/85 border border-white/15 text-[10px] font-bold text-cyan-300">
                      {catLabel}
                    </span>
                  </Link>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <Link
                        href={`/destinations/${guide.citySlug}/${place.placeSlug}`}
                        className="block font-bold text-base text-white hover:text-cyan-300 transition-colors leading-snug"
                      >
                        {place.name}
                      </Link>
                      {summary && (
                        <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                          {summary}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                      <Link
                        href={`/destinations/${guide.citySlug}/${place.placeSlug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-cyan-400 hover:text-cyan-300 min-h-[36px]"
                      >
                        <span>{isEn ? "Details" : "Detay & Harita"}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>

                      <PlaceTicketButton
                        cityName={guide.cityName}
                        countryCode={guide.countryCode}
                        placeName={place.name}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Komşu & İlgili Şehir Rehberleri (Google İç Linkleme Ağı) */}
        {guide.nearbyCities.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <Globe2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  {isEn
                    ? `Nearby City Guides Around ${guide.cityName}`
                    : `${guide.cityName} Yakınındaki Şehir Rehberleri`}
                </span>
              </h2>
              <Link
                href="/destinations"
                className="text-xs font-bold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 min-h-[36px]"
              >
                <span>{isEn ? "All 169 Cities" : "Tüm 169 Şehir"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {guide.nearbyCities.map((nc) => (
                <Link
                  key={nc.citySlug}
                  href={`/destinations/${nc.citySlug}`}
                  className="group rounded-2xl overflow-hidden bg-slate-900/80 border border-slate-800 hover:border-cyan-500/45 transition-all flex flex-col"
                >
                  <div className="relative h-24 sm:h-28 bg-slate-950 overflow-hidden">
                    {nc.heroImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={nc.heroImageUrl}
                        alt={`${nc.cityName} — ${isEn ? nc.countryNameEn : nc.countryNameTr}`}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <MapPin className="w-6 h-6 text-slate-700" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                    {nc.distanceKm !== null && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/85 border border-white/15 text-[10px] font-bold text-emerald-300">
                        {nc.distanceKm} km
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2 min-h-[48px]">
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-white group-hover:text-cyan-300 truncate">
                        {nc.cityName}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {isEn ? nc.countryNameEn : nc.countryNameTr} · {nc.placeCount}{" "}
                        {isEn ? "sights" : "mekan"}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Alt CTA */}
        <section className="rounded-3xl bg-gradient-to-tr from-cyan-950/70 via-slate-900 to-slate-950 border border-cyan-500/30 p-6 sm:p-10 text-center space-y-3">
          <h2 className="text-xl sm:text-3xl font-black text-white">
            {isEn
              ? `Save ${guide.cityName} to Your Personal Travel Map`
              : `${guide.cityName} Rotanı Kendi Haritana Kaydet`}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            {isEn
              ? "Track every landmark you visit, auto-match your travel photos via GPS, and unlock traveler rewards on AllTripX."
              : "Gezdiğin mekanlara check-in yap, telefonundaki fotoğraflardan GPS ile otomatik mekan eşleştir ve AllTripX gezgin puanları kazan."}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 min-h-[44px]"
            >
              <span>{isEn ? "Join AllTripX — Free" : "AllTripX'e Ücretsiz Katıl"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/destinations"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-slate-200 bg-slate-900 hover:bg-slate-800 border border-slate-700 min-h-[44px]"
            >
              <span>{isEn ? "More Cities" : "Diğer Şehirler"}</span>
            </Link>
          </div>
        </section>

        <AppStoreBadges isEn={isEn} variant="banner" />

        <div className="pt-2">
          <OfficialSocialLinks isEn={isEn} variant="footer" />
        </div>
      </main>
    </div>
  );
}

