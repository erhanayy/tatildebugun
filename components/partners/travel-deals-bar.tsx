"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Car,
  CarTaxiFront,
  ExternalLink,
  Luggage,
  Plane,
  Scale,
  ShieldCheck,
  Smartphone,
  Ticket,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  buildPartnerGoPath,
  resolveSmartEsimPartner,
  type AffiliatePlacement,
  type PartnerKey,
} from "@/lib/partners/affiliate";

interface PublicPartnerState {
  enabledPartners: PartnerKey[];
  cashbackPartners: PartnerKey[];
  viewerCountry: string | null;
}

const DEFAULT_PUBLIC_STATE: PublicPartnerState = {
  enabledPartners: ["yesim", "airalo", "getyourguide", "booking"],
  cashbackPartners: ["yesim", "airalo", "flights", "car_rental", "flight_claim"],
  viewerCountry: null,
};

let cachedPublicState: PublicPartnerState | null = null;
let inflightRequest: Promise<PublicPartnerState> | null = null;

async function fetchPublicPartnerState(): Promise<PublicPartnerState> {
  if (cachedPublicState) return cachedPublicState;
  if (!inflightRequest) {
    inflightRequest = fetch("/api/partners/public")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            enabledPartners?: PartnerKey[];
            cashbackPartners?: PartnerKey[];
            viewerCountry?: string | null;
          } | null
        ) => {
          const nextState: PublicPartnerState = {
            enabledPartners:
              data && Array.isArray(data.enabledPartners)
                ? data.enabledPartners
                : DEFAULT_PUBLIC_STATE.enabledPartners,
            cashbackPartners:
              data && Array.isArray(data.cashbackPartners)
                ? data.cashbackPartners
                : DEFAULT_PUBLIC_STATE.cashbackPartners,
            viewerCountry: typeof data?.viewerCountry === "string" ? data.viewerCountry : null,
          };
          cachedPublicState = nextState;
          return nextState;
        }
      )
      .catch(() => DEFAULT_PUBLIC_STATE)
      .finally(() => {
        inflightRequest = null;
      });
  }
  return inflightRequest;
}

export function usePublicPartnerState(): PublicPartnerState {
  const [state, setState] = useState<PublicPartnerState>(
    () => cachedPublicState ?? DEFAULT_PUBLIC_STATE
  );

  useEffect(() => {
    let active = true;
    fetchPublicPartnerState().then((nextState) => {
      if (active) setState(nextState);
    });
    return () => {
      active = false;
    };
  }, []);

  return state;
}

export function useEnabledPartners(): PartnerKey[] {
  return usePublicPartnerState().enabledPartners;
}

interface TravelDealsBarProps {
  cityName?: string;
  countryCode?: string | null;
  checkin?: string | Date | null;
  checkout?: string | Date | null;
  placement: AffiliatePlacement;
  variant?: "banner" | "compact" | "strip" | "icons";
}

export function TravelDealsBar({
  cityName,
  countryCode,
  checkin,
  checkout,
  placement,
  variant = "banner",
}: TravelDealsBarProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const normalizedLocale: "tr" | "en" = isEn ? "en" : "tr";
  const { enabledPartners, cashbackPartners, viewerCountry } = usePublicPartnerState();
  const isCashbackPartner = (key: PartnerKey | null) =>
    Boolean(key && cashbackPartners.includes(key));
  const [clientTimeZone, setClientTimeZone] = useState<string | null>(null);

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setClientTimeZone(tz);
    } catch {
      // Tarayıcı saat dilimi okunamazsa sunucu yedeklerine düşer
    }
  }, []);

  const hasBooking = enabledPartners.includes("booking");
  const hasGyg = enabledPartners.includes("getyourguide");
  const hasFlights = enabledPartners.includes("flights");
  const hasCarRental = enabledPartners.includes("car_rental");
  const hasTransfer = enabledPartners.includes("transfer");
  const hasLuggage = enabledPartners.includes("luggage");
  const hasFlightClaim = enabledPartners.includes("flight_claim");
  const esimPartner = resolveSmartEsimPartner({
    enabledPartners,
    viewerCountry,
    timeZone: clientTimeZone,
    locale: normalizedLocale,
  });
  const hasInsurance = enabledPartners.includes("insurance");

  if (
    !hasBooking &&
    !hasGyg &&
    !hasFlights &&
    !hasCarRental &&
    !hasTransfer &&
    !hasLuggage &&
    !hasFlightClaim &&
    !esimPartner &&
    !hasInsurance
  ) {
    return null;
  }

  const makeHref = (partner: PartnerKey) =>
    buildPartnerGoPath({
      partner,
      placement,
      country: countryCode,
      city: cityName,
      checkin,
      checkout,
      locale: normalizedLocale,
      tz: clientTimeZone,
    });

  const bookingHref = makeHref("booking");
  const gygHref = makeHref("getyourguide");
  const flightsHref = makeHref("flights");
  const carRentalHref = makeHref("car_rental");
  const transferHref = makeHref("transfer");
  const luggageHref = makeHref("luggage");
  const flightClaimHref = makeHref("flight_claim");
  const esimHref = esimPartner ? makeHref(esimPartner) : "";
  const esimTitle = esimPartner === "yesim" ? "Yesim eSIM" : "Airalo eSIM";
  const insuranceHref = makeHref("insurance");

  if (variant === "icons") {
    const cityPrefix = cityName ? `${cityName} · ` : "";
    const iconItems: Array<{
      key: string;
      href: string;
      tooltip: string;
      icon: typeof Smartphone;
      hoverClass: string;
    }> = [];

    if (esimPartner) {
      const rewardSuffix = isCashbackPartner(esimPartner) ? " 🎁" : "";
      iconItems.push({
        key: esimPartner,
        href: esimHref,
        tooltip: isEn
          ? `${cityPrefix}eSIM Data${rewardSuffix}`
          : `${cityPrefix}eSIM İnternet${rewardSuffix}`,
        icon: Smartphone,
        hoverClass:
          "text-emerald-400/85 hover:text-emerald-300 hover:bg-emerald-500/15 hover:border-emerald-500/45",
      });
    }
    if (hasFlights) {
      const rewardSuffix = isCashbackPartner("flights") ? " 🎁" : "";
      iconItems.push({
        key: "flights",
        href: flightsHref,
        tooltip: isEn
          ? `${cityPrefix}Flights${rewardSuffix}`
          : `${cityPrefix}Uçak Bileti${rewardSuffix}`,
        icon: Plane,
        hoverClass:
          "text-sky-400/85 hover:text-sky-300 hover:bg-sky-500/15 hover:border-sky-500/45",
      });
    }
    if (hasGyg) {
      const rewardSuffix = isCashbackPartner("getyourguide") ? " 🎁" : "";
      iconItems.push({
        key: "getyourguide",
        href: gygHref,
        tooltip: isEn
          ? `${cityPrefix}Tours & Tickets${rewardSuffix}`
          : `${cityPrefix}Tur & Müze Bileti${rewardSuffix}`,
        icon: Ticket,
        hoverClass:
          "text-amber-400/85 hover:text-amber-300 hover:bg-amber-500/15 hover:border-amber-500/45",
      });
    }
    if (hasBooking) {
      const rewardSuffix = isCashbackPartner("booking") ? " 🎁" : "";
      iconItems.push({
        key: "booking",
        href: bookingHref,
        tooltip: isEn
          ? `${cityPrefix}Hotels${rewardSuffix}`
          : `${cityPrefix}Oteller${rewardSuffix}`,
        icon: Building2,
        hoverClass:
          "text-blue-400/85 hover:text-blue-300 hover:bg-blue-500/15 hover:border-blue-500/45",
      });
    }
    if (hasCarRental) {
      const rewardSuffix = isCashbackPartner("car_rental") ? " 🎁" : "";
      iconItems.push({
        key: "car_rental",
        href: carRentalHref,
        tooltip: isEn
          ? `${cityPrefix}Car Rental${rewardSuffix}`
          : `${cityPrefix}Araç Kiralama${rewardSuffix}`,
        icon: Car,
        hoverClass:
          "text-indigo-400/85 hover:text-indigo-300 hover:bg-indigo-500/15 hover:border-indigo-500/45",
      });
    }
    if (hasTransfer) {
      const rewardSuffix = isCashbackPartner("transfer") ? " 🎁" : "";
      iconItems.push({
        key: "transfer",
        href: transferHref,
        tooltip: isEn
          ? `${cityPrefix}Airport Transfer${rewardSuffix}`
          : `${cityPrefix}Havalimanı Transferi${rewardSuffix}`,
        icon: CarTaxiFront,
        hoverClass:
          "text-teal-400/85 hover:text-teal-300 hover:bg-teal-500/15 hover:border-teal-500/45",
      });
    }
    if (hasLuggage) {
      const rewardSuffix = isCashbackPartner("luggage") ? " 🎁" : "";
      iconItems.push({
        key: "luggage",
        href: luggageHref,
        tooltip: isEn
          ? `${cityPrefix}Luggage Storage${rewardSuffix}`
          : `${cityPrefix}Bavul Emaneti${rewardSuffix}`,
        icon: Luggage,
        hoverClass:
          "text-rose-400/85 hover:text-rose-300 hover:bg-rose-500/15 hover:border-rose-500/45",
      });
    }
    if (hasFlightClaim) {
      const rewardSuffix = isCashbackPartner("flight_claim") ? " 🎁" : "";
      iconItems.push({
        key: "flight_claim",
        href: flightClaimHref,
        tooltip: isEn
          ? `${cityPrefix}Flight Delay Claim${rewardSuffix}`
          : `${cityPrefix}Rötar Tazminatı${rewardSuffix}`,
        icon: Scale,
        hoverClass:
          "text-orange-400/85 hover:text-orange-300 hover:bg-orange-500/15 hover:border-orange-500/45",
      });
    }
    if (hasInsurance) {
      const rewardSuffix = isCashbackPartner("insurance") ? " 🎁" : "";
      iconItems.push({
        key: "insurance",
        href: insuranceHref,
        tooltip: isEn
          ? `${cityPrefix}Travel Insurance${rewardSuffix}`
          : `${cityPrefix}Seyahat Sigortası${rewardSuffix}`,
        icon: ShieldCheck,
        hoverClass:
          "text-purple-400/85 hover:text-purple-300 hover:bg-purple-500/15 hover:border-purple-500/45",
      });
    }

    if (iconItems.length === 0) return null;

    return (
      <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-950/45 rounded-b-3xl">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {iconItems.map((item, idx) => {
            const Icon = item.icon;
            const tooltipPositionClass =
              idx === 0
                ? "left-0"
                : idx === iconItems.length - 1
                  ? "right-0"
                  : "left-1/2 -translate-x-1/2";
            return (
              <a
                key={item.key}
                href={item.href}
                target="_blank"
                rel="nofollow noopener noreferrer sponsored"
                title={item.tooltip}
                aria-label={item.tooltip}
                className={`relative group/icon inline-flex items-center justify-center min-w-[40px] min-h-[40px] sm:min-w-[34px] sm:min-h-[34px] rounded-xl bg-slate-900/90 border border-slate-800/90 transition-all duration-150 ${item.hoverClass}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span
                  role="tooltip"
                  className={`pointer-events-none opacity-0 translate-y-1 group-hover/icon:opacity-100 group-hover/icon:translate-y-0 group-focus-visible/icon:opacity-100 group-focus-visible/icon:translate-y-0 transition-all duration-150 absolute bottom-full ${tooltipPositionClass} mb-2 px-2.5 py-1 rounded-lg bg-slate-950/95 border border-slate-700 text-[11px] font-bold text-white whitespace-nowrap shadow-xl z-40`}
                >
                  {item.tooltip}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    );
  }

  if (variant === "strip") {
    return (
      <div className="max-w-5xl mx-auto pt-1">
        <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl bg-slate-900/70 border border-slate-800/90 backdrop-blur-md">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1.5">
            {isEn ? "Travel Tools:" : "Seyahat Araçları:"}
          </span>
          {esimPartner && (
            <a
              href={esimHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              title={esimTitle}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-xs font-bold transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>eSIM</span>
            </a>
          )}
          {hasFlights && (
            <a
              href={flightsHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-300 text-xs font-bold transition-colors"
            >
              <Plane className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Flights" : "Uçak Bileti"}</span>
            </a>
          )}
          {hasGyg && (
            <a
              href={gygHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-300 text-xs font-bold transition-colors"
            >
              <Ticket className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Tours & Tickets" : "Tur & Bilet"}</span>
            </a>
          )}
          {hasBooking && (
            <a
              href={bookingHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-300 text-xs font-bold transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Hotels" : "Otel"}</span>
            </a>
          )}
          {hasCarRental && (
            <a
              href={carRentalHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 text-xs font-bold transition-colors"
            >
              <Car className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Car Rental" : "Araç"}</span>
            </a>
          )}
          {hasTransfer && (
            <a
              href={transferHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/25 text-teal-300 text-xs font-bold transition-colors"
            >
              <CarTaxiFront className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Transfer" : "Transfer"}</span>
            </a>
          )}
          {hasLuggage && (
            <a
              href={luggageHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-xs font-bold transition-colors"
            >
              <Luggage className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Luggage" : "Bavul"}</span>
            </a>
          )}
          {hasFlightClaim && (
            <a
              href={flightClaimHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 text-xs font-bold transition-colors"
            >
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Flight Claim" : "Rötar Tazminatı"}</span>
            </a>
          )}
          {hasInsurance && (
            <a
              href={insuranceHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[36px] px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 text-purple-300 text-xs font-bold transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Insurance" : "Sigorta"}</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isEn ? `Trip Essentials • ${cityName}` : `Yolculuk Hazırlığı • ${cityName}`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {hasFlights && (
            <a
              href={flightsHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 text-sky-600 dark:text-sky-300 text-xs font-semibold transition-colors"
            >
              <Plane className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Flights" : "Uçak"}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {hasBooking && (
            <a
              href={bookingHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-600 dark:text-blue-300 text-xs font-semibold transition-colors"
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Hotels" : "Oteller"}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {hasGyg && (
            <a
              href={gygHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-semibold transition-colors"
            >
              <Ticket className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Tours" : "Turlar"}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {esimPartner && (
            <a
              href={esimHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              title={esimTitle}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>eSIM</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {hasTransfer && (
            <a
              href={transferHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/25 text-teal-700 dark:text-teal-300 text-xs font-semibold transition-colors"
            >
              <CarTaxiFront className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Transfer" : "Transfer"}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {hasCarRental && (
            <a
              href={carRentalHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors"
            >
              <Car className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Car" : "Araç"}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {hasInsurance && (
            <a
              href={insuranceHref}
              target="_blank"
              rel="nofollow noopener noreferrer sponsored"
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 text-purple-700 dark:text-purple-300 text-xs font-semibold transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? "Insurance" : "Sigorta"}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4 p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800/90 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
          {isEn
            ? `Travel Essentials for ${cityName}`
            : `${cityName} Seyahat Fırsatları`}
        </div>
        <span className="text-[10px] text-slate-500">
          {isEn ? "Trusted travel partners" : "Güvenilir seyahat iş ortakları"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {esimPartner && (
          <a
            href={esimHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            title={esimTitle}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-colors"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Get eSIM" : "eSIM Al"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasFlights && (
          <a
            href={flightsHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-sky-300 text-xs font-bold transition-colors"
          >
            <Plane className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Find Flights" : "Uçak Bileti"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasGyg && (
          <a
            href={gygHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors"
          >
            <Ticket className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Tours & Tickets" : "Tur & Biletler"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasBooking && (
          <a
            href={bookingHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-300 text-xs font-bold transition-colors"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>{isEn ? "View Hotels" : "Otelleri Gör"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasCarRental && (
          <a
            href={carRentalHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold transition-colors"
          >
            <Car className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Car Rental" : "Araç Kirala"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasTransfer && (
          <a
            href={transferHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 text-teal-300 text-xs font-bold transition-colors"
          >
            <CarTaxiFront className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Airport Transfer" : "Havalimanı Transfer"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasLuggage && (
          <a
            href={luggageHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold transition-colors"
          >
            <Luggage className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Luggage Storage" : "Bavul Bırak"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasFlightClaim && (
          <a
            href={flightClaimHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-300 text-xs font-bold transition-colors"
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Flight Delay Claim" : "Rötar Tazminatı"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasInsurance && (
          <a
            href={insuranceHref}
            target="_blank"
            rel="nofollow noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-bold transition-colors"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Travel Insurance" : "Seyahat Sigortası"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
      </div>
    </div>
  );
}

interface PlaceTicketButtonProps {
  cityName: string;
  countryCode?: string | null;
  placeName: string;
}

export function PlaceTicketButton({
  cityName,
  countryCode,
  placeName,
}: PlaceTicketButtonProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const enabledPartners = useEnabledPartners();

  if (!enabledPartners.includes("getyourguide")) {
    return null;
  }

  const href = buildPartnerGoPath({
    partner: "getyourguide",
    placement: "place_card",
    country: countryCode,
    city: cityName,
    place: placeName,
    locale: isEn ? "en" : "tr",
  });

  return (
    <a
      href={href}
      target="_blank"
      rel="nofollow noopener noreferrer sponsored"
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold transition-colors"
      title={isEn ? "Check tickets & guided tours" : "Bilet ve turları gör"}
    >
      <Ticket className="w-3 h-3 shrink-0" />
      <span>{isEn ? "Tickets" : "Bilet"}</span>
    </a>
  );
}
