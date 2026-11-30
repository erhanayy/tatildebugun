import { and, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/lib/db";
import { placesOfInterest, users, visits } from "@/lib/db/schema";
import { findCountryByNameOrCode, getLocalizedCountryName } from "@/lib/world-cities";
import { buildCitySlug } from "./slugs";

export interface PublicTravelerVisitPin {
  id: string;
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  cityName: string;
  citySlug: string;
  hasSeoGuide: boolean;
  latitude: number;
  longitude: number;
  visitYear: number | null;
}

export interface PublicTravelerCountrySummary {
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  cities: Array<{
    cityName: string;
    citySlug: string;
    hasSeoGuide: boolean;
  }>;
}

export interface PublicTravelerProfileData {
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  baseCity: string | null;
  baseCountry: string | null;
  travelerScore: number;
  countriesCount: number;
  citiesCount: number;
  worldPercentage: number;
  stars: number;
  pins: PublicTravelerVisitPin[];
  countries: PublicTravelerCountrySummary[];
}

export function normalizePublicUsername(raw: string): string {
  return decodeURIComponent(raw || "")
    .trim()
    .replace(/^@+/, "")
    .toLowerCase();
}

/**
 * Herkese açık gezgin haritası (/u/@username veya /u/username) için Sıfır-PII veri yükleyici.
 * - Yalnızca `isActive = true` VE `mapPrivacy = 'public'` olan kullanıcıları döner.
 * - Yalnızca `visibility = 'public'` ziyaretleri gösterir.
 * - E-posta, telefon ve özel ziyaretler ASLA sorgulanmaz veya döndürülmez.
 */
export async function getPublicTravelerProfile(
  rawUsername: string
): Promise<PublicTravelerProfileData | null> {
  const cleanUsername = normalizePublicUsername(rawUsername);
  if (!cleanUsername || !/^[a-z0-9._-]{2,50}$/i.test(cleanUsername)) {
    return null;
  }

  const [user] = await db
    .select({
      id: users.id,
      username: users.username,
      fullName: users.fullName,
      showFullName: users.showFullName,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      baseCity: users.baseCity,
      baseCountry: users.baseCountry,
      travelerScore: users.travelerScore,
      mapPrivacy: users.mapPrivacy,
      isActive: users.isActive,
    })
    .from(users)
    .where(ilike(users.username, cleanUsername))
    .limit(1);

  if (!user || !user.isActive || user.mapPrivacy !== "public" || !user.username) {
    return null;
  }

  const publicVisits = await db
    .select({
      id: visits.id,
      countryCode: visits.countryCode,
      countryName: visits.countryName,
      cityName: visits.cityName,
      latitude: visits.latitude,
      longitude: visits.longitude,
      visitYear: visits.visitYear,
    })
    .from(visits)
    .where(and(eq(visits.userId, user.id), eq(visits.visibility, "public")))
    .orderBy(desc(visits.visitYear), desc(visits.createdAt));

  // Hangi şehirlerin halihazırda SEO rehberi olduğunu tek sorguda öğren
  const guideSlugsRows = await db
    .selectDistinct({ citySlug: placesOfInterest.citySlug })
    .from(placesOfInterest)
    .where(eq(placesOfInterest.isCustom, false));

  const availableGuideSlugs = new Set(
    guideSlugsRows.map((r) => r.citySlug).filter((s): s is string => Boolean(s))
  );

  // Şehir bazlı pinleri tekilleştir (aynı şehir 3 kez ziyaret edildiyse haritada temiz 1 pin)
  const pinMap = new Map<string, PublicTravelerVisitPin>();
  const countryMap = new Map<string, PublicTravelerCountrySummary>();

  for (const v of publicVisits) {
    const cc = v.countryCode.trim().toUpperCase();
    const cityName = v.cityName.trim();
    const cSlug = buildCitySlug(cityName, cc);
    const hasSeoGuide = availableGuideSlugs.has(cSlug);

    const countryMatch = findCountryByNameOrCode(cc);
    const countryNameTr = countryMatch
      ? getLocalizedCountryName(countryMatch, "tr") || v.countryName
      : v.countryName;
    const countryNameEn = countryMatch
      ? getLocalizedCountryName(countryMatch, "en") || v.countryName
      : v.countryName;

    if (!pinMap.has(cSlug)) {
      pinMap.set(cSlug, {
        id: v.id,
        countryCode: cc,
        countryNameTr,
        countryNameEn,
        cityName,
        citySlug: cSlug,
        hasSeoGuide,
        latitude: v.latitude,
        longitude: v.longitude,
        visitYear: v.visitYear,
      });
    }

    let cEntry = countryMap.get(cc);
    if (!cEntry) {
      cEntry = {
        countryCode: cc,
        countryNameTr,
        countryNameEn,
        cities: [],
      };
      countryMap.set(cc, cEntry);
    }
    if (!cEntry.cities.some((c) => c.citySlug === cSlug)) {
      cEntry.cities.push({ cityName, citySlug: cSlug, hasSeoGuide });
    }
  }

  const pins = Array.from(pinMap.values());
  const countries = Array.from(countryMap.values()).sort(
    (a, b) => b.cities.length - a.cities.length || a.countryNameTr.localeCompare(b.countryNameTr, "tr")
  );

  const countriesCount = countries.length;
  const citiesCount = pins.length;
  const worldPercentage = Math.min(100, Number(((countriesCount / 195) * 100).toFixed(1)));
  const stars = Math.floor(countriesCount / 5);

  // Avatar base64 ise doğrudan /api/user/avatar?id=... veya null yerine güvenli kontrol:
  // Public profilde yalnızca http(s) veya güvenli /api/user/avatar kullan
  const safeAvatarUrl =
    user.avatarUrl && user.avatarUrl.startsWith("http")
      ? user.avatarUrl
      : user.avatarUrl
        ? `/api/user/avatar?id=${encodeURIComponent(user.id)}`
        : null;

  return {
    username: user.username,
    displayName: user.showFullName ? user.fullName : `@${user.username}`,
    bio: user.bio,
    avatarUrl: safeAvatarUrl,
    baseCity: user.baseCity,
    baseCountry: user.baseCountry,
    travelerScore: user.travelerScore,
    countriesCount,
    citiesCount,
    worldPercentage,
    stars,
    pins,
    countries,
  };
}

