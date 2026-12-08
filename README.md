# Deiterding Solutions – Website & Spielwiese

[deiterding-solutions.de](https://deiterding-solutions.de) läuft als **ein Cloudflare Worker** (Name
`deiterding-solutions`) mit Static Assets und einer D1-Datenbank (`deiterding-db`).
DNS liegt bei Cloudflare, die Domain ist bei INWX registriert, E-Mail läuft über Zoho
(MX/SPF/DKIM/DMARC-Einträge in der Cloudflare-Zone nicht löschen).

| Adresse            | Was                                                              | Zugang                    |
|--------------------|------------------------------------------------------------------|---------------------------|
| `/`                | One-Pager (DE/EN), Kontaktformular                               | öffentlich                |
| `/login`           | Anmeldung: Login-Name + 6-stelliger Code aus Authenticator-App   | öffentlich                |
| `/einrichten#…`    | Einmal-Link zum Verbinden der Authenticator-App (7 Tage gültig) | per Einladung             |
| `/app`             | Dashboard mit App-Kacheln, für Admins + Verwaltung               | angemeldet                |
| `/apps/<kürzel>/`  | Die einzelnen Apps (Ordner `apps/`)                              | angemeldet + freigegeben  |
| `/impressum`, `/datenschutz` | Rechtstexte                                            | öffentlich                |

## Grundprinzip Datenschutz

Die öffentliche Seite lädt **ausschließlich Dateien von der eigenen Domain**: keine externen Schriften,
Skripte, Embeds oder Tracker, keine Cookies. Nur der Login-Bereich setzt ein technisch notwendiges
Sitzungs-Cookie (`ds_session`). Deshalb braucht es keinen Cookie-Banner.

**Diese Eigenschaft muss bei jeder Änderung erhalten bleiben.** Wer etwas Externes einbindet
(Google Fonts, YouTube, Maps, Analytics, Chat-Widget …), muss die Datenschutzerklärung anpassen und
braucht ggf. einen Cookie-Banner. Cloudflare-Extras wie Web Analytics, Bot Fight Mode, Rocket Loader,
Email Obfuscation oder Zaraz bleiben aus.

## Sicherheit des Logins

- Zwei Anmeldearten, pro Person wählbar (Admin → „Personen“):
  - **Einmal-Passwort** (einfach): z. B. `Tiger-Wolke-4821`, funktioniert genau einmal, verfällt
    ungenutzt nach 14 Tagen, steht bis dahin im Dashboard zum Kopieren (inkl. fertigem WhatsApp-Text
    mit Link `/login#u=<name>&p=<passwort>`, der die Felder vorausfüllt). Anmeldung hält 30 Tage ab
    der letzten Nutzung. Danach: neues Passwort erstellen.
  - **Authenticator-App** (sicherer): zeitbasierte Einmalcodes (TOTP, RFC 6238), die sich alle 30 s
    ändern; jeder Code funktioniert genau einmal. Anmeldung hält 1 Jahr ab der letzten Nutzung.
- Zugänge gibt es nur über den Admin, keine Selbst-Registrierung.
- Nach 5 Fehlversuchen pro Name bzw. 20 pro IP ist für 15 Minuten Schluss.
- Sitzungen: zufälliges 256-Bit-Token im Cookie (`HttpOnly`, `Secure`, `SameSite=Lax`), in der
  Datenbank nur als SHA-256-Hash. Gültig 1 Jahr, verlängert sich bei Nutzung. Admin kann jede Person
  „überall abmelden“ oder ihr einen neuen Einladungslink geben (alter Zugang wird ungültig).
- Schreibende API-Anfragen nur von der eigenen Seite (Origin-Prüfung), strenge Content-Security-Policy,
  `/private/`, `/apps/`, Quellcode und Migrationen sind nicht öffentlich abrufbar.

## Aufbau

```
index.html, impressum.html, datenschutz.html, 404.html   öffentliche Seiten
login.html, einrichten.html                              Anmeldung / Einrichtung
private/app.html                                         Dashboard (nur über /app nach Login)
apps/<kürzel>/                                           Apps hinter dem Login
assets/css/style.css, assets/css/portal.css              Styles (Brand-Tokens oben in style.css)
assets/js/site.js, portal.js, app.js                     Startseite, Login, Dashboard
src/worker.js, src/lib.js                                Routing, API, Login, Sicherheit
migrations/                                              Datenbank-Schema (D1)
wrangler.jsonc, .assetsignore                            Cloudflare-Konfiguration
```

## Neue App hinzufügen

1. Ordner `apps/<kürzel>/` mit `index.html` anlegen (Inline-Skripte sind dort erlaubt).
2. `npm run deploy`
3. Im Dashboard → „Apps verwalten“: Kürzel, Name, Icon eintragen, „Für alle“ anhaken oder einzelne
   Personen freigeben. Externe Apps (z. B. andere Worker) einfach mit `https://…` als Adresse eintragen.

## Entwickeln und veröffentlichen

```bash
npm install
npm run db:migrate:local    # einmalig: lokale Datenbank anlegen
npm run dev                 # http://127.0.0.1:8099
npm run deploy              # geht sofort live
npm run db:migrate          # neue Migrationen auf die Live-Datenbank anwenden
```

Code danach auf GitHub sichern: `git add . && git commit -m "…" && git push`.

## Design

Carbon Black `#0A0A0B`, Blue Black `#0A1324`, Obsidian `#11203A`, Soft Ice `#D8E2EC`, Weiß, dazu der
Logo-Verlauf `#39E0FF → #3B82F6 → #A855F7 → #FF6AD5` als Akzent. Überschriften Montserrat,
Fließtext Inter (beide lokal ausgeliefert, SIL OFL).
