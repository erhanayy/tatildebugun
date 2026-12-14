"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  Globe2,
  MapPin,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Trophy,
  UserPlus,
  Compass,
  ShieldCheck,
  Image as ImageIcon,
  Palmtree,
  Coins,
  ArrowRight,
} from "lucide-react";
import { TURKEY_PROVINCES } from "@/lib/turkey-cities";
import { normalizeSearchText } from "@/lib/world-cities";
import {
  computeTurkeyCoveragePercent,
  computeWorldCoveragePercent,
  renderTravelerShareCardCanvas,
  SHARE_CARD_DIMENSIONS,
  type CountryPolygonsMap,
  type ShareCardFormat,
} from "@/lib/share/traveler-card";
import {
  buildGuestChallengeCaption,
  buildGuestTurkeyShareCardData,
  buildGuestWorldShareCardData,
  computeGuestPotentialRewards,
  computeTurkeyRegionStats,
  computeWorldContinentStats,
  getGuestWorldCountries,
  getTurkeyRank,
  getWorldRank,
  parseStoredGuestMapState,
  POPULAR_TURKEY_PLATES,
  projectRingsToSvgPath,
  sanitizeGuestDisplayName,
  TURKEY_REGIONS,
  WORLD_CONTINENTS,
  type GuestLocale,
  type GuestMapMode,
  type WorldContinentId,
} from "@/lib/map-maker/guest-map";
import { OfficialSocialLinks } from "@/components/social/official-social-links";

const STORAGE_KEY = "alltripx_guest_map_v1";

interface GuestMapMakerProps {
  initialMode?: GuestMapMode;
  initialLocale?: GuestLocale;
}

let cachedPolygonsPromise: Promise<CountryPolygonsMap> | null = null;
function fetchWorldPolygons(): Promise<CountryPolygonsMap> {
  if (!cachedPolygonsPromise) {
    cachedPolygonsPromise = fetch("/data/world-countries-simple.json")
      .then((res) => (res.ok ? (res.json() as Promise<CountryPolygonsMap>) : {}))
      .catch(() => ({}));
  }
  return cachedPolygonsPromise;
}

// Türkiye SVG görünüm kutusu (960x480)
const TR_VIEW_W = 960;
const TR_VIEW_H = 460;
function projectTurkeySvg(lat: number, lng: number): { x: number; y: number } {
  const minLng = 25.4;
  const maxLng = 45.2;
  const minLat = 34.8;
  const maxLat = 42.5;
  const cosLat = Math.cos((39 * Math.PI) / 180);
  const geoW = (maxLng - minLng) * cosLat;
  const geoH = maxLat - minLat;
  const pad = 22;
  const scale = Math.min((TR_VIEW_W - pad * 2) / geoW, (TR_VIEW_H - pad * 2) / geoH);
  const drawW = geoW * scale;
  const drawH = geoH * scale;
  const offsetX = (TR_VIEW_W - drawW) / 2;
  const offsetY = (TR_VIEW_H - drawH) / 2;
  return {
    x: offsetX + (lng - minLng) * cosLat * scale,
    y: offsetY + (maxLat - lat) * scale,
  };
}

// Dünya SVG görünüm kutusu (960x460)
const WORLD_VIEW_W = 960;
const WORLD_VIEW_H = 460;
function projectWorldSvg(lat: number, lng: number): { x: number; y: number } {
  const minLng = -175;
  const maxLng = 180;
  const minLat = -56;
  const maxLat = 82;
  const x = ((lng - minLng) / (maxLng - minLng)) * WORLD_VIEW_W;
  const y = ((maxLat - Math.max(minLat, Math.min(maxLat, lat))) / (maxLat - minLat)) * WORLD_VIEW_H;
  return { x, y };
}

export function GuestMapMaker({
  initialMode = "world",
  initialLocale = "tr",
}: GuestMapMakerProps) {
  const [mode, setMode] = useState<GuestMapMode>(initialMode);
  const [locale, setLocale] = useState<GuestLocale>(initialLocale);
  const [selectedPlates, setSelectedPlates] = useState<number[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [continentFilter, setContinentFilter] = useState<WorldContinentId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const [polygons, setPolygons] = useState<CountryPolygonsMap>({});
  const [busyFormat, setBusyFormat] = useState<ShareCardFormat | "share" | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [previewFormat, setPreviewFormat] = useState<ShareCardFormat>("story");
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [hasExportedOnce, setHasExportedOnce] = useState(false);

  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isEn = locale === "en";

  const showToast = useCallback((msg: string) => {
    setFeedbackToast(msg);
    window.setTimeout(() => {
      setFeedbackToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // 1. GeoJSON harita verisini yükle + localStorage'dan önceki seçimleri geri getir
  useEffect(() => {
    let active = true;
    fetchWorldPolygons().then((data) => {
      if (active) setPolygons(data);
    });

    try {
      const saved = parseStoredGuestMapState(window.localStorage.getItem(STORAGE_KEY));
      setSelectedPlates(saved.turkeyPlates);
      setSelectedCountries(saved.worldCodes);
      setDisplayName(saved.displayName);
    } catch {
      // localStorage erişimi kapalıysa sorunsuz devam et
    }
    setHydrated(true);

    return () => {
      active = false;
    };
  }, []);

  // 2. Seçimler değiştikçe tarayıcıda sakla (sayfa yenilenince kaybolmaz, sunucuya gitmez)
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          turkeyPlates: selectedPlates,
          worldCodes: selectedCountries,
          displayName: sanitizeGuestDisplayName(displayName),
        })
      );
    } catch {
      // storage dolu / gizli mod
    }
  }, [selectedPlates, selectedCountries, displayName, hydrated]);

  // Seçim değiştiğinde eski önizleme görselini tazelemek için temizle
  useEffect(() => {
    setPreviewDataUrl(null);
  }, [mode, selectedPlates, selectedCountries, displayName, locale]);

  const allCountries = useMemo(() => getGuestWorldCountries(), []);
  const countryByCode = useMemo(
    () => new Map(allCountries.map((c) => [c.code, c])),
    [allCountries]
  );

  const plateSet = useMemo(() => new Set(selectedPlates), [selectedPlates]);
  const countrySet = useMemo(() => new Set(selectedCountries), [selectedCountries]);

  // İstatistikler & Rütbeler
  const turkeyPct = useMemo(
    () => computeTurkeyCoveragePercent(selectedPlates.length),
    [selectedPlates.length]
  );
  const turkeyRegionStats = useMemo(
    () => computeTurkeyRegionStats(selectedPlates),
    [selectedPlates]
  );
  const turkeyRank = useMemo(() => getTurkeyRank(selectedPlates.length), [selectedPlates.length]);

  const worldPct = useMemo(
    () => computeWorldCoveragePercent(selectedCountries.length),
    [selectedCountries.length]
  );
  const worldContinentStats = useMemo(
    () => computeWorldContinentStats(selectedCountries),
    [selectedCountries]
  );
  const worldRank = useMemo(
    () => getWorldRank(selectedCountries.length),
    [selectedCountries.length]
  );

  const activeCount = mode === "turkey" ? selectedPlates.length : selectedCountries.length;
  const activeMax = mode === "turkey" ? 81 : 195;
  const activePct = mode === "turkey" ? turkeyPct : worldPct;
  const activeRank = mode === "turkey" ? turkeyRank : worldRank;
  const potentialRewards = useMemo(
    () => computeGuestPotentialRewards(mode, activeCount),
    [mode, activeCount]
  );
  const numLocale = isEn ? "en-US" : "tr-TR";

  // SVG Path'leri (memoize edilmiş — çok akıcı etkileşim)
  const turkeyOutlinePaths = useMemo(() => {
    const trRings = polygons["TR"] || [];
    const kktcRings = polygons["KKTC"] || [];
    return {
      tr: projectRingsToSvgPath(trRings, projectTurkeySvg),
      kktc: projectRingsToSvgPath(kktcRings, projectTurkeySvg),
    };
  }, [polygons]);

  const turkeyProvincePoints = useMemo(() => {
    return TURKEY_PROVINCES.map((p) => ({
      ...p,
      pos: projectTurkeySvg(p.lat, p.lng),
    }));
  }, []);

  const worldPolygonPaths = useMemo(() => {
    return Object.entries(polygons)
      .filter(([code]) => countryByCode.has(code))
      .map(([code, rings]) => ({
        code,
        d: projectRingsToSvgPath(rings, projectWorldSvg),
      }))
      .filter((item) => item.d.length > 0);
  }, [polygons, countryByCode]);

  // Etkileşim fonksiyonları
  const togglePlate = useCallback((plate: number) => {
    setSelectedPlates((prev) =>
      prev.includes(plate) ? prev.filter((p) => p !== plate) : [...prev, plate]
    );
  }, []);

  const toggleCountry = useCallback((code: string) => {
    const clean = code.toUpperCase();
    setSelectedCountries((prev) =>
      prev.includes(clean) ? prev.filter((c) => c !== clean) : [...prev, clean]
    );
  }, []);

  const handleSelectPopularTurkey = () => {
    setSelectedPlates((prev) => Array.from(new Set([...prev, ...POPULAR_TURKEY_PLATES])));
    showToast(
      isEn
        ? "Added 10 popular Turkish provinces! Tap any city to customize."
        : "Popüler 10 tatil ili eklendi! İstediğini dokunup değiştir."
    );
  };

  const handleToggleCurrentRegion = () => {
    if (regionFilter === "all") return;
    const regionPlates = TURKEY_PROVINCES.filter((p) => p.region === regionFilter).map(
      (p) => p.plate
    );
    const allSelected = regionPlates.every((p) => plateSet.has(p));
    if (allSelected) {
      setSelectedPlates((prev) => prev.filter((p) => !regionPlates.includes(p)));
    } else {
      setSelectedPlates((prev) => Array.from(new Set([...prev, ...regionPlates])));
    }
  };

  const handleClearCurrentMode = () => {
    if (mode === "turkey") {
      setSelectedPlates([]);
    } else {
      setSelectedCountries([]);
    }
    setPreviewDataUrl(null);
  };

  // Filtrelenmiş listeler
  const filteredProvinces = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    const numQ = searchQuery.trim();
    return TURKEY_PROVINCES.filter((p) => {
      if (regionFilter !== "all" && p.region !== regionFilter) return false;
      if (!q && !numQ) return true;
      const plateStr = String(p.plate).padStart(2, "0");
      return (
        normalizeSearchText(p.name).includes(q) ||
        plateStr === numQ ||
        String(p.plate) === numQ
      );
    });
  }, [regionFilter, searchQuery]);

  const filteredCountries = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return allCountries.filter((c) => {
      if (continentFilter !== "all" && c.continent !== continentFilter) return false;
      if (!q) return true;
      return c.searchKey.includes(q);
    });
  }, [allCountries, continentFilter, searchQuery]);

  // Canvas PNG Üretici (Mevcut AllTripX yüksek çözünürlüklü 1080x1920 & 1080x1080 motoru)
  const renderCardBlob = useCallback(
    async (format: ShareCardFormat): Promise<{ blob: Blob; dataUrl: string; fileName: string }> => {
      const loadedPolygons =
        Object.keys(polygons).length > 0 ? polygons : await fetchWorldPolygons();
      const canvas = hiddenCanvasRef.current || document.createElement("canvas");
      const dims = SHARE_CARD_DIMENSIONS[format];
      canvas.width = dims.width;
      canvas.height = dims.height;

      const cardData =
        mode === "turkey"
          ? buildGuestTurkeyShareCardData(selectedPlates, displayName, locale)
          : buildGuestWorldShareCardData(selectedCountries, displayName, locale);

      renderTravelerShareCardCanvas(
        canvas,
        cardData,
        format,
        locale,
        mode === "turkey" ? "domestic" : "all",
        mode === "turkey" ? "TR" : null,
        loadedPolygons
      );

      const dataUrl = canvas.toDataURL("image/png");
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error("PNG oluşturulamadı"));
        }, "image/png");
      });

      const fileName =
        mode === "turkey"
          ? `alltripx-turkiye-${selectedPlates.length}-il-${format}.png`
          : `alltripx-world-${selectedCountries.length}-countries-${format}.png`;

      return { blob, dataUrl, fileName };
    },
    [polygons, mode, selectedPlates, selectedCountries, displayName, locale]
  );

  const handleDownloadCard = async (format: ShareCardFormat) => {
    if (activeCount === 0) {
      showToast(
        isEn
          ? "Tap at least 1 province or country on the map first!"
          : "Önce haritadan en az 1 il veya ülke seç!"
      );
      return;
    }

    setBusyFormat(format);
    try {
      const { blob, dataUrl, fileName } = await renderCardBlob(format);
      setPreviewDataUrl(dataUrl);
      setPreviewFormat(format);
      setHasExportedOnce(true);

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      showToast(
        isEn
          ? `${format === "story" ? "Story (9:16)" : "Square (1:1)"} PNG downloaded! Share it now 🎉`
          : `${format === "story" ? "Instagram Story (9:16)" : "Kare (1:1)"} kartın indirildi! Hemen paylaş 🎉`
      );
    } catch {
      showToast(isEn ? "Could not generate image." : "Görsel üretilemedi, tekrar dene.");
    } finally {
      setBusyFormat(null);
    }
  };

  const handleNativeShare = async () => {
    if (activeCount === 0) {
      showToast(
        isEn
          ? "Tap at least 1 province or country first!"
          : "Paylaşmak için önce en az 1 il veya ülke seç!"
      );
      return;
    }

    setBusyFormat("share");
    const caption = buildGuestChallengeCaption(mode, activeCount, locale);
    const shareUrl =
      mode === "turkey"
        ? "https://alltripx.com/haritam"
        : "https://alltripx.com/map-maker?mode=world";

    try {
      const { blob, dataUrl, fileName } = await renderCardBlob("story");
      setPreviewDataUrl(dataUrl);
      setPreviewFormat("story");
      setHasExportedOnce(true);

      const file = new File([blob], fileName, { type: "image/png" });
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: isEn ? "My AllTripX Travel Map" : "AllTripX Gezi Haritam",
          text: caption,
          files: [file],
        });
        showToast(isEn ? "Shared! 🌍" : "Paylaşıldı! 🌍");
      } else if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({
          title: isEn ? "My AllTripX Travel Map" : "AllTripX Gezi Haritam",
          text: caption,
          url: shareUrl,
        });
        showToast(isEn ? "Shared! 🌍" : "Paylaşıldı! 🌍");
      } else {
        await navigator.clipboard.writeText(caption);
        showToast(
          isEn
            ? "Challenge text copied! Paste into WhatsApp or Story."
            : "Meydan okuma metni kopyalandı! WhatsApp veya Story’ye yapıştır."
        );
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        try {
          await navigator.clipboard.writeText(caption);
          showToast(
            isEn ? "Challenge text copied to clipboard!" : "Meydan okuma metni kopyalandı!"
          );
        } catch {
          showToast(isEn ? "Download the PNG to share!" : "Paylaşmak için PNG kartını indirebilirsin.");
        }
      }
    } finally {
      setBusyFormat(null);
    }
  };

  const handleCopyChallenge = async () => {
    const caption = buildGuestChallengeCaption(mode, Math.max(activeCount, 0), locale);
    try {
      await navigator.clipboard.writeText(caption);
      showToast(
        isEn
          ? "Challenge text copied! Send it to friends 👇"
          : "Meydan okuma metni kopyalandı! WhatsApp / Facebook grubuna yapıştır 👇"
      );
    } catch {
      showToast(isEn ? "Could not copy text." : "Kopyalanamadı.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Gizli yüksek çözünürlüklü PNG üretim canvas'ı */}
      <canvas ref={hiddenCanvasRef} className="hidden" aria-hidden="true" />

      {/* Sabit Bildirim Toast'ı */}
      {feedbackToast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-3 rounded-2xl bg-slate-900/95 border border-cyan-400/50 text-cyan-100 text-xs sm:text-sm font-bold shadow-2xl shadow-cyan-950/60 text-center"
        >
          {feedbackToast}
        </div>
      )}

      {/* Üst Navigasyon (Kural 13: flex-wrap, sıfır yatay taşma, min 44px dokunma) */}
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-2.5 group min-h-[44px] pr-2"
          >
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform shrink-0">
              <Palmtree className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base sm:text-xl font-black tracking-tight text-white leading-none">
                All
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-300">
                  TripX
                </span>
              </span>
              <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 mt-0.5 hidden sm:block">
                Global Travel Network
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/destinations"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold min-h-[44px] transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-400" />
              <span>{isEn ? "169 Guides" : "169 Rehber"}</span>
            </Link>

            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === "tr" ? "en" : "tr"))}
              className="inline-flex items-center justify-center px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold min-h-[44px] cursor-pointer transition-colors"
              aria-label="Dil değiştir / Switch language"
            >
              {isEn ? "🇹🇷 TR" : "🇬🇧 EN"}
            </button>

            <Link
              href="/register?from=map-maker"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 text-slate-950 text-xs font-extrabold min-h-[44px] hover:brightness-110 transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{isEn ? "Save Free" : "Ücretsiz Kaydet"}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl mx-auto w-full px-3 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* 1. Kompakt Hero & Mod Seçici */}
        <section className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isEn
                ? "No Sign-Up Required · Instant HD Story Card"
                : "Üyeliksiz · 20 Saniyede Anında HD Story Kartı"}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
            {mode === "turkey"
              ? isEn
                ? "How Many of Turkey's 81 Provinces Have You Visited?"
                : "Türkiye’nin 81 İlinden Kaçını Gezdin?"
              : isEn
                ? "How Many Countries Have You Visited?"
                : "Dünyada Kaç Ülke Gezdin?"}
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto">
            {mode === "turkey"
              ? isEn
                ? "Tap the Turkish provinces you've visited below, unlock your traveler rank, and download your Instagram Story or WhatsApp map card free."
                : "Gezdiğin illere tek dokunuşla tıkla, Türkiye yüzdelik rütbeni gör ve Instagram Story / WhatsApp kartını ücretsiz indir."
              : isEn
                ? "Tap visited countries right on the world map, calculate your global percentage, and download an HD Story card in seconds."
                : "Gezdiğin ülkelere haritada dokun, dünya yüzdeliğini ve kıta sayını gör, HD Story kartını saniyeler içinde indir."}
          </p>

          {/* Mod Anahtarı: Dünya (175+) ÖNCE | Türkiye (81 İl) */}
          <div className="max-w-md mx-auto grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setMode("world");
                setSearchQuery("");
                setHoveredLabel(null);
              }}
              className={`min-h-[48px] px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border cursor-pointer transition-all flex items-center justify-center gap-2 ${
                mode === "world"
                  ? "bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/15"
                  : "bg-slate-900/90 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
              }`}
            >
              <Globe2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{isEn ? "World (175+)" : "Dünya (175+)"}</span>
              {selectedCountries.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 text-[11px]">
                  {selectedCountries.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("turkey");
                setSearchQuery("");
                setHoveredLabel(null);
              }}
              className={`min-h-[48px] px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border cursor-pointer transition-all flex items-center justify-center gap-2 ${
                mode === "turkey"
                  ? "bg-gradient-to-r from-cyan-500/20 to-emerald-500/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/15"
                  : "bg-slate-900/90 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
              }`}
            >
              <span>🇹🇷</span>
              <span>{isEn ? "Turkey (81)" : "Türkiye (81 İl)"}</span>
              {selectedPlates.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-cyan-400/20 text-cyan-300 text-[11px]">
                  {selectedPlates.length}
                </span>
              )}
            </button>
          </div>
        </section>

        {/* 2. Canlı Skor, Yüzde Barı & Rütbe Kartı */}
        <section className="rounded-3xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <span className="text-3xl sm:text-4xl font-black text-white tabular-nums">
                {activeCount}
                <span className="text-lg sm:text-xl text-slate-500 font-bold">
                  {" "}
                  / {activeMax}
                </span>
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs sm:text-sm font-extrabold tabular-nums">
                %{activePct}
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-purple-500/15 border border-purple-400/35 text-purple-200 text-xs font-bold">
                {mode === "turkey"
                  ? isEn
                    ? `${turkeyRegionStats.coveredRegions}/7 Regions`
                    : `${turkeyRegionStats.coveredRegions}/7 Bölge`
                  : isEn
                    ? `${worldContinentStats.coveredContinents}/6 Continents`
                    : `${worldContinentStats.coveredContinents}/6 Kıta`}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-400/35 text-amber-200 text-xs sm:text-sm font-extrabold">
              <span>{activeRank.icon}</span>
              <span>{isEn ? activeRank.titleEn : activeRank.titleTr}</span>
            </div>
          </div>

          {/* İlerleme Çubuğu */}
          <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${Math.max(activeCount > 0 ? 3 : 0, Math.min(100, activePct))}%` }}
            />
          </div>

          {/* İştah Açıcı Olası Puan & Olası Yıllık Getiri Kutuları (Seçim Yapıldığında Canlı Artar) */}
          {activeCount > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-amber-200/80">
                    {isEn ? "Potential Points" : "Olası Gezgin Puanın"}
                  </div>
                  <div className="text-lg font-black text-amber-300 tabular-nums">
                    +{potentialRewards.potentialPoints.toLocaleString(numLocale)} P
                  </div>
                </div>
                <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
              </div>

              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-200/80">
                    {isEn ? "Est. Reward Pool Share" : "Olası Yıllık Getirin"}
                  </div>
                  <div className="text-lg font-black text-emerald-300 tabular-nums">
                    {isEn
                      ? `~€${potentialRewards.estimatedAnnualEur.toLocaleString("en-US")}`
                      : `~${potentialRewards.estimatedAnnualTry.toLocaleString("tr-TR")} ₺`}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">
                    {isEn
                      ? "Distributed by point rank"
                      : "Puan sıralamasına göre tahmini havuz payı"}
                  </div>
                </div>
                <Coins className="w-5 h-5 text-emerald-300 shrink-0" />
              </div>

              <Link
                href="/register?from=map-maker"
                className="rounded-2xl bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 text-slate-950 px-3.5 py-2.5 font-extrabold text-xs sm:text-sm min-h-[48px] flex items-center justify-center gap-1.5 hover:brightness-110 shadow-md shadow-emerald-500/15 transition-all text-center"
              >
                <span>
                  {isEn ? "Sign Up for Points & Rewards" : "Puan ve Getiri İçin Kaydol"}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          )}

          {/* Canlı İnteraktif Parlayan SVG Harita */}
          <div className="relative rounded-2xl bg-slate-950/95 border border-slate-800/90 overflow-hidden">
            {/* Harita üst bilgi şeridi */}
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 bg-slate-900/50 text-[11px] sm:text-xs">
              <span className="text-slate-400 font-semibold">
                {mode === "turkey"
                  ? isEn
                    ? "Tap any glowing dot on the map or pick cities below"
                    : "Haritadaki noktalara dokun veya alttan illerini seç"
                  : isEn
                    ? "Tap any country directly on the map or pick below"
                    : "Haritada doğrudan ülkelere dokun veya alttan seç"}
              </span>
              <span className="font-bold text-cyan-300 min-h-[18px]">
                {hoveredLabel ||
                  (activeCount === 0
                    ? isEn
                      ? "0 selected yet"
                      : "Henüz seçim yok"
                    : mode === "turkey"
                      ? isEn
                        ? `${81 - activeCount} provinces left`
                        : `${81 - activeCount} il kaldı`
                      : isEn
                        ? `${195 - activeCount} countries left`
                        : `${195 - activeCount} ülke kaldı`)}
              </span>
            </div>

            {mode === "turkey" ? (
              <svg
                viewBox={`0 0 ${TR_VIEW_W} ${TR_VIEW_H}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={isEn ? "Interactive Turkey 81 provinces map" : "İnteraktif Türkiye 81 il haritası"}
              >
                <defs>
                  <radialGradient id="trBgGlow" cx="50%" cy="50%" r="60%">
                    <stop offset="0%" stopColor="#083344" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width={TR_VIEW_W} height={TR_VIEW_H} fill="url(#trBgGlow)" />

                {/* Türkiye Silüeti */}
                {turkeyOutlinePaths.tr && (
                  <path
                    d={turkeyOutlinePaths.tr}
                    fill={selectedPlates.length > 0 ? "#0f293a" : "#0f172a"}
                    stroke="#22d3ee"
                    strokeOpacity="0.55"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                )}
                {/* KKTC Silüeti */}
                {turkeyOutlinePaths.kktc && (
                  <path
                    d={turkeyOutlinePaths.kktc}
                    fill="#0f172a"
                    stroke="#38bdf8"
                    strokeOpacity="0.4"
                    strokeWidth="1.4"
                  />
                )}

                {/* 81 İl Tıklanabilir Noktaları */}
                {turkeyProvincePoints.map((p) => {
                  const isSel = plateSet.has(p.plate);
                  return (
                    <g
                      key={p.plate}
                      onClick={() => togglePlate(p.plate)}
                      onMouseEnter={() =>
                        setHoveredLabel(`${String(p.plate).padStart(2, "0")} · ${p.name} (${p.region})`)
                      }
                      onMouseLeave={() => setHoveredLabel(null)}
                      className="cursor-pointer"
                    >
                      {/* Geniş görünmez tıklama halkası */}
                      <circle cx={p.pos.x} cy={p.pos.y} r="13" fill="transparent" />
                      {isSel && (
                        <circle
                          cx={p.pos.x}
                          cy={p.pos.y}
                          r="12"
                          fill="#22d3ee"
                          fillOpacity="0.28"
                        />
                      )}
                      <circle
                        cx={p.pos.x}
                        cy={p.pos.y}
                        r={isSel ? "6.2" : "4.2"}
                        fill={isSel ? "#34d399" : "#475569"}
                        stroke={isSel ? "#ecfeff" : "#94a3b8"}
                        strokeWidth={isSel ? "1.8" : "0.8"}
                      />
                    </g>
                  );
                })}
              </svg>
            ) : (
              <svg
                viewBox={`0 0 ${WORLD_VIEW_W} ${WORLD_VIEW_H}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={isEn ? "Interactive World countries map" : "İnteraktif Dünya ülkeleri haritası"}
              >
                <rect width={WORLD_VIEW_W} height={WORLD_VIEW_H} fill="#020617" />
                {worldPolygonPaths.map(({ code, d }) => {
                  const isSel = countrySet.has(code);
                  const entry = countryByCode.get(code);
                  return (
                    <path
                      key={code}
                      d={d}
                      onClick={() => toggleCountry(code)}
                      onMouseEnter={() => {
                        if (entry) {
                          setHoveredLabel(
                            `${entry.flag} ${isEn ? entry.nameEn : entry.nameTr}`
                          );
                        }
                      }}
                      onMouseLeave={() => setHoveredLabel(null)}
                      fill={isSel ? "#14b8a6" : "#1e293b"}
                      stroke={isSel ? "#67e8f9" : "#334155"}
                      strokeWidth={isSel ? "1.1" : "0.6"}
                      className="cursor-pointer transition-colors duration-150 hover:fill-cyan-400/70"
                    />
                  );
                })}
              </svg>
            )}
          </div>

          {/* 3. Viral Story Kartı İndir & Paylaş Barı */}
          <div className="pt-1 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value.slice(0, 28))}
                placeholder={
                  isEn
                    ? "Name or @handle on card (optional, stays on your device)"
                    : "Kartta görünecek adın veya @kullanıcı (isteğe bağlı, kaydedilmez)"
                }
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
              />
              {mode === "turkey" && selectedPlates.length === 0 && (
                <button
                  type="button"
                  onClick={handleSelectPopularTurkey}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-bold cursor-pointer transition-colors shrink-0"
                >
                  ✨ {isEn ? "Try Top 10 Cities" : "Popüler 10 İli İşaretle"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => handleDownloadCard("story")}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 transition-all"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {busyFormat === "story"
                    ? isEn
                      ? "Generating..."
                      : "Hazırlanıyor..."
                    : isEn
                      ? "Story PNG (9:16)"
                      : "Story İndir (9:16)"}
                </span>
              </button>

              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={() => handleDownloadCard("square")}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs sm:text-sm disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                <ImageIcon className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>
                  {busyFormat === "square"
                    ? isEn
                      ? "Generating..."
                      : "Hazırlanıyor..."
                    : isEn
                      ? "Square PNG (1:1)"
                      : "Kare İndir (1:1)"}
                </span>
              </button>

              <button
                type="button"
                disabled={busyFormat !== null}
                onClick={handleNativeShare}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-bold text-xs sm:text-sm disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>
                  {busyFormat === "share"
                    ? isEn
                      ? "Preparing..."
                      : "Hazırlanıyor..."
                    : isEn
                      ? "Share Map"
                      : "WhatsApp / Paylaş"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyChallenge}
                className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-2 transition-colors"
              >
                <Copy className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{isEn ? "Copy Challenge" : "Meydan Okuma Metni"}</span>
              </button>
            </div>

            {/* Üretilen Kart Önizlemesi (Sıfır Taşma Garantili + Olası Puan & Getiri CTA) */}
            {previewDataUrl && (
              <div className="rounded-2xl bg-slate-950/95 border border-cyan-500/40 p-4 sm:p-5 overflow-hidden flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5">
                <div
                  className="shrink-0 mx-auto sm:mx-0"
                  style={{ width: previewFormat === "story" ? 185 : 220, maxWidth: "100%" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewDataUrl}
                    alt={isEn ? "Generated AllTripX travel map card" : "Üretilen AllTripX gezi haritası kartı"}
                    style={{ width: "100%", height: "auto", display: "block" }}
                    className="rounded-xl border border-slate-700 shadow-2xl object-contain"
                  />
                </div>

                <div className="min-w-0 flex-1 w-full space-y-3 text-center sm:text-left">
                  <div className="text-sm sm:text-base font-black text-emerald-300">
                    {isEn ? "✅ Your HD Map Card is Ready!" : "✅ HD Harita Kartın Hazır!"}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {isEn
                      ? "Post it to your Instagram Story, WhatsApp Status, or X and challenge friends to beat your score!"
                      : "Instagram Story, WhatsApp Durum veya Facebook grubuna at — arkadaşların senin skorunu geçmeye çalışsın!"}
                  </p>

                  {/* 2 İştah Açıcı Kutu: Olası Puan + Olası Getiri */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-2xl bg-amber-500/12 border border-amber-400/45 p-3 text-left">
                      <div className="text-[11px] font-extrabold uppercase tracking-wide text-amber-200">
                        🏆 {isEn ? "Potential Points" : "Olası Puanın"}
                      </div>
                      <div className="text-xl font-black text-amber-300 tabular-nums mt-0.5">
                        +{potentialRewards.potentialPoints.toLocaleString(numLocale)} P
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {isEn
                          ? "Unlock rank badges & Traveler League"
                          : "Yıldız rütbeleri & Gezgin Ligi’ne giriş"}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-emerald-500/12 border border-emerald-400/45 p-3 text-left">
                      <div className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-200">
                        💸 {isEn ? "Est. Reward Pool Share" : "Olası Yıllık Getirin"}
                      </div>
                      <div className="text-xl font-black text-emerald-300 tabular-nums mt-0.5">
                        {isEn
                          ? `~€${potentialRewards.estimatedAnnualEur.toLocaleString("en-US")} / yr`
                          : `~${potentialRewards.estimatedAnnualTry.toLocaleString("tr-TR")} ₺ / yıl`}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {isEn
                          ? "Estimated seasonal pool share by point rank"
                          : "Sezon havuzundan puan sıralamasına göre tahmini pay"}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-2">
                    <Link
                      href="/register?from=map-maker"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 text-slate-950 text-xs sm:text-sm font-black min-h-[48px] shadow-lg shadow-cyan-500/25 hover:brightness-110 transition-all w-full sm:w-auto"
                    >
                      <Trophy className="w-4 h-4 shrink-0" />
                      <span>
                        {isEn
                          ? "Sign Up to Claim Points & Rewards"
                          : "Puan ve Getiri İçin Sisteme Kaydol"}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. Hızlı Dokunmatik İl / Ülke Seçici (Kural 13: Sıfır Yatay Scroll, flex-wrap + grid) */}
        <section className="rounded-3xl bg-slate-900/80 border border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" />
              <span>
                {mode === "turkey"
                  ? isEn
                    ? "Tap Provinces You've Visited (81)"
                    : "Gezdiğin İllere Dokun (81 İl)"
                  : isEn
                    ? "Tap Countries You've Visited (175)"
                    : "Gezdiğin Ülkelere Dokun (175 Ülke)"}
              </span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {mode === "turkey" && regionFilter !== "all" && (
                <button
                  type="button"
                  onClick={handleToggleCurrentRegion}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-xs font-bold cursor-pointer"
                >
                  {isEn ? "Toggle Region" : "Bu Bölgeyi Seç / Kaldır"}
                </button>
              )}
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearCurrentMode}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isEn ? "Clear" : "Temizle"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Arama Kutusu */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                mode === "turkey"
                  ? isEn
                    ? "Search Turkish province or plate (e.g. Izmir, Antalya, 34)..."
                    : "İl adı veya plaka ara (ör. İzmir, Antalya, 34)..."
                  : isEn
                    ? "Search country (e.g. Italy, Japan, France, Turkey)..."
                    : "Ülke ara (ör. İtalya, Japonya, Fransa, KKTC)..."
              }
              className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700/80 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>

          {/* Bölge / Kıta Filtre Butonları (flex-wrap — sıfır yatay kaydırma!) */}
          {mode === "turkey" ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setRegionFilter("all")}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  regionFilter === "all"
                    ? "bg-cyan-400 text-slate-950 border-cyan-300"
                    : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                {isEn ? "All" : "Tümü"} ({selectedPlates.length}/81)
              </button>
              {TURKEY_REGIONS.map((reg) => {
                const st = turkeyRegionStats.byRegion[reg.id] || { selected: 0, total: 0 };
                const active = regionFilter === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setRegionFilter(reg.id)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      active
                        ? "bg-cyan-400 text-slate-950 border-cyan-300"
                        : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {isEn ? reg.labelEn : reg.labelTr} ({st.selected}/{st.total})
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setContinentFilter("all")}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                  continentFilter === "all"
                    ? "bg-cyan-400 text-slate-950 border-cyan-300"
                    : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                {isEn ? "All" : "Tümü"} ({selectedCountries.length}/{allCountries.length})
              </button>
              {WORLD_CONTINENTS.map((cont) => {
                const st = worldContinentStats.byContinent[cont.id];
                const active = continentFilter === cont.id;
                return (
                  <button
                    key={cont.id}
                    type="button"
                    onClick={() => setContinentFilter(cont.id)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      active
                        ? "bg-cyan-400 text-slate-950 border-cyan-300"
                        : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {cont.emoji} {isEn ? cont.labelEn : cont.labelTr} ({st.selected}/{st.total})
                  </button>
                );
              })}
            </div>
          )}

          {/* İl / Ülke Dokunmatik Grid */}
          {mode === "turkey" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {filteredProvinces.map((p) => {
                const isSel = plateSet.has(p.plate);
                return (
                  <button
                    key={p.plate}
                    type="button"
                    onClick={() => togglePlate(p.plate)}
                    aria-pressed={isSel}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-bold border cursor-pointer transition-all flex items-center justify-between gap-1.5 ${
                      isSel
                        ? "bg-gradient-to-r from-cyan-500/25 to-emerald-500/25 border-cyan-400 text-white shadow-sm shadow-cyan-500/20"
                        : "bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
                    }`}
                  >
                    <span className="truncate">
                      <span className="text-[11px] text-slate-500 font-mono mr-1.5">
                        {String(p.plate).padStart(2, "0")}
                      </span>
                      {p.name}
                    </span>
                    {isSel && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {filteredCountries.map((c) => {
                const isSel = countrySet.has(c.code);
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => toggleCountry(c.code)}
                    aria-pressed={isSel}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-bold border cursor-pointer transition-all flex items-center justify-between gap-1.5 ${
                      isSel
                        ? "bg-gradient-to-r from-cyan-500/25 to-emerald-500/25 border-cyan-400 text-white shadow-sm shadow-cyan-500/20"
                        : "bg-slate-950/90 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1.5">{c.flag}</span>
                      {isEn ? c.nameEn : c.nameTr}
                    </span>
                    {isSel && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. Üyeliğe Dönüştürme Köprüsü + Mağaza Rozetleri */}
        <section
          className={`rounded-3xl p-5 sm:p-6 border space-y-4 transition-colors ${
            hasExportedOnce
              ? "bg-gradient-to-br from-cyan-950/70 via-slate-900 to-emerald-950/60 border-cyan-400/50"
              : "bg-slate-900/80 border-slate-800"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                <Trophy className="w-4 h-4" />
                <span>{isEn ? "Unlock Your Full Travel Passport" : "Tam Gezgin Pasaportunu Aç"}</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white">
                {isEn
                  ? "Save Your Map Permanently & Compete With Friends"
                  : "Haritanı Kaybetme — Kalıcı Kaydet, Puan Topla & Arkadaşlarınla Yarış"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                {isEn
                  ? "Create a free AllTripX account to get your own shareable profile link (alltripx.com/u/@you), explore 169 free walking city guides, earn +100 pts per live check-in, and match travel routes."
                  : "Ücretsiz AllTripX hesabıyla kendi kalıcı harita linkini (alltripx.com/u/@sen) al, 169 şehir yürüyüş rehberini gez, canlı check-in ile +100 Puan kazan ve Gezgin Ligi’nde yarış."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/register?from=map-maker"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-cyan-400 to-teal-300 text-slate-950 font-extrabold text-sm min-h-[48px] shadow-lg shadow-cyan-500/20 hover:brightness-110 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isEn ? "Create Free Account" : "Ücretsiz Hesap Aç"}</span>
              </Link>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {isEn
                  ? "100% browser-side: your map choices stay on your device until you sign up."
                  : "%100 tarayıcı içi gizlilik: seçtiğin iller/ülkeler yalnız kendi cihazında tutulur."}
              </span>
            </div>
          </div>
        </section>

        {/* 6. Deterministik SEO SSS Bölümü (Sıfır AI Maliyeti) */}
        <section className="rounded-3xl bg-slate-900/60 border border-slate-800/80 p-5 space-y-4">
          <h2 className="text-base sm:text-lg font-black text-white">
            {isEn ? "Frequently Asked Questions" : "Sık Sorulan Sorular"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="space-y-1.5">
              <h3 className="font-bold text-cyan-300">
                {isEn
                  ? "Is this travel map maker really free without sign-up?"
                  : "Türkiye 81 il ve dünya haritası aracı gerçekten üyeliksiz mi?"}
              </h3>
              <p className="text-slate-400 leading-relaxed">
                {isEn
                  ? "Yes. You can mark visited Turkish provinces or world countries and download high-resolution 1080×1920 Instagram Story and 1080×1080 square PNG cards with zero registration."
                  : "Evet. Hiç kayıt olmadan Türkiye’nin 81 ilini veya 175+ dünya ülkesini işaretleyip 1080×1920 Instagram Story ve 1080×1080 kare PNG kartını anında indirebilirsin."}
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-bold text-cyan-300">
                {isEn
                  ? "How is my Turkey / World percentage calculated?"
                  : "Türkiye ve dünya yüzdem nasıl hesaplanıyor?"}
              </h3>
              <p className="text-slate-400 leading-relaxed">
                {isEn
                  ? "Turkey coverage divides your selected provinces by 81 across all 7 geographic regions. World coverage divides your visited countries by 195 across 6 continents."
                  : "Türkiye yüzdesi seçtiğin il sayısının 81’e oranı ve 7 coğrafi bölge kapsamıyla; dünya yüzdesi ise 195 ülke ve 6 kıta üzerinden hesaplanır."}
              </p>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-bold text-cyan-300">
                {isEn
                  ? "Will my selections be saved if I refresh the page?"
                  : "Sayfayı kapatıp açınca işaretlediğim iller silinir mi?"}
              </h3>
              <p className="text-slate-400 leading-relaxed">
                {isEn
                  ? "Your picks are automatically stored locally in your browser. If you want cross-device sync and a permanent public profile link, you can create a free AllTripX account anytime."
                  : "İşaretlediğin iller ve ülkeler tarayıcında otomatik saklanır. Telefon ve bilgisayarda kalıcı saklamak istersen istediğin zaman ücretsiz AllTripX hesabı açabilirsin."}
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 px-4 text-center space-y-3">
        <OfficialSocialLinks isEn={isEn} variant="compact" />
        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} AllTripX ·{" "}
          <Link href="/destinations" className="hover:text-cyan-400 underline">
            {isEn ? "169 Free City Guides" : "169 Ücretsiz Şehir Rehberi"}
          </Link>{" "}
          ·{" "}
          <Link href="/privacy" className="hover:text-cyan-400 underline">
            {isEn ? "Privacy" : "Gizlilik"}
          </Link>
        </p>
      </footer>
    </div>
  );
}
