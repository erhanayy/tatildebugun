"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  Ticket,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { TravelDealsBar } from "@/components/partners/travel-deals-bar";
import { buildPartnerGoPath } from "@/lib/partners/affiliate";
import type { PublicPlaceGuideData } from "@/lib/seo/destinations";
import { PublicHeader } from "./public-header";
import { OfficialSocialLinks } from "@/components/social/official-social-links";
import { AppStoreBadges } from "@/components/shared/app-store-badges";

interface PlaceGuideViewProps {
  data: PublicPlaceGuideData;
}

export function PlaceGuideView({ data }: PlaceGuideViewProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const normalizedLocale: "tr" | "en" = isEn ? "en" : "tr";

  const { place, nearbyPlaces } = data;
  const countryLabel = isEn ? data.countryNameEn : data.countryNameTr;
  const summary = isEn
    ? place.summaryEn || place.summaryTr || place.description
    : place.summaryTr || place.summaryEn || place.description;

  const ticketHref = buildPartnerGoPath({
    partner: "getyourguide",
    placement: "place_card",
    country: data.countryCode,
    city: data.cityName,
    place: place.name,
    locale: normalizedLocale,
  });

  const googleMapsHref =
    typeof place.latitude === "number" && typeof place.longitude === "number"
      ? `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${place.name} ${data.cityName}`
        )}`;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col overflow-x-hidden">
      <PublicHeader activePath="destinations" />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 space-y-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          <Link href="/" className="hover:text-cyan-300 py-1">
            AllTripX
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <Link href="/destinations" className="hover:text-cyan-300 py-1">
            {isEn ? "City Guides" : "Şehir Rehberleri"}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <Link href={`/destinations/${data.citySlug}`} className="hover:text-cyan-300 py-1">
            {data.cityName}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-slate-200 font-semibold">{place.name}</span>
        </nav>

        {/* Mekan Ana Kartı */}
        <article className="rounded-3xl overflow-hidden bg-slate-900/85 border border-slate-800 shadow-2xl">
          {place.imageUrl && (
            <div className="relative h-60 sm:h-80 bg-slate-950 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={place.imageUrl}
                alt={`${place.name} — ${data.cityName}, ${countryLabel}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
            </div>
          )}

          <div className="p-5 sm:p-8 space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold">
                  {data.cityName}, {countryLabel}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-semibold uppercase text-[10px]">
                  {place.category}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                {place.name}
              </h1>
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {summary ||
                (isEn
                  ? `${place.name} is one of the notable attractions to explore in ${data.cityName}, ${countryLabel}. Check guided tours, skip-the-line tickets, and nearby sights below.`
                  : `${place.name}, ${data.cityName} (${countryLabel}) gezinizde keşfedebileceğiniz önemli noktalardan biridir. Rehberli turları, bilet seçeneklerini ve yakındaki diğer mekanları aşağıda inceleyebilirsiniz.`)}
            </p>

            {/* Ana Aksiyon Butonları (Kural 13: flex-wrap, min-h-[44px]) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={ticketHref}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 text-sm font-extrabold shadow-lg shadow-amber-500/20 transition-all"
              >
                <Ticket className="w-4 h-4 shrink-0" />
                <span>
                  {isEn ? "Check Tickets & Guided Tours" : "Bilet & Rehberli Turları Gör"}
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>

              <a
                href={googleMapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition-colors"
              >
                <Navigation className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>{isEn ? "Open in Maps" : "Haritada Yol Tarifi"}</span>
              </a>

              <Link
                href={`/destinations/${data.citySlug}`}
                className="inline-flex items-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-300 text-xs font-bold transition-colors"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>
                  {isEn ? `All ${data.cityName} Places` : `Tüm ${data.cityName} Mekanları`}
                </span>
              </Link>
            </div>
          </div>
        </article>

        {/* Şehir eSIM & Otel Fırsatları */}
        <TravelDealsBar
          cityName={data.cityName}
          countryCode={data.countryCode}
          placement="tatildeyim_banner"
          variant="banner"
        />

        {/* Yakındaki Diğer Mekanlar (Güçlü SEO İç Linkleme) */}
        {nearbyPlaces.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-cyan-400" />
              <span>
                {isEn
                  ? `Nearby Sights in ${data.cityName}`
                  : `${data.cityName} İçindeki Yakın Mekanlar`}
              </span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {nearbyPlaces.map((np) => (
                <Link
                  key={np.id}
                  href={`/destinations/${data.citySlug}/${np.placeSlug}`}
                  className="group rounded-2xl overflow-hidden bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 transition-colors flex flex-col"
                >
                  <div className="relative h-32 bg-slate-950 overflow-hidden">
                    {np.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={np.imageUrl}
                        alt={np.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <MapPin className="w-7 h-7 text-slate-700" />
                      </div>
                    )}
                    {np.distanceKm !== null && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/85 border border-white/15 text-[10px] font-bold text-cyan-300">
                        {np.distanceKm < 1
                          ? `${Math.round(np.distanceKm * 1000)} m`
                          : `${np.distanceKm.toFixed(1)} km`}
                      </span>
                    )}
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white group-hover:text-cyan-300 line-clamp-1">
                      {np.name}
                    </span>
                    <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Dönüşüm CTA */}
        <section className="rounded-3xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-teal-950/60 border border-cyan-500/30 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              {isEn ? `Visited ${place.name}?` : `${place.name} Mekanını Gezdin mi?`}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {isEn
                ? "Log your visit with GPS check-in or photo matching and earn traveler points on AllTripX."
                : "AllTripX'te haritana işle, fotoğraf GPS'i ile otomatik eşleştir ve gezgin puanları kazan."}
            </p>
          </div>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:brightness-110 min-h-[44px] shrink-0"
          >
            <span>{isEn ? "Join Free" : "Ücretsiz Katıl"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        <AppStoreBadges isEn={isEn} variant="banner" />

        <div className="pt-2">
          <OfficialSocialLinks isEn={isEn} variant="footer" />
        </div>
      </main>
    </div>
  );
}

