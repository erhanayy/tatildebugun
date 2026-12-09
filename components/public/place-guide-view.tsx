"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Footprints,
  Globe2,
  HelpCircle,
  MapPin,
  Navigation,
  Sun,
  Ticket,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { TravelDealsBar } from "@/components/partners/travel-deals-bar";
import { buildPartnerGoPath } from "@/lib/partners/affiliate";
import type { PublicPlaceGuideData } from "@/lib/seo/destinations";
import {
  formatCoordinates,
  formatDistanceWithWalk,
} from "@/lib/seo/place-enrichment";
import { PublicHeader } from "./public-header";
import { OfficialSocialLinks } from "@/components/social/official-social-links";
import { AppStoreBadges } from "@/components/shared/app-store-badges";
import { ShareGuideButton } from "./share-guide-button";

interface PlaceGuideViewProps {
  data: PublicPlaceGuideData;
}

export function PlaceGuideView({ data }: PlaceGuideViewProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const normalizedLocale: "tr" | "en" = isEn ? "en" : "tr";

  const { place, nearbyPlaces, visitEssentials, itineraryMatch, faqItems, nearbyCities } = data;
  const countryLabel = isEn ? data.countryNameEn : data.countryNameTr;
  const summary = isEn
    ? place.summaryEn || place.summaryTr || place.description
    : place.summaryTr || place.summaryEn || place.description;
  const coordsLabel = formatCoordinates(place.latitude, place.longitude);
  const closestPlace = nearbyPlaces[0] ?? null;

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
                <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-semibold text-[11px]">
                  {isEn ? visitEssentials.categoryLabelEn : visitEssentials.categoryLabelTr}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold text-[11px]">
                  ⏱️ {isEn ? visitEssentials.durationLabelEn : visitEssentials.durationLabelTr}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                {place.name}
              </h1>
            </div>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {summary ||
                (isEn
                  ? `${place.name} is a ${visitEssentials.categoryLabelEn.toLowerCase()} in ${data.cityName}, ${countryLabel} (${data.totalCityPlaces} curated sights in the city guide). Plan around ${visitEssentials.durationLabelEn} here and explore nearby walkable stops below.`
                  : `${place.name}, ${data.cityName} (${countryLabel}) rehberindeki ${data.totalCityPlaces} mekan arasında öne çıkan bir ${visitEssentials.categoryLabelTr.toLowerCase()} noktasıdır. Ortalama ${visitEssentials.durationLabelTr} ayırarak yakındaki yürünebilir duraklarla birleştirebilirsiniz.`)}
            </p>

            {/* Ziyaret Özeti 4'lü Bilgi Kartı (Sıfır AI · Gerçek DB Verisi · Kural 13 Mobil-First) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{isEn ? "Visit Duration" : "Tahmini Süre"}</span>
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-white">
                  {isEn ? visitEssentials.durationLabelEn : visitEssentials.durationLabelTr}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isEn ? "Best Time" : "En İyi Saat"}</span>
                </div>
                <p className="text-xs font-bold text-slate-100 leading-snug">
                  {isEn ? visitEssentials.bestTimeEn : visitEssentials.bestTimeTr}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <Footprints className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{isEn ? "Closest Sight" : "En Yakın Durak"}</span>
                </div>
                <p className="text-xs font-bold text-slate-100 leading-snug line-clamp-2">
                  {closestPlace
                    ? closestPlace.distanceKm !== null
                      ? `${closestPlace.name} (${formatDistanceWithWalk(closestPlace.distanceKm, isEn)})`
                      : closestPlace.name
                    : `${data.cityName} (${data.totalCityPlaces})`}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>{isEn ? "Location / GPS" : "Konum / GPS"}</span>
                </div>
                <p className="text-xs font-bold text-slate-100 leading-snug">
                  {coordsLabel || `${data.cityName}, ${countryLabel}`}
                </p>
              </div>
            </div>

            {/* Pratik Ziyaret İpucu & Akıllı Yürüyüş Rotası Bağlantısı */}
            <div className="rounded-2xl bg-cyan-950/35 border border-cyan-500/25 p-4 space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                <span className="font-extrabold text-cyan-300">
                  {isEn ? "Visitor Tip: " : "Gezgin İpucu: "}
                </span>
                {isEn ? visitEssentials.practicalTipEn : visitEssentials.practicalTipTr}
              </p>

              {itineraryMatch ? (
                <div className="pt-2 border-t border-cyan-500/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="text-xs text-slate-300 leading-relaxed">
                    <span className="inline-flex items-center gap-1 font-extrabold text-emerald-300 mr-1.5">
                      <Footprints className="w-3.5 h-3.5 shrink-0" />
                      {isEn
                        ? `Day ${itineraryMatch.dayNumber} Walking Route · Stop #${itineraryMatch.stopNumber}/${itineraryMatch.totalStopsInDay}:`
                        : `${itineraryMatch.dayNumber}. Gün Yürüyüş Rotası · Durak #${itineraryMatch.stopNumber}/${itineraryMatch.totalStopsInDay}:`}
                    </span>
                    <span>
                      {itineraryMatch.prevStopName ? `${itineraryMatch.prevStopName} → ` : ""}
                      <strong className="text-white">{place.name}</strong>
                      {itineraryMatch.nextStopName ? ` → ${itineraryMatch.nextStopName}` : ""}
                    </span>
                  </div>
                  <Link
                    href={`/destinations/${data.citySlug}`}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-cyan-300 hover:text-cyan-200 shrink-0 min-h-[36px]"
                  >
                    <span>{isEn ? "View Full Route" : "Tüm Rotayı Gör"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                data.totalItineraryDays > 0 && (
                  <div className="pt-2 border-t border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                    <span>
                      {isEn
                        ? `Ready-made ${data.totalItineraryDays}-day walking itinerary & ${data.totalCityPlaces} sights available for ${data.cityName}.`
                        : `${data.cityName} için ${data.totalItineraryDays} günlük hazır yürüyüş rotası ve ${data.totalCityPlaces} mekan rehberi mevcut.`}
                    </span>
                    <Link
                      href={`/destinations/${data.citySlug}`}
                      className="inline-flex items-center gap-1 font-extrabold text-cyan-300 hover:text-cyan-200"
                    >
                      <span>{isEn ? "Open City Route" : "Şehir Rotasını Aç"}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )
              )}
            </div>

            {/* Ana Aksiyon Butonları (Kural 13: flex-wrap, min-h-[44px]) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={ticketHref}
                target="_blank"
                rel="nofollow noopener noreferrer sponsored"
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

              <ShareGuideButton
                title={`${place.name}, ${data.cityName} — AllTripX`}
                text={
                  isEn
                    ? `${place.name} in ${data.cityName}: visit guide, walking distance & nearby sights on AllTripX.`
                    : `${place.name} (${data.cityName}) gezi rehberi, ziyaret süresi ve yakındaki mekanlar AllTripX'te.`
                }
                url={`https://alltripx.com/destinations/${data.citySlug}/${place.placeSlug}`}
                isEn={isEn}
                className="min-h-[46px]"
              />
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
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-slate-950/90 border border-white/15 text-[10px] font-bold text-cyan-300">
                        {formatDistanceWithWalk(np.distanceKm, isEn)}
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

        {/* Mekan Özelinde Sık Sorulan Sorular (SEO FAQPage ile %100 uyumlu) */}
        {faqItems.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-cyan-400 shrink-0" />
              <span>
                {isEn
                  ? `Frequently Asked Questions About ${place.name}`
                  : `${place.name} Hakkında Sık Sorulan Sorular`}
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {faqItems.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-1.5"
                >
                  <h3 className="text-sm font-extrabold text-white leading-snug">
                    {isEn ? faq.questionEn : faq.questionTr}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {isEn ? faq.answerEn : faq.answerTr}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Komşu & İlgili Şehir Rehberleri (Güçlü İç Linkleme) */}
        {nearbyCities.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {isEn
                  ? `Explore Nearby City Guides Around ${data.cityName}`
                  : `${data.cityName} Yakınındaki Diğer Şehir Rehberleri`}
              </span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {nearbyCities.map((nc) => (
                <Link
                  key={nc.citySlug}
                  href={`/destinations/${nc.citySlug}`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-xs font-bold text-slate-200 hover:text-cyan-200 transition-colors"
                >
                  <span>{nc.cityName}</span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {nc.placeCount} {isEn ? "sights" : "mekan"}
                    {nc.distanceKm !== null ? ` · ${nc.distanceKm} km` : ""}
                  </span>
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

