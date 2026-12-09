import { z } from "zod";
import { findCountryByNameOrCode, getLocalizedCountryName } from "@/lib/world-cities";

export const PARTNER_KEYS = [
  "yesim",
  "airalo",
  "getyourguide",
  "flights",
  "car_rental",
  "transfer",
  "luggage",
  "flight_claim",
  "booking",
  "insurance",
] as const;
export type PartnerKey = (typeof PARTNER_KEYS)[number];
export type EsimPartnerKey = "yesim" | "airalo";

export const PLACEMENT_KEYS = [
  "tatildeyim_banner",
  "place_card",
  "route_drawer",
  "home_banner",
  "home_city_card",
  "admin_test",
] as const;
export type AffiliatePlacement = (typeof PLACEMENT_KEYS)[number];

export const partnerKeySchema = z.enum(PARTNER_KEYS);
export const placementSchema = z.enum(PLACEMENT_KEYS);

export const affiliateQuerySchema = z.object({
  partner: partnerKeySchema,
  placement: placementSchema.default("tatildeyim_banner"),
  country: z.string().trim().max(12).optional(),
  city: z.string().trim().max(120).optional(),
  place: z.string().trim().max(180).optional(),
  checkin: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  checkout: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  locale: z.enum(["tr", "en"]).default("tr"),
  tz: z.string().trim().max(64).optional(),
});

export type AffiliateQueryInput = z.infer<typeof affiliateQuerySchema>;

export interface PartnerMeta {
  key: PartnerKey;
  displayName: string;
  commissionHint: string;
  signupUrl: string;
  idLabel: string;
  idPlaceholder: string;
  idHelp: string;
  defaultEnabled: boolean;
  defaultCashbackEnabled: boolean;
  defaultUserSharePct: number;
  defaultConfirmDays: number;
  defaultCashbackBadgeTr: string;
  defaultCashbackBadgeEn: string;
}

export const PARTNER_CATALOG: Record<PartnerKey, PartnerMeta> = {
  yesim: {
    key: "yesim",
    displayName: "Yesim eSIM (Türkiye Uyumlu)",
    commissionHint: "%18 Komisyon · 90 Gün Cookie",
    signupUrl: "https://app.travelpayouts.com/programs/224/about",
    idLabel: "Yesim / Travelpayouts Marker",
    idPlaceholder: "Örn: 606643",
    idHelp:
      "Türkiye'den erişim engeli olmadan açılan eSIM partneri. Travelpayouts'tan ürettiğiniz yesim.tpo.lu/... linkini 'Özel Takip URL' kutusuna yapıştırın. Türkiye içinden gelen gezginlere otomatik Yesim sunulur.",
    defaultEnabled: true,
    defaultCashbackEnabled: true,
    defaultUserSharePct: 25,
    defaultConfirmDays: 30,
    defaultCashbackBadgeTr: "~%4,5 Hediye Çeki",
    defaultCashbackBadgeEn: "~4.5% Gift Reward",
  },
  airalo: {
    key: "airalo",
    displayName: "Airalo eSIM (Yurtdışı)",
    commissionHint: "%12 - %20 Komisyon",
    signupUrl: "https://app.travelpayouts.com/programs/541/about",
    idLabel: "Airalo Ref / Impact ID",
    idPlaceholder: "Örn: ALLTRIPX veya 606643",
    idHelp:
      "Yurtdışından bağlanan gezginler için otomatik kullanılır (Türkiye'den bağlananlara BTK engeli nedeniyle otomatik Yesim sunulur). Travelpayouts airalo.tpo.lu/... veya Impact linkini 'Özel Takip URL' alanına yazın.",
    defaultEnabled: true,
    defaultCashbackEnabled: true,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "~%3 Hediye Çeki",
    defaultCashbackBadgeEn: "~3% Gift Reward",
  },
  getyourguide: {
    key: "getyourguide",
    displayName: "GetYourGuide (Tur & Bilet)",
    commissionHint: "%8 - %12 Komisyon",
    signupUrl: "https://partner.getyourguide.com",
    idLabel: "GetYourGuide partner_id",
    idPlaceholder: "Örn: 7X9K2AB",
    idHelp:
      "partner.getyourguide.com hesabınızdaki Partner ID değerini girin; tüm şehir ve müze linklerine otomatik partner_id eklenir.",
    defaultEnabled: true,
    defaultCashbackEnabled: false,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "",
    defaultCashbackBadgeEn: "",
  },
  flights: {
    key: "flights",
    displayName: "Uçak Bileti (Aviasales)",
    commissionHint: "%40 Komisyon · Web & App",
    signupUrl:
      "https://app.travelpayouts.com/tools/links/recent?source=606643&brandUrl=https://aviasales.com",
    idLabel: "Aviasales / Travelpayouts Marker",
    idPlaceholder: "Örn: 606643",
    idHelp:
      "Travelpayouts'tan Aviasales (veya Kiwi.com) için ürettiğiniz *.tpo.lu linkini 'Özel Takip URL' kutusuna yapıştırıp Aktif yapın.",
    defaultEnabled: false,
    defaultCashbackEnabled: true,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "Hediye Çeki İadeli",
    defaultCashbackBadgeEn: "Gift Card Reward",
  },
  car_rental: {
    key: "car_rental",
    displayName: "Araç Kiralama (GetRentacar)",
    commissionHint: "%10 Komisyon · 90 Gün Cookie",
    signupUrl:
      "https://app.travelpayouts.com/tools/links/recent?source=606643&brandUrl=https://getrentacar.com",
    idLabel: "GetRentacar / Localrent Marker",
    idPlaceholder: "Örn: 606643",
    idHelp:
      "Travelpayouts'tan GetRentacar, Localrent veya EconomyBookings için ürettiğiniz *.tpo.lu linkini 'Özel Takip URL' kutusuna yapıştırın.",
    defaultEnabled: false,
    defaultCashbackEnabled: true,
    defaultUserSharePct: 25,
    defaultConfirmDays: 60,
    defaultCashbackBadgeTr: "~%2,5 Hediye Çeki",
    defaultCashbackBadgeEn: "~2.5% Gift Reward",
  },
  transfer: {
    key: "transfer",
    displayName: "Havalimanı Transferi (GetTransfer / Welcome)",
    commissionHint: "%8 - %25 Komisyon · 30-45 Gün",
    signupUrl:
      "https://app.travelpayouts.com/tools/links/recent?source=606643&brandUrl=https://gettransfer.com",
    idLabel: "Transfer / Travelpayouts Marker",
    idPlaceholder: "Örn: 606643",
    idHelp:
      "Travelpayouts'tan GetTransfer (%4-25, Web & App), Welcome Pickups veya Kiwitaxi için ürettiğiniz *.tpo.lu linkini 'Özel Takip URL' alanına yapıştırın.",
    defaultEnabled: false,
    defaultCashbackEnabled: false,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "",
    defaultCashbackBadgeEn: "",
  },
  luggage: {
    key: "luggage",
    displayName: "Bavul Emanet (Radical Storage)",
    commissionHint: "%8 Komisyon · Web & App",
    signupUrl:
      "https://app.travelpayouts.com/tools/links/recent?source=606643&brandUrl=https://radicalstorage.com",
    idLabel: "Radical Storage Marker",
    idPlaceholder: "Örn: 606643",
    idHelp:
      "Otel check-out sonrası bavul bırakmak isteyen gezginler için Travelpayouts Radical Storage *.tpo.lu linkini 'Özel Takip URL' alanına yapıştırın.",
    defaultEnabled: false,
    defaultCashbackEnabled: false,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "",
    defaultCashbackBadgeEn: "",
  },
  flight_claim: {
    key: "flight_claim",
    displayName: "Rötarlı Uçuş Tazminatı (AirHelp)",
    commissionHint: "%15 - %16.6 Komisyon · 45 Gün",
    signupUrl:
      "https://app.travelpayouts.com/tools/links/recent?source=606643&brandUrl=https://airhelp.com",
    idLabel: "AirHelp / Compensair Marker",
    idPlaceholder: "Örn: 606643",
    idHelp:
      "Geciken veya iptal edilen uçuşlarda 250-600€ tazminat başvurusu için Travelpayouts AirHelp *.tpo.lu linkini 'Özel Takip URL' alanına yapıştırın.",
    defaultEnabled: false,
    defaultCashbackEnabled: true,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "~%4 Hediye Çeki",
    defaultCashbackBadgeEn: "~4% Gift Reward",
  },
  booking: {
    key: "booking",
    displayName: "Booking.com (Otel)",
    commissionHint: "%4 - %7 Komisyon",
    signupUrl: "https://www.booking.com/affiliate-program/v2/index.html",
    idLabel: "Booking.com AID (veya Travelpayouts Marker)",
    idPlaceholder: "Örn: 2418923",
    idHelp:
      "Booking Affiliate (CJ / Awin / Travelpayouts) üzerinden aldığınız AID numarasını veya özel derin link tabanını girin.",
    defaultEnabled: true,
    defaultCashbackEnabled: false,
    defaultUserSharePct: 25,
    defaultConfirmDays: 60,
    defaultCashbackBadgeTr: "",
    defaultCashbackBadgeEn: "",
  },
  insurance: {
    key: "insurance",
    displayName: "Seyahat Sağlık Sigortası (SafetyWing)",
    commissionHint: "%10 Tekrarlayan Komisyon",
    signupUrl: "https://safetywing.com/ambassador",
    idLabel: "SafetyWing referenceID",
    idPlaceholder: "Örn: 25918234",
    idHelp:
      "SafetyWing Ambassador panelindeki referenceID değerini girin; tüm yurtdışı rotalarda sigorta komisyonu kazanırsınız.",
    defaultEnabled: false,
    defaultCashbackEnabled: false,
    defaultUserSharePct: 25,
    defaultConfirmDays: 45,
    defaultCashbackBadgeTr: "",
    defaultCashbackBadgeEn: "",
  },
};

/**
 * Açık yönlendirme (Open Redirect) saldırılarına karşı katı alan adı beyaz listesi.
 */
export const ALLOWED_PARTNER_HOSTS: ReadonlySet<string> = new Set([
  "yesim.tech",
  "www.yesim.tech",
  "yesim.app",
  "www.yesim.app",
  "airalo.com",
  "www.airalo.com",
  "airalo.pxf.io",
  "airalo.tp.st",
  "getyourguide.com",
  "www.getyourguide.com",
  "gyg.me",
  "getyourguide.tp.st",
  "booking.com",
  "www.booking.com",
  "booking.tp.st",
  "aviasales.com",
  "www.aviasales.com",
  "kiwi.com",
  "www.kiwi.com",
  "getrentacar.com",
  "www.getrentacar.com",
  "localrent.com",
  "www.localrent.com",
  "economybookings.com",
  "www.economybookings.com",
  "qeeq.com",
  "www.qeeq.com",
  "gettransfer.com",
  "www.gettransfer.com",
  "welcomepickups.com",
  "www.welcomepickups.com",
  "kiwitaxi.com",
  "www.kiwitaxi.com",
  "intui.travel",
  "www.intui.travel",
  "radicalstorage.com",
  "www.radicalstorage.com",
  "airhelp.com",
  "www.airhelp.com",
  "compensair.com",
  "www.compensair.com",
  "safetywing.com",
  "www.safetywing.com",
  "tp.media",
  "c121.travelpayouts.com",
  "tpo.li",
  "tpo.lu",
  "awin1.com",
  "www.awin1.com",
  "anrdoezrs.net",
  "www.anrdoezrs.net",
  "tkqlhce.com",
  "www.tkqlhce.com",
]);

/**
 * Resmi Travelpayouts kısa yönlendirme kök alan adları.
 * Yalnızca tam eşleşme (`host === suffix`) veya gerçek alt alan adı (`host.endsWith("." + suffix)`) kabul edilir;
 * `evil-tpo.lu` gibi sahte domainler reddedilir.
 */
export const ALLOWED_PARTNER_DOMAIN_SUFFIXES: readonly string[] = [
  "tpo.lu",
  "tpo.li",
  "tp.st",
  "tpx.lt",
  "tp.media",
  "tp.click",
  "travelpayouts.com",
];

export function isAllowedPartnerUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_PARTNER_HOSTS.has(host)) return true;
    return ALLOWED_PARTNER_DOMAIN_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function getEnvAffiliateId(partner: PartnerKey): string {
  switch (partner) {
    case "yesim":
      return (process.env.AFFILIATE_YESIM_ID || "").trim();
    case "airalo":
      return (process.env.AFFILIATE_AIRALO_ID || "").trim();
    case "getyourguide":
      return (process.env.AFFILIATE_GETYOURGUIDE_ID || "").trim();
    case "flights":
      return (process.env.AFFILIATE_FLIGHTS_ID || "").trim();
    case "car_rental":
      return (process.env.AFFILIATE_CAR_RENTAL_ID || "").trim();
    case "transfer":
      return (process.env.AFFILIATE_TRANSFER_ID || "").trim();
    case "luggage":
      return (process.env.AFFILIATE_LUGGAGE_ID || "").trim();
    case "flight_claim":
      return (process.env.AFFILIATE_FLIGHT_CLAIM_ID || "").trim();
    case "booking":
      return (process.env.AFFILIATE_BOOKING_AID || "").trim();
    case "insurance":
      return (process.env.AFFILIATE_INSURANCE_ID || "").trim();
  }
}

const GEO_COUNTRY_HEADERS = [
  "x-geo-country",
  "cf-ipcountry",
  "x-appengine-country",
  "x-vercel-ip-country",
  "cloudfront-viewer-country",
] as const;

/**
 * Edge/CDN başlıklarından (sıfır PII, IP saklamadan) ziyaretçinin ISO-2 ülke kodunu okur.
 */
export function extractViewerCountryCode(headers: Pick<Headers, "get">): string | null {
  for (const name of GEO_COUNTRY_HEADERS) {
    const raw = headers.get(name);
    if (!raw) continue;
    const code = raw.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && code !== "XX" && code !== "T1") {
      return code;
    }
  }
  return null;
}

const TURKEY_TIMEZONES = new Set(["europe/istanbul", "asia/istanbul", "turkey"]);

export function isTurkeyTimezone(timeZone?: string | null): boolean {
  if (!timeZone) return false;
  return TURKEY_TIMEZONES.has(timeZone.trim().toLowerCase());
}

export function isTurkishAcceptLanguage(headers: Pick<Headers, "get">): boolean {
  const raw = headers.get("accept-language");
  if (!raw) return false;
  const lower = raw.toLowerCase();
  return lower.includes("tr-tr") || /^tr(?:[-;,]|$)/.test(lower.trim());
}

/**
 * Akıllı eSIM Sağlayıcı Yönlendirmesi:
 * 1) Edge konum başlığı (TR -> Yesim, diğer ülke -> Airalo)
 * 2) Tarayıcı saat dilimi (Europe/Istanbul -> Yesim [EN arayüzde bile BTK koruması], diğer IANA saat dilimi -> Airalo)
 * 3) Fallback: Accept-Language tr-TR veya TR arayüzü -> Yesim, aksi halde -> Airalo
 */
export function resolveSmartEsimPartner(input: {
  enabledPartners: readonly PartnerKey[];
  viewerCountry?: string | null;
  timeZone?: string | null;
  acceptLanguageTr?: boolean;
  locale?: "tr" | "en";
}): EsimPartnerKey | null {
  const hasYesim = input.enabledPartners.includes("yesim");
  const hasAiralo = input.enabledPartners.includes("airalo");

  if (!hasYesim && !hasAiralo) return null;
  if (hasYesim && !hasAiralo) return "yesim";
  if (!hasYesim && hasAiralo) return "airalo";

  const country = (input.viewerCountry || "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(country) && country !== "XX" && country !== "T1") {
    return country === "TR" ? "yesim" : "airalo";
  }

  const tz = (input.timeZone || "").trim();
  if (tz) {
    if (isTurkeyTimezone(tz)) return "yesim";
    if (tz.includes("/")) return "airalo";
  }

  if (input.acceptLanguageTr) return "yesim";

  return input.locale === "en" ? "airalo" : "yesim";
}

const AIRALO_SPECIAL_SLUGS: Record<string, string> = {
  US: "united-states-esim",
  GB: "united-kingdom-esim",
  "GB-ENG": "united-kingdom-esim",
  "GB-SCT": "united-kingdom-esim",
  "GB-WLS": "united-kingdom-esim",
  "GB-NIR": "united-kingdom-esim",
  UK: "united-kingdom-esim",
  AE: "united-arab-emirates-esim",
  KR: "south-korea-esim",
  CZ: "czech-republic-esim",
  TR: "turkey-esim",
  NC: "northern-cyprus-esim",
  "CY-TR": "northern-cyprus-esim",
  CY: "cyprus-esim",
  NL: "netherlands-esim",
  DE: "germany-esim",
  FR: "france-esim",
  IT: "italy-esim",
  ES: "spain-esim",
  PT: "portugal-esim",
  GR: "greece-esim",
  JP: "japan-esim",
  TH: "thailand-esim",
  CH: "switzerland-esim",
  AT: "austria-esim",
  EG: "egypt-esim",
  SA: "saudi-arabia-esim",
  QA: "qatar-esim",
  GE: "georgia-esim",
  AZ: "azerbaijan-esim",
  BA: "bosnia-and-herzegovina-esim",
  ME: "montenegro-esim",
  RS: "serbia-esim",
  AL: "albania-esim",
  MK: "north-macedonia-esim",
};

function resolveEnglishCountryName(countryCode?: string): string {
  if (!countryCode) return "";
  const match = findCountryByNameOrCode(countryCode.trim());
  if (!match) return "";
  return getLocalizedCountryName(match, "en") || "";
}

function buildAiraloSlug(countryCode?: string): string {
  if (!countryCode) return "";
  const upper = countryCode.trim().toUpperCase();
  if (AIRALO_SPECIAL_SLUGS[upper]) return AIRALO_SPECIAL_SLUGS[upper];

  const enName = resolveEnglishCountryName(upper);
  if (!enName) return "";
  const slug = enName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug ? `${slug}-esim` : "";
}

/**
 * Partner, şehir, mekan ve rota tarihlerine göre güvenli, beyaz listeli deep-link üretir.
 */
export function buildPartnerTargetUrl(
  query: AffiliateQueryInput,
  config: { affiliateId?: string; customBaseUrl?: string }
): string {
  const affiliateId = (config.affiliateId || "").trim() || getEnvAffiliateId(query.partner);
  const customBase = (config.customBaseUrl || "").trim();

  // Admin özel onaylı takip tabanı girdiyse (örn. Impact / Travelpayouts) güvenli şekilde kullan
  if (customBase && isAllowedPartnerUrl(customBase)) {
    const url = new URL(customBase);
    if (query.partner === "getyourguide") {
      const searchQ = [query.place, query.city].filter(Boolean).join(" ").trim();
      if (searchQ && !url.searchParams.has("q")) {
        url.searchParams.set("q", searchQ);
      }
    } else if (query.partner === "booking") {
      if (query.city && !url.searchParams.has("ss")) {
        url.searchParams.set("ss", query.city);
      }
      if (query.checkin && !url.searchParams.has("checkin")) {
        url.searchParams.set("checkin", query.checkin);
      }
      if (query.checkout && !url.searchParams.has("checkout")) {
        url.searchParams.set("checkout", query.checkout);
      }
    }
    return url.toString();
  }

  switch (query.partner) {
    case "yesim": {
      const url = new URL("https://yesim.tech/");
      if (affiliateId) {
        url.searchParams.set("ref", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "airalo": {
      const slug = buildAiraloSlug(query.country);
      const base = slug ? `https://www.airalo.com/${slug}` : "https://www.airalo.com";
      const url = new URL(base);
      if (affiliateId) {
        url.searchParams.set("ref", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "getyourguide": {
      const searchTerm = [query.place, query.city].filter(Boolean).join(" ").trim() || "Europe";
      const url = new URL("https://www.getyourguide.com/s/");
      url.searchParams.set("q", searchTerm);
      url.searchParams.set("lc", query.locale === "tr" ? "tr" : "en");
      if (affiliateId) {
        url.searchParams.set("partner_id", affiliateId);
      }
      url.searchParams.set("utm_medium", "online_publisher");
      url.searchParams.set("utm_source", "alltripx");
      return url.toString();
    }

    case "flights": {
      const url = new URL("https://www.aviasales.com/");
      if (affiliateId) {
        url.searchParams.set("marker", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "car_rental": {
      const url = new URL("https://getrentacar.com/");
      if (affiliateId) {
        url.searchParams.set("marker", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "transfer": {
      const url = new URL("https://gettransfer.com/en");
      if (affiliateId) {
        url.searchParams.set("marker", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "luggage": {
      const url = new URL("https://radicalstorage.com/");
      if (affiliateId) {
        url.searchParams.set("marker", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "flight_claim": {
      const url = new URL("https://www.airhelp.com/");
      if (affiliateId) {
        url.searchParams.set("marker", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "affiliate");
      return url.toString();
    }

    case "booking": {
      const langPath = query.locale === "tr" ? "searchresults.tr.html" : "searchresults.en-gb.html";
      const url = new URL(`https://www.booking.com/${langPath}`);
      const countryEn = resolveEnglishCountryName(query.country);
      const ss = [query.city, countryEn].filter(Boolean).join(", ").trim();
      if (ss) {
        url.searchParams.set("ss", ss);
      }
      if (query.checkin) {
        url.searchParams.set("checkin", query.checkin);
      }
      if (query.checkout) {
        url.searchParams.set("checkout", query.checkout);
      }
      if (affiliateId) {
        url.searchParams.set("aid", affiliateId);
      }
      url.searchParams.set("label", `alltripx-${query.placement}`);
      return url.toString();
    }

    case "insurance": {
      const url = new URL("https://safetywing.com/nomad-insurance/");
      if (affiliateId) {
        url.searchParams.set("referenceID", affiliateId);
      }
      url.searchParams.set("utm_source", "alltripx");
      url.searchParams.set("utm_medium", "Ambassador");
      return url.toString();
    }
  }
}

/**
 * UI bileşenlerinin kullanacağı dahili /api/partners/go yönlendirme yolunu üretir.
 */
export function buildPartnerGoPath(params: {
  partner: PartnerKey;
  placement: AffiliatePlacement;
  country?: string | null;
  city?: string | null;
  place?: string | null;
  checkin?: string | Date | null;
  checkout?: string | Date | null;
  locale?: "tr" | "en";
  tz?: string | null;
}): string {
  const sp = new URLSearchParams();
  sp.set("partner", params.partner);
  sp.set("placement", params.placement);
  sp.set("locale", params.locale === "en" ? "en" : "tr");

  if (params.country) sp.set("country", params.country.trim().toUpperCase());
  if (params.city) sp.set("city", params.city.trim());
  if (params.place) sp.set("place", params.place.trim());
  if (params.tz) sp.set("tz", params.tz.trim());

  const formatYmd = (val?: string | Date | null): string | null => {
    if (!val) return null;
    if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val.trim())) return val.trim();
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return null;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const cin = formatYmd(params.checkin);
  const cout = formatYmd(params.checkout);
  if (cin && cout && cout >= cin) {
    sp.set("checkin", cin);
    sp.set("checkout", cout);
  }

  return `/api/partners/go?${sp.toString()}`;
}

const SUB_ID_PATTERN = /^[a-zA-Z0-9_-]{4,40}$/;

/**
 * Travelpayouts kısa linkleri (*.tpo.lu, *.tp.st, *.tpx.lt, *.tp.media, *.tp.click, *.travelpayouts.com)
 * için güvenli, sıfır-PII `sub_id` parametresi ekler. Diğer alan adlarına dokunmaz.
 */
export function appendSubIdToPartnerUrl(targetUrl: string, subId: string): string {
  if (!subId || !SUB_ID_PATTERN.test(subId) || !isAllowedPartnerUrl(targetUrl)) {
    return targetUrl;
  }

  try {
    const parsed = new URL(targetUrl);
    const host = parsed.hostname.toLowerCase();
    const isTravelpayoutsHost = ALLOWED_PARTNER_DOMAIN_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );

    if (!isTravelpayoutsHost) {
      return targetUrl;
    }

    parsed.searchParams.set("sub_id", subId);
    return parsed.toString();
  } catch {
    return targetUrl;
  }
}

const BOT_USER_AGENT_REGEX =
  /(bot|crawler|spider|slurp|bingpreview|bytespider|ahrefs|semrush|mj12bot|dotbot|petalbot|gptbot|claudebot|oai-searchbot|perplexity|anthropic-ai|ccbot|facebookexternalhit|facebot|twitterbot|whatsapp|telegrambot|discordbot|linkedinbot|pinterest|applebot|yandex|baiduspider|duckduckbot|sogou|exabot|ia_archiver|headlesschrome|phantomjs|puppeteer|playwright|selenium|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|go-http-client|java\/|okhttp|axios\/|node-fetch|undici|scrapy|libwww-perl|apache-httpclient|postmanruntime)/i;

/**
 * Arama motoru örümceklerini, SEO/AI tarayıcılarını ve otomatik HTTP istemcilerini tespit eder.
 * Gerçek tarayıcılar (Chrome, Safari, Firefox, Edge, Samsung Internet, Capacitor WebView) false döner.
 */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  const ua = (userAgent || "").trim();
  if (ua.length < 12) return true;
  return BOT_USER_AGENT_REGEX.test(ua);
}
