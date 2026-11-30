"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  placesOfInterest,
  tripPlaceVisits,
  trips,
  tripStops,
  visits,
  users,
  type PlaceOfInterest,
  type TripPlaceVisit,
} from "@/lib/db/schema";
import { CURATED_PLACES } from "@/lib/poi-data";
import { buildCitySlug, buildPlaceSlug } from "@/lib/seo/slugs";
import { eq, and, sql, desc, asc, ilike, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  awardPoints,
  getPlaceVisitKey,
  getReferenceNetPoints,
} from "@/lib/points/engine";

function revalidatePlaceAndPointPaths() {
  revalidatePath("/tatildeyim");
  revalidatePath("/dashboard");
  revalidatePath("/passport");
  revalidatePath("/points");
  revalidatePath("/rewards");
}

async function getPlaceNameById(placeId: string): Promise<string> {
  const rows = await db
    .select({ name: placesOfInterest.name })
    .from(placesOfInterest)
    .where(eq(placesOfInterest.id, placeId))
    .limit(1);
  return rows[0]?.name || "Mekan";
}

// Zod Doğrulama Şemaları (Kural 10 - Katı Tip Güvenliği)
const togglePlaceVisitSchema = z.object({
  tripId: z.string().uuid("Geçerli bir rota kimliği gereklidir"),
  stopId: z.string().uuid().optional().nullable(),
  placeId: z.string().uuid("Geçerli bir mekan kimliği gereklidir"),
  userRating: z.number().int().min(1).max(5).optional().nullable(),
  visitedAt: z.string().optional().nullable(),
});

const updatePlaceVisitSchema = z.object({
  visitId: z.string().uuid("Geçerli bir ziyaret kimliği gereklidir"),
  visitedAt: z.string().optional().nullable(),
  userRating: z.number().int().min(1).max(5).optional().nullable(),
  notes: z.string().optional().nullable(),
});

const setPlaceRatingSchema = z.object({
  tripId: z.string().uuid("Geçerli bir rota kimliği gereklidir"),
  placeId: z.string().uuid("Geçerli bir mekan kimliği gereklidir"),
  stopId: z.string().uuid().optional().nullable(),
  userRating: z.number().int().min(1).max(5).optional().nullable(),
});

const createCustomPlaceSchema = z.object({
  tripId: z.string().uuid(),
  stopId: z.string().uuid().optional().nullable(),
  cityName: z.string().min(1, "Şehir adı zorunludur"),
  countryCode: z.string().min(2).max(10),
  name: z.string().min(2, "Mekan adı en az 2 karakter olmalıdır"),
  category: z.enum([
    "monument",
    "museum",
    "historic",
    "cafe",
    "restaurant",
    "shop",
    "nature",
    "view",
    "other",
  ]),
  notes: z.string().optional().nullable(),
  userRating: z.number().int().min(1).max(5).optional().nullable(),
});

export interface CityPlaceItem extends PlaceOfInterest {
  isVisited: boolean;
  visitId: string | null;
  visitedAt: Date | null;
  userRating: number | null;
  notes: string | null;
}

/**
 * Şehir için kürate edilmiş yerleri ve eksik mekanları garanti eder (yoksa veritabanına ekler).
 * Herhangi bir yeni şehir için Wikipedia GeoSearch API'sinden 40-50 mekan dinamik olarak çekilir.
 */
export async function ensureCityPlacesSeeded(
  cityName: string,
  countryCode: string,
  latitude?: number,
  longitude?: number
) {
  const normalizedCity = cityName.trim();
  const normalizedCountry = countryCode.trim().toUpperCase();

  // 1. Önce bu şehir için veritabanında mevcut mekanları çek (isimler ve API ID'ler)
  const existingPlaces = await db
    .select({
      id: placesOfInterest.id,
      name: placesOfInterest.name,
      externalApiId: placesOfInterest.externalApiId,
    })
    .from(placesOfInterest)
    .where(
      and(
        ilike(placesOfInterest.cityName, normalizedCity),
        eq(placesOfInterest.countryCode, normalizedCountry)
      )
    );

  const existingNameSet = new Set(existingPlaces.map((p) => p.name.trim().toLowerCase()));
  const existingApiIdSet = new Set(
    existingPlaces.map((p) => p.externalApiId).filter((id): id is string => Boolean(id))
  );

  // 2. Kürate listemizde bu şehir için eklenmemiş yeni yerler var mı?
  const cityKey = normalizedCity.toLowerCase().replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ş/g, "s");
  const matchedCurated = CURATED_PLACES.filter(
    (p) => {
      const pKey = p.cityName.toLowerCase().replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ş/g, "s");
      return (pKey === cityKey || p.cityName.toLowerCase() === normalizedCity.toLowerCase()) &&
        p.countryCode.toUpperCase() === normalizedCountry;
    }
  );

  const missingCurated = matchedCurated.filter(
    (m) =>
      !existingNameSet.has(m.name.trim().toLowerCase()) &&
      (!m.externalApiId || !existingApiIdSet.has(m.externalApiId))
  );

  if (missingCurated.length > 0) {
    await db.insert(placesOfInterest).values(
      missingCurated.map((m) => ({
        externalApiId: m.externalApiId,
        apiSource: "wikidata",
        countryCode: m.countryCode,
        cityName: m.cityName,
        citySlug: buildCitySlug(m.cityName, m.countryCode),
        name: m.name,
        placeSlug: buildPlaceSlug(m.name),
        category: m.category,
        description: m.description,
        latitude: m.latitude,
        longitude: m.longitude,
        isCustom: false,
      }))
    );
    for (const m of missingCurated) {
      existingNameSet.add(m.name.trim().toLowerCase());
      if (m.externalApiId) existingApiIdSet.add(m.externalApiId);
    }
  }

  // 3. Eğer toplam mekan sayısı 20'den azsa ve koordinatlar varsa, Wikipedia API'den dinamik çekim yap!
  const currentTotal = existingPlaces.length + missingCurated.length;
  if (currentTotal < 20 && latitude && longitude) {
    try {
      // Wikipedia GeoSearch maksimum gsradius sınırı 10.000 metredir (10km)
      const trUrl = `https://tr.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${latitude}|${longitude}&gsradius=10000&gslimit=50&format=json`;
      const trRes = await fetch(trUrl, {
        headers: { "User-Agent": "TatildeBugunApp/1.0" },
        next: { revalidate: 86400 },
      });

      let items: Array<{ pageid: number; title: string; lat: number; lon: number }> = [];

      if (trRes.ok) {
        const trData = await trRes.json();
        const trResults = trData?.query?.geosearch || [];
        if (Array.isArray(trResults)) {
          items = trResults;
        }
      }

      // Eğer Türkçe sonuç 15'ten azsa İngilizce Wikipedia GeoSearch ile zenginleştir
      if (items.length < 15) {
        const enUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${latitude}|${longitude}&gsradius=10000&gslimit=50&format=json`;
        const enRes = await fetch(enUrl, {
          headers: { "User-Agent": "TatildeBugunApp/1.0" },
          next: { revalidate: 86400 },
        });
        if (enRes.ok) {
          const enData = await enRes.json();
          const enResults = enData?.query?.geosearch || [];
          if (Array.isArray(enResults)) {
            items = [...items, ...enResults];
          }
        }
      }

      // Turistik olmayan ve olumsuz olayları (saldırı, patlama vb.) filtrele
      const excludedWords = [
        "bombing", "bomb", "blast", "attack", "kill", "massacre", "shooting", "terror",
        "saldırı", "patlama", "katliam", "ölüm", "terör", "cinayet", "muharebe", "kuşatma", "siege",
        "governorate", "vilayet", "province"
      ];

      // Şehir adını tek başına içeren veya halihazırda var olanları filtrele
      const validItems = items
        .filter((r) => {
          if (!r.title) return false;
          const lower = r.title.trim().toLowerCase();
          if (lower === normalizedCity.toLowerCase()) return false;
          if (excludedWords.some((w) => lower.includes(w))) return false;
          if (existingNameSet.has(lower)) return false;
          const apiId = `WP_${r.pageid}`;
          if (existingApiIdSet.has(apiId)) return false;
          return true;
        })
        .slice(0, 40);

      if (validItems.length > 0) {
        await db.insert(placesOfInterest).values(
          validItems.map((v) => {
            const titleLower = v.title.toLowerCase();
            let cat: "monument" | "museum" | "historic" | "nature" | "view" | "other" = "monument";
            if (titleLower.includes("müze") || titleLower.includes("museum") || titleLower.includes("galer")) {
              cat = "museum";
            } else if (
              titleLower.includes("saray") ||
              titleLower.includes("palace") ||
              titleLower.includes("castle") ||
              titleLower.includes("kale") ||
              titleLower.includes("antik") ||
              titleLower.includes("cami") ||
              titleLower.includes("kilise") ||
              titleLower.includes("church") ||
              titleLower.includes("basilica") ||
              titleLower.includes("cathedral") ||
              titleLower.includes("temple")
            ) {
              cat = "historic";
            } else if (
              titleLower.includes("park") ||
              titleLower.includes("bahçe") ||
              titleLower.includes("garden") ||
              titleLower.includes("lake") ||
              titleLower.includes("göl") ||
              titleLower.includes("forest")
            ) {
              cat = "nature";
            } else if (
              titleLower.includes("tepe") ||
              titleLower.includes("hill") ||
              titleLower.includes("square") ||
              titleLower.includes("meydan") ||
              titleLower.includes("piazza") ||
              titleLower.includes("köprü") ||
              titleLower.includes("bridge")
            ) {
              cat = "view";
            }

            return {
              externalApiId: `WP_${v.pageid}`,
              apiSource: "wikipedia",
              countryCode: normalizedCountry,
              cityName: normalizedCity,
              citySlug: buildCitySlug(normalizedCity, normalizedCountry),
              name: v.title,
              placeSlug: buildPlaceSlug(v.title),
              category: cat,
              description: `${normalizedCity} bölgesinde tarihi veya turistik ilgi noktası`,
              latitude: v.lat,
              longitude: v.lon,
              isCustom: false,
            };
          })
        );
      }
    } catch (e) {
      console.warn("Wikipedia GeoSearch dinamik çekim sessizce atlandı:", e);
    }
  }
}

/**
 * Belirli bir durak/şehir için tüm turistik yerleri ve kullanıcının ziyaret durumunu getirir.
 */
export async function getCityPlaces(
  cityName: string,
  countryCode: string,
  tripId?: string,
  latitude?: number,
  longitude?: number
): Promise<{ success: boolean; places: CityPlaceItem[]; error?: string }> {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    // Kürasyon veya tohum kontrolü
    await ensureCityPlacesSeeded(cityName, countryCode, latitude, longitude);

    // Mekanları veritabanından çek
    const places = await db
      .select()
      .from(placesOfInterest)
      .where(
        and(
          ilike(placesOfInterest.cityName, cityName.trim()),
          eq(placesOfInterest.countryCode, countryCode.trim().toUpperCase())
        )
      )
      .orderBy(asc(placesOfInterest.name));

    // Kullanıcının bu turdaki ziyaretlerini çek (eğer tripId ve userId varsa)
    let userVisitsMap = new Map<string, TripPlaceVisit>();
    if (userId && tripId) {
      const visits = await db
        .select()
        .from(tripPlaceVisits)
        .where(
          and(
            eq(tripPlaceVisits.userId, userId),
            eq(tripPlaceVisits.tripId, tripId)
          )
        );

      visits.forEach((v) => userVisitsMap.set(v.placeId, v));
    }

    const result: CityPlaceItem[] = places.map((place) => {
      const userVisit = userVisitsMap.get(place.id);
      return {
        ...place,
        isVisited: !!userVisit,
        visitId: userVisit?.id || null,
        visitedAt: userVisit?.visitedAt || null,
        userRating: userVisit?.userRating || null,
        notes: userVisit?.notes || null,
      };
    });

    return { success: true, places: result };
  } catch (error) {
    console.error("getCityPlaces hatası:", error);
    return { success: false, places: [], error: "Mekanlar yüklenirken bir hata oluştu" };
  }
}

/**
 * Mekan ziyaretini aç/kapat (Tik at veya tiki kaldır).
 * Tik atıldığında o anki zaman damgası (visitedAt) ve varsa puan loglanır.
 */
export async function togglePlaceVisit(input: {
  tripId: string;
  stopId?: string | null;
  placeId: string;
  userRating?: number | null;
  visitedAt?: string | null;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapınız" };
  }

  const parsed = togglePlaceVisitSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { tripId, stopId, placeId, userRating, visitedAt } = parsed.data;
  const userId = session.user.id;

  try {
    // Daha önce ziyaret edilmiş mi?
    const existing = await db
      .select()
      .from(tripPlaceVisits)
      .where(
        and(
          eq(tripPlaceVisits.userId, userId),
          eq(tripPlaceVisits.tripId, tripId),
          eq(tripPlaceVisits.placeId, placeId)
        )
      )
      .limit(1);

    const refKey = getPlaceVisitKey(tripId, placeId);
    const placeName = await getPlaceNameById(placeId);

    if (existing.length > 0) {
      // Tiki kaldır (Sil) ve aktif net puanı geri al (-2 Puan)
      let pointsDelta = 0;
      try {
        const netAwarded = await getReferenceNetPoints(userId, refKey);
        if (netAwarded > 0) {
          const pointRes = await awardPoints({
            userId,
            actionType: "remove_place_visit",
            basePoints: -netAwarded,
            multiplier: 1.0,
            referenceId: refKey,
            referenceType: "place_visit",
            description: `Tatildeyim Çıkarılan Yer İadesi: ${placeName}`,
            metadata: { tripId, placeId, placeName },
          });
          pointsDelta = pointRes.finalPoints;
        }
      } catch (pe) {
        console.error("awardPoints reversal error in togglePlaceVisit:", pe);
      }

      await db.delete(tripPlaceVisits).where(eq(tripPlaceVisits.id, existing[0].id));
      revalidatePlaceAndPointPaths();
      return { success: true, action: "removed", visitId: null, pointsDelta };
    } else {
      // Ziyaret kaydet (Yeni tik) ve net bakiye korumalı +2 Puan ver
      const visitDate = visitedAt ? new Date(visitedAt) : new Date();
      const [inserted] = await db
        .insert(tripPlaceVisits)
        .values({
          userId,
          tripId,
          stopId: stopId || null,
          placeId,
          visitedAt: visitDate,
          userRating: userRating || null,
        })
        .returning();

      let pointsDelta = 0;
      try {
        const netAwarded = await getReferenceNetPoints(userId, refKey);
        if (netAwarded <= 0) {
          const pointRes = await awardPoints({
            userId,
            actionType: "visit_place",
            referenceId: refKey,
            referenceType: "place_visit",
            description: `Tatildeyim Görülen Yer: ${placeName}`,
            metadata: { tripId, placeId, visitId: inserted.id, placeName },
          });
          pointsDelta = pointRes.finalPoints;
        }
      } catch (pe) {
        console.error("awardPoints error in togglePlaceVisit:", pe);
      }

      revalidatePlaceAndPointPaths();
      return {
        success: true,
        action: "added",
        visitId: inserted.id,
        visitedAt: inserted.visitedAt,
        userRating: inserted.userRating,
        awardedPoints: pointsDelta,
        pointsDelta,
      };
    }
  } catch (error) {
    console.error("togglePlaceVisit hatası:", error);
    return { success: false, error: "Ziyaret durumu güncellenemedi" };
  }
}

/**
 * Fotoğraf eşleşmesi veya geofencing ile tespit edilen mekanları toplu olarak ziyaret edildi kaydeder.
 */
export async function batchRecordPlaceVisits(input: {
  tripId: string;
  stopId?: string | null;
  visits: Array<{
    placeId: string;
    visitedAt?: Date | string | null;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapınız" };
  }

  const { tripId, stopId, visits } = input;
  const userId = session.user.id;

  try {
    const insertedVisits: Array<{ placeId: string; visitId: string; visitedAt: Date }> = [];
    let pointsDelta = 0;

    for (const v of visits) {
      const existing = await db
        .select()
        .from(tripPlaceVisits)
        .where(
          and(
            eq(tripPlaceVisits.userId, userId),
            eq(tripPlaceVisits.tripId, tripId),
            eq(tripPlaceVisits.placeId, v.placeId)
          )
        )
        .limit(1);

      const visitDate = v.visitedAt ? new Date(v.visitedAt) : new Date();

      if (existing.length > 0) {
        if (v.visitedAt) {
          await db
            .update(tripPlaceVisits)
            .set({ visitedAt: visitDate })
            .where(eq(tripPlaceVisits.id, existing[0].id));
        }
        insertedVisits.push({
          placeId: v.placeId,
          visitId: existing[0].id,
          visitedAt: visitDate,
        });
      } else {
        const [inserted] = await db
          .insert(tripPlaceVisits)
          .values({
            userId,
            tripId,
            stopId: stopId || null,
            placeId: v.placeId,
            visitedAt: visitDate,
          })
          .returning();

        insertedVisits.push({
          placeId: v.placeId,
          visitId: inserted.id,
          visitedAt: inserted.visitedAt,
        });

        try {
          const refKey = getPlaceVisitKey(tripId, v.placeId);
          const netAwarded = await getReferenceNetPoints(userId, refKey);
          if (netAwarded <= 0) {
            const placeName = await getPlaceNameById(v.placeId);
            const pointRes = await awardPoints({
              userId,
              actionType: "visit_place",
              referenceId: refKey,
              referenceType: "place_visit",
              description: `Tatildeyim Görülen Yer: ${placeName}`,
              metadata: { tripId, placeId: v.placeId, visitId: inserted.id, source: "photo_batch" },
            });
            pointsDelta += pointRes.finalPoints;
          }
        } catch (pe) {
          console.error("awardPoints error in batchRecordPlaceVisits:", pe);
        }
      }
    }

    revalidatePlaceAndPointPaths();
    return { success: true, visits: insertedVisits, pointsDelta };
  } catch (error) {
    console.error("batchRecordPlaceVisits hatası:", error);
    return { success: false, error: "Ziyaretler kaydedilemedi" };
  }
}

/**
 * Ziyaret tarihini (zaman damgasını), puanını veya notunu güncelle.
 */
export async function updatePlaceVisit(input: {
  visitId: string;
  visitedAt?: string | null;
  userRating?: number | null;
  notes?: string | null;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapınız" };
  }

  const parsed = updatePlaceVisitSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { visitId, visitedAt, userRating, notes } = parsed.data;

  try {
    const updateData: Partial<typeof tripPlaceVisits.$inferInsert> = {};
    if (visitedAt) updateData.visitedAt = new Date(visitedAt);
    if (userRating !== undefined) updateData.userRating = userRating;
    if (notes !== undefined) updateData.notes = notes;

    const [updated] = await db
      .update(tripPlaceVisits)
      .set(updateData)
      .where(
        and(
          eq(tripPlaceVisits.id, visitId),
          eq(tripPlaceVisits.userId, session.user.id)
        )
      )
      .returning();

    revalidatePath("/tatildeyim");
    return { success: true, visit: updated };
  } catch (error) {
    console.error("updatePlaceVisit hatası:", error);
    return { success: false, error: "Ziyaret güncellenemedi" };
  }
}

/**
 * Mekan yıldız puanını doğrudan tripId ve placeId ile güncelle veya oluştur.
 * Client tarafındaki visitId senkronizasyon gecikmelerini tamamen ortadan kaldırır.
 */
export async function setPlaceRating(input: {
  tripId: string;
  placeId: string;
  stopId?: string | null;
  userRating?: number | null;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapınız" };
  }

  const parsed = setPlaceRatingSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { tripId, placeId, stopId, userRating } = parsed.data;
  const userId = session.user.id;

  try {
    const existing = await db
      .select()
      .from(tripPlaceVisits)
      .where(
        and(
          eq(tripPlaceVisits.userId, userId),
          eq(tripPlaceVisits.tripId, tripId),
          eq(tripPlaceVisits.placeId, placeId)
        )
      )
      .limit(1);

    let visitId: string;
    let isNewVisit = false;

    if (existing.length > 0) {
      const [updated] = await db
        .update(tripPlaceVisits)
        .set({ userRating: userRating ?? null })
        .where(eq(tripPlaceVisits.id, existing[0].id))
        .returning();
      visitId = updated.id;
    } else {
      const [inserted] = await db
        .insert(tripPlaceVisits)
        .values({
          userId,
          tripId,
          stopId: stopId ?? null,
          placeId,
          visitedAt: new Date(),
          userRating: userRating ?? null,
        })
        .returning();
      visitId = inserted.id;
      isNewVisit = true;
    }

    // Yalnızca ilk kez görüldü kaydı oluşturulduysa +2 Puan ver (mevcut kayıtta yıldız güncelleme 0 P)
    let pointsDelta = 0;
    if (isNewVisit) {
      try {
        const refKey = getPlaceVisitKey(tripId, placeId);
        const netAwarded = await getReferenceNetPoints(userId, refKey);
        if (netAwarded <= 0) {
          const placeName = await getPlaceNameById(placeId);
          const pointRes = await awardPoints({
            userId,
            actionType: "visit_place",
            referenceId: refKey,
            referenceType: "place_visit",
            description: `Tatildeyim Görülen Yer: ${placeName}`,
            metadata: { tripId, placeId, visitId, source: "rating" },
          });
          pointsDelta = pointRes.finalPoints;
        }
      } catch (pe) {
        console.error("awardPoints error in setPlaceRating:", pe);
      }
    }

    revalidatePlaceAndPointPaths();
    return { success: true, visitId, userRating, awardedPoints: pointsDelta, pointsDelta };
  } catch (error) {
    console.error("setPlaceRating hatası:", error);
    return { success: false, error: "Puan kaydedilemedi" };
  }
}

/**
 * Kullanıcının serbestçe özel mekan (Kafe, Butik, Shop, Restoran vb.) eklemesi.
 * Eklendiği an otomatik olarak o durakta ziyaret edilmiş (tik atılmış) sayılır.
 */
export async function createCustomPlace(input: {
  tripId: string;
  stopId?: string | null;
  cityName: string;
  countryCode: string;
  name: string;
  category: "monument" | "museum" | "historic" | "cafe" | "restaurant" | "shop" | "nature" | "view" | "other";
  notes?: string | null;
  userRating?: number | null;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Lütfen önce giriş yapınız" };
  }

  const parsed = createCustomPlaceSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  const { tripId, stopId, cityName, countryCode, name, category, notes, userRating } = parsed.data;
  const userId = session.user.id;

  try {
    // 1. Mekanı places_of_interest'e ekle
    const [place] = await db
      .insert(placesOfInterest)
      .values({
        countryCode: countryCode.toUpperCase(),
        cityName: cityName.trim(),
        name: name.trim(),
        category,
        description: notes || "Kullanıcı tarafından özel olarak eklenen mekan",
        isCustom: true,
        createdByUserId: userId,
      })
      .returning();

    // 2. Anında bu tur için ziyaret edildi kaydı oluştur
    const [visit] = await db
      .insert(tripPlaceVisits)
      .values({
        userId,
        tripId,
        stopId: stopId || null,
        placeId: place.id,
        visitedAt: new Date(),
        notes: notes || null,
        userRating: userRating || null,
      })
      .returning();

    // 3. Tatildeyim görülen yer puanı (+2 Puan)
    let pointsDelta = 0;
    try {
      const refKey = getPlaceVisitKey(tripId, place.id);
      const netAwarded = await getReferenceNetPoints(userId, refKey);
      if (netAwarded <= 0) {
        const pointRes = await awardPoints({
          userId,
          actionType: "visit_place",
          referenceId: refKey,
          referenceType: "place_visit",
          description: `Tatildeyim Görülen Yer: ${place.name}`,
          metadata: { tripId, placeId: place.id, visitId: visit.id, isCustom: true },
        });
        pointsDelta = pointRes.finalPoints;
      }
    } catch (pe) {
      console.error("awardPoints error in createCustomPlace:", pe);
    }

    revalidatePlaceAndPointPaths();

    const placeItem: CityPlaceItem = {
      ...place,
      isVisited: true,
      visitId: visit.id,
      visitedAt: visit.visitedAt,
      userRating: visit.userRating,
      notes: visit.notes,
    };

    return { success: true, place: placeItem, pointsDelta };
  } catch (error) {
    console.error("createCustomPlace hatası:", error);
    return { success: false, error: "Özel mekan eklenirken bir hata oluştu" };
  }
}

/**
 * Verilen tarih aralığının bugünü kapsayıp kapsamadığını kontrol eder.
 */
function isDateCoveringToday(startDate?: Date | string | null, endDate?: Date | string | null): boolean {
  if (!startDate) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const start = new Date(startDate);
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());

  if (startDay > today) {
    return false; // Başlangıç gelecekte (örn: 21 Kasım)
  }

  if (endDate) {
    const end = new Date(endDate);
    const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    if (endDay < today) {
      return false; // Bitiş geçmişte (örn: 2022)
    }
  } else {
    // Bitiş tarihi belirtilmemişse, yalnızca başlangıç günü ile aynı gün ise
    if (startDay.getTime() !== today.getTime()) {
      return false;
    }
  }

  return true;
}

/**
 * Kullanıcının turlarını ve haritadan eklenen tarihli seyahatlerini getirir.
 * SADECE bugünü kapsayan aktif seyahatler Tatildeyim rehberine gelir.
 * Zamansız girilenler, geçmiş veya gelecek seyahatler canlı rehber listesine dahil edilmez.
 */
export async function getUserTripsForGuide() {
  const session = await auth();
  if (!session?.user?.id) return [];

  const userId = session.user.id;

  // 1. Kullanıcının mevcut turlarını çek
  const allUserTrips = await db
    .select()
    .from(trips)
    .where(eq(trips.userId, userId))
    .orderBy(desc(trips.createdAt));

  // 2. Kullanıcının SADECE bugünü kapsayan kesin tarihli ziyaretlerini (visits) çek
  // Zamansız olanlar (timeless) ve geçmiş/gelecek tarihler köprülenmez!
  const datedVisits = await db
    .select()
    .from(visits)
    .where(
      and(
        eq(visits.userId, userId),
        eq(visits.dateType, "exact"),
        isNotNull(visits.startDate)
      )
    )
    .orderBy(desc(visits.startDate));

  const activeVisitsToday = datedVisits.filter((v) => isDateCoveringToday(v.startDate, v.endDate));

  // 3. Her aktif ziyaret için trips tablosunda karşılığı var mı kontrol et; yoksa otomatik seyahat köprüsü kur
  for (const v of activeVisitsToday) {
    if (!v.startDate) continue;

    const existingStops = await db
      .select({ tripId: tripStops.tripId })
      .from(tripStops)
      .where(eq(tripStops.visitId, v.id))
      .limit(1);

    if (existingStops.length === 0) {
      // Halihazırda bu şehir için aynı tarihlerde bir tur yoksa otomatik oluştur
      const matchingTrip = allUserTrips.find(
        (t) =>
          t.startDate &&
          new Date(t.startDate).toDateString() === new Date(v.startDate!).toDateString() &&
          t.title.toLowerCase().includes(v.cityName.toLowerCase())
      );

      if (!matchingTrip) {
        const [autoTrip] = await db
          .insert(trips)
          .values({
            userId,
            title: `📍 ${v.cityName} Seyahati`,
            description: `${v.cityName} için haritadan eklenen tatil ziyareti.`,
            status: "planned",
            transportType: "flight",
            startDate: v.startDate,
            endDate: v.endDate,
          })
          .returning();

        await db.insert(tripStops).values({
          tripId: autoTrip.id,
          visitId: v.id,
          cityName: v.cityName,
          countryCode: v.countryCode,
          latitude: v.latitude,
          longitude: v.longitude,
          stopOrder: 1,
          stopType: "stop",
          arrivalDate: v.startDate,
          departureDate: v.endDate,
          notes: "Harita Ziyareti",
        });

        allUserTrips.unshift(autoTrip);
      }
    }
  }

  // 4. SADECE bugünü kapsayan turları döndür (Kullanıcının talimatı: tarih aralığı bugüne düşmeyenler ve zamansızlar gelmemeli)
  const activeTripsToday = allUserTrips.filter((t) => isDateCoveringToday(t.startDate, t.endDate));

  return activeTripsToday;
}

/**
 * Bir turun tüm duraklarını ve durak bazlı görülen mekan istatistiğini getirir.
 * Kural 3: Eğer rota başlangıç veya dönüş durağı kullanıcının profil ana şehriyse gizlenir.
 */
export async function getTripGuideDetails(tripId: string) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const [trip] = await db
    .select()
    .from(trips)
    .where(and(eq(trips.id, tripId), eq(trips.userId, session.user.id)))
    .limit(1);

  if (!trip) return null;

  // Kullanıcının profil ana şehrini çek
  const [currentUser] = await db
    .select({ baseCity: users.baseCity })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  const baseCity = currentUser?.baseCity?.trim().toLowerCase();

  const allStops = await db
    .select()
    .from(tripStops)
    .where(eq(tripStops.tripId, tripId))
    .orderBy(asc(tripStops.stopOrder));

  // Madde 3: Eğer durak başlangıç (origin) veya dönüş (return) durağı ise VE kullanıcının profil ana şehriyse rehberde gizle!
  const destinationStops = allStops.filter((stop) => {
    const isOriginOrReturn = stop.stopType === "origin" || stop.stopType === "return";
    const matchesBaseCity = baseCity && stop.cityName.trim().toLowerCase() === baseCity;
    if (isOriginOrReturn && matchesBaseCity) {
      return false;
    }
    return true;
  });

  const stops = destinationStops.length > 0 ? destinationStops : allStops;

  // Bu turda işaretlenen toplam mekan ziyaretleri
  const visitsList = await db
    .select({
      placeId: tripPlaceVisits.placeId,
      stopId: tripPlaceVisits.stopId,
      visitedAt: tripPlaceVisits.visitedAt,
      userRating: tripPlaceVisits.userRating,
      cityName: placesOfInterest.cityName,
      placeName: placesOfInterest.name,
      category: placesOfInterest.category,
    })
    .from(tripPlaceVisits)
    .innerJoin(placesOfInterest, eq(tripPlaceVisits.placeId, placesOfInterest.id))
    .where(eq(tripPlaceVisits.tripId, tripId))
    .orderBy(asc(tripPlaceVisits.visitedAt));

  return {
    trip,
    stops,
    timeline: visitsList,
  };
}
