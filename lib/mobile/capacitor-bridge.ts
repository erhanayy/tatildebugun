"use client";

import { Capacitor, registerPlugin } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Share } from "@capacitor/share";
import { StatusBar, Style } from "@capacitor/status-bar";
import { SplashScreen } from "@capacitor/splash-screen";
import { Geolocation } from "@capacitor/geolocation";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { PushNotifications } from "@capacitor/push-notifications";
import { LocalNotifications } from "@capacitor/local-notifications";

export interface NativePhotoGpsItem {
  fileName: string;
  latitude?: number;
  longitude?: number;
  dateTaken?: string;
  thumbnailUrl?: string;
  cameraModel?: string;
  hasGps: boolean;
  source?: string;
  uriAuthority?: string;
  mimeType?: string;
  exifReadPath?: string;
  redactedProviderLikely?: boolean;
  rawBase64?: string;
}

interface PhotoGpsPluginInterface {
  pickPhotosWithLocation(options?: { limit?: number; mode?: "gallery" | "files" }): Promise<{
    photos: NativePhotoGpsItem[];
    cancelled?: boolean;
  }>;
}

const PhotoGps = registerPlugin<PhotoGpsPluginInterface>("PhotoGps");

/**
 * Yerel iOS (PHPicker + PHAsset) ve Android (Galeri ACTION_GET_CONTENT / Dosyalar ACTION_OPEN_DOCUMENT + ExifInterface)
 * üzerinden EXIF GPS silinmeden çoklu fotoğraf koordinatı okur.
 */
export async function pickNativePhotosWithGps(
  limit = 50,
  mode: "gallery" | "files" = "gallery"
): Promise<{ photos: NativePhotoGpsItem[]; cancelled: boolean } | null> {
  if (!isNativeApp()) return null;
  try {
    const res = await PhotoGps.pickPhotosWithLocation({ limit, mode });
    return {
      photos: Array.isArray(res?.photos) ? res.photos : [],
      cancelled: Boolean(res?.cancelled),
    };
  } catch (err) {
    console.error("PhotoGps native plugin error:", err);
    return null;
  }
}

export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): "ios" | "android" | "web" {
  if (typeof window === "undefined") return "web";
  try {
    const platform = Capacitor.getPlatform();
    if (platform === "ios" || platform === "android") return platform;
    return "web";
  } catch {
    return "web";
  }
}

/**
 * Yerel iOS Taptic Engine / Android titreşim geri bildirimi.
 */
export async function triggerHaptic(
  type: "light" | "medium" | "success" | "warning" = "light"
): Promise<void> {
  if (typeof window === "undefined") return;

  if (isNativeApp()) {
    try {
      if (type === "success") {
        await Haptics.notification({ type: NotificationType.Success });
      } else if (type === "warning") {
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (type === "medium") {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
      return;
    } catch {
      // ignore if native haptics unavailable
    }
  }

  if ("vibrate" in navigator) {
    try {
      navigator.vibrate(type === "success" ? [30, 40, 30] : 20);
    } catch {
      // ignore if blocked
    }
  }
}

/**
 * iOS & Android yerel paylaşım menüsü (Share Sheet).
 */
export async function nativeShare(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<"native" | "web" | "clipboard"> {
  if (isNativeApp()) {
    try {
      await Share.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
        dialogTitle: payload.title,
      });
      return "native";
    } catch {
      // Kullanıcı iptal ettiyse veya desteklenmiyorsa sessiz geç
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
      });
      return "web";
    } catch {
      // fallback to clipboard
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard && payload.url) {
    await navigator.clipboard.writeText(payload.url);
  }
  return "clipboard";
}

/**
 * Canlı GPS Konumu Alma (Container içi native Geolocation + Web Geolocation fallback).
 */
export async function getCurrentNativeLocation(): Promise<{
  latitude: number;
  longitude: number;
  accuracy: number;
} | null> {
  if (typeof window === "undefined") return null;

  if (isNativeApp()) {
    try {
      const perm = await Geolocation.checkPermissions();
      if (perm.location !== "granted") {
        const req = await Geolocation.requestPermissions();
        if (req.location !== "granted") return null;
      }
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 12000,
      });
      return {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
    } catch {
      return null;
    }
  }

  if ("geolocation" in navigator) {
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 12000 }
      );
    });
  }

  return null;
}

/**
 * Fotoğraf Çekme / Galeriden Seçme (Container içi native Camera köprüsü).
 */
export async function pickOrCaptureNativePhoto(
  source: "prompt" | "camera" | "photos" = "prompt"
): Promise<{ dataUrl?: string; webPath?: string; format?: string } | null> {
  if (!isNativeApp()) return null;
  try {
    const camSource =
      source === "camera"
        ? CameraSource.Camera
        : source === "photos"
          ? CameraSource.Photos
          : CameraSource.Prompt;

    const photo = await Camera.getPhoto({
      quality: 85,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: camSource,
    });
    return {
      dataUrl: photo.dataUrl,
      webPath: photo.webPath,
      format: photo.format,
    };
  } catch {
    return null;
  }
}

/**
 * Bildirim İzni İsteme & Push/Local Notification Kayıt Köprüsü (Web güncellemeleriyle anında aktifleşebilir).
 */
export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativeApp()) {
    if (typeof window !== "undefined" && "Notification" in window) {
      const result = await Notification.requestPermission();
      return result === "granted";
    }
    return false;
  }

  try {
    const localPerm = await LocalNotifications.requestPermissions();
    const pushPerm = await PushNotifications.requestPermissions();
    if (pushPerm.receive === "granted") {
      await PushNotifications.register();
    }
    return localPerm.display === "granted" || pushPerm.receive === "granted";
  } catch {
    return false;
  }
}

/**
 * Yerel Bildirim Gösterimi (Container hazır).
 */
export async function scheduleNativeLocalNotification(input: {
  id: number;
  title: string;
  body: string;
}): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== "granted") {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== "granted") return false;
    }
    await LocalNotifications.schedule({
      notifications: [
        {
          id: input.id,
          title: input.title,
          body: input.body,
          schedule: { at: new Date(Date.now() + 500) },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Uygulama açıldığında koyu durum çubuğu ve splash screen kapatma akışı.
 */
export async function initNativeChrome(): Promise<void> {
  if (!isNativeApp()) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    if (getNativePlatform() === "android") {
      await StatusBar.setBackgroundColor({ color: "#020617" });
    }
  } catch {
    // ignore
  }

  try {
    await SplashScreen.hide({ fadeOutDuration: 250 });
  } catch {
    // ignore
  }
}
