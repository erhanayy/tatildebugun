"use server";

import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  notifications,
  socialShowcaseRequests,
  tripPlaceVisits,
  users,
  visits,
} from "@/lib/db/schema";
import { and, desc, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getStarRating, getTierByScore } from "@/lib/constants/gamification";
import {
  adminMarkFeaturedSchema,
  normalizeSafeFeaturedPostUrl,
  normalizeSocialHandle,
  parseFeaturedPlatforms,
  socialShowcaseSubmitSchema,
  type AdminSocialShowcaseRowDTO,
  type HomepageFeaturedTravelerDTO,
  type ShowcasePlatformKey,
  type SocialDisplayMode,
  type SocialShowcaseRequestDTO,
  type SocialShowcaseStatus,
  type SocialShowcaseSubmitInput,
} from "@/lib/constants/social";
import type {
  ShareCardPin,
  ShareCardScope,
  TravelerShareCardData,
  VisitedCountrySummary,
} from "@/lib/share/traveler-card";

function toDTO(row: typeof socialShowcaseRequests.$inferSelect): SocialShowcaseRequestDTO {
  return {
    id: row.id,
    consentGranted: row.consentGranted,
    consentAt: row.consentAt.toISOString(),
    allowHomepageShowcase: row.allowHomepageShowcase,
    showOnHomepage: row.showOnHomepage,
    cardScope: (row.cardScope as ShareCardScope) || "all",
    countryCode: row.countryCode || null,
    displayMode: (row.displayMode as SocialDisplayMode) || "username_only",
    shareAvatar: Boolean(row.shareAvatar),
    shareUsername: Boolean(row.shareUsername),
    instagramHandle: row.instagramHandle || null,
    xHandle: row.xHandle || null,
    facebookHandle: row.facebookHandle || null,
    youtubeHandle: row.youtubeHandle || null,
    tiktokHandle: row.tiktokHandle || null,
    userNote: row.userNote || null,
    status: (row.status as SocialShowcaseStatus) || "pending",
    featuredAt: row.featuredAt ? row.featuredAt.toISOString() : null,
    featuredPlatforms: parseFeaturedPlatforms(row.featuredPlatforms),
    featuredPostUrl: row.featuredPostUrl || null,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildTravelerSummaryForUser(params: {
  user: {
    id: string;
    fullName: string;
    username: string | null;
    avatarUrl: string | null;
    baseCountry: string | null;
    showFullName: boolean;
    mapPrivacy: string;
    travelerScore: number;
  };
  displayMode: SocialDisplayMode;
  shareUsername: boolean;
  userVisits: Array<typeof visits.$inferSelect>;
  poiCount: number;
}): {
  cardData: TravelerShareCardData;
  turkeyCityCount: number;
} {
  const { user, displayMode, shareUsername, userVisits, poiCount } = params;

  const uniqueCountryCodes = new Set<string>();
  const uniqueCities = new Set<string>();
  const uniqueTurkeyCities = new Set<string>();
  const seenPinKey = new Set<string>();
  const pinCoords: ShareCardPin[] = [];

  const countrySummaryMap = new Map<
    string,
    {
      countryCode: string;
      countryName: string;
      citiesSet: Set<string>;
      totalDays: number;
      visitCount: number;
      pinCoords: ShareCardPin[];
      pinKeys: Set<string>;
    }
  >();

  let totalDays = 0;

  for (const v of userVisits) {
    const cc = (v.countryCode || "").toUpperCase().trim();
    const cityClean = (v.cityName || "").trim();
    if (!cc || !cityClean) continue;

    uniqueCountryCodes.add(cc);
    uniqueCities.add(`${cityClean.toLowerCase()}_${cc}`);
    if (cc === "TR") {
      uniqueTurkeyCities.add(cityClean.toLowerCase());
    }
    totalDays += v.stayDurationDays || 1;

    let entry = countrySummaryMap.get(cc);
    if (!entry) {
      entry = {
        countryCode: cc,
        countryName: v.countryName || cc,
        citiesSet: new Set<string>(),
        totalDays: 0,
        visitCount: 0,
        pinCoords: [],
        pinKeys: new Set<string>(),
      };
      countrySummaryMap.set(cc, entry);
    }
    entry.citiesSet.add(cityClean);
    entry.totalDays += v.stayDurationDays || 1;
    entry.visitCount += 1;

    if (Number.isFinite(v.latitude) && Number.isFinite(v.longitude)) {
      const pinKey = `${cc}_${cityClean.toLowerCase()}`;
      const pin: ShareCardPin = {
        lat: v.latitude,
        lng: v.longitude,
        city: cityClean,
        countryCode: cc,
      };
      if (!seenPinKey.has(pinKey)) {
        seenPinKey.add(pinKey);
        pinCoords.push(pin);
      }
      if (!entry.pinKeys.has(pinKey)) {
        entry.pinKeys.add(pinKey);
        entry.pinCoords.push(pin);
      }
    }
  }

  const countryCount = uniqueCountryCodes.size;
  const cityCount = uniqueCities.size;
  const score = user.travelerScore || 0;
  const starInfo = getStarRating(countryCount);
  const tierInfo = getTierByScore(score);

  const visitedCountriesSummary: VisitedCountrySummary[] = Array.from(countrySummaryMap.values())
    .map((entry) => ({
      countryCode: entry.countryCode,
      countryName: entry.countryName,
      cityCount: entry.citiesSet.size,
      totalDays: entry.totalDays,
      visitCount: entry.visitCount,
      cities: Array.from(entry.citiesSet),
      pinCoords: entry.pinCoords,
    }))
    .sort((a, b) => b.cityCount - a.cityCount || b.visitCount - a.visitCount);

  const topCountries = visitedCountriesSummary.slice(0, 5).map((c) => ({
    countryCode: c.countryCode,
    countryName: c.countryName,
    cityCount: c.cityCount,
  }));

  // Kural 11 (Zero-PII):
  // - `anonymous` (No Name): Ne gerçek ad ne @username kart başlığında görünür ("AllTripX Gezgini / Explorer").
  // - `shareUsername === false`: Kullanıcı kodu (@username) ve /u/@username harita linki/QR kesinlikle gizlenir.
  const effectiveShowFullName = displayMode === "full_name" && user.showFullName;
  const effectiveUsername =
    shareUsername && displayMode !== "anonymous" ? user.username : null;
  const effectiveMapPrivacy = shareUsername ? user.mapPrivacy : "private";

  const cardData: TravelerShareCardData = {
    fullName: effectiveShowFullName ? user.fullName : "",
    showFullName: effectiveShowFullName,
    username: effectiveUsername,
    mapPrivacy: effectiveMapPrivacy,
    baseCountry: user.baseCountry,
    countryCount,
    cityCount,
    poiCount,
    totalDays,
    score,
    stars: starInfo.stars,
    tierIcon: tierInfo.currentTier.icon,
    tierTitleTr: tierInfo.currentTier.titleTr,
    tierTitleEn: tierInfo.currentTier.titleEn,
    topCountries,
    pinCoords,
    visitedCountriesSummary,
  };

  return {
    cardData,
    turkeyCityCount: uniqueTurkeyCities.size,
  };
}

/**
 * Giriş yapan kullanıcının kendi sosyal vitrin onay / talep durumunu getirir.
 */
export async function getMySocialShowcaseRequest(): Promise<SocialShowcaseRequestDTO | null> {
  try {
    const session = await auth();
    if (!session?.user?.id) return null;

    const rows = await db
      .select()
      .from(socialShowcaseRequests)
      .where(eq(socialShowcaseRequests.userId, session.user.id))
      .limit(1);

    return rows[0] ? toDTO(rows[0]) : null;
  } catch (err) {
    console.error("[getMySocialShowcaseRequest] hata:", err instanceof Error ? err.message : "unknown");
    return null;
  }
}

/**
 * Kullanıcının "Kartımı @alltripx'te paylaşabilirsin" onayını kaydeder veya günceller.
 */
export async function upsertMySocialShowcaseRequest(
  rawInput: SocialShowcaseSubmitInput
): Promise<{ success: boolean; data?: SocialShowcaseRequestDTO; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Oturum gerekli / Authentication required." };
    }

    const parsed = socialShowcaseSubmitSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: "Lütfen paylaşım onay kutusunu işaretleyin ve alanları kontrol edin.",
      };
    }

    const input = parsed.data;

    // Tüm sosyal medya kullanıcı adlarını katı beyaz listeyle temizle
    const handleChecks: Array<[ShowcasePlatformKey, string | null | undefined]> = [
      ["instagram", input.instagramHandle],
      ["x", input.xHandle],
      ["facebook", input.facebookHandle],
      ["youtube", input.youtubeHandle],
      ["tiktok", input.tiktokHandle],
    ];

    const normalized: Record<ShowcasePlatformKey, string | null> = {
      instagram: null,
      x: null,
      facebook: null,
      youtube: null,
      tiktok: null,
    };

    for (const [platform, rawVal] of handleChecks) {
      const check = normalizeSocialHandle(rawVal, platform);
      if (!check.ok) {
        return {
          success: false,
          error: `${platform.toUpperCase()} kullanıcı adı geçersiz: ${check.error}`,
        };
      }
      normalized[platform] = check.value;
    }

    const cleanNote = input.userNote
      ? input.userNote.replace(/[<>]/g, "").trim().slice(0, 280)
      : null;

    const cleanCountryCode =
      input.cardScope === "country" && input.countryCode
        ? input.countryCode.trim().toUpperCase().slice(0, 10)
        : null;

    const existing = await db
      .select()
      .from(socialShowcaseRequests)
      .where(eq(socialShowcaseRequests.userId, session.user.id))
      .limit(1);

    const now = new Date();

    if (existing[0]) {
      // Kullanıcı daha önce geri çektiyse yeniden 'pending' kuyruğuna al; featured ise featured koru (yeni notla güncelle)
      const nextStatus: SocialShowcaseStatus =
        existing[0].status === "featured" ? "featured" : "pending";
      const nextShowOnHomepage = input.allowHomepageShowcase
        ? existing[0].showOnHomepage
        : false;

      const [updated] = await db
        .update(socialShowcaseRequests)
        .set({
          consentGranted: true,
          consentAt: now,
          allowHomepageShowcase: input.allowHomepageShowcase,
          showOnHomepage: nextShowOnHomepage,
          cardScope: input.cardScope,
          countryCode: cleanCountryCode,
          displayMode: input.displayMode,
          shareAvatar: input.shareAvatar,
          shareUsername: input.shareUsername,
          instagramHandle: normalized.instagram,
          xHandle: normalized.x,
          facebookHandle: normalized.facebook,
          youtubeHandle: normalized.youtube,
          tiktokHandle: normalized.tiktok,
          userNote: cleanNote,
          status: nextStatus,
          updatedAt: now,
        })
        .where(eq(socialShowcaseRequests.userId, session.user.id))
        .returning();

      revalidatePath("/passport");
      revalidatePath("/profile");
      revalidatePath("/");
      revalidatePath("/admin/social");
      return { success: true, data: toDTO(updated) };
    }

    const [inserted] = await db
      .insert(socialShowcaseRequests)
      .values({
        userId: session.user.id,
        consentGranted: true,
        consentAt: now,
        allowHomepageShowcase: input.allowHomepageShowcase,
        showOnHomepage: false,
        cardScope: input.cardScope,
        countryCode: cleanCountryCode,
        displayMode: input.displayMode,
        shareAvatar: input.shareAvatar,
        shareUsername: input.shareUsername,
        instagramHandle: normalized.instagram,
        xHandle: normalized.x,
        facebookHandle: normalized.facebook,
        youtubeHandle: normalized.youtube,
        tiktokHandle: normalized.tiktok,
        userNote: cleanNote,
        status: "pending",
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    revalidatePath("/passport");
    revalidatePath("/profile");
    revalidatePath("/admin/social");
    return { success: true, data: toDTO(inserted) };
  } catch (err) {
    console.error("[upsertMySocialShowcaseRequest] hata:", err instanceof Error ? err.message : "unknown");
    return { success: false, error: "Talep kaydedilirken bir hata oluştu." };
  }
}

/**
 * KVKK Açık Rıza Geri Çekme: Tek tıkla onayı iptal eder ve ana sayfadan anında kaldırır.
 */
export async function withdrawMySocialShowcaseRequest(): Promise<{
  success: boolean;
  data?: SocialShowcaseRequestDTO;
  error?: string;
}> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Oturum gerekli." };
    }

    const [updated] = await db
      .update(socialShowcaseRequests)
      .set({
        consentGranted: false,
        showOnHomepage: false,
        status: "withdrawn",
        updatedAt: new Date(),
      })
      .where(eq(socialShowcaseRequests.userId, session.user.id))
      .returning();

    if (!updated) {
      return { success: false, error: "Kayıt bulunamadı." };
    }

    revalidatePath("/passport");
    revalidatePath("/profile");
    revalidatePath("/");
    revalidatePath("/admin/social");
    return { success: true, data: toDTO(updated) };
  } catch (err) {
    console.error("[withdrawMySocialShowcaseRequest] hata:", err instanceof Error ? err.message : "unknown");
    return { success: false, error: "Onay geri çekilirken hata oluştu." };
  }
}

/**
 * Herkese açık Ana Sayfa "Haftanın Öne Çıkan Gezginleri" vitrinini döndürür.
 * Yalnızca: consentGranted=true, allowHomepageShowcase=true, showOnHomepage=true, status!='withdrawn' & active users.
 * Kural 11: Sıfır PII (e-posta, telefon, gizli gerçek ad asla döndürülmez).
 */
export async function getHomepageFeaturedTravelers(
  limit = 6
): Promise<HomepageFeaturedTravelerDTO[]> {
  try {
    const rows = await db
      .select({
        req: socialShowcaseRequests,
        user: {
          id: users.id,
          fullName: users.fullName,
          username: users.username,
          avatarUrl: users.avatarUrl,
          baseCountry: users.baseCountry,
          showFullName: users.showFullName,
          mapPrivacy: users.mapPrivacy,
          travelerScore: users.travelerScore,
          isActive: users.isActive,
        },
      })
      .from(socialShowcaseRequests)
      .innerJoin(users, eq(socialShowcaseRequests.userId, users.id))
      .where(
        and(
          eq(socialShowcaseRequests.consentGranted, true),
          eq(socialShowcaseRequests.allowHomepageShowcase, true),
          eq(socialShowcaseRequests.showOnHomepage, true),
          ne(socialShowcaseRequests.status, "withdrawn"),
          ne(socialShowcaseRequests.status, "archived"),
          eq(users.isActive, true)
        )
      )
      .orderBy(desc(socialShowcaseRequests.updatedAt))
      .limit(Math.max(1, Math.min(limit, 12)));

    if (rows.length === 0) return [];

    const userIds = rows.map((r) => r.user.id);
    const allVisits = await db
      .select()
      .from(visits)
      .where(inArray(visits.userId, userIds));

    const visitsByUser = new Map<string, Array<typeof visits.$inferSelect>>();
    for (const v of allVisits) {
      const list = visitsByUser.get(v.userId) || [];
      list.push(v);
      visitsByUser.set(v.userId, list);
    }

    return rows.map(({ req, user }) => {
      const userVisits = visitsByUser.get(user.id) || [];
      const displayMode = (req.displayMode as SocialDisplayMode) || "username_only";
      const allowUsername = Boolean(req.shareUsername);
      const allowAvatar = Boolean(req.shareAvatar);

      const { cardData, turkeyCityCount } = buildTravelerSummaryForUser({
        user,
        displayMode,
        shareUsername: allowUsername,
        userVisits,
        poiCount: 0,
      });

      const isAnonymous =
        displayMode === "anonymous" ||
        (!cardData.showFullName && (!allowUsername || !user.username));

      const safeDisplayName = isAnonymous
        ? "AllTripX Explorer"
        : cardData.showFullName && cardData.fullName.trim()
        ? cardData.fullName.trim()
        : allowUsername && user.username
        ? `@${user.username}`
        : "AllTripX Explorer";

      const publicMapUrl =
        allowUsername && user.mapPrivacy === "public" && user.username
          ? `/u/@${user.username}`
          : null;

      return {
        id: req.id,
        displayName: safeDisplayName,
        isAnonymous,
        username: allowUsername ? user.username : null,
        avatarUrl: allowAvatar ? user.avatarUrl : null,
        publicMapUrl,
        score: cardData.score,
        stars: cardData.stars,
        tierIcon: cardData.tierIcon,
        tierTitleTr: cardData.tierTitleTr,
        tierTitleEn: cardData.tierTitleEn,
        countryCount: cardData.countryCount,
        cityCount: cardData.cityCount,
        turkeyCityCount,
        cardScope: (req.cardScope as ShareCardScope) || "all",
        countryCode: req.countryCode || null,
        userNote: req.userNote || null,
        instagramHandle: req.instagramHandle || null,
        xHandle: req.xHandle || null,
        facebookHandle: req.facebookHandle || null,
        youtubeHandle: req.youtubeHandle || null,
        featuredPostUrl: req.featuredPostUrl || null,
      };
    });
  } catch (err) {
    console.error("[getHomepageFeaturedTravelers] hata:", err instanceof Error ? err.message : "unknown");
    return [];
  }
}

async function requireAdminSession() {
  const session = await auth();
  if (!session?.user?.id || (session.user as { role?: string }).role !== "admin") {
    return null;
  }
  return session;
}

/**
 * Admin /admin/social konsolu: Tüm talepleri ve her gezginin canlı Canvas kart verisini döndürür.
 */
export async function getAdminSocialShowcaseQueue(): Promise<AdminSocialShowcaseRowDTO[]> {
  const admin = await requireAdminSession();
  if (!admin) return [];

  try {
    const rows = await db
      .select({
        req: socialShowcaseRequests,
        user: {
          id: users.id,
          fullName: users.fullName,
          username: users.username,
          avatarUrl: users.avatarUrl,
          baseCountry: users.baseCountry,
          showFullName: users.showFullName,
          mapPrivacy: users.mapPrivacy,
          travelerScore: users.travelerScore,
        },
      })
      .from(socialShowcaseRequests)
      .innerJoin(users, eq(socialShowcaseRequests.userId, users.id))
      .orderBy(desc(socialShowcaseRequests.updatedAt))
      .limit(100);

    if (rows.length === 0) return [];

    const userIds = rows.map((r) => r.user.id);
    const [allVisits, allPoiVisits] = await Promise.all([
      db.select().from(visits).where(inArray(visits.userId, userIds)),
      db
        .select({ userId: tripPlaceVisits.userId })
        .from(tripPlaceVisits)
        .where(inArray(tripPlaceVisits.userId, userIds)),
    ]);

    const visitsByUser = new Map<string, Array<typeof visits.$inferSelect>>();
    for (const v of allVisits) {
      const list = visitsByUser.get(v.userId) || [];
      list.push(v);
      visitsByUser.set(v.userId, list);
    }

    const poiCountByUser = new Map<string, number>();
    for (const p of allPoiVisits) {
      poiCountByUser.set(p.userId, (poiCountByUser.get(p.userId) || 0) + 1);
    }

    return rows.map(({ req, user }) => {
      const displayMode = (req.displayMode as SocialDisplayMode) || "username_only";
      const allowUsername = Boolean(req.shareUsername);
      const allowAvatar = Boolean(req.shareAvatar);
      const { cardData, turkeyCityCount } = buildTravelerSummaryForUser({
        user,
        displayMode,
        shareUsername: allowUsername,
        userVisits: visitsByUser.get(user.id) || [],
        poiCount: poiCountByUser.get(user.id) || 0,
      });

      return {
        ...toDTO(req),
        userId: user.id,
        userUsername: allowUsername ? user.username : null,
        userFullName: displayMode === "full_name" && user.showFullName ? user.fullName : "",
        userAvatarUrl: allowAvatar ? user.avatarUrl : null,
        userMapPrivacy: allowUsername ? user.mapPrivacy : "private",
        turkeyCityCount,
        cardData,
      };
    });
  } catch (err) {
    console.error("[getAdminSocialShowcaseQueue] hata:", err instanceof Error ? err.message : "unknown");
    return [];
  }
}

/**
 * Admin: Bir gezginin kartını @alltripx resmi hesaplarında paylaşıldı olarak işaretler ve kullanıcıya 🎉 bildirim gönderir.
 */
export async function adminMarkSocialShowcaseFeatured(rawInput: {
  requestId: string;
  featuredPlatforms: ShowcasePlatformKey[];
  featuredPostUrl?: string | null;
  adminNote?: string | null;
}): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdminSession();
  if (!admin) return { success: false, error: "Yetkisiz işlem." };

  const parsed = adminMarkFeaturedSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, error: "Lütfen en az bir paylaşım platformu seçin." };
  }

  try {
    const existingRows = await db
      .select()
      .from(socialShowcaseRequests)
      .where(eq(socialShowcaseRequests.id, parsed.data.requestId))
      .limit(1);

    const req = existingRows[0];
    if (!req) return { success: false, error: "Talep bulunamadı." };
    if (!req.consentGranted || req.status === "withdrawn") {
      return {
        success: false,
        error: "Kullanıcı paylaşım onayını geri çektiği için bu kart paylaşılamaz.",
      };
    }

    const safeUrl = parsed.data.featuredPostUrl
      ? normalizeSafeFeaturedPostUrl(parsed.data.featuredPostUrl)
      : null;
    if (parsed.data.featuredPostUrl && parsed.data.featuredPostUrl.trim() && !safeUrl) {
      return {
        success: false,
        error: "Geçersiz paylaşım linki. Yalnızca resmi sosyal medya URL'leri kabul edilir.",
      };
    }

    const now = new Date();
    const platformsCsv = parsed.data.featuredPlatforms.join(",");

    await db
      .update(socialShowcaseRequests)
      .set({
        status: "featured",
        featuredAt: now,
        featuredPlatforms: platformsCsv,
        featuredPostUrl: safeUrl,
        adminNote: parsed.data.adminNote?.trim() || null,
        featuredBy: admin.user.id,
        updatedAt: now,
      })
      .where(eq(socialShowcaseRequests.id, req.id));

    // Kullanıcıya uygulama içi 🎉 tebrik bildirimi gönder (admin kendi kendine değilse)
    if (req.userId !== admin.user.id) {
      const platformLabels = parsed.data.featuredPlatforms
        .map((p) => p.toUpperCase())
        .join(", ");
      await db.insert(notifications).values({
        userId: req.userId,
        actorId: admin.user.id,
        type: "social_featured",
        targetType: "social_showcase",
        targetId: req.id,
        title: "🎉 Gezgin Kartın @alltripx'te Paylaşıldı!",
        content: safeUrl
          ? `Tebrikler! Onay verdiğin Gezgin Kartın resmi @alltripx (${platformLabels}) hesabımızda öne çıkarıldı. Görüp hikayende paylaşabilirsin: ${safeUrl}`
          : `Tebrikler! Onay verdiğin Gezgin Kartın resmi @alltripx (${platformLabels}) hesabımızda öne çıkarıldı!`,
        isRead: false,
      });
    }

    revalidatePath("/admin/social");
    revalidatePath("/passport");
    revalidatePath("/profile");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    console.error("[adminMarkSocialShowcaseFeatured] hata:", err instanceof Error ? err.message : "unknown");
    return { success: false, error: "İşlem sırasında hata oluştu." };
  }
}

/**
 * Admin: Onaylı bir gezgini alltripx.com Ana Sayfa "Haftanın Öne Çıkan Gezginleri" vitrinine alır veya çıkarır.
 */
export async function adminToggleHomepageShowcase(
  requestId: string,
  showOnHomepage: boolean
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdminSession();
  if (!admin) return { success: false, error: "Yetkisiz işlem." };

  try {
    const existingRows = await db
      .select()
      .from(socialShowcaseRequests)
      .where(eq(socialShowcaseRequests.id, requestId))
      .limit(1);

    const req = existingRows[0];
    if (!req) return { success: false, error: "Talep bulunamadı." };

    if (showOnHomepage) {
      if (!req.consentGranted || req.status === "withdrawn") {
        return { success: false, error: "Kullanıcı onayını geri çekmiş; ana sayfada gösterilemez." };
      }
      if (!req.allowHomepageShowcase) {
        return {
          success: false,
          error: "Kullanıcı yalnızca sosyal medya paylaşımına izin verdi, ana sayfa vitrini kapalı.",
        };
      }
    }

    await db
      .update(socialShowcaseRequests)
      .set({
        showOnHomepage,
        updatedAt: new Date(),
      })
      .where(eq(socialShowcaseRequests.id, requestId));

    revalidatePath("/admin/social");
    revalidatePath("/");
    revalidatePath("/passport");
    return { success: true };
  } catch (err) {
    console.error("[adminToggleHomepageShowcase] hata:", err instanceof Error ? err.message : "unknown");
    return { success: false, error: "Vitrin durumu güncellenemedi." };
  }
}

/**
 * Admin: Bir talebi arşivler (ve ana sayfadan kaldırır).
 */
export async function adminArchiveSocialShowcase(
  requestId: string
): Promise<{ success: boolean; error?: string }> {
  const admin = await requireAdminSession();
  if (!admin) return { success: false, error: "Yetkisiz işlem." };

  try {
    await db
      .update(socialShowcaseRequests)
      .set({
        status: "archived",
        showOnHomepage: false,
        updatedAt: new Date(),
      })
      .where(eq(socialShowcaseRequests.id, requestId));

    revalidatePath("/admin/social");
    revalidatePath("/");
    return { success: true };
  } catch (err) {
    console.error("[adminArchiveSocialShowcase] hata:", err instanceof Error ? err.message : "unknown");
    return { success: false, error: "Arşivleme başarısız." };
  }
}

