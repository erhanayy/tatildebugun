-- Forward Migration: Yesim eSIM (TR Uyumlu) partnerini partner_settings tablosuna ekler
-- Geri alma scripti: scripts/rollback_yesim_partner.sql (Kural 8)

INSERT INTO partner_settings (
  partner_key,
  display_name,
  commission_hint,
  is_enabled,
  affiliate_id,
  custom_base_url,
  updated_at
)
VALUES (
  'yesim',
  'Yesim eSIM (Türkiye Uyumlu)',
  '%18 Komisyon · 90 Gün Cookie',
  TRUE,
  '',
  '',
  NOW()
)
ON CONFLICT (partner_key) DO NOTHING;

UPDATE partner_settings
SET
  display_name = 'Airalo eSIM (Yurtdışı)',
  commission_hint = '%12 - %20 Komisyon',
  updated_at = NOW()
WHERE partner_key = 'airalo';

