import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl = process.env.CAPACITOR_SERVER_URL || "https://alltripx.com";

const config: CapacitorConfig = {
  appId: "com.alltripx.app",
  appName: "AllTripX",
  webDir: "mobile-shell",
  backgroundColor: "#020617",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    errorPath: "index.html",
    allowNavigation: ["alltripx.com", "*.alltripx.com"],
  },
  ios: {
    contentInset: "automatic",
    backgroundColor: "#020617",
    allowsLinkPreview: false,
    preferredContentMode: "mobile",
  },
  android: {
    backgroundColor: "#020617",
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: "#020617",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#020617",
      overlaysWebView: false,
    },
  },
};

export default config;

