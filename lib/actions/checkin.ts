"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import { users, visits, userPointsLedger } from "@/lib/db/schema";
import { eq, and, gte, lte, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { City } from "country-state-city";
import { awardPoints } from "@/lib/points/engine";
import { findCountryByNameOrCode, getLocalizedCountryName } from "@/lib/world-cities";
import {
  CITY_CHECKIN_COOLDOWN_DAYS,
  CITY_CHECKIN_POINTS,
  MAX_GPS_ACCURACY_METERS,
  evaluateCityCheckinEligibility,
  normalizeCityCheckinKey,
  type CityCheckinEligibilityResult,
} from "@/lib/checkin/rules";

const gpsCoordsSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(50000).optional().default(50),
});

const performCheckinSchema = gpsCoordsSchema.extend({
  notes: z.string().trim().max(300).optional().nullable(),
});

interface IndexedCityPoint {
  name: string;
  countryCode: string;
  stateCode: string;
  lat: number;
  lng: number;
}

let cachedCityPoints: IndexedCityPoint[] | null = null;

function getCityPointsIndex(): IndexedCityPoint[] {
  if (cachedCityPoints) return cachedCityPoints;
  const all = City.getAllCities();
  const list: IndexedCityPoint[] = [];
  for (let i = 0; i < all.length; i++) {
    const c = all[i];
    const lat = Number(c.latitude);
    const lng = Number(c.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    list.push({
      name: c.name,
      countryCode: c.countryCode.toUpperCase(),
      stateCode: (c.stateCode || "").toUpperCase(),
      lat,
      lng,
    });
  }
  cachedCityPoints = list;
  return list;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mapEffectiveCountryCode(rawCountryCode: string, stateCode: string): string {
  if (rawCountryCode === "GB") {
    if (stateCode === "SCT") return "GB-SCT";
    if (stateCode === "WLS") return "GB-WLS";
    if (stateCode === "NIR") return "GB-NIR";
    if (stateCode === "ENG") return "GB-ENG";
  }
  return rawCountryCode;
}

export interface ResolvedGpsCity {
  cityName: string;
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  distanceKm: number;
  latitude: number;
  longitude: number;
}

function resolveNearestCityOffline(latitude: number, longitude: number): ResolvedGpsCity | null {
  const all = getCityPointsIndex();
  const thresholds = [1.0, 2.5, 6.0];

  for (const deg of thresholds) {
    let best: IndexedCityPoint | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let i = 0; i < all.length; i++) {
      const c = all[i];
      if (Math.abs(c.lat - latitude) > deg || Math.abs(c.lng - longitude) > deg) {
        continue;
      }
      const d = haversineKm(latitude, longitude, c.lat, c.lng);
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }

    if (best) {
      const effectiveCode = mapEffectiveCountryCode(best.countryCode, best.stateCode);
      const matchedCountry = findCountryByNameOrCode(effectiveCode) ?? {
        code: effectiveCode,
        name: effectiveCode,
      };
      return {
        cityName: best.name,
        countryCode: effectiveCode,
        countryNameTr: getLocalizedCountryName(matchedCountry, "tr"),
        countryNameEn: getLocalizedCountryName(matchedCountry, "en"),
        distanceKm: Math.round(bestDist * 10) / 10,
        latitude: best.lat,
        longitude: best.lng,
      };
    }
  }

  return null;
}

async function getUserRecentAwardedCityCheckins(userId: string, now: Date) {
  const tenDaysMs = CITY_CHECKIN_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
  const fromDate = new Date(now.getTime() - tenDaysMs);
  const toDate = new Date(now.getTime() + tenDaysMs);

  const rows = await db
    .select({
      createdAt: userPointsLedger.createdAt,
      metadata: userPointsLedger.metadata,
      referenceId: userPointsLedger.referenceId,
    })
    .from(userPointsLedger)
    .where(
      and(
        eq(userPointsLedger.userId, userId),
        eq(userPointsLedger.actionType, "checkin_pin"),
        gt(userPointsLedger.finalPoints, 0),
        gte(userPointsLedger.createdAt, fromDate),
        lte(userPointsLedger.createdAt, toDate)
      )
    );

  return rows
    .map((r) => {
      const meta = (r.metadata || {}) as Record<string, unknown>;
      const cityKey =
        typeof meta.cityKey === "string"
          ? meta.cityKey
          : typeof meta.countryCode === "string" && typeof meta.cityName === "string"
            ? normalizeCityCheckinKey(meta.countryCode, meta.cityName)
            : "";
      return {
        cityKey,
        createdAt: r.createdAt,
      };
    })
    .filter((item) => Boolean(item.cityKey));
}

/**
 * Cihazın canlı GPS koordinatını offline şehir indeksinden çözer ve puan uygunluğunu önizler.
 */
export async function resolveLiveCityFromGpsAction(input: {
  latitude: number;
  longitude: number;
  accuracy?: number;
}): Promise<{
  success: boolean;
  error?: string;
  city?: ResolvedGpsCity;
  eligibility?: CityCheckinEligibilityResult;
  accuracyWarning?: boolean;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapın." };
  }

  const parsed = gpsCoordsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Geçersiz konum koordinatı." };
  }

  const { latitude, longitude, accuracy } = parsed.data;
  const city = resolveNearestCityOffline(latitude, longitude);
  if (!city) {
    return {
      success: false,
      error: "Bu koordinat için yakın şehir tespit edilemedi. Lütfen açık alanda tekrar deneyin.",
    };
  }

  const [userRow] = await db
    .select({ baseCountry: users.baseCountry, baseCity: users.baseCity })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  const now = new Date();
  const awardedCheckins = await getUserRecentAwardedCityCheckins(session.user.id, now);
  const eligibility = evaluateCityCheckinEligibility({
    userBaseCountry: userRow?.baseCountry,
    userBaseCity: userRow?.baseCity,
    targetCountryCode: city.countryCode,
    targetCityName: city.cityName,
    awardedCheckins,
    now,
  });

  return {
    success: true,
    city,
    eligibility,
    accuracyWarning: accuracy > MAX_GPS_ACCURACY_METERS,
  };
}

/**
 * Canlı Şehir GPS Check-in işlemini kaydeder:
 * - Her zaman Keşfet (/feed) akışına ve haritaya düşer (visitType: "checkin", visibility: "public").
 * - Ana şehir/ülke değilse ve aynı şehirde ±10 gün içinde puanlı check-in yoksa düz +100 Puan verir.
 */
export async function performCityGpsCheckinAction(input: {
  latitude: number;
  longitude: number;
  accuracy?: number;
  notes?: string | null;
}): Promise<{
  success: boolean;
  error?: string;
  visitId?: string;
  city?: ResolvedGpsCity;
  pointsDelta?: number;
  eligibilityReason?: CityCheckinEligibilityResult["reason"];
  cooldownDaysRemaining?: number;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapın." };
  }

  const parsed = performCheckinSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Geçersiz check-in verisi." };
  }

  const { latitude, longitude, accuracy, notes } = parsed.data;

  if (accuracy > MAX_GPS_ACCURACY_METERS) {
    return {
      success: false,
      error: `GPS doğruluğu çok düşük (±${Math.round(accuracy)} m). Lütfen konum hassasiyetini açıp tekrar deneyin.`,
    };
  }

  const city = resolveNearestCityOffline(latitude, longitude);
  if (!city) {
    return {
      success: false,
      error: "Bu konum için şehir eşleşmesi bulunamadı.",
    };
  }

  const userId = session.user.id;
  const now = new Date();

  try {
    const [userRow] = await db
      .select({ baseCountry: users.baseCountry, baseCity: users.baseCity })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    const awardedCheckins = await getUserRecentAwardedCityCheckins(userId, now);
    const eligibility = evaluateCityCheckinEligibility({
      userBaseCountry: userRow?.baseCountry,
      userBaseCity: userRow?.baseCity,
      targetCountryCode: city.countryCode,
      targetCityName: city.cityName,
      awardedCheckins,
      now,
    });

    // 1. Check-in her durumda Keşfet akışına ve haritaya düşer
    const cleanNote = notes?.trim() || null;
    const [insertedVisit] = await db
      .insert(visits)
      .values({
        userId,
        countryCode: city.countryCode,
        countryName: city.countryNameTr,
        cityName: city.cityName,
        latitude,
        longitude,
        dateType: "exact",
        startDate: now,
        endDate: now,
        visitYear: now.getFullYear(),
        visitMonth: now.getMonth() + 1,
        stayDurationDays: 1,
        visitType: "checkin",
        visibility: "public",
        notes: cleanNote,
      })
      .returning({ id: visits.id });

    // 2. Yalnızca kurallara uygunsa çarpansız düz +100 Puan ver
    let pointsDelta = 0;
    if (eligibility.eligible) {
      const pointRes = await awardPoints({
        userId,
        actionType: "checkin_pin",
        basePoints: CITY_CHECKIN_POINTS,
        multiplier: 1.0,
        referenceId: insertedVisit.id,
        referenceType: "visit",
        description: `Canlı Şehir GPS Check-in: ${city.cityName}, ${city.countryNameTr}`,
        metadata: {
          cityKey: eligibility.cityKey,
          cityName: city.cityName,
          countryCode: city.countryCode,
          latitude,
          longitude,
          accuracy: Math.round(accuracy),
        },
      });
      pointsDelta = pointRes.finalPoints;
    }

    revalidatePath("/dashboard");
    revalidatePath("/feed");
    revalidatePath("/tatildeyim");
    revalidatePath("/passport");
    revalidatePath("/points");
    revalidatePath("/rewards");

    return {
      success: true,
      visitId: insertedVisit.id,
      city,
      pointsDelta,
      eligibilityReason: eligibility.reason,
      cooldownDaysRemaining: eligibility.cooldownDaysRemaining,
    };
  } catch (error) {
    console.error("performCityGpsCheckinAction error:", error instanceof Error ? error.message : "unknown");
    return {
      success: false,
      error: "Check-in kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.",
    };
  }
}
