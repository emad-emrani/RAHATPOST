-- First-party real-time visitor & mobile app (iOS / Android / Web / PWA) analytics
CREATE TABLE IF NOT EXISTS visitor_live_sessions (
  visitor_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'web_mobile',
  os_name TEXT NOT NULL DEFAULT '',
  browser_name TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '/',
  page_title TEXT NOT NULL DEFAULT '',
  section TEXT NOT NULL DEFAULT 'home',
  referrer_source TEXT NOT NULL DEFAULT 'direct',
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'ar',
  screen_w INT NOT NULL DEFAULT 0,
  views_in_session INT NOT NULL DEFAULT 1,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_visitor_live_last_seen
  ON visitor_live_sessions (last_seen_at DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_live_platform_seen
  ON visitor_live_sessions (platform, last_seen_at DESC);

CREATE TABLE IF NOT EXISTS visitor_pageviews (
  id BIGSERIAL PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  platform TEXT NOT NULL DEFAULT 'web_mobile',
  os_name TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '/',
  page_title TEXT NOT NULL DEFAULT '',
  section TEXT NOT NULL DEFAULT 'home',
  referrer_source TEXT NOT NULL DEFAULT 'direct',
  country TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_visitor_pv_created
  ON visitor_pageviews (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_pv_platform_created
  ON visitor_pageviews (platform, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_pv_path_created
  ON visitor_pageviews (path, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_visitor_pv_vid_created
  ON visitor_pageviews (visitor_id, created_at DESC);
