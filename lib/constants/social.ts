import { z } from "zod";
import type { ShareCardScope, TravelerShareCardData } from "@/lib/share/traveler-card";

export type OfficialSocialKey = "instagram" | "youtube" | "facebook" | "x";

export interface OfficialSocialChannel {
  key: OfficialSocialKey;
  name: string;
  handle: string;
  url: string;
  ariaLabelTr: string;
  ariaLabelEn: string;
}

export const ALLTRIPX_OFFICIAL_SOCIALS: readonly OfficialSocialChannel[] = [
  {
    key: "instagram",
    name: "Instagram",
    handle: "@alltripx",
    url: "https://www.instagram.com/alltripx",
    ariaLabelTr: "AllTripX resmi Instagram hesabı (@alltripx)",
    ariaLabelEn: "AllTripX official Instagram (@alltripx)",
  },
  {
    key: "youtube",
    name: "YouTube",
    handle: "@alltripx",
    url: "https://www.youtube.com/@alltripx",
    ariaLabelTr: "AllTripX resmi YouTube kanalı (@alltripx)",
    ariaLabelEn: "AllTripX official YouTube channel (@alltripx)",
  },
  {
    key: "facebook",
    name: "Facebook",
    handle: "AllTripX",
    url: "https://www.facebook.com/alltripx",
    ariaLabelTr: "AllTripX resmi Facebook sayfası",
    ariaLabelEn: "AllTripX official Facebook page",
  },
  {
    key: "x",
    name: "X",
    handle: "@alltripx",
    url: "https://x.com/alltripx",
    ariaLabelTr: "AllTripX resmi X hesabı (@alltripx)",
    ariaLabelEn: "AllTripX official X account (@alltripx)",
  },
] as const;

export const ALLTRIPX_SOCIAL_SAME_AS: string[] = ALLTRIPX_OFFICIAL_SOCIALS.map((s) => s.url);

export type SocialShowcaseStatus = "pending" | "featured" | "withdrawn" | "archived";
export type SocialDisplayMode = "anonymous" | "username_only" | "full_name";
export type ShowcasePlatformKey = "instagram" | "x" | "facebook" | "youtube" | "tiktok";

export interface SocialShowcaseRequestDTO {
  id: string;
  consentGranted: boolean;
  consentAt: string;
  allowHomepageShowcase: boolean;
  showOnHomepage: boolean;
  cardScope: ShareCardScope;
  countryCode: string | null;
  displayMode: SocialDisplayMode;
  shareAvatar: boolean;
  shareUsername: boolean;
  instagramHandle: string | null;
  xHandle: string | null;
  facebookHandle: string | null;
  youtubeHandle: string | null;
  tiktokHandle: string | null;
  userNote: string | null;
  status: SocialShowcaseStatus;
  featuredAt: string | null;
  featuredPlatforms: ShowcasePlatformKey[];
  featuredPostUrl: string | null;
  updatedAt: string;
}

export interface HomepageFeaturedTravelerDTO {
  id: string;
  displayName: string;
  isAnonymous: boolean;
  username: string | null;
  avatarUrl: string | null;
  publicMapUrl: string | null;
  score: number;
  stars: number;
  tierIcon: string;
  tierTitleTr: string;
  tierTitleEn: string;
  countryCount: number;
  cityCount: number;
  turkeyCityCount: number;
  cardScope: ShareCardScope;
  countryCode: string | null;
  userNote: string | null;
  instagramHandle: string | null;
  xHandle: string | null;
  facebookHandle: string | null;
  youtubeHandle: string | null;
  featuredPostUrl: string | null;
}

export interface AdminSocialShowcaseRowDTO extends SocialShowcaseRequestDTO {
  userId: string;
  userUsername: string | null;
  userFullName: string;
  userAvatarUrl: string | null;
  userMapPrivacy: string;
  turkeyCityCount: number;
  cardData: TravelerShareCardData;
}

/**
 * Sosyal medya kullanıcı adını güvenli şekilde temizler:
 * - Tam profil URL'i yapıştırıldıysa kullanıcı adını çıkarır (örn. https://instagram.com/gezginalper -> gezginalper)
 * - Başındaki @ işaretini kaldırır
 * - XSS / enjeksiyon / geçersiz karakter içeren girdileri reddeder (null veya hata)
 */
export function normalizeSocialHandle(
  raw: string | null | undefined,
  platform: ShowcasePlatformKey
): { ok: true; value: string | null } | { ok: false; error: string } {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  let candidate = trimmed;

  // Eğer tam URL yapıştırıldıysa yalnızca bilinen alan adlarından path çıkar
  if (/^https?:\/\//i.test(candidate) || /^[a-z0-9-]+\.[a-z]{2,}\//i.test(candidate)) {
    const withProto = /^https?:\/\//i.test(candidate) ? candidate : `https://${candidate}`;
    try {
      const parsed = new URL(withProto);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
      const allowedHosts: Record<ShowcasePlatformKey, string[]> = {
        instagram: ["instagram.com", "instagr.am"],
        x: ["x.com", "twitter.com"],
        facebook: ["facebook.com", "fb.com", "m.facebook.com"],
        youtube: ["youtube.com", "m.youtube.com"],
        tiktok: ["tiktok.com", "m.tiktok.com"],
      };
      if (!allowedHosts[platform].includes(host)) {
        return { ok: false, error: `Invalid ${platform} URL domain` };
      }
      const segments = parsed.pathname.split("/").filter(Boolean);
      candidate = segments[0] || "";
    } catch {
      return { ok: false, error: `Invalid ${platform} URL` };
    }
  }

  candidate = candidate.replace(/^@+/, "").trim();
  if (!candidate) {
    return { ok: true, value: null };
  }

  const maxLen = platform === "facebook" ? 80 : 40;
  if (candidate.length > maxLen) {
    return { ok: false, error: `Handle too long (max ${maxLen})` };
  }

  // Katı karakter beyaz listesi (sıfır HTML/JS/boşluk riski)
  if (!/^[a-zA-Z0-9._-]+$/.test(candidate)) {
    return { ok: false, error: "Only letters, numbers, '.', '_' and '-' are allowed" };
  }

  return { ok: true, value: candidate };
}

export function normalizeSafeFeaturedPostUrl(raw: string | null | undefined): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const allowed = [
      "instagram.com",
      "x.com",
      "twitter.com",
      "facebook.com",
      "fb.com",
      "youtube.com",
      "youtu.be",
      "tiktok.com",
      "alltripx.com",
    ];
    if (!allowed.some((domain) => host === domain || host.endsWith(`.${domain}`))) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export const socialShowcaseSubmitSchema = z.object({
  consentGranted: z.literal(true),
  allowHomepageShowcase: z.boolean().default(true),
  cardScope: z.enum(["all", "international", "domestic", "country"]).default("all"),
  countryCode: z.string().trim().max(10).nullable().optional(),
  displayMode: z.enum(["anonymous", "username_only", "full_name"]).default("username_only"),
  shareAvatar: z.boolean().default(false),
  shareUsername: z.boolean().default(true),
  instagramHandle: z.string().trim().max(140).nullable().optional(),
  xHandle: z.string().trim().max(140).nullable().optional(),
  facebookHandle: z.string().trim().max(160).nullable().optional(),
  youtubeHandle: z.string().trim().max(140).nullable().optional(),
  tiktokHandle: z.string().trim().max(140).nullable().optional(),
  userNote: z.string().trim().max(280).nullable().optional(),
});

export type SocialShowcaseSubmitInput = z.infer<typeof socialShowcaseSubmitSchema>;

export const adminMarkFeaturedSchema = z.object({
  requestId: z.string().uuid(),
  featuredPlatforms: z
    .array(z.enum(["instagram", "x", "facebook", "youtube", "tiktok"]))
    .min(1),
  featuredPostUrl: z.string().trim().max(500).nullable().optional(),
  adminNote: z.string().trim().max(300).nullable().optional(),
});

export function parseFeaturedPlatforms(raw: string | null | undefined): ShowcasePlatformKey[] {
  if (!raw) return [];
  const valid = new Set<ShowcasePlatformKey>(["instagram", "x", "facebook", "youtube", "tiktok"]);
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase() as ShowcasePlatformKey)
    .filter((s) => valid.has(s));
}

export function buildSocialProfileUrl(platform: ShowcasePlatformKey, handle: string): string {
  const clean = handle.replace(/^@+/, "").trim();
  switch (platform) {
    case "instagram":
      return `https://www.instagram.com/${clean}`;
    case "x":
      return `https://x.com/${clean}`;
    case "facebook":
      return `https://www.facebook.com/${clean}`;
    case "youtube":
      return `https://www.youtube.com/@${clean}`;
    case "tiktok":
      return `https://www.tiktok.com/@${clean}`;
  }
}

/**
 * Admin /admin/social ekranında tek tıkla kopyalanacak hazır TR/EN paylaşım metni
 */
export function buildFeaturedTravelerPostCaption(params: {
  displayName: string;
  username: string | null;
  countryCount: number;
  cityCount: number;
  turkeyCityCount: number;
  score: number;
  tierTitleTr: string;
  tierTitleEn: string;
  cardScope: ShareCardScope;
  instagramHandle: string | null;
  xHandle: string | null;
  userNote: string | null;
  locale: "tr" | "en";
  platform: "instagram" | "x";
}): string {
  const tag =
    params.platform === "instagram"
      ? params.instagramHandle
        ? `@${params.instagramHandle}`
        : params.username
        ? `@${params.username}`
        : params.displayName
      : params.xHandle
      ? `@${params.xHandle}`
      : params.username
      ? `@${params.username}`
      : params.displayName;

  const mapLink = params.username ? `alltripx.com/u/@${params.username}` : "alltripx.com";
  const noteBlock = params.userNote ? `\n"${params.userNote}"\n` : "";

  if (params.locale === "en") {
    const statLine =
      params.cardScope === "domestic" && params.turkeyCityCount > 0
        ? `🇹🇷 ${params.turkeyCityCount}/81 cities of Turkey · 🏆 ${params.score.toLocaleString("en-US")} pts (${params.tierTitleEn})`
        : `🌍 ${params.countryCount} countries · 🏙️ ${params.cityCount} cities · 🏆 ${params.score.toLocaleString("en-US")} pts (${params.tierTitleEn})`;

    return [
      `🌟 Featured AllTripX Explorer: ${tag}!`,
      statLine,
      noteBlock.trim(),
      `How many countries are on your map? Create your free traveler card at ${mapLink} 👇`,
      `#alltripx #travelmap #explorer #cityguides`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  const statLine =
    params.cardScope === "domestic" && params.turkeyCityCount > 0
      ? `🇹🇷 Türkiye'de ${params.turkeyCityCount}/81 il · 🏆 ${params.score.toLocaleString("tr-TR")} Puan (${params.tierTitleTr})`
      : `🌍 ${params.countryCount} ülke · 🏙️ ${params.cityCount} şehir · 🏆 ${params.score.toLocaleString("tr-TR")} Puan (${params.tierTitleTr})`;

  return [
    `🌟 Haftanın AllTripX Gezgini: ${tag}!`,
    statLine,
    noteBlock.trim(),
    `Sen kaç ülke veya 81 ilden kaç il gezdin? Ücretsiz haritanı çıkar 👉 ${mapLink}`,
    `#alltripx #seyahat #gezi #turkiye81il #gezgin`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

