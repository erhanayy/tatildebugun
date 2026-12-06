-- ============================================================================
-- Geri Alma (Rollback): AllTripX Sosyal Vitrin Tablosu
-- Kural 8: create_social_showcase.sql migrasyonunu temizce geri alır.
-- ============================================================================

DROP INDEX IF EXISTS social_showcase_requests_homepage_idx;
DROP INDEX IF EXISTS social_showcase_requests_status_idx;
DROP INDEX IF EXISTS social_showcase_requests_user_unique_idx;
DROP TABLE IF EXISTS social_showcase_requests;

