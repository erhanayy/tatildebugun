import { and, asc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { cityItineraries, placesOfInterest, users, visits } from "@/lib/db/schema";
import { findCountryByNameOrCode, getLocalizedCountryName } from "@/lib/world-cities";
import {
  buildCitySlug,
  buildPlaceSlug,
  haversineKm,
  isQualitySeoCity,
  isQualitySeoPlace,
} from "./slugs";
import {
  buildPlaceFaqItems,
  buildPlaceVisitEssentials,
  findPlaceRouteMatch,
  type PlaceFaqItem,
  type PlaceRouteMatch,
  type PlaceVisitEssentials,
} from "./place-enrichment";

export interface PublicDestinationCard {
  citySlug: string;
  cityName: string;
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  placeCount: number;
  photoCount: number;
  heroImageUrl: string | null;
  topPlaces: string[];
  latitude: number | null;
  longitude: number | null;
}

export interface PublicPlaceItem {
  id: string;
  name: string;
  placeSlug: string;
  category: string;
  description: string | null;
  summaryTr: string | null;
  summaryEn: string | null;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface PublicItineraryDay {
  id: string;
  dayNumber: number;
  title: string;
  theme: string | null;
  description: string | null;
  totalDistanceMeters: number;
  estimatedSteps: number;
  estimatedDurationMinutes: number;
  stops: Array<{
    orderIndex: number;
    placeId?: string;
    name: string;
    category?: string;
    latitude: number;
    longitude: number;
    imageUrl?: string;
    estimatedMinutes?: number;
    walkingTip?: string;
  }>;
}

export interface NearbyCityLink {
  citySlug: string;
  cityName: string;
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  placeCount: number;
  heroImageUrl: string | null;
  distanceKm: number | null;
}

export interface PublicCityGuideData {
  citySlug: string;
  cityName: string;
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  heroImageUrl: string | null;
  places: PublicPlaceItem[];
  itineraries: PublicItineraryDay[];
  nearbyCities: NearbyCityLink[];
}

export interface PublicPlaceGuideData {
  citySlug: string;
  cityName: string;
  countryCode: string;
  countryNameTr: string;
  countryNameEn: string;
  totalCityPlaces: number;
  totalItineraryDays: number;
  place: PublicPlaceItem;
  visitEssentials: PlaceVisitEssentials;
  itineraryMatch: PlaceRouteMatch | null;
  faqItems: PlaceFaqItem[];
  nearbyPlaces: Array<PublicPlaceItem & { distanceKm: number | null }>;
  nearbyCities: NearbyCityLink[];
}

function resolveCountryNames(countryCode: string): { tr: string; en: string } {
  const cc = countryCode.trim().toUpperCase();
  const match = findCountryByNameOrCode(cc);
  if (!match) return { tr: cc, en: cc };
  return {
    tr: getLocalizedCountryName(match, "tr") || cc,
    en: getLocalizedCountryName(match, "en") || cc,
  };
}

function scorePlace(p: {
  imageUrl: string | null;
  summaryTr: string | null;
  summaryEn: string | null;
  description: string | null;
  category: string;
}): number {
  let score = 0;
  if (p.imageUrl) score += 10;
  if (p.summaryTr) score += 4;
  if (p.summaryEn) score += 3;
  if (p.description) score += 2;
  if (p.category === "museum" || p.category === "historic" || p.category === "monument") {
    score += 2;
  }
  return score;
}

/**
 * Herkese açık /destinations dizini için tüm kaliteli şehir rehberlerini listeler.
 * 10 dakikalık bellek içi önbellek ile Googlebot taramalarında Cloud SQL yükünü minimize eder.
 */
const SEO_CACHE_TTL_MS = 10 * 60 * 1000;
const CITY_CACHE_MAX_ENTRIES = 300;
let cachedIndexData: { expiresAt: number; cards: PublicDestinationCard[] } | null = null;
const cachedCityGuides = new Map<string, { expiresAt: number; data: PublicCityGuideData }>();

export async function getPublicDestinationsIndex(): Promise<PublicDestinationCard[]> {
  const now = Date.now();
  if (cachedIndexData && cachedIndexData.expiresAt > now) {
    return cachedIndexData.cards;
  }

  const rows = await db
    .select({
      cityName: placesOfInterest.cityName,
      citySlug: placesOfInterest.citySlug,
      countryCode: placesOfInterest.countryCode,
      name: placesOfInterest.name,
      imageUrl: placesOfInterest.imageUrl,
      summaryTr: placesOfInterest.summaryTr,
      summaryEn: placesOfInterest.summaryEn,
      description: placesOfInterest.description,
      category: placesOfInterest.category,
      latitude: placesOfInterest.latitude,
      longitude: placesOfInterest.longitude,
    })
    .from(placesOfInterest)
    .where(eq(placesOfInterest.isCustom, false));

  const cityMap = new Map<
    string,
    {
      citySlug: string;
      cityName: string;
      countryCode: string;
      seenPlaceSlugs: Set<string>;
      latitude: number | null;
      longitude: number | null;
      places: Array<{ name: string; imageUrl: string | null; score: number }>;
    }
  >();

  for (const r of rows) {
    if (!isQualitySeoPlace(r.name, r.cityName)) continue;
    const slug = r.citySlug || buildCitySlug(r.cityName, r.countryCode);
    if (!slug) continue;
    const pSlug = buildPlaceSlug(r.name);

    let entry = cityMap.get(slug);
    if (!entry) {
      entry = {
        citySlug: slug,
        cityName: r.cityName.trim(),
        countryCode: r.countryCode.trim().toUpperCase(),
        seenPlaceSlugs: new Set(),
        latitude: typeof r.latitude === "number" ? r.latitude : null,
        longitude: typeof r.longitude === "number" ? r.longitude : null,
        places: [],
      };
      cityMap.set(slug, entry);
    }

    if (entry.latitude === null && typeof r.latitude === "number" && typeof r.longitude === "number") {
      entry.latitude = r.latitude;
      entry.longitude = r.longitude;
    }

    if (entry.seenPlaceSlugs.has(pSlug)) continue;
    entry.seenPlaceSlugs.add(pSlug);
    entry.places.push({
      name: r.name.trim(),
      imageUrl: r.imageUrl,
      score: scorePlace(r),
    });
  }

  const cards: PublicDestinationCard[] = [];
  for (const entry of cityMap.values()) {
    if (!isQualitySeoCity(entry.cityName, entry.places.length)) continue;
    entry.places.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "tr"));

    const hero = entry.places.find((p) => Boolean(p.imageUrl))?.imageUrl || null;
    const photoCount = entry.places.filter((p) => Boolean(p.imageUrl)).length;
    const country = resolveCountryNames(entry.countryCode);

    cards.push({
      citySlug: entry.citySlug,
      cityName: entry.cityName,
      countryCode: entry.countryCode,
      countryNameTr: country.tr,
      countryNameEn: country.en,
      placeCount: entry.places.length,
      photoCount,
      heroImageUrl: hero,
      topPlaces: entry.places.slice(0, 3).map((p) => p.name),
      latitude: entry.latitude,
      longitude: entry.longitude,
    });
  }

  // En zengin rehberler (görselli + çok mekanlı) üstte sıralansın
  cards.sort(
    (a, b) =>
      b.photoCount - a.photoCount ||
      b.placeCount - a.placeCount ||
      a.cityName.localeCompare(b.cityName, "tr")
  );
  cachedIndexData = { expiresAt: Date.now() + SEO_CACHE_TTL_MS, cards };
  return cards;
}

async function getCachedDestinationsIndex(): Promise<PublicDestinationCard[]> {
  return getPublicDestinationsIndex();
}

/**
 * Verilen şehir için mevcut DB koordinatlarından (0 AI / 0 dış çağrı) en yakın 6 komşu/ilgili şehir rehberini döner.
 */
async function computeNearbyCities(params: {
  citySlug: string;
  countryCode: string;
  latitude: number | null;
  longitude: number | null;
  limit?: number;
}): Promise<NearbyCityLink[]> {
  const allCities = await getCachedDestinationsIndex();
  const limit = params.limit ?? 6;
  const others = allCities.filter((c) => c.citySlug !== params.citySlug);

  const ranked = others.map((c) => {
    const distanceKm =
      typeof params.latitude === "number" &&
      typeof params.longitude === "number" &&
      typeof c.latitude === "number" &&
      typeof c.longitude === "number"
        ? Math.round(haversineKm(params.latitude, params.longitude, c.latitude, c.longitude))
        : null;
    const sameCountry = c.countryCode === params.countryCode;
    // Coğrafi mesafe öncelikli; aynı ülkedeki şehirlere küçük bonus (örn. Roma -> Floransa/Napoli/Venedik)
    const effectiveScore =
      distanceKm !== null ? distanceKm * (sameCountry ? 0.72 : 1) : sameCountry ? 5000 : 15000;
    return {
      citySlug: c.citySlug,
      cityName: c.cityName,
      countryCode: c.countryCode,
      countryNameTr: c.countryNameTr,
      countryNameEn: c.countryNameEn,
      placeCount: c.placeCount,
      heroImageUrl: c.heroImageUrl,
      distanceKm,
      _rank: effectiveScore,
    };
  });

  ranked.sort((a, b) => a._rank - b._rank || b.placeCount - a.placeCount);
  return ranked.slice(0, limit).map(({ _rank: _unused, ...item }) => item);
}

/**
 * Belirli bir şehir slug'ı için tüm mekanları ve günlük yürüyüş rotalarını getirir.
 */
export async function getPublicCityGuide(citySlug: string): Promise<PublicCityGuideData | null> {
  const cleanSlug = citySlug.trim().toLowerCase();
  if (!cleanSlug || cleanSlug.length > 120) return null;

  const now = Date.now();
  const cached = cachedCityGuides.get(cleanSlug);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  // 1. Önce city_slug indeksinden ara; yoksa fallback olarak uyumlu satırları kontrol et
  let rows = await db
    .select()
    .from(placesOfInterest)
    .where(and(eq(placesOfInterest.citySlug, cleanSlug), eq(placesOfInterest.isCustom, false)));

  if (rows.length === 0) {
    // Henüz backfill edilmemiş (dinamik eklenmiş) bir şehir olabilir — ülke kodunu slug sonundan çöz
    const parts = cleanSlug.split("-");
    const maybeCc = parts.length >= 2 ? parts[parts.length - 1].toUpperCase() : "";
    if (/^[A-Z]{2}$/.test(maybeCc)) {
      const candidates = await db
        .select()
        .from(placesOfInterest)
        .where(and(eq(placesOfInterest.countryCode, maybeCc), eq(placesOfInterest.isCustom, false)));
      rows = candidates.filter(
        (r) => (r.citySlug || buildCitySlug(r.cityName, r.countryCode)) === cleanSlug
      );
    }
  }

  if (rows.length === 0) return null;

  // Mekanları slug bazlı tekilleştir ve kalite skoruna göre en iyi versiyonu tut
  const placeMap = new Map<string, PublicPlaceItem & { _score: number }>();
  const rawCityNames = new Set<string>();
  let primaryCityName = rows[0].cityName.trim();
  const countryCode = rows[0].countryCode.trim().toUpperCase();

  for (const r of rows) {
    rawCityNames.add(r.cityName.trim());
    if (!isQualitySeoPlace(r.name, r.cityName)) continue;
    const pSlug = r.placeSlug || buildPlaceSlug(r.name);
    const sc = scorePlace(r);
    const prev = placeMap.get(pSlug);
    if (!prev || sc > prev._score) {
      placeMap.set(pSlug, {
        id: r.id,
        name: r.name.trim(),
        placeSlug: pSlug,
        category: r.category,
        description: r.description,
        summaryTr: r.summaryTr,
        summaryEn: r.summaryEn,
        imageUrl: r.imageUrl,
        latitude: r.latitude,
        longitude: r.longitude,
        _score: sc,
      });
    }
  }

  const places = Array.from(placeMap.values())
    .sort((a, b) => b._score - a._score || a.name.localeCompare(b.name, "tr"))
    .map(({ _score: _unused, ...item }) => item);

  if (!isQualitySeoCity(primaryCityName, places.length)) return null;

  // Aynı şehrin "Roma" / "Rome" gibi çakışmalarında daha bilinen adı seç
  const cityVariants = Array.from(rawCityNames);
  const preferredAscii = cityVariants.find((c) => c.toLowerCase() === cleanSlug.split("-")[0]);
  if (preferredAscii) primaryCityName = preferredAscii;

  // Yürüyüş rotalarını getir
  const lowerNames = cityVariants.map((n) => n.toLowerCase());
  const itinRows = await db
    .select()
    .from(cityItineraries)
    .where(
      and(
        eq(cityItineraries.countryCode, countryCode),
        or(...lowerNames.map((n) => sql`LOWER(${cityItineraries.cityName}) = ${n}`))
      )
    )
    .orderBy(asc(cityItineraries.dayNumber));

  // Gün numarasına göre tekilleştir (Roma & Rome ikisi birden rota üretmiş olabilir)
  const seenDays = new Set<number>();
  const itineraries: PublicItineraryDay[] = [];
  for (const it of itinRows) {
    if (seenDays.has(it.dayNumber)) continue;
    seenDays.add(it.dayNumber);
    itineraries.push({
      id: it.id,
      dayNumber: it.dayNumber,
      title: it.title,
      theme: it.theme,
      description: it.description,
      totalDistanceMeters: it.totalDistanceMeters,
      estimatedSteps: it.estimatedSteps,
      estimatedDurationMinutes: it.estimatedDurationMinutes,
      stops: Array.isArray(it.stops) ? (it.stops as PublicItineraryDay["stops"]) : [],
    });
  }

  const country = resolveCountryNames(countryCode);
  const heroImageUrl = places.find((p) => Boolean(p.imageUrl))?.imageUrl || null;
  const centroidPlace = places.find(
    (p) => typeof p.latitude === "number" && typeof p.longitude === "number"
  );
  const nearbyCities = await computeNearbyCities({
    citySlug: cleanSlug,
    countryCode,
    latitude: centroidPlace?.latitude ?? null,
    longitude: centroidPlace?.longitude ?? null,
    limit: 6,
  });

  const result: PublicCityGuideData = {
    citySlug: cleanSlug,
    cityName: primaryCityName,
    countryCode,
    countryNameTr: country.tr,
    countryNameEn: country.en,
    heroImageUrl,
    places,
    itineraries,
    nearbyCities,
  };

  if (cachedCityGuides.size >= CITY_CACHE_MAX_ENTRIES) {
    const oldestKey = cachedCityGuides.keys().next().value;
    if (oldestKey) cachedCityGuides.delete(oldestKey);
  }
  cachedCityGuides.set(cleanSlug, { expiresAt: Date.now() + SEO_CACHE_TTL_MS, data: result });
  return result;
}

/**
 * Tekil mekan/müze SEO sayfası (/destinations/[citySlug]/[placeSlug]) için veri,
 * ziyaret özeti, yürüyüş rotası eşleşmesi, SSS soruları, en yakın 6 mekan ve komşu şehirleri getirir.
 */
export async function getPublicPlaceGuide(
  citySlug: string,
  placeSlug: string
): Promise<PublicPlaceGuideData | null> {
  const city = await getPublicCityGuide(citySlug);
  if (!city) return null;

  const targetSlug = placeSlug.trim().toLowerCase();
  const place = city.places.find((p) => p.placeSlug === targetSlug);
  if (!place) return null;

  const others = city.places.filter((p) => p.placeSlug !== targetSlug);
  const nearbyPlaces = others
    .map((p) => {
      const dist =
        typeof place.latitude === "number" &&
        typeof place.longitude === "number" &&
        typeof p.latitude === "number" &&
        typeof p.longitude === "number"
          ? haversineKm(place.latitude, place.longitude, p.latitude, p.longitude)
          : null;
      return { ...p, distanceKm: dist };
    })
    .sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
      if (a.distanceKm !== null) return -1;
      if (b.distanceKm !== null) return 1;
      return (b.imageUrl ? 1 : 0) - (a.imageUrl ? 1 : 0);
    })
    .slice(0, 6);

  const itineraryMatch = findPlaceRouteMatch(place.name, place.id, city.itineraries);
  const visitEssentials = buildPlaceVisitEssentials(
    place.category,
    itineraryMatch?.estimatedMinutes ?? null
  );
  const faqItems = buildPlaceFaqItems({
    placeName: place.name,
    cityName: city.cityName,
    countryNameTr: city.countryNameTr,
    countryNameEn: city.countryNameEn,
    latitude: place.latitude,
    longitude: place.longitude,
    totalCityPlaces: city.places.length,
    totalItineraryDays: city.itineraries.length,
    essentials: visitEssentials,
    routeMatch: itineraryMatch,
    nearbyPlaces: nearbyPlaces.map((np) => ({ name: np.name, distanceKm: np.distanceKm })),
  });

  return {
    citySlug: city.citySlug,
    cityName: city.cityName,
    countryCode: city.countryCode,
    countryNameTr: city.countryNameTr,
    countryNameEn: city.countryNameEn,
    totalCityPlaces: city.places.length,
    totalItineraryDays: city.itineraries.length,
    place,
    visitEssentials,
    itineraryMatch,
    faqItems,
    nearbyPlaces,
    nearbyCities: city.nearbyCities,
  };
}

/**
 * app/sitemap.ts için tüm indekslenebilir şehir, mekan ve herkese açık gezgin haritası yollarını döner.
 */
export async function getPublicSitemapEntries(): Promise<{
  cities: Array<{ citySlug: string; placeCount: number }>;
  places: Array<{ citySlug: string; placeSlug: string }>;
  travelers: Array<{ username: string }>;
}> {
  const rows = await db
    .select({
      cityName: placesOfInterest.cityName,
      citySlug: placesOfInterest.citySlug,
      countryCode: placesOfInterest.countryCode,
      name: placesOfInterest.name,
      placeSlug: placesOfInterest.placeSlug,
      imageUrl: placesOfInterest.imageUrl,
      summaryTr: placesOfInterest.summaryTr,
      summaryEn: placesOfInterest.summaryEn,
      description: placesOfInterest.description,
    })
    .from(placesOfInterest)
    .where(eq(placesOfInterest.isCustom, false));

  const cityCounts = new Map<string, { name: string; count: number }>();
  const placeSet = new Set<string>();
  const places: Array<{ citySlug: string; placeSlug: string }> = [];

  for (const r of rows) {
    if (!isQualitySeoPlace(r.name, r.cityName)) continue;
    const cSlug = r.citySlug || buildCitySlug(r.cityName, r.countryCode);
    const pSlug = r.placeSlug || buildPlaceSlug(r.name);
    if (!cSlug || !pSlug) continue;

    const current = cityCounts.get(cSlug) || { name: r.cityName, count: 0 };
    current.count++;
    cityCounts.set(cSlug, current);

    // Mekan sayfalarını yalnızca gerçek içeriği (görsel veya özet/açıklama) varsa sitemap'e al
    const hasRichContent = Boolean(r.imageUrl || r.summaryTr || r.summaryEn || r.description);
    const key = `${cSlug}/${pSlug}`;
    if (hasRichContent && !placeSet.has(key)) {
      placeSet.add(key);
      places.push({ citySlug: cSlug, placeSlug: pSlug });
    }
  }

  const validCitySlugs = new Set<string>();
  const cities: Array<{ citySlug: string; placeCount: number }> = [];
  for (const [slug, info] of cityCounts.entries()) {
    if (isQualitySeoCity(info.name, info.count)) {
      validCitySlugs.add(slug);
      cities.push({ citySlug: slug, placeCount: info.count });
    }
  }

  const filteredPlaces = places.filter((p) => validCitySlugs.has(p.citySlug));

  // Herkese açık haritası + en az 1 herkese açık ziyareti olan gezgin profilleri
  const publicUsers = await db
    .selectDistinct({ username: users.username })
    .from(users)
    .innerJoin(visits, and(eq(visits.userId, users.id), eq(visits.visibility, "public")))
    .where(
      and(
        eq(users.isActive, true),
        eq(users.mapPrivacy, "public"),
        isNotNull(users.username)
      )
    )
    .limit(500);

  const travelers = publicUsers
    .map((u) => (u.username || "").trim())
    .filter((u) => u.length >= 2)
    .map((username) => ({ username }));

  return { cities, places: filteredPlaces, travelers };
}

