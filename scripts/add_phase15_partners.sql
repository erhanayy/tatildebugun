-- Forward Migration: Faz 1.5 Travelpayouts partnerlerini (Uçak, Araç, Transfer, Bagaj, Uçuş Tazminatı) ekler
-- Başlangıçta is_enabled = FALSE olarak eklenir; /admin/partners üzerinden takip URL'si girilip aktifleştirilir.
-- Geri alma scripti: scripts/rollback_phase15_partners.sql (Kural 8)

INSERT INTO partner_settings (
  partner_key,
  display_name,
  commission_hint,
  is_enabled,
  affiliate_id,
  custom_base_url,
  updated_at
)
VALUES
  ('flights', 'Uçak Bileti (Aviasales)', '%40 Komisyon · Web & App', FALSE, '', '', NOW()),
  ('car_rental', 'Araç Kiralama (GetRentacar)', '%10 Komisyon · 90 Gün Cookie', FALSE, '', '', NOW()),
  ('transfer', 'Havalimanı Transferi (GetTransfer / Welcome)', '%8 - %25 Komisyon · 30-45 Gün', FALSE, '', '', NOW()),
  ('luggage', 'Bavul Emanet (Radical Storage)', '%8 Komisyon · Web & App', FALSE, '', '', NOW()),
  ('flight_claim', 'Rötarlı Uçuş Tazminatı (AirHelp)', '%15 - %16.6 Komisyon · 45 Gün', FALSE, '', '', NOW())
ON CONFLICT (partner_key) DO NOTHING;

