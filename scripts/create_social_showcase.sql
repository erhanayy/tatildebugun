-- ============================================================================
-- AllTripX Sosyal Vitrin & "@alltripx Hesaplarında Paylaşım Onayı" Tablosu
-- Kural 8: Geri alınabilir (rollback_social_showcase.sql ile tam geri alınır)
-- Kural 11: Sıfır PII (e-posta/telefon/IP saklanmaz; sadece gönüllü @handle & rıza)
-- ============================================================================

CREATE TABLE IF NOT EXISTS social_showcase_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  consent_granted BOOLEAN NOT NULL DEFAULT TRUE,
  consent_at TIMESTAMP NOT NULL DEFAULT NOW(),
  allow_homepage_showcase BOOLEAN NOT NULL DEFAULT TRUE,
  show_on_homepage BOOLEAN NOT NULL DEFAULT FALSE,
  card_scope VARCHAR(20) NOT NULL DEFAULT 'all',
  country_code VARCHAR(10),
  display_mode VARCHAR(20) NOT NULL DEFAULT 'username_only',
  share_avatar BOOLEAN NOT NULL DEFAULT FALSE,
  share_username BOOLEAN NOT NULL DEFAULT TRUE,
  instagram_handle VARCHAR(60),
  x_handle VARCHAR(60),
  facebook_handle VARCHAR(100),
  youtube_handle VARCHAR(60),
  tiktok_handle VARCHAR(60),
  user_note VARCHAR(280),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  featured_at TIMESTAMP,
  featured_platforms TEXT,
  featured_post_url TEXT,
  admin_note TEXT,
  featured_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS social_showcase_requests_user_unique_idx
  ON social_showcase_requests(user_id);

CREATE INDEX IF NOT EXISTS social_showcase_requests_status_idx
  ON social_showcase_requests(status, updated_at DESC);

CREATE INDEX IF NOT EXISTS social_showcase_requests_homepage_idx
  ON social_showcase_requests(updated_at DESC)
  WHERE show_on_homepage = TRUE AND consent_granted = TRUE AND allow_homepage_showcase = TRUE;

