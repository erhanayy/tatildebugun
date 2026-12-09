import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AllTripX — Global Travel Map & City Guides",
    short_name: "AllTripX",
    description:
      "İnteraktif dünya seyahat haritası, 169 şehir yürüyüş rehberi, cihaz içi fotoğraf GPS eşleme ve gezgin ağı.",
    start_url: "/",
    display: "standalone",
    background_color: "#020617",
    theme_color: "#020617",
    orientation: "portrait",
    categories: ["travel", "navigation", "social"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}

