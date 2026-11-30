/**
 * AllTripX SEO Destinasyon & Mekan Toplu Önbellekleme Motoru (Dalga 1)
 *
 * Kullanım:
 *   npx tsx scripts/seed_seo_destinations.ts --limit=25        # Önce ilk 25 amiral şehir
 *   npx tsx scripts/seed_seo_destinations.ts --all             # Tüm ~155 şehir (TR 81 il + Dünya 70 şehir)
 *   npx tsx scripts/seed_seo_destinations.ts --backfill-only   # Yalnızca mevcut DB kayıtlarını slug/özet ile zenginleştir
 *
 * Özellikler:
 * - Kesintiye dayanıklı (resumable & idempotent): Zaten dolu şehirleri atlar.
 * - Wikipedia tek-istek batch generator=geosearch ile fotoğraf + özet + koordinatı aynı anda çeker.
 * - Turistik olmayan gürültüyü (okul, hastane, olay, metro vb.) otomatik eler.
 */

import "dotenv/config";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../lib/db";
import { placesOfInterest } from "../lib/db/schema";
import {
  buildCitySlug,
  buildPlaceSlug,
  classifyPoiCategory,
  isQualitySeoPlace,
} from "../lib/seo/slugs";
import { WAVE1_CITIES, type Wave1City } from "../lib/seo/wave1-cities";

const WIKI_UA = "AllTripXBot/1.0 (https://alltripx.com; info@alltripx.com)";

interface WikiGeoPage {
  pageid?: number;
  title?: string;
  extract?: string;
  thumbnail?: { source?: string };
  coordinates?: Array<{ lat?: number; lon?: number }>;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sanitizeExtract(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned.length < 25) return null;
  return cleaned.length > 420 ? `${cleaned.slice(0, 417).trim()}...` : cleaned;
}

async function fetchWikiGeoPlaces(
  lang: "tr" | "en",
  lat: number,
  lon: number,
  radiusMeters = 10000
): Promise<WikiGeoPage[]> {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query` +
    `&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=${radiusMeters}&ggslimit=50` +
    `&prop=pageimages|extracts|coordinates` +
    `&exintro=1&explaintext=1&exsentences=2&exlimit=20` +
    `&piprop=thumbnail&pithumbsize=640&pilimit=50&format=json`;

  try {
    const res = await fetch(url, { headers: { "User-Agent": WIKI_UA } });
    if (!res.ok) return [];
    const data = (await res.json()) as { query?: { pages?: Record<string, WikiGeoPage> } };
    const pages = data?.query?.pages;
    if (!pages) return [];
    return Object.values(pages);
  } catch {
    return [];
  }
}

async function fetchWikiSummaryAndImage(
  title: string,
  lang: "tr" | "en"
): Promise<{ imageUrl: string | null; summary: string | null }> {
  const cleanTitle = title.replace(/\(.*?\)/g, "").trim();
  if (cleanTitle.length < 2) return { imageUrl: null, summary: null };

  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query` +
    `&generator=search&gsrsearch=${encodeURIComponent(cleanTitle)}&gsrlimit=1` +
    `&prop=pageimages|extracts&exintro=1&explaintext=1&exsentences=2` +
    `&piprop=thumbnail&pithumbsize=640&format=json`;

  try {
    const res = await fetch(url, { headers: { "User-Agent": WIKI_UA } });
    if (!res.ok) return { imageUrl: null, summary: null };
    const data = (await res.json()) as { query?: { pages?: Record<string, WikiGeoPage> } };
    const pages = data?.query?.pages;
    if (!pages) return { imageUrl: null, summary: null };
    const first = Object.values(pages)[0];
    return {
      imageUrl: first?.thumbnail?.source || null,
      summary: sanitizeExtract(first?.extract),
    };
  } catch {
    return { imageUrl: null, summary: null };
  }
}

async function backfillExistingRows() {
  console.log("🧹 1/2 Mevcut kayıtlar temizleniyor & SEO slug/özet alanları dolduruluyor...");

  // 1. Sahte test şehir kayıtlarını temizle (yalnızca is_custom=false test/test3 kayıtları)
  const deletedTests = await db
    .delete(placesOfInterest)
    .where(
      and(
        eq(placesOfInterest.isCustom, false),
        sql`LOWER(${placesOfInterest.cityName}) IN ('test', 'test3', 'dummy')`
      )
    )
    .returning({ id: placesOfInterest.id });
  if (deletedTests.length > 0) {
    console.log(`   - ${deletedTests.length} adet eski test mekanı temizlendi.`);
  }

  // 2. city_slug / place_slug boş olan tüm mevcut satırları doldur
  const missingSlugRows = await db
    .select({
      id: placesOfInterest.id,
      cityName: placesOfInterest.cityName,
      countryCode: placesOfInterest.countryCode,
      name: placesOfInterest.name,
    })
    .from(placesOfInterest)
    .where(sql`${placesOfInterest.citySlug} IS NULL OR ${placesOfInterest.placeSlug} IS NULL`);

  for (const r of missingSlugRows) {
    const cSlug = buildCitySlug(r.cityName, r.countryCode);
    const pSlug = buildPlaceSlug(r.name);
    await db
      .update(placesOfInterest)
      .set({ citySlug: cSlug, placeSlug: pSlug })
      .where(eq(placesOfInterest.id, r.id));
  }
  console.log(`   - ${missingSlugRows.length} mevcut kayda kanonik city_slug & place_slug yazıldı.`);

  // 3. Mevcut kayıtların eksik özet/görsellerini (en fazla 60 kayıt/çalıştırma) hızlıca zenginleştir
  const needsSummary = await db
    .select({
      id: placesOfInterest.id,
      name: placesOfInterest.name,
      countryCode: placesOfInterest.countryCode,
      imageUrl: placesOfInterest.imageUrl,
      summaryTr: placesOfInterest.summaryTr,
      summaryEn: placesOfInterest.summaryEn,
    })
    .from(placesOfInterest)
    .where(
      and(
        eq(placesOfInterest.isCustom, false),
        isNull(placesOfInterest.summaryTr),
        isNull(placesOfInterest.summaryEn)
      )
    )
    .limit(60);

  let enriched = 0;
  for (let i = 0; i < needsSummary.length; i += 5) {
    const chunk = needsSummary.slice(i, i + 5);
    await Promise.all(
      chunk.map(async (row) => {
        const isTr = row.countryCode === "TR" || row.countryCode === "NC";
        const primary = await fetchWikiSummaryAndImage(row.name, isTr ? "tr" : "en");
        const secondary = !primary.summary
          ? await fetchWikiSummaryAndImage(row.name, isTr ? "en" : "tr")
          : { imageUrl: null, summary: null };

        const finalImg = row.imageUrl || primary.imageUrl || secondary.imageUrl;
        const summaryTr = isTr ? primary.summary : secondary.summary;
        const summaryEn = isTr ? secondary.summary : primary.summary;

        const patch: Partial<typeof placesOfInterest.$inferInsert> = {};
        if (finalImg && !row.imageUrl) patch.imageUrl = finalImg;
        if (summaryTr) patch.summaryTr = summaryTr;
        if (summaryEn) patch.summaryEn = summaryEn;

        if (Object.keys(patch).length > 0) {
          await db
            .update(placesOfInterest)
            .set(patch)
            .where(eq(placesOfInterest.id, row.id));
          enriched++;
        }
      })
    );
    await sleep(150);
  }
  console.log(`   - ${enriched} mevcut mekan Wikipedia görsel/özeti ile zenginleştirildi.`);
}

async function seedSingleCity(city: Wave1City): Promise<{ inserted: number; skipped: boolean }> {
  const cSlug = buildCitySlug(city.cityName, city.countryCode);

  const existing = await db
    .select({
      id: placesOfInterest.id,
      placeSlug: placesOfInterest.placeSlug,
      externalApiId: placesOfInterest.externalApiId,
      imageUrl: placesOfInterest.imageUrl,
    })
    .from(placesOfInterest)
    .where(and(eq(placesOfInterest.citySlug, cSlug), eq(placesOfInterest.isCustom, false)));

  const withPhotos = existing.filter((e) => Boolean(e.imageUrl)).length;
  if (existing.length >= 20 && withPhotos >= 10) {
    return { inserted: 0, skipped: true };
  }

  const existingSlugs = new Set(existing.map((e) => e.placeSlug).filter(Boolean));
  const existingApiIds = new Set(existing.map((e) => e.externalApiId).filter(Boolean));

  const isTrCity = city.countryCode === "TR" || city.countryCode === "NC";
  const primaryLang: "tr" | "en" = isTrCity ? "tr" : "en";
  const fallbackLang: "tr" | "en" = isTrCity ? "en" : "tr";

  let pages = await fetchWikiGeoPlaces(primaryLang, city.latitude, city.longitude, 10000);
  // Türkiye dışındaki bazı küçük/bölgesel merkezler veya az sonuç varsa ikinci dil ile tamamla
  if (pages.length < 18) {
    await sleep(150);
    const extra = await fetchWikiGeoPlaces(fallbackLang, city.latitude, city.longitude, 10000);
    pages = [...pages, ...extra];
  }

  // Kalite filtresi + görselli/özetli kayıtları öne çıkar
  const candidates = pages
    .filter((p) => p.title && isQualitySeoPlace(p.title, city.cityName))
    .map((p) => {
      const title = p.title!.trim();
      const pSlug = buildPlaceSlug(title);
      const summary = sanitizeExtract(p.extract);
      const imageUrl = p.thumbnail?.source || null;
      const coord = p.coordinates?.[0];
      const score = (imageUrl ? 10 : 0) + (summary ? 5 : 0);
      return {
        pageid: p.pageid,
        title,
        pSlug,
        summary,
        imageUrl,
        lat: coord?.lat ?? null,
        lon: coord?.lon ?? null,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);

  const toInsert: Array<typeof placesOfInterest.$inferInsert> = [];
  for (const c of candidates) {
    if (toInsert.length >= 35) break;
    if (!c.pSlug || existingSlugs.has(c.pSlug)) continue;
    const apiId = c.pageid ? `WP_${primaryLang}_${c.pageid}` : null;
    if (apiId && existingApiIds.has(apiId)) continue;

    existingSlugs.add(c.pSlug);
    if (apiId) existingApiIds.add(apiId);

    toInsert.push({
      externalApiId: apiId,
      apiSource: "wikidata",
      countryCode: city.countryCode,
      cityName: city.cityName,
      citySlug: cSlug,
      name: c.title.slice(0, 200),
      placeSlug: c.pSlug.slice(0, 220),
      category: classifyPoiCategory(c.title, c.summary),
      description: c.summary,
      summaryTr: isTrCity ? c.summary : null,
      summaryEn: isTrCity ? null : c.summary,
      imageUrl: c.imageUrl,
      latitude: c.lat,
      longitude: c.lon,
      isCustom: false,
    });
  }

  if (toInsert.length > 0) {
    await db.insert(placesOfInterest).values(toInsert);
  }

  return { inserted: toInsert.length, skipped: false };
}

async function main() {
  const args = process.argv.slice(2);
  const backfillOnly = args.includes("--backfill-only");
  const allFlag = args.includes("--all");
  const limitArg = args.find((a) => a.startsWith("--limit="));
  const cityArg = args.find((a) => a.startsWith("--city="));

  await backfillExistingRows();
  if (backfillOnly) {
    console.log("✅ Backfill tamamlandı.");
    process.exit(0);
  }

  let targets: Wave1City[] = [...WAVE1_CITIES].sort((a, b) => a.priority - b.priority);
  if (cityArg) {
    const q = cityArg.replace("--city=", "").trim().toLowerCase();
    targets = targets.filter((c) => c.cityName.toLowerCase().includes(q));
  } else if (!allFlag) {
    const limit = limitArg ? Math.max(1, parseInt(limitArg.replace("--limit=", ""), 10) || 25) : 25;
    targets = targets.slice(0, limit);
  }

  console.log(`\n🌍 2/2 SEO Dalga 1 Ön-İndirme başlıyor (${targets.length} şehir)...`);
  let totalInserted = 0;
  let skippedCities = 0;

  for (let i = 0; i < targets.length; i++) {
    const city = targets[i];
    const res = await seedSingleCity(city);
    if (res.skipped) {
      skippedCities++;
      console.log(`   [${i + 1}/${targets.length}] ⏭️  ${city.cityName} (${city.countryCode}) — zaten dolu`);
    } else {
      totalInserted += res.inserted;
      console.log(`   [${i + 1}/${targets.length}] ✅ ${city.cityName} (${city.countryCode}) — +${res.inserted} mekan`);
      await sleep(220); // Wikipedia API nezaket gecikmesi
    }
  }

  // Özet istatistik
  const summary = await db.execute(sql`
    SELECT COUNT(*)::int AS total_pois,
           COUNT(DISTINCT city_slug)::int AS distinct_cities,
           COUNT(*) FILTER (WHERE image_url IS NOT NULL)::int AS with_photos
    FROM places_of_interest
    WHERE is_custom = false
  `);

  console.log("\n========================================");
  console.log(`🎉 TAMAMLANDI: +${totalInserted} yeni mekan | ${skippedCities} atlanan şehir`);
  console.log("📊 Güncel DB Özeti:", summary.rows[0]);
  console.log("========================================");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed hatası:", err);
  process.exit(1);
});
