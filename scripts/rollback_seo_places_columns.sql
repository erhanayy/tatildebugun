-- Rollback Migration: places_of_interest SEO kolonlarını ve indekslerini kaldırır (Kural 8)

DROP INDEX IF EXISTS places_of_interest_city_place_slug_idx;
DROP INDEX IF EXISTS places_of_interest_city_slug_idx;

ALTER TABLE places_of_interest
  DROP COLUMN IF EXISTS summary_en,
  DROP COLUMN IF EXISTS summary_tr,
  DROP COLUMN IF EXISTS place_slug,
  DROP COLUMN IF EXISTS city_slug;

