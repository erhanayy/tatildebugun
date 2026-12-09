/**
 * AllTripX — Sıfır AI Maliyetli, %100 Deterministik SEO Mekan Zenginleştirme Motoru
 *
 * Hiçbir harici API veya yapay zeka çağrısı yapmaz.
 * Yalnızca mevcut veritabanı verilerinden (koordinat, kategori, yakın mekanlar, şehir rotaları)
 * her mekan için benzersiz ziyaret rehberi, yürüme süresi, rota eşleşmesi, meta açıklaması
 * ve Schema.org FAQPage soruları üretir.
 */

export interface PlaceVisitEssentials {
  durationMin: number;
  durationMax: number;
  durationLabelTr: string;
  durationLabelEn: string;
  bestTimeTr: string;
  bestTimeEn: string;
  categoryLabelTr: string;
  categoryLabelEn: string;
  practicalTipTr: string;
  practicalTipEn: string;
}

export interface PlaceRouteMatch {
  dayNumber: number;
  dayTitle: string;
  stopNumber: number;
  totalStopsInDay: number;
  estimatedSteps: number;
  estimatedMinutes: number | null;
  prevStopName: string | null;
  nextStopName: string | null;
}

export interface PlaceFaqItem {
  questionTr: string;
  answerTr: string;
  questionEn: string;
  answerEn: string;
}

export interface ItineraryDayInput {
  dayNumber: number;
  title: string;
  estimatedSteps: number;
  stops: Array<{
    orderIndex: number;
    placeId?: string;
    name: string;
    estimatedMinutes?: number;
  }>;
}

export interface NearbyPlaceSummaryInput {
  name: string;
  distanceKm: number | null;
}

const CATEGORY_PRESETS: Record<
  string,
  {
    durationMin: number;
    durationMax: number;
    bestTimeTr: string;
    bestTimeEn: string;
    labelTr: string;
    labelEn: string;
    tipTr: string;
    tipEn: string;
  }
> = {
  museum: {
    durationMin: 90,
    durationMax: 120,
    bestTimeTr: "Sabah 09:00–11:00 (kalabalık öncesi)",
    bestTimeEn: "Morning 09:00–11:00 (before peak crowds)",
    labelTr: "Müze & Sergi",
    labelEn: "Museum & Exhibition",
    tipTr: "Özellikle hafta sonları gişe kuyruğundan kaçınmak için açılış saatinde gitmek veya çevrimiçi bilet kontrolü yapmak zaman kazandırır.",
    tipEn: "Arriving near opening time or checking skip-the-line tickets ahead helps avoid peak midday queues.",
  },
  historic: {
    durationMin: 45,
    durationMax: 75,
    bestTimeTr: "Erken sabah veya 16:00 sonrası",
    bestTimeEn: "Early morning or after 16:00",
    labelTr: "Tarihi Yapı & Miras",
    labelEn: "Historic Landmark",
    tipTr: "Rahat yürüyüş ayakkabısı tercih edin; çevredeki tarihi sokakları tek yürüyüş döngüsünde birleştirmek hem zaman hem adım tasarrufu sağlar.",
    tipEn: "Wear comfortable walking shoes and combine nearby historic landmarks into a single loop to avoid backtracking.",
  },
  monument: {
    durationMin: 30,
    durationMax: 45,
    bestTimeTr: "Sabah ışığı veya akşam aydınlatması",
    bestTimeEn: "Morning light or evening illumination",
    labelTr: "Anıt & Simge Yapı",
    labelEn: "Monument & Icon",
    tipTr: "Fotoğraf çekimi için sabah erken saatler en sakin dönemdir; akşam ışıklandırmasıyla da bambaşka bir atmosfer sunar.",
    tipEn: "Early mornings are quietest for photography, while evening lighting creates a striking atmosphere.",
  },
  nature: {
    durationMin: 60,
    durationMax: 90,
    bestTimeTr: "Sabah serinliği veya gün batımı öncesi",
    bestTimeEn: "Cool morning hours or late afternoon",
    labelTr: "Doğa & Park",
    labelEn: "Nature & Park",
    tipTr: "Hava durumunu kontrol edip yanınıza su alın; yürüyüş molası için şehir rotasındaki müze duraklarının arasına yerleştirmek idealdir.",
    tipEn: "Bring water and slot this outdoor stop between indoor museum visits for a balanced walking day.",
  },
  view: {
    durationMin: 25,
    durationMax: 45,
    bestTimeTr: "Gün batımından 45 dk önce",
    bestTimeEn: "45 minutes before sunset",
    labelTr: "Manzara & Meydan",
    labelEn: "Viewpoint & Square",
    tipTr: "Altın saat (gün batımı öncesi) şehir panoraması ve fotoğraf çekimi için en iyi ışığı verir.",
    tipEn: "Golden hour just before sunset offers the best light for panoramic city views and photos.",
  },
};

const DEFAULT_PRESET = {
  durationMin: 45,
  durationMax: 60,
  bestTimeTr: "Sabah 09:30–11:30 veya 15:30 sonrası",
  bestTimeEn: "09:30–11:30 AM or after 3:30 PM",
  labelTr: "Gezi Noktası",
  labelEn: "Attraction",
  tipTr: "Yakındaki diğer duraklarla birlikte yürünebilir bir rota oluşturarak şehri yorulmadan keşfedebilirsiniz.",
  tipEn: "Pair this stop with nearby sights within walking distance for a relaxed, efficient city loop.",
};

/**
 * Turistik yürüyüş hızına (4.5 km/saat) göre gerçekçi yürüme dakikası hesaplar.
 */
export function estimateWalkingMinutes(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 1;
  return Math.max(1, Math.round((distanceKm / 4.5) * 60));
}

export function formatDistanceLabel(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.max(50, Math.round(distanceKm * 1000))} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function formatDistanceWithWalk(distanceKm: number, isEn: boolean): string {
  const dist = formatDistanceLabel(distanceKm);
  const mins = estimateWalkingMinutes(distanceKm);
  if (distanceKm > 8) return dist;
  return isEn ? `${dist} · ~${mins} min walk` : `${dist} · ~${mins} dk yürüyüş`;
}

export function formatCoordinates(lat: number | null, lng: number | null): string | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function buildPlaceVisitEssentials(
  category: string,
  itineraryEstimatedMinutes?: number | null
): PlaceVisitEssentials {
  const key = (category || "").trim().toLowerCase();
  const preset = CATEGORY_PRESETS[key] || DEFAULT_PRESET;

  let minM = preset.durationMin;
  let maxM = preset.durationMax;
  if (
    typeof itineraryEstimatedMinutes === "number" &&
    itineraryEstimatedMinutes >= 15 &&
    itineraryEstimatedMinutes <= 300
  ) {
    minM = Math.max(15, Math.round(itineraryEstimatedMinutes * 0.85));
    maxM = Math.round(itineraryEstimatedMinutes * 1.15);
  }

  return {
    durationMin: minM,
    durationMax: maxM,
    durationLabelTr: `${minM}–${maxM} dk`,
    durationLabelEn: `${minM}–${maxM} min`,
    bestTimeTr: preset.bestTimeTr,
    bestTimeEn: preset.bestTimeEn,
    categoryLabelTr: preset.labelTr,
    categoryLabelEn: preset.labelEn,
    practicalTipTr: preset.tipTr,
    practicalTipEn: preset.tipEn,
  };
}

function normalizeMatchName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Mekanın şehrin hazır yürüyüş rotalarından (city_itineraries) hangisinde yer aldığını bulur.
 */
export function findPlaceRouteMatch(
  placeName: string,
  placeId: string,
  itineraries: ItineraryDayInput[]
): PlaceRouteMatch | null {
  const targetName = normalizeMatchName(placeName);
  for (const day of itineraries) {
    const stops = Array.isArray(day.stops) ? day.stops : [];
    const idx = stops.findIndex(
      (s) =>
        (s.placeId && s.placeId === placeId) ||
        normalizeMatchName(s.name || "") === targetName
    );
    if (idx !== -1) {
      const matched = stops[idx];
      return {
        dayNumber: day.dayNumber,
        dayTitle: day.title,
        stopNumber: idx + 1,
        totalStopsInDay: stops.length,
        estimatedSteps: day.estimatedSteps,
        estimatedMinutes:
          typeof matched.estimatedMinutes === "number" ? matched.estimatedMinutes : null,
        prevStopName: idx > 0 ? stops[idx - 1].name : null,
        nextStopName: idx < stops.length - 1 ? stops[idx + 1].name : null,
      };
    }
  }
  return null;
}

/**
 * Her mekan sayfası için gerçek veritabanı koordinatlarına, yürüyüş mesafelerine ve
 * şehir rotalarına dayalı 4 benzersiz SSS (TR + EN) üretir.
 */
export function buildPlaceFaqItems(params: {
  placeName: string;
  cityName: string;
  countryNameTr: string;
  countryNameEn: string;
  latitude: number | null;
  longitude: number | null;
  totalCityPlaces: number;
  totalItineraryDays: number;
  essentials: PlaceVisitEssentials;
  routeMatch: PlaceRouteMatch | null;
  nearbyPlaces: NearbyPlaceSummaryInput[];
}): PlaceFaqItem[] {
  const {
    placeName,
    cityName,
    countryNameTr,
    countryNameEn,
    latitude,
    longitude,
    totalCityPlaces,
    totalItineraryDays,
    essentials,
    routeMatch,
    nearbyPlaces,
  } = params;

  const coords = formatCoordinates(latitude, longitude);
  const top3 = nearbyPlaces.slice(0, 3);

  // 1. Nerede & Konum
  const nearest = top3[0];
  const nearTr =
    nearest && nearest.distanceKm !== null
      ? ` En yakın gezi noktası olan ${nearest.name} mekanına ${formatDistanceWithWalk(nearest.distanceKm, false)} mesafededir.`
      : "";
  const nearEn =
    nearest && nearest.distanceKm !== null
      ? ` The closest attraction, ${nearest.name}, is ${formatDistanceWithWalk(nearest.distanceKm, true)} away.`
      : "";

  const q1: PlaceFaqItem = {
    questionTr: `${placeName} nerede yer alıyor?`,
    answerTr: `${placeName}, ${countryNameTr} sınırlarındaki ${cityName} şehrinde bulunan bir ${essentials.categoryLabelTr.toLowerCase()} noktasıdır.${
      coords ? ` GPS koordinatları ${coords} şeklindedir.` : ""
    }${nearTr}`,
    questionEn: `Where is ${placeName} located?`,
    answerEn: `${placeName} is a ${essentials.categoryLabelEn.toLowerCase()} in ${cityName}, ${countryNameEn}.${
      coords ? ` Its GPS coordinates are ${coords}.` : ""
    }${nearEn}`,
  };

  // 2. Ziyaret Süresi & En İyi Saat
  const q2: PlaceFaqItem = {
    questionTr: `${placeName} gezisi ne kadar sürer ve ne zaman gidilmeli?`,
    answerTr: `${placeName} için önerilen ortalama ziyaret süresi ${essentials.durationLabelTr} aralığındadır. En ideal ziyaret zamanı: ${essentials.bestTimeTr}. ${essentials.practicalTipTr}`,
    questionEn: `How long does it take to visit ${placeName} and when is the best time?`,
    answerEn: `Plan around ${essentials.durationLabelEn} to explore ${placeName}. The best time to visit is ${essentials.bestTimeEn}. ${essentials.practicalTipEn}`,
  };

  // 3. Çevredeki Yürünebilir Mekanlar
  const nearbyListTr =
    top3.length > 0
      ? top3
          .map((n) =>
            n.distanceKm !== null
              ? `${n.name} (${formatDistanceWithWalk(n.distanceKm, false)})`
              : n.name
          )
          .join(", ")
      : `${cityName} şehir merkezindeki diğer gezi noktaları`;

  const nearbyListEn =
    top3.length > 0
      ? top3
          .map((n) =>
            n.distanceKm !== null
              ? `${n.name} (${formatDistanceWithWalk(n.distanceKm, true)})`
              : n.name
          )
          .join(", ")
      : `other top sights across ${cityName}`;

  const q3: PlaceFaqItem = {
    questionTr: `${placeName} çevresinde yürüyerek gezilebilecek yerler nelerdir?`,
    answerTr: `${placeName} ziyaretinizin hemen ardından şu yakın noktaları rotanıza ekleyebilirsiniz: ${nearbyListTr}. ${cityName} rehberinde toplam ${totalCityPlaces} mekan listelenmektedir.`,
    questionEn: `What attractions are within walking distance of ${placeName}?`,
    answerEn: `Right after visiting ${placeName}, you can continue to nearby sights including ${nearbyListEn}. AllTripX lists ${totalCityPlaces} curated places in ${cityName}.`,
  };

  // 4. Şehir Yürüyüş Rotası Bağlantısı
  const q4: PlaceFaqItem = routeMatch
    ? {
        questionTr: `${placeName}, ${cityName} yürüyüş rotasının hangi gününde yer alır?`,
        answerTr: `${placeName}, AllTripX ${cityName} rehberindeki ${routeMatch.dayNumber}. Gün (${routeMatch.dayTitle}) rotasının ${routeMatch.stopNumber}. durağıdır (${routeMatch.totalStopsInDay} durak, ~${routeMatch.estimatedSteps.toLocaleString("tr-TR")} adım).${
          routeMatch.prevStopName ? ` Önceki durak: ${routeMatch.prevStopName}.` : ""
        }${routeMatch.nextStopName ? ` Sonraki durak: ${routeMatch.nextStopName}.` : ""}`,
        questionEn: `Which day of the ${cityName} walking itinerary includes ${placeName}?`,
        answerEn: `${placeName} is Stop #${routeMatch.stopNumber} of Day ${routeMatch.dayNumber} (${routeMatch.dayTitle}) in the AllTripX ${cityName} walking guide (${routeMatch.totalStopsInDay} stops, ~${routeMatch.estimatedSteps.toLocaleString("en-US")} steps).${
          routeMatch.prevStopName ? ` Previous stop: ${routeMatch.prevStopName}.` : ""
        }${routeMatch.nextStopName ? ` Next stop: ${routeMatch.nextStopName}.` : ""}`,
      }
    : {
        questionTr: `${cityName} gezi planına ${placeName} nasıl dahil edilir?`,
        answerTr: `${cityName} için ${
          totalItineraryDays > 0
            ? `${totalItineraryDays} günlük hazır yürüyüş rotası ve `
            : ""
        }${totalCityPlaces} mekanlık ücretsiz rehber AllTripX'te mevcuttur. ${placeName} durağını yakındaki mekanlarla gruplayıp kendi haritanıza kaydedebilirsiniz.`,
        questionEn: `How can I add ${placeName} to my ${cityName} travel itinerary?`,
        answerEn: `AllTripX offers ${
          totalItineraryDays > 0
            ? `${totalItineraryDays} ready-made daily walking routes and `
            : ""
        }${totalCityPlaces} curated places in ${cityName}. You can group ${placeName} with nearby sights and track your visit via GPS check-in or photo matching.`,
      };

  return [q1, q2, q3, q4];
}

/**
 * Özel özeti olmayan mekan sayfaları için bile her sayfada %100 benzersiz,
 * veri destekli (yakın mekan + mesafe + ziyaret süresi) SEO meta açıklaması üretir.
 */
export function buildRichPlaceMetaDescription(params: {
  placeName: string;
  cityName: string;
  countryNameTr: string;
  existingSummary: string | null;
  essentials: PlaceVisitEssentials;
  nearestPlace: NearbyPlaceSummaryInput | null;
  totalCityPlaces: number;
}): string {
  const {
    placeName,
    cityName,
    countryNameTr,
    existingSummary,
    essentials,
    nearestPlace,
    totalCityPlaces,
  } = params;

  const clean = existingSummary?.replace(/\s+/g, " ").trim();
  if (clean && clean.length >= 90) {
    return clean.slice(0, 160);
  }

  const nearPart =
    nearestPlace && nearestPlace.distanceKm !== null
      ? ` ${nearestPlace.name} durağına ${formatDistanceLabel(nearestPlace.distanceKm)} mesafede.`
      : "";

  const generated = `${placeName} (${cityName}, ${countryNameTr}): ${essentials.durationLabelTr} gezi süresi, en iyi ziyaret saati ve ${totalCityPlaces} mekanlı yürüyüş rotası.${nearPart}`;
  return generated.slice(0, 160);
}

