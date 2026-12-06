"use server";

import { revalidatePath } from "next/cache";
import { desc, eq, ilike, isNotNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import {
  affiliateClicks,
  giftCardRedemptions,
  notifications,
  rewardSyncLogs,
  rewardWalletConfig,
  rewardWalletEntries,
  users,
} from "@/lib/db/schema";
import {
  createGiftCardRedemptionAtomic,
  createGiftCardRedemptionSchema,
  distributeSeasonPoolToGreenWallet,
  fulfillGiftCardRedemption,
  fulfillGiftCardSchema,
  getUserRewardWalletSummary,
  getWalletConfig,
  GIFT_CARD_BRAND_KEYS,
  manualWalletEntrySchema,
  previewSeasonPoolDistribution,
  rejectGiftCardRedemption,
  rejectGiftCardSchema,
  seasonPoolDistributeSchema,
  updateEntryStatusSchema,
  updateWalletConfigSchema,
  type GiftCardBrandKey,
  type SeasonPoolDistributionPreview,
  type UserRewardWalletSummary,
  type WalletConfigDTO,
} from "@/lib/rewards/wallet";
import {
  syncTravelpayoutsRewards,
  type TravelpayoutsSyncResult,
} from "@/lib/rewards/travelpayouts-sync";

async function assertUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Bu işlem için giriş yapmanız gerekmektedir.");
  }
  return session.user;
}

async function assertAdmin() {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user?.id || role !== "admin") {
    throw new Error("Bu işlem için yönetici yetkisi gereklidir.");
  }
  return session.user;
}

// ==============================================================================
// KULLANICI AKSİYONLARI
// ==============================================================================

export async function getMyRewardWalletAction(): Promise<{
  success: boolean;
  wallet?: UserRewardWalletSummary;
  error?: string;
}> {
  try {
    const user = await assertUser();
    const wallet = await getUserRewardWalletSummary(user.id);
    return { success: true, wallet };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Ödül cüzdanı yüklenemedi.",
    };
  }
}

export async function requestGiftCardRedemptionAction(input: {
  brandKey: GiftCardBrandKey;
  tier: "min" | "tier2";
}): Promise<{
  success: boolean;
  redemptionId?: string;
  displayValue?: string;
  wallet?: UserRewardWalletSummary;
  error?: string;
}> {
  try {
    const user = await assertUser();
    const parsed = createGiftCardRedemptionSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Geçersiz hediye çeki talep bilgileri." };
    }

    const res = await createGiftCardRedemptionAtomic(
      user.id,
      parsed.data.brandKey,
      parsed.data.tier
    );
    if (!res.success) {
      return res;
    }

    revalidatePath("/rewards");
    revalidatePath("/admin/rewards");
    const wallet = await getUserRewardWalletSummary(user.id);
    return {
      success: true,
      redemptionId: res.redemptionId,
      displayValue: res.displayValue,
      wallet,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Hediye çeki talebi oluşturulamadı.",
    };
  }
}

// ==============================================================================
// YÖNETİCİ AKSİYONLARI (/admin/rewards)
// ==============================================================================

export interface AdminRedemptionRowDTO {
  id: string;
  userId: string;
  userFullName: string;
  userUsername: string | null;
  userEmail: string;
  brandKey: GiftCardBrandKey;
  region: "TR" | "GLOBAL";
  amountCents: number;
  displayValue: string;
  status: "requested" | "fulfilled" | "rejected";
  hasVoucherCode: boolean;
  adminNote: string | null;
  fulfilledAt: string | null;
  createdAt: string;
}

export interface AdminWalletEntryRowDTO {
  id: string;
  userId: string;
  userFullName: string;
  userUsername: string | null;
  sourceType: "affiliate_cashback" | "season_pool_payout" | "admin_adjustment";
  partnerKey: string | null;
  externalActionId: string | null;
  subId: string | null;
  grossCommissionCents: number;
  userSharePct: number;
  amountCents: number;
  status: "pending" | "confirmed" | "cancelled";
  estimatedConfirmAt: string | null;
  confirmedAt: string | null;
  descriptionTr: string;
  createdAt: string;
}

export interface AdminSyncLogRowDTO {
  id: string;
  triggerSource: "manual_admin" | "cron";
  success: boolean;
  fetchedCount: number;
  matchedCount: number;
  createdPendingCount: number;
  promotedToGreenCount: number;
  cancelledCount: number;
  skippedNonCashbackCount: number;
  message: string;
  createdAt: string;
}

export interface AdminSubIdClickRowDTO {
  id: string;
  userFullName: string;
  userUsername: string | null;
  partnerKey: string;
  placement: string;
  cityName: string | null;
  countryCode: string | null;
  subId: string;
  createdAt: string;
}

export interface AdminSeasonDistSummaryDTO {
  year: string;
  recipientsCount: number;
  totalCents: number;
  distributedAt: string;
}

export interface AdminRewardsOverview {
  config: WalletConfigDTO;
  hasTravelpayoutsToken: boolean;
  hasCronSecret: boolean;
  totals: {
    pendingCents: number;
    confirmedCents: number;
    requestedRedemptionsCount: number;
    requestedRedemptionsCents: number;
    fulfilledRedemptionsCents: number;
  };
  redemptions: AdminRedemptionRowDTO[];
  recentEntries: AdminWalletEntryRowDTO[];
  syncLogs: AdminSyncLogRowDTO[];
  recentSubIdClicks: AdminSubIdClickRowDTO[];
  seasonDistributions: AdminSeasonDistSummaryDTO[];
}

export async function getAdminRewardsOverviewAction(): Promise<AdminRewardsOverview> {
  await assertAdmin();

  const [
    config,
    entryAgg,
    redemptionAgg,
    redemptionRows,
    entryRows,
    syncLogRows,
    subIdClickRows,
    seasonDistRows,
  ] = await Promise.all([
    getWalletConfig(),
    db
      .select({
        status: rewardWalletEntries.status,
        totalCents: sql<number>`coalesce(sum(${rewardWalletEntries.amountCents}), 0)::int`,
      })
      .from(rewardWalletEntries)
      .groupBy(rewardWalletEntries.status),
    db
      .select({
        status: giftCardRedemptions.status,
        count: sql<number>`count(*)::int`,
        totalCents: sql<number>`coalesce(sum(${giftCardRedemptions.amountCents}), 0)::int`,
      })
      .from(giftCardRedemptions)
      .groupBy(giftCardRedemptions.status),
    db
      .select({
        id: giftCardRedemptions.id,
        userId: giftCardRedemptions.userId,
        userFullName: users.fullName,
        userUsername: users.username,
        userEmail: users.email,
        brandKey: giftCardRedemptions.brandKey,
        region: giftCardRedemptions.region,
        amountCents: giftCardRedemptions.amountCents,
        displayValue: giftCardRedemptions.displayValue,
        status: giftCardRedemptions.status,
        voucherCode: giftCardRedemptions.voucherCode,
        adminNote: giftCardRedemptions.adminNote,
        fulfilledAt: giftCardRedemptions.fulfilledAt,
        createdAt: giftCardRedemptions.createdAt,
      })
      .from(giftCardRedemptions)
      .innerJoin(users, eq(giftCardRedemptions.userId, users.id))
      .orderBy(desc(giftCardRedemptions.createdAt))
      .limit(60),
    db
      .select({
        id: rewardWalletEntries.id,
        userId: rewardWalletEntries.userId,
        userFullName: users.fullName,
        userUsername: users.username,
        sourceType: rewardWalletEntries.sourceType,
        partnerKey: rewardWalletEntries.partnerKey,
        externalActionId: rewardWalletEntries.externalActionId,
        subId: rewardWalletEntries.subId,
        grossCommissionCents: rewardWalletEntries.grossCommissionCents,
        userSharePct: rewardWalletEntries.userSharePct,
        amountCents: rewardWalletEntries.amountCents,
        status: rewardWalletEntries.status,
        estimatedConfirmAt: rewardWalletEntries.estimatedConfirmAt,
        confirmedAt: rewardWalletEntries.confirmedAt,
        descriptionTr: rewardWalletEntries.descriptionTr,
        createdAt: rewardWalletEntries.createdAt,
      })
      .from(rewardWalletEntries)
      .innerJoin(users, eq(rewardWalletEntries.userId, users.id))
      .orderBy(desc(rewardWalletEntries.createdAt))
      .limit(60),
    db
      .select()
      .from(rewardSyncLogs)
      .orderBy(desc(rewardSyncLogs.createdAt))
      .limit(20)
      .catch(() => []),
    db
      .select({
        id: affiliateClicks.id,
        userFullName: users.fullName,
        userUsername: users.username,
        partnerKey: affiliateClicks.partnerKey,
        placement: affiliateClicks.placement,
        cityName: affiliateClicks.cityName,
        countryCode: affiliateClicks.countryCode,
        subId: affiliateClicks.subId,
        createdAt: affiliateClicks.createdAt,
      })
      .from(affiliateClicks)
      .leftJoin(users, eq(affiliateClicks.userId, users.id))
      .where(isNotNull(affiliateClicks.subId))
      .orderBy(desc(affiliateClicks.createdAt))
      .limit(25),
    db
      .select({
        year: sql<string>`split_part(${rewardWalletEntries.externalActionId}, ':', 2)`,
        recipientsCount: sql<number>`count(*)::int`,
        totalCents: sql<number>`coalesce(sum(${rewardWalletEntries.amountCents}), 0)::int`,
        distributedAt: sql<Date>`max(${rewardWalletEntries.createdAt})`,
      })
      .from(rewardWalletEntries)
      .where(eq(rewardWalletEntries.sourceType, "season_pool_payout"))
      .groupBy(sql`split_part(${rewardWalletEntries.externalActionId}, ':', 2)`),
  ]);

  const entryMap = new Map(entryAgg.map((r) => [r.status, r.totalCents]));
  const redMap = new Map(redemptionAgg.map((r) => [r.status, r]));

  return {
    config,
    hasTravelpayoutsToken: Boolean(process.env.TRAVELPAYOUTS_API_TOKEN?.trim()),
    hasCronSecret: Boolean(process.env.REWARD_SYNC_CRON_SECRET?.trim()),
    totals: {
      pendingCents: entryMap.get("pending") || 0,
      confirmedCents: entryMap.get("confirmed") || 0,
      requestedRedemptionsCount: redMap.get("requested")?.count || 0,
      requestedRedemptionsCents: redMap.get("requested")?.totalCents || 0,
      fulfilledRedemptionsCents: redMap.get("fulfilled")?.totalCents || 0,
    },
    redemptions: redemptionRows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userFullName: r.userFullName,
      userUsername: r.userUsername,
      userEmail: r.userEmail || "",
      brandKey: (GIFT_CARD_BRAND_KEYS as readonly string[]).includes(r.brandKey)
        ? (r.brandKey as GiftCardBrandKey)
        : "migros_tr",
      region: r.region === "GLOBAL" ? "GLOBAL" : "TR",
      amountCents: r.amountCents,
      displayValue: r.displayValue,
      status: r.status as AdminRedemptionRowDTO["status"],
      hasVoucherCode: Boolean(r.voucherCode),
      adminNote: r.adminNote,
      fulfilledAt: r.fulfilledAt ? r.fulfilledAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
    })),
    recentEntries: entryRows.map((e) => ({
      id: e.id,
      userId: e.userId,
      userFullName: e.userFullName,
      userUsername: e.userUsername,
      sourceType: e.sourceType as AdminWalletEntryRowDTO["sourceType"],
      partnerKey: e.partnerKey,
      externalActionId: e.externalActionId,
      subId: e.subId,
      grossCommissionCents: e.grossCommissionCents,
      userSharePct: e.userSharePct,
      amountCents: e.amountCents,
      status: e.status as AdminWalletEntryRowDTO["status"],
      estimatedConfirmAt: e.estimatedConfirmAt ? e.estimatedConfirmAt.toISOString() : null,
      confirmedAt: e.confirmedAt ? e.confirmedAt.toISOString() : null,
      descriptionTr: e.descriptionTr,
      createdAt: e.createdAt.toISOString(),
    })),
    syncLogs: syncLogRows.map((l) => ({
      id: l.id,
      triggerSource: l.triggerSource === "cron" ? "cron" : "manual_admin",
      success: l.success,
      fetchedCount: l.fetchedCount,
      matchedCount: l.matchedCount,
      createdPendingCount: l.createdPendingCount,
      promotedToGreenCount: l.promotedToGreenCount,
      cancelledCount: l.cancelledCount,
      skippedNonCashbackCount: l.skippedNonCashbackCount,
      message: l.message,
      createdAt: l.createdAt.toISOString(),
    })),
    recentSubIdClicks: subIdClickRows
      .filter((c): c is typeof c & { subId: string } => Boolean(c.subId))
      .map((c) => ({
        id: c.id,
        userFullName: c.userFullName || "Gezgin",
        userUsername: c.userUsername || null,
        partnerKey: c.partnerKey,
        placement: c.placement,
        cityName: c.cityName,
        countryCode: c.countryCode,
        subId: c.subId,
        createdAt: c.createdAt.toISOString(),
      })),
    seasonDistributions: seasonDistRows
      .filter((s) => Boolean(s.year))
      .map((s) => ({
        year: s.year,
        recipientsCount: s.recipientsCount,
        totalCents: s.totalCents,
        distributedAt:
          s.distributedAt instanceof Date
            ? s.distributedAt.toISOString()
            : new Date(s.distributedAt).toISOString(),
      })),
  };
}

export async function updateWalletConfigAction(input: {
  minRedemptionTry: number;
  tier2RedemptionTry: number;
  minRedemptionUsdCents: number;
  tier2RedemptionUsdCents: number;
  usdToTryRate: number;
  enabledBrands: GiftCardBrandKey[];
}): Promise<{ success: boolean; error?: string }> {
  try {
    await assertAdmin();
    const parsed = updateWalletConfigSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Geçersiz cüzdan yapılandırma parametreleri.",
      };
    }

    const d = parsed.data;
    await db
      .insert(rewardWalletConfig)
      .values({
        id: 1,
        minRedemptionTry: d.minRedemptionTry,
        tier2RedemptionTry: d.tier2RedemptionTry,
        minRedemptionUsdCents: d.minRedemptionUsdCents,
        tier2RedemptionUsdCents: d.tier2RedemptionUsdCents,
        usdToTryRate: d.usdToTryRate,
        enabledBrands: d.enabledBrands,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: rewardWalletConfig.id,
        set: {
          minRedemptionTry: d.minRedemptionTry,
          tier2RedemptionTry: d.tier2RedemptionTry,
          minRedemptionUsdCents: d.minRedemptionUsdCents,
          tier2RedemptionUsdCents: d.tier2RedemptionUsdCents,
          usdToTryRate: d.usdToTryRate,
          enabledBrands: d.enabledBrands,
          updatedAt: new Date(),
        },
      });

    revalidatePath("/admin/rewards");
    revalidatePath("/rewards");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Ayarlar kaydedilemedi.",
    };
  }
}

export async function triggerTravelpayoutsSyncAction(): Promise<TravelpayoutsSyncResult> {
  try {
    await assertAdmin();
    const res = await syncTravelpayoutsRewards("manual_admin");
    revalidatePath("/admin/rewards");
    revalidatePath("/rewards");
    return res;
  } catch (err) {
    return {
      success: false,
      fetchedCount: 0,
      matchedCount: 0,
      createdPendingCount: 0,
      promotedToGreenCount: 0,
      cancelledCount: 0,
      skippedNonCashbackCount: 0,
      message: err instanceof Error ? err.message : "Travelpayouts senkronizasyonu başarısız.",
    };
  }
}

export async function fulfillGiftCardRedemptionAction(input: {
  redemptionId: string;
  voucherCode: string;
  voucherInstructions?: string;
  adminNote?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await assertAdmin();
    const parsed = fulfillGiftCardSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Geçersiz hediye çeki teslim bilgisi.",
      };
    }

    const res = await fulfillGiftCardRedemption({
      redemptionId: parsed.data.redemptionId,
      adminUserId: admin.id,
      voucherCode: parsed.data.voucherCode,
      voucherInstructions: parsed.data.voucherInstructions,
      adminNote: parsed.data.adminNote,
    });
    if (res.success) {
      revalidatePath("/admin/rewards");
      revalidatePath("/rewards");
    }
    return res;
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Hediye çeki teslim edilemedi.",
    };
  }
}

export async function rejectGiftCardRedemptionAction(input: {
  redemptionId: string;
  adminNote: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await assertAdmin();
    const parsed = rejectGiftCardSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Red nedeni giriniz.",
      };
    }

    const res = await rejectGiftCardRedemption({
      redemptionId: parsed.data.redemptionId,
      adminUserId: admin.id,
      adminNote: parsed.data.adminNote,
    });
    if (res.success) {
      revalidatePath("/admin/rewards");
      revalidatePath("/rewards");
    }
    return res;
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Talep reddedilemedi.",
    };
  }
}

export async function createManualWalletEntryAction(input: {
  userIdentifier: string;
  partnerKey?: string | null;
  sourceType: "affiliate_cashback" | "season_pool_payout" | "admin_adjustment";
  grossCommissionUsd?: number;
  userAmountUsd: number;
  status: "pending" | "confirmed";
  confirmDays?: number;
  descriptionTr: string;
  descriptionEn: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await assertAdmin();
    const parsed = manualWalletEntrySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Geçersiz manuel ödül kaydı.",
      };
    }

    const d = parsed.data;
    const cleaned = d.userIdentifier.replace(/^@/, "").trim();
    const [targetUser] = await db
      .select({ id: users.id, fullName: users.fullName })
      .from(users)
      .where(or(ilike(users.email, cleaned), ilike(users.username, cleaned)))
      .limit(1);

    if (!targetUser) {
      return { success: false, error: `"${d.userIdentifier}" ile eşleşen gezgin bulunamadı.` };
    }

    const now = new Date();
    const amountCents = Math.round(d.userAmountUsd * 100);
    const grossCents = Math.round((d.grossCommissionUsd || d.userAmountUsd * 4) * 100);
    const estimatedConfirmAt = new Date(
      now.getTime() + (d.confirmDays || 30) * 24 * 60 * 60 * 1000
    );

    const [inserted] = await db
      .insert(rewardWalletEntries)
      .values({
        userId: targetUser.id,
        sourceType: d.sourceType,
        partnerKey: d.partnerKey || null,
        grossCommissionCents: grossCents,
        userSharePct: grossCents > 0 ? Math.round((amountCents / grossCents) * 1000) / 10 : 100,
        amountCents,
        currency: "USD",
        status: d.status,
        estimatedConfirmAt: d.status === "pending" ? estimatedConfirmAt : null,
        confirmedAt: d.status === "confirmed" ? now : null,
        descriptionTr: d.descriptionTr,
        descriptionEn: d.descriptionEn,
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: rewardWalletEntries.id });

    try {
      await db.insert(notifications).values({
        userId: targetUser.id,
        actorId: admin.id,
        type: d.status === "confirmed" ? "reward_confirmed" : "reward_pending",
        targetType: "reward",
        targetId: inserted.id,
        title:
          d.status === "confirmed"
            ? `🟢 +$${d.userAmountUsd.toFixed(2)} Yeşil Ödül Bakiyene Eklendi!`
            : `🟡 +$${d.userAmountUsd.toFixed(2)} Bekleyen Seyahat İadesi`,
        content: d.descriptionTr,
      });
    } catch {
      // Bildirim hatası kaydı geri almaz
    }

    revalidatePath("/admin/rewards");
    revalidatePath("/rewards");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Manuel cüzdan kaydı eklenemedi.",
    };
  }
}

export async function updateWalletEntryStatusAction(input: {
  entryId: string;
  status: "pending" | "confirmed" | "cancelled";
}): Promise<{ success: boolean; error?: string }> {
  try {
    const admin = await assertAdmin();
    const parsed = updateEntryStatusSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Geçersiz durum güncellemesi." };
    }

    const [existing] = await db
      .select()
      .from(rewardWalletEntries)
      .where(eq(rewardWalletEntries.id, parsed.data.entryId))
      .limit(1);

    if (!existing) {
      return { success: false, error: "Cüzdan kaydı bulunamadı." };
    }

    const now = new Date();
    await db
      .update(rewardWalletEntries)
      .set({
        status: parsed.data.status,
        confirmedAt: parsed.data.status === "confirmed" ? now : existing.confirmedAt,
        updatedAt: now,
      })
      .where(eq(rewardWalletEntries.id, existing.id));

    if (existing.status !== "confirmed" && parsed.data.status === "confirmed") {
      try {
        await db.insert(notifications).values({
          userId: existing.userId,
          actorId: admin.id,
          type: "reward_confirmed",
          targetType: "reward",
          targetId: existing.id,
          title: `🟢 +$${(existing.amountCents / 100).toFixed(2)} Ödülün Yeşil Bakiyeye Geçti!`,
          content: existing.descriptionTr,
        });
      } catch {
        // ignore
      }
    }

    revalidatePath("/admin/rewards");
    revalidatePath("/rewards");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Durum güncellenemedi.",
    };
  }
}

const deleteEntrySchema = z.object({
  entryId: z.string().uuid(),
});

/**
 * Yalnızca manuel test/düzeltme kayıtlarını (`externalActionId === null`) güvenle siler.
 * Gerçek Travelpayouts API kayıtları silinemez (yalnızca iptal edilebilir).
 */
export async function deleteManualWalletEntryAction(input: {
  entryId: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    await assertAdmin();
    const parsed = deleteEntrySchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Geçersiz kayıt ID." };
    }

    const [existing] = await db
      .select({
        id: rewardWalletEntries.id,
        externalActionId: rewardWalletEntries.externalActionId,
      })
      .from(rewardWalletEntries)
      .where(eq(rewardWalletEntries.id, parsed.data.entryId))
      .limit(1);

    if (!existing) {
      return { success: false, error: "Kayıt bulunamadı." };
    }
    if (existing.externalActionId) {
      return {
        success: false,
        error: "Otomatik Travelpayouts / Sezon Havuzu kayıtları silinemez; yalnızca iptal edilebilir.",
      };
    }

    await db.delete(rewardWalletEntries).where(eq(rewardWalletEntries.id, existing.id));
    revalidatePath("/admin/rewards");
    revalidatePath("/rewards");
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Kayıt silinemedi.",
    };
  }
}

export async function previewSeasonPoolPayoutAction(input: {
  year: number;
  totalPoolBudgetTry: number;
}): Promise<{ success: boolean; preview?: SeasonPoolDistributionPreview; error?: string }> {
  try {
    await assertAdmin();
    const parsed = seasonPoolDistributeSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Geçersiz yıl veya havuz bütçesi." };
    }
    const preview = await previewSeasonPoolDistribution(
      parsed.data.year,
      parsed.data.totalPoolBudgetTry
    );
    return { success: true, preview };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Önizleme hesaplanamadı.",
    };
  }
}

export async function distributeSeasonPoolPayoutAction(input: {
  year: number;
  totalPoolBudgetTry: number;
}): Promise<{
  success: boolean;
  insertedCount?: number;
  skippedCount?: number;
  error?: string;
}> {
  try {
    await assertAdmin();
    const parsed = seasonPoolDistributeSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Geçersiz yıl veya havuz bütçesi." };
    }
    const res = await distributeSeasonPoolToGreenWallet(
      parsed.data.year,
      parsed.data.totalPoolBudgetTry
    );
    if (res.success) {
      revalidatePath("/admin/rewards");
      revalidatePath("/rewards");
    }
    return res;
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Sezon havuzu dağıtılamadı.",
    };
  }
}
