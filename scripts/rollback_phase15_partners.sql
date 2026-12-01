-- Rollback Migration: Faz 1.5 partner kayıtlarını partner_settings tablosundan kaldırır (Kural 8)

DELETE FROM partner_settings
WHERE partner_key IN ('flights', 'car_rental', 'transfer', 'luggage', 'flight_claim');

