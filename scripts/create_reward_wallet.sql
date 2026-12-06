-- ==============================================================================
-- AllTripX Ödül Cüzdanı & Dijital Hediye Çeki Migrasyonu (Forward — Kural 8)
-- Sarı (Bekleyen) -> Yeşil (Onaylı) Seyahat İadesi + Yıl Sonu Puan Havuzu + Hediye Çeki
-- Geri alma scripti: scripts/rollback_reward_wallet.sql
-- ==============================================================================

-- 1. partner_settings tablosuna partner bazlı parametrik cashback/ödül ayarları
ALTER TABLE partner_settings
  ADD COLUMN IF NOT EXISTS cashback_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS user_share_pct DOUBLE PRECISION NOT NULL DEFAULT 25.0,
  ADD COLUMN IF NOT EXISTS confirm_days INTEGER NOT NULL DEFAULT 45,
  ADD COLUMN IF NOT EXISTS cashback_badge_tr VARCHAR(60) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cashback_badge_en VARCHAR(60) NOT NULL DEFAULT '';

-- Onaylı 5 Travelpayouts Cashback ortağını varsayılan oranlarla aktifleştir (diğerleri FALSE kalır)
UPDATE partner_settings
SET
  cashback_enabled = TRUE,
  user_share_pct = 25.0,
  confirm_days = 30,
  cashback_badge_tr = '~%4,5 Hediye Çeki',
  cashback_badge_en = '~4.5% Gift Reward'
WHERE partner_key = 'yesim';

UPDATE partner_settings
SET
  cashback_enabled = TRUE,
  user_share_pct = 25.0,
  confirm_days = 45,
  cashback_badge_tr = '~%3 Hediye Çeki',
  cashback_badge_en = '~3% Gift Reward'
WHERE partner_key = 'airalo';

UPDATE partner_settings
SET
  cashback_enabled = TRUE,
  user_share_pct = 25.0,
  confirm_days = 45,
  cashback_badge_tr = 'Hediye Çeki İadeli',
  cashback_badge_en = 'Gift Card Reward'
WHERE partner_key = 'flights';

UPDATE partner_settings
SET
  cashback_enabled = TRUE,
  user_share_pct = 25.0,
  confirm_days = 60,
  cashback_badge_tr = '~%2,5 Hediye Çeki',
  cashback_badge_en = '~2.5% Gift Reward'
WHERE partner_key = 'car_rental';

UPDATE partner_settings
SET
  cashback_enabled = TRUE,
  user_share_pct = 25.0,
  confirm_days = 45,
  cashback_badge_tr = '~%4 Hediye Çeki',
  cashback_badge_en = '~4% Gift Reward'
WHERE partner_key = 'flight_claim';

-- Cashback izni olmayan / özel onay bekleyen ortaklarda kesinlikle FALSE
UPDATE partner_settings
SET cashback_enabled = FALSE
WHERE partner_key IN ('transfer', 'luggage', 'getyourguide', 'booking', 'insurance');

-- 2. affiliate_clicks tablosuna Sıfır-PII sub_id takip kolonu
ALTER TABLE affiliate_clicks
  ADD COLUMN IF NOT EXISTS sub_id VARCHAR(40);

CREATE UNIQUE INDEX IF NOT EXISTS affiliate_clicks_sub_id_unique_idx
  ON affiliate_clicks (sub_id)
  WHERE sub_id IS NOT NULL;

-- 3. Parametrik Ödül Cüzdanı & Hediye Çeki Konfigürasyonu (Singleton id = 1)
CREATE TABLE IF NOT EXISTS reward_wallet_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  min_redemption_try INTEGER NOT NULL DEFAULT 250,
  tier2_redemption_try INTEGER NOT NULL DEFAULT 500,
  min_redemption_usd_cents INTEGER NOT NULL DEFAULT 1000,
  tier2_redemption_usd_cents INTEGER NOT NULL DEFAULT 2500,
  usd_to_try_rate DOUBLE PRECISION NOT NULL DEFAULT 35.0,
  enabled_brands JSONB NOT NULL DEFAULT '["migros_tr","trendyol_tr","amazon_tr","amazon_global"]'::jsonb,
  last_sync_at TIMESTAMP,
  last_sync_summary TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

INSERT INTO reward_wallet_config (
  id,
  min_redemption_try,
  tier2_redemption_try,
  min_redemption_usd_cents,
  tier2_redemption_usd_cents,
  usd_to_try_rate,
  enabled_brands
)
VALUES (
  1,
  250,
  500,
  1000,
  2500,
  35.0,
  '["migros_tr","trendyol_tr","amazon_tr","amazon_global"]'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 4. Ödül Cüzdanı Muhasebe Defteri (🟡 pending / 🟢 confirmed / 🔴 cancelled — USD cents)
CREATE TABLE IF NOT EXISTS reward_wallet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type VARCHAR(30) NOT NULL, -- 'affiliate_cashback' | 'season_pool_payout' | 'admin_adjustment'
  partner_key VARCHAR(40),
  external_action_id VARCHAR(120),
  sub_id VARCHAR(40),
  gross_commission_cents INTEGER NOT NULL DEFAULT 0,
  user_share_pct DOUBLE PRECISION NOT NULL DEFAULT 25.0,
  amount_cents INTEGER NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'USD',
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending' | 'confirmed' | 'cancelled'
  estimated_confirm_at TIMESTAMP,
  confirmed_at TIMESTAMP,
  description_tr TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS reward_wallet_entries_ext_action_unique_idx
  ON reward_wallet_entries (external_action_id)
  WHERE external_action_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS reward_wallet_entries_user_status_idx
  ON reward_wallet_entries (user_id, status);

CREATE INDEX IF NOT EXISTS reward_wallet_entries_created_idx
  ON reward_wallet_entries (created_at DESC);

CREATE INDEX IF NOT EXISTS reward_wallet_entries_sub_id_idx
  ON reward_wallet_entries (sub_id);

-- 5. Dijital Hediye Çeki Talepleri & Teslimatları
CREATE TABLE IF NOT EXISTS gift_card_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  brand_key VARCHAR(40) NOT NULL, -- 'migros_tr' | 'trendyol_tr' | 'amazon_tr' | 'amazon_global'
  region VARCHAR(10) NOT NULL DEFAULT 'TR', -- 'TR' | 'GLOBAL'
  amount_cents INTEGER NOT NULL,
  display_value VARCHAR(40) NOT NULL, -- örn: '250 TL' veya '$10'
  status VARCHAR(20) NOT NULL DEFAULT 'requested', -- 'requested' | 'fulfilled' | 'rejected'
  voucher_code TEXT,
  voucher_instructions TEXT,
  fulfillment_provider VARCHAR(30) NOT NULL DEFAULT 'manual_admin',
  admin_note TEXT,
  fulfilled_by UUID REFERENCES users(id) ON DELETE SET NULL,
  fulfilled_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS gift_card_redemptions_user_status_idx
  ON gift_card_redemptions (user_id, status);

CREATE INDEX IF NOT EXISTS gift_card_redemptions_status_created_idx
  ON gift_card_redemptions (status, created_at DESC);

-- 6. Travelpayouts Senkronizasyon Geçmişi Logları (Sıfır PII / Sıfır Token)
CREATE TABLE IF NOT EXISTS reward_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_source VARCHAR(20) NOT NULL DEFAULT 'manual_admin', -- 'manual_admin' | 'cron'
  success BOOLEAN NOT NULL DEFAULT TRUE,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  matched_count INTEGER NOT NULL DEFAULT 0,
  created_pending_count INTEGER NOT NULL DEFAULT 0,
  promoted_to_green_count INTEGER NOT NULL DEFAULT 0,
  cancelled_count INTEGER NOT NULL DEFAULT 0,
  skipped_non_cashback_count INTEGER NOT NULL DEFAULT 0,
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS reward_sync_logs_created_idx
  ON reward_sync_logs (created_at DESC);

