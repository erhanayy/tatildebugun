-- ==============================================================================
-- Geri Alma (Rollback) Scripti: Faz 1 Travel Affiliate Monetization
-- ==============================================================================

DROP INDEX IF EXISTS affiliate_clicks_city_idx;
DROP INDEX IF EXISTS affiliate_clicks_created_at_idx;
DROP INDEX IF EXISTS affiliate_clicks_placement_idx;
DROP INDEX IF EXISTS affiliate_clicks_partner_idx;

DROP TABLE IF EXISTS affiliate_clicks;
DROP TABLE IF EXISTS partner_settings;

