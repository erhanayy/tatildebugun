"use client";

import { useState, useEffect, useMemo, useTransition, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  getCityPlaces,
  togglePlaceVisit,
  updatePlaceVisit,
  setPlaceRating,
  createCustomPlace,
  batchRecordPlaceVisits,
  type CityPlaceItem,
} from "@/lib/actions/places";
import { triggerFloatingPoints } from "@/components/points/floating-points-effect";
import {
  Search,
  CheckCircle2,
  Circle,
  Star,
  Plus,
  Clock,
  Edit3,
  Coffee,
  ShoppingBag,
  Landmark,
  Trees,
  Camera,
  Utensils,
  Sparkles,
  X,
  Loader2,
  Calendar,
  Maximize2,
  Footprints,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";
import { CityItinerariesView } from "@/components/places/city-itineraries-view";
import { PhotoMatchModal } from "@/components/places/photo-match-modal";
import { PlaceTicketButton } from "@/components/partners/travel-deals-bar";
import {
  isNativeApp,
  pickNativePhotosWithGps,
  type NativePhotoGpsItem,
} from "@/lib/mobile/capacitor-bridge";

interface CityPlacesAccordionProps {
  cityName: string;
  countryCode: string;
  tripId: string;
  stopId?: string | null;
  latitude?: number;
  longitude?: number;
  onPlacesCountChange?: (total: number, visited: number) => void;
}

export function CityPlacesAccordion({
  cityName,
  countryCode,
  tripId,
  stopId,
  latitude,
  longitude,
  onPlacesCountChange,
}: CityPlacesAccordionProps) {
  const router = useRouter();
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [mounted, setMounted] = useState(false);

  function syncPointsFeedback(pointsDelta: number | undefined, label: string) {
    if (!pointsDelta || pointsDelta === 0) return;
    triggerFloatingPoints({
      points: pointsDelta,
      label,
      multiplier:
        pointsDelta > 0
          ? `+${pointsDelta} ${isEn ? "Pts" : "Puan"}`
          : `${pointsDelta} ${isEn ? "Pts" : "Puan"}`,
    });
    window.dispatchEvent(new CustomEvent("refresh-points"));
    router.refresh();
  }
  const [places, setPlaces] = useState<CityPlaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"places" | "itinerary">("places");
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unvisited" | "visited" | "photo">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [isPending, startTransition] = useTransition();

  // Fotoğraftan doğrudan seçim & tespit edilen mekanlar state'i (MAVİ)
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [initialPhotoFiles, setInitialPhotoFiles] = useState<File[] | null>(null);
  const [initialNativePhotos, setInitialNativePhotos] = useState<NativePhotoGpsItem[] | null>(null);
  const [photoDetectedPlaceIds, setPhotoDetectedPlaceIds] = useState<Set<string>>(new Set());

  async function handlePhotoButtonClick() {
    if (isNativeApp()) {
      const res = await pickNativePhotosWithGps(50);
      if (res) {
        if (!res.cancelled && res.photos.length > 0) {
          setInitialPhotoFiles(null);
          setInitialNativePhotos(res.photos);
          setIsPhotoModalOpen(true);
        }
        return;
      }
    }
    photoInputRef.current?.click();
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  function handleDirectPhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    setInitialPhotoFiles(fileArray);
    setIsPhotoModalOpen(true);
    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  }

  // Saat/Tarih Düzenleme Modalı State
  const [editingVisit, setEditingVisit] = useState<{
    place: CityPlaceItem;
    dateStr: string;
    timeStr: string;
  } | null>(null);

  // Özel Mekan Ekleme Modalı State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCategory, setCustomCategory] = useState<"cafe" | "shop" | "restaurant" | "historic" | "other">("cafe");
  const [customNotes, setCustomNotes] = useState("");
  const [customRating, setCustomRating] = useState<number>(5);

  // Hover edilen yıldız state'leri (Her kart için anlık canlı önizleme)
  const [hoveredRatings, setHoveredRatings] = useState<Record<string, number | null>>({});
  const [customRatingHover, setCustomRatingHover] = useState<number | null>(null);
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  // Mekanları Yükle
  async function loadPlaces() {
    setLoading(true);
    try {
      const res = await getCityPlaces(cityName, countryCode, tripId, latitude, longitude);
      if (res.success && res.places) {
        setPlaces(res.places);
        const visitedCount = res.places.filter((p) => p.isVisited).length;
        onPlacesCountChange?.(res.places.length, visitedCount);
      }
    } catch (e) {
      console.error(e);
      toast.error("Mekanlar yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlaces();
  }, [cityName, countryCode, tripId]);

  // Tik at veya tiki kaldır
  function handleToggle(place: CityPlaceItem) {
    const nextVisited = !place.isVisited;
    const now = new Date();

    // İyimser UI güncellemesi (Varsayılan olarak 5 yıldız zorlamaz, kullanıcının seçimine bırakır)
    setPlaces((prev) =>
      prev.map((p) =>
        p.id === place.id
          ? {
              ...p,
              isVisited: nextVisited,
              visitedAt: nextVisited ? now : null,
              userRating: nextVisited ? (p.userRating ?? null) : null,
            }
          : p
      )
    );

    startTransition(async () => {
      const res = await togglePlaceVisit({
        tripId,
        stopId,
        placeId: place.id,
        userRating: nextVisited ? (place.userRating ?? undefined) : undefined,
      });

      if (!res.success) {
        toast.error(res.error || "İşlem başarısız oldu.");
        // Geri al
        loadPlaces();
      } else {
        if (res.action === "added") {
          toast.success(`${place.name} görüldü olarak kaydedildi! 🎯`);
          syncPointsFeedback(res.pointsDelta, `${place.name} Görülen Yer`);
          if (res.visitId) {
            setPlaces((prev) =>
              prev.map((p) =>
                p.id === place.id ? { ...p, visitId: res.visitId, isVisited: true } : p
              )
            );
          }
        } else {
          toast.info(`${place.name} ziyareti kaldırıldı.`);
          syncPointsFeedback(res.pointsDelta, `${place.name} Çıkarıldı`);
          setPlaces((prev) =>
            prev.map((p) =>
              p.id === place.id ? { ...p, visitId: null, isVisited: false, userRating: null } : p
            )
          );
        }
      }
    });
  }

  // Yıldız puanı güncelle (Aynı yıldıza tekrar basarsa puanı kaldırır)
  function handleRatingChange(place: CityPlaceItem, rating: number) {
    const newRating = place.userRating === rating ? null : rating;

    // 1. Anında UI'ı güncelle (Yıldızlar anında sarı kalsın, gecikme olmasın)
    setPlaces((prev) =>
      prev.map((p) =>
        p.id === place.id
          ? {
              ...p,
              userRating: newRating,
              isVisited: true,
              visitedAt: p.visitedAt || new Date(),
            }
          : p
      )
    );

    // 2. Tıklanan kartın hover state'ini anında temizle
    setHoveredRatings((prev) => ({ ...prev, [place.id]: null }));

    startTransition(async () => {
      const res = await setPlaceRating({
        tripId,
        placeId: place.id,
        stopId,
        userRating: newRating,
      });

      if (res.success) {
        if (newRating) {
          toast.success(`Puan kaydedildi: ${newRating} Yıldız ⭐`);
        } else {
          toast.info("Puan kaldırıldı.");
        }
        syncPointsFeedback(res.pointsDelta, `${place.name} Görülen Yer`);
        if (res.visitId) {
          setPlaces((prev) =>
            prev.map((p) =>
              p.id === place.id ? { ...p, visitId: res.visitId, isVisited: true } : p
            )
          );
        }
      } else {
        toast.error(res.error || "Puan kaydedilemedi");
        loadPlaces();
      }
    });
  }

  // Düzenleme modalını aç
  function openEditModal(place: CityPlaceItem) {
    const vDate = place.visitedAt ? new Date(place.visitedAt) : new Date();
    const yyyy = vDate.getFullYear();
    const mm = String(vDate.getMonth() + 1).padStart(2, "0");
    const dd = String(vDate.getDate()).padStart(2, "0");
    const hh = String(vDate.getHours()).padStart(2, "0");
    const min = String(vDate.getMinutes()).padStart(2, "0");

    setEditingVisit({
      place,
      dateStr: `${yyyy}-${mm}-${dd}`,
      timeStr: `${hh}:${min}`,
    });
  }

  // Tarih ve saati kaydet
  function handleSaveDateTime() {
    if (!editingVisit || !editingVisit.place.visitId) return;

    const [yyyy, mm, dd] = editingVisit.dateStr.split("-").map(Number);
    const [hh, min] = editingVisit.timeStr.split(":").map(Number);
    const updatedDate = new Date(yyyy, mm - 1, dd, hh, min);

    const placeId = editingVisit.place.id;
    const visitId = editingVisit.place.visitId;

    setPlaces((prev) =>
      prev.map((p) => (p.id === placeId ? { ...p, visitedAt: updatedDate } : p))
    );
    setEditingVisit(null);

    startTransition(async () => {
      const res = await updatePlaceVisit({
        visitId,
        visitedAt: updatedDate.toISOString(),
      });
      if (res.success) {
        toast.success("Ziyaret zamanı güncellendi! 🕒");
      } else {
        toast.error("Zaman güncellenemedi.");
      }
    });
  }

  // Özel mekan ekleme
  function handleCreateCustom() {
    if (!customName.trim()) {
      toast.error("Lütfen bir mekan adı giriniz.");
      return;
    }

    startTransition(async () => {
      const res = await createCustomPlace({
        tripId,
        stopId,
        cityName,
        countryCode,
        name: customName.trim(),
        category: customCategory,
        notes: customNotes.trim() || undefined,
        userRating: customRating,
      });

      if (res.success && res.place) {
        toast.success(`${customName} eklendi ve görüldü olarak kaydedildi! 🌟`);
        syncPointsFeedback(res.pointsDelta, `${customName} Görülen Yer`);
        setPlaces((prev) => [res.place, ...prev]);
        setIsAddModalOpen(false);
        setCustomName("");
        setCustomNotes("");
        setCustomRating(5);
      } else {
        toast.error(res.error || "Özel mekan eklenemedi.");
      }
    });
  }

  // Filtreleme mantığı
  const filteredPlaces = useMemo(() => {
    return places.filter((p) => {
      // 1. Arama filtresi
      if (searchTerm.trim().length >= 2) {
        const query = searchTerm.toLowerCase().trim();
        const matchName = p.name.toLowerCase().includes(query);
        const matchDesc = p.description?.toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }

      // 2. Durum filtresi (Tümü / Görülmeyenler / Görülenler / Fotoğraftan Tespit Edilenler)
      if (statusFilter === "unvisited" && p.isVisited) return false;
      if (statusFilter === "visited" && !p.isVisited) return false;
      if (statusFilter === "photo" && (p.isVisited || !photoDetectedPlaceIds.has(p.id))) return false;

      // 3. Kategori filtresi
      if (categoryFilter !== "all") {
        if (categoryFilter === "historic" && !["monument", "museum", "historic"].includes(p.category)) return false;
        if (categoryFilter === "cafe" && !["cafe", "restaurant"].includes(p.category)) return false;
        if (categoryFilter === "shop" && p.category !== "shop") return false;
        if (categoryFilter === "nature" && !["nature", "view"].includes(p.category)) return false;
      }

      return true;
    });
  }, [places, searchTerm, statusFilter, categoryFilter, photoDetectedPlaceIds]);

  const totalCount = places.length;
  const visitedCount = places.filter((p) => p.isVisited).length;
  const unvisitedCount = totalCount - visitedCount;
  const photoDetectedCount = places.filter((p) => !p.isVisited && photoDetectedPlaceIds.has(p.id)).length;

  function getCategoryIcon(cat: string) {
    switch (cat) {
      case "museum":
      case "monument":
      case "historic":
        return <Landmark className="w-3.5 h-3.5 text-cyan-400" />;
      case "cafe":
        return <Coffee className="w-3.5 h-3.5 text-amber-400" />;
      case "restaurant":
        return <Utensils className="w-3.5 h-3.5 text-rose-400" />;
      case "shop":
        return <ShoppingBag className="w-3.5 h-3.5 text-purple-400" />;
      case "nature":
        return <Trees className="w-3.5 h-3.5 text-emerald-400" />;
      case "view":
        return <Camera className="w-3.5 h-3.5 text-sky-400" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-slate-400" />;
    }
  }

  function formatTime(d: Date | string | null) {
    if (!d) return "";
    const date = new Date(d);
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }

  return (
    <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-4">
      {/* 0. Üst Mod Değiştirici: Gezilecek Yerler vs 1-5 Günlük Akıllı Rotalar + Fotoğraflardan Bul */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex-1 flex items-center gap-1.5 p-1 bg-slate-950/90 border border-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={() => setViewMode("places")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === "places"
                ? "bg-slate-800 text-white shadow-md border border-slate-700/60"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Landmark className="w-4 h-4 text-cyan-400" />
            <span>{isEn ? `Places to Visit (${totalCount})` : `Gezilecek Yerler (${totalCount})`}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("itinerary")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              viewMode === "itinerary"
                ? "bg-gradient-to-r from-cyan-600/30 to-blue-600/30 text-cyan-300 shadow-md border border-cyan-500/40"
                : "text-slate-400 hover:text-cyan-300"
            }`}
          >
            <Footprints className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span>{isEn ? "Smart Walking Routes" : "Akıllı Yürüyüş Rotaları"}</span>
            <span className="hidden sm:inline px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-extrabold uppercase">
              {isEn ? "NEW" : "YENİ"}
            </span>
          </button>
        </div>

        {/* Fotoğraflardan Bul (EXIF GPS) Butonu - Mavi Tema & Doğrudan Galeri Tetikleme */}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleDirectPhotoSelect}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => void handlePhotoButtonClick()}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-xs shadow-lg shadow-sky-500/25 transition-all cursor-pointer shrink-0 min-h-[44px]"
          title={
            isEn
              ? "Auto-detect visited landmarks from your vacation photo GPS metadata"
              : "Çektiğiniz tatil fotoğraflarının GPS konumlarından mekanları otomatik tespit edin (Mavi)"
          }
        >
          <Camera className="w-4 h-4" />
          <span>{isEn ? "Match From Photos" : "Fotoğraflardan Bul"}</span>
          <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-white text-[9px] font-extrabold uppercase">
            {isEn ? "EXIF GPS" : "EXIF GPS (MAVİ)"}
          </span>
        </button>
      </div>

      {viewMode === "itinerary" ? (
        <CityItinerariesView
          cityName={cityName}
          countryCode={countryCode}
          tripId={tripId}
          visitedPlaceIds={new Set(places.filter((p) => p.isVisited).map((p) => p.id))}
          onToggleVisit={(placeId) => {
            const target = places.find((p) => p.id === placeId);
            if (target) handleToggle(target);
          }}
        />
      ) : (
        <>
          {/* 1. Üst Kontrol Barı: Canlı Arama + Keşif Durumu Segment Butonları */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Canlı Arama Input'u */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              isEn
                ? "Search landmarks or spots... (e.g. Colosseum, Museum)"
                : "Mekan veya turistik yer ara... (örn: Kol, Eyf, Müze)"
            }
            className="w-full bg-slate-950/70 border border-slate-800 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/80 transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Keşif Durumu Butonları: 3 veya 4 Kolonlu Responsive Segment (Mavi Fotoğraf Tespiti Dahil) */}
        <div className={`grid ${photoDetectedCount > 0 ? "grid-cols-4" : "grid-cols-3"} gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 w-full sm:w-auto shrink-0`}>
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-center transition-all cursor-pointer ${
              statusFilter === "all"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {isEn ? `All (${totalCount})` : `Tümü (${totalCount})`}
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("unvisited")}
            className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              statusFilter === "unvisited"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm"
                : "text-amber-400/80 hover:text-amber-300"
            }`}
            title={isEn ? "Not visited yet (To Visit)" : "Henüz ziyaret edilmemiş yerler (Sarı)"}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
            <span className="truncate">{isEn ? `To Do (${unvisitedCount})` : `Sarı (${unvisitedCount})`}</span>
          </button>

          {photoDetectedCount > 0 && (
            <button
              type="button"
              onClick={() => setStatusFilter("photo")}
              className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                statusFilter === "photo"
                  ? "bg-sky-500/25 text-sky-300 border border-sky-400/50 shadow-sm"
                  : "text-sky-400 hover:text-sky-300"
              }`}
              title={isEn ? "Detected from photos (Blue)" : "Fotoğraflardan tespit edilen mekanlar (Mavi)"}
            >
              <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">{isEn ? `Photo (${photoDetectedCount})` : `Mavi (${photoDetectedCount})`}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setStatusFilter("visited")}
            className={`px-2 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
              statusFilter === "visited"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm"
                : "text-emerald-400/80 hover:text-emerald-300"
            }`}
            title={isEn ? "Visited places (Green)" : "Gezilmiş ve işaretlenmiş yerler (Yeşil)"}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="truncate">{isEn ? `Visited (${visitedCount})` : `Yeşil (${visitedCount})`}</span>
          </button>
        </div>
      </div>

      {/* 2. Kategori Filtre Butonları + Özel Mekan Ekle Butonu (Mobil-First: flex-wrap, sıfır yatay kaydırma) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Kategori Hapları */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: isEn ? "All" : "Tümü" },
            { id: "historic", label: isEn ? "🏛️ History & Museums" : "🏛️ Tarih & Müze" },
            { id: "cafe", label: isEn ? "☕ Cafés & Dining" : "☕ Kafe & Yeme-İçme" },
            { id: "shop", label: isEn ? "🛍️ Shopping" : "🛍️ Alışveriş & Butik" },
            { id: "nature", label: isEn ? "🌳 Nature & Views" : "🌳 Doğa & Manzara" },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium transition-colors cursor-pointer ${
                categoryFilter === cat.id
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
                  : "bg-slate-900/60 text-slate-400 hover:text-slate-200 border border-slate-800/60"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Özel Mekan Ekle Düğmesi (Mobilde tam genişlikte alt satırda, desktopta sağda) */}
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-md shadow-cyan-600/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{isEn ? "Add Custom Spot / Café" : "Özel Mekan / Kafe Ekle"}</span>
        </button>
      </div>

      {/* 3. Mekanlar Listesi (Renk Kodlu: Yeşil vs Sarı) */}
      {loading ? (
        <div className="p-8 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
          <span>
            {isEn
              ? `Loading landmarks for ${cityName}...`
              : `${cityName} için turistik yerler yükleniyor...`}
          </span>
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="p-6 text-center rounded-2xl bg-slate-950/40 border border-slate-800/60 text-slate-400 text-xs">
          <p className="font-semibold text-slate-300">
            {isEn ? "No matching places found." : "Eşleşen mekan bulunamadı."}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {isEn
              ? 'You can clear filters or add your own spot using "Add Custom Spot" above.'
              : 'Filtreleri temizleyebilir veya yukarıdaki "Özel Mekan Ekle" butonuyla kendi mekanınızı ekleyebilirsiniz.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredPlaces.map((place) => {
            const isGreen = place.isVisited;
            const isPhotoDetected = photoDetectedPlaceIds.has(place.id);
            const isBlue = !isGreen && isPhotoDetected;

            return (
              <div
                key={place.id}
                className={`relative p-3 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${
                  isGreen
                    ? "bg-emerald-950/25 border-emerald-500/40 shadow-sm shadow-emerald-500/5"
                    : isBlue
                    ? "bg-sky-950/30 border-sky-500/60 shadow-md shadow-sky-500/15 ring-1 ring-sky-400/40"
                    : "bg-amber-950/15 border-amber-500/35 hover:border-amber-500/60"
                }`}
              >
                {/* Üst Kısım: Checkbox + İsim + Kategori + Saat / Kalem */}
                <div className="flex items-start justify-between gap-2.5">
                  {/* Sol: Tik Butonu, Küçük Resim ve Mekan Adı */}
                  <div
                    onClick={() => handleToggle(place)}
                    className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0"
                  >
                    <button
                      type="button"
                      className="mt-1 shrink-0 transition-transform active:scale-90"
                      aria-label={isGreen ? "Ziyareti kaldır" : isBlue ? "Fotoğraftan doğrula ve onayla" : "Ziyaret edildi olarak işaretle"}
                    >
                      {isGreen ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
                      ) : isBlue ? (
                        <div className="w-5 h-5 rounded-full border-2 border-sky-400 bg-sky-950/80 flex items-center justify-center shadow-sm shadow-sky-500/40">
                          <Camera className="w-3 h-3 text-sky-400 animate-pulse" />
                        </div>
                      ) : (
                        <Circle className="w-5 h-5 text-amber-400/80 hover:text-amber-300" />
                      )}
                    </button>

                    {/* Mekan Küçük Resmi (Thumbnail) veya İkon */}
                    {place.imageUrl ? (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewImage({ url: place.imageUrl!, title: place.name });
                        }}
                        className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shrink-0 border border-slate-700/80 shadow-md group/img cursor-zoom-in"
                        title="Fotoğrafı büyüt"
                      >
                        <img
                          src={place.imageUrl}
                          alt={place.name}
                          className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-300"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                          <Maximize2 className="w-3.5 h-3.5 text-white drop-shadow" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-center shrink-0 text-slate-500 shadow-inner">
                        {getCategoryIcon(place.category)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-xs font-bold leading-tight ${
                            isGreen ? "text-emerald-100" : isBlue ? "text-sky-100" : "text-amber-100"
                          }`}
                        >
                          {place.name}
                        </span>
                        {place.isCustom && (
                          <span className="px-1.5 py-0.2 rounded-md bg-purple-500/20 text-purple-300 text-[9px] font-semibold">
                            {isEn ? "Custom" : "Özel"}
                          </span>
                        )}
                        {isBlue && (
                          <span className="px-1.5 py-0.2 rounded-md bg-sky-500/20 text-sky-300 border border-sky-400/40 text-[9px] font-extrabold flex items-center gap-1">
                            {isEn ? "📸 Detected From Photo" : "📸 Fotoğraftan Bulundu (Mavi)"}
                          </span>
                        )}
                        {isGreen && isPhotoDetected && (
                          <span className="px-1.5 py-0.2 rounded-md bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[9px] font-bold flex items-center gap-1">
                            {isEn ? "📸 Verified by Photo" : "📸 Fotoğrafla Doğrulandı"}
                          </span>
                        )}
                      </div>

                      {place.description && (
                        <p className="text-[11px] text-slate-400 line-clamp-1 sm:line-clamp-2 mt-0.5">
                          {place.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Sağ: Kategori Rozeti, Bilet Kısayolu ve Zaman Damgası */}
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    {!place.isCustom &&
                      ["historic", "museum", "landmark", "nature"].includes(
                        (place.category || "").toLowerCase()
                      ) && (
                        <PlaceTicketButton
                          cityName={cityName}
                          countryCode={countryCode}
                          placeName={place.name}
                        />
                      )}
                    <div
                      className="p-1 rounded-lg bg-slate-900/80 border border-slate-800"
                      title={place.category}
                    >
                      {getCategoryIcon(place.category)}
                    </div>

                    {/* Eğer görüldüyse: Saat Damgası ve Düzenleme Kalemi */}
                    {isGreen && place.visitedAt && (
                      <div className="flex items-center gap-1 bg-emerald-950/60 border border-emerald-500/30 rounded-lg px-2 py-0.5 text-[11px] font-mono text-emerald-300">
                        <Clock className="w-3 h-3 text-emerald-400" />
                        <span>{formatTime(place.visitedAt)}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditModal(place);
                          }}
                          className="ml-1 p-0.5 text-emerald-400 hover:text-emerald-200 cursor-pointer"
                          title="Ziyaret zamanını düzenle"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Alt Kısım: İnteraktif 5 Yıldızlı Puanlama (Görülen Yerler İçin) */}
                {isGreen && (
                  <div className="mt-2.5 pt-2 border-t border-emerald-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[10px] text-emerald-400/90 font-medium">
                      {isEn ? "Your Rating:" : "Puanınız:"}
                    </span>
                    <div
                      className="flex items-center gap-1 touch-manipulation"
                      onMouseLeave={() =>
                        setHoveredRatings((prev) => ({ ...prev, [place.id]: null }))
                      }
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const currentHover = hoveredRatings[place.id];
                        const active =
                          currentHover !== null && currentHover !== undefined
                            ? currentHover >= star
                            : (place.userRating || 0) >= star;

                        return (
                          <button
                            key={star}
                            type="button"
                            onMouseEnter={() =>
                              setHoveredRatings((prev) => ({ ...prev, [place.id]: star }))
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRatingChange(place, star);
                            }}
                            className="p-1 sm:p-0.5 hover:scale-125 active:scale-110 transition-transform cursor-pointer"
                            title={`${star} Yıldız Ver`}
                          >
                            <Star
                              className={`w-4 h-4 transition-colors ${
                                active
                                  ? "text-amber-400 fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]"
                                  : "text-white fill-white/15 stroke-[1.75] hover:text-amber-300 hover:fill-amber-300/40"
                              }`}
                            />
                          </button>
                        );
                      })}
                      {place.userRating ? (
                        <span className="text-[11px] font-bold text-amber-300 ml-1.5 font-mono">
                          {place.userRating}.0
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400 ml-1.5 italic">
                          {isEn ? "(Rate)" : "(Puan Seç)"}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Mavi Tespit Hızlı Onay Butonu */}
                {isBlue && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(place);
                    }}
                    className="mt-2.5 w-full py-2 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-[11px] shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer min-h-[38px]"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isEn ? "Confirm From Photo (Mark Visited)" : "Fotoğraftan Onayla (Yeşile Döndür)"}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* 4. Tarih ve Saat Düzenleme Modalı (Portal) */}
      {mounted && editingVisit && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setEditingVisit(null)}
        >
          <div
            className="relative w-full max-w-sm bg-slate-900 rounded-3xl p-5 shadow-2xl border border-slate-800 space-y-4 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-cyan-400" />
                  {isEn ? "Update Visit Time" : "Ziyaret Zamanını Güncelle"}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {editingVisit.place.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingVisit(null)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-medium text-slate-300 block mb-1">
                  {isEn ? "Visit Date:" : "Ziyaret Tarihi:"}
                </label>
                <input
                  type="date"
                  value={editingVisit.dateStr}
                  onChange={(e) =>
                    setEditingVisit({ ...editingVisit, dateStr: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-300 block mb-1">
                  {isEn ? "Visit Time:" : "Ziyaret Saati:"}
                </label>
                <input
                  type="time"
                  value={editingVisit.timeStr}
                  onChange={(e) =>
                    setEditingVisit({ ...editingVisit, timeStr: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingVisit(null)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                {isEn ? "Cancel" : "Vazgeç"}
              </button>
              <button
                type="button"
                onClick={handleSaveDateTime}
                className="px-4 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                {isEn ? "Save" : "Kaydet"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 5. Özel Mekan / Kafe Ekleme Modalı (Portal) */}
      {mounted && isAddModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="relative w-full max-w-md bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-800 space-y-4 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-base text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-cyan-400" />
                  {isEn ? `Add Custom Spot in ${cityName}` : `${cityName} İçin Özel Mekan Ekle`}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isEn
                    ? "Save a café, restaurant, boutique, or hidden gem you visited."
                    : "Gittiğiniz bir kafe, restoran, butik veya gizli bir keşfi kaydedin."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  {isEn ? "Place Name *" : "Mekan Adı *"}
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={isEn ? "e.g. Café de Flore, Shakespeare & Co..." : "Örn: Café de Flore, Shakespeare & Co..."}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  {isEn ? "Category" : "Kategori"}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "cafe", label: isEn ? "☕ Café" : "☕ Kafe", icon: Coffee },
                    { id: "restaurant", label: isEn ? "🍽️ Dining" : "🍽️ Restoran", icon: Utensils },
                    { id: "shop", label: isEn ? "🛍️ Shop" : "🛍️ Butik / Shop", icon: ShoppingBag },
                    { id: "historic", label: isEn ? "🏛️ Historic" : "🏛️ Tarihi", icon: Landmark },
                    { id: "other", label: isEn ? "✨ Other" : "✨ Diğer", icon: Sparkles },
                  ].map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCustomCategory(cat.id as any)}
                      className={`p-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        customCategory === cat.id
                          ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-sm"
                          : "bg-slate-950/60 text-slate-400 border-slate-800 hover:text-white"
                      }`}
                    >
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  {isEn ? "Your Rating" : "Puanınız"}
                </label>
                <div
                  className="flex items-center gap-1.5 p-2 bg-slate-950/60 rounded-xl border border-slate-800"
                  onMouseLeave={() => setCustomRatingHover(null)}
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = (customRatingHover ?? customRating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onMouseEnter={() => setCustomRatingHover(star)}
                        onClick={() => setCustomRating(star)}
                        className="p-1 hover:scale-125 transition-transform cursor-pointer"
                        title={isEn ? `${star} Stars` : `${star} Yıldız`}
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active
                              ? "text-amber-400 fill-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]"
                              : "text-white fill-white/15 stroke-[1.75] hover:text-amber-300 hover:fill-amber-300/40"
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="text-xs font-bold text-amber-300 ml-2">
                    {customRating} {isEn ? "Stars" : "Yıldız"}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-200 block mb-1">
                  {isEn ? "Personal Note (Optional)" : "Kişisel Not (İsteğe bağlı)"}
                </label>
                <textarea
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder={isEn ? "Amazing croissant on the terrace..." : "Kruvasanı çok lezzetliydi, balkonda oturduk..."}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
              >
                {isEn ? "Cancel" : "Vazgeç"}
              </button>
              <button
                type="button"
                onClick={handleCreateCustom}
                disabled={isPending || !customName.trim()}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/25 transition-all cursor-pointer disabled:opacity-50"
              >
                {isPending
                  ? isEn ? "Adding..." : "Ekleniyor..."
                  : isEn ? "Save & Mark Visited" : "Kaydet & Görüldü İşaretle"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 6. Görsel Büyütme Modalı (Lightbox Portal) */}
      {mounted && previewImage && createPortal(
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-4 sm:p-5 flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden mb-3 bg-slate-950 border border-slate-800/80">
              <img
                src={previewImage.url}
                alt={previewImage.title}
                className="w-full h-full object-cover"
              />
            </div>
            <h4 className="text-sm font-bold text-slate-100 text-center">{previewImage.title}</h4>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <span>{isEn ? "📷 Source: Wikimedia Commons" : "📷 Kaynak: Wikimedia Commons"}</span>
            </p>
          </div>
        </div>,
        document.body
      )}

      {/* 7. Fotoğraf Eşleşme Modalı (EXIF GPS - Portal) */}
      <PhotoMatchModal
        isOpen={isPhotoModalOpen}
        onClose={() => {
          setIsPhotoModalOpen(false);
          setInitialPhotoFiles(null);
          setInitialNativePhotos(null);
        }}
        cityName={cityName}
        places={places}
        initialFiles={initialPhotoFiles}
        initialNativePhotos={initialNativePhotos}
        onMatchesDiscovered={(matchedIds) => {
          setPhotoDetectedPlaceIds((prev) => {
            const next = new Set(prev);
            matchedIds.forEach((id) => next.add(id));
            return next;
          });
        }}
        onConfirmMatches={async (matches) => {
          const res = await batchRecordPlaceVisits({
            tripId,
            stopId,
            visits: matches,
          });

          if (res.success && res.visits) {
            syncPointsFeedback(
              res.pointsDelta,
              `${cityName} Görülen Yerler`
            );
            setPhotoDetectedPlaceIds((prev) => {
              const next = new Set(prev);
              matches.forEach((m) => next.add(m.placeId));
              return next;
            });

            setPlaces((prev) =>
              prev.map((p) => {
                const match = res.visits?.find((v) => v.placeId === p.id);
                if (match) {
                  return {
                    ...p,
                    isVisited: true,
                    visitId: match.visitId,
                    visitedAt: match.visitedAt,
                  };
                }
                return p;
              })
            );
          }
        }}
      />
    </div>
  );
}
