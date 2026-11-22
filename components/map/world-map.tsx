"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { Visit } from "@/lib/db/schema";
import { getCountryFlagHtml, COUNTRY_CENTERS } from "@/lib/country-flags";
import { MapThemeSwitcher, MAP_THEMES, type MapThemeId } from "./map-theme-switcher";
import { AddVisitModal } from "./add-visit-modal";
import { TripsDrawer } from "./trips-drawer";
import { CreateTripModal } from "./create-trip-modal";
import { TripRoutesDrawer } from "./trip-routes-drawer";
import { CityCheckinModal } from "@/components/checkin/city-checkin-modal";
import { deleteTrip, updateTripStatus, type TripWithStops } from "@/lib/actions/trips";
import { useTranslation } from "@/lib/i18n";
import { triggerFloatingPoints } from "@/components/points/floating-points-effect";
import {
  Globe2,
  MapPin,
  Calendar,
  Compass,
  Plus,
  RotateCcw,
  Sparkles,
  Plane,
  Clock,
  Pencil,
  Trash2,
  ListFilter,
  Navigation,
  Route,
  AlertCircle,
  LocateFixed,
} from "lucide-react";
import { deleteVisit } from "@/lib/actions/visits";
import { toast } from "sonner";
import "leaflet/dist/leaflet.css";

interface WorldMapProps {
  initialVisits: Visit[];
  initialTrips?: TripWithStops[];
}

export function WorldMap({ initialVisits, initialTrips = [] }: WorldMapProps) {
  const router = useRouter();
  const { t, locale } = useTranslation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const routesLayerRef = useRef<any>(null);
  const kktcLayerRef = useRef<any>(null);

  const [visits, setVisits] = useState<Visit[]>(initialVisits);
  const [tripsList, setTripsList] = useState<TripWithStops[]>(initialTrips);
  const [currentTheme, setCurrentTheme] = useState<MapThemeId>("voyager");
  const [currentZoom, setCurrentZoom] = useState<number>(2.5);
  const [isMapReady, setIsMapReady] = useState(false);

  // initialVisits veya initialTrips sunucudan güncellendiğinde senkronize et
  useEffect(() => {
    if (initialVisits && initialVisits.length > 0) {
      setVisits(initialVisits);
    }
  }, [initialVisits]);

  useEffect(() => {
    if (initialTrips) {
      setTripsList(initialTrips);
    }
  }, [initialTrips]);

  // Modal State (Ziyaret Ekleme / Düzenleme)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Rota State'leri (Yeni Rota Modalı, Rotalar Çekmecesi, Seçili Rota, Düzenlenen Rota)
  const [isCreateTripModalOpen, setIsCreateTripModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<TripWithStops | null>(null);
  const [isTripRoutesDrawerOpen, setIsTripRoutesDrawerOpen] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(true);

  // Seyahat Listesi Çekmecesi (Drawer)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCheckinModalOpen, setIsCheckinModalOpen] = useState(false);

  // Silme Onay Modal State'leri (Güvenilir UI - window.confirm yerine)
  const [visitToDelete, setVisitToDelete] = useState<Visit | null>(null);
  const [isDeletingVisit, setIsDeletingVisit] = useState(false);
  const [tripToDelete, setTripToDelete] = useState<TripWithStops | null>(null);
  const [isDeletingTrip, setIsDeletingTrip] = useState(false);

  // İstatistikler
  const stats = useMemo(() => {
    const uniqueCountries = new Set(visits.map((v) => v.countryCode.toUpperCase()));
    const uniqueCities = new Set(
      visits.map((v) => `${v.countryCode}_${v.cityName.toLowerCase().trim()}`)
    );
    const totalDays = visits.reduce((acc, v) => acc + (v.stayDurationDays || 1), 0);

    return {
      countryCount: uniqueCountries.size,
      cityCount: uniqueCities.size,
      tripCount: visits.length,
      totalDays,
    };
  }, [visits]);

  // Ülke Bazlı Gruplama (Dünya Seviyesi: Ülke Bayrağı + Görülen Farklı Şehir Sayısı)
  const countryAggregates = useMemo(() => {
    const map = new Map<
      string,
      {
        countryCode: string;
        countryName: string;
        distinctCities: Set<string>;
        lat: number;
        lng: number;
        visits: Visit[];
      }
    >();

    for (const v of visits) {
      const code = v.countryCode.toUpperCase();
      if (!map.has(code)) {
        const center = COUNTRY_CENTERS[code];
        map.set(code, {
          countryCode: code,
          countryName: v.countryName,
          distinctCities: new Set([v.cityName.trim().toLowerCase()]),
          lat: center ? center.lat : v.latitude,
          lng: center ? center.lng : v.longitude,
          visits: [v],
        });
      } else {
        const item = map.get(code)!;
        item.distinctCities.add(v.cityName.trim().toLowerCase());
        item.visits.push(v);
      }
    }

    return Array.from(map.values());
  }, [visits]);

  // Şehir Bazlı Gruplama (Şehir Seviyesi: Şehir Pini + Ziyaret Sayısı)
  const cityAggregates = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        cityName: string;
        countryName: string;
        countryCode: string;
        lat: number;
        lng: number;
        visitCount: number;
        visits: Visit[];
      }
    >();

    for (const v of visits) {
      const key = `${v.countryCode}_${v.cityName.trim().toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          cityName: v.cityName,
          countryName: v.countryName,
          countryCode: v.countryCode,
          lat: v.latitude,
          lng: v.longitude,
          visitCount: 1,
          visits: [v],
        });
      } else {
        const item = map.get(key)!;
        item.visitCount += 1;
        item.visits.push(v);
      }
    }

    return Array.from(map.values());
  }, [visits]);

  // 1. Haritayı Başlat (Leaflet Client Instance)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    let isMounted = true;

    import("leaflet").then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [25, 15],
        zoom: 2.5,
        minZoom: 2,
        maxZoom: 18,
        zoomControl: false,
        worldCopyJump: true,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Tema Katmanı
      const savedTheme = (localStorage.getItem("tatilde_map_theme") as MapThemeId) || "voyager";
      setCurrentTheme(savedTheme);
      const themeConfig = MAP_THEMES[savedTheme];

      const tileLayer = L.tileLayer(themeConfig.url, {
        attribution: themeConfig.attribution,
        maxZoom: 19,
      }).addTo(map);

      tileLayerRef.current = tileLayer;

      // Rota Çizgileri ve İşaretçiler Grupları
      const routesLayer = L.layerGroup().addTo(map);
      routesLayerRef.current = routesLayer;

      const markersLayer = L.layerGroup().addTo(map);
      markersLayerRef.current = markersLayer;

      const kktcLayer = L.layerGroup().addTo(map);
      kktcLayerRef.current = kktcLayer;

      map.on("zoomend", () => {
        setCurrentZoom(map.getZoom());
      });

      // Sağ Tıklama (Desktop ContextMenu -> Bayrak Ekle)
      map.on("contextmenu", (e: any) => {
        setSelectedCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
        setEditingVisit(null);
        setIsModalOpen(true);
      });

      // Mobil Uzun Basma (Long-Press Gesture)
      let touchTimer: any = null;
      let touchCoords: any = null;

      const container = mapContainerRef.current;
      if (container) {
        container.addEventListener(
          "touchstart",
          (e: TouchEvent) => {
            if (e.touches.length === 1) {
              const touch = e.touches[0];
              const containerPoint = L.point(
                touch.clientX - container.getBoundingClientRect().left,
                touch.clientY - container.getBoundingClientRect().top
              );
              touchCoords = map.containerPointToLatLng(containerPoint);

              touchTimer = setTimeout(() => {
                if (touchCoords) {
                  setSelectedCoords({ lat: touchCoords.lat, lng: touchCoords.lng });
                  setEditingVisit(null);
                  setIsModalOpen(true);
                  if (navigator.vibrate) navigator.vibrate(50);
                }
              }, 600);
            }
          },
          { passive: true }
        );

        container.addEventListener(
          "touchend",
          () => {
            if (touchTimer) clearTimeout(touchTimer);
          },
          { passive: true }
        );

        container.addEventListener(
          "touchmove",
          () => {
            if (touchTimer) clearTimeout(touchTimer);
          },
          { passive: true }
        );
      }

      mapInstanceRef.current = map;

      // Harita hazır olduğunda boyutunu tazele ve bayrak çizimini anında tetikle
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 50);
      setIsMapReady(true);
    });

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Harita Temasını Güncelle
  const handleThemeChange = (themeId: MapThemeId) => {
    setCurrentTheme(themeId);
    localStorage.setItem("tatilde_map_theme", themeId);

    if (mapInstanceRef.current && tileLayerRef.current) {
      import("leaflet").then((L) => {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
        const themeConfig = MAP_THEMES[themeId];
        const newLayer = L.tileLayer(themeConfig.url, {
          attribution: themeConfig.attribution,
          maxZoom: 19,
        }).addTo(mapInstanceRef.current);
        tileLayerRef.current = newLayer;
      });
    }
  };

  // 2.B. Kuzey Kıbrıs Türk Cumhuriyeti (KKTC) Egemenlik, Sınır ve Şehir Katmanı
  useEffect(() => {
    if (!mapInstanceRef.current || !kktcLayerRef.current || !isMapReady) return;

    import("leaflet").then((L) => {
      const kktcLayer = kktcLayerRef.current;
      kktcLayer.clearLayers();
      const map = mapInstanceRef.current;

      // KKTC Sınır Koordinatları (Kuzey Kıbrıs Türk Cumhuriyeti & Yeşil Hat)
      const KKTC_BORDER_COORDS: [number, number][] = [
        [35.698, 34.582], // Karpaz Zafer Burnu
        [35.534, 34.225],
        [35.395, 33.955],
        [35.125, 33.945], // Gazimağusa Liman
        [35.085, 33.925], // Derinya / Ateşkes Hattı
        [35.050, 33.520], // Ercan güneyi
        [35.170, 33.375], // Lefkoşa güneyi
        [35.178, 33.355], // Lefkoşa Ledra Palas / Yeşil Hat
        [35.175, 33.150], // Mammari / Deneia
        [35.165, 33.000], // Güzelyurt Bostancı
        [35.105, 32.845], // Lefke / Çamlıköy
        [35.163, 32.748], // Yeşilırmak kıyısı
        [35.210, 32.850],
        [35.405, 32.915], // Koruçam Burnu
        [35.355, 33.150], // Lapta
        [35.340, 33.320], // Girne
        [35.350, 33.550], // Esentepe / Tatlısu
        [35.420, 33.850], // Kantara
        [35.500, 34.100], // Yenierenköy
        [35.698, 34.582],
      ];

      // Yeşil Hat / Ateşkes Sınır Çizgisi
      const GREEN_LINE_COORDS: [number, number][] = [
        [35.163, 32.748],
        [35.105, 32.845],
        [35.165, 33.000],
        [35.175, 33.150],
        [35.178, 33.355],
        [35.170, 33.375],
        [35.050, 33.520],
        [35.085, 33.925],
      ];

      // 1. KKTC Poligonu (Hafif Kırmızı Pastel Vurgulu)
      L.polygon(KKTC_BORDER_COORDS, {
        color: "#dc2626",
        weight: 1.5,
        opacity: 0.85,
        fillColor: "#ef4444",
        fillOpacity: 0.08,
        dashArray: "4, 4",
      }).addTo(kktcLayer);

      // 2. Yeşil Hat Ateşkes Sınırı (Belirgin Sınır)
      L.polyline(GREEN_LINE_COORDS, {
        color: "#b91c1c",
        weight: 2.5,
        opacity: 0.95,
        dashArray: "6, 4",
      }).addTo(kktcLayer);

      // 3. Kalıcı KKTC Bayrak Kartı (Diğer ülke logoları ile birebir aynı: Sadece Bayrak, Yazı Yok)
      const hasKktcVisit = countryAggregates.some((c) => c.countryCode === "KKTC");
      if (!hasKktcVisit) {
        const kktcBadgeIcon = L.divIcon({
          className: "custom-country-flag-icon",
          html: `
            <div class="relative group cursor-pointer transform hover:scale-125 transition-transform duration-200" title="Kuzey Kıbrıs Türk Cumhuriyeti (KKTC)">
              <div class="flex items-center justify-center w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 shadow-xl border-2 border-cyan-500/80 hover:border-cyan-400">
                <svg width="24" height="16" viewBox="0 0 30 20" style="border: 1px solid #e2e8f0; border-radius: 2px;">
                  <rect width="30" height="20" fill="#fff"/>
                  <rect y="2" width="30" height="2.5" fill="#e30a17"/>
                  <rect y="15.5" width="30" height="2.5" fill="#e30a17"/>
                  <circle cx="12" cy="10" r="4.2" fill="#e30a17"/>
                  <circle cx="13.2" cy="10" r="3.3" fill="#fff"/>
                  <polygon points="16.5,10 14.5,10.6 15.2,12 13.8,11 13.2,12.5 13,10.7 11.5,10.7 12.7,9.7 11.8,8.5 13.4,9.1 14.2,7.7 14.2,9.5" fill="#e30a17"/>
                </svg>
              </div>
            </div>
          `,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });

        const badgeMarker = L.marker([35.25, 33.55], {
          icon: kktcBadgeIcon,
          zIndexOffset: 300,
        }).addTo(kktcLayer);

        badgeMarker.on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          map.flyTo([35.25, 33.55], 9, { duration: 1.2 });
        });
      }

      // 4. Şehir Etiketleri (Zoom >= 6.5 olduğunda Türkçe şehir adları görünür)
      if (currentZoom >= 6.5) {
        const KKTC_CITIES = [
          { name: "Lefkoşa", lat: 35.1856, lng: 33.3644, isCapital: true },
          { name: "Girne", lat: 35.3386, lng: 33.3186 },
          { name: "Gazimağusa", lat: 35.1250, lng: 33.9417 },
          { name: "Güzelyurt", lat: 35.1989, lng: 32.9931 },
          { name: "İskele", lat: 35.2892, lng: 33.8878 },
          { name: "Lefke", lat: 35.1167, lng: 32.8500 },
        ];

        KKTC_CITIES.forEach((c) => {
          const cityIcon = L.divIcon({
            className: "kktc-city-badge",
            html: `
              <div style="
                display: flex;
                align-items: center;
                gap: 4px;
                background: rgba(255, 255, 255, 0.94);
                color: #1e293b;
                border: 1px solid ${c.isCapital ? "#dc2626" : "#cbd5e1"};
                border-radius: 999px;
                padding: 1px 7px;
                box-shadow: 0 1px 5px rgba(0,0,0,0.18);
                font-family: ui-sans-serif, system-ui, sans-serif;
                font-size: 10px;
                font-weight: 700;
                white-space: nowrap;
                cursor: pointer;
              ">
                <span style="width: 5px; height: 5px; border-radius: 999px; background: ${c.isCapital ? "#dc2626" : "#0284c7"};"></span>
                <span>${c.name}${c.isCapital ? " 🏛️" : ""}</span>
              </div>
            `,
            iconSize: [80, 20],
            iconAnchor: [40, 10],
          });

          const cityMarker = L.marker([c.lat, c.lng], {
            icon: cityIcon,
            zIndexOffset: 350,
          }).addTo(kktcLayer);

          cityMarker.on("click", (e) => {
            L.DomEvent.stopPropagation(e);
            setSelectedCoords({ lat: c.lat, lng: c.lng });
            setEditingVisit(null);
            setIsModalOpen(true);
          });
        });
      }
    });
  }, [isMapReady, currentZoom]);

  // 3. Zoom Seviyesine ve Harita Hazırlığına Göre Markerları Çiz
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current || !isMapReady) return;

    import("leaflet").then((L) => {
      const markersLayer = markersLayerRef.current;
      markersLayer.clearLayers();

      const map = mapInstanceRef.current;
      const isCountryLevel = currentZoom >= 5;

      if (!isCountryLevel) {
        // --- 1. DÜNYA SEVİYESİ (Ülke Bayrağı + Görülen Şehir / Ziyaret Sayısı Rozeti) ---
        countryAggregates.forEach((item) => {
          const cityCount = item.distinctCities.size;
          const totalVisits = item.visits.length;
          const flagHtml = getCountryFlagHtml(item.countryCode, {
            width: 26,
            height: 18,
            alt: item.countryName,
          });

          // Tek şehirde çoklu ziyaret varsa (örn: Batum 3) ziyaret adedini (3) gösterir, birden çok şehir varsa şehir adedini gösterir
          const badgeText = cityCount === 1 && totalVisits > 1 ? totalVisits : cityCount;
          const badgeTitle = `${item.countryName}: ${cityCount} Şehir, ${totalVisits} Ziyaret`;

          const html = `
            <div class="relative group cursor-pointer transform hover:scale-125 transition-transform duration-200" title="${badgeTitle}">
              <div class="flex items-center justify-center w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 shadow-xl border-2 border-cyan-500/80 hover:border-cyan-400">
                ${flagHtml}
              </div>
              <div class="absolute -top-2 -right-2 flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-[11px] font-extrabold shadow-md border-2 border-white dark:border-slate-900">
                ${badgeText}
              </div>
            </div>
          `;

          const customIcon = L.divIcon({
            html,
            className: "custom-country-flag-icon",
            iconSize: [44, 44],
            iconAnchor: [22, 22],
          });

          const marker = L.marker([item.lat, item.lng], { icon: customIcon }).addTo(markersLayer);

          marker.on("dblclick", (e: any) => {
            L.DomEvent.stopPropagation(e);
            map.flyTo([item.lat, item.lng], 6, { duration: 1.2 });
          });

          marker.on("click", (e: any) => {
            if (window.innerWidth < 768) {
              L.DomEvent.stopPropagation(e);
              map.flyTo([item.lat, item.lng], 6, { duration: 1.2 });
            }
          });

          const popupHtml = `
            <div class="p-3 text-slate-900 font-sans">
              <div class="flex items-center gap-2 mb-1.5">
                <span class="inline-flex items-center shrink-0">${flagHtml}</span>
                <span class="font-extrabold text-sm">${item.countryName}</span>
              </div>
              <p class="text-xs text-slate-600 mb-2">
                Bu ülkede <b>${cityCount}</b> farklı şehir, toplam <b>${totalVisits}</b> ziyaret kaydınız var.
              </p>
              <div class="text-[11px] text-cyan-600 font-bold">
                👉 Şehirleri görmek için çift tıklayın
              </div>
            </div>
          `;
          marker.bindPopup(popupHtml, { closeButton: false, offset: [0, -10] });
        });
      } else {
        // --- 2. ŞEHİR SEVİYESİ (Şehir Pini + Toplam Ziyaret Sayısı + Doğrudan Düzenleme/Silme) ---
        cityAggregates.forEach((city) => {
          const visitCount = city.visitCount;
          const flag = getCountryFlagHtml(city.countryCode, { width: 22, height: 16 });

          const html = `
            <div class="relative group cursor-pointer transform hover:scale-125 transition-transform duration-200">
              <div class="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-lg border-2 border-white dark:border-slate-800">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              </div>
              <div class="absolute -top-1.5 -right-1.5 flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black shadow-md border-2 border-white dark:border-slate-900">
                ${visitCount}
              </div>
              <div class="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded-md bg-slate-900/90 text-white text-[10px] font-bold shadow-md pointer-events-none">
                ${city.cityName}
              </div>
            </div>
          `;

          const customIcon = L.divIcon({
            html,
            className: "custom-city-pin-icon",
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          });

          const marker = L.marker([city.lat, city.lng], { icon: customIcon }).addTo(markersLayer);

          // Şehir Detay Kartı DOM & Olay Dinleyicileri
          const popupContent = document.createElement("div");
          popupContent.className = "p-3 font-sans text-slate-900 min-w-[240px]";

          let visitsListHtml = city.visits
            .map((v) => {
              const dateStr =
                v.dateType === "exact" && v.startDate && v.endDate
                  ? `${new Date(v.startDate).toLocaleDateString("tr-TR")} - ${new Date(
                      v.endDate
                    ).toLocaleDateString("tr-TR")}`
                  : v.dateType === "timeless"
                  ? "Zamansız Ziyaret"
                  : `${v.visitYear || ""} ${v.visitMonth ? `(${v.visitMonth}. Ay)` : ""}`;

              const durationBadge =
                v.dateType === "timeless"
                  ? `<span class="text-amber-600 font-bold bg-amber-50 px-1.5 py-0.5 rounded text-[10px]">Zamansız</span>`
                  : `<span class="text-cyan-600 font-bold">${v.stayDurationDays} Gün</span>`;

              return `
                <div class="py-2 border-b border-slate-100 last:border-0 text-xs space-y-1">
                  <div class="flex items-center justify-between font-semibold text-slate-800">
                    <div class="flex items-center gap-1.5">
                      <span>${v.visitType === "business" ? "💼 İş Ziyareti" : "🏖️ Turistik"}</span>
                      ${v.districtName ? `<span class="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">📍 ${v.districtName}</span>` : ""}
                    </div>
                    ${durationBadge}
                  </div>
                  <div class="text-[11px] text-slate-500">${dateStr}</div>
                  ${v.notes ? `<div class="text-[11px] text-slate-600 italic">"${v.notes}"</div>` : ""}
                  
                  <div class="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      data-edit-id="${v.id}"
                      class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 hover:bg-cyan-50 text-slate-700 hover:text-cyan-600 transition-colors cursor-pointer"
                    >
                      ✏️ Düzenle
                    </button>
                    <button
                      type="button"
                      data-delete-id="${v.id}"
                      class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      🗑️ Sil
                    </button>
                  </div>
                </div>
              `;
            })
            .join("");

          popupContent.innerHTML = `
            <div class="flex items-center gap-2 mb-2 pb-2 border-b border-slate-200">
              <span class="inline-flex items-center shrink-0">${flag}</span>
              <div>
                <h4 class="font-bold text-sm leading-tight">${city.cityName}</h4>
                <p class="text-[11px] text-slate-500">${city.countryName}</p>
              </div>
            </div>
            <div class="mb-2">
              <span class="inline-block px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-[10px] font-bold">
                Toplam ${visitCount} Kez Ziyaret Edildi
              </span>
            </div>
            <div class="max-h-48 overflow-y-auto space-y-1">
              ${visitsListHtml}
            </div>
          `;

          // Popup içi Düzenle ve Sil Olay Dinleyicileri
          popupContent.addEventListener("click", (e) => {
            e.stopPropagation();

            const target = (e.target as HTMLElement).closest("[data-edit-id]") as HTMLElement;
            if (target) {
              e.preventDefault();
              const vId = target.getAttribute("data-edit-id");
              const found = city.visits.find((x) => x.id === vId);
              if (found) {
                marker.closePopup();
                setEditingVisit(found);
                setSelectedCoords({ lat: found.latitude, lng: found.longitude });
                setIsModalOpen(true);
              }
            }

            const delTarget = (e.target as HTMLElement).closest("[data-delete-id]") as HTMLElement;
            if (delTarget) {
              e.preventDefault();
              const vId = delTarget.getAttribute("data-delete-id");
              const found = city.visits.find((x) => x.id === vId);
              if (found) {
                marker.closePopup();
                setVisitToDelete(found);
              }
            }
          });

          // Leaflet'in popup tıklamalarını haritaya iletip popup'ı anında kapatmasını engelle
          L.DomEvent.disableClickPropagation(popupContent);
          L.DomEvent.disableScrollPropagation(popupContent);

          marker.bindPopup(popupContent, { offset: [0, -15] });
        });
      }
    });
  }, [countryAggregates, cityAggregates, currentZoom, isMapReady]);

  // 4. Rota Çizgilerini (Polyline) Çiz
  useEffect(() => {
    if (!mapInstanceRef.current || !routesLayerRef.current || !isMapReady) return;

    import("leaflet").then((L) => {
      const routesLayer = routesLayerRef.current;
      routesLayer.clearLayers();

      if (!showRoutes || tripsList.length === 0) return;

      const map = mapInstanceRef.current;

      tripsList.forEach((trip) => {
        if (!trip.stops || trip.stops.length < 2) return;

        const sortedStops = [...trip.stops].sort((a, b) => a.stopOrder - b.stopOrder);
        const latlngs: [number, number][] = sortedStops.map((s) => [s.latitude, s.longitude]);

        const isPlanned = trip.status === "planned";
        const isSelected = selectedTripId === trip.id;

        // Tamamlananlar: Zümrüt Yeşili/Turkuaz (#06b6d4)
        // Planlananlar: Pembe/Fuşya (#ec4899)
        // Seçili Olan: Parlak Mavi (#3b82f6)
        const color = isSelected ? "#3b82f6" : isPlanned ? "#ec4899" : "#06b6d4";
        const weight = isSelected ? 5 : 3.5;
        const opacity = selectedTripId ? (isSelected ? 1 : 0.25) : 0.85;
        const dashArray = isPlanned ? "8, 8" : undefined;

        const polyline = L.polyline(latlngs, {
          color,
          weight,
          opacity,
          dashArray,
          lineJoin: "round",
          lineCap: "round",
        }).addTo(routesLayer);

        const dateStr =
          trip.startDate && trip.endDate
            ? `${new Date(trip.startDate).toLocaleDateString("tr-TR")} - ${new Date(
                trip.endDate
              ).toLocaleDateString("tr-TR")}`
            : "Tarihsiz Rota";

        const stopsFlow = sortedStops
          .map((s) => `<b>${s.cityName}</b> ${getCountryFlagHtml(s.countryCode, { width: 16, height: 11 })}`)
          .join(" ➔ ");

        const popupHtml = `
          <div class="p-3 text-slate-900 font-sans max-w-xs">
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="font-extrabold text-sm">${trip.title}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${
                isPlanned ? "bg-pink-100 text-pink-700" : "bg-cyan-100 text-cyan-800"
              }">
                ${isPlanned ? "Planlanan" : "Tamamlandı"}
              </span>
            </div>
            <div class="text-[11px] text-slate-500 mb-2">
              📅 ${dateStr} • 🚗 ${trip.transportType.toUpperCase()}
            </div>
            <div class="text-xs text-slate-700 bg-slate-100 p-2 rounded-lg leading-relaxed">
              ${stopsFlow}
            </div>
            <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; gap: 6px;">
              ${
                isPlanned
                  ? `<button type="button" onclick="window.__tatildeCompleteTrip('${trip.id}')" style="background:#059669; color:white; padding:4px 9px; border-radius:8px; font-size:11px; font-weight:bold; border:none; cursor:pointer; display:flex; align-items:center; gap:3px; box-shadow:0 1px 3px rgba(0,0,0,0.15);">✓ Gerçekleştirdim</button>`
                  : `<span style="font-size:11px; color:#059669; font-weight:bold; display:flex; align-items:center; gap:2px;">🏆 Tamamlandı</span>`
              }
              <div style="display:flex; align-items:center; gap:4px;">
                <button type="button" onclick="window.__tatildeEditTrip('${trip.id}')" style="background:#f1f5f9; color:#1e293b; padding:4px 8px; border-radius:8px; font-size:11px; font-weight:bold; border:1px solid #cbd5e1; cursor:pointer;">✏️ Düzenle</button>
                <button type="button" onclick="window.__tatildeDeleteTrip('${trip.id}')" style="background:#fef2f2; color:#dc2626; padding:4px 8px; border-radius:8px; font-size:11px; font-weight:bold; border:1px solid #fecaca; cursor:pointer;">🗑️ Sil</button>
              </div>
            </div>
          </div>
        `;

        polyline.bindPopup(popupHtml);
        polyline.on("click", () => {
          setSelectedTripId(trip.id);
        });

        // Rota çizgisi ortası (Midpoint) hesabı:
        let midLat = latlngs[0][0];
        let midLng = latlngs[0][1];
        if (latlngs.length >= 2) {
          const midIdx = Math.floor(latlngs.length / 2);
          const p1 = latlngs[midIdx - 1];
          const p2 = latlngs[midIdx];
          midLat = (p1[0] + p2[0]) / 2;
          midLng = (p1[1] + p2[1]) / 2;
        }

        // Ulaşım ikonu
        const transportEmoji =
          trip.transportType === "flight"
            ? "✈️"
            : trip.transportType === "car"
            ? "🚗"
            : trip.transportType === "train"
            ? "🚆"
            : trip.transportType === "bus"
            ? "🚌"
            : trip.transportType === "motorbike"
            ? "🏍️"
            : trip.transportType === "bicycle"
            ? "🚲"
            : "🚗";

        // Varış veya ana rota ülkesi bayrağı
        const destStop = sortedStops.length > 2 ? sortedStops[1] : sortedStops[sortedStops.length - 1];
        const mainFlagHtml = getCountryFlagHtml(destStop.countryCode, { width: 18, height: 12, alt: destStop.countryCode });

        // Çizgi Ortası Rota Rozeti / Bayrağı (Route Center Badge)
        const centerBadgeBg = isSelected ? "#2563eb" : isPlanned ? "#ec4899" : "#059669";
        const centerBadgeIcon = L.divIcon({
          className: "trip-center-badge-marker",
          html: `
            <div style="display:flex; flex-direction:column; align-items:center; cursor:pointer; transform: scale(${isSelected ? 1.08 : 1}); transition: transform 0.2s;">
              <div style="
                background: ${isSelected ? "#1e293b" : "rgba(255, 255, 255, 0.96)"};
                color: ${isSelected ? "#ffffff" : "#0f172a"};
                border-radius: 999px;
                padding: 4px 10px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.3), 0 0 0 2px ${centerBadgeBg};
                display: flex;
                align-items: center;
                gap: 5px;
                font-family: ui-sans-serif, system-ui, sans-serif;
                font-size: 11px;
                font-weight: 800;
                white-space: nowrap;
              ">
                <span style="font-size: 12px;">${transportEmoji}</span>
                ${mainFlagHtml}
                <span style="max-width: 110px; overflow: hidden; text-overflow: ellipsis;">${trip.title}</span>
                <span style="
                  background: ${centerBadgeBg};
                  color: white;
                  border-radius: 999px;
                  padding: 1px 6px;
                  font-size: 9px;
                  line-height: 1.2;
                  font-weight: bold;
                ">
                  ${isPlanned ? "Plan" : "🏆"}
                </span>
              </div>
              <div style="
                width: 0; 
                height: 0; 
                border-left: 5px solid transparent;
                border-right: 5px solid transparent;
                border-top: 5px solid ${centerBadgeBg};
              "></div>
            </div>
          `,
          iconSize: [140, 32],
          iconAnchor: [70, 32],
        });

        const centerMarker = L.marker([midLat, midLng], {
          icon: centerBadgeIcon,
          zIndexOffset: isSelected ? 1000 : 500,
        }).addTo(routesLayer);

        centerMarker.bindPopup(popupHtml);
        centerMarker.on("click", () => {
          setSelectedTripId(trip.id);
          centerMarker.openPopup();
        });

        // Her durak için o ülkenin bayrağı ve durak rozetini taşıyan harita pini ekle
        sortedStops.forEach((stop, idx) => {
          const isOrigin = stop.stopOrder === 0 || idx === 0;
          const isReturn = stop.stopOrder === sortedStops.length - 1 || idx === sortedStops.length - 1;
          const flagHtml = getCountryFlagHtml(stop.countryCode, { width: 16, height: 11, alt: stop.countryCode });
          const badgeLabel = isOrigin ? "🛫" : isReturn ? "🛬" : `${idx}`;
          const badgeBg = isOrigin ? "#10b981" : isReturn ? "#6366f1" : isPlanned ? "#ec4899" : "#06b6d4";

          const icon = L.divIcon({
            className: "trip-stop-flag-marker",
            html: `
              <div style="display:flex; flex-direction:column; align-items:center; cursor:pointer;">
                <div style="background: white; border-radius: 999px; padding: 2px 7px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); display: flex; align-items: center; gap: 4px; border: 2px solid ${badgeBg}; font-size: 11px; font-weight: bold; white-space: nowrap;">
                  ${flagHtml}
                  <span style="font-size: 10px; color: #1e293b; max-width: 75px; overflow: hidden; text-overflow: ellipsis;">${stop.cityName}</span>
                  <span style="background: ${badgeBg}; color: white; border-radius: 999px; padding: 1px 4px; font-size: 9px; line-height: 1;">${badgeLabel}</span>
                </div>
              </div>
            `,
            iconSize: [85, 26],
            iconAnchor: [42, 13],
          });

          const stopDates =
            stop.arrivalDate && stop.departureDate
              ? `${new Date(stop.arrivalDate).toLocaleDateString("tr-TR", {
                  day: "numeric",
                  month: "short",
                })} - ${new Date(stop.departureDate).toLocaleDateString("tr-TR", {
                  day: "numeric",
                  month: "short",
                })}`
              : "";

          const marker = L.marker([stop.latitude, stop.longitude], { icon }).addTo(routesLayer);
          marker.bindPopup(`
            <div style="padding: 4px 6px; font-family: sans-serif; font-size: 12px;">
              <div style="font-weight: bold; font-size: 13px; margin-bottom: 2px; display: flex; align-items: center; gap: 6px;">${flagHtml} <span>${stop.cityName}</span></div>
              <div style="font-size: 11px; color: #64748b;">${stop.notes || (isOrigin ? "Başlangıç Noktası" : isReturn ? "Dönüş Noktası" : `${idx}. Durak`)}</div>
              ${stopDates ? `<div style="font-size: 11px; color: #0284c7; font-weight: 600; margin-top: 4px;">📅 ${stopDates}</div>` : ""}
            </div>
          `);
        });

        // Eğer bu rota seçildiyse haritayı bu rotaya odakla
        if (isSelected) {
          map.fitBounds(polyline.getBounds(), {
            padding: [60, 60],
            maxZoom: 7,
          });
        }
      });
    });
  }, [tripsList, showRoutes, selectedTripId, isMapReady]);

  // Yeni veya Düzenlenen Ziyaret(ler) Kaydedildiğinde
  const handleVisitSuccess = (savedVisits: Visit | Visit[]) => {
    const list = Array.isArray(savedVisits) ? savedVisits : [savedVisits];
    setVisits((prev) => {
      let updated = [...prev];
      for (const sv of list) {
        const idx = updated.findIndex((v) => v.id === sv.id);
        if (idx >= 0) {
          updated[idx] = sv;
        } else {
          updated.unshift(sv);
        }
      }
      return updated;
    });
    setEditingVisit(null);

    // Yeni eklenen şehre otomatik yumuşak zoom yap ve odaklan (Şehir seviyesine geç)
    if (list.length > 0 && mapInstanceRef.current) {
      const first = list[0];
      mapInstanceRef.current.flyTo([first.latitude, first.longitude], 7, {
        duration: 1.2,
      });
    }
  };

  // Ziyaret Silindiğinde
  const handleDeleteVisit = (visitId: string) => {
    setVisits((prev) => prev.filter((v) => v.id !== visitId));
  };

  // Şehre Odaklan (flyTo)
  const handleFocusCity = (lat: number, lng: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 8, { duration: 1.2 });
    }
  };

  // Düzenleme Başlat
  const handleEditVisitFromDrawer = (visit: Visit) => {
    setEditingVisit(visit);
    setSelectedCoords({ lat: visit.latitude, lng: visit.longitude });
    setIsModalOpen(true);
  };

  // Zoom Sıfırlama
  const handleResetZoom = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([25, 15], 2.5, { duration: 1 });
    }
  };

  // Yeni Rota Oluşturulduğunda
  const handleTripCreated = (newTrip: TripWithStops) => {
    setTripsList((prev) => [newTrip, ...prev]);
    setSelectedTripId(newTrip.id);
  };

  // Rota Güncellendiğinde
  const handleTripUpdated = (updatedTrip: TripWithStops) => {
    setTripsList((prev) => prev.map((t) => (t.id === updatedTrip.id ? updatedTrip : t)));
    setSelectedTripId(updatedTrip.id);
  };

  // Rota Düzenleme Başlat
  const handleEditTrip = (trip: TripWithStops) => {
    setEditingTrip(trip);
    setIsCreateTripModalOpen(true);
  };

  // Rota Durumunu "Tamamlandı" Yap ("Evet Gerçekleştirdim")
  const handleCompleteTrip = async (tripId: string) => {
    const res = await updateTripStatus(tripId, "completed");
    if (res.success && res.trip) {
      toast.success("Tebrikler! Rota 'Tamamlandı' olarak işaretlendi! 🏆🎉");
      setTripsList((prev) => prev.map((t) => (t.id === tripId ? res.trip! : t)));
      if (typeof res.pointsDelta === "number" && res.pointsDelta !== 0) {
        triggerFloatingPoints({
          points: res.pointsDelta,
          label: `${res.trip.title} Tamamlandı!`,
        });
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("refresh-points"));
      }
      router.refresh();
    } else {
      toast.error(res.message || "Rota durumu güncellenemedi.");
    }
  };

  // Haritadan veya Popup'tan Rota Silme Onayı (Modal Tetikleyici)
  const handleDeleteTripFromMap = (tripId: string) => {
    const target = tripsList.find((t) => t.id === tripId);
    if (target) {
      setTripToDelete(target);
    }
  };

  // Ziyaret Silme Kesin Onaylandı
  const handleConfirmDeleteVisit = async () => {
    if (!visitToDelete) return;
    setIsDeletingVisit(true);
    try {
      const res = await deleteVisit(visitToDelete.id);
      if (res.success) {
        toast.success("Seyahat kaydı başarıyla silindi. 🗑️");
        handleDeleteVisit(visitToDelete.id);
        triggerFloatingPoints({
          points: -10,
          label: `${visitToDelete.cityName} Pini İadesi`,
        });
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("refresh-points"));
        }
        router.refresh();
        setVisitToDelete(null);
      } else {
        toast.error(res.message || "Silme başarısız.");
      }
    } catch (e) {
      toast.error("Silme işlemi sırasında hata oluştu.");
    } finally {
      setIsDeletingVisit(false);
    }
  };

  // Rota Silme Kesin Onaylandı
  const handleConfirmDeleteTrip = async () => {
    if (!tripToDelete) return;
    setIsDeletingTrip(true);
    try {
      const res = await deleteTrip(tripToDelete.id);
      if (res.success) {
        toast.success("Rota başarıyla silindi. 🗑️");
        setTripsList((prev) => prev.filter((t) => t.id !== tripToDelete.id));
        if (selectedTripId === tripToDelete.id) {
          setSelectedTripId(null);
        }
        if (typeof res.pointsDelta === "number" && res.pointsDelta !== 0) {
          triggerFloatingPoints({
            points: res.pointsDelta,
            label: `${tripToDelete.title} Rotası İadesi`,
          });
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("refresh-points"));
        }
        router.refresh();
        setTripToDelete(null);
      } else {
        toast.error(res.message || "Rota silinemedi.");
      }
    } catch (e) {
      toast.error("Rota silme işlemi sırasında hata oluştu.");
    } finally {
      setIsDeletingTrip(false);
    }
  };

  // Harita Popup Butonları İçin Window Dinleyicileri
  useEffect(() => {
    (window as any).__tatildeCompleteTrip = (tripId: string) => {
      handleCompleteTrip(tripId);
    };
    (window as any).__tatildeEditTrip = (tripId: string) => {
      const target = tripsList.find((t) => t.id === tripId);
      if (target) handleEditTrip(target);
    };
    (window as any).__tatildeDeleteTrip = (tripId: string) => {
      handleDeleteTripFromMap(tripId);
    };

    return () => {
      delete (window as any).__tatildeCompleteTrip;
      delete (window as any).__tatildeEditTrip;
      delete (window as any).__tatildeDeleteTrip;
    };
  }, [tripsList, selectedTripId]);

  // Rota Silindiğinde (Çekmeceden)
  const handleDeleteTripFromDrawer = (tripId: string) => {
    setTripsList((prev) => prev.filter((t) => t.id !== tripId));
    if (selectedTripId === tripId) {
      setSelectedTripId(null);
    }
  };

  return (
    <div className="relative w-full h-[calc(100svh-185px)] min-h-[460px] sm:h-[720px] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 bg-slate-950">
      {/* 1. Üst Canlı İstatistik ve Kontrol Barı (Mobilde Ultra Kompakt, Masaüstünde Zengin) */}
      <div className="absolute top-2.5 left-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-4 z-[990] flex flex-wrap items-center justify-between gap-1.5 sm:gap-3 pointer-events-none">
        {/* İstatistik Rozetleri */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
          {/* Mobilde Ülke + Şehir Tek Birleşik Mini Hap */}
          <div className="flex sm:hidden items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md border border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-800 dark:text-white min-h-[34px]">
            <span className="inline-flex items-center gap-1">
              <Globe2 className="w-3.5 h-3.5 text-cyan-500" />
              <strong className="text-cyan-600 dark:text-cyan-400">{stats.countryCount}</strong>
            </span>
            <span className="text-slate-400">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              <strong className="text-blue-600 dark:text-blue-400">{stats.cityCount}</strong>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white">
            <Globe2 className="w-4 h-4 text-cyan-500" />
            <span>
              <strong className="text-cyan-600 dark:text-cyan-400 text-sm">
                {stats.countryCount}
              </strong>{" "}
              {t("common.countries")}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white">
            <MapPin className="w-4 h-4 text-blue-500" />
            <span>
              <strong className="text-blue-600 dark:text-blue-400 text-sm">
                {stats.cityCount}
              </strong>{" "}
              {t("common.cities")}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white">
            <Navigation className="w-4 h-4 text-indigo-500" />
            <span>
              <strong className="text-indigo-600 dark:text-indigo-400 text-sm">
                {tripsList.length}
              </strong>{" "}
              {t("map.routes")}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white">
            <Plane className="w-4 h-4 text-teal-500" />
            <span>
              <strong className="text-teal-600 dark:text-teal-400 text-sm">
                {stats.tripCount}
              </strong>{" "}
              {t("common.trips")}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-white">
            <Clock className="w-4 h-4 text-amber-500" />
            <span>
              <strong className="text-amber-500 text-sm">{stats.totalDays}</strong> {t("map.daysOnRoad")}
            </span>
          </div>
        </div>

        {/* Sağ Üst Aksiyonlar: Rotalar, Seyahatler, Reset Zoom & Tema Seçici */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
          {currentZoom >= 5 && (
            <button
              type="button"
              onClick={handleResetZoom}
              className="flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] sm:text-xs font-bold shadow-lg transition-all animate-in fade-in cursor-pointer min-h-[34px] sm:min-h-[38px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t("map.backToWorld")}</span>
            </button>
          )}

          {/* Rotalarım Butonu */}
          <button
            type="button"
            onClick={() => setIsTripRoutesDrawerOpen(true)}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md sm:shadow-lg border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white text-[11px] sm:text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer min-h-[34px] sm:min-h-[38px]"
            title={locale === "en" ? "View and Manage My Routes" : "Rotalarımı Görüntüle ve Yönet"}
          >
            <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500" />
            <span>{locale === "en" ? "Routes" : "Rotalar"} ({tripsList.length})</span>
          </button>

          {/* Seyahatlerim Çekmece Butonu */}
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-md sm:shadow-lg border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white text-[11px] sm:text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer min-h-[34px] sm:min-h-[38px]"
            title={locale === "en" ? "View and Manage All Visits" : "Tüm Seyahatlerimi Gör ve Yönet"}
          >
            <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-cyan-500" />
            <span>{locale === "en" ? "Trips" : "Geziler"} ({visits.length})</span>
          </button>

          <MapThemeSwitcher currentTheme={currentTheme} onThemeChange={handleThemeChange} />
        </div>
      </div>

      {/* 2. Harita DOM Konteyneri */}
      <div ref={mapContainerRef} className="w-full h-full z-0 cursor-grab active:cursor-grabbing" />

      {/* 3. İpuçları Alt Barı */}
      <div className="absolute bottom-4 left-4 z-[990] hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-md text-[11px] text-slate-300 border border-slate-700 pointer-events-none">
        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
        <span>
          {currentZoom < 5 ? t("map.tipZoomOut") : t("map.tipZoomIn")}
        </span>
      </div>

      {/* 4. Sağ Alt: 📍 Check-in, + Rota Oluştur & + Bayrak Ekle (Floating Action Buttons) */}
      <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 z-[990] flex flex-wrap justify-end items-center gap-1.5 sm:gap-3 max-w-[calc(100%-1.5rem)]">
        <button
          type="button"
          onClick={() => setIsCheckinModalOpen(true)}
          className="flex items-center gap-1.5 sm:gap-2 px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-[11px] sm:text-xs shadow-2xl shadow-emerald-500/30 transform hover:scale-105 active:scale-95 transition-all cursor-pointer min-h-[44px]"
        >
          <LocateFixed className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>Check-in</span>
        </button>

        <button
          type="button"
          onClick={() => setIsCreateTripModalOpen(true)}
          className="flex items-center gap-1.5 sm:gap-2 px-3 py-2.5 sm:px-4 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-[11px] sm:text-xs shadow-2xl shadow-indigo-500/30 transform hover:scale-105 active:scale-95 transition-all cursor-pointer min-h-[44px]"
        >
          <Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>{locale === "en" ? "Create Route" : "Rota Oluştur"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const center = mapInstanceRef.current
              ? mapInstanceRef.current.getCenter()
              : { lat: 41, lng: 29 };
            setSelectedCoords({ lat: center.lat, lng: center.lng });
            setEditingVisit(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 sm:gap-2 px-3 py-2.5 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-[11px] sm:text-xs shadow-2xl shadow-cyan-500/30 transform hover:scale-105 active:scale-95 transition-all cursor-pointer min-h-[44px]"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>{locale === "en" ? "Add Pin" : "Bayrak Ekle"}</span>
        </button>
      </div>

      {/* Canlı Şehir GPS Check-in Modalı */}
      <CityCheckinModal
        isOpen={isCheckinModalOpen}
        onClose={() => setIsCheckinModalOpen(false)}
      />

      {/* 5. Ziyaret Ekleme & Düzenleme Modalı */}
      <AddVisitModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingVisit(null);
        }}
        initialCoords={selectedCoords}
        editingVisit={editingVisit}
        onSuccess={handleVisitSuccess}
      />

      {/* 6. Rota Oluşturma & Düzenleme Modalı */}
      <CreateTripModal
        isOpen={isCreateTripModalOpen}
        onClose={() => {
          setIsCreateTripModalOpen(false);
          setEditingTrip(null);
        }}
        existingVisits={visits}
        onTripCreated={handleTripCreated}
        initialTrip={editingTrip}
        onTripUpdated={handleTripUpdated}
      />

      {/* 7. Seyahatlerim Yönetim Çekmecesi */}
      <TripsDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        visits={visits}
        onFocusCity={handleFocusCity}
        onEditVisit={handleEditVisitFromDrawer}
        onDeleteVisit={handleDeleteVisit}
      />

      {/* 8. Rotalarım Yönetim Çekmecesi */}
      <TripRoutesDrawer
        isOpen={isTripRoutesDrawerOpen}
        onClose={() => setIsTripRoutesDrawerOpen(false)}
        trips={tripsList}
        selectedTripId={selectedTripId}
        onSelectTrip={(t) => setSelectedTripId(t ? t.id : null)}
        onDeleteTrip={handleDeleteTripFromDrawer}
        onEditTrip={(trip) => {
          setIsTripRoutesDrawerOpen(false);
          handleEditTrip(trip);
        }}
        onTripUpdated={handleTripUpdated}
      />

      {/* 9. Ziyaret (Pin) Silme Onay Modalı */}
      {visitToDelete && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Seyahat Kaydını Sil
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-800 dark:text-slate-200">{visitToDelete.cityName}, {visitToDelete.countryName}</strong> kaydını silmek istediğinize emin misiniz?
              </p>
              <div className="pt-1">
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/50 py-1 px-2.5 rounded-lg border border-amber-200 dark:border-amber-900/50 inline-block">
                  ⚠️ Bu seyahat için kazanılan 10 Puan hesabınızdan düşülecektir.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisitToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isDeletingVisit}
                onClick={handleConfirmDeleteVisit}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeletingVisit ? "Siliniyor..." : "Evet, Sil"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. Rota Silme Onay Modalı */}
      {tripToDelete && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center">
              <Trash2 className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Seyahat Rotasını Sil
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong className="text-slate-800 dark:text-slate-200">"{tripToDelete.title}"</strong> rotasını silmek istediğinize emin misiniz?
              </p>
              {tripToDelete.status === "completed" && (
                <div className="pt-1">
                  <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/50 py-1 px-2.5 rounded-lg border border-amber-200 dark:border-amber-900/50 inline-block">
                    ⚠️ Bu rota için kazanılan 50 Puan hesabınızdan düşülecektir.
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTripToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isDeletingTrip}
                onClick={handleConfirmDeleteTrip}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-all disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeletingTrip ? "Siliniyor..." : "Evet, Sil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
