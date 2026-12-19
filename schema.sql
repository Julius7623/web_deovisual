-- Tabel ulasan Deo Visual (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS reviews (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text       TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','hidden')),
  created_at INTEGER NOT NULL,
  ip_hash    TEXT
);
CREATE INDEX IF NOT EXISTS idx_reviews_status  ON reviews (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_ip      ON reviews (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews (created_at);
