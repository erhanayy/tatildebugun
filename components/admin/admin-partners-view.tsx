"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Car,
  CarTaxiFront,
  CheckCircle2,
  ExternalLink,
  Globe,
  Landmark,
  Loader2,
  Luggage,
  MousePointerClick,
  Plane,
  Save,
  Scale,
  ShieldCheck,
  Smartphone,
  Ticket,
  TrendingUp,
} from "lucide-react";
import {
  updatePartnerSettingAction,
  type AdminPartnersOverview,
  type PartnerSettingDTO,
} from "@/lib/actions/partners";
import {
  buildPartnerGoPath,
  PARTNER_CATALOG,
  type PartnerKey,
} from "@/lib/partners/affiliate";

interface AdminPartnersViewProps {
  initialData: AdminPartnersOverview;
}

const PARTNER_ICONS: Record<PartnerKey, typeof Smartphone> = {
  yesim: Smartphone,
  airalo: Smartphone,
  getyourguide: Ticket,
  flights: Plane,
  car_rental: Car,
  transfer: CarTaxiFront,
  luggage: Luggage,
  flight_claim: Scale,
  booking: Building2,
  insurance: ShieldCheck,
};

const PARTNER_ACCENTS: Record<PartnerKey, string> = {
  yesim: "from-teal-500/20 to-emerald-500/20 text-teal-300 border-teal-500/30",
  airalo: "from-emerald-500/20 to-cyan-500/20 text-emerald-300 border-emerald-500/30",
  getyourguide: "from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-500/30",
  flights: "from-sky-500/20 to-blue-500/20 text-sky-300 border-sky-500/30",
  car_rental: "from-indigo-500/20 to-blue-500/20 text-indigo-300 border-indigo-500/30",
  transfer: "from-teal-500/20 to-cyan-500/20 text-teal-300 border-teal-500/30",
  luggage: "from-rose-500/20 to-pink-500/20 text-rose-300 border-rose-500/30",
  flight_claim: "from-orange-500/20 to-amber-500/20 text-orange-300 border-orange-500/30",
  booking: "from-blue-500/20 to-cyan-500/20 text-blue-300 border-blue-500/30",
  insurance: "from-purple-500/20 to-indigo-500/20 text-purple-300 border-purple-500/30",
};

export function AdminPartnersView({ initialData }: AdminPartnersViewProps) {
  const [partners, setPartners] = useState<PartnerSettingDTO[]>(initialData.partners);
  const [savingKey, setSavingKey] = useState<PartnerKey | null>(null);
  const [isPending, startTransition] = useTransition();

  function updateLocal(partnerKey: PartnerKey, patch: Partial<PartnerSettingDTO>) {
    setPartners((prev) =>
      prev.map((p) => (p.partnerKey === partnerKey ? { ...p, ...patch } : p))
    );
  }

  function handleSave(partner: PartnerSettingDTO) {
    setSavingKey(partner.partnerKey);
    startTransition(async () => {
      const res = await updatePartnerSettingAction({
        partnerKey: partner.partnerKey,
        isEnabled: partner.isEnabled,
        affiliateId: partner.affiliateId,
        customBaseUrl: partner.customBaseUrl,
        cashbackEnabled: partner.cashbackEnabled,
        userSharePct: partner.userSharePct,
        confirmDays: partner.confirmDays,
        cashbackBadgeTr: partner.cashbackBadgeTr,
        cashbackBadgeEn: partner.cashbackBadgeEn,
      });
      setSavingKey(null);
      if (res.success) {
        toast.success(`${partner.displayName} ayarları kaydedildi!`);
      } else {
        toast.error(res.error || "Kaydedilemedi");
      }
    });
  }

  const activeCount = partners.filter((p) => p.isEnabled).length;

  return (
    <div className="space-y-8">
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
            Gelir & Partner Merkezi (Faz 1 + 1.5)
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            eSIM (TR→<span className="text-teal-300 font-semibold">Yesim</span> / Yurtdışı→
            <span className="text-emerald-300 font-semibold">Airalo</span>), GetYourGuide, Uçak Bileti,
            Araç Kiralama, Transfer, Bavul Emanet, Rötar Tazminatı, Otel ve Sigorta ortaklıklarını buradan yönetin.
          </p>
        </div>
      </div>

      {/* KPI Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>Toplam Tıklama</span>
            <MousePointerClick className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-black text-white">{initialData.totalClicks}</div>
          <div className="text-[11px] text-slate-500">Tüm zamanlar (Sıfır PII)</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>Son 7 Gün</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-300">{initialData.clicks7d}</div>
          <div className="text-[11px] text-slate-500">Haftalık partner yönlendirme</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>Son 30 Gün</span>
            <Globe className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-black text-blue-300">{initialData.clicks30d}</div>
          <div className="text-[11px] text-slate-500">Aylık partner yönlendirme</div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
            <span>Aktif Partner</span>
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-300">
            {activeCount} / {partners.length}
          </div>
          <div className="text-[11px] text-slate-500">Kullanıcılara görünen ortaklar</div>
        </div>
      </div>

      {/* Partner Yapılandırma Kartları */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {partners.map((partner) => {
          const meta = PARTNER_CATALOG[partner.partnerKey];
          const Icon = PARTNER_ICONS[partner.partnerKey];
          const accent = PARTNER_ACCENTS[partner.partnerKey];
          const isSaving = savingKey === partner.partnerKey && isPending;
          const hasIdConfigured = Boolean(
            partner.affiliateId.trim() || partner.customBaseUrl.trim()
          );

          const testHref = buildPartnerGoPath({
            partner: partner.partnerKey,
            placement: "admin_test",
            country: "IT",
            city: "Rome",
            place: partner.partnerKey === "getyourguide" ? "Colosseum" : undefined,
            checkin: "2026-12-10",
            checkout: "2026-12-14",
            locale: "tr",
          });

          return (
            <div
              key={partner.partnerKey}
              className="p-5 rounded-3xl bg-slate-900/85 border border-slate-800 flex flex-col justify-between gap-4"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-white">
                        {partner.displayName}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-semibold text-cyan-400">
                          {partner.commissionHint}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            hasIdConfigured
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                          }`}
                        >
                          {hasIdConfigured ? "ID Bağlı" : "ID Bekleniyor"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Aç / Kapat Anahtarı */}
                  <button
                    type="button"
                    onClick={() =>
                      updateLocal(partner.partnerKey, { isEnabled: !partner.isEnabled })
                    }
                    className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      partner.isEnabled
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}
                  >
                    {partner.isEnabled ? "Aktif" : "Kapalı"}
                  </button>
                </div>

                {/* Mini Tıklama Özeti */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80 text-center">
                  <div>
                    <div className="text-lg font-black text-white">{partner.totalClicks}</div>
                    <div className="text-[10px] text-slate-400">Toplam</div>
                  </div>
                  <div>
                    <div className="text-lg font-black text-emerald-300">{partner.clicks7d}</div>
                    <div className="text-[10px] text-slate-400">7 Gün</div>
                  </div>
                  <div>
                    <div className="text-lg font-black text-blue-300">{partner.clicks30d}</div>
                    <div className="text-[10px] text-slate-400">30 Gün</div>
                  </div>
                </div>

                {/* Form Alanları */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      {meta.idLabel}
                    </label>
                    <input
                      type="text"
                      value={partner.affiliateId}
                      onChange={(e) =>
                        updateLocal(partner.partnerKey, { affiliateId: e.target.value })
                      }
                      placeholder={meta.idPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">{meta.idHelp}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">
                      Özel Takip URL (Opsiyonel — Impact / Travelpayouts / Awin)
                    </label>
                    <input
                      type="url"
                      value={partner.customBaseUrl}
                      onChange={(e) =>
                        updateLocal(partner.partnerKey, { customBaseUrl: e.target.value })
                      }
                      placeholder={
                        partner.partnerKey === "yesim"
                          ? "https://yesim.tpo.lu/... (boş bırakılabilir)"
                          : "https://airalo.tpo.lu/... (boş bırakılabilir)"
                      }
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  {/* Ödül Cüzdanı / Cashback Paylaşım Ayarları */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-emerald-300">
                          🎁 Hediye Çeki İadesi (🟡 Sarı → 🟢 Yeşil)
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Yalnızca Cashback izni olan ortaklarda açık tutulmalıdır.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateLocal(partner.partnerKey, {
                            cashbackEnabled: !partner.cashbackEnabled,
                          })
                        }
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          partner.cashbackEnabled
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                            : "bg-slate-900 text-slate-400 border-slate-700"
                        }`}
                      >
                        {partner.cashbackEnabled ? "Ödül Açık" : "Ödül Kapalı"}
                      </button>
                    </div>

                    {partner.cashbackEnabled && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            Kullanıcı Payı (% Komisyon)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={80}
                            step={1}
                            value={partner.userSharePct}
                            onChange={(e) =>
                              updateLocal(partner.partnerKey, {
                                userSharePct: Number(e.target.value) || 0,
                              })
                            }
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            Tahmini Onay (Gün)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={180}
                            step={1}
                            value={partner.confirmDays}
                            onChange={(e) =>
                              updateLocal(partner.partnerKey, {
                                confirmDays: Number(e.target.value) || 30,
                              })
                            }
                            className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Aksiyonlar */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={meta.signupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
                  >
                    <span>
                      {meta.signupUrl.includes("travelpayouts.com/tools/links")
                        ? "Link Üret"
                        : "Başvuru / Panel"}
                    </span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={testHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-cyan-300 text-xs font-semibold transition-colors"
                  >
                    <span>Canlı Test Et</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave(partner)}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-all"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Kaydet</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* En Çok Tıklanan Şehirler & Mekanlar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-400" />
            <span>En Çok Tıklanan Şehirler</span>
          </h3>
          {initialData.topCities.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Henüz şehir bazlı tıklama kaydı yok.</p>
          ) : (
            <div className="space-y-2">
              {initialData.topCities.map((c) => (
                <div
                  key={c.cityName}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70 text-xs"
                >
                  <span className="font-semibold text-slate-200">
                    {c.cityName} {c.countryCode ? `(${c.countryCode})` : ""}
                  </span>
                  <span className="font-mono font-bold text-cyan-300">{c.clicks}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-3xl bg-slate-900/80 border border-slate-800 space-y-3">
          <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Landmark className="w-4 h-4 text-amber-400" />
            <span>En Çok Tıklanan Mekanlar</span>
          </h3>
          {initialData.topPlaces.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">Henüz mekan bazlı tıklama kaydı yok.</p>
          ) : (
            <div className="space-y-2">
              {initialData.topPlaces.map((p) => (
                <div
                  key={p.placeName}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800/70 text-xs"
                >
                  <span className="font-semibold text-slate-200">
                    {p.placeName} {p.cityName ? `• ${p.cityName}` : ""}
                  </span>
                  <span className="font-mono font-bold text-amber-300">{p.clicks}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

