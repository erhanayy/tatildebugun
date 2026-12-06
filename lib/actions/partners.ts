"use server";

import { revalidatePath } from "next/cache";
import { desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { affiliateClicks, partnerSettings } from "@/lib/db/schema";
import {
  isAllowedPartnerUrl,
  PARTNER_CATALOG,
  PARTNER_KEYS,
  partnerKeySchema,
  type PartnerKey,
} from "@/lib/partners/affiliate";

async function assertAdmin() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || role !== "admin") {
    throw new Error("Bu işlem için yönetici yetkisi gereklidir.");
  }
  return session.user;
}

const updatePartnerSchema = z.object({
  partnerKey: partnerKeySchema,
  isEnabled: z.boolean(),
  affiliateId: z.string().trim().max(160),
  customBaseUrl: z.string().trim().max(500),
  cashbackEnabled: z.boolean().optional(),
  userSharePct: z.coerce.number().min(0).max(80).optional(),
  confirmDays: z.coerce.number().int().min(1).max(180).optional(),
  cashbackBadgeTr: z.string().trim().max(60).optional(),
  cashbackBadgeEn: z.string().trim().max(60).optional(),
});

export interface PartnerSettingDTO {
  partnerKey: PartnerKey;
  displayName: string;
  commissionHint: string;
  isEnabled: boolean;
  affiliateId: string;
  customBaseUrl: string;
  cashbackEnabled: boolean;
  userSharePct: number;
  confirmDays: number;
  cashbackBadgeTr: string;
  cashbackBadgeEn: string;
  updatedAt: string;
  totalClicks: number;
  clicks7d: number;
  clicks30d: number;
}

export interface AdminPartnersOverview {
  totalClicks: number;
  clicks7d: number;
  clicks30d: number;
  activePartnersCount: number;
  partners: PartnerSettingDTO[];
  topCities: Array<{ cityName: string; countryCode: string | null; clicks: number }>;
  topPlaces: Array<{ placeName: string; cityName: string | null; clicks: number }>;
  recentClicks: Array<{
    id: string;
    partnerKey: string;
    placement: string;
    countryCode: string | null;
    cityName: string | null;
    placeName: string | null;
    locale: string;
    createdAt: string;
  }>;
}

export async function getAdminPartnersOverviewAction(): Promise<AdminPartnersOverview> {
  await assertAdmin();

  // 1. Eksik partner satırlarını katalogdan otomatik tamamla
  const existingRows = await db.select().from(partnerSettings);
  const existingMap = new Map(existingRows.map((r) => [r.partnerKey, r]));

  for (const key of PARTNER_KEYS) {
    if (!existingMap.has(key)) {
      const meta = PARTNER_CATALOG[key];
      const [inserted] = await db
        .insert(partnerSettings)
        .values({
          partnerKey: key,
          displayName: meta.displayName,
          commissionHint: meta.commissionHint,
          isEnabled: meta.defaultEnabled,
          affiliateId: "",
          customBaseUrl: "",
        })
        .onConflictDoNothing()
        .returning();
      if (inserted) {
        existingMap.set(key, inserted);
      }
    }
  }

  const now = new Date();
  const date7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const date30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // 2. Partner bazlı tıklama sayımları
  const [totalByPartner, last7ByPartner, last30ByPartner, topCitiesRows, topPlacesRows, recentRows] =
    await Promise.all([
      db
        .select({
          partnerKey: affiliateClicks.partnerKey,
          count: sql<number>`count(*)::int`,
        })
        .from(affiliateClicks)
        .groupBy(affiliateClicks.partnerKey),
      db
        .select({
          partnerKey: affiliateClicks.partnerKey,
          count: sql<number>`count(*)::int`,
        })
        .from(affiliateClicks)
        .where(gte(affiliateClicks.createdAt, date7d))
        .groupBy(affiliateClicks.partnerKey),
      db
        .select({
          partnerKey: affiliateClicks.partnerKey,
          count: sql<number>`count(*)::int`,
        })
        .from(affiliateClicks)
        .where(gte(affiliateClicks.createdAt, date30d))
        .groupBy(affiliateClicks.partnerKey),
      db
        .select({
          cityName: affiliateClicks.cityName,
          countryCode: sql<string | null>`max(${affiliateClicks.countryCode})`,
          clicks: sql<number>`count(*)::int`,
        })
        .from(affiliateClicks)
        .where(sql`${affiliateClicks.cityName} is not null and ${affiliateClicks.cityName} <> ''`)
        .groupBy(affiliateClicks.cityName)
        .orderBy(desc(sql`count(*)`))
        .limit(8),
      db
        .select({
          placeName: affiliateClicks.placeName,
          cityName: sql<string | null>`max(${affiliateClicks.cityName})`,
          clicks: sql<number>`count(*)::int`,
        })
        .from(affiliateClicks)
        .where(sql`${affiliateClicks.placeName} is not null and ${affiliateClicks.placeName} <> ''`)
        .groupBy(affiliateClicks.placeName)
        .orderBy(desc(sql`count(*)`))
        .limit(8),
      db
        .select({
          id: affiliateClicks.id,
          partnerKey: affiliateClicks.partnerKey,
          placement: affiliateClicks.placement,
          countryCode: affiliateClicks.countryCode,
          cityName: affiliateClicks.cityName,
          placeName: affiliateClicks.placeName,
          locale: affiliateClicks.locale,
          createdAt: affiliateClicks.createdAt,
        })
        .from(affiliateClicks)
        .orderBy(desc(affiliateClicks.createdAt))
        .limit(20),
    ]);

  const totalMap = new Map(totalByPartner.map((r) => [r.partnerKey, r.count]));
  const map7d = new Map(last7ByPartner.map((r) => [r.partnerKey, r.count]));
  const map30d = new Map(last30ByPartner.map((r) => [r.partnerKey, r.count]));

  const partners: PartnerSettingDTO[] = PARTNER_KEYS.map((key) => {
    const row = existingMap.get(key);
    const meta = PARTNER_CATALOG[key];
    return {
      partnerKey: key,
      displayName: row?.displayName || meta.displayName,
      commissionHint: row?.commissionHint || meta.commissionHint,
      isEnabled: row ? row.isEnabled : meta.defaultEnabled,
      affiliateId: row?.affiliateId || "",
      customBaseUrl: row?.customBaseUrl || "",
      cashbackEnabled: row ? row.cashbackEnabled : meta.defaultCashbackEnabled,
      userSharePct: row ? row.userSharePct : meta.defaultUserSharePct,
      confirmDays: row ? row.confirmDays : meta.defaultConfirmDays,
      cashbackBadgeTr: row?.cashbackBadgeTr ?? meta.defaultCashbackBadgeTr,
      cashbackBadgeEn: row?.cashbackBadgeEn ?? meta.defaultCashbackBadgeEn,
      updatedAt: (row?.updatedAt || now).toISOString(),
      totalClicks: totalMap.get(key) || 0,
      clicks7d: map7d.get(key) || 0,
      clicks30d: map30d.get(key) || 0,
    };
  });

  return {
    totalClicks: partners.reduce((acc, p) => acc + p.totalClicks, 0),
    clicks7d: partners.reduce((acc, p) => acc + p.clicks7d, 0),
    clicks30d: partners.reduce((acc, p) => acc + p.clicks30d, 0),
    activePartnersCount: partners.filter((p) => p.isEnabled).length,
    partners,
    topCities: topCitiesRows
      .filter((r): r is { cityName: string; countryCode: string | null; clicks: number } => Boolean(r.cityName))
      .map((r) => ({
        cityName: r.cityName,
        countryCode: r.countryCode,
        clicks: r.clicks,
      })),
    topPlaces: topPlacesRows
      .filter((r): r is { placeName: string; cityName: string | null; clicks: number } => Boolean(r.placeName))
      .map((r) => ({
        placeName: r.placeName,
        cityName: r.cityName,
        clicks: r.clicks,
      })),
    recentClicks: recentRows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function updatePartnerSettingAction(input: {
  partnerKey: PartnerKey;
  isEnabled: boolean;
  affiliateId: string;
  customBaseUrl: string;
  cashbackEnabled?: boolean;
  userSharePct?: number;
  confirmDays?: number;
  cashbackBadgeTr?: string;
  cashbackBadgeEn?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    await assertAdmin();
    const parsed = updatePartnerSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Geçersiz partner yapılandırma verisi." };
    }

    const {
      partnerKey,
      isEnabled,
      affiliateId,
      customBaseUrl,
      cashbackEnabled,
      userSharePct,
      confirmDays,
      cashbackBadgeTr,
      cashbackBadgeEn,
    } = parsed.data;

    if (customBaseUrl && !isAllowedPartnerUrl(customBaseUrl)) {
      return {
        success: false,
        error:
          "Özel Takip URL yalnızca onaylı HTTPS partner alan adlarını (yesim.tech, airalo.com, *.tpo.lu, *.tp.st, getyourguide.com, booking.com, safetywing.com vb.) kabul eder.",
      };
    }

    const meta = PARTNER_CATALOG[partnerKey];
    const resolvedCashbackEnabled = cashbackEnabled ?? meta.defaultCashbackEnabled;
    const resolvedUserSharePct = userSharePct ?? meta.defaultUserSharePct;
    const resolvedConfirmDays = confirmDays ?? meta.defaultConfirmDays;
    const resolvedBadgeTr = cashbackBadgeTr ?? meta.defaultCashbackBadgeTr;
    const resolvedBadgeEn = cashbackBadgeEn ?? meta.defaultCashbackBadgeEn;

    await db
      .insert(partnerSettings)
      .values({
        partnerKey,
        displayName: meta.displayName,
        commissionHint: meta.commissionHint,
        isEnabled,
        affiliateId,
        customBaseUrl,
        cashbackEnabled: resolvedCashbackEnabled,
        userSharePct: resolvedUserSharePct,
        confirmDays: resolvedConfirmDays,
        cashbackBadgeTr: resolvedBadgeTr,
        cashbackBadgeEn: resolvedBadgeEn,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: partnerSettings.partnerKey,
        set: {
          isEnabled,
          affiliateId,
          customBaseUrl,
          cashbackEnabled: resolvedCashbackEnabled,
          userSharePct: resolvedUserSharePct,
          confirmDays: resolvedConfirmDays,
          cashbackBadgeTr: resolvedBadgeTr,
          cashbackBadgeEn: resolvedBadgeEn,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/admin/partners");
    revalidatePath("/admin/rewards");
    revalidatePath("/rewards");
    revalidatePath("/tatildeyim");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Partner ayarı kaydedilemedi.",
    };
  }
}

