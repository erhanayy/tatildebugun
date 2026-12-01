"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { PublicTravelerVisitPin } from "@/lib/seo/public-profile";

interface PublicTravelerMapProps {
  pins: PublicTravelerVisitPin[];
  isEn: boolean;
}

export function PublicTravelerMap({ pins, isEn }: PublicTravelerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [32, 20],
      zoom: 2,
      minZoom: 2,
      maxZoom: 14,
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

    const bounds: L.LatLngExpression[] = [];

    for (const pin of pins) {
      if (typeof pin.latitude !== "number" || typeof pin.longitude !== "number") continue;
      if (!Number.isFinite(pin.latitude) || !Number.isFinite(pin.longitude)) continue;

      bounds.push([pin.latitude, pin.longitude]);

      const marker = L.circleMarker([pin.latitude, pin.longitude], {
        radius: 7,
        fillColor: "#22d3ee",
        color: "#0f172a",
        weight: 2,
        opacity: 1,
        fillOpacity: 0.92,
      }).addTo(map);

      const safeCity = pin.cityName.replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const safeCountry = (isEn ? pin.countryNameEn : pin.countryNameTr)
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

      const guideLink = pin.hasSeoGuide
        ? `<br/><a href="/destinations/${encodeURIComponent(
            pin.citySlug
          )}" style="color:#0891b2;font-weight:700;text-decoration:underline;font-size:12px;">${
            isEn ? "Open City Guide →" : "Şehir Rehberini Gör →"
          }</a>`
        : "";

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:130px;">
          <strong style="font-size:13px;color:#0f172a;">${safeCity}</strong>
          <div style="font-size:11px;color:#475569;">${safeCountry}${
            pin.visitYear ? ` • ${pin.visitYear}` : ""
          }</div>
          ${guideLink}
        </div>`
      );
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 6);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 6 });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [pins, isEn]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[340px] sm:h-[440px] rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 z-0"
    />
  );
}

