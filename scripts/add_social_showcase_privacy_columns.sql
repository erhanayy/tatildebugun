-- ============================================================================
-- AllTripX Sosyal Vitrin KVKK Gizlilik Alanları (Fotoğraf, Kullanıcı Kodu, Anonim)
-- Kural 8: Geri alınabilir (rollback_social_showcase_privacy_columns.sql)
-- ============================================================================

ALTER TABLE social_showcase_requests
  ADD COLUMN IF NOT EXISTS share_avatar BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS share_username BOOLEAN NOT NULL DEFAULT TRUE;

