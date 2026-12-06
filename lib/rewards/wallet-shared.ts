import { z } from "zod";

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
  pendingCents: number;
  confirmedGrossCents: number;
  availableCents: number;
  requestedCents: number;
  fulfilledCents: number;
  cancelledCents: number;
  config: WalletConfigDTO;
  entries: WalletEntryDTO[];
  redemptions: GiftCardRedemptionDTO[];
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

export function calculateUserRewardCents(
  grossCommissionCents: number,
  userSharePct: number
): number {
  if (!Number.isFinite(grossCommissionCents) || grossCommissionCents <= 0) return 0;
  if (!Number.isFinite(userSharePct) || userSharePct <= 0) return 0;
  const clampedPct = Math.min(Math.max(userSharePct, 0), 90);
  return Math.max(0, Math.round((grossCommissionCents * clampedPct) / 100));
}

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

