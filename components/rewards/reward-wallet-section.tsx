"use client";

import React, { useState, useTransition } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Info,
  Loader2,
  Sparkles,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n/context";
import { requestGiftCardRedemptionAction } from "@/lib/actions/rewards-wallet";
import {
  formatTryFromCents,
  formatUsdFromCents,
  getDenominationForBrand,
  GIFT_CARD_CATALOG,
  type GiftCardBrandKey,
  type UserRewardWalletSummary,
} from "@/lib/rewards/wallet-shared";

interface RewardWalletOverviewCardProps {
  wallet: UserRewardWalletSummary;
  onOpenWalletTab: () => void;
}

/**
 * `/rewards` sayfasının üstünde 🟡 Sarı (Bekleyen) ve 🟢 Yeşil (Kullanılabilir)
 * bakiyeleri ve yıl sonu puan birleşimini özetleyen kompakt mobil-first kart.
 */
export function RewardWalletOverviewCard({
  wallet,
  onOpenWalletTab,
}: RewardWalletOverviewCardProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const rate = wallet.config.usdToTryRate || 35;

  const minTargetCents = isEn
    ? wallet.config.minRedemptionUsdCents
    : Math.max(100, Math.round((wallet.config.minRedemptionTry / rate) * 100));
  const progressPct = Math.min(
    100,
    minTargetCents > 0 ? Math.round((wallet.availableCents / minTargetCents) * 100) : 0
  );

  return (
    <div className="rounded-3xl bg-slate-900/85 border border-slate-800 p-4 sm:p-6 space-y-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-amber-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-white leading-tight">
              {isEn ? "AllTripX Reward & Gift Card Wallet" : "AllTripX Ödül & Hediye Çeki Cüzdanı"}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              {isEn
                ? "Travel bookings earn Yellow (pending) → Green (confirmed) balance + Year-End Point Pool payout."
                : "Onaylı seyahat ortaklarından kazanılan iadeler önce Sarı, onaylanınca Yeşil bakiyeye geçer; yıl sonu puan payın da buraya eklenir."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWalletTab}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-extrabold transition-colors cursor-pointer"
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span>{isEn ? "Redeem Gift Cards" : "Hediye Çekine Dönüştür"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* 🟡 SARI: BEKLEYEN */}
        <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/35 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400/60" />
              {isEn ? "Pending Balance (Yellow)" : "Bekleyen Hakediş (Sarı)"}
            </span>
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-amber-300 tracking-tight">
            {formatUsdFromCents(wallet.pendingCents)}
          </div>
          <div className="text-[11px] text-amber-200/80 font-medium">
            {isEn
              ? "Awaiting partner confirmation (~30–60 days)"
              : `~${formatTryFromCents(wallet.pendingCents, rate)} · Partner onayı bekleniyor (~30–60 gün)`}
          </div>
        </div>

        {/* 🟢 YEŞİL: KULLANILABİLİR */}
        <div className="rounded-2xl p-4 bg-emerald-500/10 border border-emerald-500/40 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/60" />
              {isEn ? "Available Balance (Green)" : "Kullanılabilir Bakiye (Yeşil)"}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-300 tracking-tight">
            {formatUsdFromCents(wallet.availableCents)}
          </div>
          <div className="text-[11px] text-emerald-200/80 font-medium">
            {isEn
              ? "Confirmed rewards + Year-End Point Pool"
              : `~${formatTryFromCents(wallet.availableCents, rate)} · Hemen hediye çekine çevrilebilir`}
          </div>
        </div>

        {/* 🎁 ÇEKİLEN & İLERLEME */}
        <div className="rounded-2xl p-4 bg-slate-950/75 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-300">
            <span>{isEn ? "Gift Card Goal" : "Hediye Çeki Hedefi"}</span>
            <span className="text-cyan-300 font-black">%{progressPct}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
            <span>
              {isEn
                ? `Min: $${(wallet.config.minRedemptionUsdCents / 100).toFixed(0)} Amazon`
                : `Alt eşik: ${wallet.config.minRedemptionTry} TL (${formatUsdFromCents(minTargetCents)})`}
            </span>
            <span className="text-slate-300 font-semibold">
              {isEn
                ? `Redeemed: ${formatUsdFromCents(wallet.fulfilledCents)}`
                : `Çekilen: ${formatUsdFromCents(wallet.fulfilledCents)}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RewardWalletTabPanelProps {
  wallet: UserRewardWalletSummary;
  onWalletUpdated: (next: UserRewardWalletSummary) => void;
}

/**
 * `/rewards` içinde "💳 Ödül Cüzdanı & Hediye Çekleri" sekmesi:
 * Dijital Hediye Çeki kataloğu (Migros, Trendyol, Amazon.com.tr, Amazon Global),
 * Sarı/Yeşil/İptal hareket defteri ve teslim edilen hediye çeki kodları.
 */
export function RewardWalletTabPanel({ wallet, onWalletUpdated }: RewardWalletTabPanelProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const rate = wallet.config.usdToTryRate || 35;

  const [isPending, startTransition] = useTransition();
  const [requestingKey, setRequestingKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleBrands = wallet.config.enabledBrands.filter((b) => Boolean(GIFT_CARD_CATALOG[b]));

  function handleRedeem(brandKey: GiftCardBrandKey, tier: "min" | "tier2") {
    const reqKey = `${brandKey}:${tier}`;
    setRequestingKey(reqKey);
    startTransition(async () => {
      const res = await requestGiftCardRedemptionAction({ brandKey, tier });
      setRequestingKey(null);
      if (res.success && res.wallet) {
        onWalletUpdated(res.wallet);
        toast.success(
          isEn
            ? `Gift card request (${res.displayValue}) submitted! We will notify you once the code is ready.`
            : `${res.displayValue} hediye çeki talebiniz alındı! Kodunuz hazırlandığında bildirim ve e-posta alacaksınız.`
        );
      } else {
        toast.error(res.error || (isEn ? "Could not submit request" : "Talep oluşturulamadı"));
      }
    });
  }

  function handleCopyCode(id: string, code: string) {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    toast.success(isEn ? "Gift card code copied!" : "Hediye çeki kodu kopyalandı!");
    setTimeout(() => setCopiedId(null), 2500);
  }

  return (
    <div className="space-y-6">
      {/* 1. Dijital Hediye Çeki Vitrini */}
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-emerald-400" />
              <span>
                {isEn ? "Convert Green Balance to Digital Gift Cards" : "Yeşil Bakiyeni Dijital Hediye Çekine Dönüştür"}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {isEn
                ? "Fast, cash-free digital rewards for Turkey & worldwide. Only your confirmed Green balance can be redeemed."
                : "Nakit beklemeye gerek kalmadan Türkiye ve dünya çapında geçerli dijital çekler. Yalnızca onaylı Yeşil bakiyen kullanılır."}
            </p>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-xs font-extrabold text-emerald-300">
            {isEn ? "Green Balance: " : "Yeşil Bakiye: "}
            {formatUsdFromCents(wallet.availableCents)}{" "}
            {!isEn && <span className="text-emerald-200/80">(~{formatTryFromCents(wallet.availableCents, rate)})</span>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleBrands.map((brandKey) => {
            const brand = GIFT_CARD_CATALOG[brandKey];
            const minTier = getDenominationForBrand(brandKey, "min", wallet.config);
            const tier2 = getDenominationForBrand(brandKey, "tier2", wallet.config);
            const canMin = wallet.availableCents >= minTier.amountCents;
            const canTier2 = wallet.availableCents >= tier2.amountCents;

            return (
              <div
                key={brandKey}
                className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-r border text-xs font-extrabold ${brand.accentClass}`}
                    >
                      <Gift className="w-3.5 h-3.5 shrink-0" />
                      <span>{isEn ? brand.nameEn : brand.nameTr}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-300">
                      {brand.region === "TR" ? "🇹🇷 Türkiye (TRY)" : "🌍 Global (USD)"}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-200">
                    {isEn ? brand.taglineEn : brand.taglineTr}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {isEn ? brand.usageNoteEn : brand.usageNoteTr}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    disabled={!canMin || isPending}
                    onClick={() => handleRedeem(brandKey, "min")}
                    className={`flex-1 min-w-[130px] min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                      canMin
                        ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer shadow-md shadow-emerald-500/20"
                        : "bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed"
                    }`}
                  >
                    {requestingKey === `${brandKey}:min` && isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {minTier.displayValue} ({formatUsdFromCents(minTier.amountCents)})
                    </span>
                  </button>

                  {tier2.amountCents > minTier.amountCents && (
                    <button
                      type="button"
                      disabled={!canTier2 || isPending}
                      onClick={() => handleRedeem(brandKey, "tier2")}
                      className={`flex-1 min-w-[130px] min-h-[44px] px-3 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                        canTier2
                          ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer shadow-md shadow-cyan-500/20"
                          : "bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed"
                      }`}
                    >
                      {requestingKey === `${brandKey}:tier2` && isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Gift className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {tier2.displayValue} ({formatUsdFromCents(tier2.amountCents)})
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Şeffaf Çalışma Kuralları & Reklam Engelleyici Notu */}
        <div className="rounded-2xl bg-slate-950/70 border border-slate-800/90 p-3.5 flex items-start gap-2.5 text-[11px] text-slate-400 leading-relaxed">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p>
              {isEn
                ? "Reward sharing is active only on approved partners (Yesim eSIM, Airalo eSIM, Aviasales Flights, GetRentacar, AirHelp). For tracking to succeed, stay signed in to AllTripX, disable ad-blockers, and complete your booking in the opened browser tab."
                : "Hediye çeki iadesi yalnızca onaylı 5 seyahat ortağımızda (Yesim eSIM, Airalo eSIM, Aviasales Uçak Bileti, GetRentacar Araç, AirHelp Rötar) geçerlidir. Takibin sorunsuz çalışması için AllTripX'te oturumunuz açık olsun, reklam engelleyiciyi kapatın ve işlemi açılan tarayıcı sekmesinde tamamlayın."}
            </p>
            <p className="text-slate-500">
              {isEn
                ? "Apple Inc., Google LLC, Migros, Trendyol, and Amazon are not sponsors of AllTripX loyalty rewards."
                : "Apple Inc., Google LLC, Migros, Trendyol ve Amazon bu sadakat ödül programının sponsoru değildir."}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Hediye Çeki Taleplerim & Teslim Edilen Kodlar */}
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{isEn ? "My Gift Card Requests & Codes" : "Hediye Çeki Taleplerim & Dijital Kodlarım"}</span>
        </h3>

        {wallet.redemptions.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            {isEn
              ? "You haven't requested a gift card yet. Once your Green balance reaches the minimum threshold, request it above."
              : "Henüz bir hediye çeki talebin yok. Yeşil bakiyen alt eşiğe ulaştığında yukarıdan tek tıkla talep edebilirsin."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {wallet.redemptions.map((r) => {
              const brand = GIFT_CARD_CATALOG[r.brandKey];
              return (
                <div
                  key={r.id}
                  className="rounded-2xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-sm font-extrabold text-white">
                        {isEn ? brand.nameEn : brand.nameTr} ·{" "}
                        <span className="text-emerald-300">{r.displayValue}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(r.createdAt).toLocaleDateString(isEn ? "en-US" : "tr-TR")} ·{" "}
                        {formatUsdFromCents(r.amountCents)}
                      </div>
                    </div>

                    {r.status === "fulfilled" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isEn ? "Delivered" : "Teslim Edildi"}
                      </span>
                    )}
                    {r.status === "requested" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold">
                        <Clock className="w-3.5 h-3.5" />
                        {isEn ? "Preparing" : "Hazırlanıyor"}
                      </span>
                    )}
                    {r.status === "rejected" && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 text-[11px] font-bold">
                        <XCircle className="w-3.5 h-3.5" />
                        {isEn ? "Refunded to Green Balance" : "Reddedildi (Bakiye İade)"}
                      </span>
                    )}
                  </div>

                  {r.status === "fulfilled" && r.voucherCode && (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                          {isEn ? "Digital Voucher Code" : "Dijital Hediye Çeki Kodu"}
                        </div>
                        <div className="font-mono text-sm font-black text-white break-all">
                          {r.voucherCode}
                        </div>
                        {r.voucherInstructions && (
                          <div className="text-[11px] text-emerald-200/80">{r.voucherInstructions}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(r.id, r.voucherCode!)}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        {copiedId === r.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedId === r.id ? (isEn ? "Copied" : "Kopyalandı") : (isEn ? "Copy Code" : "Kodu Kopyala")}</span>
                      </button>
                    </div>
                  )}

                  {r.status === "rejected" && r.adminNote && (
                    <div className="text-[11px] text-rose-300/90 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{r.adminNote}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Sarı / Yeşil Ödül Hareket Geçmişi */}
      <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black text-white flex items-center gap-2">
          <Wallet className="w-4 h-4 text-amber-400" />
          <span>{isEn ? "Reward Wallet Activity (Yellow → Green)" : "Ödül Cüzdanı Hareketleri (Sarı → Yeşil)"}</span>
        </h3>

        {wallet.entries.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            {isEn
              ? "No travel reward entries yet. Book flights, eSIM, or car rental through AllTripX while signed in to earn Yellow → Green balance."
              : "Henüz seyahat iadesi kaydın yok. Oturumun açıkken AllTripX üzerinden eSIM, uçak bileti veya araç kiraladığında iaden önce Sarı, onaylanınca Yeşil olarak burada görünür."}
          </p>
        ) : (
          <div className="space-y-2">
            {wallet.entries.map((entry) => {
              const isYellow = entry.status === "pending";
              const isGreen = entry.status === "confirmed";
              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-3 ${
                    isGreen
                      ? "bg-emerald-500/5 border-emerald-500/30"
                      : isYellow
                        ? "bg-amber-500/5 border-amber-500/30"
                        : "bg-slate-950/60 border-slate-800 opacity-75"
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${
                          isGreen
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
                            : isYellow
                              ? "bg-amber-500/15 text-amber-300 border-amber-500/35"
                              : "bg-rose-500/15 text-rose-300 border-rose-500/35"
                        }`}
                      >
                        {isGreen
                          ? isEn
                            ? "🟢 Confirmed"
                            : "🟢 Yeşil (Onaylı)"
                          : isYellow
                            ? isEn
                              ? "🟡 Pending"
                              : "🟡 Sarı (Beklemede)"
                            : isEn
                              ? "🔴 Cancelled"
                              : "🔴 İptal"}
                      </span>
                      <span className="text-xs font-bold text-white">
                        {isEn ? entry.descriptionEn || entry.descriptionTr : entry.descriptionTr}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {new Date(entry.createdAt).toLocaleDateString(isEn ? "en-US" : "tr-TR")}
                      {isYellow && entry.estimatedConfirmAt && (
                        <>
                          {" · "}
                          {isEn ? "Est. confirmation: " : "Tahmini onay: "}
                          {new Date(entry.estimatedConfirmAt).toLocaleDateString(isEn ? "en-US" : "tr-TR")}
                        </>
                      )}
                      {isGreen && entry.confirmedAt && (
                        <>
                          {" · "}
                          {isEn ? "Confirmed: " : "Onaylandı: "}
                          {new Date(entry.confirmedAt).toLocaleDateString(isEn ? "en-US" : "tr-TR")}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-base font-black ${
                        isGreen
                          ? "text-emerald-300"
                          : isYellow
                            ? "text-amber-300"
                            : "text-slate-500 line-through"
                      }`}
                    >
                      +{formatUsdFromCents(entry.amountCents)}
                    </div>
                    {!isEn && (
                      <div className="text-[10px] text-slate-400">
                        ~{formatTryFromCents(entry.amountCents, rate)}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
