-- ==============================================================================
-- AllTripX Ödül Cüzdanı & Dijital Hediye Çeki Geri Alma (Rollback — Kural 8)
-- İleri migrasyon: scripts/create_reward_wallet.sql
-- ==============================================================================

DROP TABLE IF EXISTS reward_sync_logs;
DROP TABLE IF EXISTS gift_card_redemptions;
DROP TABLE IF EXISTS reward_wallet_entries;
DROP TABLE IF EXISTS reward_wallet_config;

DROP INDEX IF EXISTS affiliate_clicks_sub_id_unique_idx;

ALTER TABLE affiliate_clicks
  DROP COLUMN IF EXISTS sub_id;

ALTER TABLE partner_settings
  DROP COLUMN IF EXISTS cashback_enabled,
  DROP COLUMN IF EXISTS user_share_pct,
  DROP COLUMN IF EXISTS confirm_days,
  DROP COLUMN IF EXISTS cashback_badge_tr,
  DROP COLUMN IF EXISTS cashback_badge_en;

