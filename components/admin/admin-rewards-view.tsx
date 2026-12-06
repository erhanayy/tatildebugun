"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  FlaskConical,
  Gift,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Trophy,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  createManualWalletEntryAction,
  deleteManualWalletEntryAction,
  distributeSeasonPoolPayoutAction,
  fulfillGiftCardRedemptionAction,
  previewSeasonPoolPayoutAction,
  rejectGiftCardRedemptionAction,
  triggerTravelpayoutsSyncAction,
  updateWalletConfigAction,
  updateWalletEntryStatusAction,
  type AdminRewardsOverview,
} from "@/lib/actions/rewards-wallet";
import {
  formatTryFromCents,
  formatUsdFromCents,
  GIFT_CARD_BRAND_KEYS,
  GIFT_CARD_CATALOG,
  type GiftCardBrandKey,
  type SeasonPoolDistributionPreview,
} from "@/lib/rewards/wallet-shared";
import { PARTNER_CATALOG, PARTNER_KEYS, type PartnerKey } from "@/lib/partners/affiliate";

type AdminRewardsTab = "queue" | "sync" | "params" | "pool" | "manual";

interface AdminRewardsViewProps {
  initialData: AdminRewardsOverview;
}

export function AdminRewardsView({ initialData }: AdminRewardsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [activeTab, setActiveTab] = useState<AdminRewardsTab>("queue");

  // Sekme 1: Hediye Çeki Kuyruğu Filtre & Kod Girişi
  const [redemptionFilter, setRedemptionFilter] = useState<
    "all" | "requested" | "fulfilled" | "rejected"
  >("all");
  const [voucherInputs, setVoucherInputs] = useState<
    Record<string, { code: string; instructions: string; note: string }>
  >({});
  const [busyRedemptionId, setBusyRedemptionId] = useState<string | null>(null);

  // Sekme 2: Senkronizasyon & Hareket Filtresi
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string>(initialData.config.lastSyncSummary || "");
  const [entryFilter, setEntryFilter] = useState<"all" | "pending" | "confirmed" | "cancelled">(
    "all"
  );

  // Sekme 3: Parametreler State
  const [minTry, setMinTry] = useState<number>(initialData.config.minRedemptionTry);
  const [tier2Try, setTier2Try] = useState<number>(initialData.config.tier2RedemptionTry);
  const [minUsd, setMinUsd] = useState<number>(initialData.config.minRedemptionUsdCents / 100);
  const [tier2Usd, setTier2Usd] = useState<number>(
    initialData.config.tier2RedemptionUsdCents / 100
  );
  const [usdToTryRate, setUsdToTryRate] = useState<number>(initialData.config.usdToTryRate);
  const [enabledBrands, setEnabledBrands] = useState<GiftCardBrandKey[]>(
    initialData.config.enabledBrands
  );
  const [savingConfig, setSavingConfig] = useState(false);

  // Sekme 4: Yıl Sonu Puan Havuzu State
  const [poolYear, setPoolYear] = useState<number>(new Date().getFullYear());
  const [poolBudgetTry, setPoolBudgetTry] = useState<number>(100000);
  const [poolPreview, setPoolPreview] = useState<SeasonPoolDistributionPreview | null>(null);
  const [poolBusy, setPoolBusy] = useState(false);

  // Sekme 5: Manuel İşlem (Test & Düzeltme) State
  const [manualUser, setManualUser] = useState("");
  const [manualPartner, setManualPartner] = useState("yesim");
  const [manualSource, setManualSource] = useState<
    "affiliate_cashback" | "season_pool_payout" | "admin_adjustment"
  >("affiliate_cashback");
  const [manualGrossUsd, setManualGrossUsd] = useState("4.00");
  const [manualUserUsd, setManualUserUsd] = useState("1.00");
  const [manualStatus, setManualStatus] = useState<"pending" | "confirmed">("pending");
  const [manualConfirmDays, setManualConfirmDays] = useState("30");
  const [manualDescTr, setManualDescTr] = useState("Yesim eSIM Seyahat İadesi (%25 pay)");
  const [manualDescEn, setManualDescEn] = useState("Yesim eSIM Travel Reward (25% share)");
  const [addingManual, setAddingManual] = useState(false);

  const rate = usdToTryRate || 35;

  const filteredRedemptions =
    redemptionFilter === "all"
      ? initialData.redemptions
      : initialData.redemptions.filter((r) => r.status === redemptionFilter);

  const filteredEntries =
    entryFilter === "all"
      ? initialData.recentEntries
      : initialData.recentEntries.filter((e) => e.status === entryFilter);

  const manualEntries = initialData.recentEntries.filter((e) => !e.externalActionId);

  function toggleBrand(brand: GiftCardBrandKey) {
    setEnabledBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  }

  function handleSaveConfig() {
    setSavingConfig(true);
    startTransition(async () => {
      const res = await updateWalletConfigAction({
        minRedemptionTry: Math.round(minTry),
        tier2RedemptionTry: Math.round(tier2Try),
        minRedemptionUsdCents: Math.round(minUsd * 100),
        tier2RedemptionUsdCents: Math.round(tier2Usd * 100),
        usdToTryRate,
        enabledBrands,
      });
      setSavingConfig(false);
      if (res.success) {
        toast.success("Ödül cüzdanı & hediye çeki parametreleri kaydedildi!");
        router.refresh();
      } else {
        toast.error(res.error || "Parametreler kaydedilemedi");
      }
    });
  }

  function handleSyncTravelpayouts() {
    setSyncing(true);
    startTransition(async () => {
      const res = await triggerTravelpayoutsSyncAction();
      setSyncing(false);
      setSyncMessage(res.message);
      if (res.success) {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
      router.refresh();
    });
  }

  function handleFulfill(redemptionId: string) {
    const form = voucherInputs[redemptionId] || { code: "", instructions: "", note: "" };
    if (!form.code.trim()) {
      toast.error("Lütfen dijital hediye çeki kodunu giriniz.");
      return;
    }
    setBusyRedemptionId(redemptionId);
    startTransition(async () => {
      const res = await fulfillGiftCardRedemptionAction({
        redemptionId,
        voucherCode: form.code.trim(),
        voucherInstructions: form.instructions.trim(),
        adminNote: form.note.trim(),
      });
      setBusyRedemptionId(null);
      if (res.success) {
        toast.success("Hediye çeki kodu teslim edildi ve kullanıcı bilgilendirildi!");
        router.refresh();
      } else {
        toast.error(res.error || "Teslim edilemedi");
      }
    });
  }

  function handleReject(redemptionId: string) {
    const form = voucherInputs[redemptionId] || { code: "", instructions: "", note: "" };
    const reason = form.note.trim() || "Stok / doğrulama nedeniyle iptal edilip bakiye iade edildi.";
    setBusyRedemptionId(redemptionId);
    startTransition(async () => {
      const res = await rejectGiftCardRedemptionAction({
        redemptionId,
        adminNote: reason,
      });
      setBusyRedemptionId(null);
      if (res.success) {
        toast.success("Talep reddedildi; tutar kullanıcının Yeşil bakiyesine iade edildi.");
        router.refresh();
      } else {
        toast.error(res.error || "Reddedilemedi");
      }
    });
  }

  function handleAddManualEntry(e: React.FormEvent) {
    e.preventDefault();
    setAddingManual(true);
    startTransition(async () => {
      const res = await createManualWalletEntryAction({
        userIdentifier: manualUser,
        partnerKey: manualSource === "affiliate_cashback" ? manualPartner : null,
        sourceType: manualSource,
        grossCommissionUsd: Number(manualGrossUsd) || 0,
        userAmountUsd: Number(manualUserUsd) || 0,
        status: manualStatus,
        confirmDays: Number(manualConfirmDays) || 30,
        descriptionTr: manualDescTr,
        descriptionEn: manualDescEn,
      });
      setAddingManual(false);
      if (res.success) {
        toast.success("Manuel cüzdan kaydı eklendi!");
        setManualUser("");
        router.refresh();
      } else {
        toast.error(res.error || "Eklenemedi");
      }
    });
  }

  function handleChangeEntryStatus(entryId: string, status: "pending" | "confirmed" | "cancelled") {
    startTransition(async () => {
      const res = await updateWalletEntryStatusAction({ entryId, status });
      if (res.success) {
        toast.success(
          status === "confirmed"
            ? "Kayıt 🟢 Yeşil (Onaylı) bakiyeye geçirildi!"
            : status === "cancelled"
              ? "Kayıt 🔴 İptal edildi."
              : "Kayıt 🟡 Sarı durumuna alındı."
        );
        router.refresh();
      } else {
        toast.error(res.error || "Güncellenemedi");
      }
    });
  }

  function handleDeleteManualEntry(entryId: string) {
    if (!window.confirm("Bu manuel/test cüzdan kaydını kalıcı olarak silmek istiyor musunuz?")) {
      return;
    }
    startTransition(async () => {
      const res = await deleteManualWalletEntryAction({ entryId });
      if (res.success) {
        toast.success("Manuel test kaydı silindi.");
        router.refresh();
      } else {
        toast.error(res.error || "Silinemedi");
      }
    });
  }

  function handlePreviewPool() {
    setPoolBusy(true);
    startTransition(async () => {
      const res = await previewSeasonPoolPayoutAction({
        year: poolYear,
        totalPoolBudgetTry: poolBudgetTry,
      });
      setPoolBusy(false);
      if (res.success && res.preview) {
        setPoolPreview(res.preview);
      } else {
        toast.error(res.error || "Önizleme hesaplanamadı");
      }
    });
  }

  function handleDistributePool() {
    if (
      !window.confirm(
        `${poolYear} sezonu için toplam ${poolBudgetTry.toLocaleString("tr-TR")} TL havuzunu tüm hak sahiplerinin 🟢 Yeşil Cüzdanına eklemek istediğinize emin misiniz?`
      )
    ) {
      return;
    }
    setPoolBusy(true);
    startTransition(async () => {
      const res = await distributeSeasonPoolPayoutAction({
        year: poolYear,
        totalPoolBudgetTry: poolBudgetTry,
      });
      setPoolBusy(false);
      if (res.success) {
        toast.success(
          `Dağıtım tamamlandı: ${res.insertedCount} gezginin Yeşil cüzdanına eklendi (${res.skippedCount} atlandı).`
        );
        setPoolPreview(null);
        router.refresh();
      } else {
        toast.error(res.error || "Dağıtım başarısız");
      }
    });
  }

  const tabs: Array<{
    id: AdminRewardsTab;
    label: string;
    icon: typeof Gift;
    badge?: number;
    badgeClass?: string;
  }> = [
    {
      id: "queue",
      label: "Hediye Çeki Kuyruğu",
      icon: Gift,
      badge: initialData.totals.requestedRedemptionsCount,
      badgeClass:
        initialData.totals.requestedRedemptionsCount > 0
          ? "bg-amber-400 text-slate-950"
          : "bg-slate-800 text-slate-400",
    },
    {
      id: "sync",
      label: "Senkronizasyon & İzleme",
      icon: RefreshCw,
      badge: initialData.recentSubIdClicks.length,
      badgeClass: "bg-cyan-500/20 text-cyan-300",
    },
    {
      id: "params",
      label: "Parametreler",
      icon: Settings2,
    },
    {
      id: "pool",
      label: "Yıl Sonu Puan Havuzu",
      icon: Trophy,
    },
    {
      id: "manual",
      label: "Manuel İşlem (Test)",
      icon: FlaskConical,
      badge: manualEntries.length > 0 ? manualEntries.length : undefined,
      badgeClass: "bg-slate-800 text-slate-300",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Yönetici Merkezine Dön</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Ödül Cüzdanı & Hediye Çeki Merkezi
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Otomatik Travelpayouts 🟡 Sarı → 🟢 Yeşil senkronizasyonu, hediye çeki teslimatı, parametreler ve sezon havuzu yönetimi.
          </p>
        </div>

        <Link
          href="/admin/partners"
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-xs font-bold transition-colors"
        >
          <Coins className="w-4 h-4" />
          <span>Partner Oranları</span>
        </Link>
      </div>

      {/* Kompakt KPI Özeti */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-0.5">
          <div className="flex items-center justify-between text-[11px] text-amber-300 font-bold">
            <span>🟡 Sarı (Bekleyen)</span>
            <Clock className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-300">
            {formatUsdFromCents(initialData.totals.pendingCents)}
          </div>
          <div className="text-[11px] text-amber-200/75">
            ~{formatTryFromCents(initialData.totals.pendingCents, rate)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 space-y-0.5">
          <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
            <span>🟢 Yeşil (Onaylı)</span>
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-300">
            {formatUsdFromCents(initialData.totals.confirmedCents)}
          </div>
          <div className="text-[11px] text-emerald-200/75">
            ~{formatTryFromCents(initialData.totals.confirmedCents, rate)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-0.5">
          <div className="flex items-center justify-between text-[11px] text-cyan-300 font-bold">
            <span>⏳ Bekleyen Çek</span>
            <Gift className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">
            {initialData.totals.requestedRedemptionsCount}
          </div>
          <div className="text-[11px] text-slate-400">
            {formatUsdFromCents(initialData.totals.requestedRedemptionsCents)}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-0.5">
          <div className="flex items-center justify-between text-[11px] text-purple-300 font-bold">
            <span>🎁 Teslim Edilen</span>
            <Wallet className="w-3.5 h-3.5 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-purple-300">
            {formatUsdFromCents(initialData.totals.fulfilledRedemptionsCents)}
          </div>
          <div className="text-[11px] text-slate-400">
            ~{formatTryFromCents(initialData.totals.fulfilledRedemptionsCents, rate)}
          </div>
        </div>
      </div>

      {/* Alt Menü Sekme Çubuğu (Kural 13: flex-wrap, sıfır yatay kaydırma) */}
      <nav
        aria-label="Ödül Cüzdanı Yönetim Sekmeleri"
        className="flex flex-wrap items-center gap-2 p-2 rounded-2xl bg-slate-900/90 border border-slate-800"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "bg-slate-950/70 hover:bg-slate-800 text-slate-300 border border-slate-800"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    isActive ? "bg-slate-950/20 text-slate-950" : tab.badgeClass
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* ===================================================================== */}
      {/* SEKME 1: HEDİYE ÇEKİ TALEP & TESLİM KUYRUĞU + LOGLARI                 */}
      {/* ===================================================================== */}
      {activeTab === "queue" && (
        <section className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Gift className="w-5 h-5 text-emerald-400" />
                <span>Hediye Çeki Talep & Teslim Kuyruğu</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Kullanıcıların Yeşil bakiyeyle talep ettiği Migros, Trendyol ve Amazon çeklerini onaylayıp kod gönderin.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `Tümü (${initialData.redemptions.length})` },
                  {
                    id: "requested",
                    label: `⏳ Bekleyen (${initialData.redemptions.filter((r) => r.status === "requested").length})`,
                  },
                  {
                    id: "fulfilled",
                    label: `✅ Teslim (${initialData.redemptions.filter((r) => r.status === "fulfilled").length})`,
                  },
                  {
                    id: "rejected",
                    label: `❌ Red (${initialData.redemptions.filter((r) => r.status === "rejected").length})`,
                  },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRedemptionFilter(f.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                    redemptionFilter === f.id
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/45"
                      : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRedemptions.length === 0 ? (
            <div className="p-8 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center text-xs text-slate-400">
              Bu filtrede hediye çeki kaydı bulunmuyor.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRedemptions.map((r) => {
                const brand = GIFT_CARD_CATALOG[r.brandKey];
                const form = voucherInputs[r.id] || { code: "", instructions: "", note: "" };
                const busy = busyRedemptionId === r.id && isPending;

                return (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-sm font-extrabold text-white">
                          {r.userFullName}{" "}
                          {r.userUsername && (
                            <span className="text-xs text-slate-400">@{r.userUsername}</span>
                          )}{" "}
                          · <span className="text-emerald-300">{brand.nameTr} ({r.displayValue})</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {r.userEmail} · {formatUsdFromCents(r.amountCents)} · Talep:{" "}
                          {new Date(r.createdAt).toLocaleString("tr-TR")}
                          {r.fulfilledAt && (
                            <> · Teslim: {new Date(r.fulfilledAt).toLocaleString("tr-TR")}</>
                          )}
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          r.status === "fulfilled"
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/35"
                            : r.status === "requested"
                              ? "bg-amber-500/15 text-amber-300 border-amber-500/35"
                              : "bg-rose-500/15 text-rose-300 border-rose-500/35"
                        }`}
                      >
                        {r.status === "fulfilled"
                          ? "✅ Teslim Edildi (Kod Güvenli)"
                          : r.status === "requested"
                            ? "⏳ Kod Bekliyor"
                            : "❌ Reddedildi (Bakiye İade)"}
                      </span>
                    </div>

                    {r.adminNote && r.status !== "requested" && (
                      <div className="text-[11px] text-slate-400 bg-slate-900/70 px-3 py-1.5 rounded-lg border border-slate-800">
                        Not: {r.adminNote}
                      </div>
                    )}

                    {r.status === "requested" && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800/80">
                        <input
                          type="text"
                          placeholder="Dijital Hediye Çeki Kodu *"
                          value={form.code}
                          onChange={(e) =>
                            setVoucherInputs((prev) => ({
                              ...prev,
                              [r.id]: { ...form, code: e.target.value },
                            }))
                          }
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                        <input
                          type="text"
                          placeholder="Kullanım notu / red sebebi (opsiyonel)"
                          value={form.instructions}
                          onChange={(e) =>
                            setVoucherInputs((prev) => ({
                              ...prev,
                              [r.id]: {
                                ...form,
                                instructions: e.target.value,
                                note: e.target.value,
                              },
                            }))
                          }
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleFulfill(r.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                          >
                            {busy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>Onayla & Gönder</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReject(r.id)}
                            className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reddet</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* SEKME 2: OTOMATİK SENKRONİZASYON, SUB_ID LOGU & HAREKET DEFTERİ       */}
      {/* ===================================================================== */}
      {activeTab === "sync" && (
        <div className="space-y-5">
          {/* Üst: Otomasyon Durumu & Tetikleyici */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-emerald-400" />
                  <span>Otomatik Travelpayouts Senkronizasyonu</span>
                </h2>
                <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                  Tüm hakedişler otomatiktir: Cloud Scheduler her 6 saatte bir{" "}
                  <code className="text-cyan-300">/api/cron/sync-rewards</code> ucunu çağırır,{" "}
                  <code className="text-cyan-300">sub_id</code> eşleşen satışları otomatik{" "}
                  <strong className="text-amber-300">🟡 Sarı</strong> açar, partner ödeyince{" "}
                  <strong className="text-emerald-300">🟢 Yeşil</strong>'e çevirip kullanıcıya bildirim gönderir.
                </p>
              </div>

              <button
                type="button"
                disabled={syncing || isPending}
                onClick={handleSyncTravelpayouts}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 disabled:opacity-60 text-slate-950 text-xs font-black cursor-pointer shrink-0"
              >
                {syncing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                <span>Şimdi Manuel Senkronize Et</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Travelpayouts API Token</span>
                <span
                  className={`font-extrabold ${
                    initialData.hasTravelpayoutsToken ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {initialData.hasTravelpayoutsToken ? "✅ Bağlı" : "⚠️ Env Bekleniyor"}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Cron Güvenlik Anahtarı</span>
                <span
                  className={`font-extrabold ${
                    initialData.hasCronSecret ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {initialData.hasCronSecret ? "✅ Hazır" : "⚠️ Env Bekleniyor"}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
                <span className="text-slate-400">Son Senkron</span>
                <span className="font-bold text-slate-200 truncate">
                  {initialData.config.lastSyncAt
                    ? new Date(initialData.config.lastSyncAt).toLocaleString("tr-TR")
                    : "Henüz çalışmadı"}
                </span>
              </div>
            </div>

            {syncMessage && (
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-200">
                {syncMessage}
              </div>
            )}
          </div>

          {/* Orta: Son sub_id Tıklama İzleme Logu + Senkron Çalışma Logları */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Son sub_id Tıklamaları */}
            <div className="p-5 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-cyan-400" />
                  <span>Son `sub_id` İzlenen Tıklamalar ({initialData.recentSubIdClicks.length})</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Giriş yapmış üyelerin onaylı 5 partner tıklamalarına otomatik atanan sıfır-PII takip kodları.
                </p>
              </div>

              {initialData.recentSubIdClicks.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">Henüz `sub_id` üretilmiş tıklama yok.</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {initialData.recentSubIdClicks.map((c) => {
                    const pName =
                      PARTNER_CATALOG[c.partnerKey as PartnerKey]?.displayName || c.partnerKey;
                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-white">
                            {c.userFullName}{" "}
                            {c.userUsername && (
                              <span className="text-slate-400 font-normal">@{c.userUsername}</span>
                            )}
                          </span>
                          <code className="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-[11px] font-bold">
                            {c.subId}
                          </code>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {pName}
                          {c.cityName ? ` · ${c.cityName}` : ""} · {c.placement} ·{" "}
                          {new Date(c.createdAt).toLocaleString("tr-TR")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Senkronizasyon Çalışma Logları */}
            <div className="p-5 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>Senkronizasyon Çalışma Logları ({initialData.syncLogs.length})</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Manuel veya 6 saatlik Cron tetiklemelerinin kalıcı denetim kayıtları.
                </p>
              </div>

              {initialData.syncLogs.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">Henüz senkronizasyon kaydı yok.</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {initialData.syncLogs.map((log) => (
                    <div
                      key={log.id}
                      className={`p-3 rounded-2xl border text-xs space-y-1 ${
                        log.success
                          ? "bg-emerald-500/5 border-emerald-500/25"
                          : "bg-rose-500/5 border-rose-500/30"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {log.success ? "✅ Başarılı" : "❌ Hata"} ·{" "}
                          <span className="text-slate-300 font-normal">
                            {log.triggerSource === "cron" ? "Otomatik Cron" : "Manuel Admin"}
                          </span>
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(log.createdAt).toLocaleString("tr-TR")}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300">{log.message}</div>
                      {log.success && (
                        <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                          <span>Çekilen: {log.fetchedCount}</span>
                          <span>Eşleşen: {log.matchedCount}</span>
                          <span className="text-amber-300">🟡 +{log.createdPendingCount}</span>
                          <span className="text-emerald-300">🟢 +{log.promotedToGreenCount}</span>
                          <span className="text-rose-300">🔴 {log.cancelledCount}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Alt: Tüm Ödül Hareket Defteri (Durum Filtreli) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-amber-400" />
                <span>Tüm Cüzdan Hareket Defteri ({filteredEntries.length})</span>
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "Tümü" },
                    { id: "pending", label: "🟡 Sarı" },
                    { id: "confirmed", label: "🟢 Yeşil" },
                    { id: "cancelled", label: "🔴 İptal" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setEntryFilter(f.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      entryFilter === f.id
                        ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/45"
                        : "bg-slate-950 text-slate-400 border-slate-800"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">Bu filtrede hareket kaydı yok.</p>
            ) : (
              <div className="space-y-2">
                {filteredEntries.map((e) => (
                  <div
                    key={e.id}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-extrabold text-white flex flex-wrap items-center gap-2">
                        <span>
                          {e.status === "confirmed" ? "🟢" : e.status === "pending" ? "🟡" : "🔴"}
                        </span>
                        <span>{e.userFullName}</span>
                        <span className="text-slate-400 font-normal">· {e.descriptionTr}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatUsdFromCents(e.amountCents)} (~{formatTryFromCents(e.amountCents, rate)})
                        {e.subId ? ` · sub_id: ${e.subId}` : " · Manuel / Havuz"} ·{" "}
                        {new Date(e.createdAt).toLocaleString("tr-TR")}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {e.status !== "confirmed" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleChangeEntryStatus(e.id, "confirmed")}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold cursor-pointer"
                        >
                          🟢 Yeşile Çevir
                        </button>
                      )}
                      {e.status !== "cancelled" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleChangeEntryStatus(e.id, "cancelled")}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold cursor-pointer"
                        >
                          🔴 İptal Et
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SEKME 3: PARAMETRELER (EŞİKLER, KUR & MARKALAR)                       */}
      {/* ===================================================================== */}
      {activeTab === "params" && (
        <section className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-cyan-400" />
                <span>Parametrik Hediye Çeki Eşikleri & Kur Ayarları</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Deploy gerekmeden alt eşikleri, 2. kademeleri, USD/TRY kurunu ve aktif hediye çeki markalarını yönetin.
              </p>
            </div>
            <Link
              href="/admin/partners"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold"
            >
              <Coins className="w-4 h-4" />
              <span>Partner Bazlı % Pay Oranları →</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                🇹🇷 TR Alt Eşik (TL)
              </label>
              <input
                type="number"
                min={50}
                value={minTry}
                onChange={(e) => setMinTry(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                🇹🇷 TR 2. Kademe (TL)
              </label>
              <input
                type="number"
                min={100}
                value={tier2Try}
                onChange={(e) => setTier2Try(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                💱 USD / TRY Gösterim Kuru
              </label>
              <input
                type="number"
                step="0.1"
                min={1}
                value={usdToTryRate}
                onChange={(e) => setUsdToTryRate(Number(e.target.value) || 35)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                🌍 Global Alt Eşik (USD $)
              </label>
              <input
                type="number"
                min={1}
                step="1"
                value={minUsd}
                onChange={(e) => setMinUsd(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                🌍 Global 2. Kademe (USD $)
              </label>
              <input
                type="number"
                min={2}
                step="1"
                value={tier2Usd}
                onChange={(e) => setTier2Usd(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-300">Aktif Hediye Çeki Markaları</div>
            <div className="flex flex-wrap gap-2">
              {GIFT_CARD_BRAND_KEYS.map((brandKey) => {
                const active = enabledBrands.includes(brandKey);
                const brand = GIFT_CARD_CATALOG[brandKey];
                return (
                  <button
                    key={brandKey}
                    type="button"
                    onClick={() => toggleBrand(brandKey)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/45"
                        : "bg-slate-950 text-slate-500 border-slate-800"
                    }`}
                  >
                    {active ? "✅ " : "⬜ "}
                    {brand.nameTr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
            <span className="text-[11px] text-slate-400">
              Son güncelleme: {new Date(initialData.config.updatedAt).toLocaleString("tr-TR")}
            </span>
            <button
              type="button"
              disabled={savingConfig || isPending}
              onClick={handleSaveConfig}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer"
            >
              {savingConfig ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Parametreleri Kaydet</span>
            </button>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* SEKME 4: YIL SONU PUAN HAVUZU & DAĞITIM LOGU                          */}
      {/* ===================================================================== */}
      {activeTab === "pool" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-400" />
                <span>Yıl Sonu Puan Havuzu → 🟢 Yeşil Cüzdan</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Sezon sonunda puan ağırlığına göre hesaplanan payı tüm gezginlerin Yeşil bakiyesine idempotent olarak yatırır (aynı yıl 2 kez yatmaz).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Sezon Yılı</label>
                <input
                  type="number"
                  min={2025}
                  max={2100}
                  value={poolYear}
                  onChange={(e) => setPoolYear(Number(e.target.value) || 2026)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Dağıtılacak Havuz (TL)
                </label>
                <input
                  type="number"
                  min={100}
                  step={1000}
                  value={poolBudgetTry}
                  onChange={(e) => setPoolBudgetTry(Number(e.target.value) || 0)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={poolBusy || isPending}
                onClick={handlePreviewPool}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
              >
                Dağıtımı Önizle
              </button>
              <button
                type="button"
                disabled={!poolPreview || poolBusy || isPending}
                onClick={handleDistributePool}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-black cursor-pointer"
              >
                🟢 Yeşil Cüzdana Dağıt
              </button>
            </div>

            {poolPreview && (
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-300 font-bold">
                  <span>
                    {poolPreview.eligibleUsersCount} Gezgin ·{" "}
                    {poolPreview.totalPoints.toLocaleString("tr-TR")} Toplam Puan
                  </span>
                  <span>Önceden yatan: {poolPreview.alreadyDistributedCount}</span>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {poolPreview.sampleRecipients.map((u) => (
                    <div
                      key={u.userId}
                      className="flex items-center justify-between text-[11px] text-slate-300 py-1 border-t border-slate-800/70"
                    >
                      <span>
                        {u.fullName} ({u.points.toLocaleString("tr-TR")} P)
                      </span>
                      <span className="font-bold text-emerald-300">
                        ~{u.amountTry.toLocaleString("tr-TR")} TL ({formatUsdFromCents(u.amountCents)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Geçmiş Sezon Dağıtım Logu */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-4">
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Geçmiş Sezon Dağıtım Logları</span>
            </h3>

            {initialData.seasonDistributions.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Henüz tamamlanmış bir yıl sonu puan havuzu dağıtımı yok.
              </p>
            ) : (
              <div className="space-y-2.5">
                {initialData.seasonDistributions.map((s) => (
                  <div
                    key={s.year}
                    className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-black text-white">{s.year} Sezonu</div>
                      <div className="text-[11px] text-slate-400">
                        {s.recipientsCount} hak sahibi ·{" "}
                        {new Date(s.distributedAt).toLocaleString("tr-TR")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-black text-emerald-300">
                        {formatUsdFromCents(s.totalCents)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        ~{formatTryFromCents(s.totalCents, rate)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SEKME 5: MANUEL İŞLEM (TEST & İSTİSNAİ DÜZELTME)                      */}
      {/* ===================================================================== */}
      {activeTab === "manual" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleAddManualEntry}
            className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-4"
          >
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-amber-400" />
                <span>Manuel Sarı / Yeşil Kayıt Ekle (Test & Destek Düzeltmesi)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Gerçek satışlar otomatik senkronize olur. Bu araç yalnızca yerel test ve istisnai müşteri desteği düzeltmeleri içindir.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Gezgin (E-posta veya @kullanıcı)
                </label>
                <input
                  type="text"
                  required
                  value={manualUser}
                  onChange={(e) => setManualUser(e.target.value)}
                  placeholder="erhanayyildiz@gmail.com"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Kaynak</label>
                <select
                  value={manualSource}
                  onChange={(e) =>
                    setManualSource(
                      e.target.value as
                        | "affiliate_cashback"
                        | "season_pool_payout"
                        | "admin_adjustment"
                    )
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="affiliate_cashback">Seyahat İadesi (Partner)</option>
                  <option value="admin_adjustment">Yönetici Düzeltmesi</option>
                  <option value="season_pool_payout">Yıl Sonu Puan Havuzu</option>
                </select>
              </div>

              {manualSource === "affiliate_cashback" && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Partner</label>
                  <select
                    value={manualPartner}
                    onChange={(e) => setManualPartner(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                  >
                    {PARTNER_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {PARTNER_CATALOG[k].displayName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Durum (Renk)</label>
                <select
                  value={manualStatus}
                  onChange={(e) => setManualStatus(e.target.value as "pending" | "confirmed")}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="pending">🟡 Sarı (Beklemede)</option>
                  <option value="confirmed">🟢 Yeşil (Kullanılabilir)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Kullanıcı Tutarı (USD $)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={manualUserUsd}
                  onChange={(e) => setManualUserUsd(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Brüt Komisyon ($) / Onay Günü
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={manualGrossUsd}
                    onChange={(e) => setManualGrossUsd(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={manualConfirmDays}
                    onChange={(e) => setManualConfirmDays(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={manualDescTr}
                onChange={(e) => setManualDescTr(e.target.value)}
                placeholder="Açıklama (TR)"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
              <input
                type="text"
                required
                value={manualDescEn}
                onChange={(e) => setManualDescEn(e.target.value)}
                placeholder="Description (EN)"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={addingManual || isPending}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              {addingManual ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>Manuel Kayıt Ekle</span>
            </button>
          </form>

          {/* Manuel / Test Kayıtları Logu & Tek Tık Temizleme */}
          <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/85 border border-slate-800 space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-cyan-400" />
                <span>Manuel / Test Kayıtları ({manualEntries.length})</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Burada yalnızca elle eklenen test/düzeltme kayıtları görünür; tek tıkla Yeşile çevirebilir veya silebilirsiniz.
              </p>
            </div>

            {manualEntries.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Henüz manuel eklenmiş kayıt yok.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {manualEntries.map((e) => (
                  <div
                    key={e.id}
                    className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-white">
                        {e.status === "confirmed" ? "🟢" : e.status === "pending" ? "🟡" : "🔴"}{" "}
                        {e.userFullName} ·{" "}
                        <span className="text-emerald-300">{formatUsdFromCents(e.amountCents)}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(e.createdAt).toLocaleString("tr-TR")}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">{e.descriptionTr}</div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {e.status !== "confirmed" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleChangeEntryStatus(e.id, "confirmed")}
                          className="min-h-[38px] px-3 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold cursor-pointer"
                        >
                          🟢 Yeşile Çevir
                        </button>
                      )}
                      {e.status !== "cancelled" && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleChangeEntryStatus(e.id, "cancelled")}
                          className="min-h-[38px] px-3 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold cursor-pointer"
                        >
                          🔴 İptal Et
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDeleteManualEntry(e.id)}
                        className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Sil</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
