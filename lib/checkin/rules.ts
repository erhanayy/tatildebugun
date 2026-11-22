import { normalizeSearchText } from "@/lib/world-cities";

export const CITY_CHECKIN_POINTS = 100;
export const CITY_CHECKIN_COOLDOWN_DAYS = 10;
export const MAX_GPS_ACCURACY_METERS = 500;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Şehir + ülke için Türkçe/aksan bağımsız kanonik anahtar üretir.
 * Örn: ("TR", "İstanbul") -> "TR:istanbul", ("IT", "Milán") -> "IT:milan"
 */
export function normalizeCityCheckinKey(countryCode: string, cityName: string): string {
  const code = countryCode.trim().toUpperCase();
  const city = normalizeSearchText(cityName);
  return `${code}:${city}`;
}

export interface AwardedCheckinRecord {
  cityKey: string;
  createdAt: Date | string;
}

export type CityCheckinEligibilityReason =
  | "eligible"
  | "master_location"
  | "same_city_cooldown";

export interface CityCheckinEligibilityResult {
  eligible: boolean;
  points: number;
  reason: CityCheckinEligibilityReason;
  cityKey: string;
  cooldownDaysRemaining?: number;
}

/**
 * Canlı Şehir GPS Check-in puan uygunluğu (Madde 99):
 * 1. Master Şehir & Ülke (kullanıcının ana ikametgahı) -> 0 Puan (akışa düşer).
 * 2. Aynı şehirde ±10 gün içinde puanlı check-in varsa -> 0 Puan (akışa düşer).
 * 3. Başka bir şehirde (veya >10 gün sonra) -> Düz +100 Puan (çarpan yok).
 */
export function evaluateCityCheckinEligibility(input: {
  userBaseCountry?: string | null;
  userBaseCity?: string | null;
  targetCountryCode: string;
  targetCityName: string;
  awardedCheckins: AwardedCheckinRecord[];
  now?: Date;
}): CityCheckinEligibilityResult {
  const now = input.now ?? new Date();
  const targetCode = input.targetCountryCode.trim().toUpperCase();
  const targetCityNorm = normalizeSearchText(input.targetCityName);
  const cityKey = `${targetCode}:${targetCityNorm}`;

  // 1. Master Şehir & Ülke kontrolü (TR + İstanbul eşleşmesi veya şehir boşsa ülke eşleşmesi)
  const baseCode = input.userBaseCountry?.trim().toUpperCase() || "";
  const baseCityNorm = input.userBaseCity ? normalizeSearchText(input.userBaseCity) : "";

  const isMasterLocation =
    Boolean(baseCode) &&
    targetCode === baseCode &&
    (baseCityNorm ? targetCityNorm === baseCityNorm : true);

  if (isMasterLocation) {
    return {
      eligible: false,
      points: 0,
      reason: "master_location",
      cityKey,
    };
  }

  // 2. Aynı şehirde ±10 gün (COOLDOWN_DAYS) kuralı
  const nowMs = now.getTime();
  const windowMs = CITY_CHECKIN_COOLDOWN_DAYS * MS_PER_DAY;

  for (const record of input.awardedCheckins) {
    if (record.cityKey !== cityKey) continue;
    const recMs = new Date(record.createdAt).getTime();
    if (!Number.isFinite(recMs)) continue;

    const diffMs = Math.abs(nowMs - recMs);
    if (diffMs <= windowMs) {
      const elapsedDays = Math.floor(diffMs / MS_PER_DAY);
      const remaining = Math.max(1, CITY_CHECKIN_COOLDOWN_DAYS - elapsedDays);
      return {
        eligible: false,
        points: 0,
        reason: "same_city_cooldown",
        cityKey,
        cooldownDaysRemaining: remaining,
      };
    }
  }

  // 3. Uygun -> Çarpansız düz +100 Puan
  return {
    eligible: true,
    points: CITY_CHECKIN_POINTS,
    reason: "eligible",
    cityKey,
  };
}

