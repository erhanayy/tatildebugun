-- Forward Migration: places_of_interest tablosuna SEO slug ve TR/EN kısa özet kolonları ekler
-- Geri alma scripti: scripts/rollback_seo_places_columns.sql (Kural 8)

ALTER TABLE places_of_interest
  ADD COLUMN IF NOT EXISTS city_slug VARCHAR(120),
  ADD COLUMN IF NOT EXISTS place_slug VARCHAR(220),
  ADD COLUMN IF NOT EXISTS summary_tr TEXT,
  ADD COLUMN IF NOT EXISTS summary_en TEXT;

CREATE INDEX IF NOT EXISTS places_of_interest_city_slug_idx
  ON places_of_interest (city_slug);

CREATE INDEX IF NOT EXISTS places_of_interest_city_place_slug_idx
  ON places_of_interest (city_slug, place_slug);

