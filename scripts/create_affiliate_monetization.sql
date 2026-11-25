-- ==============================================================================
-- Faz 1: Travel Affiliate Monetization (partner_settings & affiliate_clicks)
-- Geri alma scripti: scripts/rollback_affiliate_monetization.sql
-- ==============================================================================

CREATE TABLE IF NOT EXISTS partner_settings (
  partner_key VARCHAR(40) PRIMARY KEY,
  display_name VARCHAR(80) NOT NULL,
  commission_hint VARCHAR(60) NOT NULL DEFAULT '',
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  affiliate_id VARCHAR(160) NOT NULL DEFAULT '',
  custom_base_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO partner_settings (partner_key, display_name, commission_hint, is_enabled, affiliate_id, custom_base_url)
VALUES
  ('airalo', 'Airalo eSIM', '%15 - %25 Komisyon', TRUE, '', ''),
  ('getyourguide', 'GetYourGuide (Tur & Bilet)', '%8 - %12 Komisyon', TRUE, '', ''),
  ('booking', 'Booking.com (Otel)', '%4 - %7 Komisyon', TRUE, '', ''),
  ('insurance', 'Seyahat Sağlık Sigortası (SafetyWing)', '%10 Tekrarlayan Komisyon', FALSE, '', '')
ON CONFLICT (partner_key) DO NOTHING;

CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  partner_key VARCHAR(40) NOT NULL,
  placement VARCHAR(60) NOT NULL,
  country_code VARCHAR(12),
  city_name VARCHAR(120),
  place_name VARCHAR(180),
  locale VARCHAR(10) NOT NULL DEFAULT 'tr',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS affiliate_clicks_partner_idx ON affiliate_clicks (partner_key);
CREATE INDEX IF NOT EXISTS affiliate_clicks_placement_idx ON affiliate_clicks (placement);
CREATE INDEX IF NOT EXISTS affiliate_clicks_created_at_idx ON affiliate_clicks (created_at DESC);
CREATE INDEX IF NOT EXISTS affiliate_clicks_city_idx ON affiliate_clicks (city_name);

