-- ============================================================================
-- Geri Alma (Rollback): Sosyal Vitrin Fotoğraf & Kullanıcı Kodu Kolonları
-- ============================================================================

ALTER TABLE social_showcase_requests
  DROP COLUMN IF EXISTS share_avatar,
  DROP COLUMN IF EXISTS share_username;

