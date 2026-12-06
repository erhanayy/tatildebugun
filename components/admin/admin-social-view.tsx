"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe2,
  Loader2,
  Lock,
  Sparkles,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminArchiveSocialShowcase,
  adminMarkSocialShowcaseFeatured,
  adminToggleHomepageShowcase,
  getAdminSocialShowcaseQueue,
} from "@/lib/actions/social-showcase";
import {
  buildFeaturedTravelerPostCaption,
  buildSocialProfileUrl,
  type AdminSocialShowcaseRowDTO,
  type ShowcasePlatformKey,
} from "@/lib/constants/social";
import {
  renderTravelerShareCardCanvas,
  type CountryPolygonsMap,
  type ShareCardFormat,
} from "@/lib/share/traveler-card";
import { OfficialSocialLinks } from "@/components/social/official-social-links";

type AdminTab = "pending" | "featured" | "other";

const PLATFORM_OPTIONS: Array<{ key: ShowcasePlatformKey; label: string }> = [
  { key: "instagram", label: "Instagram" },
  { key: "x", label: "X" },
  { key: "facebook", label: "Facebook" },
  { key: "youtube", label: "YouTube" },
];

export function AdminSocialView({
  initialRows,
}: {
  initialRows: AdminSocialShowcaseRowDTO[];
}) {
  const [rows, setRows] = useState<AdminSocialShowcaseRowDTO[]>(initialRows);
  const [activeTab, setActiveTab] = useState<AdminTab>("pending");
  const [worldPolygons, setWorldPolygons] = useState<CountryPolygonsMap | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // "Paylaşıldı işaretle" satır içi formu
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markPlatforms, setMarkPlatforms] = useState<ShowcasePlatformKey[]>(["instagram"]);
  const [markPostUrl, setMarkPostUrl] = useState("");
  const [markNote, setMarkNote] = useState("");

  useEffect(() => {
    fetch("/data/world-countries-simple.json")
      .then((res) => (res.ok ? (res.json() as Promise<CountryPolygonsMap>) : null))
      .then((data) => {
        if (data) setWorldPolygons(data);
      })
      .catch(() => null);
  }, []);

  async function refreshQueue() {
    const fresh = await getAdminSocialShowcaseQueue();
    setRows(fresh);
  }

  const counts = useMemo(() => {
    let pending = 0;
    let featured = 0;
    let other = 0;
    let homepage = 0;
    for (const r of rows) {
      if (r.status === "pending" && r.consentGranted) pending += 1;
      else if (r.status === "featured" && r.consentGranted) featured += 1;
      else other += 1;
      if (r.showOnHomepage && r.consentGranted && r.status !== "withdrawn") homepage += 1;
    }
    return { pending, featured, other, homepage };
  }, [rows]);

  const visibleRows = useMemo(() => {
    return rows.filter((r) => {
      if (activeTab === "pending") return r.status === "pending" && r.consentGranted;
      if (activeTab === "featured") return r.status === "featured" && r.consentGranted;
      return !r.consentGranted || r.status === "withdrawn" || r.status === "archived";
    });
  }, [rows, activeTab]);

  function handleDownloadPng(row: AdminSocialShowcaseRowDTO, format: ShareCardFormat, locale: "tr" | "en") {
    if (!row.consentGranted || row.status === "withdrawn") {
      toast.error("Kullanıcı onayını geri çektiği için kart indirilemez.");
      return;
    }
    const canvas = document.createElement("canvas");
    renderTravelerShareCardCanvas(
      canvas,
      row.cardData,
      format,
      locale,
      row.cardScope,
      row.countryCode || undefined,
      worldPolygons
    );
    const dataUrl = canvas.toDataURL("image/png");
    const slug = (row.userUsername || row.id.slice(0, 8)).replace(/[^a-zA-Z0-9_-]/g, "");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `alltripx-featured-${slug}-${row.cardScope}-${format}-${locale}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success(`PNG kart indirildi (${format === "story" ? "9:16 Story" : "1:1 Post"} · ${locale.toUpperCase()})`);
  }

  async function handleCopyCaption(
    row: AdminSocialShowcaseRowDTO,
    locale: "tr" | "en",
    platform: "instagram" | "x"
  ) {
    const safeName =
      row.displayMode === "anonymous"
        ? locale === "en"
          ? "AllTripX Explorer"
          : "AllTripX Gezgini"
        : row.cardData.showFullName && row.cardData.fullName
        ? row.cardData.fullName
        : row.shareUsername && row.userUsername
        ? `@${row.userUsername}`
        : locale === "en"
        ? "AllTripX Explorer"
        : "AllTripX Gezgini";

    const text = buildFeaturedTravelerPostCaption({
      displayName: safeName,
      username: row.shareUsername ? row.userUsername : null,
      countryCount: row.cardData.countryCount,
      cityCount: row.cardData.cityCount,
      turkeyCityCount: row.turkeyCityCount,
      score: row.cardData.score,
      tierTitleTr: row.cardData.tierTitleTr,
      tierTitleEn: row.cardData.tierTitleEn,
      cardScope: row.cardScope,
      instagramHandle: row.instagramHandle,
      xHandle: row.xHandle,
      userNote: row.userNote,
      locale,
      platform,
    });

    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${locale.toUpperCase()} paylaşım metni kopyalandı!`);
    } catch {
      toast.info(text);
    }
  }

  async function handleToggleHomepage(row: AdminSocialShowcaseRowDTO) {
    setBusyId(row.id);
    try {
      const next = !row.showOnHomepage;
      const res = await adminToggleHomepageShowcase(row.id, next);
      if (!res.success) {
        toast.error(res.error || "Vitrin güncellenemedi.");
        return;
      }
      toast.success(
        next
          ? "Gezgin, alltripx.com Ana Sayfa vitrinine alındı ⭐"
          : "Gezgin ana sayfa vitrininden çıkarıldı."
      );
      await refreshQueue();
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmFeatured(requestId: string) {
    setBusyId(requestId);
    try {
      const res = await adminMarkSocialShowcaseFeatured({
        requestId,
        featuredPlatforms: markPlatforms,
        featuredPostUrl: markPostUrl.trim() || null,
        adminNote: markNote.trim() || null,
      });
      if (!res.success) {
        toast.error(res.error || "İşaretlenemedi.");
        return;
      }
      toast.success("Paylaşıldı olarak işaretlendi ve gezgine 🎉 bildirim gönderildi!");
      setMarkingId(null);
      setMarkPostUrl("");
      setMarkNote("");
      await refreshQueue();
    } finally {
      setBusyId(null);
    }
  }

  async function handleArchive(requestId: string) {
    setBusyId(requestId);
    try {
      const res = await adminArchiveSocialShowcase(requestId);
      if (!res.success) {
        toast.error(res.error || "Arşivlenemedi.");
        return;
      }
      toast.info("Talep arşivlendi.");
      await refreshQueue();
    } finally {
      setBusyId(null);
    }
  }

  function togglePlatformSelection(p: ShowcasePlatformKey) {
    setMarkPlatforms((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  }

  return (
    <div className="space-y-5">
      {/* Resmi Kanal Kısayolu */}
      <OfficialSocialLinks isEn={false} variant="banner" />

      {/* Özet Sayaçlar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900/90 border border-amber-500/30 p-4">
          <div className="text-[11px] font-bold text-amber-300">⏳ Paylaşım Sırasında</div>
          <div className="text-2xl font-black text-white mt-1">{counts.pending}</div>
        </div>
        <div className="rounded-2xl bg-slate-900/90 border border-emerald-500/30 p-4">
          <div className="text-[11px] font-bold text-emerald-300">✅ Paylaşılan</div>
          <div className="text-2xl font-black text-white mt-1">{counts.featured}</div>
        </div>
        <div className="rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4">
          <div className="text-[11px] font-bold text-cyan-300">⭐ Ana Sayfa Vitrini</div>
          <div className="text-2xl font-black text-white mt-1">{counts.homepage}</div>
        </div>
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400">🚫 Geri Çekilen / Arşiv</div>
          <div className="text-2xl font-black text-slate-300 mt-1">{counts.other}</div>
        </div>
      </div>

      {/* Sekmeler (Kural 13: flex-wrap) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("pending")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
            activeTab === "pending"
              ? "bg-amber-500/20 text-amber-200 border-amber-400/50"
              : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
          }`}
        >
          ⏳ Sırada ({counts.pending})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("featured")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
            activeTab === "featured"
              ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/50"
              : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
          }`}
        >
          ✅ Paylaşılanlar ({counts.featured})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("other")}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors ${
            activeTab === "other"
              ? "bg-slate-800 text-white border-slate-600"
              : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white"
          }`}
        >
          🚫 Geri Çekilen / Arşiv ({counts.other})
        </button>
      </div>

      {/* Liste */}
      {visibleRows.length === 0 ? (
        <div className="rounded-3xl bg-slate-900/70 border border-slate-800 p-8 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-slate-600 mx-auto" />
          <div className="text-sm font-bold text-slate-300">Bu sekmede henüz talep bulunmuyor.</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Gezginler Pasaport, Profil veya Gezgin Hikaye Kartı ekranından &ldquo;Kartımı @alltripx&apos;te
            Paylaşabilirsin&rdquo; onayını verdiğinde burada tek tıkla PNG ve etiketli metin hazır olarak belirir.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRows.map((row) => {
            const isWithdrawn = !row.consentGranted || row.status === "withdrawn";
            const isBusy = busyId === row.id;
            const displayLabel =
              row.displayMode === "anonymous"
                ? "🕶️ AllTripX Gezgini (No Name)"
                : row.cardData.showFullName && row.cardData.fullName
                ? row.cardData.fullName
                : row.shareUsername && row.userUsername
                ? `@${row.userUsername}`
                : "AllTripX Gezgini";

            return (
              <div
                key={row.id}
                className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-4"
              >
                {/* Üst Satır: Gezgin Bilgileri + Durum Rozetleri */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-black text-white">{displayLabel}</span>
                      {row.shareUsername && row.userUsername && (
                        <Link
                          href={`/u/@${row.userUsername}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold hover:bg-cyan-500/25"
                        >
                          <Globe2 className="w-3 h-3" />
                          <span>@{row.userUsername}</span>
                        </Link>
                      )}
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold">
                        Kapsam: {row.cardScope}
                        {row.countryCode ? ` (${row.countryCode})` : ""}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-bold">
                        İsim:{" "}
                        {row.displayMode === "anonymous"
                          ? "🕶️ No Name (Anonim)"
                          : row.displayMode === "full_name"
                          ? "👤 Ad Soyad"
                          : "🏷️ @username"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                          row.shareAvatar
                            ? "bg-cyan-500/15 text-cyan-200 border-cyan-500/30"
                            : "bg-slate-900 text-slate-400 border-slate-700"
                        }`}
                      >
                        📷 Foto: {row.shareAvatar ? "Paylaş" : "Gizli"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${
                          row.shareUsername
                            ? "bg-cyan-500/15 text-cyan-200 border-cyan-500/30"
                            : "bg-slate-900 text-slate-400 border-slate-700"
                        }`}
                      >
                        🔗 Kod: {row.shareUsername ? "Paylaş" : "Gizli"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                      <span className="font-mono font-black text-amber-300">
                        🏆 {row.cardData.score.toLocaleString("tr-TR")} P
                      </span>
                      <span>🌍 {row.cardData.countryCount} ülke</span>
                      <span>🏙️ {row.cardData.cityCount} şehir</span>
                      <span>🇹🇷 {row.turkeyCityCount}/81 il</span>
                      <span className="text-slate-500">
                        Onay: {new Date(row.consentAt).toLocaleDateString("tr-TR")}
                      </span>
                    </div>
                  </div>

                  {/* Ana Sayfa Vitrini Anahtarı */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || isWithdrawn || !row.allowHomepageShowcase}
                      onClick={() => handleToggleHomepage(row)}
                      className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-colors disabled:opacity-50 ${
                        row.showOnHomepage
                          ? "bg-amber-500/20 text-amber-200 border-amber-400/60"
                          : "bg-slate-950 text-slate-300 border-slate-700 hover:border-amber-400/50"
                      }`}
                    >
                      <Star className={`w-4 h-4 ${row.showOnHomepage ? "fill-amber-300 text-amber-300" : ""}`} />
                      <span>
                        {row.showOnHomepage
                          ? "Ana Sayfada Yayında"
                          : row.allowHomepageShowcase
                          ? "Ana Sayfada Göster"
                          : "Ana Sayfa İzni Yok"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Etiketlenecek Sosyal Adresler + Not */}
                <div className="flex flex-wrap items-center gap-2">
                  {row.instagramHandle && (
                    <a
                      href={buildSocialProfileUrl("instagram", row.instagramHandle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-500/35 text-pink-200 text-xs font-bold"
                    >
                      Instagram: @{row.instagramHandle}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {row.xHandle && (
                    <a
                      href={buildSocialProfileUrl("x", row.xHandle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-white text-xs font-bold"
                    >
                      X: @{row.xHandle}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {row.facebookHandle && (
                    <a
                      href={buildSocialProfileUrl("facebook", row.facebookHandle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-500/35 text-blue-200 text-xs font-bold"
                    >
                      Facebook: {row.facebookHandle}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {row.youtubeHandle && (
                    <a
                      href={buildSocialProfileUrl("youtube", row.youtubeHandle)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-bold"
                    >
                      YouTube: @{row.youtubeHandle}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {!row.instagramHandle &&
                    !row.xHandle &&
                    !row.facebookHandle &&
                    !row.youtubeHandle && (
                      <span className="text-xs text-slate-500">
                        Özel sosyal adres girilmedi — AllTripX @username ile etiketlenebilir.
                      </span>
                    )}
                </div>

                {row.userNote && (
                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 text-xs text-slate-300 italic">
                    &ldquo;{row.userNote}&rdquo;
                  </div>
                )}

                {row.featuredPostUrl && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Paylaşıldı ({row.featuredPlatforms.join(", ").toUpperCase()})
                    </span>
                    <a
                      href={row.featuredPostUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline inline-flex items-center gap-1 text-cyan-300"
                    >
                      <span>Gönderi Linki</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Aksiyon Barı */}
                {isWithdrawn ? (
                  <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-rose-950/35 border border-rose-500/30 text-rose-200 text-xs font-bold">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Kullanıcı KVKK onayını geri çektiği için kart indirme ve paylaşım kilitlidir.</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => handleDownloadPng(row, "story", "tr")}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-extrabold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Story PNG (TR)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadPng(row, "square", "en")}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Kare PNG (EN)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyCaption(row, "tr", "instagram")}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-pink-300" />
                      <span>TR Metin</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyCaption(row, "en", "x")}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-slate-300" />
                      <span>EN Metin</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMarkingId((prev) => (prev === row.id ? null : row.id));
                        setMarkPlatforms(
                          row.featuredPlatforms.length > 0 ? row.featuredPlatforms : ["instagram"]
                        );
                        setMarkPostUrl(row.featuredPostUrl || "");
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Paylaşıldı İşaretle</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleArchive(row.id)}
                      className="inline-flex items-center gap-1 min-h-[42px] px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-rose-300 text-xs font-bold cursor-pointer"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Arşiv</span>
                    </button>
                  </div>
                )}

                {/* Paylaşıldı İşaretleme Paneli */}
                {markingId === row.id && !isWithdrawn && (
                  <div className="rounded-2xl bg-slate-950 border border-emerald-500/35 p-4 space-y-3">
                    <div className="text-xs font-extrabold text-emerald-300">
                      Hangi @alltripx kanallarında paylaşıldı? (Onaylayınca gezgine 🎉 bildirim gider)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {PLATFORM_OPTIONS.map((p) => {
                        const selected = markPlatforms.includes(p.key);
                        return (
                          <button
                            key={p.key}
                            type="button"
                            onClick={() => togglePlatformSelection(p.key)}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                              selected
                                ? "bg-emerald-500/20 text-emerald-200 border-emerald-400"
                                : "bg-slate-900 text-slate-400 border-slate-800"
                            }`}
                          >
                            {selected ? "✓ " : ""}
                            {p.label}
                          </button>
                        );
                      })}
                    </div>

                    <input
                      type="url"
                      value={markPostUrl}
                      onChange={(e) => setMarkPostUrl(e.target.value)}
                      placeholder="Paylaşım linki (isteğe bağlı, ör. https://www.instagram.com/p/...)"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder:text-slate-600 outline-none"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleConfirmFeatured(row.id)}
                        className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>Kaydet &amp; Gezgine Bildirim Gönder</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMarkingId(null)}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

