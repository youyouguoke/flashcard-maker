-- Flashcard Maker: the site's own first-party event record (page views, tool
-- runs, exports) reported by lib/shipsite-events.ts to POST /api/_site/events.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  sid TEXT,
  props TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_name ON shipsite_events(name, created_at);
