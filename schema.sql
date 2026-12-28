-- Skema D1 Deo Visual (Cloudflare D1 / SQLite)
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

CREATE TABLE IF NOT EXISTS works (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  title    TEXT    NOT NULL,
  category TEXT    NOT NULL,
  full     BLOB    NOT NULL,
  thumb    BLOB    NOT NULL,
  pos      INTEGER NOT NULL DEFAULT 0,
  video    TEXT,
  inall    INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_works_order ON works (pos DESC, id DESC);

CREATE TABLE IF NOT EXISTS flags (
  name TEXT PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS auth_fail (
  ip TEXT    NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_fail_ip ON auth_fail (ip, at);

CREATE TABLE IF NOT EXISTS booked_dates (
  day  TEXT PRIMARY KEY,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS kv (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);
