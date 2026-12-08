-- Einmal-Passwörter: Alternative zur Authenticator-App für Leute, die es einfach wollen.
-- Der Admin erstellt ein Passwort, sieht es im Dashboard und schickt es weiter.
-- Es funktioniert genau einmal und wird danach gelöscht.
CREATE TABLE login_codes (
  user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code       TEXT NOT NULL,      -- im Klartext, damit der Admin es anzeigen kann; wird beim Benutzen gelöscht
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Wie lange eine Anmeldung hält (Authenticator: 365 Tage, Einmal-Passwort: 30 Tage), verlängert sich bei Nutzung
ALTER TABLE sessions ADD COLUMN days INTEGER NOT NULL DEFAULT 365;
