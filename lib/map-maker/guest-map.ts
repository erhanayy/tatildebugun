import { z } from "zod";
import { TURKEY_PROVINCES, type TurkeyCity } from "@/lib/turkey-cities";
import { WORLD_COUNTRIES, normalizeSearchText } from "@/lib/world-cities";
import { COUNTRY_CENTERS } from "@/lib/country-flags";
import {
  computeTurkeyCoveragePercent,
  computeWorldCoveragePercent,
  countryCodeToFlagEmoji,
  type ShareCardPin,
  type TravelerShareCardData,
} from "@/lib/share/traveler-card";

export type GuestMapMode = "turkey" | "world";
export type GuestLocale = "tr" | "en";

export type WorldContinentId =
  | "europe"
  | "asia"
  | "north_america"
  | "south_america"
  | "africa"
  | "oceania";

export interface GuestRankInfo {
  icon: string;
  titleTr: string;
  titleEn: string;
  stars: number;
  nextThreshold: number | null;
}

export interface GuestPotentialRewards {
  potentialPoints: number;
  estimatedAnnualEur: number;
  estimatedAnnualTry: number;
}

/**
 * Seçilen ülke veya il sayısına göre AllTripX'te kazanılabilecek olası başlangıç puanı ve
 * yıllık seyahat geri ödeme (cashback) tahminini hesaplar.
 */
export function computeGuestPotentialRewards(
  mode: GuestMapMode,
  count: number
): GuestPotentialRewards {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) {
    return { potentialPoints: 0, estimatedAnnualEur: 0, estimatedAnnualTry: 0 };
  }
  // AllTripX puan modeli: yüksek ve motive edici başlangıç puanı (8 ülke = +1.250 P)
  const potentialPoints = mode === "world" ? safeCount * 150 + 50 : safeCount * 100 + 50;
  // Muhafazakâr, taahhüt oluşturmayan tahmini yıllık partner geri ödemesi (8 ülke ≈ 350 ₺ / €9)
  const estimatedAnnualTry =
    mode === "world"
      ? Math.min(1500, Math.max(50, Math.round((safeCount * 43.75) / 25) * 25))
      : Math.min(750, Math.max(50, Math.round((safeCount * 15) / 25) * 25));
  const estimatedAnnualEur = Math.max(2, Math.round(estimatedAnnualTry / 38));
  return { potentialPoints, estimatedAnnualEur, estimatedAnnualTry };
}

export interface GuestCountryEntry {
  code: string;
  nameTr: string;
  nameEn: string;
  flag: string;
  continent: WorldContinentId;
  lat: number;
  lng: number;
  searchKey: string;
}

export interface TurkeyRegionDef {
  id: string;
  labelTr: string;
  labelEn: string;
}

export const TURKEY_REGIONS: TurkeyRegionDef[] = [
  { id: "Marmara", labelTr: "Marmara", labelEn: "Marmara" },
  { id: "Ege", labelTr: "Ege", labelEn: "Aegean" },
  { id: "Akdeniz", labelTr: "Akdeniz", labelEn: "Mediterranean" },
  { id: "İç Anadolu", labelTr: "İç Anadolu", labelEn: "Central Anatolia" },
  { id: "Karadeniz", labelTr: "Karadeniz", labelEn: "Black Sea" },
  { id: "Doğu Anadolu", labelTr: "Doğu Anadolu", labelEn: "Eastern Anatolia" },
  { id: "Güneydoğu Anadolu", labelTr: "Güneydoğu", labelEn: "Southeastern" },
];

export const WORLD_CONTINENTS: Array<{
  id: WorldContinentId;
  labelTr: string;
  labelEn: string;
  emoji: string;
}> = [
  { id: "europe", labelTr: "Avrupa", labelEn: "Europe", emoji: "🇪🇺" },
  { id: "asia", labelTr: "Asya", labelEn: "Asia", emoji: "🌏" },
  { id: "north_america", labelTr: "K. Amerika", labelEn: "N. America", emoji: "🌎" },
  { id: "south_america", labelTr: "G. Amerika", labelEn: "S. America", emoji: "🌎" },
  { id: "africa", labelTr: "Afrika", labelEn: "Africa", emoji: "🌍" },
  { id: "oceania", labelTr: "Okyanusya", labelEn: "Oceania", emoji: "🏝️" },
];

/** Popüler 10 Türkiye şehri (hızlı başlangıç için) */
export const POPULAR_TURKEY_PLATES: number[] = [34, 6, 35, 7, 48, 16, 50, 61, 27, 1];

/** Tüm 175 GeoJSON ülke kodu -> kıta eşlemesi */
export const COUNTRY_TO_CONTINENT: Record<string, WorldContinentId> = {
  // Avrupa (TR & KKTC kullanıcı beklentisiyle Avrupa/Avrasya erişiminde kolay bulunur)
  AL: "europe",
  AT: "europe",
  BA: "europe",
  BE: "europe",
  BG: "europe",
  BY: "europe",
  CH: "europe",
  CY: "europe",
  CZ: "europe",
  DE: "europe",
  DK: "europe",
  EE: "europe",
  ES: "europe",
  FI: "europe",
  FR: "europe",
  GB: "europe",
  GR: "europe",
  HR: "europe",
  HU: "europe",
  IE: "europe",
  IS: "europe",
  IT: "europe",
  KKTC: "europe",
  LT: "europe",
  LU: "europe",
  LV: "europe",
  MD: "europe",
  ME: "europe",
  MK: "europe",
  NL: "europe",
  NO: "europe",
  PL: "europe",
  PT: "europe",
  RO: "europe",
  RS: "europe",
  RU: "europe",
  SE: "europe",
  SI: "europe",
  SK: "europe",
  TR: "europe",
  UA: "europe",
  XK: "europe",

  // Asya
  AE: "asia",
  AF: "asia",
  AM: "asia",
  AZ: "asia",
  BD: "asia",
  BN: "asia",
  BT: "asia",
  CN: "asia",
  GE: "asia",
  ID: "asia",
  IL: "asia",
  IN: "asia",
  IQ: "asia",
  IR: "asia",
  JO: "asia",
  JP: "asia",
  KG: "asia",
  KH: "asia",
  KP: "asia",
  KR: "asia",
  KW: "asia",
  KZ: "asia",
  LA: "asia",
  LB: "asia",
  LK: "asia",
  MM: "asia",
  MN: "asia",
  MY: "asia",
  NP: "asia",
  OM: "asia",
  PH: "asia",
  PK: "asia",
  PS: "asia",
  QA: "asia",
  SA: "asia",
  SY: "asia",
  TH: "asia",
  TJ: "asia",
  TL: "asia",
  TM: "asia",
  TW: "asia",
  UZ: "asia",
  VN: "asia",
  YE: "asia",

  // Kuzey Amerika & Karayipler
  BS: "north_america",
  BZ: "north_america",
  CA: "north_america",
  CR: "north_america",
  CU: "north_america",
  DO: "north_america",
  GL: "north_america",
  GT: "north_america",
  HN: "north_america",
  HT: "north_america",
  JM: "north_america",
  MX: "north_america",
  NI: "north_america",
  PA: "north_america",
  PR: "north_america",
  SV: "north_america",
  TT: "north_america",
  US: "north_america",

  // Güney Amerika
  AR: "south_america",
  BO: "south_america",
  BR: "south_america",
  CL: "south_america",
  CO: "south_america",
  EC: "south_america",
  FK: "south_america",
  GY: "south_america",
  PE: "south_america",
  PY: "south_america",
  SR: "south_america",
  UY: "south_america",
  VE: "south_america",

  // Afrika
  AO: "africa",
  BF: "africa",
  BI: "africa",
  BJ: "africa",
  BW: "africa",
  CD: "africa",
  CF: "africa",
  CG: "africa",
  CI: "africa",
  CM: "africa",
  DJ: "africa",
  DZ: "africa",
  EG: "africa",
  EH: "africa",
  ER: "africa",
  ET: "africa",
  GA: "africa",
  GH: "africa",
  GM: "africa",
  GN: "africa",
  GQ: "africa",
  GW: "africa",
  KE: "africa",
  LR: "africa",
  LS: "africa",
  LY: "africa",
  MA: "africa",
  MG: "africa",
  ML: "africa",
  MR: "africa",
  MW: "africa",
  MZ: "africa",
  NA: "africa",
  NE: "africa",
  NG: "africa",
  RW: "africa",
  SD: "africa",
  SL: "africa",
  SN: "africa",
  SO: "africa",
  SS: "africa",
  SZ: "africa",
  TD: "africa",
  TG: "africa",
  TN: "africa",
  TZ: "africa",
  UG: "africa",
  ZA: "africa",
  ZM: "africa",
  ZW: "africa",

  // Okyanusya & Güney Adaları
  AU: "oceania",
  FJ: "oceania",
  NC: "oceania",
  NZ: "oceania",
  PG: "oceania",
  SB: "oceania",
  TF: "oceania",
  VU: "oceania",
};

const SPECIAL_COUNTRY_NAMES: Record<string, { tr: string; en: string }> = {
  KKTC: { tr: "KKTC (Kuzey Kıbrıs)", en: "Northern Cyprus (TRNC)" },
  XK: { tr: "Kosova", en: "Kosovo" },
  TR: { tr: "Türkiye", en: "Turkey" },
  US: { tr: "ABD", en: "United States" },
  GB: { tr: "Birleşik Krallık", en: "United Kingdom" },
  AE: { tr: "Birleşik Arap Emirlikleri", en: "UAE" },
  PS: { tr: "Filistin", en: "Palestine" },
  TW: { tr: "Tayvan", en: "Taiwan" },
  EH: { tr: "Batı Sahra", en: "Western Sahara" },
  FK: { tr: "Falkland Adaları", en: "Falkland Islands" },
  TF: { tr: "Fransız Güney Toprakları", en: "French Southern Territories" },
};

let cachedCountries: GuestCountryEntry[] | null = null;

/**
 * 175 GeoJSON harita ülkesini TR/EN isimleri, bayrakları, kıtaları ve merkez koordinatlarıyla döndürür.
 */
export function getGuestWorldCountries(): GuestCountryEntry[] {
  if (cachedCountries) return cachedCountries;

  let trDisplay: Intl.DisplayNames | null = null;
  let enDisplay: Intl.DisplayNames | null = null;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      trDisplay = new Intl.DisplayNames(["tr"], { type: "region" });
      enDisplay = new Intl.DisplayNames(["en"], { type: "region" });
    }
  } catch {
    trDisplay = null;
    enDisplay = null;
  }

  const worldByCode = new Map(WORLD_COUNTRIES.map((c) => [c.code.toUpperCase(), c]));
  const popularOrder = new Map(WORLD_COUNTRIES.map((c, idx) => [c.code.toUpperCase(), idx]));

  const list: GuestCountryEntry[] = Object.entries(COUNTRY_TO_CONTINENT).map(
    ([code, continent]) => {
      const special = SPECIAL_COUNTRY_NAMES[code];
      const existing = worldByCode.get(code);

      let nameTr = special?.tr || existing?.name || code;
      let nameEn = special?.en || existing?.aliases?.[0] || code;

      if (!special && /^[A-Z]{2}$/.test(code)) {
        try {
          const intlTr = trDisplay?.of(code);
          if (intlTr && intlTr !== code && !existing?.name) nameTr = intlTr;
          const intlEn = enDisplay?.of(code);
          if (intlEn && intlEn !== code) nameEn = intlEn;
        } catch {
          // Fallback already assigned
        }
      }

      const center = COUNTRY_CENTERS[code];
      const flag = existing?.flag || countryCodeToFlagEmoji(code);
      const aliasBlob = [code, nameTr, nameEn, ...(existing?.aliases || [])].join(" ");

      return {
        code,
        nameTr,
        nameEn,
        flag,
        continent,
        lat: center?.lat ?? 0,
        lng: center?.lng ?? 0,
        searchKey: normalizeSearchText(aliasBlob),
      };
    }
  );

  // Popüler seyahat ülkeleri önce, geri kalanı alfabetik
  list.sort((a, b) => {
    const orderA = popularOrder.has(a.code) ? (popularOrder.get(a.code) as number) : 9999;
    const orderB = popularOrder.has(b.code) ? (popularOrder.get(b.code) as number) : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return a.nameTr.localeCompare(b.nameTr, "tr");
  });

  cachedCountries = list;
  return list;
}

export function getTurkeyRank(provinceCount: number): GuestRankInfo {
  const n = Math.max(0, Math.min(81, Math.floor(provinceCount)));
  if (n === 0) {
    return {
      icon: "🧭",
      titleTr: "Haritanı İşaretle",
      titleEn: "Start Mapping",
      stars: 0,
      nextThreshold: 1,
    };
  }
  if (n <= 5) {
    return {
      icon: "🌱",
      titleTr: "Yeni Kâşif",
      titleEn: "Fresh Explorer",
      stars: 1,
      nextThreshold: 6,
    };
  }
  if (n <= 15) {
    return {
      icon: "🚗",
      titleTr: "Yol Tutkunu",
      titleEn: "Road Tripper",
      stars: 2,
      nextThreshold: 16,
    };
  }
  if (n <= 30) {
    return {
      icon: "🗺️",
      titleTr: "Anadolu Gezgini",
      titleEn: "Anatolia Explorer",
      stars: 3,
      nextThreshold: 31,
    };
  }
  if (n <= 50) {
    return {
      icon: "🏅",
      titleTr: "Türkiye Ustası",
      titleEn: "Turkey Master",
      stars: 4,
      nextThreshold: 51,
    };
  }
  if (n <= 70) {
    return {
      icon: "🔥",
      titleTr: "81 İl Avcısı",
      titleEn: "Province Hunter",
      stars: 5,
      nextThreshold: 71,
    };
  }
  return {
    icon: "👑",
    titleTr: "Efsane Evliya Çelebi",
    titleEn: "Legendary Traveler",
    stars: 5,
    nextThreshold: null,
  };
}

export function getWorldRank(countryCount: number): GuestRankInfo {
  const n = Math.max(0, Math.min(195, Math.floor(countryCount)));
  if (n === 0) {
    return {
      icon: "🌍",
      titleTr: "Haritanı İşaretle",
      titleEn: "Start Mapping",
      stars: 0,
      nextThreshold: 1,
    };
  }
  if (n <= 4) {
    return {
      icon: "🛂",
      titleTr: "İlk Damga",
      titleEn: "First Stamp",
      stars: 1,
      nextThreshold: 5,
    };
  }
  if (n <= 14) {
    return {
      icon: "✈️",
      titleTr: "Sınır Aşan",
      titleEn: "Border Hopper",
      stars: 2,
      nextThreshold: 15,
    };
  }
  if (n <= 29) {
    return {
      icon: "🌍",
      titleTr: "Dünya Gezgini",
      titleEn: "Globe Trotter",
      stars: 3,
      nextThreshold: 30,
    };
  }
  if (n <= 49) {
    return {
      icon: "🏅",
      titleTr: "Kıta Kâşifi",
      titleEn: "Continent Explorer",
      stars: 4,
      nextThreshold: 50,
    };
  }
  if (n <= 99) {
    return {
      icon: "🔥",
      titleTr: "Usta Nomad",
      titleEn: "Master Nomad",
      stars: 5,
      nextThreshold: 100,
    };
  }
  return {
    icon: "👑",
    titleTr: "Gezegen Efsanesi",
    titleEn: "Planet Legend",
    stars: 5,
    nextThreshold: null,
  };
}

export function computeTurkeyRegionStats(selectedPlates: number[]): {
  coveredRegions: number;
  totalRegions: number;
  byRegion: Record<string, { selected: number; total: number }>;
} {
  const plateSet = new Set(selectedPlates);
  const byRegion: Record<string, { selected: number; total: number }> = {};

  for (const r of TURKEY_REGIONS) {
    byRegion[r.id] = { selected: 0, total: 0 };
  }
  for (const p of TURKEY_PROVINCES) {
    if (!byRegion[p.region]) {
      byRegion[p.region] = { selected: 0, total: 0 };
    }
    byRegion[p.region].total += 1;
    if (plateSet.has(p.plate)) {
      byRegion[p.region].selected += 1;
    }
  }

  const coveredRegions = Object.values(byRegion).filter((v) => v.selected > 0).length;
  return { coveredRegions, totalRegions: TURKEY_REGIONS.length, byRegion };
}

export function computeWorldContinentStats(selectedCodes: string[]): {
  coveredContinents: number;
  totalContinents: number;
  byContinent: Record<WorldContinentId, { selected: number; total: number }>;
} {
  const codeSet = new Set(selectedCodes.map((c) => c.toUpperCase()));
  const byContinent: Record<WorldContinentId, { selected: number; total: number }> = {
    europe: { selected: 0, total: 0 },
    asia: { selected: 0, total: 0 },
    north_america: { selected: 0, total: 0 },
    south_america: { selected: 0, total: 0 },
    africa: { selected: 0, total: 0 },
    oceania: { selected: 0, total: 0 },
  };

  for (const [code, cont] of Object.entries(COUNTRY_TO_CONTINENT)) {
    byContinent[cont].total += 1;
    if (codeSet.has(code)) {
      byContinent[cont].selected += 1;
    }
  }

  const coveredContinents = Object.values(byContinent).filter((v) => v.selected > 0).length;
  return { coveredContinents, totalContinents: 6, byContinent };
}

/**
 * Kural 11: Yalnızca tarayıcıda kart üstünde gösterilecek temiz isim / @kullanıcı adı üretir.
 */
export function sanitizeGuestDisplayName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 28);
}

/**
 * Türkiye 81 İl üyeliksiz seçimlerinden 1080×1920 / 1080×1080 Story kart verisi üretir.
 */
export function buildGuestTurkeyShareCardData(
  selectedPlates: number[],
  rawDisplayName: string,
  locale: GuestLocale
): TravelerShareCardData {
  const isEn = locale === "en";
  const plateSet = new Set(selectedPlates);
  const selectedProvinces: TurkeyCity[] = TURKEY_PROVINCES.filter((p) => plateSet.has(p.plate));
  const cityCount = selectedProvinces.length;
  const turkeyPct = computeTurkeyCoveragePercent(cityCount);
  const regionStats = computeTurkeyRegionStats(selectedPlates);
  const rank = getTurkeyRank(cityCount);
  const rewards = computeGuestPotentialRewards("turkey", cityCount);
  const cleanName = sanitizeGuestDisplayName(rawDisplayName);
  const remaining = Math.max(0, 81 - cityCount);
  const numLocale = isEn ? "en-US" : "tr-TR";

  const pinCoords: ShareCardPin[] = selectedProvinces.map((p) => ({
    lat: p.lat,
    lng: p.lng,
    city: p.name,
    countryCode: "TR",
  }));

  const isHandle = cleanName.startsWith("@");
  const fullName = isHandle ? "" : cleanName;
  const username = isHandle ? cleanName.slice(1) : null;

  return {
    fullName,
    showFullName: Boolean(fullName),
    username,
    mapPrivacy: "private",
    baseCountry: "TR",
    countryCount: cityCount > 0 ? 1 : 0,
    cityCount,
    poiCount: 0,
    totalDays: 0,
    score: cityCount * 100,
    stars: rank.stars,
    tierIcon: rank.icon,
    tierTitleTr: rank.titleTr,
    tierTitleEn: rank.titleEn,
    topCountries:
      cityCount > 0
        ? [
            {
              countryCode: "TR",
              countryName: isEn ? "Turkey" : "Türkiye",
              cityCount,
            },
          ]
        : [],
    pinCoords,
    visitedCountriesSummary: [
      {
        countryCode: "TR",
        countryName: isEn ? "Turkey" : "Türkiye",
        cityCount,
        totalDays: 0,
        visitCount: cityCount,
        cities: selectedProvinces.map((p) => p.name),
        pinCoords,
      },
    ],
    customShareUrl: isEn
      ? {
          displayUrl: "alltripx.com/map-maker",
          fullUrl: "https://alltripx.com/map-maker?mode=turkey",
          isPersonalMap: false,
        }
      : {
          displayUrl: "alltripx.com/haritam",
          fullUrl: "https://alltripx.com/haritam",
          isPersonalMap: false,
        },
    customKpis: [
      {
        label: isEn ? "PROVINCES / 81" : "İL / 81",
        value: `${cityCount}`,
        color: "#22d3ee",
        border: "rgba(34, 211, 238, 0.35)",
        bg: "rgba(6, 182, 212, 0.08)",
      },
      {
        label: isEn ? "TURKEY %" : "TÜRKİYE %",
        value: `%${turkeyPct}`,
        color: "#34d399",
        border: "rgba(52, 211, 153, 0.35)",
        bg: "rgba(16, 185, 129, 0.08)",
      },
      {
        label: isEn ? "REGIONS / 7" : "BÖLGE / 7",
        value: `${regionStats.coveredRegions} / 7`,
        color: "#a78bfa",
        border: "rgba(167, 139, 250, 0.35)",
        bg: "rgba(139, 92, 246, 0.08)",
      },
      {
        label: isEn ? "REMAINING" : "KALAN İL",
        value: `${remaining}`,
        color: "#94a3b8",
        border: "rgba(148, 163, 184, 0.35)",
        bg: "rgba(100, 116, 139, 0.10)",
      },
      {
        label: isEn ? "POTENTIAL PTS · SIGN UP" : "🏆 OLASI PUAN · KAYDOL",
        value: `+${rewards.potentialPoints.toLocaleString(numLocale)} P`,
        color: "#fbbf24",
        border: "rgba(251, 191, 36, 0.55)",
        bg: "rgba(245, 158, 11, 0.14)",
      },
      {
        label: isEn ? "EST. POOL SHARE · BY RANK" : "💸 OLASI PAY · PUAN SIRASI",
        value: isEn
          ? `~€${rewards.estimatedAnnualEur.toLocaleString("en-US")}`
          : `~${rewards.estimatedAnnualTry.toLocaleString("tr-TR")} ₺`,
        color: "#34d399",
        border: "rgba(52, 211, 153, 0.55)",
        bg: "rgba(16, 185, 129, 0.14)",
      },
    ],
    customCtaPrompt: isEn
      ? "Sign up free — seasonal rewards are shared by point rank!"
      : "Ücretsiz kaydol — sezon ödülleri puan sıralamasına göre dağılır!",
  };
}

/**
 * Dünya Ülkeleri üyeliksiz seçimlerinden 1080×1920 / 1080×1080 Story kart verisi üretir.
 */
export function buildGuestWorldShareCardData(
  selectedCodes: string[],
  rawDisplayName: string,
  locale: GuestLocale
): TravelerShareCardData {
  const isEn = locale === "en";
  const allCountries = getGuestWorldCountries();
  const codeSet = new Set(selectedCodes.map((c) => c.toUpperCase()));
  const selected = allCountries.filter((c) => codeSet.has(c.code));
  const countryCount = selected.length;
  const worldPct = computeWorldCoveragePercent(countryCount);
  const continentStats = computeWorldContinentStats(selectedCodes);
  const rank = getWorldRank(countryCount);
  const rewards = computeGuestPotentialRewards("world", countryCount);
  const cleanName = sanitizeGuestDisplayName(rawDisplayName);
  const remaining = Math.max(0, 195 - countryCount);
  const numLocale = isEn ? "en-US" : "tr-TR";

  const pinCoords: ShareCardPin[] = selected
    .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng) && (c.lat !== 0 || c.lng !== 0))
    .map((c) => ({
      lat: c.lat,
      lng: c.lng,
      city: isEn ? c.nameEn : c.nameTr,
      countryCode: c.code,
    }));

  const isHandle = cleanName.startsWith("@");
  const fullName = isHandle ? "" : cleanName;
  const username = isHandle ? cleanName.slice(1) : null;

  return {
    fullName,
    showFullName: Boolean(fullName),
    username,
    mapPrivacy: "private",
    baseCountry: "TR",
    countryCount,
    cityCount: countryCount,
    poiCount: 0,
    totalDays: 0,
    score: countryCount * 100,
    stars: rank.stars,
    tierIcon: rank.icon,
    tierTitleTr: rank.titleTr,
    tierTitleEn: rank.titleEn,
    topCountries: selected.slice(0, 6).map((c) => ({
      countryCode: c.code,
      countryName: isEn ? c.nameEn : c.nameTr,
      cityCount: 1,
    })),
    pinCoords,
    visitedCountriesSummary: selected.map((c) => ({
      countryCode: c.code,
      countryName: isEn ? c.nameEn : c.nameTr,
      cityCount: 1,
      totalDays: 0,
      visitCount: 1,
      cities: [isEn ? c.nameEn : c.nameTr],
      pinCoords:
        c.lat !== 0 || c.lng !== 0
          ? [{ lat: c.lat, lng: c.lng, city: isEn ? c.nameEn : c.nameTr, countryCode: c.code }]
          : [],
    })),
    customShareUrl: isEn
      ? {
          displayUrl: "alltripx.com/map-maker",
          fullUrl: "https://alltripx.com/map-maker?mode=world",
          isPersonalMap: false,
        }
      : {
          displayUrl: "alltripx.com/haritam",
          fullUrl: "https://alltripx.com/map-maker?mode=world",
          isPersonalMap: false,
        },
    customKpis: [
      {
        label: isEn ? "COUNTRIES" : "ÜLKE / 195",
        value: `${countryCount}`,
        color: "#22d3ee",
        border: "rgba(34, 211, 238, 0.35)",
        bg: "rgba(6, 182, 212, 0.08)",
      },
      {
        label: isEn ? "WORLD %" : "DÜNYA %",
        value: `%${worldPct}`,
        color: "#34d399",
        border: "rgba(52, 211, 153, 0.35)",
        bg: "rgba(16, 185, 129, 0.08)",
      },
      {
        label: isEn ? "CONTINENTS" : "KITA / 6",
        value: `${continentStats.coveredContinents} / 6`,
        color: "#a78bfa",
        border: "rgba(167, 139, 250, 0.35)",
        bg: "rgba(139, 92, 246, 0.08)",
      },
      {
        label: isEn ? "REMAINING" : "KALAN ÜLKE",
        value: `${remaining}`,
        color: "#94a3b8",
        border: "rgba(148, 163, 184, 0.35)",
        bg: "rgba(100, 116, 139, 0.10)",
      },
      {
        label: isEn ? "POTENTIAL PTS · SIGN UP" : "🏆 OLASI PUAN · KAYDOL",
        value: `+${rewards.potentialPoints.toLocaleString(numLocale)} P`,
        color: "#fbbf24",
        border: "rgba(251, 191, 36, 0.55)",
        bg: "rgba(245, 158, 11, 0.14)",
      },
      {
        label: isEn ? "EST. POOL SHARE · BY RANK" : "💸 OLASI PAY · PUAN SIRASI",
        value: isEn
          ? `~€${rewards.estimatedAnnualEur.toLocaleString("en-US")}`
          : `~${rewards.estimatedAnnualTry.toLocaleString("tr-TR")} ₺`,
        color: "#34d399",
        border: "rgba(52, 211, 153, 0.55)",
        bg: "rgba(16, 185, 129, 0.14)",
      },
    ],
    customCtaPrompt: isEn
      ? "Sign up free — seasonal rewards are shared by point rank!"
      : "Ücretsiz kaydol — sezon ödülleri puan sıralamasına göre dağılır!",
  };
}

/**
 * WhatsApp / Facebook / X / Instagram için viral meydan okuma metni üretir.
 */
export function buildGuestChallengeCaption(
  mode: GuestMapMode,
  count: number,
  locale: GuestLocale
): string {
  const isEn = locale === "en";
  if (mode === "turkey") {
    const pct = computeTurkeyCoveragePercent(count);
    const rank = getTurkeyRank(count);
    return isEn
      ? `I've visited ${count}/81 provinces of Turkey (${pct}%) — Rank: ${rank.icon} ${rank.titleEn}! 🇹🇷🗺️ How many have you been to? Make your free map in 20s 👉 https://alltripx.com/map-maker?mode=turkey`
      : `Türkiye'nin 81 ilinden ${count} tanesini (%${pct}) gezdim — Rütbem: ${rank.icon} ${rank.titleTr}! 🇹🇷🗺️ Sen kaç il gezdin? Üyeliksiz 20 saniyede haritanı çıkar 👉 https://alltripx.com/haritam`;
  }

  const pct = computeWorldCoveragePercent(count);
  const rank = getWorldRank(count);
  return isEn
    ? `I've explored ${count} countries (${pct}% of the world) — Rank: ${rank.icon} ${rank.titleEn}! 🌍✈️ How many have you visited? Build your free map in 20s 👉 https://alltripx.com/map-maker?mode=world`
    : `Dünyada ${count} ülke (%${pct}) gezdim — Rütbem: ${rank.icon} ${rank.titleTr}! 🌍✈️ Sen kaç ülke gezdin? Üyeliksiz 20 saniyede haritanı çıkar 👉 https://alltripx.com/map-maker?mode=world`;
}

/**
 * localStorage katı Zod doğrulama şeması (Kural 10)
 */
export const GuestMapStorageSchema = z.object({
  turkeyPlates: z.array(z.number().int().min(1).max(81)).max(81).default([]),
  worldCodes: z.array(z.string().min(1).max(16)).max(195).default([]),
  displayName: z.string().max(40).default(""),
});

export type GuestMapStorageState = z.infer<typeof GuestMapStorageSchema>;

export function parseStoredGuestMapState(raw: string | null): GuestMapStorageState {
  if (!raw) return { turkeyPlates: [], worldCodes: [], displayName: "" };
  try {
    const parsed = JSON.parse(raw);
    const result = GuestMapStorageSchema.safeParse(parsed);
    if (!result.success) {
      return { turkeyPlates: [], worldCodes: [], displayName: "" };
    }
    const validCodes = new Set(Object.keys(COUNTRY_TO_CONTINENT));
    return {
      turkeyPlates: Array.from(new Set(result.data.turkeyPlates)),
      worldCodes: Array.from(
        new Set(result.data.worldCodes.map((c) => c.toUpperCase()).filter((c) => validCodes.has(c)))
      ),
      displayName: sanitizeGuestDisplayName(result.data.displayName),
    };
  } catch {
    return { turkeyPlates: [], worldCodes: [], displayName: "" };
  }
}

/**
 * GeoJSON poligon halkalarını SVG path stringine dönüştürür.
 */
export function projectRingsToSvgPath(
  rings: number[][][],
  project: (lat: number, lng: number) => { x: number; y: number }
): string {
  const parts: string[] = [];
  for (const ring of rings) {
    if (!ring || ring.length < 3) continue;
    let d = "";
    for (let i = 0; i < ring.length; i++) {
      const [lng, lat] = ring[i];
      const { x, y } = project(lat, lng);
      d += i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : `L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    parts.push(`${d}Z`);
  }
  return parts.join(" ");
}
