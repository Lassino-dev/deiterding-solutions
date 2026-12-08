# Deiterding Solutions – Website

Statische Website für [deiterding-solutions.de](https://deiterding-solutions.de), gehostet als
Cloudflare Worker mit Static Assets (Worker-Name `deiterding-solutions`). Der Quellcode liegt
weiterhin auf GitHub. DNS der Domain liegt bei Cloudflare, registriert ist sie bei INWX,
E-Mail läuft über Zoho (MX/SPF-Einträge in der Cloudflare-DNS-Zone nicht löschen).

**Cloudflare-Extras bleiben aus:** Web Analytics, Bot Fight Mode, Rocket Loader, Email Obfuscation
und Zaraz würden Skripte einbinden oder Cookies setzen und damit das Grundprinzip unten brechen.

## Grundprinzip

Die Seite lädt **ausschließlich Dateien von der eigenen Domain**. Keine Cookies, kein Tracking, keine
externen Schriften, keine Embeds, kein Consent-Tool. Genau deshalb ist kein Cookie-Banner nötig
(§ 25 TDDDG greift nur bei Zugriffen auf die Endeinrichtung, die hier nicht stattfinden).

**Diese Eigenschaft muss bei jeder Änderung erhalten bleiben.** Sobald etwas Externes eingebunden
wird – Google Fonts per CDN, ein YouTube-Video, eine Google-Map, ein Chat-Widget, ein
Analyse-Werkzeug – ändert sich die Rechtslage und es braucht einen Cookie-Banner sowie eine
angepasste Datenschutzerklärung.

Prüfen lässt sich das jederzeit: Browser öffnen, F12 → Reiter „Netzwerk" → Seite neu laden.
Es dürfen nur Einträge mit der eigenen Domain auftauchen.

## Aufbau

```
index.html            Startseite (alle Abschnitte auf einer Seite)
impressum.html        Pflichtangaben nach § 5 DDG
datenschutz.html      Informationen nach Art. 13 DSGVO
wrangler.jsonc        Cloudflare-Konfiguration (Worker, Domains)
src/worker.js         Leitet www.* auf die Hauptdomain um, liefert sonst die Dateien aus
.assetsignore         Dateien, die Cloudflare nicht ausliefern darf (README, Konfiguration …)
robots.txt            Freigabe für Suchmaschinen + Verweis auf die Sitemap
sitemap.xml           Seitenverzeichnis für Suchmaschinen
assets/css/style.css  Komplettes Stylesheet inkl. Design-Tokens
assets/fonts/         Inter und Montserrat als woff2 (SIL OFL), lokal ausgeliefert
assets/img/           Favicon (SVG) und Vorschaubild für Social Media
```

## Offene Platzhalter

Vor dem Livegang müssen die mit `PLATZHALTER` markierten Stellen ersetzt werden. Alle finden:

```bash
grep -rniE "PLATZHALTER|\+49XXXXXXXXXX" --include="*.html" .
```

Betroffen sind Straße, Hausnummer, Postleitzahl und Telefonnummer in `impressum.html`,
`datenschutz.html` und im Kontaktbereich von `index.html`. Im Impressum steht außerdem ein
gelb markierter Hinweiskasten, der nach dem Ausfüllen gelöscht werden muss.

## Design

Farben und Typografie folgen dem Brand-Sheet:

| Rolle        | Wert      |
|--------------|-----------|
| Carbon Black | `#0A0A0B` |
| Blue Black   | `#0A1324` |
| Obsidian     | `#11203A` |
| Soft Ice     | `#D8E2EC` |
| Weiß         | `#FFFFFF` |

Überschriften in Montserrat, Fließtext in Inter. Die Farbwerte liegen als CSS-Variablen
am Anfang von `assets/css/style.css` und sind dort zentral änderbar.

## Lokale Vorschau

Die Seite verwendet absolute Pfade (`/assets/...`) und muss deshalb über einen Webserver
geöffnet werden, nicht per Doppelklick auf die HTML-Datei:

```bash
npm install
npm run dev
```

Danach `http://localhost:8099` im Browser aufrufen.

## Änderungen veröffentlichen

```bash
npm run deploy                     # geht sofort live (wrangler deploy)
git add . && git commit -m "…" && git push   # Quellcode auf GitHub sichern
```

Testadresse ohne eigene Domain: https://deiterding-solutions.orb-hq.workers.dev
