-- Nutzer des Login-Bereichs. Anmeldung = Name + 6-stelliger Code aus einer Authenticator-App (TOTP).
CREATE TABLE users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL UNIQUE,          -- Login-Name, klein geschrieben
  display_name   TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'user',  -- 'user' oder 'admin'
  totp_secret    TEXT,                          -- Base32, NULL = noch nicht eingerichtet
  totp_last_step INTEGER NOT NULL DEFAULT 0,    -- verhindert, dass derselbe Code zweimal funktioniert
  created_at     INTEGER NOT NULL,
  last_login     INTEGER
);

-- Einmal-Links zum Einrichten der Authenticator-App (nur der Hash wird gespeichert)
CREATE TABLE setup_tokens (
  token_hash     TEXT PRIMARY KEY,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pending_secret TEXT,
  expires_at     INTEGER NOT NULL
);

-- Angemeldete Geräte (nur der Hash des Cookie-Werts wird gespeichert)
CREATE TABLE sessions (
  id_hash    TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  last_seen  INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  device     TEXT
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Kacheln im Dashboard. url = '/apps/<slug>/' (Dateien im Ordner apps/, nur nach Login erreichbar) oder externer Link.
CREATE TABLE apps (
  slug        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT '✨',
  url         TEXT NOT NULL,
  everyone    INTEGER NOT NULL DEFAULT 0,      -- 1 = alle Angemeldeten sehen die App
  sort        INTEGER NOT NULL DEFAULT 100
);

-- Wer darf welche App sehen (wenn everyone = 0). Admins sehen alles.
CREATE TABLE app_access (
  slug    TEXT NOT NULL REFERENCES apps(slug) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (slug, user_id)
);

-- Nachrichten aus dem Kontaktformular
CREATE TABLE messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  topic      TEXT NOT NULL,
  message    TEXT NOT NULL,
  lang       TEXT NOT NULL DEFAULT 'de',
  created_at INTEGER NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0
);

-- Schutz gegen Durchprobieren (Login) und Spam (Kontaktformular)
CREATE TABLE rate_limits (
  key          TEXT PRIMARY KEY,
  count        INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

INSERT INTO apps (slug, name, description, icon, url, everyone, sort) VALUES
  ('spielwiese', 'Spielwiese', 'Erste Test-App – hier entsteht, was wir zusammen bauen.', '🧪', '/apps/spielwiese/', 1, 10),
  ('clip-depot', 'Clip Depot Studio', 'Spiel-Videos mit eigenen Bildern, direkt im Browser.', '🎬', 'https://clip-depot.de/studio', 1, 20);
