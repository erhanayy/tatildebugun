"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  MapPin,
  LocateFixed,
  Loader2,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Info,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/context";
import { CountryFlag } from "@/components/ui/country-flag";
import {
  getCurrentNativeLocation,
  triggerHaptic,
} from "@/lib/mobile/capacitor-bridge";
import {
  resolveLiveCityFromGpsAction,
  performCityGpsCheckinAction,
  type ResolvedGpsCity,
} from "@/lib/actions/checkin";
import { triggerFloatingPoints } from "@/components/points/floating-points-effect";
import type { CityCheckinEligibilityResult } from "@/lib/checkin/rules";

interface CityCheckinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CityCheckinModal({
  isOpen,
  onClose,
  onSuccess,
}: CityCheckinModalProps) {
  const router = useRouter();
  const { locale } = useTranslation();
  const isEn = locale === "en";

  const [mounted, setMounted] = useState(false);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [resolvedCity, setResolvedCity] = useState<ResolvedGpsCity | null>(null);
  const [eligibility, setEligibility] =
    useState<CityCheckinEligibilityResult | null>(null);
  const [accuracyWarning, setAccuracyWarning] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setNotes("");
      void detectCurrentLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  async function detectCurrentLocation() {
    setLocating(true);
    setGpsError(null);
    setResolvedCity(null);
    setEligibility(null);
    setAccuracyWarning(false);

    try {
      const pos = await getCurrentNativeLocation();
      if (!pos) {
        setGpsError(
          isEn
            ? "Location access denied or unavailable. Please enable GPS permission for AllTripX in Settings."
            : "Konum izni alınamadı veya GPS kapalı. Lütfen cihaz ayarlarından AllTripX konum iznini açıp tekrar deneyin."
        );
        return;
      }

      setCoords(pos);
      const res = await resolveLiveCityFromGpsAction({
        latitude: pos.latitude,
        longitude: pos.longitude,
        accuracy: pos.accuracy,
      });

      if (!res.success || !res.city || !res.eligibility) {
        setGpsError(
          res.error ||
            (isEn
              ? "Could not detect your current city."
              : "Bulunduğunuz şehir tespit edilemedi.")
        );
        return;
      }

      setResolvedCity(res.city);
      setEligibility(res.eligibility);
      setAccuracyWarning(Boolean(res.accuracyWarning));
      void triggerHaptic("light");
    } catch {
      setGpsError(
        isEn
          ? "An error occurred while reading GPS coordinates."
          : "GPS konumu okunurken bir hata oluştu."
      );
    } finally {
      setLocating(false);
    }
  }

  async function handleConfirmCheckin() {
    if (!coords || !resolvedCity || accuracyWarning) return;

    setSubmitting(true);
    try {
      const res = await performCityGpsCheckinAction({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        notes: notes.trim() || null,
      });

      if (!res.success) {
        toast.error(
          res.error ||
            (isEn ? "Check-in could not be completed." : "Check-in tamamlanamadı.")
        );
        return;
      }

      const cityLabel = `${resolvedCity.cityName}, ${
        isEn ? resolvedCity.countryNameEn : resolvedCity.countryNameTr
      }`;

      if ((res.pointsDelta ?? 0) > 0) {
        triggerFloatingPoints({
          points: res.pointsDelta!,
          label: isEn ? `City Check-in: ${resolvedCity.cityName}` : `Şehir Check-in: ${resolvedCity.cityName}`,
        });
        toast.success(
          isEn
            ? `📍 Checked in at ${cityLabel}! +${res.pointsDelta} Pts earned & shared to Explore Feed.`
            : `📍 ${cityLabel} check-in tamamlandı! +${res.pointsDelta} Puan kazandınız ve Keşfet'te paylaşıldı.`
        );
      } else {
        void triggerHaptic("success");
        const reasonMsg =
          res.eligibilityReason === "master_location"
            ? isEn
              ? `📍 Checked in at ${cityLabel} (Home city — 0 Pts, shared to Explore Feed).`
              : `📍 ${cityLabel} check-in Keşfet'e paylaşıldı (Ana şehriniz/ülkeniz olduğu için puan eklenmedi).`
            : isEn
              ? `📍 Checked in at ${cityLabel} (Already earned within 10 days — 0 Pts, shared to Explore Feed).`
              : `📍 ${cityLabel} check-in Keşfet'e paylaşıldı (Aynı şehirde 10 gün içinde puan alındığı için 0 Puan).`;
        toast.success(reasonMsg);
      }

      window.dispatchEvent(new CustomEvent("refresh-points"));
      onSuccess?.();
      onClose();
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9995] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-emerald-500/30 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Başlık */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-2 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-cyan-950/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <LocateFixed className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-base text-white truncate">
                {isEn ? "Live City GPS Check-in" : "Canlı Şehir GPS Check-in"}
              </h3>
              <p className="text-[11px] text-emerald-300/90 truncate">
                {isEn
                  ? "+100 Pts per city · Shared to Explore Feed"
                  : "Şehir başı +100 Puan · Keşfet'e otomatik düşer"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Gövde */}
        <div className="p-4 sm:p-5 space-y-4">
          {locating ? (
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">
                  {isEn ? "Reading live GPS signal..." : "Canlı GPS konumunuz alınıyor..."}
                </p>
                <p className="text-xs text-slate-400">
                  {isEn
                    ? "Matching your exact city securely on server"
                    : "Bulunduğunuz şehir güvenli biçimde doğrulanıyor"}
                </p>
              </div>
            </div>
          ) : gpsError ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-800/60 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-200 leading-relaxed">{gpsError}</p>
              </div>
              <button
                type="button"
                onClick={() => void detectCurrentLocation()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isEn ? "Try Again" : "Tekrar Dene"}</span>
              </button>
            </div>
          ) : resolvedCity && eligibility ? (
            <>
              {/* Tespit Edilen Şehir Kartı */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CountryFlag countryCode={resolvedCity.countryCode} width={30} height={20} />
                    <div className="min-w-0">
                      <p className="text-base font-black text-white truncate">
                        {resolvedCity.cityName}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        {isEn ? resolvedCity.countryNameEn : resolvedCity.countryNameTr}
                      </p>
                    </div>
                  </div>

                  {coords && (
                    <span
                      className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border shrink-0 ${
                        accuracyWarning
                          ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                          : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      }`}
                    >
                      GPS ±{Math.round(coords.accuracy)} m
                    </span>
                  )}
                </div>

                {/* Puan Uygunluk Durumu */}
                {accuracyWarning ? (
                  <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/50 text-xs text-rose-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>
                      {isEn
                        ? "GPS accuracy is too low (>500m). Move outdoors or refresh GPS."
                        : "GPS hassasiyeti çok düşük (>500 m). Lütfen açık alanda yenileyin."}
                    </span>
                  </div>
                ) : eligibility.eligible ? (
                  <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-xs text-emerald-200 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                      {isEn ? "Eligible for City Check-in Reward" : "Şehir Check-in Puanına Uygun"}
                    </span>
                    <span className="font-black text-emerald-300 shrink-0">+100 P</span>
                  </div>
                ) : eligibility.reason === "master_location" ? (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      {isEn
                        ? "This is your home city/country (0 Pts). Your check-in will still be shared to Explore Feed."
                        : "Ana şehriniz/ülkeniz olduğu için puan eklenmez (0 P), ancak check-in Keşfet akışında paylaşılır."}
                    </span>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      {isEn
                        ? `You already earned check-in points in ${resolvedCity.cityName} within 10 days (0 Pts). Moving to another city earns +100 Pts! This check-in will still post to Explore Feed.`
                        : `${resolvedCity.cityName} şehrinde son 10 gün içinde check-in puanı aldığınız için 0 Puan (başka bir şehre geçtiğinizde +100 P kazanırsınız). Check-in yine de Keşfet akışına düşer.`}
                    </span>
                  </div>
                )}
              </div>

              {/* Opsiyonel Kısa Not */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  {isEn ? "Share a quick moment (optional)" : "Kısa bir not paylaş (opsiyonel)"}
                </label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isEn
                      ? `Greetings from ${resolvedCity.cityName}!`
                      : `${resolvedCity.cityName} şehrinden selamlar!`
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
              </div>

              {/* Aksiyon Butonları */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void detectCurrentLocation()}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer min-h-[44px]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isEn ? "Refresh GPS" : "Konumu Yenile"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmCheckin}
                  disabled={submitting || accuracyWarning}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black shadow-lg shadow-emerald-600/25 disabled:opacity-50 cursor-pointer min-h-[44px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isEn ? "Checking in..." : "Kaydediliyor..."}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {eligibility.eligible
                          ? isEn
                            ? "Check-in (+100 Pts)"
                            : "Check-in Yap (+100 P)"
                          : isEn
                            ? "Share Check-in"
                            : "Check-in Paylaş"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
