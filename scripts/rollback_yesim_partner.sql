-- Rollback Migration: Yesim eSIM partnerini kaldırır ve Airalo etiketini eski haline döndürür (Kural 8)

DELETE FROM partner_settings
WHERE partner_key = 'yesim';

UPDATE partner_settings
SET
  display_name = 'Airalo eSIM',
  commission_hint = '%15 - %25 Komisyon',
  updated_at = NOW()
WHERE partner_key = 'airalo';

