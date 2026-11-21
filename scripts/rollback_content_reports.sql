-- AllTripX - content_reports Tablosu Geri Alma (Rollback) Scripti (Kural 8)

DROP INDEX IF EXISTS content_reports_created_at_idx;
DROP INDEX IF EXISTS content_reports_status_idx;
DROP INDEX IF EXISTS content_reports_reported_user_idx;
DROP INDEX IF EXISTS content_reports_reporter_idx;
DROP TABLE IF EXISTS content_reports;

