"use client";

import { useEffect, useState } from "react";
import { Building2, ExternalLink, ShieldCheck, Smartphone, Ticket } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  buildPartnerGoPath,
  resolveSmartEsimPartner,
  type AffiliatePlacement,
  type PartnerKey,
} from "@/lib/partners/affiliate";

interface PublicPartnerState {
  enabledPartners: PartnerKey[];
  viewerCountry: string | null;
}

const DEFAULT_PUBLIC_STATE: PublicPartnerState = {
  enabledPartners: ["yesim", "airalo", "getyourguide", "booking"],
  viewerCountry: null,
};

let cachedPublicState: PublicPartnerState | null = null;
let inflightRequest: Promise<PublicPartnerState> | null = null;

async function fetchPublicPartnerState(): Promise<PublicPartnerState> {
  if (cachedPublicState) return cachedPublicState;
  if (!inflightRequest) {
    inflightRequest = fetch("/api/partners/public")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enabledPartners?: PartnerKey[]; viewerCountry?: string | null } | null) => {
        const nextState: PublicPartnerState = {
          enabledPartners:
            data && Array.isArray(data.enabledPartners)
              ? data.enabledPartners
              : DEFAULT_PUBLIC_STATE.enabledPartners,
          viewerCountry: typeof data?.viewerCountry === "string" ? data.viewerCountry : null,
        };
        cachedPublicState = nextState;
        return nextState;
      })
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
  cityName: string;
  countryCode?: string | null;
  checkin?: string | Date | null;
  checkout?: string | Date | null;
  placement: AffiliatePlacement;
  variant?: "banner" | "compact";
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
  const { enabledPartners, viewerCountry } = usePublicPartnerState();

  const hasBooking = enabledPartners.includes("booking");
  const hasGyg = enabledPartners.includes("getyourguide");
  const esimPartner = resolveSmartEsimPartner({
    enabledPartners,
    viewerCountry,
    locale: normalizedLocale,
  });
  const hasInsurance = enabledPartners.includes("insurance");

  if (!hasBooking && !hasGyg && !esimPartner && !hasInsurance) {
    return null;
  }

  const bookingHref = buildPartnerGoPath({
    partner: "booking",
    placement,
    country: countryCode,
    city: cityName,
    checkin,
    checkout,
    locale: normalizedLocale,
  });

  const gygHref = buildPartnerGoPath({
    partner: "getyourguide",
    placement,
    country: countryCode,
    city: cityName,
    locale: normalizedLocale,
  });

  const esimHref = esimPartner
    ? buildPartnerGoPath({
        partner: esimPartner,
        placement,
        country: countryCode,
        city: cityName,
        locale: normalizedLocale,
      })
    : "";
  const esimTitle = esimPartner === "yesim" ? "Yesim eSIM" : "Airalo eSIM";

  const insuranceHref = buildPartnerGoPath({
    partner: "insurance",
    placement,
    country: countryCode,
    city: cityName,
    locale: normalizedLocale,
  });

  if (variant === "compact") {
    return (
      <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isEn ? `Trip Essentials • ${cityName}` : `Yolculuk Hazırlığı • ${cityName}`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {hasBooking && (
            <a
              href={bookingHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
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
              rel="noopener noreferrer sponsored"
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
              rel="noopener noreferrer sponsored"
              title={esimTitle}
              className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>eSIM</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
          )}
          {hasInsurance && (
            <a
              href={insuranceHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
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
            rel="noopener noreferrer sponsored"
            title={esimTitle}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition-colors"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Get eSIM" : "eSIM Al"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasBooking && (
          <a
            href={bookingHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-300 text-xs font-bold transition-colors"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>{isEn ? "View Hotels" : "Otelleri Gör"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasGyg && (
          <a
            href={gygHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors"
          >
            <Ticket className="w-4 h-4 shrink-0" />
            <span>{isEn ? "Tours & Tickets" : "Tur & Biletler"}</span>
            <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
          </a>
        )}
        {hasInsurance && (
          <a
            href={insuranceHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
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
      rel="noopener noreferrer sponsored"
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-[11px] font-bold transition-colors"
      title={isEn ? "Check tickets & guided tours" : "Bilet ve turları gör"}
    >
      <Ticket className="w-3 h-3 shrink-0" />
      <span>{isEn ? "Tickets" : "Bilet"}</span>
    </a>
  );
}
