import { z } from "zod";
import { findCountryByNameOrCode, getLocalizedCountryName } from "@/lib/world-cities";

export const PARTNER_KEYS = ["airalo", "getyourguide", "booking", "insurance"] as const;
export type PartnerKey = (typeof PARTNER_KEYS)[number];

export const PLACEMENT_KEYS = [
  "tatildeyim_banner",
  "place_card",
  "route_drawer",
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
}

export const PARTNER_CATALOG: Record<PartnerKey, PartnerMeta> = {
  airalo: {
    key: "airalo",
    displayName: "Airalo eSIM",
    commissionHint: "%15 - %25 Komisyon",
    signupUrl: "https://partners.airalo.com/solutions/affiliates",
    idLabel: "Airalo Ref / Impact ID",
    idPlaceholder: "Örn: ALLTRIPX veya Impact Tracking URL",
    idHelp:
      "Airalo Affiliate (Impact.com) onayından sonra özel takip linkinizi 'Özel Takip URL' alanına veya Airalo ref kodunuzu buraya yazın.",
    defaultEnabled: true,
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
  },
};

/**
 * Açık yönlendirme (Open Redirect) saldırılarına karşı katı alan adı beyaz listesi.
 */
export const ALLOWED_PARTNER_HOSTS: ReadonlySet<string> = new Set([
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
  "safetywing.com",
  "www.safetywing.com",
  "tp.media",
  "c121.travelpayouts.com",
  "tpo.li",
  "awin1.com",
  "www.awin1.com",
  "anrdoezrs.net",
  "www.anrdoezrs.net",
  "tkqlhce.com",
  "www.tkqlhce.com",
]);

export function isAllowedPartnerUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PARTNER_HOSTS.has(host);
  } catch {
    return false;
  }
}

export function getEnvAffiliateId(partner: PartnerKey): string {
  switch (partner) {
    case "airalo":
      return (process.env.AFFILIATE_AIRALO_ID || "").trim();
    case "getyourguide":
      return (process.env.AFFILIATE_GETYOURGUIDE_ID || "").trim();
    case "booking":
      return (process.env.AFFILIATE_BOOKING_AID || "").trim();
    case "insurance":
      return (process.env.AFFILIATE_INSURANCE_ID || "").trim();
  }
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
}): string {
  const sp = new URLSearchParams();
  sp.set("partner", params.partner);
  sp.set("placement", params.placement);
  sp.set("locale", params.locale === "en" ? "en" : "tr");

  if (params.country) sp.set("country", params.country.trim().toUpperCase());
  if (params.city) sp.set("city", params.city.trim());
  if (params.place) sp.set("place", params.place.trim());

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
