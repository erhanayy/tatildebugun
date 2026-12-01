"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PublicDestinationCard } from "@/lib/seo/destinations";

interface LandingDemoMapProps {
  cities: PublicDestinationCard[];
  isEn: boolean;
  onTryPinDrop: (coords: { lat: number; lng: number }) => void;
}

export function LandingDemoMap({ cities, isEn, onTryPinDrop }: LandingDemoMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tempPinRef = useRef<L.CircleMarker | null>(null);
  const onTryPinDropRef = useRef(onTryPinDrop);
  onTryPinDropRef.current = onTryPinDrop;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [38, 18],
      zoom: 3,
      minZoom: 2,
      maxZoom: 12,
      scrollWheelZoom: false,
      worldCopyJump: true,
    });

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles &copy; Esri",
        maxZoom: 16,
      }
    ).addTo(map);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 16,
        opacity: 0.85,
      }
    ).addTo(map);

    // Amiral şehir pinlerini çiz (tıklayınca üyeliksiz şehir rehberi pop-up'ı açılır)
    for (const city of cities) {
      if (typeof city.latitude !== "number" || typeof city.longitude !== "number") continue;
      if (!Number.isFinite(city.latitude) || !Number.isFinite(city.longitude)) continue;

      const marker = L.circleMarker([city.latitude, city.longitude], {
        radius: 7,
        fillColor: "#22d3ee",
        color: "#0f172a",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      }).addTo(map);

      const safeCity = city.cityName.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safeCountry = (isEn ? city.countryNameEn : city.countryNameTr)
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:155px;">
          <strong style="font-size:13px;color:#0f172a;">${safeCity}</strong>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${safeCountry} • ${city.placeCount} ${
            isEn ? "landmarks" : "mekan"
          }</div>
          <a href="/destinations/${encodeURIComponent(
            city.citySlug
          )}" style="display:inline-block;margin-top:6px;color:#0891b2;font-weight:800;text-decoration:underline;font-size:12px;">
            ${isEn ? "Open Free City Guide →" : "Üyeliksiz Rehberi Aç →"}
          </a>
        </div>`
      );
    }

    // Boş alana tıklayınca geçici sarı/zümrüt pin bırak & kayıt/giriş modalını tetikle
    map.on("click", (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      if (tempPinRef.current) {
        tempPinRef.current.remove();
      }
      tempPinRef.current = L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: "#f59e0b",
        color: "#ffffff",
        weight: 2.5,
        opacity: 1,
        fillOpacity: 0.95,
      }).addTo(map);

      onTryPinDropRef.current({ lat, lng });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tempPinRef.current = null;
    };
  }, [cities, isEn]);

  return (
    <div className="relative rounded-3xl overflow-hidden border border-cyan-500/30 shadow-2xl shadow-cyan-950/50 bg-slate-900">
      <div
        ref={containerRef}
        className="w-full h-[320px] sm:h-[410px] z-0"
      />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-[400]">
        <div className="px-3 py-1.5 rounded-xl bg-slate-950/90 border border-white/15 text-[11px] font-semibold text-slate-200 backdrop-blur-md">
          {isEn
            ? "👆 Tap a cyan dot for a free city guide • Tap anywhere else to try adding a pin (+10 pts)"
            : "👆 Turkuaz noktaya dokun → Rehberi aç • Boş bir yere dokun → Pin eklemeyi dene (+10 P)"}
        </div>
      </div>
    </div>
  );
}

