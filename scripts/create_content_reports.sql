-- AllTripX - UGC İçerik & Kullanıcı Bildirim (Report) Tablosu (Apple 1.2 & Google Play Uyumluluğu)
-- Geri Alma Scripti: scripts/rollback_content_reports.sql

CREATE TABLE IF NOT EXISTS content_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  target_type VARCHAR(30) NOT NULL, -- 'visit' | 'trip' | 'comment' | 'user'
  target_id VARCHAR(100) NOT NULL,
  reason VARCHAR(50) NOT NULL, -- 'spam' | 'harassment' | 'inappropriate' | 'misleading' | 'other'
  details TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending' | 'reviewed' | 'dismissed' | 'action_taken'
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS content_reports_reporter_idx ON content_reports(reporter_id);
CREATE INDEX IF NOT EXISTS content_reports_reported_user_idx ON content_reports(reported_user_id);
CREATE INDEX IF NOT EXISTS content_reports_status_idx ON content_reports(status);
CREATE INDEX IF NOT EXISTS content_reports_created_at_idx ON content_reports(created_at);

