import crypto from "crypto";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  giftCardRedemptions,
  notifications,
  rewardWalletConfig,
  rewardWalletEntries,
  userPointsLedger,
  users,
  valueSharePools,
} from "@/lib/db/schema";
import { sendEmail } from "@/lib/mail";
import { PARTNER_CATALOG, type PartnerKey } from "@/lib/partners/affiliate";

export const GIFT_CARD_BRAND_KEYS = [
  "migros_tr",
  "trendyol_tr",
  "amazon_tr",
  "amazon_global",
] as const;

export type GiftCardBrandKey = (typeof GIFT_CARD_BRAND_KEYS)[number];

export interface GiftCardBrandMeta {
  key: GiftCardBrandKey;
  nameTr: string;
  nameEn: string;
  region: "TR" | "GLOBAL";
  currency: "TRY" | "USD";
  accentClass: string;
  taglineTr: string;
  taglineEn: string;
  usageNoteTr: string;
  usageNoteEn: string;
}

export const GIFT_CARD_CATALOG: Record<GiftCardBrandKey, GiftCardBrandMeta> = {
  migros_tr: {
    key: "migros_tr",
    nameTr: "Migros Dijital Hediye Çeki",
    nameEn: "Migros Digital Gift Card (TR)",
    region: "TR",
    currency: "TRY",
    accentClass: "from-orange-500/20 to-amber-500/20 border-orange-500/35 text-orange-300",
    taglineTr: "Migros mağazaları & Migros Sanal Market",
    taglineEn: "Migros stores & Migros Virtual Market (Turkey)",
    usageNoteTr: "Kasada veya Migros uygulamasında dijital kod olarak anında kullanılır.",
    usageNoteEn: "Valid across Migros stores and app in Turkey.",
  },
  trendyol_tr: {
    key: "trendyol_tr",
    nameTr: "Trendyol Hediye Çeki",
    nameEn: "Trendyol Gift Card (TR)",
    region: "TR",
    currency: "TRY",
    accentClass: "from-amber-500/20 to-orange-600/20 border-amber-500/35 text-amber-300",
    taglineTr: "Trendyol cüzdan & milyonlarca ürün",
    taglineEn: "Trendyol marketplace (Turkey)",
    usageNoteTr: "Trendyol hesabınızda Hediye Çeki / Kupon alanına girilerek anında aktifleşir.",
    usageNoteEn: "Redeemable in Trendyol Turkey account.",
  },
  amazon_tr: {
    key: "amazon_tr",
    nameTr: "Amazon.com.tr Hediye Kartı",
    nameEn: "Amazon.com.tr Gift Card (TR)",
    region: "TR",
    currency: "TRY",
    accentClass: "from-cyan-500/20 to-blue-500/20 border-cyan-500/35 text-cyan-300",
    taglineTr: "Amazon Türkiye dijital bakiye kodu",
    taglineEn: "Amazon Turkey digital balance code",
    usageNoteTr: "Amazon.com.tr hesabınıza eklenerek tüm alışverişlerde süresiz kullanılır.",
    usageNoteEn: "Redeemable on Amazon.com.tr accounts.",
  },
  amazon_global: {
    key: "amazon_global",
    nameTr: "Amazon Global Gift Card (USD)",
    nameEn: "Amazon Global Gift Card (USD)",
    region: "GLOBAL",
    currency: "USD",
    accentClass: "from-emerald-500/20 to-teal-500/20 border-emerald-500/35 text-emerald-300",
    taglineTr: "Yurtdışı & uluslararası gezginler için (USD)",
    taglineEn: "International digital gift card (Amazon.com USD)",
    usageNoteTr: "Amazon.com uluslararası hesabında dijital bakiye olarak kullanılır.",
    usageNoteEn: "Redeemable directly on Amazon.com in USD.",
  },
};

export interface WalletConfigDTO {
  minRedemptionTry: number;
  tier2RedemptionTry: number;
  minRedemptionUsdCents: number;
  tier2RedemptionUsdCents: number;
  usdToTryRate: number;
  enabledBrands: GiftCardBrandKey[];
  lastSyncAt: string | null;
  lastSyncSummary: string;
  updatedAt: string;
}

export interface WalletEntryDTO {
  id: string;
  sourceType: "affiliate_cashback" | "season_pool_payout" | "admin_adjustment";
  partnerKey: string | null;
  partnerName: string | null;
  amountCents: number;
  grossCommissionCents: number;
  userSharePct: number;
  currency: string;
  status: "pending" | "confirmed" | "cancelled";
  estimatedConfirmAt: string | null;
  confirmedAt: string | null;
  descriptionTr: string;
  descriptionEn: string;
  createdAt: string;
}

export interface GiftCardRedemptionDTO {
  id: string;
  brandKey: GiftCardBrandKey;
  region: "TR" | "GLOBAL";
  amountCents: number;
  displayValue: string;
  status: "requested" | "fulfilled" | "rejected";
  voucherCode: string | null;
  voucherInstructions: string | null;
  adminNote: string | null;
  fulfilledAt: string | null;
  createdAt: string;
}

export interface UserRewardWalletSummary {
  pendingCents: number; // 🟡 Sarı: Partner onayı bekleyen
  confirmedGrossCents: number;
  availableCents: number; // 🟢 Yeşil: Kullanılabilir (Seyahat İadesi + Yıl Sonu Puanı - Talepler)
  requestedCents: number; // ⏳ Hediye çeki talebinde bekleyen
  fulfilledCents: number; // 🎁 Teslim edilmiş hediye çekleri
  cancelledCents: number; // 🔴 İptal edilenler
  config: WalletConfigDTO;
  entries: WalletEntryDTO[];
  redemptions: GiftCardRedemptionDTO[];
}

export const updateWalletConfigSchema = z
  .object({
    minRedemptionTry: z.coerce.number().int().min(50).max(50000),
    tier2RedemptionTry: z.coerce.number().int().min(100).max(100000),
    minRedemptionUsdCents: z.coerce.number().int().min(100).max(100000),
    tier2RedemptionUsdCents: z.coerce.number().int().min(200).max(200000),
    usdToTryRate: z.coerce.number().min(1).max(500),
    enabledBrands: z
      .array(z.enum(GIFT_CARD_BRAND_KEYS))
      .min(1, "En az bir hediye çeki markası açık olmalıdır."),
  })
  .refine((d) => d.tier2RedemptionTry >= d.minRedemptionTry, {
    message: "2. kademe TL tutarı alt eşikten küçük olamaz.",
  })
  .refine((d) => d.tier2RedemptionUsdCents >= d.minRedemptionUsdCents, {
    message: "2. kademe USD tutarı alt eşikten küçük olamaz.",
  });

export const createGiftCardRedemptionSchema = z.object({
  brandKey: z.enum(GIFT_CARD_BRAND_KEYS),
  tier: z.enum(["min", "tier2"]),
});

export const fulfillGiftCardSchema = z.object({
  redemptionId: z.string().uuid(),
  voucherCode: z.string().trim().min(4, "Dijital çek kodu en az 4 karakter olmalıdır.").max(200),
  voucherInstructions: z.string().trim().max(500).optional().default(""),
  adminNote: z.string().trim().max(300).optional().default(""),
});

export const rejectGiftCardSchema = z.object({
  redemptionId: z.string().uuid(),
  adminNote: z.string().trim().min(3, "Red nedeni belirtilmelidir.").max(300),
});

export const manualWalletEntrySchema = z.object({
  userIdentifier: z.string().trim().min(2, "E-posta veya @kullanıcı adı giriniz.").max(160),
  partnerKey: z.string().trim().max(40).optional().nullable(),
  sourceType: z.enum(["affiliate_cashback", "season_pool_payout", "admin_adjustment"]),
  grossCommissionUsd: z.coerce.number().min(0).max(100000).optional().default(0),
  userAmountUsd: z.coerce.number().positive("Tutar 0'dan büyük olmalıdır.").max(50000),
  status: z.enum(["pending", "confirmed"]),
  confirmDays: z.coerce.number().int().min(1).max(180).optional().default(30),
  descriptionTr: z.string().trim().min(2).max(240),
  descriptionEn: z.string().trim().min(2).max(240),
});

export const updateEntryStatusSchema = z.object({
  entryId: z.string().uuid(),
  status: z.enum(["pending", "confirmed", "cancelled"]),
});

export const seasonPoolDistributeSchema = z.object({
  year: z.coerce.number().int().min(2025).max(2100),
  totalPoolBudgetTry: z.coerce.number().positive().max(100000000),
});

/**
 * Sıfır-PII kriptografik tıklama takip kodu üretir (`atx_<12 hex>`).
 * Travelpayouts `sub_id` parametresine tam uyumludur.
 */
export function generateClickSubId(): string {
  return `atx_${crypto.randomBytes(6).toString("hex")}`;
}

/**
 * Net komisyon tutarı (USD cent) ve paylaşım yüzdesinden kullanıcı payını hesaplar.
 * Örn: 400 cent ($4.00) * %25 = 100 cent ($1.00).
 */
export function calculateUserRewardCents(
  grossCommissionCents: number,
  userSharePct: number
): number {
  if (!Number.isFinite(grossCommissionCents) || grossCommissionCents <= 0) return 0;
  if (!Number.isFinite(userSharePct) || userSharePct <= 0) return 0;
  const clampedPct = Math.min(Math.max(userSharePct, 0), 90);
  return Math.max(0, Math.round((grossCommissionCents * clampedPct) / 100));
}

/**
 * TL hediye çeki tutarını parametrik kur ile USD cent'e çevirir.
 */
export function tryToUsdCents(tryAmount: number, usdToTryRate: number): number {
  const safeRate = usdToTryRate > 0 ? usdToTryRate : 35;
  return Math.max(100, Math.round((tryAmount / safeRate) * 100));
}

export function formatUsdFromCents(cents: number): string {
  const dollars = (cents || 0) / 100;
  return `$${dollars.toFixed(2)}`;
}

export function formatTryFromCents(cents: number, usdToTryRate: number): string {
  const safeRate = usdToTryRate > 0 ? usdToTryRate : 35;
  const tl = Math.round(((cents || 0) / 100) * safeRate);
  return `${tl.toLocaleString("tr-TR")} TL`;
}

export function getDenominationForBrand(
  brandKey: GiftCardBrandKey,
  tier: "min" | "tier2",
  config: WalletConfigDTO
): { amountCents: number; displayValue: string; region: "TR" | "GLOBAL" } {
  const meta = GIFT_CARD_CATALOG[brandKey];
  if (meta.region === "TR") {
    const tlAmount = tier === "tier2" ? config.tier2RedemptionTry : config.minRedemptionTry;
    return {
      amountCents: tryToUsdCents(tlAmount, config.usdToTryRate),
      displayValue: `${tlAmount.toLocaleString("tr-TR")} TL`,
      region: "TR",
    };
  }

  const usdCents =
    tier === "tier2" ? config.tier2RedemptionUsdCents : config.minRedemptionUsdCents;
  const usdWhole = usdCents % 100 === 0 ? `$${usdCents / 100}` : `$${(usdCents / 100).toFixed(2)}`;
  return {
    amountCents: usdCents,
    displayValue: usdWhole,
    region: "GLOBAL",
  };
}

const DEFAULT_CONFIG: WalletConfigDTO = {
  minRedemptionTry: 250,
  tier2RedemptionTry: 500,
  minRedemptionUsdCents: 1000,
  tier2RedemptionUsdCents: 2500,
  usdToTryRate: Number(process.env.USD_TO_TRY_DISPLAY_RATE) || 35,
  enabledBrands: [...GIFT_CARD_BRAND_KEYS],
  lastSyncAt: null,
  lastSyncSummary: "",
  updatedAt: new Date().toISOString(),
};

export async function getWalletConfig(): Promise<WalletConfigDTO> {
  try {
    const [row] = await db
      .select()
      .from(rewardWalletConfig)
      .where(eq(rewardWalletConfig.id, 1))
      .limit(1);

    if (!row) {
      return DEFAULT_CONFIG;
    }

    const validBrands = Array.isArray(row.enabledBrands)
      ? row.enabledBrands.filter((b): b is GiftCardBrandKey =>
          (GIFT_CARD_BRAND_KEYS as readonly string[]).includes(b)
        )
      : [...GIFT_CARD_BRAND_KEYS];

    return {
      minRedemptionTry: row.minRedemptionTry,
      tier2RedemptionTry: row.tier2RedemptionTry,
      minRedemptionUsdCents: row.minRedemptionUsdCents,
      tier2RedemptionUsdCents: row.tier2RedemptionUsdCents,
      usdToTryRate: row.usdToTryRate,
      enabledBrands: validBrands.length > 0 ? validBrands : [...GIFT_CARD_BRAND_KEYS],
      lastSyncAt: row.lastSyncAt ? row.lastSyncAt.toISOString() : null,
      lastSyncSummary: row.lastSyncSummary || "",
      updatedAt: row.updatedAt.toISOString(),
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function getUserRewardWalletSummary(
  userId: string
): Promise<UserRewardWalletSummary> {
  const [config, entryRows, redemptionRows] = await Promise.all([
    getWalletConfig(),
    db
      .select()
      .from(rewardWalletEntries)
      .where(eq(rewardWalletEntries.userId, userId))
      .orderBy(desc(rewardWalletEntries.createdAt))
      .limit(50),
    db
      .select()
      .from(giftCardRedemptions)
      .where(eq(giftCardRedemptions.userId, userId))
      .orderBy(desc(giftCardRedemptions.createdAt))
      .limit(30),
  ]);

  // Tüm kayıtlar üzerinden kesin bakiye toplamları (limit=50'den bağımsız)
  const [entryAggRows, redemptionAggRows] = await Promise.all([
    db
      .select({
        status: rewardWalletEntries.status,
        totalCents: sql<number>`coalesce(sum(${rewardWalletEntries.amountCents}), 0)::int`,
      })
      .from(rewardWalletEntries)
      .where(eq(rewardWalletEntries.userId, userId))
      .groupBy(rewardWalletEntries.status),
    db
      .select({
        status: giftCardRedemptions.status,
        totalCents: sql<number>`coalesce(sum(${giftCardRedemptions.amountCents}), 0)::int`,
      })
      .from(giftCardRedemptions)
      .where(eq(giftCardRedemptions.userId, userId))
      .groupBy(giftCardRedemptions.status),
  ]);

  const entryTotals = new Map(entryAggRows.map((r) => [r.status, r.totalCents]));
  const redemptionTotals = new Map(redemptionAggRows.map((r) => [r.status, r.totalCents]));

  const pendingCents = entryTotals.get("pending") || 0;
  const confirmedGrossCents = entryTotals.get("confirmed") || 0;
  const cancelledCents = entryTotals.get("cancelled") || 0;
  const requestedCents = redemptionTotals.get("requested") || 0;
  const fulfilledCents = redemptionTotals.get("fulfilled") || 0;
  const availableCents = Math.max(0, confirmedGrossCents - requestedCents - fulfilledCents);

  const entries: WalletEntryDTO[] = entryRows.map((e) => {
    const pKey = e.partnerKey as PartnerKey | null;
    const partnerName = pKey && PARTNER_CATALOG[pKey] ? PARTNER_CATALOG[pKey].displayName : null;
    return {
      id: e.id,
      sourceType: e.sourceType as WalletEntryDTO["sourceType"],
      partnerKey: e.partnerKey,
      partnerName,
      amountCents: e.amountCents,
      grossCommissionCents: e.grossCommissionCents,
      userSharePct: e.userSharePct,
      currency: e.currency,
      status: e.status as WalletEntryDTO["status"],
      estimatedConfirmAt: e.estimatedConfirmAt ? e.estimatedConfirmAt.toISOString() : null,
      confirmedAt: e.confirmedAt ? e.confirmedAt.toISOString() : null,
      descriptionTr: e.descriptionTr,
      descriptionEn: e.descriptionEn,
      createdAt: e.createdAt.toISOString(),
    };
  });

  const redemptions: GiftCardRedemptionDTO[] = redemptionRows.map((r) => ({
    id: r.id,
    brandKey: (GIFT_CARD_BRAND_KEYS as readonly string[]).includes(r.brandKey)
      ? (r.brandKey as GiftCardBrandKey)
      : "migros_tr",
    region: r.region === "GLOBAL" ? "GLOBAL" : "TR",
    amountCents: r.amountCents,
    displayValue: r.displayValue,
    status: r.status as GiftCardRedemptionDTO["status"],
    voucherCode: r.status === "fulfilled" ? r.voucherCode : null,
    voucherInstructions: r.voucherInstructions,
    adminNote: r.adminNote,
    fulfilledAt: r.fulfilledAt ? r.fulfilledAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  return {
    pendingCents,
    confirmedGrossCents,
    availableCents,
    requestedCents,
    fulfilledCents,
    cancelledCents,
    config,
    entries,
    redemptions,
  };
}

/**
 * Çift harcama (double-spend) korumalı dijital hediye çeki talebi.
 * Transaction içinde `SELECT id FROM users ... FOR UPDATE` ile kullanıcı cüzdanını kilitler.
 */
export async function createGiftCardRedemptionAtomic(
  userId: string,
  brandKey: GiftCardBrandKey,
  tier: "min" | "tier2"
): Promise<{ success: boolean; redemptionId?: string; displayValue?: string; error?: string }> {
  const config = await getWalletConfig();

  if (!config.enabledBrands.includes(brandKey)) {
    return { success: false, error: "Seçilen hediye çeki markası şu anda aktif değil." };
  }

  const { amountCents, displayValue, region } = getDenominationForBrand(brandKey, tier, config);

  return db.transaction(async (tx) => {
    // 1. Kullanıcı satırını kilitle (eşzamanlı çift talebi engeller)
    await tx.execute(sql`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`);

    // 2. Güncel kullanılabilir Yeşil bakiyeyi hesapla
    const [confirmedAgg] = await tx
      .select({
        total: sql<number>`coalesce(sum(${rewardWalletEntries.amountCents}), 0)::int`,
      })
      .from(rewardWalletEntries)
      .where(
        sql`${rewardWalletEntries.userId} = ${userId} AND ${rewardWalletEntries.status} = 'confirmed'`
      );

    const [usedAgg] = await tx
      .select({
        total: sql<number>`coalesce(sum(${giftCardRedemptions.amountCents}), 0)::int`,
      })
      .from(giftCardRedemptions)
      .where(
        sql`${giftCardRedemptions.userId} = ${userId} AND ${giftCardRedemptions.status} IN ('requested', 'fulfilled')`
      );

    const availableCents = (confirmedAgg?.total || 0) - (usedAgg?.total || 0);
    if (availableCents < amountCents) {
      return {
        success: false,
        error: `Yetersiz Yeşil (kullanılabilir) bakiye. Gereken: ${formatUsdFromCents(amountCents)}, Mevcut: ${formatUsdFromCents(Math.max(0, availableCents))}.`,
      };
    }

    const [created] = await tx
      .insert(giftCardRedemptions)
      .values({
        userId,
        brandKey,
        region,
        amountCents,
        displayValue,
        status: "requested",
        fulfillmentProvider: "manual_admin",
      })
      .returning({ id: giftCardRedemptions.id });

    return {
      success: true,
      redemptionId: created.id,
      displayValue,
    };
  });
}

/**
 * Yönetici dijital hediye çeki kodunu teslim eder + kullanıcıya bildirim & e-posta gönderir.
 * Kural 11: Hediye çeki kodu ASLA konsola veya sunucu loglarına yazılmaz.
 */
export async function fulfillGiftCardRedemption(params: {
  redemptionId: string;
  adminUserId: string;
  voucherCode: string;
  voucherInstructions?: string;
  adminNote?: string;
}): Promise<{ success: boolean; error?: string }> {
  const [existing] = await db
    .select()
    .from(giftCardRedemptions)
    .where(eq(giftCardRedemptions.id, params.redemptionId))
    .limit(1);

  if (!existing) {
    return { success: false, error: "Hediye çeki talebi bulunamadı." };
  }
  if (existing.status !== "requested") {
    return { success: false, error: "Yalnızca 'Talep Alındı' durumundaki çekler teslim edilebilir." };
  }

  const now = new Date();
  await db
    .update(giftCardRedemptions)
    .set({
      status: "fulfilled",
      voucherCode: params.voucherCode,
      voucherInstructions: params.voucherInstructions || null,
      adminNote: params.adminNote || null,
      fulfilledBy: params.adminUserId,
      fulfilledAt: now,
      updatedAt: now,
    })
    .where(eq(giftCardRedemptions.id, params.redemptionId));

  // Kullanıcıya uygulama içi bildirim & e-posta (voucher_code loglanmaz)
  try {
    const [targetUser] = await db
      .select({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        preferredLanguage: users.preferredLanguage,
      })
      .from(users)
      .where(eq(users.id, existing.userId))
      .limit(1);

    const brand =
      GIFT_CARD_CATALOG[existing.brandKey as GiftCardBrandKey] || GIFT_CARD_CATALOG.migros_tr;
    const isEn = targetUser?.preferredLanguage === "en";

    await db.insert(notifications).values({
      userId: existing.userId,
      actorId: params.adminUserId,
      type: "reward_fulfilled",
      targetType: "reward",
      targetId: existing.id,
      title: isEn
        ? `🎁 Your ${brand.nameEn} (${existing.displayValue}) is ready!`
        : `🎁 ${brand.nameTr} (${existing.displayValue}) hazır!`,
      content: isEn
        ? "Open the Rewards Wallet page to view and copy your digital gift card code."
        : "Dijital hediye çeki kodunuzu görüntülemek ve kopyalamak için Ödüller & Cüzdan sayfasını açın.",
    });

    if (targetUser?.email && !targetUser.email.endsWith(".local")) {
      await sendEmail({
        to: targetUser.email,
        bccNotification: false,
        subject: isEn
          ? `AllTripX: Your ${existing.displayValue} ${brand.nameEn} is ready!`
          : `AllTripX: ${existing.displayValue} ${brand.nameTr} hazır!`,
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 16px;">
            <h2 style="margin: 0 0 12px; color: #34d399;">🎁 ${
              isEn ? "Your Digital Gift Card Is Ready!" : "Dijital Hediye Çekiniz Hazır!"
            }</h2>
            <p style="font-size: 14px; color: #cbd5e1; line-height: 1.6;">
              ${
                isEn
                  ? `Hi ${targetUser.fullName || "Traveler"}, your <b>${existing.displayValue} ${brand.nameEn}</b> request has been approved.`
                  : `Merhaba ${targetUser.fullName || "Gezgin"}, <b>${existing.displayValue} ${brand.nameTr}</b> talebiniz onaylandı.`
              }
            </p>
            <p style="font-size: 13px; color: #94a3b8; line-height: 1.6;">
              ${
                isEn
                  ? "For your security, please sign in to your AllTripX Rewards Wallet to copy your digital voucher code."
                  : "Güvenliğiniz için dijital çek kodunuzu AllTripX Ödüller & Cüzdan sayfanızdan görüntüleyip tek tıkla kopyalayabilirsiniz."
              }
            </p>
            <a href="https://alltripx.com/rewards" style="display: inline-block; margin-top: 14px; padding: 12px 20px; background: #10b981; color: #022c22; font-weight: 700; border-radius: 10px; text-decoration: none;">
              ${isEn ? "Open Rewards Wallet" : "Ödül Cüzdanımı Aç"}
            </a>
          </div>
        `,
      });
    }
  } catch {
    // Bildirim/e-posta hatası çek teslimini geri almaz
  }

  return { success: true };
}

/**
 * Yönetici hediye çeki talebini reddeder; düşülen Yeşil bakiye ledger hesabı gereği anında geri döner.
 */
export async function rejectGiftCardRedemption(params: {
  redemptionId: string;
  adminUserId: string;
  adminNote: string;
}): Promise<{ success: boolean; error?: string }> {
  const [existing] = await db
    .select()
    .from(giftCardRedemptions)
    .where(eq(giftCardRedemptions.id, params.redemptionId))
    .limit(1);

  if (!existing) {
    return { success: false, error: "Hediye çeki talebi bulunamadı." };
  }
  if (existing.status !== "requested") {
    return { success: false, error: "Yalnızca bekleyen talepler reddedilebilir." };
  }

  await db
    .update(giftCardRedemptions)
    .set({
      status: "rejected",
      adminNote: params.adminNote,
      fulfilledBy: params.adminUserId,
      updatedAt: new Date(),
    })
    .where(eq(giftCardRedemptions.id, params.redemptionId));

  return { success: true };
}

export interface SeasonPoolDistributionPreview {
  year: number;
  totalPoolBudgetTry: number;
  usdToTryRate: number;
  totalPoints: number;
  eligibleUsersCount: number;
  alreadyDistributedCount: number;
  sampleRecipients: Array<{
    userId: string;
    fullName: string;
    username: string | null;
    points: number;
    shareRatio: number;
    amountTry: number;
    amountCents: number;
  }>;
}

/**
 * Yıl sonu puan havuzu dağıtım önizlemesi (salt okunur).
 */
export async function previewSeasonPoolDistribution(
  year: number,
  totalPoolBudgetTry: number
): Promise<SeasonPoolDistributionPreview> {
  const config = await getWalletConfig();
  const rows = await db
    .select({
      userId: userPointsLedger.userId,
      totalPoints: sql<number>`coalesce(sum(${userPointsLedger.finalPoints}), 0)::int`,
    })
    .from(userPointsLedger)
    .where(eq(userPointsLedger.year, year))
    .groupBy(userPointsLedger.userId);

  const positive = rows.filter((r) => r.totalPoints > 0).sort((a, b) => b.totalPoints - a.totalPoints);
  const totalPoints = positive.reduce((acc, r) => acc + r.totalPoints, 0);

  const userIds = positive.slice(0, 15).map((r) => r.userId);
  const userRows =
    userIds.length > 0
      ? await db
          .select({ id: users.id, fullName: users.fullName, username: users.username })
          .from(users)
          .where(inArray(users.id, userIds))
      : [];
  const userMap = new Map(userRows.map((u) => [u.id, u]));

  const existingDist = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(rewardWalletEntries)
    .where(
      sql`${rewardWalletEntries.sourceType} = 'season_pool_payout' AND ${rewardWalletEntries.externalActionId} LIKE ${`season_pool:${year}:%`}`
    );

  const sampleRecipients = positive.slice(0, 15).map((r) => {
    const shareRatio = totalPoints > 0 ? r.totalPoints / totalPoints : 0;
    const amountTry = Math.round(totalPoolBudgetTry * shareRatio);
    const amountCents = Math.round((amountTry / config.usdToTryRate) * 100);
    const u = userMap.get(r.userId);
    return {
      userId: r.userId,
      fullName: u?.fullName || "Gezgin",
      username: u?.username || null,
      points: r.totalPoints,
      shareRatio,
      amountTry,
      amountCents,
    };
  });

  return {
    year,
    totalPoolBudgetTry,
    usdToTryRate: config.usdToTryRate,
    totalPoints,
    eligibleUsersCount: positive.length,
    alreadyDistributedCount: existingDist[0]?.count || 0,
    sampleRecipients,
  };
}

/**
 * Yıl sonu puan havuzunu idempotent olarak tüm hak sahiplerinin 🟢 Yeşil Cüzdanına ekler.
 */
export async function distributeSeasonPoolToGreenWallet(
  year: number,
  totalPoolBudgetTry: number
): Promise<{ success: boolean; insertedCount: number; skippedCount: number; error?: string }> {
  const config = await getWalletConfig();
  const rows = await db
    .select({
      userId: userPointsLedger.userId,
      totalPoints: sql<number>`coalesce(sum(${userPointsLedger.finalPoints}), 0)::int`,
    })
    .from(userPointsLedger)
    .where(eq(userPointsLedger.year, year))
    .groupBy(userPointsLedger.userId);

  const positive = rows.filter((r) => r.totalPoints > 0);
  const totalPoints = positive.reduce((acc, r) => acc + r.totalPoints, 0);
  if (totalPoints <= 0) {
    return {
      success: false,
      insertedCount: 0,
      skippedCount: 0,
      error: `${year} sezonu için pozitif puana sahip gezgin bulunamadı.`,
    };
  }

  let insertedCount = 0;
  let skippedCount = 0;
  const now = new Date();

  for (const r of positive) {
    const shareRatio = r.totalPoints / totalPoints;
    const amountTry = Math.round(totalPoolBudgetTry * shareRatio);
    const amountCents = Math.round((amountTry / config.usdToTryRate) * 100);
    if (amountCents < 1) {
      skippedCount++;
      continue;
    }

    const extId = `season_pool:${year}:${r.userId}`;
    const inserted = await db
      .insert(rewardWalletEntries)
      .values({
        userId: r.userId,
        sourceType: "season_pool_payout",
        partnerKey: null,
        externalActionId: extId,
        subId: null,
        grossCommissionCents: amountCents,
        userSharePct: 100,
        amountCents,
        currency: "USD",
        status: "confirmed",
        confirmedAt: now,
        descriptionTr: `${year} Sezon Sonu Puan Havuzu Payı (${r.totalPoints.toLocaleString("tr-TR")} P → ~${amountTry.toLocaleString("tr-TR")} TL)`,
        descriptionEn: `${year} Year-End Point Pool Payout (${r.totalPoints.toLocaleString("en-US")} pts)`,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: rewardWalletEntries.id });

    if (inserted.length > 0) {
      insertedCount++;
    } else {
      skippedCount++;
    }
  }

  await db
    .update(valueSharePools)
    .set({ status: "distributed", updatedAt: now })
    .where(eq(valueSharePools.year, year));

  return { success: true, insertedCount, skippedCount };
}
