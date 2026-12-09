/**
 * AllTripX — Merkezi Mobil Mağaza Konfigürasyonu (Google Play & Apple App Store)
 *
 * - Android (Google Play): Varsayılan olarak resmi `com.alltripx.app` mağaza bağlantısı aktiftir.
 * - iOS (Apple App Store): `NEXT_PUBLIC_IOS_APP_STORE_URL` boşken zarif "Yakında / Coming Soon"
 *   durumunda görünür; Apple onayı geldiğinde yalnızca env değişkeni tanımlanarak sıfır kod
 *   değişikliğiyle aktif indirme linkine dönüşür.
 */

export const GOOGLE_PLAY_PACKAGE_ID = "com.alltripx.app" as const;

export const DEFAULT_GOOGLE_PLAY_URL =
  `https://play.google.com/store/apps/details?id=${GOOGLE_PLAY_PACKAGE_ID}` as const;

export type AppStorePlatform = "android" | "ios";
export type AppStoreStatus = "live" | "coming_soon";

export interface AppStoreEntry {
  platform: AppStorePlatform;
  status: AppStoreStatus;
  url: string | null;
}

export interface AppStoreConfig {
  android: AppStoreEntry & { packageId: string; url: string };
  ios: AppStoreEntry;
}

/**
 * Env'den gelen mağaza URL'ini yalnızca resmi mağaza alan adlarıyla ve HTTPS protokolüyle sınırlar.
 */
export function sanitizeStoreUrl(
  raw: string | undefined | null,
  expectedHost: "play.google.com" | "apps.apple.com"
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname.toLowerCase() !== expectedHost) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getAppStoreConfig(overrides?: {
  androidUrl?: string | null;
  iosUrl?: string | null;
}): AppStoreConfig {
  const rawAndroid =
    overrides && "androidUrl" in overrides
      ? overrides.androidUrl
      : process.env.NEXT_PUBLIC_ANDROID_STORE_URL;
  const rawIos =
    overrides && "iosUrl" in overrides
      ? overrides.iosUrl
      : process.env.NEXT_PUBLIC_IOS_APP_STORE_URL;

  const androidUrl = sanitizeStoreUrl(rawAndroid, "play.google.com") || DEFAULT_GOOGLE_PLAY_URL;
  const iosUrl = sanitizeStoreUrl(rawIos, "apps.apple.com");

  return {
    android: {
      platform: "android",
      status: "live",
      packageId: GOOGLE_PLAY_PACKAGE_ID,
      url: androidUrl,
    },
    ios: {
      platform: "ios",
      status: iosUrl ? "live" : "coming_soon",
      url: iosUrl,
    },
  };
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
}

/**
 * Sayfa Android veya iOS Capacitor mobil uygulaması içinden açıldıysa `true` döner.
 * Apple App Store Review (Guideline 2.3.10) ve UX gereği native uygulama içinde
 * dış mağaza indirme rozetleri gizlenir.
 */
export function isCapacitorNativeEnvironment(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const cap = (window as CapacitorWindow).Capacitor;
    return typeof cap?.isNativePlatform === "function" && cap.isNativePlatform() === true;
  } catch {
    return false;
  }
}

