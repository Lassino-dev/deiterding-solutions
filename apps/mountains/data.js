// Mountains – Inhalte. Alle Angaben sind Richtwerte (Stand Recherche Dez. 2026):
// Vor jeder Tour Verhältnisse, Hütten-Öffnungszeiten und Wetter aktuell prüfen.

export const HOME = { name: "Hennef", lat: 50.775, lon: 7.283 };

// Schwierigkeit 1–5 (unsere eigene Einordnung für die Crew)
export const LEVELS = {
  1: { name: "Einstieg", color: "#4ade80", text: "Gute Wege, wenig Ausgesetztheit – zum Warmwerden." },
  2: { name: "Leicht alpin", color: "#a3e635", text: "Bergwege, teils steil und steinig, Trittsicherheit nötig." },
  3: { name: "Anspruchsvoll", color: "#facc15", text: "Lange Tage, viele Höhenmeter, Kraxelstellen oder Klettersteig." },
  4: { name: "Hochtour", color: "#fb923c", text: "Gletscher: Seil, Steigeisen, Pickel – Kurs oder Bergführer." },
  5: { name: "Großes Ziel", color: "#f43f5e", text: "Gletscher, Firn und Fels – das Endziel mit Bergführer." },
};

export const TYPES = {
  wandern: { name: "Bergwandern", icon: "boot" },
  huette: { name: "Hüttentour", icon: "hut" },
  klettersteig: { name: "Klettersteig", icon: "carabiner" },
  gletscher: { name: "Gletscher", icon: "ice" },
  mehrtage: { name: "Mehrtägig", icon: "route" },
};

export const SLEEP = {
  huette: { name: "Hütte", icon: "hut", text: "Lager ca. 20–35 €, mit DAV-Ausweis deutlich günstiger. Hüttenschlafsack Pflicht, früh reservieren." },
  camping: { name: "Campingplatz", icon: "tent", text: "Ca. 10–25 € pro Person und Nacht, Duschen inklusive." },
  auto: { name: "Im Auto", icon: "car", text: "Kostenlos. Auf Wanderparkplätzen teils verboten – Schilder lesen. Isomatte + Schlafsack rein." },
  zelt: { name: "Zelt / Biwak", icon: "moon", text: "Wildcampen ist in DE und AT fast überall verboten. Legal: Campingplatz, Zeltplätze an Hütten, CH oberhalb der Baumgrenze (Regeln prüfen)." },
  unterkunft: { name: "Günstige Unterkunft", icon: "bed", text: "Jugendherberge, Matratzenlager im Tal oder Pension – ab ca. 30 €." },
};

// ---------------------------------------------------------------------------------------------
// Gipfel
// ---------------------------------------------------------------------------------------------
export const PEAKS = [
  {
    id: "herzogstand", name: "Herzogstand", h: 1731, lat: 47.6135, lon: 11.3084,
    region: "Bayerische Voralpen", country: "DE", level: 1, type: "wandern",
    grade: "T2", hm: 900, time: "4–5 h", days: "1", season: "Mai – Okt.", drive: 6,
    tagline: "Der perfekte Aufwärm-Gipfel mit Blick auf Walchensee und Kochelsee.",
    desc: "Breiter Weg vom Kesselberg, oben ein Pavillon mit Postkartenblick. Wer mehr will, hängt den Gratübergang zum Heimgarten dran – kurz ausgesetzt, aber gesichert. Ideal als erster Alpen-Tag oder für einen Freitagabend-Start.",
    routes: [
      { id: "kesselberg", name: "Vom Kesselberg", grade: "T2", hm: 900, time: "4–5 h", text: "Parkplatz Kesselberg → Herzogstandhaus → Gipfel. Breiter Weg, ideal zum Eingehen." },
      { id: "grat", name: "Gratübergang zum Heimgarten", grade: "T3", hm: 1250, time: "7–8 h", text: "Herzogstand → Grat → Heimgarten (1791 m) → Abstieg nach Walchensee. Kurze ausgesetzte Stellen mit Drahtseil, Trittsicherheit!" },
      { id: "bahn", name: "Mit der Seilbahn", grade: "T1", hm: 150, time: "1 h", text: "Herzogstandbahn von Walchensee, oben nur noch kurz zum Gipfel. Gut bei schlechtem Wetter-Fenster." },
    ],
    sleep: [
      { type: "huette", name: "Berggasthaus Herzogstandhaus", note: "Direkt unter dem Gipfel, Sonnenaufgang!" },
      { type: "camping", name: "Campingplätze am Walchensee", note: "Mehrere Plätze direkt am See" },
      { type: "auto", name: "Wanderparkplätze Kesselberg / Urfeld", note: "Vorher Schilder prüfen" },
    ],
    gear: ["basis"],
    warn: [],
  },
  {
    id: "drei-zinnen", name: "Drei-Zinnen-Runde", h: 2454, lat: 46.6187, lon: 12.3022, pin: { name: "Große Zinne", h: 2999 },
    region: "Sextener Dolomiten", country: "IT", level: 1, type: "huette",
    grade: "T2", hm: 450, time: "4 h", days: "1–2", season: "Mitte Juni – Sept.", drive: 10,
    tagline: "Die berühmtesten Felsen der Alpen – einmal rum, mit Hüttenübernachtung.",
    desc: "Keine Gipfeltour, sondern die Runde um die Drei Zinnen: wenig Höhenmeter, maximales Panorama. Übernachtung an der Dreizinnenhütte mit Blick auf die Nordwände. Mit dem Paternkofel-Klettersteig (B) gibt es ein Gipfel-Extra.",
    routes: [
      { id: "runde", name: "Runde ab Auronzo-Hütte", grade: "T2", hm: 450, time: "4 h", text: "Rif. Auronzo → Lavaredo-Hütte → Paternsattel → Dreizinnenhütte → Langalm → zurück. Mautstraße zur Auronzo-Hütte (teuer, früh voll)." },
      { id: "fischlein", name: "Aufstieg aus dem Fischleintal", grade: "T2", hm: 1100, time: "2 Tage", text: "Ohne Mautstraße: Fischleintal → Talschlusshütte → Altensteintal → Dreizinnenhütte. Ruhiger, sportlicher." },
      { id: "paternkofel", name: "+ Paternkofel-Klettersteig", grade: "KS B", hm: 400, time: "+3 h", text: "Durch alte Weltkriegsstollen (Stirnlampe!) auf den Paternkofel (2744 m). Gutes Klettersteig-Training." },
    ],
    sleep: [
      { type: "huette", name: "Dreizinnenhütte / Rif. Locatelli", note: "Sehr gefragt – Monate vorher reservieren" },
      { type: "camping", name: "Campingplätze bei Sexten / Toblach", note: "Ausgangspunkt für das Fischleintal" },
      { type: "auto", name: "Parkplatz Fischleintal", note: "Übernachten im Auto in Südtirol oft verboten – prüfen" },
    ],
    gear: ["basis", "huette"],
    warn: ["Wildcampen ist in den Dolomiten (Naturpark) verboten.", "Mautstraße zur Auronzo-Hütte kostet pro Auto viel Geld."],
  },
  {
    id: "saeuling", name: "Säuling", h: 2047, lat: 47.5351, lon: 10.7551,
    region: "Ammergauer Alpen", country: "DE/AT", level: 2, type: "wandern",
    grade: "T3", hm: 1250, time: "6–7 h", days: "1", season: "Juni – Okt.", drive: 5.5,
    tagline: "Der Hausberg über Neuschwanstein – kurz, steil, mit Blick ins Alpenvorland.",
    desc: "Von Pflach oder Hohenschwangau steil hinauf zum Säulinghaus, dann über felsiges Gelände zum Gipfel. Die letzten Meter sind leichtes Gehgelände mit Händen. Schnell erreichbar – kürzeste Anfahrt aller Alpenziele.",
    routes: [
      { id: "pflach", name: "Von Pflach übers Säulinghaus", grade: "T3", hm: 1200, time: "6 h", text: "Pflach → Säulinghaus (Einkehr) → Gipfel. Steil, aber gut markiert." },
      { id: "schwangau", name: "Von Hohenschwangau", grade: "T3", hm: 1250, time: "7 h", text: "Vorbei an den Königsschlössern, durch den Wald steil hoch, ausgesetzte Passage am Ostgrat (Drahtseil)." },
    ],
    sleep: [
      { type: "huette", name: "Säulinghaus", note: "Kleines Haus, Übernachtung möglich" },
      { type: "camping", name: "Campingplätze am Forggensee / Füssen", note: "Viele günstige Plätze" },
      { type: "auto", name: "Wanderparkplatz Pflach", note: "Österreich: Übernachten im Auto vielerorts verboten" },
    ],
    gear: ["basis"],
    warn: ["Bei Nässe sind die Felsplatten oben rutschig."],
  },
  {
    id: "piz-boe", name: "Piz Boè", h: 3152, lat: 46.5089, lon: 11.8279,
    region: "Sellagruppe, Dolomiten", country: "IT", level: 2, type: "huette",
    grade: "T3", hm: 700, time: "4–5 h", days: "1–2", season: "Juli – Sept.", drive: 9.5,
    tagline: "Der leichteste Dreitausender der Dolomiten – mit Hütte auf dem Gipfel.",
    desc: "Mit der Seilbahn aufs Sass Pordoi (2950 m), dann über das Mondplateau der Sella in gut 1,5 Stunden auf den Piz Boè. Oben steht die Capanna Fassa: Übernachten auf über 3000 m mit Sonnenuntergang über der Marmolada. Euer erster Dreitausender!",
    routes: [
      { id: "pordoi", name: "Ab Pordoijoch mit Seilbahn", grade: "T3", hm: 300, time: "3–4 h", text: "Pordoijoch → Seilbahn Sass Pordoi → Forcella Pordoi → Piz Boè. Einfach, oft voll." },
      { id: "pordoi-fuss", name: "Ab Pordoijoch zu Fuß", grade: "T3", hm: 900, time: "6 h", text: "Durch die steile Pordoischarte (Geröll) zur Forcella Pordoi, dann zum Gipfel. Sportlich und günstig." },
      { id: "vallon", name: "Piz-Boè-Klettersteig ab Vallon", grade: "KS B", hm: 600, time: "5 h", text: "Seilbahn ab Corvara/Boè, dann kurzer Klettersteig. Netter Einstieg in Dolomiten-Klettersteige." },
    ],
    sleep: [
      { type: "huette", name: "Capanna Fassa (Gipfel) / Rif. Boè", note: "Gipfelhütte: klein, früh buchen" },
      { type: "camping", name: "Campingplätze in Canazei / Arabba", note: "Fassatal hat mehrere günstige Plätze" },
      { type: "unterkunft", name: "Garni / Zimmer in Arabba", note: "Außerhalb August oft günstig" },
    ],
    gear: ["basis", "huette"],
    warn: ["Ab 3000 m: Kopfschmerzen ernst nehmen, viel trinken.", "Nachmittags Gewitter – früh los."],
  },
  {
    id: "saentis", name: "Säntis", h: 2502, lat: 47.2494, lon: 9.3433,
    region: "Alpstein, Appenzell", country: "CH", level: 2, type: "huette",
    grade: "T3", hm: 1600, time: "2 Tage", days: "2", season: "Juni – Okt.", drive: 6,
    tagline: "Seealpsee, Meglisalp, Gipfel – die schönste Zwei-Tages-Runde der Schweiz für den Anfang.",
    desc: "Start in Wasserauen, vorbei am türkisen Seealpsee zur Meglisalp (Berggasthaus), am zweiten Tag über den Rotsteinpass zum Gipfel. Oben Sendeturm und Seilbahn zur Schwägalp. Die Schweiz ist der beste Ort zum legalen Zelten im Gebirge.",
    routes: [
      { id: "meglisalp", name: "Wasserauen – Meglisalp – Säntis", grade: "T3", hm: 1600, time: "2 Tage", text: "Tag 1: Wasserauen → Seealpsee → Meglisalp. Tag 2: Rotsteinpass → Gipfel → Seilbahn oder zu Fuß zur Schwägalp." },
      { id: "tierwis", name: "Schwägalp über Tierwis", grade: "T3", hm: 1150, time: "4 h hoch", text: "Klassiker an einem Tag, oben kurz mit Drahtseilen. Runter mit der Bahn." },
      { id: "lisengrat", name: "+ Lisengrat zum Rotsteinpass", grade: "T4", hm: 200, time: "+2 h", text: "Gesicherter Gratweg vom Säntis zum Rotsteinpass. Spektakulär, schwindelfrei sein." },
    ],
    sleep: [
      { type: "huette", name: "Berggasthaus Meglisalp / Rotsteinpass", note: "Matratzenlager, Halbpension" },
      { type: "zelt", name: "Oberhalb der Baumgrenze", note: "In der CH für eine Nacht meist geduldet – nicht in Schutzgebieten, Kantonsregeln prüfen" },
      { type: "camping", name: "Campingplätze im Appenzellerland", note: "Z. B. rund um Wasserauen/Weissbad" },
    ],
    gear: ["basis", "huette"],
    warn: ["Schweiz: Autobahn-Vignette nötig.", "Bezahlen in CHF, Preise deutlich höher."],
  },
  {
    id: "zugspitze", name: "Zugspitze", h: 2962, lat: 47.4211, lon: 10.9853,
    region: "Wetterstein", country: "DE/AT", level: 3, type: "wandern",
    grade: "T3", hm: 2200, time: "10–12 h", days: "1–2", season: "Mitte Juli – Sept.", drive: 6,
    tagline: "Schon geschafft durchs Reintal – jetzt die anderen Wege.",
    desc: "Deutschlands Höchster. Ihr habt ihn durchs Reintal an einem Tag gemacht. Nächste Stufe: das Höllental mit Klettersteig und kleinem Gletscher – oder der Stopselzieher von Ehrwald.",
    routes: [
      { id: "reintal", name: "Reintal", grade: "T3", hm: 2200, time: "1–2 Tage", text: "Partenkirchen → Partnachklamm → Reintalangerhütte → Knorrhütte → Zugspitzplatt → Gipfel. Lang, aber technisch einfach. ✔ Geschafft!" },
      { id: "hoellental", name: "Höllental", grade: "KS C + Gletscher", hm: 2200, time: "2 Tage", text: "Hammersbach → Höllentalklamm → Höllentalangerhütte → Brett und Leiter → Höllentalferner (Steigeisen!) → Klettersteig zum Gipfel. Die Königsroute." },
      { id: "stopselzieher", name: "Stopselzieher von Ehrwald", grade: "KS A/B", hm: 1900, time: "1–2 Tage", text: "Ehrwald → Wiener-Neustädter Hütte → Stopselzieher-Klettersteig → Gipfel. Kurz, steil, gut gesichert." },
    ],
    sleep: [
      { type: "huette", name: "Reintalanger-, Knorr-, Höllentalangerhütte", note: "Im Sommer extrem voll – früh reservieren" },
      { type: "auto", name: "Parkplatz Hammersbach / Olympiaschanze", note: "So habt ihr es schon gemacht" },
      { type: "camping", name: "Campingplätze in Garmisch / Grainau", note: "Gut als Basislager" },
    ],
    gear: ["basis", "huette", "klettersteig"],
    warn: ["Höllental: Randkluft am Gletscher kann im Spätsommer schwierig sein.", "Oben Massen von Seilbahn-Touristen."],
    done: true,
  },
  {
    id: "hohe-munde", name: "Hohe Munde", h: 2662, lat: 47.3478, lon: 11.0716,
    region: "Mieminger Kette, Tirol", country: "AT", level: 3, type: "wandern",
    grade: "T3–T4", hm: 1600, time: "7–8 h", days: "1", season: "Juni – Okt.", drive: 6.5,
    tagline: "Steil, direkt, ehrlich – der beste Konditionstest für den Großglockner.",
    desc: "Vom Leutascher Tal fast 1600 Höhenmeter am Stück auf den Ostgipfel (2592 m). Keine Kletterei, aber steiles Geröll und Schrofen. Wer hier entspannt oben steht, ist konditionell bereit für Größeres. Zum Westgipfel geht es über einen Grat (T4).",
    routes: [
      { id: "ost", name: "Ostgipfel von Moos", grade: "T3", hm: 1450, time: "6–7 h", text: "Moos (Leutasch) → Rauthhütte → steiler Rücken zum Ostgipfel (2592 m)." },
      { id: "west", name: "Überschreitung zum Westgipfel", grade: "T4", hm: 1600, time: "8 h", text: "Vom Ostgipfel über den Grat zum Westgipfel (2662 m). Ausgesetzt, Kraxelstellen I." },
    ],
    sleep: [
      { type: "camping", name: "Campingplätze in der Leutasch / Seefeld", note: "Basis für mehrere Touren" },
      { type: "unterkunft", name: "Pension in Leutasch", note: "Außerhalb Hochsaison günstig" },
    ],
    gear: ["basis"],
    warn: ["Kein Wasser unterwegs – 2–3 Liter mitnehmen.", "Südseite: in der Mittagshitze brutal."],
  },
  {
    id: "watzmann", name: "Watzmann-Hocheck", h: 2651, lat: 47.5549, lon: 12.9218,
    region: "Berchtesgadener Alpen", country: "DE", level: 3, type: "huette",
    grade: "T3", hm: 2050, time: "2 Tage", days: "2", season: "Juni – Sept.", drive: 7.5,
    tagline: "Übernachten im Watzmannhaus, Sonnenaufgang auf dem Hocheck.",
    desc: "Der berühmteste Berg Bayerns. Bis zum Hocheck ist es ein langer, aber guter Weg. Die komplette Watzmann-Überschreitung (T5, Kletterei II) ist ein späteres Ziel – das Hocheck ist der perfekte erste Schritt.",
    routes: [
      { id: "hocheck", name: "Über das Watzmannhaus", grade: "T3", hm: 2050, time: "2 Tage", text: "Wimbachbrücke → Mitterkaseralm → Watzmannhaus (1930 m) → Hocheck. Letzte 300 Hm steinig und mit Drahtseilen." },
      { id: "ueberschreitung", name: "Überschreitung (später)", grade: "T5 / II", hm: 2400, time: "2 Tage", text: "Hocheck → Mittelspitze → Südspitze → Wimbachgries. Sehr lang, ausgesetzt – erst nach Klettersteig-Erfahrung." },
    ],
    sleep: [
      { type: "huette", name: "Watzmannhaus", note: "Großes DAV-Haus, Hüttenschlafsack mitnehmen" },
      { type: "camping", name: "Campingplätze in Ramsau / Schönau", note: "Mehrere Plätze um Berchtesgaden" },
    ],
    gear: ["basis", "huette"],
    warn: ["Nationalpark: Zelten und Biwakieren verboten."],
  },
  {
    id: "birkkarspitze", name: "Birkkarspitze", h: 2749, lat: 47.4113, lon: 11.4373,
    region: "Karwendel", country: "AT", level: 3, type: "huette",
    grade: "T3–T4", hm: 1800, time: "2 Tage", days: "2", season: "Juli – Sept.", drive: 6.5,
    tagline: "Der höchste Karwendel-Gipfel – wild, einsam, mit Bike-Zustieg.",
    desc: "Von Scharnitz rund 17 km ins Karwendeltal zum Karwendelhaus – zu Fuß oder mit dem Mountainbike. Am nächsten Morgen durchs Schlauchkar auf den Gipfel. Echte Wildnis, wenig los.",
    routes: [
      { id: "schlauchkar", name: "Durchs Schlauchkar", grade: "T3–T4", hm: 1800, time: "2 Tage", text: "Scharnitz → Karwendelhaus (1771 m) → Schlauchkar → Birkkarhütte (Notunterkunft) → Gipfel. Oben leichte Kraxelei (I)." },
      { id: "bike", name: "Mit Bike & Hike", grade: "T3–T4", hm: 1800, time: "1 langer Tag", text: "Mit dem Rad zum Karwendelhaus, dann zu Fuß. Spart zwei Stunden Talhatscher." },
    ],
    sleep: [
      { type: "huette", name: "Karwendelhaus", note: "Schöne große Hütte, im Sommer reservieren" },
      { type: "camping", name: "Campingplätze in Scharnitz / Seefeld", note: "Günstig, guter Startpunkt" },
    ],
    gear: ["basis", "huette"],
    warn: ["Im Frühsommer Altschnee im Schlauchkar – dann Grödel/Steigeisen."],
  },
  {
    id: "schesaplana", name: "Schesaplana", h: 2964, lat: 47.0545, lon: 9.7096,
    region: "Rätikon, Vorarlberg", country: "AT/CH", level: 3, type: "huette",
    grade: "T3", hm: 1600, time: "2 Tage", days: "2", season: "Juli – Sept.", drive: 6.5,
    tagline: "Knapp 3000 m, türkiser Lünersee und Blick bis zur Bernina.",
    desc: "Von Brand mit der Bahn oder zu Fuß zum Lünersee, Übernachtung auf der Totalphütte, dann über Geröll und Platten zum Gipfel. Höchster Gipfel des Rätikon und einer der lohnendsten Fast-Dreitausender.",
    routes: [
      { id: "totalp", name: "Lünersee – Totalphütte", grade: "T3", hm: 1000, time: "2 Tage", text: "Lünerseebahn → Totalphütte (2385 m) → Gipfel → zurück. Mit Bahn wenig Höhenmeter." },
      { id: "strausweg", name: "Von Brand über den Straußweg", grade: "T3", hm: 1600, time: "2 Tage", text: "Brand → Oberzalimhütte → Straußweg (Drahtseile) → Mannheimer Hütte → Gipfel. Sportlicher." },
    ],
    sleep: [
      { type: "huette", name: "Totalphütte / Mannheimer Hütte", note: "Mit DAV-Ausweis günstig" },
      { type: "camping", name: "Camping im Brandnertal", note: "Gute Basis" },
    ],
    gear: ["basis", "huette"],
    warn: ["Österreich: Vignette für die Autobahn."],
  },
  {
    id: "hochkoenig", name: "Hochkönig", h: 2941, lat: 47.4207, lon: 13.0632,
    region: "Berchtesgadener Alpen, Salzburg", country: "AT", level: 3, type: "huette",
    grade: "T3–T4", hm: 1450, time: "2 Tage", days: "2", season: "Juli – Sept.", drive: 7.5,
    tagline: "Schlafen auf dem Gipfel im Matrashaus – Sonnenaufgang über den Hohen Tauern.",
    desc: "Vom Arthurhaus über die Mitterfeldalm und die Torsäule, dann über die Übergossene Alm (Firnfeld, ehemaliger Gletscher) zum Gipfel. Oben steht das Matrashaus – eine der spektakulärsten Übernachtungen der Ostalpen.",
    routes: [
      { id: "arthurhaus", name: "Vom Arthurhaus", grade: "T3–T4", hm: 1450, time: "2 Tage", text: "Arthurhaus → Mitterfeldalm → Torsäule → Ochsenkar → Übergossene Alm → Matrashaus. Drahtseile im Ochsenkar." },
      { id: "koenigsjodler", name: "Königsjodler (später)", grade: "KS D", hm: 1800, time: "10 h", text: "Einer der längsten Klettersteige Österreichs. Erst mit viel Erfahrung." },
    ],
    sleep: [
      { type: "huette", name: "Matrashaus (Gipfel)", note: "Unbedingt reservieren" },
      { type: "camping", name: "Camping in Maria Alm / Mühlbach", note: "Günstige Basis" },
    ],
    gear: ["basis", "huette"],
    warn: ["Übergossene Alm: Firnfeld, im Frühsommer Grödel einpacken.", "Bei Nebel Orientierung auf dem Plateau schwierig."],
  },
  {
    id: "alpspitze", name: "Alpspitze", h: 2628, lat: 47.4225, lon: 11.0433,
    region: "Wetterstein", country: "DE", level: 3, type: "klettersteig",
    grade: "KS B", hm: 600, time: "5–6 h", days: "1", season: "Juli – Sept.", drive: 6,
    tagline: "Euer erster richtiger Klettersteig – kurz, sicher und mit Wow-Faktor.",
    desc: "Mit der Alpspitzbahn zum Osterfelderkopf, dann über die Alpspitz-Ferrata (B) in 2–3 Stunden zum Gipfel. Durchgehend gesichert, nie extrem schwer – der Klassiker für den Klettersteig-Einstieg. Runter über den Nordwandsteig.",
    routes: [
      { id: "ferrata", name: "Alpspitz-Ferrata", grade: "KS B", hm: 600, time: "5 h", text: "Osterfelderkopf → Ferrata → Gipfel → Abstieg über Oberkar/Nordwandsteig. Helm und Set Pflicht." },
      { id: "fuss", name: "Ohne Bahn ab Garmisch", grade: "KS B", hm: 1900, time: "9–10 h", text: "Zu Fuß über die Kreuzalm zum Osterfelderkopf, dann Ferrata. Spart Geld, kostet Kraft." },
    ],
    sleep: [
      { type: "auto", name: "Parkplatz Alpspitzbahn", note: "Wie bei der Zugspitze" },
      { type: "camping", name: "Campingplätze in Garmisch / Grainau", note: "Mit Zugspitze kombinierbar" },
    ],
    gear: ["basis", "klettersteig"],
    warn: ["Klettersteig-Set, Helm, Gurt: am besten leihen.", "Vorher einmal im Mittelgebirge üben (siehe Training)."],
  },
  {
    id: "ellmauer-halt", name: "Ellmauer Halt", h: 2344, lat: 47.5617, lon: 12.3023,
    region: "Wilder Kaiser", country: "AT", level: 3, type: "klettersteig",
    grade: "KS A/B", hm: 1500, time: "7–8 h", days: "1–2", season: "Juni – Sept.", drive: 7,
    tagline: "Höchster Gipfel im Wilden Kaiser – über den gesicherten Gamsängersteig.",
    desc: "Von der Wochenbrunner Alm zur Gruttenhütte, dann über den Gamsängersteig: Drahtseile, Leitern und Klammern durch steilen Kalkfels. Leichter als ein „richtiger“ Klettersteig, aber Helm ist Pflicht wegen Steinschlag.",
    routes: [
      { id: "gamsaenger", name: "Gamsängersteig", grade: "KS A/B", hm: 1500, time: "7–8 h", text: "Wochenbrunner Alm → Gruttenhütte → Jägerwandtreppe → Gamsängersteig → Babenstuber Hütte → Gipfel." },
    ],
    sleep: [
      { type: "huette", name: "Gruttenhütte", note: "Schöne Terrasse, guter Start am Morgen" },
      { type: "camping", name: "Campingplätze um Ellmau / St. Johann", note: "Viel Auswahl" },
    ],
    gear: ["basis", "huette", "klettersteig"],
    warn: ["Steinschlag durch Vorausgehende – Helm!"],
  },
  {
    id: "stubai", name: "Stubaier Höhenweg", h: 3277, lat: 47.0435, lon: 11.2905,
    region: "Stubaier Alpen, Tirol", country: "AT", level: 3, type: "mehrtage",
    grade: "T3–T4", hm: 7000, time: "6–8 Tage", days: "6–8", season: "Juli – Mitte Sept.", drive: 7.5,
    tagline: "Eine Woche von Hütte zu Hütte – die große Runde für den Sommerurlaub.",
    desc: "Acht Hütten, eine Runde: Starkenburger, Franz-Senn, Neue Regensburger, Dresdner, Sulzenau, Nürnberger, Bremer, Innsbrucker Hütte. Jeden Tag 5–7 Stunden, einige Passagen mit Drahtseil. Optionaler Gipfel: Habicht (3277 m). Etappen lassen sich kürzen.",
    routes: [
      { id: "komplett", name: "Komplette Runde", grade: "T3–T4", hm: 7000, time: "8 Tage", text: "Neustift → Starkenburger Hütte → … → Innsbrucker Hütte → Neustift. Jede Etappe einzeln reservieren." },
      { id: "kurz", name: "Kurzvariante (4 Tage)", grade: "T3", hm: 3500, time: "4 Tage", text: "Franz-Senn → Neue Regensburger → Dresdner → Sulzenau Hütte. Ein- und Ausstieg mit dem Bus." },
      { id: "habicht", name: "+ Habicht", grade: "T4 / I", hm: 1200, time: "+7 h", text: "Von der Innsbrucker Hütte auf den Habicht (3277 m), oben Firn – Grödel." },
    ],
    sleep: [
      { type: "huette", name: "8 Alpenvereinshütten", note: "Mit DAV-Mitgliedschaft spart ihr hier richtig Geld" },
      { type: "camping", name: "Camping in Neustift", note: "Nacht vor dem Start" },
    ],
    gear: ["basis", "huette"],
    warn: ["Rucksack leicht halten: max. 9–10 kg.", "Hütten im Juli/August Wochen vorher reservieren."],
  },
  {
    id: "dachstein", name: "Hoher Dachstein", h: 2995, lat: 47.4753, lon: 13.6061,
    region: "Dachsteingebirge", country: "AT", level: 4, type: "gletscher",
    grade: "KS A/B + Gletscher", hm: 600, time: "2 Tage", days: "2", season: "Juli – Sept.", drive: 8,
    tagline: "Erstkontakt mit Gletscher und Fels – mit der Bahn bis fast nach oben.",
    desc: "Mit der Dachstein-Gletscherbahn auf 2700 m, über den Hallstätter Gletscher (meist gespurt) zur Randkluft, dann über den Schulteranstieg / Randkluftsteig (KS A/B) zum Gipfel. Kurz, aber alles dabei: Gletscher, Steigeisen, Klettersteig.",
    routes: [
      { id: "schulter", name: "Schulteranstieg ab Bergstation", grade: "KS A/B + Gl.", hm: 600, time: "5 h", text: "Bergstation → Hallstätter Gletscher → Randkluft → Schulter → Gipfel. Steigeisen + Gurt + Set." },
      { id: "seethaler", name: "Mit Nacht auf der Seethalerhütte", grade: "KS A/B + Gl.", hm: 600, time: "2 Tage", text: "Nachmittags zur Seethalerhütte (2740 m), früh morgens zum Gipfel vor den Massen." },
    ],
    sleep: [
      { type: "huette", name: "Seethalerhütte (Dachsteinwarte)", note: "Moderne Hütte direkt am Gletscher" },
      { type: "camping", name: "Camping in Ramsau am Dachstein", note: "Talort der Gletscherbahn" },
    ],
    gear: ["basis", "huette", "klettersteig", "gletscher"],
    warn: ["Gletscher: Spaltengefahr – nur mit Seil und Wissen oder geführt.", "Gletscherbahn kostet ca. 45–50 € (Berg- und Talfahrt)."],
  },
  {
    id: "grossvenediger", name: "Großvenediger", h: 3657, lat: 47.1093, lon: 12.3459,
    region: "Hohe Tauern", country: "AT", level: 4, type: "gletscher",
    grade: "WS", hm: 1900, time: "2–3 Tage", days: "2–3", season: "Ende Juni – Sept.", drive: 8.5,
    tagline: "Die „weltalte Majestät“ – der klassische erste große Gletscherberg.",
    desc: "Lange Gletscherwanderung, technisch nicht schwer, aber Seilschaft Pflicht. Über die Neue Prager Hütte oder von Süden übers Defreggerhaus. Ideal als Generalprobe für den Großglockner – am besten im Rahmen eines Hochtourenkurses oder mit Bergführer.",
    routes: [
      { id: "prager", name: "Von Innergschlöß über die Neue Prager Hütte", grade: "WS", hm: 2000, time: "2–3 Tage", text: "Matreier Tauernhaus → Innergschlöß → Neue Prager Hütte (2796 m) → Schlatenkees → Gipfel." },
      { id: "defregger", name: "Von Süden übers Defreggerhaus", grade: "WS", hm: 2200, time: "2–3 Tage", text: "Hinterbichl → Johannishütte → Defreggerhaus (2963 m) → Rainerhorn-Seite → Gipfel." },
    ],
    sleep: [
      { type: "huette", name: "Neue Prager Hütte / Defreggerhaus", note: "Hochtourenstützpunkte" },
      { type: "camping", name: "Camping in Matrei in Osttirol", note: "Günstige Basis" },
    ],
    gear: ["basis", "huette", "gletscher"],
    warn: ["Nur in Seilschaft mit Spaltenbergungs-Wissen.", "Tipp: DAV-Hochtourenkurs (Grundkurs) hier machen."],
  },
  {
    id: "wildspitze", name: "Wildspitze", h: 3768, lat: 46.8853, lon: 10.8673,
    region: "Ötztaler Alpen", country: "AT", level: 4, type: "gletscher",
    grade: "WS", hm: 1900, time: "2 Tage", days: "2", season: "Juli – Sept.", drive: 8,
    tagline: "Höchster Berg Tirols – zweithöchster Österreichs.",
    desc: "Von Vent zur Breslauer Hütte, am nächsten Morgen über Mitterkarjoch und Rofenkarferner zum Gipfel. Oben ein kurzer Firngrat. Höher als der Großglockner, aber technisch leichter – perfekter Zwischenschritt.",
    routes: [
      { id: "breslauer", name: "Von Vent über die Breslauer Hütte", grade: "WS", hm: 1900, time: "2 Tage", text: "Vent → Breslauer Hütte (2844 m) → Mitterkarjoch → Rofenkarferner → Südgipfel." },
      { id: "pitztal", name: "Vom Pitztaler Gletscher", grade: "WS", hm: 900, time: "1–2 Tage", text: "Pitztaler Gletscherbahn → Mittelbergjoch → Gipfel. Kürzer, aber Bahn kostet." },
    ],
    sleep: [
      { type: "huette", name: "Breslauer Hütte / Taschachhaus", note: "Klassische Hochtourenhütten" },
      { type: "camping", name: "Camping im Ötztal (Sölden, Längenfeld)", note: "Mehrere Plätze" },
    ],
    gear: ["basis", "huette", "gletscher"],
    warn: ["Gletscher mit Spalten – Seilschaft.", "Höhe 3768 m: vorher eine Nacht auf ~2800 m schlafen."],
  },
  {
    id: "allalinhorn", name: "Allalinhorn", h: 4027, lat: 46.0465, lon: 7.8949,
    region: "Walliser Alpen, Saas-Fee", country: "CH", level: 4, type: "gletscher",
    grade: "WS-", hm: 600, time: "5–6 h", days: "1–2", season: "Juli – Sept.", drive: 8,
    tagline: "Einer der leichtesten Viertausender – mit der Metro Alpin fast bis oben.",
    desc: "Mit der Metro Alpin auf 3456 m (Mittelallalin), dann in 2–3 Stunden über den Gletscher zum Feejoch und zum Gipfel. Kurz, aber die Höhe spürt man. Mit Bergführer ein realistischer erster 4000er.",
    routes: [
      { id: "normal", name: "Normalweg ab Mittelallalin", grade: "WS-", hm: 600, time: "5 h", text: "Metro Alpin → Feejoch → Gipfelaufbau → zurück. Oft gespurt, Seil Pflicht." },
      { id: "britannia", name: "Über die Britanniahütte", grade: "WS", hm: 1000, time: "2 Tage", text: "Nacht auf der Britanniahütte (3030 m) zur Akklimatisierung, dann über den Hohlaubgrat (Firngrat) zum Gipfel." },
    ],
    sleep: [
      { type: "huette", name: "Britanniahütte (SAC)", note: "Gute Akklimatisierung" },
      { type: "camping", name: "Campingplätze in Saas-Grund", note: "Mehrere günstige Plätze" },
      { type: "zelt", name: "Schweiz: oberhalb der Baumgrenze", note: "Prinzipiell möglich, Gemeinde-Regeln prüfen" },
    ],
    gear: ["basis", "gletscher", "viertausender"],
    warn: ["Höhenkrankheit: Kopfschmerz + Übelkeit = absteigen.", "Bergbahnen in Saas-Fee teuer."],
  },
  {
    id: "breithorn", name: "Breithorn", h: 4164, lat: 45.9411, lon: 7.7471,
    region: "Walliser Alpen, Zermatt", country: "CH/IT", level: 4, type: "gletscher",
    grade: "WS-", hm: 400, time: "4–5 h", days: "1–2", season: "Juli – Sept.", drive: 8,
    tagline: "Der „einfachste“ Viertausender der Alpen – mit Matterhorn-Blick.",
    desc: "Von der Bergstation Klein Matterhorn (3883 m) in 2–3 Stunden über das Breithornplateau zum Westgipfel. Technisch leicht, aber 4000 m Höhe ohne Akklimatisierung sind hart. Eine Nacht vorher auf einer Hütte schlafen macht den Unterschied.",
    routes: [
      { id: "normal", name: "Normalweg ab Klein Matterhorn", grade: "WS-", hm: 400, time: "4–5 h", text: "Matterhorn Glacier Paradise → Breithornplateau → Südwestflanke (Firn ~35°) → Westgipfel." },
      { id: "akklima", name: "Mit Akklimatisierungsnacht", grade: "WS-", hm: 400, time: "2 Tage", text: "Tag 1: Hörnlihütte-Wanderung oder Rif. Guide del Cervino (3480 m). Tag 2: Gipfel." },
    ],
    sleep: [
      { type: "huette", name: "Rif. Guide del Cervino / Gandegghütte", note: "Höher schlafen = besser akklimatisiert" },
      { type: "camping", name: "Camping in Täsch / Randa", note: "Zermatt ist autofrei: Auto in Täsch parken" },
    ],
    gear: ["basis", "gletscher", "viertausender"],
    warn: ["Bergbahn Zermatt – Klein Matterhorn sehr teuer.", "Bei Nebel auf dem Plateau leicht verlaufen."],
  },
  {
    id: "grossglockner", name: "Großglockner", h: 3798, lat: 47.0742, lon: 12.6947,
    region: "Hohe Tauern", country: "AT", level: 5, type: "gletscher",
    grade: "ZS-", hm: 1900, time: "2–3 Tage", days: "2–3", season: "Juli – Sept.", drive: 9,
    tagline: "Das Endziel. Österreichs Höchster – Gletscher, Firnrinne und Fels bis II.",
    desc: "Vom Lucknerhaus über die Stüdlhütte, übers Ködnitzkees zur Erzherzog-Johann-Hütte (3454 m), dann durchs steile Glocknerleitl, über den Kleinglockner und die ausgesetzte Obere Glocknerscharte zum Gipfelkreuz. Mit Bergführer, nach Hochtouren-Erfahrung (Venediger oder Wildspitze).",
    routes: [
      { id: "stuedlhuette", name: "Normalweg über Adlersruhe", grade: "ZS-", hm: 1900, time: "2–3 Tage", text: "Lucknerhaus (1918 m) → Stüdlhütte → Ködnitzkees → Erzherzog-Johann-Hütte → Glocknerleitl → Kleinglockner → Obere Glocknerscharte → Gipfel." },
      { id: "stuedlgrat", name: "Stüdlgrat (Zukunft)", grade: "ZS / III", hm: 1900, time: "2 Tage", text: "Der schönste Grat auf den Glockner – reine Felskletterei. Ein Ziel für viel, viel später." },
    ],
    sleep: [
      { type: "huette", name: "Stüdlhütte / Erzherzog-Johann-Hütte", note: "Adlersruhe ist Österreichs höchste Hütte" },
      { type: "camping", name: "Camping in Kals am Großglockner", note: "Basislager im Tal" },
    ],
    gear: ["basis", "huette", "gletscher", "viertausender"],
    warn: ["Bergführer dringend empfohlen (ca. 600–800 € pro Führer, max. 1–2 Personen).", "Stau am Gipfelgrat an schönen Wochenenden – unter der Woche gehen."],
    goal: true,
  },
];

// ---------------------------------------------------------------------------------------------
// Ausrüstung. have = habt ihr laut Lasse schon. price = grober Preis günstig gekauft.
// ---------------------------------------------------------------------------------------------
export const GEAR = {
  basis: {
    name: "Basis – jede Tour", icon: "pack",
    text: "Das hat jeder immer dabei, egal ob Tagestour oder Woche.",
    items: [
      { name: "Bergschuhe (Salomon)", have: true, note: "Für Gletscher reichen sie nicht – siehe unten" },
      { name: "Rucksack 38 l + Regenhülle", have: true, note: "Reicht für Hütten. Für Zelt eher 50–60 l oder Gepäck aufteilen" },
      { name: "Wanderstöcke", have: true },
      { name: "Regenjacke", have: true },
      { name: "Stirnlampe + Ersatzakku", have: true },
      { name: "Funktionsshirt (kein Baumwolle!)", price: 10 },
      { name: "Fleece oder dünne Daunenjacke", price: 30, note: "Oben ist es auch im August kalt" },
      { name: "Wanderhose (lange)", price: 25 },
      { name: "Mütze + dünne Handschuhe", price: 10 },
      { name: "Sonnenbrille Kategorie 3", price: 15 },
      { name: "Sonnencreme LSF 50 + Lippenschutz", price: 8 },
      { name: "Trinkflasche / Trinkblase 2 l", price: 10 },
      { name: "Erste-Hilfe-Set + Rettungsdecke", price: 15, shared: true },
      { name: "Blasenpflaster", price: 5 },
      { name: "Powerbank", price: 15 },
      { name: "Handy mit Offline-Karten", have: true, note: "z. B. App von alpenvereinaktiv oder OpenStreetMap-App" },
      { name: "Ausweis, Bargeld, Versicherungskarte", have: true },
      { name: "Snacks + Brotzeit", price: 10 },
    ],
  },
  huette: {
    name: "Hüttenübernachtung", icon: "hut",
    text: "Für jede Nacht im Matratzenlager.",
    items: [
      { name: "Hüttenschlafsack (Pflicht!)", price: 15, note: "Baumwolle oder Seide, Decathlon ca. 10–20 €" },
      { name: "Ohrstöpsel", price: 3, note: "Lager = Schnarchkonzert" },
      { name: "Hüttenschuhe / leichte Schlappen", price: 5 },
      { name: "Kleines Handtuch (Mikrofaser)", price: 8 },
      { name: "Wechselshirt + Socken", price: 0 },
      { name: "Zahnbürste, Mini-Seife", price: 3 },
      { name: "DAV-Ausweis", price: 0, note: "Spart pro Nacht oft 10–15 €" },
    ],
  },
  zelt: {
    name: "Zelt & Camping", icon: "tent",
    text: "Für Campingplatz oder legale Zeltplätze. Gemeinsame Sachen teilt ihr auf.",
    items: [
      { name: "Schlafsack (Komfort 0 °C)", have: true, note: "Passt für Juli/August bis ca. 2000 m" },
      { name: "Isomatte", have: true },
      { name: "Zelt 2–3 Personen (leicht)", price: 80, shared: true, note: "Decathlon MT500/MT900 o. ä., gebraucht oft die Hälfte" },
      { name: "Gaskocher + Kartusche", price: 25, shared: true },
      { name: "Topf-Set + Löffel", price: 15, shared: true },
      { name: "Feuerzeug", price: 1, shared: true },
      { name: "Wasserfilter oder Tabletten", price: 20, shared: true },
      { name: "Müllbeutel (alles wieder mitnehmen)", price: 1 },
      { name: "Kopfkissen aufblasbar", price: 10 },
    ],
  },
  auto: {
    name: "Im Auto schlafen", icon: "car",
    text: "Günstigste Variante – so habt ihr die Zugspitze gemacht.",
    items: [
      { name: "Isomatte + Schlafsack", have: true },
      { name: "Sonnenschutz / Abdeckung für Scheiben", price: 15, note: "Gegen Licht und neugierige Blicke" },
      { name: "Wecker + 4 Uhr Motivation", have: true },
      { name: "Wasserkanister 5 l", price: 8, shared: true },
      { name: "Campingkocher für Kaffee", price: 25, shared: true },
    ],
  },
  klettersteig: {
    name: "Klettersteig", icon: "carabiner",
    text: "Am besten leihen (DAV-Sektion oder Sportgeschäft vor Ort, ca. 10–20 € pro Tag).",
    items: [
      { name: "Klettersteigset (mit Bandfalldämpfer)", price: 70, rent: true, note: "Nur aktuelle Normen (EN 958:2017)" },
      { name: "Klettergurt", price: 45, rent: true, note: "Euer Boulder-Wissen hilft beim Klettern, das Set ist Pflicht" },
      { name: "Kletterhelm", price: 40, rent: true },
      { name: "Klettersteighandschuhe", price: 15 },
    ],
  },
  gletscher: {
    name: "Gletscher / Hochtour", icon: "ice",
    text: "Teuer – zuerst leihen. Wissen ist wichtiger als Material: Kurs oder Bergführer.",
    items: [
      { name: "Steigeisenfeste Bergschuhe (Kat. B/C)", price: 180, rent: true, note: "Eure Salomon-Schuhe sind dafür meist zu weich" },
      { name: "Steigeisen (passend zum Schuh)", price: 90, rent: true },
      { name: "Eispickel", price: 50, rent: true },
      { name: "Hochtourengurt", price: 50, rent: true },
      { name: "Seil 30–40 m (Einfachseil, dünn)", price: 120, rent: true, shared: true },
      { name: "Schraubkarabiner, Prusik, Bandschlinge", price: 40, rent: true },
      { name: "Gletscherbrille (Kat. 4)", price: 30 },
      { name: "Warme Handschuhe", price: 25 },
      { name: "Gamaschen", price: 15 },
    ],
  },
  viertausender: {
    name: "Viertausender-Extras", icon: "summit",
    text: "Zusätzlich zur Gletscherausrüstung.",
    items: [
      { name: "Daunenjacke", price: 60, note: "Am Gipfel –10 °C bei Wind sind normal" },
      { name: "Hardshellhose", price: 50 },
      { name: "Thermoskanne", price: 15 },
      { name: "Bergführer buchen", price: 0, note: "Für das erste Mal: dringend empfohlen" },
    ],
  },
};

// Tipps zum Sparen
export const SAVE = [
  { title: "Leihen statt kaufen", text: "Klettersteig- und Gletscherausrüstung leiht ihr bei der DAV-Sektion für wenig Geld. Kaufen lohnt erst, wenn ihr es öfter braucht." },
  { title: "Decathlon & Kleinanzeigen", text: "Hüttenschlafsack, Fleece, Funktionsshirts: Decathlon reicht völlig. Zelte und Steigeisen gibt es gebraucht oft für die Hälfte." },
  { title: "Gemeinsame Sachen teilen", text: "Zelt, Kocher, Seil, Erste Hilfe: einmal für die Crew reicht. Im Tourenplan seht ihr, wer was trägt." },
  { title: "Fahrgemeinschaft", text: "Drei Leute, ein Auto: Sprit und Vignette durch drei. Freitagabend los, nachts fahren, im Auto schlafen." },
  { title: "DAV-Mitgliedschaft", text: "Rechnet sich ab ca. 4–5 Hüttennächten im Jahr – plus Versicherung für Bergung." },
];

// ---------------------------------------------------------------------------------------------
// Training in der Nähe (ohne Kurse, auf eigene Faust)
// ---------------------------------------------------------------------------------------------
export const TRAINING = [
  { id: "siebengebirge", name: "Siebengebirge-Gipfeltour", lat: 50.676, lon: 7.214, km: 20, hm: 900, time: "6 h", drive: "20 min",
    text: "Drachenfels, Wolkenburg, Lohrberg, Ölberg, Löwenburg an einem Tag. Mit vollem Rucksack (8–10 kg) das beste Hütten-Training vor der Haustür.", tag: "Kondition" },
  { id: "rheinsteig", name: "Rheinsteig: Bonn – Königswinter – Bad Honnef", lat: 50.69, lon: 7.19, km: 25, hm: 1000, time: "7–8 h", drive: "20 min",
    text: "Lange Etappe mit vielen Auf und Abs. Ideal als Probe für einen 10-Stunden-Tag wie im Reintal.", tag: "Ausdauer" },
  { id: "ahrsteig", name: "Rotweinwanderweg + Ahrsteig", lat: 50.53, lon: 7.08, km: 18, hm: 800, time: "6 h", drive: "40 min",
    text: "Steile Weinberge, felsige Abschnitte, Leitern. Sehr alpin für die Eifel – Trittsicherheit üben.", tag: "Trittsicherheit" },
  { id: "eifelsteig", name: "Eifelsteig bei Gerolstein", lat: 50.22, lon: 6.66, km: 22, hm: 700, time: "6 h", drive: "1 h 20",
    text: "Lange, abwechslungsreiche Etappe – gut für ein Zelt- oder Packtest-Wochenende auf dem Campingplatz.", tag: "Mehrtägig testen" },
  { id: "boppard", name: "Mittelrhein-Klettersteig Boppard", lat: 50.236, lon: 7.583, km: 7, hm: 450, time: "3–4 h", drive: "1 h 15",
    text: "Euer erster Klettersteig: Drahtseile, Leitern, Klammern hoch über dem Rhein (A/B, Varianten bis C). Set + Helm + Gurt leihen – perfekter Test vor der Alpspitze.", tag: "Klettersteig" },
  { id: "rothaarsteig", name: "Rothaarsteig am Kahlen Asten", lat: 51.18, lon: 8.49, km: 24, hm: 750, time: "7 h", drive: "1 h 30",
    text: "Höchster Punkt im Sauerland. Gut für ein Wochenende mit Zelt auf dem Campingplatz und zwei langen Tagen hintereinander.", tag: "2 Tage am Stück" },
  { id: "treppen", name: "Treppen & Stufen-Intervalle", lat: 50.68, lon: 7.18, km: 5, hm: 600, time: "1 h", drive: "vor Ort",
    text: "Unter der Woche: Drachenfels-Aufstieg mehrmals hintereinander oder Treppenhaus mit Rucksack. 3× pro Woche 45 min reicht.", tag: "Unter der Woche" },
  { id: "halle", name: "Boulderhalle", lat: 50.73, lon: 7.1, km: 0, hm: 0, time: "1–2 h", drive: "nah",
    text: "Kraft in Unterarmen und Rumpf hilft am Klettersteig. Weiter bouldern – und einmal Toprope-Sichern zeigen lassen.", tag: "Kraft" },
];

// Fahrplan bis zum Großglockner
export const ROADMAP = [
  { step: 1, title: "Kondition & Eingehen", text: "Siebengebirge mit Rucksack, Herzogstand, Säuling. Ziel: 1500 Hm ohne Probleme.", peaks: ["herzogstand", "saeuling"] },
  { step: 2, title: "Hüttenleben & Höhe", text: "Zwei-Tages-Touren mit Hüttennacht: Säntis, Watzmann-Hocheck, Piz Boè (erster 3000er).", peaks: ["saentis", "watzmann", "piz-boe"] },
  { step: 3, title: "Klettersteig lernen", text: "Boppard testen, dann Alpspitze und Ellmauer Halt. Ziel: sicher mit Set und Helm.", peaks: ["alpspitze", "ellmauer-halt"] },
  { step: 4, title: "Gletscher-Basics", text: "Hochtourenkurs (DAV) oder geführt: Dachstein, Großvenediger oder Wildspitze.", peaks: ["dachstein", "grossvenediger", "wildspitze"] },
  { step: 5, title: "Großglockner", text: "Mit Bergführer, nach Akklimatisierung. Danach: Breithorn oder Allalinhorn als erster 4000er.", peaks: ["grossglockner", "breithorn"] },
];

// ---------------------------------------------------------------------------------------------
// Wissen
// ---------------------------------------------------------------------------------------------
export const KNOW = [
  {
    id: "dav", icon: "shield", title: "Alpenverein: lohnt sich für euch",
    text: "Ihr seid (noch) nicht im Alpenverein – unsere klare Empfehlung: eintreten. Das spart Geld und kann im Ernstfall sehr viel Geld sparen.",
    points: [
      "Versicherung: Such-, Bergungs- und Rettungskosten (auch Hubschrauber) weltweit beim Bergsteigen – ohne kann eine Bergung schnell mehrere tausend Euro kosten.",
      "Hütten: Mitglieder zahlen auf Alpenvereinshütten deutlich weniger für die Übernachtung (oft die Hälfte) und haben Vorrang.",
      "Leihen: Klettersteigsets, Helme, Steigeisen, Pickel günstig bei der Sektion.",
      "Kurse & Touren: Hochtourenkurs für den Glockner, Klettersteigkurs, gemeinsame Touren.",
      "In der Nähe: Sektionen Siegburg, Bonn oder Köln. Beitrag je nach Alter grob 60–110 € im Jahr.",
    ],
  },
  {
    id: "skalen", icon: "chart", title: "Schwierigkeits-Skalen",
    text: "So lest ihr die Angaben bei Touren.",
    points: [
      "T1–T6 (Wandern): T1 Wanderweg · T2 Bergweg · T3 anspruchsvoller Bergweg, Hände ab und zu · T4 Alpinwandern, ausgesetzt · T5–T6 schwieriges Alpinwandern, Kletterei.",
      "Klettersteig A–E: A leicht (Seil zum Festhalten) · B mittel (steiler, Leitern) · C schwierig (Kraft) · D/E sehr schwierig, überhängend.",
      "Hochtouren L–S: L leicht · WS wenig schwierig (Großvenediger) · ZS ziemlich schwierig (Großglockner) · S schwierig.",
      "Kletterei (UIAA): I–II = leichte Kletterstellen, wie am Glockner-Gipfelgrat. Euer Bouldern hilft hier.",
    ],
  },
  {
    id: "notfall", icon: "alert", title: "Notfall",
    text: "Nummern ins Handy speichern, bevor ihr losgeht.",
    points: [
      "Europaweit: 112 (funktioniert auch ohne SIM und in fremden Netzen).",
      "Österreich Bergrettung: 140 · Schweiz Rega: 1414 · Italien: 112 / 118.",
      "Alpines Notsignal: 6× pro Minute ein Zeichen (Pfeife, Licht), 1 Minute Pause. Antwort: 3× pro Minute.",
      "Notfall-App: „SOS EU ALP“ (Tirol, Südtirol, Bayern) sendet den Standort direkt an die Leitstelle.",
      "Immer jemandem zu Hause Route und Rückkehrzeit sagen.",
    ],
  },
  {
    id: "wetter", icon: "cloud", title: "Wetter & Timing",
    text: "In den Alpen entscheidet das Wetter, nicht der Plan.",
    points: [
      "Sommer-Gewitter kommen meist ab Mittag. Deshalb: früh starten (4–6 Uhr), mittags wieder unten oder auf der Hütte.",
      "Gute Quellen: Bergwetter der Alpenvereine, ZAMG/GeoSphere (AT), MeteoSchweiz (CH), meteoblue für den Gipfelpunkt.",
      "Pro 100 Hm wird es ca. 0,6–1 °C kälter. 25 °C im Tal = um 5 °C auf 3000 m, mit Wind gefühlt unter null.",
      "Schnee: Bis Mitte Juli liegen oberhalb von 2500 m oft noch Altschneefelder – Grödel helfen.",
    ],
  },
  {
    id: "hoehe", icon: "lungs", title: "Höhe",
    text: "Auf der Zugspitze hattet ihr keine Probleme – ab 3500 m wird es aber ernster.",
    points: [
      "Ab ca. 2500 m: langsam gehen, viel trinken, auf Kopfschmerzen achten.",
      "„Hoch steigen, tief schlafen“: vor einem 3800er eine Nacht auf 2800–3000 m.",
      "Warnzeichen: starke Kopfschmerzen, Übelkeit, Schwindel, Atemnot in Ruhe → sofort absteigen.",
    ],
  },
  {
    id: "zelten", icon: "tent", title: "Wildcampen & Zeltplätze",
    text: "Ihr wollt auch mal mit Zelt raus – so ist die Lage (vor Ort immer prüfen).",
    points: [
      "Deutschland: Wildcampen verboten. In Bayern ist ein Notbiwak geduldet, Zelt aufstellen nicht. Nationalpark Berchtesgaden: komplett verboten.",
      "Österreich: In fast allen Bundesländern verboten oder stark eingeschränkt, Bußgelder möglich. Ausnahme: Zeltplätze an einigen Hütten (vorher fragen).",
      "Schweiz: Oberhalb der Baumgrenze ist eine Nacht meist geduldet – nicht in Schutzgebieten, Wildruhezonen und Jagdbanngebieten. Gemeinderegeln beachten.",
      "Italien: Je nach Region. In Südtirol und den Dolomiten-Naturparks verboten, im Aostatal ist Biwakieren in großer Höhe teils erlaubt.",
      "Legal & schön: Campingplätze direkt an den Ausgangspunkten (bei jedem Gipfel verlinkt) – für Leute mit Zelt und Isomatte die beste Basis.",
      "Im Auto schlafen: In Deutschland „zur Wiederherstellung der Fahrtüchtigkeit“ meist ok, in Österreich vielerorts verboten. Schilder beachten.",
    ],
  },
  {
    id: "huetten", icon: "hut", title: "Hütten-Knigge",
    text: "Damit der erste Hüttenabend entspannt wird.",
    points: [
      "Reservieren (online oder per Mail). Wer nicht kommt: absagen!",
      "Hüttenschlafsack ist Pflicht, Bergschuhe bleiben im Schuhraum.",
      "Halbpension (Abendessen + Frühstück) ist meist das Günstigste.",
      "Bargeld mitnehmen – Kartenzahlung klappt nicht überall.",
      "Hüttenruhe ab 22 Uhr, Frühstück oft schon ab 5–6 Uhr.",
    ],
  },
  {
    id: "anfahrt", icon: "car", title: "Anfahrt & Kosten",
    text: "Von Hennef in die Alpen: 5,5 bis 10 Stunden.",
    points: [
      "Österreich: Autobahn-Vignette (digital, 1 Tag / 10 Tage / Jahr) und Mautstrecken (z. B. Brenner, Felbertauern).",
      "Schweiz: Autobahn-Vignette, gibt es nur fürs ganze Jahr (ca. 40 CHF).",
      "Italien: Autobahnmaut an Mautstellen, Mautstraßen in den Dolomiten.",
      "Trick: Freitagabend losfahren, nachts im Auto schlafen, Samstag früh starten – wie bei der Zugspitze.",
    ],
  },
];

export const peakById = (id) => PEAKS.find((p) => p.id === id);
