"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Globe2, MapPin, Search, Sparkles } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import type { PublicDestinationCard } from "@/lib/seo/destinations";
import { PublicHeader } from "./public-header";

interface DestinationsDirectoryClientProps {
  cities: PublicDestinationCard[];
}

export function DestinationsDirectoryClient({ cities }: DestinationsDirectoryClientProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [query, setQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState<string>("ALL");

  const countries = useMemo(() => {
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
      .slice(0, 14);
  }, [cities, isEn]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cities.filter((c) => {
      if (countryFilter !== "ALL" && c.countryCode !== countryFilter) return false;
      if (!q) return true;
      return (
        c.cityName.toLowerCase().includes(q) ||
        c.countryNameTr.toLowerCase().includes(q) ||
        c.countryNameEn.toLowerCase().includes(q) ||
        c.topPlaces.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [cities, countryFilter, query]);

  const totalPlaces = useMemo(() => cities.reduce((acc, c) => acc + c.placeCount, 0), [cities]);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-x-hidden">
      <PublicHeader activePath="destinations" />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Hero */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isEn
                ? `${cities.length} Cities • ${totalPlaces.toLocaleString("en-US")}+ Landmarks`
                : `${cities.length} Şehir • ${totalPlaces.toLocaleString("tr-TR")}+ Gezilecek Yer`}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            {isEn ? (
              <>
                Explore World{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                  City Guides
                </span>
              </>
            ) : (
              <>
                Dünya ve Türkiye{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                  Şehir Rehberleri
                </span>
              </>
            )}
          </h1>

          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            {isEn
              ? "Browse iconic museums, historical landmarks, smart walking routes, tickets, and eSIM essentials — completely free, no login required."
              : "İkonik müzeler, tarihi mekanlar, akıllı yürüyüş rotaları, hızlı geçiş biletleri ve eSIM fırsatları — üyelik gerektirmeden hemen keşfedin."}
          </p>

          {/* Arama */}
          <div className="relative max-w-xl mx-auto pt-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 mt-1 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? "Search city, country or landmark (e.g. Paris, Louvre, Istanbul)..."
                  : "Şehir, ülke veya mekan ara (ör. Paris, Louvre, İstanbul, Roma)..."
              }
              className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-2xl bg-slate-900 border border-slate-800 focus:border-cyan-500 focus:outline-none text-sm text-white placeholder:text-slate-500 shadow-lg"
            />
          </div>
        </section>

        {/* Ülke Filtreleri (Kural 13: flex-wrap, sıfır yatay kaydırma) */}
        <section className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setCountryFilter("ALL")}
            className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              countryFilter === "ALL"
                ? "bg-cyan-500 text-slate-950 border-cyan-400"
                : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700"
            }`}
          >
            {isEn ? `All (${cities.length})` : `Tümü (${cities.length})`}
          </button>
          {countries.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setCountryFilter(c.code)}
              className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                countryFilter === c.code
                  ? "bg-cyan-500 text-slate-950 border-cyan-400"
                  : "bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              {c.name} ({c.count})
            </button>
          ))}
        </section>

        {/* Şehir Kartları Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 rounded-3xl bg-slate-900/60 border border-slate-800 space-y-3">
            <Compass className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">
              {isEn
                ? "No matching destinations found. Try another city or landmark name."
                : "Eşleşen şehir veya mekan bulunamadı. Başka bir arama deneyin."}
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((city) => {
              const countryLabel = isEn ? city.countryNameEn : city.countryNameTr;
              return (
                <Link
                  key={city.citySlug}
                  href={`/destinations/${city.citySlug}`}
                  className="group rounded-3xl overflow-hidden bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 transition-all duration-200 flex flex-col shadow-lg"
                >
                  <div className="relative h-44 bg-gradient-to-br from-slate-800 via-slate-900 to-cyan-950 overflow-hidden">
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
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-cyan-300 mb-0.5">
                          {countryLabel}
                        </span>
                        <h2 className="text-xl font-black text-white leading-tight">
                          {city.cityName}
                        </h2>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-[11px] font-bold text-emerald-300 shrink-0">
                        {city.placeCount} {isEn ? "spots" : "mekan"}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {city.topPlaces.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300"
                        >
                          <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{p}</span>
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-bold text-cyan-400 group-hover:text-cyan-300">
                      <span>{isEn ? "Open City Guide" : "Şehir Rehberini Aç"}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </section>
        )}

        {/* Dönüşüm CTA */}
        <section className="rounded-3xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-teal-950/70 border border-cyan-500/30 p-6 sm:p-10 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            {isEn
              ? "Pin Every City You Visit & Earn Traveler Points"
              : "Gezdiğin Her Şehri Haritana İşle & Gezgin Puanı Kazan"}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto">
            {isEn
              ? "Create your free AllTripX passport, auto-match visited spots from your photo GPS, and share your interactive world map with friends."
              : "Ücretsiz AllTripX pasaportunu oluştur, fotoğraflarının GPS verisinden gezdiğin mekanları tek tıkla eşleştir ve interaktif dünya haritanı arkadaşlarınla paylaş."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 min-h-[44px]"
            >
              <span>{isEn ? "Create Free Travel Map" : "Ücretsiz Seyahat Haritamı Oluştur"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

