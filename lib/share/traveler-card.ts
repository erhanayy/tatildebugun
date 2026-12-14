import QRCode from "qrcode";

export type ShareCardFormat = "story" | "square";
export type ShareCardScope = "all" | "international" | "domestic" | "country";

export interface ShareCardPin {
  lat: number;
  lng: number;
  city: string;
  countryCode: string;
}

export interface VisitedCountrySummary {
  countryCode: string;
  countryName: string;
  cityCount: number;
  totalDays: number;
  visitCount: number;
  cities: string[];
  pinCoords: ShareCardPin[];
}

export interface TravelerShareCardData {
  fullName: string;
  showFullName: boolean;
  username: string | null;
  mapPrivacy: string;
  baseCountry?: string | null;
  countryCount: number;
  cityCount: number;
  poiCount: number;
  totalDays: number;
  score: number;
  stars: number;
  tierIcon: string;
  tierTitleTr: string;
  tierTitleEn: string;
  topCountries: Array<{
    countryCode: string;
    countryName: string;
    cityCount: number;
  }>;
  pinCoords: ShareCardPin[];
  visitedCountriesSummary?: VisitedCountrySummary[];
  seasonYear?: number;
  /** İsteğe bağlı özel paylaşım linki / QR hedefi (ör. üyeliksiz /haritam viral kartları) */
  customShareUrl?: {
    displayUrl: string;
    fullUrl: string;
    isPersonalMap?: boolean;
  };
  /** İsteğe bağlı özel 4'lü KPI kutuları (ör. üyeliksiz harita modunda Bölge / Kalan İl) */
  customKpis?: Array<{
    label: string;
    value: string;
    color: string;
    border: string;
    bg: string;
  }>;
  /** İsteğe bağlı özel alt meydan okuma metni */
  customCtaPrompt?: string;
}

/** ISO_A2 -> Array of polygon outer rings ([lng, lat][]) */
export type CountryPolygonsMap = Record<string, number[][][]>;

export const SHARE_CARD_DIMENSIONS: Record<ShareCardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

export function normalizeCountryKey(code?: string | null): string {
  const clean = (code || "").trim().toUpperCase();
  if (!clean) return "";
  if (clean === "KKTC" || clean === "TRNC") return "KKTC";
  if (clean.startsWith("GB-")) return "GB";
  return clean;
}

export function countryCodeToFlagEmoji(code: string): string {
  const clean = code.trim().toUpperCase().split("-")[0];
  if (clean === "KKTC") return "🇹🇷";
  if (!/^[A-Z]{2}$/.test(clean)) return "🌍";
  const first = 0x1f1e6 + (clean.charCodeAt(0) - 65);
  const second = 0x1f1e6 + (clean.charCodeAt(1) - 65);
  return String.fromCodePoint(first, second);
}

/**
 * Kural 11 (Sıfır PII): Kullanıcı adını gizlediyse kartta kesinlikle gerçek ad-soyad gösterilmez.
 */
export function buildSafeCardDisplayName(
  data: Pick<TravelerShareCardData, "fullName" | "showFullName" | "username">,
  locale: "tr" | "en"
): string {
  if (data.showFullName && data.fullName.trim()) {
    return data.fullName.trim();
  }
  if (data.username && data.username.trim()) {
    return `@${data.username.trim()}`;
  }
  return locale === "en" ? "AllTripX Explorer" : "AllTripX Gezgini";
}

/**
 * Yalnızca `mapPrivacy === "public"` ve `@username` tanımlıysa kişisel harita linkini döndürür.
 */
export function buildSafeCardShareUrl(
  data: Pick<TravelerShareCardData, "username" | "mapPrivacy" | "customShareUrl">
): { displayUrl: string; fullUrl: string; isPersonalMap: boolean } {
  if (data.customShareUrl?.displayUrl && data.customShareUrl?.fullUrl) {
    return {
      displayUrl: data.customShareUrl.displayUrl,
      fullUrl: data.customShareUrl.fullUrl,
      isPersonalMap: Boolean(data.customShareUrl.isPersonalMap),
    };
  }
  const cleanUser = data.username?.trim().replace(/^@/, "") || "";
  if (data.mapPrivacy === "public" && cleanUser) {
    return {
      displayUrl: `alltripx.com/u/@${cleanUser}`,
      fullUrl: `https://alltripx.com/u/@${cleanUser}`,
      isPersonalMap: true,
    };
  }
  return {
    displayUrl: "alltripx.com",
    fullUrl: "https://alltripx.com",
    isPersonalMap: false,
  };
}

export function computeWorldCoveragePercent(countryCount: number): number {
  if (!Number.isFinite(countryCount) || countryCount <= 0) return 0;
  return Math.min(100, Math.round((countryCount / 195) * 1000) / 10);
}

export function computeTurkeyCoveragePercent(cityCount: number): number {
  if (!Number.isFinite(cityCount) || cityCount <= 0) return 0;
  return Math.min(100, Math.round((cityCount / 81) * 1000) / 10);
}

/**
 * Enlem/boylam koordinatını dünya haritası kutusu piksel koordinatına projekte eder.
 */
export function projectLatLngToMapBox(
  lat: number,
  lng: number,
  box: { x: number; y: number; width: number; height: number }
): { px: number; py: number } {
  const clampedLng = Math.max(-180, Math.min(180, lng));
  const clampedLat = Math.max(-58, Math.min(78, lat));
  const nx = (clampedLng + 180) / 360;
  const ny = (78 - clampedLat) / (78 - -58);
  return {
    px: box.x + nx * box.width,
    py: box.y + ny * box.height,
  };
}

function getPolygonBBox(ring: number[][]) {
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of ring) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const width = Math.max(0.01, maxLng - minLng);
  const height = Math.max(0.01, maxLat - minLat);
  return {
    minLng,
    maxLng,
    minLat,
    maxLat,
    centerLng: (minLng + maxLng) / 2,
    centerLat: (minLat + maxLat) / 2,
    area: width * height,
  };
}

/**
 * Fransa (Fransız Guyanası), ABD (Alaska/Hawaii) veya Hollanda gibi denizaşırı topraklara sahip
 * ülkelerde ana karaya + kullanıcının gerçekten pinlediği adalara odaklanır.
 */
export function selectDisplayPolygonsForCountry(
  polygons: number[][][],
  pins: ShareCardPin[]
): number[][][] {
  if (polygons.length <= 1) return polygons;

  const meta = polygons.map((ring) => ({ ring, box: getPolygonBBox(ring) }));
  // En büyük alanlı poligon (ana kara)
  meta.sort((a, b) => b.box.area - a.box.area);
  const main = meta[0];

  const kept: number[][][] = [main.ring];
  for (let i = 1; i < meta.length; i++) {
    const candidate = meta[i];
    const distFromMain = Math.hypot(
      candidate.box.centerLng - main.box.centerLng,
      candidate.box.centerLat - main.box.centerLat
    );
    const hasNearbyPin = pins.some(
      (p) => Math.hypot(p.lng - candidate.box.centerLng, p.lat - candidate.box.centerLat) <= 7
    );

    // Ana karaya 14° içindeki komşu adalar (Trakya, Sicilya, Sardinya, Korsika, Girit, Hokkaido, K. İrlanda)
    // veya kullanıcının bizzat pinlediği bölgeler dahil edilir.
    if (distFromMain <= 14 || hasNearbyPin) {
      kept.push(candidate.ring);
    }
  }
  return kept;
}

/**
 * Tek bir ülkenin poligonları + pinleri için en-boy oranını (cos(lat)) %100 koruyan
 * otomatik yakınlaştırma projeksiyonu üretir (ülke kesinlikle yamulmaz!).
 */
export function createCountryProjector(
  polygons: number[][][],
  pins: ShareCardPin[],
  box: { x: number; y: number; width: number; height: number }
): (lat: number, lng: number) => { px: number; py: number } {
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const ring of polygons) {
    for (const [lng, lat] of ring) {
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  for (const p of pins) {
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
  }

  if (!Number.isFinite(minLng)) {
    return (lat, lng) => projectLatLngToMapBox(lat, lng, box);
  }

  // Kenarlara nefes payı ekle
  const spanLng = Math.max(1.2, maxLng - minLng);
  const spanLat = Math.max(1.2, maxLat - minLat);
  const padLng = spanLng * 0.08;
  const padLat = spanLat * 0.1;
  minLng -= padLng;
  maxLng += padLng;
  minLat -= padLat;
  maxLat += padLat;

  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.25, Math.cos(midLatRad));

  const geoW = (maxLng - minLng) * cosLat;
  const geoH = maxLat - minLat;

  const scale = Math.min(box.width / geoW, box.height / geoH);
  const drawW = geoW * scale;
  const drawH = geoH * scale;
  const offsetX = box.x + (box.width - drawW) / 2;
  const offsetY = box.y + (box.height - drawH) / 2;

  return (lat: number, lng: number) => ({
    px: offsetX + (lng - minLng) * cosLat * scale,
    py: offsetY + (maxLat - lat) * scale,
  });
}

export interface ScopedCardView {
  scope: ShareCardScope;
  mapMode: "world" | "country";
  focusCountryCode: string | null;
  focusCountryName: string | null;
  highlightedCountryCodes: string[];
  pins: ShareCardPin[];
  headerBadge: string;
  displayName: string;
  handleText: string | null;
  tierBadge: string;
  starsText: string;
  coveragePillText: string;
  mapLabel: string;
  kpis: Array<{
    label: string;
    value: string;
    color: string;
    border: string;
    bg: string;
  }>;
  chipsTitle: string;
  chips: string[];
  ctaPrompt: string;
  shareCaption: string;
  shareUrl: { displayUrl: string; fullUrl: string; isPersonalMap: boolean };
}

export function resolveScopedCardView(
  data: TravelerShareCardData,
  scope: ShareCardScope,
  selectedCountryCode: string | null,
  locale: "tr" | "en"
): ScopedCardView {
  const isEn = locale === "en";
  const numLocale = isEn ? "en-US" : "tr-TR";
  const year = data.seasonYear || new Date().getFullYear();
  const displayName = buildSafeCardDisplayName(data, locale);
  const shareUrl = buildSafeCardShareUrl(data);
  const tierTitle = isEn ? data.tierTitleEn : data.tierTitleTr;
  const handleText =
    data.username && data.showFullName ? `@${data.username.replace(/^@/, "")}` : null;

  const summaryList = data.visitedCountriesSummary || [];
  const homeCode = normalizeCountryKey(data.baseCountry || "TR") || "TR";

  const starsText =
    data.stars > 0
      ? `${"★".repeat(Math.min(5, data.stars))} ${data.stars} ${isEn ? "Star Explorer" : "Yıldızlı Gezgin"}`
      : isEn
        ? "★ Rising Explorer"
        : "★ Yeni Kaşif";

  // 1. YURTİÇİ veya ÖZEL ÜLKE MODU (Tek Ülke Haritası!)
  if (scope === "domestic" || scope === "country") {
    const targetCode =
      scope === "domestic"
        ? homeCode
        : normalizeCountryKey(selectedCountryCode || summaryList[0]?.countryCode || homeCode);

    const match = summaryList.find((c) => normalizeCountryKey(c.countryCode) === targetCode);
    const countryName =
      match?.countryName ||
      (targetCode === "TR" ? (isEn ? "Turkey" : "Türkiye") : targetCode);
    const flag = countryCodeToFlagEmoji(targetCode);
    const cityCount = match?.cityCount || 0;
    const totalDays = match?.totalDays || 0;
    const visitCount = match?.visitCount || 0;
    const pins = match?.pinCoords || [];
    const cities = match?.cities || [];
    const isTurkey = targetCode === "TR";

    const turkeyPct = computeTurkeyCoveragePercent(cityCount);
    const coveragePillText = isTurkey
      ? isEn
        ? `${cityCount} / 81 Provinces (${turkeyPct}%)`
        : `${cityCount} / 81 İl (%${turkeyPct} Türkiye)`
      : `${flag} ${countryName} · ${cityCount} ${isEn ? "Cities" : "Şehir"}`;

    const kpis = isTurkey
      ? [
          {
            label: isEn ? "PROVINCES / 81" : "İL / 81",
            value: `${cityCount}`,
            color: "#22d3ee",
            border: "rgba(34, 211, 238, 0.35)",
            bg: "rgba(6, 182, 212, 0.08)",
          },
          {
            label: isEn ? "TURKEY COVERAGE" : "TÜRKİYE %",
            value: `%${turkeyPct}`,
            color: "#34d399",
            border: "rgba(52, 211, 153, 0.35)",
            bg: "rgba(16, 185, 129, 0.08)",
          },
          {
            label: isEn ? "TRAVEL DAYS" : "SEYAHAT GÜNÜ",
            value: totalDays.toLocaleString(numLocale),
            color: "#a78bfa",
            border: "rgba(167, 139, 250, 0.35)",
            bg: "rgba(139, 92, 246, 0.08)",
          },
          {
            label: isEn ? "CHECK-INS / PINS" : "ZİYARET / PİN",
            value: visitCount.toLocaleString(numLocale),
            color: "#fbbf24",
            border: "rgba(251, 191, 36, 0.35)",
            bg: "rgba(245, 158, 11, 0.08)",
          },
        ]
      : [
          {
            label: isEn ? "CITIES VISITED" : "GEZİLEN ŞEHİR",
            value: cityCount.toLocaleString(numLocale),
            color: "#22d3ee",
            border: "rgba(34, 211, 238, 0.35)",
            bg: "rgba(6, 182, 212, 0.08)",
          },
          {
            label: isEn ? "TRAVEL DAYS" : "SEYAHAT GÜNÜ",
            value: totalDays.toLocaleString(numLocale),
            color: "#34d399",
            border: "rgba(52, 211, 153, 0.35)",
            bg: "rgba(16, 185, 129, 0.08)",
          },
          {
            label: isEn ? "VISITS / PINS" : "ZİYARET / PİN",
            value: visitCount.toLocaleString(numLocale),
            color: "#a78bfa",
            border: "rgba(167, 139, 250, 0.35)",
            bg: "rgba(139, 92, 246, 0.08)",
          },
          {
            label: isEn ? "EXPLORER PTS" : "GEZGİN PUANI",
            value: data.score.toLocaleString(numLocale),
            color: "#fbbf24",
            border: "rgba(251, 191, 36, 0.35)",
            bg: "rgba(245, 158, 11, 0.08)",
          },
        ];

    const scopeLabel =
      scope === "domestic"
        ? isEn
          ? `${countryName.toUpperCase()} DOMESTIC CARD`
          : `${countryName.toLocaleUpperCase("tr-TR")} YURTİÇİ KARNESİ`
        : isEn
          ? `${countryName.toUpperCase()} TRAVEL CARD`
          : `${countryName.toLocaleUpperCase("tr-TR")} GEZİ KARNESİ`;

    return {
      scope,
      mapMode: "country",
      focusCountryCode: targetCode,
      focusCountryName: countryName,
      highlightedCountryCodes: [targetCode],
      pins,
      headerBadge: `ALLTRIPX · ${year} ${scopeLabel}`,
      displayName,
      handleText,
      tierBadge: `${data.tierIcon} ${tierTitle}`,
      starsText,
      coveragePillText,
      mapLabel: `${flag} ${countryName.toLocaleUpperCase(isEn ? "en-US" : "tr-TR")} ${
        isEn ? "ROUTE MAP" : "GEZİ HARİTASI"
      }`,
      kpis: data.customKpis && data.customKpis.length > 0 ? data.customKpis : kpis,
      chipsTitle: isEn ? "EXPLORED CITIES" : "GEZİLEN ŞEHİRLER",
      chips: cities.slice(0, 6).map((c) => `📍 ${c}`),
      ctaPrompt:
        data.customCtaPrompt ||
        (isTurkey
          ? isEn
            ? "How many of Turkey's 81 provinces have you explored?"
            : "Sen Türkiye'nin 81 ilinden kaçını gezdin?"
          : isEn
            ? `How many cities in ${countryName} have you explored?`
            : `Sen ${countryName} içinde kaç şehir gezdin?`),
      shareCaption: isTurkey
        ? isEn
          ? `My AllTripX Turkey Map 🇹🇷 ${cityCount}/81 Provinces (${turkeyPct}%) · ${totalDays} Days — ${shareUrl.fullUrl}`
          : `AllTripX Türkiye Haritam 🇹🇷 ${cityCount}/81 İl (%${turkeyPct}) · ${totalDays} Gün — ${shareUrl.fullUrl}`
        : isEn
          ? `My AllTripX ${countryName} Map ${flag} ${cityCount} Cities · ${totalDays} Days — ${shareUrl.fullUrl}`
          : `AllTripX ${countryName} Haritam ${flag} ${cityCount} Şehir · ${totalDays} Gün — ${shareUrl.fullUrl}`,
      shareUrl,
    };
  }

  // 2. YURTDIŞI MODU (Ana Ülke Hariç Dünya Haritası!)
  if (scope === "international") {
    const abroadList = summaryList.filter(
      (c) => normalizeCountryKey(c.countryCode) !== homeCode
    );
    const abroadCountries = abroadList.length;
    const abroadCities = abroadList.reduce((acc, c) => acc + c.cityCount, 0);
    const abroadDays = abroadList.reduce((acc, c) => acc + c.totalDays, 0);
    const abroadVisits = abroadList.reduce((acc, c) => acc + c.visitCount, 0);
    const abroadPins = abroadList.flatMap((c) => c.pinCoords);
    const highlighted = abroadList.map((c) => normalizeCountryKey(c.countryCode));
    const worldPct = computeWorldCoveragePercent(abroadCountries);

    return {
      scope: "international",
      mapMode: "world",
      focusCountryCode: null,
      focusCountryName: null,
      highlightedCountryCodes: highlighted,
      pins: abroadPins,
      headerBadge: isEn
        ? `ALLTRIPX · ${year} INTERNATIONAL CARD`
        : `ALLTRIPX · ${year} YURTDIŞI KARNESİ`,
      displayName,
      handleText,
      tierBadge: `${data.tierIcon} ${tierTitle}`,
      starsText,
      coveragePillText: isEn
        ? `${abroadCountries} Countries Abroad (${worldPct}%)`
        : `${abroadCountries} Yurtdışı Ülke (%${worldPct})`,
      mapLabel: isEn ? "MY INTERNATIONAL MAP" : "YURTDIŞI KEŞİF HARİTAM",
      kpis: [
        {
          label: isEn ? "ABROAD COUNTRIES" : "YURTDIŞI ÜLKE",
          value: abroadCountries.toLocaleString(numLocale),
          color: "#22d3ee",
          border: "rgba(34, 211, 238, 0.35)",
          bg: "rgba(6, 182, 212, 0.08)",
        },
        {
          label: isEn ? "ABROAD CITIES" : "YURTDIŞI ŞEHİR",
          value: abroadCities.toLocaleString(numLocale),
          color: "#34d399",
          border: "rgba(52, 211, 153, 0.35)",
          bg: "rgba(16, 185, 129, 0.08)",
        },
        {
          label: isEn ? "DAYS ABROAD" : "YURTDIŞI GÜN",
          value: abroadDays.toLocaleString(numLocale),
          color: "#a78bfa",
          border: "rgba(167, 139, 250, 0.35)",
          bg: "rgba(139, 92, 246, 0.08)",
        },
        {
          label: isEn ? "ABROAD VISITS" : "YURTDIŞI PİN",
          value: abroadVisits.toLocaleString(numLocale),
          color: "#fbbf24",
          border: "rgba(251, 191, 36, 0.35)",
          bg: "rgba(245, 158, 11, 0.08)",
        },
      ],
      chipsTitle: isEn ? "TOP INTERNATIONAL DESTINATIONS" : "EN ÇOK GEZİLEN YURTDIŞI ÜLKELER",
      chips: abroadList
        .slice(0, 5)
        .map((c) => `${countryCodeToFlagEmoji(c.countryCode)} ${c.countryName}`),
      ctaPrompt: isEn
        ? "How many countries abroad have you explored?"
        : "Sen yurtdışında kaç ülke gezdin? Haritanı oluştur!",
      shareCaption: isEn
        ? `My AllTripX International Map ✈️ ${abroadCountries} Countries · ${abroadCities} Cities · ${abroadDays} Days — ${shareUrl.fullUrl}`
        : `AllTripX Yurtdışı Gezi Haritam ✈️ ${abroadCountries} Ülke · ${abroadCities} Şehir · ${abroadDays} Gün — ${shareUrl.fullUrl}`,
      shareUrl,
    };
  }

  // 3. TÜMÜ MODU (Genel Dünya Haritası)
  const worldPct = computeWorldCoveragePercent(data.countryCount);
  const allHighlighted =
    summaryList.length > 0
      ? summaryList.map((c) => normalizeCountryKey(c.countryCode))
      : Array.from(new Set(data.pinCoords.map((p) => normalizeCountryKey(p.countryCode))));

  return {
    scope: "all",
    mapMode: "world",
    focusCountryCode: null,
    focusCountryName: null,
    highlightedCountryCodes: allHighlighted,
    pins: data.pinCoords,
    headerBadge: isEn ? `ALLTRIPX · ${year} TRAVELER CARD` : `ALLTRIPX · ${year} GEZGİN KARNESİ`,
    displayName,
    handleText,
    tierBadge: `${data.tierIcon} ${tierTitle}`,
    starsText,
    coveragePillText: isEn ? `${worldPct}% of World` : `Dünyanın %${worldPct}'i`,
    mapLabel: isEn ? "MY EXPLORED WORLD" : "KEŞFETTİĞİM DÜNYA",
    kpis:
      data.customKpis && data.customKpis.length > 0
        ? data.customKpis
        : [
            {
              label: isEn ? "COUNTRIES" : "ÜLKE",
              value: data.countryCount.toLocaleString(numLocale),
              color: "#22d3ee",
              border: "rgba(34, 211, 238, 0.35)",
              bg: "rgba(6, 182, 212, 0.08)",
            },
            {
              label: isEn ? "CITIES" : "ŞEHİR",
              value: data.cityCount.toLocaleString(numLocale),
              color: "#34d399",
              border: "rgba(52, 211, 153, 0.35)",
              bg: "rgba(16, 185, 129, 0.08)",
            },
            {
              label:
                data.poiCount > 0
                  ? isEn
                    ? "LANDMARKS"
                    : "MEKAN"
                  : isEn
                    ? "TRAVEL DAYS"
                    : "SEYAHAT GÜNÜ",
              value: (data.poiCount > 0 ? data.poiCount : data.totalDays).toLocaleString(numLocale),
              color: "#a78bfa",
              border: "rgba(167, 139, 250, 0.35)",
              bg: "rgba(139, 92, 246, 0.08)",
            },
            {
              label: isEn ? "EXPLORER PTS" : "GEZGİN PUANI",
              value: data.score.toLocaleString(numLocale),
              color: "#fbbf24",
              border: "rgba(251, 191, 36, 0.35)",
              bg: "rgba(245, 158, 11, 0.08)",
            },
          ],
    chipsTitle: isEn ? "TOP DESTINATIONS" : "EN ÇOK GEZİLENLER",
    chips: data.topCountries
      .slice(0, 5)
      .map((c) => `${countryCodeToFlagEmoji(c.countryCode)} ${c.countryName}`),
    ctaPrompt:
      data.customCtaPrompt ||
      (isEn
        ? "How many countries have you explored?"
        : "Sen kaç ülke gezdin? Dünyanı haritala & yarış!"),
    shareCaption: isEn
      ? `My AllTripX Traveler Card 🌍 ${data.countryCount} Countries · ${data.cityCount} Cities · ${data.score.toLocaleString("en-US")} pts — ${shareUrl.fullUrl}`
      : `AllTripX Gezgin Karnem 🌍 ${data.countryCount} Ülke · ${data.cityCount} Şehir · ${data.score.toLocaleString("tr-TR")} Puan — ${shareUrl.fullUrl}`,
    shareUrl,
  };
}

/** Geriye dönük uyumluluk için genel metin yardımcısı */
export function getShareCardCopy(
  data: TravelerShareCardData,
  locale: "tr" | "en",
  scope: ShareCardScope = "all",
  selectedCountryCode: string | null = null
) {
  const view = resolveScopedCardView(data, scope, selectedCountryCode, locale);
  return {
    headerBadge: view.headerBadge,
    displayName: view.displayName,
    handleText: view.handleText,
    tierBadge: view.tierBadge,
    starsText: view.starsText,
    worldCoverageText: view.coveragePillText,
    mapLabel: view.mapLabel,
    statCountries: view.kpis[0].label,
    ctaPrompt: view.ctaPrompt,
    shareCaption: view.shareCaption,
    shareUrl: view.shareUrl,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Verilen HTTPS URL için taranabilir QR kod matrisi üretir (senkron, harici API yok).
 */
export function buildQrMatrix(url: string): { size: number; data: Uint8Array } | null {
  if (!url || !url.startsWith("https://")) return null;
  try {
    const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
    return { size: qr.modules.size, data: qr.modules.data };
  } catch {
    return null;
  }
}

function drawQrBadge(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  boxSize: number
) {
  const matrix = buildQrMatrix(url);
  if (!matrix) return;

  drawRoundedRect(ctx, x, y, boxSize, boxSize, 20);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(34, 211, 238, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const quiet = Math.round(boxSize * 0.09);
  const inner = boxSize - quiet * 2;
  const cell = inner / matrix.size;

  ctx.fillStyle = "#020617";
  for (let row = 0; row < matrix.size; row++) {
    for (let col = 0; col < matrix.size; col++) {
      if (matrix.data[row * matrix.size + col]) {
        ctx.fillRect(
          x + quiet + col * cell,
          y + quiet + row * cell,
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }
}

/**
 * 1080×1920 (Story) veya 1080×1080 (Kare) PNG Gezgin Hikaye Kartı çizer.
 * `worldPolygons` verildiğinde Dünya modunda gezilen ülkeleri gerçek sınırlarıyla renklendirir,
 * Yurtiçi / Özel Ülke modunda ise o ülkenin gerçek sınır haritasına otomatik yakınlaşıp şehir pinlerini çizer!
 */
export function renderTravelerShareCardCanvas(
  canvas: HTMLCanvasElement,
  data: TravelerShareCardData,
  format: ShareCardFormat,
  locale: "tr" | "en",
  scope: ShareCardScope = "all",
  selectedCountryCode: string | null = null,
  worldPolygons: CountryPolygonsMap | null = null
) {
  const { width, height } = SHARE_CARD_DIMENSIONS[format];
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const isStory = format === "story";
  const view = resolveScopedCardView(data, scope, selectedCountryCode, locale);
  const fontSans =
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

  // 1. Arka Plan Koyu Kozmik Gradyan
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#020617");
  bg.addColorStop(0.5, "#0b152a");
  bg.addColorStop(1, "#041f24");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Ambient Neon Işık Halkaları
  const glow1 = ctx.createRadialGradient(
    width * 0.18,
    height * 0.14,
    10,
    width * 0.18,
    height * 0.14,
    480
  );
  glow1.addColorStop(0, "rgba(34, 211, 238, 0.22)");
  glow1.addColorStop(1, "rgba(34, 211, 238, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(
    width * 0.85,
    height * 0.78,
    10,
    width * 0.85,
    height * 0.78,
    520
  );
  glow2.addColorStop(0, "rgba(16, 185, 129, 0.20)");
  glow2.addColorStop(1, "rgba(16, 185, 129, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  drawRoundedRect(ctx, 28, 28, width - 56, height - 56, 48);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const padX = 72;
  const contentW = width - padX * 2;
  let cursorY = isStory ? 96 : 64;

  // 3. Üst Marka & Kapsam Rozeti
  ctx.font = `800 ${isStory ? 24 : 20}px ${fontSans}`;
  const badgeText = `🌴  ${view.headerBadge}`;
  const badgeW = Math.min(contentW, ctx.measureText(badgeText).width + 58);
  const badgeH = isStory ? 56 : 46;
  const badgeX = (width - badgeW) / 2;

  drawRoundedRect(ctx, badgeX, cursorY, badgeW, badgeH, 28);
  ctx.fillStyle = "rgba(6, 182, 212, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(34, 211, 238, 0.42)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#67e8f9";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(badgeText, width / 2, cursorY + badgeH / 2 + 1);

  cursorY += badgeH + (isStory ? 50 : 28);

  // 4. Gezgin Adı + Rütbe / Yıldız / Kapsam Hapları
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 ${isStory ? 64 : 48}px ${fontSans}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const maxName =
    view.displayName.length > 22 ? `${view.displayName.slice(0, 21)}…` : view.displayName;
  ctx.fillText(maxName, width / 2, cursorY + (isStory ? 44 : 32));
  cursorY += isStory ? 64 : 46;

  if (view.handleText) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = `700 ${isStory ? 26 : 20}px ${fontSans}`;
    ctx.fillText(view.handleText, width / 2, cursorY + 18);
    cursorY += isStory ? 44 : 30;
  } else {
    cursorY += 10;
  }

  const pills = [
    {
      text: view.tierBadge,
      bg: "rgba(34, 211, 238, 0.14)",
      border: "rgba(34, 211, 238, 0.4)",
      color: "#a5f3fc",
    },
    {
      text: view.starsText,
      bg: "rgba(245, 158, 11, 0.16)",
      border: "rgba(251, 191, 36, 0.45)",
      color: "#fcd34d",
    },
    {
      text: view.coveragePillText,
      bg: "rgba(16, 185, 129, 0.16)",
      border: "rgba(52, 211, 153, 0.4)",
      color: "#6ee7b7",
    },
  ];

  ctx.font = `800 ${isStory ? 22 : 18}px ${fontSans}`;
  const pillH = isStory ? 46 : 38;
  const pillGap = 12;
  const pillWidths = pills.map((p) => ctx.measureText(p.text).width + 34);
  const totalPillsW = pillWidths.reduce((a, b) => a + b, 0) + pillGap * (pills.length - 1);

  if (totalPillsW <= contentW) {
    let pxStart = (width - totalPillsW) / 2;
    pills.forEach((p, idx) => {
      const pw = pillWidths[idx];
      drawRoundedRect(ctx, pxStart, cursorY, pw, pillH, 23);
      ctx.fillStyle = p.bg;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = p.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.text, pxStart + pw / 2, cursorY + pillH / 2 + 1);
      pxStart += pw + pillGap;
    });
    cursorY += pillH + (isStory ? 48 : 26);
  } else {
    // Geniş metinlerde 2 hap üstte + kapsama hapı altta temiz yerleşim
    const topW = pillWidths[0] + pillGap + pillWidths[1];
    let pxTop = (width - topW) / 2;
    [0, 1].forEach((idx) => {
      const p = pills[idx];
      const pw = pillWidths[idx];
      drawRoundedRect(ctx, pxTop, cursorY, pw, pillH, 23);
      ctx.fillStyle = p.bg;
      ctx.fill();
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.text, pxTop + pw / 2, cursorY + pillH / 2 + 1);
      pxTop += pw + pillGap;
    });
    cursorY += pillH + 10;
    const p2 = pills[2];
    const pw2 = Math.min(contentW, pillWidths[2]);
    const px2 = (width - pw2) / 2;
    drawRoundedRect(ctx, px2, cursorY, pw2, pillH, 23);
    ctx.fillStyle = p2.bg;
    ctx.fill();
    ctx.strokeStyle = p2.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = p2.color;
    ctx.fillText(p2.text, width / 2, cursorY + pillH / 2 + 1);
    cursorY += pillH + (isStory ? 34 : 20);
  }

  // 5. Harita Kutusu (Dünya Haritası VEYA Odak Ülke Haritası!)
  const mapH = isStory ? 530 : 320;
  const mapBox = { x: padX, y: cursorY, width: contentW, height: mapH };

  drawRoundedRect(ctx, mapBox.x, mapBox.y, mapBox.width, mapBox.height, 36);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(51, 65, 85, 0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  drawRoundedRect(ctx, mapBox.x, mapBox.y, mapBox.width, mapBox.height, 36);
  ctx.clip();

  // Koordinat ızgarası
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const gx = mapBox.x + (mapBox.width / 6) * i;
    ctx.beginPath();
    ctx.moveTo(gx, mapBox.y);
    ctx.lineTo(gx, mapBox.y + mapBox.height);
    ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const gy = mapBox.y + (mapBox.height / 4) * i;
    ctx.beginPath();
    ctx.moveTo(mapBox.x, gy);
    ctx.lineTo(mapBox.x + mapBox.width, gy);
    ctx.stroke();
  }

  const innerMap = {
    x: mapBox.x + 32,
    y: mapBox.y + 56,
    width: mapBox.width - 64,
    height: mapBox.height - 84,
  };

  let projectedPins: Array<ShareCardPin & { px: number; py: number }> = [];

  if (view.mapMode === "country" && view.focusCountryCode && worldPolygons) {
    const rawPolys = worldPolygons[view.focusCountryCode] || [];
    const displayPolys = selectDisplayPolygonsForCountry(rawPolys, view.pins);
    const project = createCountryProjector(displayPolys, view.pins, innerMap);

    // Ülke gölge parıltısı
    ctx.save();
    ctx.shadowColor = "rgba(34, 211, 238, 0.35)";
    ctx.shadowBlur = 24;
    const countryFill = ctx.createLinearGradient(
      innerMap.x,
      innerMap.y,
      innerMap.x + innerMap.width,
      innerMap.y + innerMap.height
    );
    countryFill.addColorStop(0, "rgba(14, 116, 144, 0.42)");
    countryFill.addColorStop(1, "rgba(16, 185, 129, 0.32)");
    ctx.fillStyle = countryFill;
    ctx.strokeStyle = "rgba(103, 232, 249, 0.85)";
    ctx.lineWidth = 2.5;

    for (const ring of displayPolys) {
      ctx.beginPath();
      ring.forEach(([lng, lat], idx) => {
        const pt = project(lat, lng);
        if (idx === 0) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    projectedPins = view.pins.slice(0, 81).map((pin) => ({
      ...pin,
      ...project(pin.lat, pin.lng),
    }));
  } else {
    // Dünya Haritası (Gerçek 175 Ülke Poligonları + Gezilen Ülkeler Zümrüt/Turkuaz Boyalı!)
    const highlightedSet = new Set(view.highlightedCountryCodes);

    if (worldPolygons) {
      for (const [iso, polys] of Object.entries(worldPolygons)) {
        const isVisited = highlightedSet.has(iso);
        ctx.fillStyle = isVisited ? "rgba(16, 185, 129, 0.55)" : "rgba(51, 65, 85, 0.58)";
        ctx.strokeStyle = isVisited ? "rgba(103, 232, 249, 0.85)" : "rgba(100, 116, 139, 0.35)";
        ctx.lineWidth = isVisited ? 1.6 : 0.9;

        for (const ring of polys) {
          ctx.beginPath();
          ring.forEach(([lng, lat], idx) => {
            const pt = projectLatLngToMapBox(lat, lng, innerMap);
            if (idx === 0) ctx.moveTo(pt.px, pt.py);
            else ctx.lineTo(pt.px, pt.py);
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    projectedPins = view.pins.slice(0, 80).map((pin) => ({
      ...pin,
      ...projectLatLngToMapBox(pin.lat, pin.lng, innerMap),
    }));
  }

  // Rota kavisleri (Dünya modunda veya tek ülkede ilk 12 şehir)
  if (projectedPins.length > 1) {
    ctx.strokeStyle = "rgba(34, 211, 238, 0.30)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    for (let i = 0; i < Math.min(projectedPins.length - 1, 12); i++) {
      const a = projectedPins[i];
      const b = projectedPins[i + 1];
      const midX = (a.px + b.px) / 2;
      const midY = Math.min(a.py, b.py) - 22;
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.quadraticCurveTo(midX, midY, b.px, b.py);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Parlayan Cyan Pinler
  for (const pt of projectedPins) {
    const halo = ctx.createRadialGradient(pt.px, pt.py, 2, pt.px, pt.py, 22);
    halo.addColorStop(0, "rgba(34, 211, 238, 0.9)");
    halo.addColorStop(1, "rgba(34, 211, 238, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pt.px, pt.py, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.arc(pt.px, pt.py, view.mapMode === "country" ? 7.5 : 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(pt.px, pt.py, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tek Ülke modunda çakışmasız Şehir Etiketleri (maks 10 etiket)
  if (view.mapMode === "country" && projectedPins.length > 0) {
    ctx.font = `800 ${isStory ? 19 : 16}px ${fontSans}`;
    ctx.textBaseline = "middle";
    const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    for (const pt of projectedPins.slice(0, 14)) {
      if (placedBoxes.length >= 10) break;
      const label = pt.city.length > 15 ? `${pt.city.slice(0, 14)}…` : pt.city;
      const lw = ctx.measureText(label).width + 18;
      const lh = isStory ? 28 : 24;
      let lx = pt.px + 12;
      if (lx + lw > mapBox.x + mapBox.width - 14) {
        lx = pt.px - 12 - lw;
      }
      const ly = Math.max(
        mapBox.y + 46,
        Math.min(mapBox.y + mapBox.height - lh - 10, pt.py - lh / 2)
      );

      const candidate = { x1: lx - 4, y1: ly - 4, x2: lx + lw + 4, y2: ly + lh + 4 };
      const collides = placedBoxes.some(
        (b) =>
          !(
            candidate.x2 < b.x1 ||
            candidate.x1 > b.x2 ||
            candidate.y2 < b.y1 ||
            candidate.y1 > b.y2
          )
      );
      if (collides) continue;
      placedBoxes.push(candidate);

      drawRoundedRect(ctx, lx, ly, lw, lh, 10);
      ctx.fillStyle = "rgba(2, 6, 23, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(label, lx + lw / 2, ly + lh / 2 + 1);
    }
  }

  // Harita sol üst etiketi
  ctx.fillStyle = "rgba(103, 232, 249, 0.9)";
  ctx.font = `800 ${isStory ? 20 : 17}px ${fontSans}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(`●  ${view.mapLabel}`, mapBox.x + 28, mapBox.y + 20);

  ctx.restore();
  cursorY += mapH + (isStory ? 40 : 22);

  // 6. KPI Kartları (4 standart veya 6 kart: 4 temel + 2 Olası Puan & Olası Getiri kutusu)
  if (isStory) {
    const hasSix = view.kpis.length > 4;
    const gap = hasSix ? 18 : 24;
    const cardW = (contentW - gap) / 2;
    const cardH = hasSix ? 138 : 192;
    view.kpis.forEach((k, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = padX + col * (cardW + gap);
      const cy = cursorY + row * (cardH + gap);

      drawRoundedRect(ctx, cx, cy, cardW, cardH, hasSix ? 24 : 30);
      ctx.fillStyle = k.bg;
      ctx.fill();
      ctx.strokeStyle = k.border;
      ctx.lineWidth = hasSix && idx >= 4 ? 2.6 : 2;
      ctx.stroke();

      ctx.fillStyle = k.color;
      ctx.font = `900 ${hasSix ? 48 : 68}px ${fontSans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(k.value, cx + cardW / 2, cy + (hasSix ? 55 : 82), cardW - 28);

      ctx.fillStyle = hasSix && idx >= 4 ? "#f8fafc" : "#cbd5e1";
      ctx.font = `800 ${hasSix ? 18 : 21}px ${fontSans}`;
      ctx.fillText(k.label, cx + cardW / 2, cy + (hasSix ? 105 : 146), cardW - 24);
    });
    const rowsCount = Math.ceil(view.kpis.length / 2);
    cursorY += cardH * rowsCount + gap * (rowsCount - 1) + (hasSix ? 22 : 40);
  } else {
    const hasSix = view.kpis.length > 4;
    const topKpis = view.kpis.slice(0, 4);
    const extraKpis = hasSix ? view.kpis.slice(4, 6) : [];
    const gap = 16;
    const cardW = (contentW - gap * 3) / 4;
    const cardH = hasSix ? 96 : 148;
    topKpis.forEach((k, idx) => {
      const cx = padX + idx * (cardW + gap);
      const cy = cursorY;

      drawRoundedRect(ctx, cx, cy, cardW, cardH, hasSix ? 18 : 24);
      ctx.fillStyle = k.bg;
      ctx.fill();
      ctx.strokeStyle = k.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = k.color;
      ctx.font = `900 ${hasSix ? 34 : 46}px ${fontSans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(k.value, cx + cardW / 2, cy + (hasSix ? 37 : 60), cardW - 18);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = `800 ${hasSix ? 13 : 16}px ${fontSans}`;
      ctx.fillText(k.label, cx + cardW / 2, cy + (hasSix ? 73 : 114), cardW - 16);
    });
    cursorY += cardH + (hasSix ? 12 : 24);

    if (extraKpis.length > 0) {
      const exGap = 16;
      const exW = (contentW - exGap) / 2;
      const exH = 74;
      extraKpis.forEach((k, idx) => {
        const cx = padX + idx * (exW + exGap);
        const cy = cursorY;

        drawRoundedRect(ctx, cx, cy, exW, exH, 20);
        ctx.fillStyle = k.bg;
        ctx.fill();
        ctx.strokeStyle = k.border;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        ctx.fillStyle = k.color;
        ctx.font = `900 30px ${fontSans}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(k.value, cx + exW / 2, cy + 28, exW - 24);

        ctx.fillStyle = "#f8fafc";
        ctx.font = `800 13px ${fontSans}`;
        ctx.fillText(k.label, cx + exW / 2, cy + 56, exW - 20);
      });
      cursorY += exH + 14;
    }
  }

  // 7. Ülke / Şehir Çipleri
  if (view.chips.length > 0 && (isStory || view.kpis.length <= 4)) {
    if (isStory) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = `800 20px ${fontSans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(view.chipsTitle, width / 2, cursorY + 14);
      cursorY += 32;
    }

    ctx.font = `700 ${isStory ? 23 : 19}px ${fontSans}`;
    const chipH = isStory ? 48 : 40;
    const chipGap = 12;
    const chipWidths = view.chips.map((txt) => Math.min(280, ctx.measureText(txt).width + 36));

    let rowItems: Array<{ txt: string; w: number }> = [];
    let rowW = 0;
    const rows: Array<Array<{ txt: string; w: number }>> = [];
    view.chips.forEach((txt, i) => {
      const w = chipWidths[i];
      if (rowItems.length > 0 && rowW + chipGap + w > contentW) {
        rows.push(rowItems);
        rowItems = [{ txt, w }];
        rowW = w;
      } else {
        rowItems.push({ txt, w });
        rowW += (rowItems.length > 1 ? chipGap : 0) + w;
      }
    });
    if (rowItems.length > 0) rows.push(rowItems);

    rows.slice(0, isStory ? 2 : 1).forEach((row) => {
      const totalRowW = row.reduce((a, r) => a + r.w, 0) + chipGap * (row.length - 1);
      let x = (width - totalRowW) / 2;
      row.forEach((item) => {
        drawRoundedRect(ctx, x, cursorY, item.w, chipH, 24);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(71, 85, 105, 0.8)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = "#e2e8f0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.txt, x + item.w / 2, cursorY + chipH / 2 + 1);
        x += item.w + chipGap;
      });
      cursorY += chipH + 12;
    });
  }

  // 8. Alt Call-to-Action, Link Bandı & Taranabilir Mini QR Kod
  const qrSize = isStory ? 136 : 108;
  const footerBoxH = isStory ? 164 : 128;
  const footerBoxY = height - footerBoxH - (isStory ? 56 : 44);

  drawRoundedRect(ctx, padX, footerBoxY, contentW, footerBoxH, 32);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(34, 211, 238, 0.32)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const qrX = padX + contentW - qrSize - (isStory ? 22 : 16);
  const qrY = footerBoxY + (footerBoxH - qrSize) / 2;
  drawQrBadge(ctx, view.shareUrl.fullUrl, qrX, qrY, qrSize);

  const leftAreaX = padX + (isStory ? 28 : 22);
  const leftAreaMaxW = qrX - leftAreaX - 20;

  const linkPillH = isStory ? 62 : 48;
  const linkPillY = footerBoxY + (isStory ? 26 : 18);
  ctx.font = `900 ${isStory ? 27 : 21}px ${fontSans}`;
  const linkLabel = `🌍  ${view.shareUrl.displayUrl}`;
  const linkPillW = Math.min(leftAreaMaxW, Math.max(320, ctx.measureText(linkLabel).width + 52));

  const btnGrad = ctx.createLinearGradient(leftAreaX, linkPillY, leftAreaX + linkPillW, linkPillY);
  btnGrad.addColorStop(0, "#22d3ee");
  btnGrad.addColorStop(1, "#34d399");
  drawRoundedRect(ctx, leftAreaX, linkPillY, linkPillW, linkPillH, 31);
  ctx.fillStyle = btnGrad;
  ctx.fill();

  ctx.fillStyle = "#020617";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(linkLabel, leftAreaX + linkPillW / 2, linkPillY + linkPillH / 2 + 1, linkPillW - 24);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = `700 ${isStory ? 22 : 17}px ${fontSans}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(view.ctaPrompt, leftAreaX + 4, linkPillY + linkPillH + (isStory ? 18 : 12), leftAreaMaxW);

  ctx.fillStyle = "#67e8f9";
  ctx.font = `700 ${isStory ? 17 : 14}px ${fontSans}`;
  ctx.fillText(
    locale === "en" ? "↗ Scan QR to open live map" : "↗ QR kodu okut · canlı haritayı aç",
    leftAreaX + 4,
    linkPillY + linkPillH + (isStory ? 48 : 35),
    leftAreaMaxW
  );
}
