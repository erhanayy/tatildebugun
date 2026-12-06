import { eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  affiliateClicks,
  notifications,
  partnerSettings,
  rewardSyncLogs,
  rewardWalletConfig,
  rewardWalletEntries,
} from "@/lib/db/schema";
import { PARTNER_CATALOG, type PartnerKey } from "@/lib/partners/affiliate";
import { calculateUserRewardCents } from "@/lib/rewards/wallet";

export interface TravelpayoutsNormalizedAction {
  actionId: string;
  subId: string;
  state: "processing" | "paid" | "cancelled";
  grossCommissionCents: number;
  createdAt: Date;
}

export interface TravelpayoutsSyncResult {
  success: boolean;
  fetchedCount: number;
  matchedCount: number;
  createdPendingCount: number;
  promotedToGreenCount: number;
  cancelledCount: number;
  skippedNonCashbackCount: number;
  message: string;
}

function normalizeActionState(raw: unknown): "processing" | "paid" | "cancelled" | null {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (s === "paid" || s === "confirmed" || s === "approved") return "paid";
  if (s === "processing" || s === "pending" || s === "new" || s === "created") return "processing";
  if (s === "cancelled" || s === "canceled" || s === "declined" || s === "rejected")
    return "cancelled";
  return null;
}

/**
 * Travelpayouts Statistics API v1 (`execute_query`) üzerinden son 120 günlük
 * `sub_id` içeren işlemleri çeker; yanıt vermezse Finance v2 yedeğine düşer.
 * Kural 11: API token hiçbir zaman loglara yazılmaz.
 */
async function fetchTravelpayoutsActions(token: string): Promise<TravelpayoutsNormalizedAction[]> {
  const fromDate = new Date(Date.now() - 120 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const untilDate = new Date().toISOString().slice(0, 10);

  // 1. Birincil: Statistics v1 execute_query
  try {
    const res = await fetch("https://api.travelpayouts.com/statistics/v1/execute_query", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Access-Token": token,
      },
      body: JSON.stringify({
        currency: "usd",
        filters: [
          { field: "date", op: "ge", value: fromDate },
          { field: "date", op: "le", value: untilDate },
        ],
        fields: [
          "action_id",
          "sub_id",
          "state",
          "paid_profit_usd",
          "processing_profit_usd",
          "created_at",
        ],
        limit: 500,
      }),
      cache: "no-store",
    });

    if (res.ok) {
      const payload = (await res.json()) as {
        results?: Array<Record<string, unknown>>;
        data?: Array<Record<string, unknown>>;
      };
      const rows = Array.isArray(payload.results)
        ? payload.results
        : Array.isArray(payload.data)
          ? payload.data
          : [];

      const parsed: TravelpayoutsNormalizedAction[] = [];
      for (const row of rows) {
        const subId = typeof row.sub_id === "string" ? row.sub_id.trim() : "";
        const actionId = row.action_id ? String(row.action_id).trim() : "";
        const state = normalizeActionState(row.state);
        if (!subId.startsWith("atx_") || !actionId || !state) continue;

        const paidUsd = Number(row.paid_profit_usd ?? 0) || 0;
        const processingUsd = Number(row.processing_profit_usd ?? 0) || 0;
        const profitUsd = state === "paid" ? paidUsd || processingUsd : processingUsd || paidUsd;
        const grossCommissionCents = Math.max(0, Math.round(profitUsd * 100));

        const rawCreated = row.created_at ? new Date(String(row.created_at)) : new Date();
        parsed.push({
          actionId,
          subId,
          state,
          grossCommissionCents,
          createdAt: Number.isNaN(rawCreated.getTime()) ? new Date() : rawCreated,
        });
      }
      return parsed;
    }
  } catch {
    // Finance v2 yedeğine düş
  }

  // 2. Yedek: Finance v2 get_user_actions_affecting_balance
  const url = new URL("https://api.travelpayouts.com/finance/v2/get_user_actions_affecting_balance");
  url.searchParams.set("currency", "usd");
  url.searchParams.set("from", fromDate);
  url.searchParams.set("until", untilDate);
  url.searchParams.set("limit", "300");

  const fallbackRes = await fetch(url.toString(), {
    method: "GET",
    headers: { "X-Access-Token": token },
    cache: "no-store",
  });

  if (!fallbackRes.ok) {
    throw new Error(`Travelpayouts API yanıt vermedi (HTTP ${fallbackRes.status}).`);
  }

  const fallbackData = (await fallbackRes.json()) as
    | Array<Record<string, unknown>>
    | { actions?: Array<Record<string, unknown>> };
  const list = Array.isArray(fallbackData)
    ? fallbackData
    : Array.isArray(fallbackData.actions)
      ? fallbackData.actions
      : [];

  const actions: TravelpayoutsNormalizedAction[] = [];
  for (const item of list) {
    const subId = typeof item.sub_id === "string" ? item.sub_id.trim() : "";
    const actionId = item.action_id ? String(item.action_id).trim() : "";
    const state = normalizeActionState(item.action_state ?? item.state);
    if (!subId.startsWith("atx_") || !actionId || !state) continue;

    const profitUsd = Number(item.profit ?? item.amount ?? 0) || 0;
    const rawCreated = item.created_at ? new Date(String(item.created_at)) : new Date();
    actions.push({
      actionId,
      subId,
      state,
      grossCommissionCents: Math.max(0, Math.round(profitUsd * 100)),
      createdAt: Number.isNaN(rawCreated.getTime()) ? new Date() : rawCreated,
    });
  }

  return actions;
}

/**
 * Verilen normalize edilmiş Travelpayouts işlem listesini (canlı API veya test verisi)
 * idempotent şekilde 🟡 Sarı (`pending`) -> 🟢 Yeşil (`confirmed`) -> 🔴 İptal (`cancelled`)
 * olarak `reward_wallet_entries` defterine işler.
 */
export async function applyTravelpayoutsActionsToWallet(
  actions: TravelpayoutsNormalizedAction[]
): Promise<TravelpayoutsSyncResult> {
  if (actions.length === 0) {
    return {
      success: true,
      fetchedCount: 0,
      matchedCount: 0,
      createdPendingCount: 0,
      promotedToGreenCount: 0,
      cancelledCount: 0,
      skippedNonCashbackCount: 0,
      message: "Yeni veya güncellenen sub_id eşleşmeli işlem bulunamadı.",
    };
  }

  const subIds = Array.from(new Set(actions.map((a) => a.subId)));
  const [clickRows, partnerRows] = await Promise.all([
    db
      .select({
        subId: affiliateClicks.subId,
        userId: affiliateClicks.userId,
        partnerKey: affiliateClicks.partnerKey,
        cityName: affiliateClicks.cityName,
      })
      .from(affiliateClicks)
      .where(inArray(affiliateClicks.subId, subIds)),
    db.select().from(partnerSettings),
  ]);

  const clickMap = new Map(
    clickRows
      .filter((c): c is typeof c & { subId: string } => Boolean(c.subId))
      .map((c) => [c.subId, c])
  );
  const partnerMap = new Map(partnerRows.map((p) => [p.partnerKey, p]));

  let matchedCount = 0;
  let createdPendingCount = 0;
  let promotedToGreenCount = 0;
  let cancelledCount = 0;
  let skippedNonCashbackCount = 0;

  const now = new Date();

  for (const action of actions) {
    const click = clickMap.get(action.subId);
    if (!click || !click.userId) continue;

    const partner = partnerMap.get(click.partnerKey);
    if (!partner || !partner.cashbackEnabled) {
      skippedNonCashbackCount++;
      continue;
    }

    matchedCount++;
    const mappedStatus: "pending" | "confirmed" | "cancelled" =
      action.state === "paid"
        ? "confirmed"
        : action.state === "cancelled"
          ? "cancelled"
          : "pending";

    const userAmountCents = calculateUserRewardCents(
      action.grossCommissionCents,
      partner.userSharePct
    );
    if (userAmountCents <= 0 && mappedStatus !== "cancelled") continue;

    const pKey = click.partnerKey as PartnerKey;
    const pName = PARTNER_CATALOG[pKey]?.displayName || partner.displayName || click.partnerKey;
    const citySuffix = click.cityName ? ` · ${click.cityName}` : "";
    const estimatedConfirmAt = new Date(
      action.createdAt.getTime() + (partner.confirmDays || 45) * 24 * 60 * 60 * 1000
    );

    const [existing] = await db
      .select()
      .from(rewardWalletEntries)
      .where(eq(rewardWalletEntries.externalActionId, action.actionId))
      .limit(1);

    if (!existing) {
      await db.insert(rewardWalletEntries).values({
        userId: click.userId,
        sourceType: "affiliate_cashback",
        partnerKey: click.partnerKey,
        externalActionId: action.actionId,
        subId: action.subId,
        grossCommissionCents: action.grossCommissionCents,
        userSharePct: partner.userSharePct,
        amountCents: userAmountCents,
        currency: "USD",
        status: mappedStatus,
        estimatedConfirmAt,
        confirmedAt: mappedStatus === "confirmed" ? now : null,
        descriptionTr: `${pName}${citySuffix} Seyahat İadesi (%${partner.userSharePct} pay)`,
        descriptionEn: `${pName}${citySuffix} Travel Reward (${partner.userSharePct}% share)`,
        createdAt: action.createdAt,
        updatedAt: now,
      });

      if (mappedStatus === "pending") createdPendingCount++;
      else if (mappedStatus === "confirmed") promotedToGreenCount++;
      else if (mappedStatus === "cancelled") cancelledCount++;
    } else if (existing.status !== mappedStatus) {
      await db
        .update(rewardWalletEntries)
        .set({
          status: mappedStatus,
          grossCommissionCents:
            action.grossCommissionCents > 0
              ? action.grossCommissionCents
              : existing.grossCommissionCents,
          amountCents: userAmountCents > 0 ? userAmountCents : existing.amountCents,
          confirmedAt: mappedStatus === "confirmed" ? now : existing.confirmedAt,
          updatedAt: now,
        })
        .where(eq(rewardWalletEntries.id, existing.id));

      if (mappedStatus === "confirmed") {
        promotedToGreenCount++;
        try {
          await db.insert(notifications).values({
            userId: click.userId,
            actorId: click.userId,
            type: "reward_confirmed",
            targetType: "reward",
            targetId: existing.id,
            title: `🟢 ${pName} ödülün Yeşil bakiyeye geçti!`,
            content: `+$${(userAmountCents / 100).toFixed(2)} tutarındaki seyahat iaden onaylandı. Ödüller & Cüzdan sayfasından hediye çekine dönüştürebilirsin.`,
          });
        } catch {
          // Bildirim hatası senkronizasyonu kesmez
        }
      } else if (mappedStatus === "cancelled") {
        cancelledCount++;
      }
    }
  }

  return {
    success: true,
    fetchedCount: actions.length,
    matchedCount,
    createdPendingCount,
    promotedToGreenCount,
    cancelledCount,
    skippedNonCashbackCount,
    message: `Senkron tamamlandı: ${matchedCount} eşleşen (${createdPendingCount} 🟡 Sarı, ${promotedToGreenCount} 🟢 Yeşil, ${cancelledCount} 🔴 İptal).`,
  };
}

/**
 * Canlı Travelpayouts API'sini okuyup cüzdan defterini günceller,
 * son senkron özetini ve kalıcı senkronizasyon logunu (`reward_sync_logs`) DB'ye yazar.
 */
export async function syncTravelpayoutsRewards(
  triggerSource: "manual_admin" | "cron" = "manual_admin"
): Promise<TravelpayoutsSyncResult> {
  const token = process.env.TRAVELPAYOUTS_API_TOKEN?.trim() || "";
  if (!token) {
    const missingResult: TravelpayoutsSyncResult = {
      success: false,
      fetchedCount: 0,
      matchedCount: 0,
      createdPendingCount: 0,
      promotedToGreenCount: 0,
      cancelledCount: 0,
      skippedNonCashbackCount: 0,
      message:
        "TRAVELPAYOUTS_API_TOKEN çevre değişkeni tanımlı değil. Travelpayouts Profile → API Token bölümünden anahtarı ekleyiniz.",
    };
    try {
      await db.insert(rewardSyncLogs).values({
        triggerSource,
        success: false,
        message: missingResult.message,
      });
    } catch {
      // ignore log failure
    }
    return missingResult;
  }

  try {
    const actions = await fetchTravelpayoutsActions(token);
    const result = await applyTravelpayoutsActionsToWallet(actions);

    await Promise.all([
      db
        .update(rewardWalletConfig)
        .set({
          lastSyncAt: new Date(),
          lastSyncSummary: result.message,
          updatedAt: new Date(),
        })
        .where(eq(rewardWalletConfig.id, 1)),
      db.insert(rewardSyncLogs).values({
        triggerSource,
        success: result.success,
        fetchedCount: result.fetchedCount,
        matchedCount: result.matchedCount,
        createdPendingCount: result.createdPendingCount,
        promotedToGreenCount: result.promotedToGreenCount,
        cancelledCount: result.cancelledCount,
        skippedNonCashbackCount: result.skippedNonCashbackCount,
        message: result.message,
      }),
    ]);

    return result;
  } catch (err) {
    const errMsg =
      err instanceof Error ? err.message : "Travelpayouts API senkronizasyonu sırasında hata oluştu.";
    try {
      await db.insert(rewardSyncLogs).values({
        triggerSource,
        success: false,
        message: errMsg,
      });
    } catch {
      // ignore
    }
    return {
      success: false,
      fetchedCount: 0,
      matchedCount: 0,
      createdPendingCount: 0,
      promotedToGreenCount: 0,
      cancelledCount: 0,
      skippedNonCashbackCount: 0,
      message: errMsg,
    };
  }
}

