import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { LanguageProvider } from "@/lib/i18n/context";
import { getServerLocale } from "@/lib/i18n/server";
import { FloatingPointsContainer } from "@/components/points/floating-points-effect";
import { NativeAppInitializer } from "@/components/mobile/native-app-initializer";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#020617",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://alltripx.com"),
  title: {
    default: "AllTripX | Tatil, Gezi Haritası, Şehir Rehberleri & Travel Map",
    template: "%s | AllTripX",
  },
  description:
    "Tatil, gezi ve rota planlama platformu: interaktif dünya seyahat haritası, şehir ve müze rehberleri, yürüyüş rotaları, canlı check-in ve gezgin ağı. Interactive world travel map, city guides, walking routes & explorer network.",
  keywords: [
    "tatil",
    "gezi",
    "gezi rehberi",
    "rota",
    "seyahat",
    "seyahat haritası",
    "gezilecek yerler",
    "şehir rehberi",
    "yürüyüş rotası",
    "dünya haritası",
    "tatil planı",
    "müze bileti",
    "yurtdışı eSIM",
    "gezgin",
    "tatil arkadaşı",
    "AllTripX",
    "TatildeBugün",
    "travel",
    "vacation",
    "trip planner",
    "travel map",
    "world travel map",
    "city guide",
    "places to visit",
    "walking itinerary",
    "tourist attractions",
    "museum tickets",
    "travel eSIM",
    "travel buddy",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "AllTripX | Tatil, Gezi Haritası, Şehir Rehberleri & Travel Map",
    description:
      "Tatil ve gezi rotanı haritala, şehir rehberlerini keşfet, canlı check-in ile puan topla ve gezginlerle eşleş. Map your travels, explore city guides & match routes worldwide.",
    url: "https://alltripx.com",
    siteName: "AllTripX",
    locale: "tr_TR",
    alternateLocale: ["en_US"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "AllTripX — Global Travel Map & City Guides",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AllTripX | Tatil, Gezi Haritası, Şehir Rehberleri & Travel Map",
    description:
      "Gezilecek yerler, akıllı yürüyüş rotaları, interaktif dünya haritası ve Gezgin Ligi. City guides, walking routes & interactive travel map.",
    images: ["/opengraph-image"],
  },
  alternates: {
    canonical: "https://alltripx.com",
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLocale = await getServerLocale();

  return (
    <html lang={initialLocale} suppressHydrationWarning>
      <body className={inter.className}>
        <LanguageProvider initialLocale={initialLocale}>
          <NativeAppInitializer />
          {children}
          <Toaster position="top-right" richColors />
          <FloatingPointsContainer />
        </LanguageProvider>
      </body>
    </html>
  );
}
