-- Profilbilder (vergibt nur der Admin): 'preset:<name>' oder ein kleines Bild als data:-URL
ALTER TABLE users ADD COLUMN avatar TEXT;

-- Mountains: geplante Touren. peak = Kürzel aus apps/mountains/data.js, Daten dürfen offen bleiben.
CREATE TABLE mt_tours (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  peak       TEXT NOT NULL,
  route      TEXT,
  title      TEXT NOT NULL,
  kind       TEXT NOT NULL DEFAULT 'wochenende',   -- tag | wochenende | lang | woche
  start_date TEXT,                                 -- YYYY-MM-DD oder NULL = noch offen
  end_date   TEXT,
  sleep      TEXT,                                 -- huette | camping | auto | zelt | unterkunft
  status     TEXT NOT NULL DEFAULT 'idee',         -- idee | geplant | fix | erledigt
  notes      TEXT NOT NULL DEFAULT '',
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Wer ist dabei? status: dabei | vielleicht | nein
CREATE TABLE mt_tour_people (
  tour_id INTEGER NOT NULL REFERENCES mt_tours(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status  TEXT NOT NULL,
  PRIMARY KEY (tour_id, user_id)
);

-- Eigene Packliste pro Tour: abgehakte Teile
CREATE TABLE mt_tour_items (
  tour_id INTEGER NOT NULL REFERENCES mt_tours(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item    TEXT NOT NULL,
  PRIMARY KEY (tour_id, user_id, item)
);

-- Gemeinsame Ausrüstung pro Tour: wer trägt was (Zelt, Kocher, Erste Hilfe …)
CREATE TABLE mt_tour_shared (
  tour_id INTEGER NOT NULL REFERENCES mt_tours(id) ON DELETE CASCADE,
  item    TEXT NOT NULL,
  carrier INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (tour_id, item)
);

-- Gipfelliste: "will ich" und "geschafft"
CREATE TABLE mt_wishes (
  peak    TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (peak, user_id)
);
CREATE TABLE mt_summits (
  peak    TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    TEXT,
  PRIMARY KEY (peak, user_id)
);

INSERT INTO apps (slug, name, description, icon, url, everyone, sort) VALUES
  ('mountains', 'Mountains', 'Gipfelliste, Tourenplanung und Ausrüstung für die Crew.', '🏔️', '/apps/mountains/', 0, 5);

-- Lasse: Avatar + Zugspitze (schon geschafft, über das Reintal)
UPDATE users SET avatar = 'preset:lasse' WHERE name = 'lasse';
UPDATE users SET avatar = 'preset:leon'  WHERE name = 'leon';
UPDATE users SET avatar = 'preset:levin' WHERE name = 'levin';
INSERT INTO mt_summits (peak, user_id, date) SELECT 'zugspitze', id, NULL FROM users WHERE name = 'lasse';
