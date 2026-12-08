// Mountains – Gipfelliste, Tourenplanung und Ausrüstung für die Crew
import { PEAKS, LEVELS, TYPES, SLEEP, GEAR, SAVE, TRAINING, ROADMAP, KNOW, HOME, peakById } from "./data.js";
import { icon } from "./icons.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const view = $("#view");
const ON_SUB = location.hostname.startsWith("mountains.");
const MAIN = ON_SUB ? "https://deiterding-solutions.de" : "";
const TOUCH = matchMedia("(pointer: coarse)").matches;

let S = null;            // Zustand vom Server
let cleanup = [];        // Aufräumen beim Seitenwechsel (3D, Karten)

// ---------------------------------------------------------------------------------------------
// Helfer
// ---------------------------------------------------------------------------------------------
async function api(path, body) {
  const r = await fetch(`/api/mountains/${path}`, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {});
  const data = await r.json().catch(() => ({}));
  if (r.status === 401) { location.href = `${MAIN}/login?weiter=${encodeURIComponent(location.href)}`; throw new Error("Bitte anmelden."); }
  if (!r.ok) throw new Error(data.error || "Hat nicht geklappt.");
  return data;
}
async function reload() { S = await api("state"); }
let toastT;
function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("is-on");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("is-on"), 2600);
}
const fail = (e) => toast("⚠️ " + e.message);

const avatarSrc = (a) => !a ? "" : /^preset:[a-z0-9-]+$/.test(a) ? `/assets/avatars/${a.slice(7)}.svg` : /^data:image\/(png|jpeg|webp);base64,/.test(a) ? a : "";
const first = (p) => String(p?.displayName || p?.name || "?").split(" ")[0];
function av(p, cls = "") {
  const src = avatarSrc(p?.avatar);
  return `<span class="av ${cls}" title="${esc(first(p))}">${src ? `<img src="${esc(src)}" alt="">` : esc(first(p).charAt(0).toUpperCase())}</span>`;
}
const person = (id) => S.people.find((p) => p.id === id) || { id, displayName: "?" };
const lc = (lvl) => LEVELS[lvl].color;
const meter = (lvl) => `<span class="meter" style="--lc:${lc(lvl)}" title="Schwierigkeit ${lvl}/5: ${LEVELS[lvl].name}">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= lvl ? "on" : ""}"></span>`).join("")}</span>`;
const num = (n) => Number(n).toLocaleString("de-DE");
const MON = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const d = (s) => (s ? new Date(s + "T12:00:00") : null);
const fmtDate = (s) => (s ? d(s).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "");
function fmtRange(a, b) {
  if (!a) return "Termin noch offen";
  if (!b || a === b) return fmtDate(a);
  return `${d(a).toLocaleDateString("de-DE", { day: "numeric", month: "short" })} – ${fmtDate(b)}`;
}
const KIND = { tag: "Tagestour", wochenende: "Wochenende", lang: "Verlängertes Wochenende", woche: "Eine Woche" };
const NIGHTS = { tag: 0, wochenende: 1, lang: 2, woche: 6 };
const STATUS = { idee: "Idee", geplant: "Geplant", fix: "Steht fest", erledigt: "Erledigt" };
const RSVP = { dabei: "Bin dabei", vielleicht: "Vielleicht", nein: "Kann nicht" };

const summitsOf = (peak) => S.summits.filter((s) => s.peak === peak);
const wishesOf = (peak) => S.wishes.filter((w) => w.peak === peak);
const iDid = (peak) => S.summits.some((s) => s.peak === peak && s.user_id === S.me.id);
const iWant = (peak) => S.wishes.some((w) => w.peak === peak && w.user_id === S.me.id);
const crewDone = () => new Set(S.summits.map((s) => s.peak));

// Gezeichnete Bergsilhouette, immer gleich pro Gipfel
let svgId = 0;
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)), ((h >>>= 0) % 10000) / 10000);
}
function ridge(rand, n, rough, amp, peakAt, peakAmp, width) {
  const a = new Array(n).fill(0);
  let step = n - 1, scale = amp;
  a[0] = rand() * amp * 0.5; a[n - 1] = rand() * amp * 0.5;
  while (step > 1) {
    const half = step >> 1;
    for (let i = half; i < n; i += step) a[i] = (a[i - half] + a[Math.min(n - 1, i + half)]) / 2 + (rand() - 0.5) * scale;
    step = half; scale *= rough;
  }
  // spitzer Hauptgipfel statt runder Glocke
  return a.map((v, i) => v + peakAmp * Math.pow(Math.max(0, 1 - Math.abs(i - peakAt) / (width * 2.4)), 1.5));
}
function silhouette(p, { w = 400, h = 150 } = {}) {
  const id = `s${++svgId}`, rand = rng(p.id), n = 65;
  const peakAt = 24 + rand() * 16, k = Math.min(1, (p.h - 1500) / 2500);
  const main = ridge(rand, n, 0.68, 42, peakAt, 50 + k * 45, 6 + rand() * 4);
  const back = ridge(rand, n, 0.7, 50, n - peakAt, 28 + k * 28, 9);
  const pts = (arr, base) => arr.map((v, i) => `${((i / (n - 1)) * w).toFixed(1)},${(h - base - v).toFixed(1)}`).join(" ");
  const top = Math.max(...main);
  const snowY = h - 18 - top + 22 + (1 - k) * 40;
  const zig = Array.from({ length: 21 }, (_, i) => `${(i / 20) * w},${snowY + (i % 2 ? 7 : -4) + rand() * 6}`).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lc(p.level)}" stop-opacity=".55"/><stop offset=".55" stop-color="#25365e"/><stop offset="1" stop-color="#0d1730"/></linearGradient>
    <clipPath id="${id}c"><polygon points="0,${h} ${pts(main, 18)} ${w},${h}"/></clipPath></defs>
    <polygon points="0,${h} ${pts(back, 40)} ${w},${h}" fill="#1b2a4d" opacity=".75"/>
    <polygon points="0,${h} ${pts(main, 18)} ${w},${h}" fill="url(#${id}g)"/>
    ${p.h > 2550 ? `<polygon clip-path="url(#${id}c)" points="0,0 ${w},0 ${w},${snowY} ${zig.split(" ").reverse().join(" ")}" fill="#f2f6ff" opacity=".88"/>` : ""}
    <polyline points="${pts(main, 18)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/></svg>`;
}

function loadScript(src) {
  return new Promise((res, rej) => {
    if ($(`script[src="${src}"]`)) return res();
    const s = Object.assign(document.createElement("script"), { src, onload: res, onerror: () => rej(new Error("Laden fehlgeschlagen")) });
    document.head.appendChild(s);
  });
}

// ---------------------------------------------------------------------------------------------
// 3D und Karten
// ---------------------------------------------------------------------------------------------
async function mountTerrain(el, p, opts = {}) {
  el.innerHTML = `<div class="terrain__load"><span>Lade Höhendaten</span></div>`;
  try {
    const { createTerrain } = await import("./terrain.js");
    if (!el.isConnected) return null;
    const t = await createTerrain(el, { lat: p.lat, lon: p.lon, name: p.pin?.name || p.name, h: p.pin?.h || p.h, ...opts });
    if (!t) return null;
    if (!el.isConnected) { t.dispose(); return null; }
    cleanup.push(() => t.dispose());
    return t;
  } catch (e) {
    console.warn(e);
    el.classList.add("is-ready");
    el.innerHTML = `<div class="terrain__err"><div>${silhouette(p)}<p style="margin-top:12px">3D-Ansicht gerade nicht verfügbar.</p></div></div>`;
    return null;
  }
}

const TILES = {
  topo: ["https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 17, subdomains: "abc", attribution: 'Karte: © <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende, SRTM · Darstellung: © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)' }],
  sat: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg", { maxZoom: 17, maxNativeZoom: 15, attribution: 'Satellit: <a href="https://s2maps.eu">Sentinel-2 cloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2020)' }],
};
async function makeMap(el, { center, zoom, layer = "topo" }) {
  await loadScript("vendor/leaflet.js");
  const L = window.L;
  const map = L.map(el, { zoomControl: true, scrollWheelZoom: false, attributionControl: true }).setView(center, zoom);
  const layers = { "Topo-Karte": L.tileLayer(...TILES.topo), "Satellit": L.tileLayer(...TILES.sat) };
  layers[layer === "sat" ? "Satellit" : "Topo-Karte"].addTo(map);
  L.control.layers(layers, null, { position: "topright" }).addTo(map);
  map.on("focus click", () => map.scrollWheelZoom.enable());
  map.on("mouseout", () => map.scrollWheelZoom.disable());
  cleanup.push(() => map.remove());
  return { L, map };
}
const marker = (L, lvlColor, text, cls = "") =>
  L.divIcon({ className: "", html: `<div class="mk ${cls}" style="--lc:${lvlColor}"><b>${esc(text)}</b></div>`, iconSize: [30, 30], iconAnchor: [4, 30], popupAnchor: [11, -28] });

// ---------------------------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------------------------
const NAV = [
  ["#/", "home", "Start"], ["#/gipfel", "mountain", "Gipfel"], ["#/touren", "calendar", "Touren"],
  ["#/ausruestung", "pack", "Ausrüstung"], ["#/training", "run", "Training"], ["#/wissen", "book", "Wissen"],
];
function shell() {
  $("#nav").innerHTML = NAV.map(([h, i, t]) => `<a href="${h}" data-nav="${h}">${icon(i)}${t}</a>`).join("") +
    `<a class="nav__cta" href="#/planen">${icon("plus")}Tour planen</a>`;
  $("#tabbar").innerHTML = `<a href="#/" data-nav="#/">${icon("home")}Start</a><a href="#/gipfel" data-nav="#/gipfel">${icon("mountain")}Gipfel</a>` +
    `<a href="#/planen" class="fab" aria-label="Tour planen">${icon("plus")}</a><a href="#/touren" data-nav="#/touren">${icon("calendar")}Touren</a>` +
    `<button type="button" id="more-btn" data-nav="more">${icon("more")}Mehr</button>`;
  $("#me-btn").innerHTML = av(S.me).replace('class="av ', 'class="av av--fill ');
  $("#me-menu").innerHTML = `<b>${esc(S.me.displayName)}</b><a href="${MAIN}/app">${icon("grid")}Zum Dashboard</a><button type="button" data-logout>${icon("logout")}Abmelden</button>`;
  $("#sheet-box").innerHTML = `<a href="#/ausruestung">${icon("pack")}Ausrüstung</a><a href="#/training">${icon("run")}Training in der Nähe</a>` +
    `<a href="#/wissen">${icon("book")}Wissen & Alpenverein</a><a href="${MAIN}/app">${icon("grid")}Zum Dashboard</a><button type="button" data-logout>${icon("logout")}Abmelden</button>`;
}
function setNav() {
  const h = location.hash || "#/";
  const base = h === "#/" || h === "#" ? "#/" : "#/" + h.slice(2).split("/")[0].replace(/^tour$/, "touren");
  const key = base === "#/gipfel" || h.startsWith("#/gipfel") ? "#/gipfel" : base;
  $$("[data-nav]").forEach((a) => a.classList.toggle("is-on", a.dataset.nav === key || (a.dataset.nav === "more" && ["#/ausruestung", "#/training", "#/wissen"].includes(key))));
}
document.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go && !e.target.closest("a, button, input, label")) { location.hash = go.dataset.go; return; }
  if (e.target.closest("#me-btn")) {
    const m = $("#me-menu"); m.hidden = !m.hidden; $("#me-btn").setAttribute("aria-expanded", String(!m.hidden)); return;
  }
  if (!e.target.closest("#me-menu")) $("#me-menu").hidden = true;
  if (e.target.closest("#more-btn")) { $("#sheet").hidden = false; return; }
  if (e.target === $("#sheet") || e.target.closest("#sheet a")) $("#sheet").hidden = true;
  if (e.target.closest("[data-logout]")) {
    fetch("/api/logout", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).finally(() => { location.href = `${MAIN}/login`; });
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("[data-go]")) location.hash = e.target.dataset.go;
  if (e.key === "Escape") { $("#sheet").hidden = true; $("#me-menu").hidden = true; }
});
const topBar = $("#top");
const onScroll = () => topBar.classList.toggle("is-clear", !!document.body.dataset.clear && scrollY < 40);
addEventListener("scroll", onScroll, { passive: true });

const ROUTES = [
  [/^#?\/?$/, home], [/^#\/gipfel$/, peaksView], [/^#\/gipfel\/([\w-]+)$/, peakView], [/^#\/planen(?:\/([\w-]+))?$/, planView],
  [/^#\/touren$/, toursView], [/^#\/tour\/(\d+)$/, tourView], [/^#\/ausruestung$/, gearView], [/^#\/training$/, trainingView], [/^#\/wissen$/, knowView],
];
function render() {
  cleanup.forEach((f) => { try { f(); } catch {} });
  cleanup = [];
  const h = location.hash.split("?")[0];
  const [re, fn] = ROUTES.find(([r]) => r.test(h)) || ROUTES[0];
  document.body.dataset.clear = "";
  view.innerHTML = "";
  fn(...(h.match(re) || []).slice(1));
  setNav();
  onScroll();
  $("#sheet").hidden = true;
  scrollTo({ top: 0, behavior: "instant" });
}
addEventListener("hashchange", render);
const qs = () => new URLSearchParams(location.hash.split("?")[1] || "");

// ---------------------------------------------------------------------------------------------
// Bausteine
// ---------------------------------------------------------------------------------------------
function peakCard(p, i = 0) {
  const wants = wishesOf(p.id).map((w) => person(w.user_id));
  const done = summitsOf(p.id).length > 0;
  return `<article class="card peak reveal${done ? " is-done" : ""}${p.goal ? " is-goal" : ""}" style="--lc:${lc(p.level)};--i:${i}" data-go="#/gipfel/${p.id}" tabindex="0">
    <div class="peak__art">${silhouette(p)}
      <div class="peak__badges"><span class="chip chip--lvl">${LEVELS[p.level].name}</span><span class="chip">${icon(TYPES[p.type].icon)}${TYPES[p.type].name}</span></div>
      <div class="peak__h">${num(p.h)}<small>m</small></div></div>
    <div class="peak__body">
      <div class="peak__name"><div><h3>${esc(p.name)}</h3><p>${esc(p.region)} · ${esc(p.country)}</p></div>${meter(p.level)}</div>
      <p class="peak__tag">${esc(p.tagline)}</p>
      <div class="peak__foot"><div class="peak__meta"><span title="Höhenmeter">${icon("up")}${num(p.hm)}</span><span title="Dauer">${icon("clock")}${esc(p.days)} Tg</span><span title="Anfahrt ab Hennef">${icon("car")}${String(p.drive).replace(".", ",")} h</span></div>
      <div class="avs">${wants.map((x) => av(x, "av--sm")).join("")}</div></div>
    </div></article>`;
}
function tourCard(t, i = 0) {
  const p = peakById(t.peak) || { name: t.peak, h: 0, level: 1, id: t.peak };
  const going = t.people.filter((x) => x.status === "dabei").map((x) => person(x.user_id));
  const cal = t.start_date
    ? `<div class="tour__cal">${d(t.start_date).getDate()}<small>${MON[d(t.start_date).getMonth()]}</small></div>`
    : `<div class="tour__cal is-open" title="Termin offen">?</div>`;
  return `<article class="card tour reveal" style="--i:${i}" data-go="#/tour/${t.id}" tabindex="0">
    <div class="tour__date">${cal}<div><h3>${esc(t.title)}</h3><p class="muted">${esc(fmtRange(t.start_date, t.end_date))} · ${KIND[t.kind]}</p></div></div>
    <div class="chips"><span class="chip">${icon("mountain")}${esc(p.name)} ${p.h ? num(p.h) + " m" : ""}</span>${t.sleep ? `<span class="chip">${icon(SLEEP[t.sleep].icon)}${SLEEP[t.sleep].name}</span>` : ""}</div>
    <div class="tour__foot"><span class="status status--${t.status}">${STATUS[t.status]}</span><div class="avs">${going.map((x) => av(x, "av--sm")).join("")}</div></div></article>`;
}
const upcoming = () => S.tours.filter((t) => t.status !== "erledigt")
  .sort((a, b) => (a.start_date || "9999").localeCompare(b.start_date || "9999") || a.created_at - b.created_at);

// Packliste aus Gipfel + Übernachtung zusammenstellen
function packList(p, sleep) {
  const sets = new Set(p.gear);
  sets.delete("huette");
  if (sleep === "huette") sets.add("huette");
  if (sleep === "camping" || sleep === "zelt") sets.add("zelt");
  if (sleep === "auto") sets.add("auto");
  const order = ["basis", "huette", "zelt", "auto", "klettersteig", "gletscher", "viertausender"];
  return order.filter((k) => sets.has(k)).map((k) => ({ key: k, ...GEAR[k] }));
}
function costs(p, kind, sleep, people) {
  const n = Math.max(1, people);
  const fuel = Math.round((p.drive * 85 * 2 * 0.07 * 1.8) / n);
  const toll = Math.round((/CH/.test(p.country) ? 43 : /IT/.test(p.country) ? 35 : /^AT/.test(p.country) ? 13 : 0) / n);
  const per = { huette: 55, camping: 15, auto: 0, zelt: 0, unterkunft: 40, "": 0 }[sleep || ""];
  const nights = NIGHTS[kind] * per;
  const food = Math.max(1, NIGHTS[kind] + 1) * 15;
  return { fuel, toll, nights, food, total: fuel + toll + nights + food };
}

// ---------------------------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------------------------
function home() {
  document.body.dataset.clear = "1";
  const next = upcoming()[0];
  const focus = next ? peakById(next.peak) : peakById("grossglockner");
  const done = crewDone();
  const myDone = S.summits.filter((s) => s.user_id === S.me.id).map((s) => peakById(s.peak)).filter(Boolean);
  const stepNow = ROADMAP.findIndex((r) => !r.peaks.some((id) => done.has(id)));
  const pct = Math.round((done.size / PEAKS.length) * 100);
  const ideas = PEAKS.filter((p) => !done.has(p.id) && p.level <= 3).sort((a, b) => a.level - b.level || a.drive - b.drive).slice(0, 3);
  const hello = new Date().getHours() < 11 ? "Guten Morgen" : new Date().getHours() < 18 ? "Servus" : "Guten Abend";

  view.innerHTML = `
  <section class="hero">
    <div class="terrain" id="hero3d"></div>
    <div class="hero__content"><div class="wrap">
      <div class="kicker reveal">${icon(next ? "flag" : "star")}${next ? "Nächste Tour" : "Das große Ziel"} · ${esc(hello)}, ${esc(first(S.me))}</div>
      <h1 class="hero__title reveal" style="--i:1">${esc(focus.name)}</h1>
      <div class="hero__h reveal" style="--i:2"><b>${num(focus.h)} m</b><span>${esc(focus.region)}</span></div>
      <p class="hero__sub reveal" style="--i:3">${next ? `${esc(next.title)} · ${esc(fmtRange(next.start_date, next.end_date))}` : esc(focus.tagline)}</p>
      <div class="btns reveal" style="--i:4">
        <a class="btn btn--grad" href="${next ? `#/tour/${next.id}` : "#/planen"}">${icon(next ? "right" : "plus")}${next ? "Zur Tour" : "Tour planen"}</a>
        <a class="btn btn--glass" href="#/gipfel/${focus.id}">${icon("cube")}Berg in 3D</a>
      </div>
    </div></div>
    <div class="hero__hint">${icon("cube")}Echte Höhendaten · ziehen zum Drehen</div>
  </section>
  <div class="wrap">
    <section class="section">
      <div class="section__head"><div><h2>Die Crew</h2><p>Wer dabei ist und was schon geschafft ist.</p></div></div>
      <div class="crew">${S.people.map((p, i) => {
        const s = S.summits.filter((x) => x.user_id === p.id).length, w = S.wishes.filter((x) => x.user_id === p.id).length;
        return `<div class="crew__p reveal" style="--i:${i}">${av(p)}<div><b>${esc(p.displayName)}</b><small>${s} ${s === 1 ? "Gipfel" : "Gipfel"} geschafft · ${w} auf der Wunschliste</small></div></div>`;
      }).join("")}</div>
    </section>
    <section class="section kpis">
      <div class="kpi reveal">${icon("flag")}<b>${done.size}<em> / ${PEAKS.length}</em></b><small>Gipfel der Liste geschafft</small></div>
      <div class="kpi reveal" style="--i:1">${icon("calendar")}<b>${upcoming().length}</b><small>Touren in Planung</small></div>
      <div class="kpi reveal" style="--i:2">${icon("up")}<b>${num(myDone.reduce((a, p) => Math.max(a, p.h), 0))}<em> m</em></b><small>Dein höchster Gipfel</small></div>
      <div class="kpi reveal" style="--i:3">${icon("route")}<b>${Math.max(1, stepNow + 1 || 5)}<em> / 5</em></b><small>Etappe bis zum Großglockner</small></div>
    </section>
    <section class="section">
      <div class="section__head"><div><h2>Anstehende Touren</h2><p>Daten dürfen offen bleiben – Hauptsache, die Idee steht.</p></div><a class="link" href="#/touren">Alle Touren ${icon("right")}</a></div>
      ${upcoming().length ? `<div class="tours">${upcoming().slice(0, 3).map(tourCard).join("")}</div>`
        : `<div class="empty">${icon("calendar")}<p>Noch keine Tour geplant.<br>Klick dich in zwei Minuten durch – Ziel, Zeitraum, Schlafplatz, fertig.</p><a class="btn btn--grad" href="#/planen">${icon("plus")}Erste Tour planen</a></div>`}
    </section>
    <section class="section">
      <div class="section__head"><div><h2>Gute nächste Ziele</h2><p>Leicht bis anspruchsvoll, kurze Anfahrt zuerst.</p></div><a class="link" href="#/gipfel">Gipfelliste ${icon("right")}</a></div>
      <div class="grid grid--peaks">${ideas.map(peakCard).join("")}</div>
    </section>
    <section class="section">
      <div class="section__head"><div><h2>Fahrplan zum Großglockner</h2><p>Fünf Etappen – Schritt für Schritt vom Herzogstand bis aufs Dach Österreichs. Fortschritt: ${pct} % der Liste.</p></div></div>
      ${roadmapHtml(done, stepNow)}
    </section>
    ${foot()}
  </div>`;
  mountTerrain($("#hero3d"), focus, { interactive: !TOUCH, zoom: (w) => (w > 900 ? 1.4 : 1.75), shift: (w) => (w > 900 ? [0.2, 0] : [0, 0.2]) });
}
function roadmapHtml(done, stepNow) {
  return `<div class="roadmap">${ROADMAP.map((r, i) => `<div class="road reveal${r.peaks.some((id) => done.has(id)) ? " is-done" : i === stepNow ? " is-on" : ""}" style="--i:${i}">
    <h4>${esc(r.title)}</h4><p>${esc(r.text)}</p><div class="chips">${r.peaks.map((id) => `<a class="chip" href="#/gipfel/${id}">${esc(peakById(id).name)}</a>`).join("")}</div></div>`).join("")}</div>`;
}
const foot = () => `<footer class="foot"><span>Mountains · gebaut von Deiterding Solutions</span><span>Alle Angaben ohne Gewähr – Verhältnisse vor Ort prüfen. Ersetzt keinen Bergführer oder Kurs.</span></footer>`;

// ---------------------------------------------------------------------------------------------
// Gipfelliste
// ---------------------------------------------------------------------------------------------
const PUI = { sort: "level", mode: "list", filter: "alle" };
function peaksView() {
  const done = crewDone();
  view.innerHTML = `<div class="wrap">
    <header class="page-head"><div><div class="kicker reveal">${icon("mountain")}Gipfelliste</div>
      <h1 class="reveal" style="--i:1">20 Ziele. <span class="grad-text">Ein Endziel.</span></h1>
      <p class="reveal" style="--i:2">Vom Aufwärm-Gipfel bis zum Viertausender – sortiert nach Schwierigkeit. Markiert, was ihr wollt, und hakt ab, was ihr geschafft habt.</p></div>
      <div class="ring reveal" style="--p:${(done.size / PEAKS.length) * 100};--i:3"><span>${done.size}/${PEAKS.length}</span></div>
    </header>
    <div class="toolbar">
      <div class="toolbar__left">
        <div class="seg" id="sort">${[["level", "Schwierigkeit"], ["h", "Höhe"], ["drive", "Anfahrt"], ["name", "A–Z"]].map(([k, t]) => `<button data-k="${k}" class="${PUI.sort === k ? "is-on" : ""}">${t}</button>`).join("")}</div>
        <div class="seg" id="mode"><button data-k="list" class="${PUI.mode === "list" ? "is-on" : ""}">${icon("grid")}Liste</button><button data-k="map" class="${PUI.mode === "map" ? "is-on" : ""}">${icon("map")}Karte</button></div>
      </div>
      <div class="filters" id="filters">${[["alle", "spark", "Alle"], ...Object.entries(TYPES).map(([k, t]) => [k, t.icon, t.name]), ["wunsch", "heart", "Meine Wünsche"], ["offen", "flag", "Noch offen"]]
        .map(([k, i, t]) => `<button data-k="${k}" class="${PUI.filter === k ? "is-on" : ""}">${icon(i)}${t}</button>`).join("")}</div>
    </div>
    <div id="peaks"></div>
    ${foot()}</div>`;
  const draw = () => {
    let list = PEAKS.slice();
    const f = PUI.filter;
    if (TYPES[f]) list = list.filter((p) => p.type === f || (f === "klettersteig" && p.gear.includes("klettersteig")) || (f === "gletscher" && p.gear.includes("gletscher")));
    if (f === "wunsch") list = list.filter((p) => iWant(p.id));
    if (f === "offen") list = list.filter((p) => !done.has(p.id));
    const by = { level: (a, b) => a.level - b.level || a.h - b.h, h: (a, b) => b.h - a.h, drive: (a, b) => a.drive - b.drive, name: (a, b) => a.name.localeCompare(b.name, "de") }[PUI.sort];
    list.sort(by);
    const box = $("#peaks");
    cleanup.forEach((fn) => { try { fn(); } catch {} });
    cleanup = [];
    if (PUI.mode === "map") {
      box.innerHTML = `<div class="map-box reveal" id="pmap"></div>`;
      makeMap($("#pmap"), { center: [47.0, 10.6], zoom: 6 }).then(({ L, map }) => {
        const pts = list.map((p) => {
          L.marker([p.lat, p.lon], { icon: marker(L, lc(p.level), p.level) }).addTo(map)
            .bindPopup(`<b>${esc(p.name)}</b>${num(p.h)} m · ${esc(LEVELS[p.level].name)}<br><a class="link" href="#/gipfel/${p.id}">Ansehen →</a>`);
          return [p.lat, p.lon];
        });
        L.marker([HOME.lat, HOME.lon], { icon: marker(L, "#fff", "⌂", "mk--home") }).addTo(map).bindPopup("<b>Zuhause</b>Hennef");
        if (pts.length) map.fitBounds(pts, { padding: [40, 40] });
      }).catch(fail);
    } else {
      box.innerHTML = list.length ? `<div class="grid grid--peaks">${list.map(peakCard).join("")}</div>`
        : `<div class="empty">${icon("heart")}<p>Hier ist noch nichts. Markiere Gipfel mit „Will ich“.</p></div>`;
    }
  };
  const bind = (id, key) => $("#" + id).addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    PUI[key] = b.dataset.k;
    $$(`#${id} button`).forEach((x) => x.classList.toggle("is-on", x === b));
    draw();
  });
  bind("sort", "sort"); bind("mode", "mode"); bind("filters", "filter");
  draw();
}

// ---------------------------------------------------------------------------------------------
// Gipfel-Detail
// ---------------------------------------------------------------------------------------------
function peakView(id) {
  const p = peakById(id);
  if (!p) { location.hash = "#/gipfel"; return; }
  document.body.dataset.clear = "1";
  let route = p.routes[0].id;
  const links = [
    ["cloud", "Bergwetter (meteoblue)", `https://www.meteoblue.com/de/wetter/woche/${p.lat.toFixed(3)}N${p.lon.toFixed(3)}E`],
    ["map", "Topo-Karte öffnen", `https://opentopomap.org/#map=14/${p.lat}/${p.lon}`],
    ["tent", "Campingplätze in der Nähe", `https://www.google.com/maps/search/Campingplatz/@${p.lat},${p.lon},11z`],
    ["hut", "Hütten in der Nähe", `https://www.google.com/maps/search/Berghütte/@${p.lat},${p.lon},12z`],
    ["route", "Tourenberichte suchen", `https://www.google.com/search?q=${encodeURIComponent(p.name + " " + p.routes[0].name + " Tourenbericht")}`],
    ["car", "Route ab Hennef", `https://www.google.com/maps/dir/Hennef/${p.lat},${p.lon}`],
  ];
  const need = packList(p, p.sleep[0]?.type).filter((s) => s.key !== "basis").flatMap((s) => s.items.filter((it) => !it.have && !it.rent && it.price)).slice(0, 6);
  const rent = p.gear.some((g) => GEAR[g].items.some((it) => it.rent));

  view.innerHTML = `
  <section class="detail-hero">
    <div class="terrain" id="t3d"></div>
    <div class="map2d" id="m2d" hidden></div>
    <div class="detail-hero__ui"><div class="wrap">
      <a class="btn btn--glass btn--sm" href="#/gipfel">${icon("left")}Alle Gipfel</a>
      <div class="seg" id="vseg"><button data-v="sat" class="is-on" aria-label="Satellit">${icon("cube")}<span class="lbl">Satellit</span></button><button data-v="relief" aria-label="Relief">${icon("layers")}<span class="lbl">Relief</span></button><button data-v="map" aria-label="Karte">${icon("map")}<span class="lbl">Karte</span></button></div>
    </div></div>
    ${TOUCH ? `<button class="btn btn--glass btn--sm spin-btn" id="spin">${icon("cube")}Drehen</button>` : ""}
  </section>
  <div class="wrap">
    <div class="detail-title">
      <div class="chips reveal"><span class="chip chip--lvl" style="--lc:${lc(p.level)}">${p.level} · ${LEVELS[p.level].name}</span><span class="chip">${icon(TYPES[p.type].icon)}${TYPES[p.type].name}</span><span class="chip">${esc(p.grade)}</span>${p.goal ? `<span class="chip chip--pink">${icon("star")}Endziel</span>` : ""}</div>
      <h1 class="reveal" style="--i:1;margin-top:16px">${esc(p.name)}</h1>
      <div class="sub reveal" style="--i:2"><b>${num(p.h)} m</b><span>${esc(p.region)}</span><span>${esc(p.country)}</span></div>
      <div class="actionbar reveal" style="--i:3" id="acts"></div>
    </div>
    <div class="stats">
      ${[["chart", "Schwierigkeit", `${meter(p.level)}`], ["up", "Höhenmeter", `${num(p.hm)}<em>Hm</em>`], ["clock", "Gehzeit", esc(p.time)], ["calendar", "Dauer", `${esc(p.days)}<em>${p.days === "1" ? "Tag" : "Tage"}</em>`],
        ["sun", "Beste Zeit", esc(p.season)], ["car", "Anfahrt", `${String(p.drive).replace(".", ",")}<em>h ab Hennef</em>`]]
        .map(([i, l, v], n) => `<div class="stat reveal" style="--i:${n}"><small>${icon(i)}${l}</small><b>${v}</b></div>`).join("")}
    </div>
    <section class="section"><p class="lead reveal">${esc(p.desc)}</p></section>

    <section class="section">
      <div class="section__head"><div><h2>Routen</h2><p>Wähle eine Variante – sie wird beim Planen übernommen.</p></div><a class="btn btn--grad" id="plan-route" href="#/planen/${p.id}?route=${route}">${icon("plus")}Diese Route planen</a></div>
      <div class="routes" id="routes">${p.routes.map((r, i) => `<button class="route reveal${i ? "" : " is-on"}" style="--i:${i}" data-r="${r.id}">
        <span class="route__no">${i + 1}</span><span><h4>${esc(r.name)}</h4><p>${esc(r.text)}</p></span>
        <span class="route__meta"><span class="chip">${esc(r.grade)}</span><span class="chip">${icon("up")}${num(r.hm)} Hm</span><span class="chip">${icon("clock")}${esc(r.time)}</span></span></button>`).join("")}</div>
    </section>

    <section class="section two">
      <div>
        <div class="section__head"><div><h2>Übernachten</h2><p>Von der Hütte bis zum Auto – günstig geht immer.</p></div></div>
        <div class="stack">${p.sleep.map((s, i) => `<div class="card sleep reveal" style="--i:${i}"><span class="sleep__ic">${icon(SLEEP[s.type].icon)}</span><div>
          <h4>${esc(s.name)}</h4><p>${esc(s.note)}</p><span class="chip">${SLEEP[s.type].name}</span></div></div>`).join("")}</div>
      </div>
      <div class="stack">
        <div class="card reveal"><h3 style="margin-bottom:14px">Ausrüstung</h3>
          <div class="chips">${p.gear.map((g) => `<a class="chip" href="#/ausruestung">${icon(GEAR[g].icon)}${GEAR[g].name}</a>`).join("")}</div>
          ${need.length ? `<p class="muted" style="margin:16px 0 8px;font-size:14px">Fehlt euch wahrscheinlich noch:</p><div class="chips">${need.map((it) => `<span class="chip">${esc(it.name.replace(/\s*\(.*\)/, ""))} · ca. ${it.price} €</span>`).join("")}</div>` : ""}
          ${rent ? `<div class="hint" style="margin-top:16px">${icon("info")}<span>Spezialausrüstung zuerst leihen – z. B. bei der Alpenvereins-Sektion.</span></div>` : ""}
        </div>
        ${p.warn.length ? `<div class="stack">${p.warn.map((w) => `<div class="warn reveal">${icon("alert")}<span>${esc(w)}</span></div>`).join("")}</div>` : ""}
        <div class="card reveal" id="crewbox"></div>
      </div>
    </section>

    <section class="section">
      <div class="section__head"><div><h2>Planen & Recherche</h2></div></div>
      <div class="links">${links.map(([i, t, u]) => `<a class="extlink" href="${esc(u)}" target="_blank" rel="noopener">${icon(i)}${esc(t)}${icon("external")}</a>`).join("")}</div>
    </section>
    ${foot()}
  </div>`;

  const acts = () => {
    $("#acts").innerHTML = `<button class="btn btn--glass btn--heart${iWant(p.id) ? " is-on" : ""}" data-a="wish">${icon("heart")}${iWant(p.id) ? "Auf meiner Liste" : "Will ich"}</button>
      <button class="btn btn--glass${iDid(p.id) ? " is-on" : ""}" data-a="summit">${icon("flag")}${iDid(p.id) ? "Geschafft!" : "Geschafft?"}</button>
      <a class="btn btn--grad" href="#/planen/${p.id}?route=${route}">${icon("plus")}Tour planen</a>`;
    const wants = wishesOf(p.id).map((w) => person(w.user_id)), dids = summitsOf(p.id).map((s) => person(s.user_id));
    $("#crewbox").innerHTML = `<h3 style="margin-bottom:14px">Crew</h3>
      <p class="muted" style="font-size:14px;margin-bottom:8px">${icon("heart")} Wollen hoch</p><div class="people">${wants.length ? wants.map((x) => `<span class="person">${av(x, "av--sm")}${esc(first(x))}</span>`).join("") : '<span class="muted" style="font-size:14px">Noch niemand</span>'}</div>
      <p class="muted" style="font-size:14px;margin:16px 0 8px">${icon("flag")} Waren oben</p><div class="people">${dids.length ? dids.map((x) => `<span class="person">${av(x, "av--sm")}${esc(first(x))}</span>`).join("") : '<span class="muted" style="font-size:14px">Noch niemand</span>'}</div>`;
  };
  acts();
  $("#acts").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-a]"); if (!b) return;
    try {
      if (b.dataset.a === "wish") { await api("wish", { peak: p.id, on: !iWant(p.id) }); toast(iWant(p.id) ? "Von der Wunschliste genommen" : "Auf deiner Wunschliste ♥"); }
      else { await api("summit", { peak: p.id, on: !iDid(p.id) }); toast(iDid(p.id) ? "Ausgetragen" : "Gipfel eingetragen – stark! 🏔️"); }
      await reload(); acts();
    } catch (err) { fail(err); }
  });
  $("#routes").addEventListener("click", (e) => {
    const b = e.target.closest(".route"); if (!b) return;
    route = b.dataset.r;
    $$("#routes .route").forEach((x) => x.classList.toggle("is-on", x === b));
    $("#plan-route").href = `#/planen/${p.id}?route=${route}`;
    acts();
  });

  // 3D / Relief / Karte
  // Auf dem Handy erst nach Antippen von „Drehen“ bedienbar – sonst klemmt das Scrollen
  let terrain = null, mapReady = null;
  mountTerrain($("#t3d"), p, { interactive: !TOUCH, zoom: (w) => (w > 900 ? 1 : 1.35), shift: (w) => (w > 900 ? 0 : [0, -0.1]) }).then((t) => { terrain = t; });
  $("#spin")?.addEventListener("click", (e) => {
    const on = !e.currentTarget.classList.contains("is-on");
    e.currentTarget.classList.toggle("is-on", on);
    e.currentTarget.lastChild.textContent = on ? "Fertig" : "Drehen";
    terrain?.setInteractive(on);
    terrain?.setAutoRotate(!on);
  });
  $("#vseg").addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#vseg button").forEach((x) => x.classList.toggle("is-on", x === b));
    const v = b.dataset.v;
    $("#t3d").hidden = v === "map";
    $("#m2d").hidden = v !== "map";
    if (v === "map") {
      mapReady ||= makeMap($("#m2d"), { center: [p.lat, p.lon], zoom: 13 }).then(({ L, map }) => {
        L.marker([p.lat, p.lon], { icon: marker(L, lc(p.level), "▲") }).addTo(map).bindPopup(`<b>${esc(p.name)}</b>${num(p.h)} m`);
        L.circle([p.lat, p.lon], { radius: 1200, color: "#39E0FF", weight: 1, fillOpacity: 0.04 }).addTo(map);
        return map;
      }).catch(fail);
      (await mapReady)?.invalidateSize();
    } else if (terrain) terrain.setMode(v);
  });
}

// ---------------------------------------------------------------------------------------------
// Tour planen (Klick-Strecke)
// ---------------------------------------------------------------------------------------------
let draft = null;
const STEPS = ["Ziel", "Wann", "Schlafen", "Wer", "Check"];
function kindFor(p) { return p.days === "1" ? "tag" : /6|7|8/.test(p.days) ? "woche" : p.days === "2–3" ? "lang" : "wochenende"; }
function newDraft(p, routeId) {
  return { step: p ? 0 : 0, peak: p?.id || null, route: routeId || p?.routes[0].id || null, kind: p ? kindFor(p) : "wochenende",
    open: true, start: "", end: "", sleep: p ? p.sleep[0]?.type || "" : "", people: [S.me.id], title: "", notes: "", status: "idee", picked: !!p };
}
function planView(peakId) {
  const p0 = peakId ? peakById(peakId) : null;
  if (!draft || (p0 && draft.peak !== p0.id) || (!p0 && draft.saved)) draft = newDraft(p0, qs().get("route"));
  if (p0 && qs().get("route")) draft.route = qs().get("route");
  view.innerHTML = `<div class="wrap wiz"><div class="steps" id="steps"></div><div id="wstep"></div>
    <div class="wiz__bar"><button class="btn btn--glass" id="back">${icon("left")}Zurück</button><span class="grow" id="wsum"></span><button class="btn btn--grad" id="next"></button></div></div>`;
  const P = () => peakById(draft.peak);
  const valid = () => [!!draft.peak && !!draft.route, draft.open || !!draft.start, true, draft.people.length > 0, true][draft.step];
  const draw = () => {
    const p = P();
    $("#steps").innerHTML = STEPS.map((s, i) => `<button class="${i < draft.step ? "is-done" : i === draft.step ? "is-on" : ""}" data-s="${i}" ${i > draft.step ? "disabled" : ""}>${i + 1}. ${s}</button>`).join("");
    $("#back").disabled = draft.step === 0;
    $("#next").innerHTML = draft.step === 4 ? `${icon("check")}Tour speichern` : `Weiter${icon("right")}`;
    $("#next").disabled = !valid();
    $("#wsum").textContent = p ? `${p.name} · ${KIND[draft.kind]}${draft.open ? " · Termin offen" : draft.start ? " · " + fmtRange(draft.start, draft.end) : ""}` : "Noch kein Ziel gewählt";
    const box = $("#wstep");
    box.innerHTML = [stepPeak, stepWhen, stepSleep, stepWho, stepCheck][draft.step](p);
    box.firstElementChild?.classList.add("reveal");
  };

  const stepPeak = (p) => `<div class="wiz__q"><h2>Wo soll's hingehen?</h2><p>Such dir ein Ziel aus der Gipfelliste aus. Sortiert nach Schwierigkeit.</p></div>
    <div class="pick">${PEAKS.slice().sort((a, b) => a.level - b.level || a.h - b.h).map((x) => `<button class="opt opt--peak${draft.peak === x.id ? " is-on" : ""}" data-peak="${x.id}" style="--lc:${lc(x.level)}">
      <span class="row"><b>${esc(x.name)}</b>${meter(x.level)}</span><small>${num(x.h)} m · ${esc(x.region)}</small>
      <span class="chips"><span class="chip">${TYPES[x.type].name}</span><span class="chip">${esc(x.days)} Tg</span>${crewDone().has(x.id) ? '<span class="chip chip--ok">✓</span>' : ""}</span></button>`).join("")}</div>
    ${p ? `<div class="section" id="route-pick" style="margin-top:40px"><div class="wiz__q"><h2>Welche Route am ${esc(p.name)}?</h2><p>${esc(p.tagline)}</p></div>
      <div class="routes">${p.routes.map((r, i) => `<button class="route${draft.route === r.id ? " is-on" : ""}" data-route="${r.id}"><span class="route__no">${i + 1}</span><span><h4>${esc(r.name)}</h4><p>${esc(r.text)}</p></span>
      <span class="route__meta"><span class="chip">${esc(r.grade)}</span><span class="chip">${icon("up")}${num(r.hm)} Hm</span><span class="chip">${icon("clock")}${esc(r.time)}</span></span></button>`).join("")}</div></div>` : ""}`;

  const stepWhen = (p) => `<div class="wiz__q"><h2>Wie lange und wann?</h2><p>Die meisten Touren passen aufs Wochenende. Das Datum darf offen bleiben.</p></div>
    <div class="pick">${Object.entries(KIND).map(([k, t]) => `<button class="opt${draft.kind === k ? " is-on" : ""}" data-kind="${k}">${icon({ tag: "sun", wochenende: "moon", lang: "calendar", woche: "route" }[k])}<b>${t}</b>
      <small>${{ tag: "Freitagnacht hin, im Auto schlafen, Samstag hoch.", wochenende: "Eine Nacht auf Hütte, Camping oder im Auto.", lang: "Freitag bis Sonntag/Montag – für weite Anfahrten.", woche: "Höhenweg oder mehrere Gipfel – der Sommerurlaub." }[k]}</small>
      ${kindFor(p) === k ? '<span class="chips"><span class="chip chip--ok">passt zum Ziel</span></span>' : ""}</button>`).join("")}</div>
    <div class="card" style="margin-top:22px;display:grid;gap:18px">
      <label class="toggle"><input type="checkbox" id="open" ${draft.open ? "checked" : ""}>Termin steht noch nicht fest</label>
      <div class="grid grid--2" id="dates" ${draft.open ? "hidden" : ""}>
        <div class="field"><label for="start">Start</label><input class="input" type="date" id="start" value="${esc(draft.start)}"></div>
        <div class="field"><label for="end">Ende</label><input class="input" type="date" id="end" value="${esc(draft.end)}"></div>
      </div>
      <div class="hint">${icon("sun")}<span>Beste Zeit am ${esc(p.name)}: <b>${esc(p.season)}</b>.${p.h > 2500 ? " Bis Mitte Juli liegt oberhalb von 2500 m oft noch Altschnee – später im Sommer ist es meist einfacher." : ""}</span></div>
    </div>`;

  const stepSleep = (p) => {
    const own = p.sleep.map((s) => s.type);
    const opts = [...p.sleep.map((s) => ({ type: s.type, name: s.name, note: s.note })),
      ...["auto", "camping", "zelt", "unterkunft"].filter((t) => !own.includes(t)).map((t) => ({ type: t, name: SLEEP[t].name, note: "Allgemein – vor Ort suchen", generic: true }))];
    if (draft.kind === "tag") opts.unshift({ type: "", name: "Ohne Übernachtung", note: "Hin, hoch, runter, heim. Oder nur kurz im Auto pennen.", generic: false });
    return `<div class="wiz__q"><h2>Wo schlaft ihr?</h2><p>Was es rund um den ${esc(p.name)} gibt – plus die günstigen Klassiker.</p></div>
      <div class="pick">${opts.map((o) => `<button class="opt${draft.sleep === o.type ? " is-on" : ""}${o.generic ? " is-gen" : ""}" data-sleep="${o.type}">${icon(o.type ? SLEEP[o.type].icon : "car")}<b>${esc(o.name)}</b><small>${esc(o.note)}</small>
        ${o.type ? `<small style="margin-top:4px;color:var(--dim)">${esc(SLEEP[o.type].text)}</small>` : ""}</button>`).join("")}</div>`;
  };

  const stepWho = () => `<div class="wiz__q"><h2>Wer kommt mit?</h2><p>Eingeladene sehen die Tour und können zusagen. Du bist automatisch dabei.</p></div>
    <div class="pick">${S.people.map((x) => `<button class="opt opt--person${draft.people.includes(x.id) ? " is-on" : ""}" data-person="${x.id}" ${x.id === S.me.id ? "disabled" : ""}>${av(x)}<b>${esc(x.displayName)}</b><small>${x.id === S.me.id ? "Du" : draft.people.includes(x.id) ? "Eingeladen" : "Antippen zum Einladen"}</small></button>`).join("")}</div>`;

  const stepCheck = (p) => {
    const r = p.routes.find((x) => x.id === draft.route) || p.routes[0];
    const sets = packList(p, draft.sleep);
    const c = costs(p, draft.kind, draft.sleep, draft.people.length);
    // Basis-Kleidung habt ihr – „fehlt“ zeigt nur Spezielles für diese Tour
    const missing = sets.filter((s) => s.key !== "basis").flatMap((s) => s.items.filter((it) => !it.have).map((it) => ({ ...it, set: s.name })));
    if (!draft.title) draft.title = `${p.name} – ${r.name}`;
    return `<div class="wiz__q"><h2>Alles klar für den ${esc(p.name)}?</h2><p>Check die Zusammenfassung, gib der Tour einen Namen – und speichern.</p></div>
    <div class="two">
      <div class="stack">
        <div class="card"><div class="field"><label for="title">Name der Tour</label><input class="input" id="title" maxlength="80" value="${esc(draft.title)}"></div>
          <div class="stats" style="margin-top:18px">${[["mountain", "Ziel", `${esc(p.name)}`], ["route", "Route", esc(r.grade)], ["up", "Höhenmeter", `${num(r.hm)}`], ["calendar", "Wann", draft.open ? "offen" : esc(fmtRange(draft.start, draft.end))],
            ["bed", "Schlafen", draft.sleep ? SLEEP[draft.sleep].name : "—"], ["users", "Crew", `${draft.people.length}`]].map(([i, l, v]) => `<div class="stat"><small>${icon(i)}${l}</small><b style="font-size:17px">${v}</b></div>`).join("")}</div>
        </div>
        <div class="card"><h3 style="margin-bottom:6px">Packliste</h3><p class="muted" style="font-size:14px;margin-bottom:16px">Automatisch aus Ziel und Übernachtung – nach dem Speichern zum Abhaken.</p>
          <div class="chips">${sets.map((s) => `<span class="chip">${icon(s.icon)}${s.name} · ${s.items.length}</span>`).join("")}</div>
          ${missing.length ? `<h4 style="margin:20px 0 10px;font-size:15px">Fehlt wahrscheinlich noch</h4>${missing.map((it) => `<div class="row-item"><span>${esc(it.name)}<small>${esc(it.set)}${it.note ? " · " + esc(it.note) : ""}</small></span>
            ${it.rent ? '<span class="tag tag--rent">leihen</span>' : ""}${it.shared ? '<span class="tag tag--shared">gemeinsam</span>' : ""}${it.price ? `<span class="tag tag--price">ca. ${it.price} €</span>` : ""}</div>`).join("")}` : ""}
        </div>
      </div>
      <div class="stack">
        <div class="card"><h3 style="margin-bottom:16px">${icon("euro")} Kosten pro Person (grob)</h3><div class="cost">
          <div><span>Sprit (geteilt durch ${draft.people.length})</span><b>${c.fuel} €</b></div>
          ${c.toll ? `<div><span>Vignette / Maut</span><b>${c.toll} €</b></div>` : ""}
          <div><span>Übernachtung</span><b>${c.nights} €</b></div><div><span>Essen & Trinken</span><b>${c.food} €</b></div>
          <div class="total"><span>Zusammen ca.</span><b>${c.total} €</b></div></div>
          <p class="muted" style="font-size:12.5px;margin-top:12px">Ohne Bergbahnen, Leihgebühren und Bergführer. Hütte mit Halbpension gerechnet, DAV-Mitglieder zahlen weniger.</p></div>
        <div class="card"><div class="field"><label for="notes">Notizen</label><textarea class="input" id="notes" maxlength="3000" placeholder="Treffpunkt, wer fährt, Hütte reserviert?">${esc(draft.notes)}</textarea></div>
          <div class="field" style="margin-top:14px"><span>Status</span><div class="seg" id="wstatus">${["idee", "geplant", "fix"].map((s) => `<button data-st="${s}" class="${draft.status === s ? "is-on" : ""}">${STATUS[s]}</button>`).join("")}</div></div></div>
      </div>
    </div>`;
  };

  $("#wstep").addEventListener("click", (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.peak) {
      const p = peakById(t.dataset.peak);
      if (draft.peak !== p.id) Object.assign(draft, { peak: p.id, route: p.routes[0].id, kind: kindFor(p), sleep: p.sleep[0]?.type || "", title: "" });
      draw();
      $("#route-pick")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (t.dataset.route) { draft.route = t.dataset.route; draft.title = ""; }
    if (t.dataset.kind) {
      draft.kind = t.dataset.kind;
      if (draft.kind === "tag" && !["", "auto"].includes(draft.sleep)) draft.sleep = "";
      if (draft.start) draft.end = addDays(draft.start, NIGHTS[draft.kind]);
    }
    if (t.dataset.sleep !== undefined) draft.sleep = t.dataset.sleep;
    if (t.dataset.person) { const id = +t.dataset.person; draft.people = draft.people.includes(id) ? draft.people.filter((x) => x !== id) : [...draft.people, id]; }
    if (t.dataset.st) draft.status = t.dataset.st;
    const y = scrollY; draw(); scrollTo({ top: y, behavior: "instant" });
  });
  $("#wstep").addEventListener("input", (e) => {
    const id = e.target.id;
    if (id === "title") draft.title = e.target.value;
    if (id === "notes") draft.notes = e.target.value;
    if (id === "start") { draft.start = e.target.value; draft.end = draft.start ? addDays(draft.start, NIGHTS[draft.kind]) : ""; $("#end").value = draft.end; }
    if (id === "end") draft.end = e.target.value;
    if (id === "open") { draft.open = e.target.checked; $("#dates").hidden = draft.open; }
    $("#next").disabled = !valid();
  });
  $("#steps").addEventListener("click", (e) => { const b = e.target.closest("[data-s]"); if (b && !b.disabled) { draft.step = +b.dataset.s; draw(); } });
  $("#back").addEventListener("click", () => { draft.step = Math.max(0, draft.step - 1); draw(); scrollTo({ top: 0 }); });
  $("#next").addEventListener("click", async () => {
    if (!valid()) return;
    if (draft.step < 4) { draft.step++; draw(); scrollTo({ top: 0 }); return; }
    const b = $("#next"); b.disabled = true;
    try {
      const res = await api("tours", { peak: draft.peak, route: draft.route, title: draft.title, kind: draft.kind, sleep: draft.sleep, status: draft.status,
        start_date: draft.open ? null : draft.start, end_date: draft.open ? null : draft.end || draft.start, notes: draft.notes, people: draft.people });
      draft.saved = true;
      await reload();
      toast("Tour gespeichert 🎉");
      location.hash = `#/tour/${res.id}`;
    } catch (err) { fail(err); b.disabled = false; }
  });
  draw();
  if (p0) requestAnimationFrame(() => $("#route-pick")?.scrollIntoView({ block: "start" }));
}
function addDays(s, n) {
  const x = d(s); x.setDate(x.getDate() + n);
  return x.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------------------------
// Touren
// ---------------------------------------------------------------------------------------------
function toursView() {
  const open = upcoming(), done = S.tours.filter((t) => t.status === "erledigt");
  view.innerHTML = `<div class="wrap">
    <header class="page-head"><div><div class="kicker reveal">${icon("calendar")}Touren</div><h1 class="reveal" style="--i:1">Geplant. <span class="grad-text">Gepackt. Gemacht.</span></h1>
      <p class="reveal" style="--i:2">Alle Touren der Crew. Sag zu, hak deine Packliste ab und trag ein, wer das Zelt schleppt.</p></div>
      <a class="btn btn--grad reveal" style="--i:3" href="#/planen">${icon("plus")}Neue Tour</a></header>
    ${open.length ? `<div class="tours">${open.map(tourCard).join("")}</div>` : `<div class="empty">${icon("calendar")}<p>Noch keine Tour geplant.</p><a class="btn btn--grad" href="#/planen">${icon("plus")}Tour planen</a></div>`}
    ${done.length ? `<section class="section"><div class="section__head"><h2>Erledigt</h2></div><div class="tours">${done.map(tourCard).join("")}</div></section>` : ""}
    ${foot()}</div>`;
}

function tourView(id) {
  const t = S.tours.find((x) => x.id === +id);
  if (!t) { location.hash = "#/touren"; return; }
  const p = peakById(t.peak);
  const r = p.routes.find((x) => x.id === t.route) || p.routes[0];
  const mine = t.people.find((x) => x.user_id === S.me.id)?.status;
  const sets = packList(p, t.sleep);
  const all = sets.flatMap((s) => s.items);
  const checked = new Set(t.checked);
  const done = all.filter((it) => checked.has(it.name)).length;
  const carriers = Object.fromEntries(t.shared.map((s) => [s.item, s.carrier]));
  const going = t.people.filter((x) => x.status === "dabei").length || 1;
  const c = costs(p, t.kind, t.sleep, going);
  const canDelete = t.created_by === S.me.id || S.me.role === "admin";

  view.innerHTML = `<div class="wrap">
    <div class="tour-hero reveal">${silhouette(p, { w: 600, h: 160 })}
      <a class="btn btn--glass btn--sm" href="#/touren">${icon("left")}Touren</a>
      <div class="chips" style="margin:22px 0 14px"><span class="status status--${t.status}">${STATUS[t.status]}</span></div>
      <h1>${esc(t.title)}</h1>
      <div class="chips" style="margin-top:18px"><span class="chip">${icon("calendar")}${esc(fmtRange(t.start_date, t.end_date))}</span><span class="chip">${icon("clock")}${KIND[t.kind]}</span>
        <a class="chip" href="#/gipfel/${p.id}">${icon("mountain")}${esc(p.name)} · ${num(p.h)} m</a><span class="chip">${icon("route")}${esc(r.name)} · ${esc(r.grade)}</span>
        ${t.sleep ? `<span class="chip">${icon(SLEEP[t.sleep].icon)}${SLEEP[t.sleep].name}</span>` : ""}</div>
    </div>

    <section class="section two">
      <div class="stack">
        <div class="card reveal"><h3 style="margin-bottom:14px">Bist du dabei?</h3>
          <div class="seg" id="rsvp">${Object.entries(RSVP).map(([k, v]) => `<button data-v="${k}" class="${mine === k ? "is-on" : ""}">${v}</button>`).join("")}</div>
          <div class="people" style="margin-top:18px">${S.people.map((x) => { const st = t.people.find((y) => y.user_id === x.id)?.status || "offen";
            return `<span class="person ${st}">${av(x, "av--sm")}<span>${esc(first(x))}<br><small>${st === "offen" ? "noch keine Antwort" : RSVP[st]}</small></span></span>`; }).join("")}</div>
        </div>
        <div class="card reveal"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px"><h3>Deine Packliste</h3><b style="font-family:var(--head)">${done}/${all.length}</b></div>
          <div class="progress" style="margin-bottom:22px"><span style="width:${all.length ? (done / all.length) * 100 : 0}%"></span></div>
          <div class="pack" id="pack">${sets.map((s) => `<div class="pack__set"><h4>${icon(s.icon)}${s.name}<small>${s.items.filter((it) => checked.has(it.name)).length}/${s.items.length}</small></h4>
            ${s.items.map((it) => {
              const who = carriers[it.name];
              const carry = it.shared ? `<button class="carry${who ? (who === S.me.id ? " is-mine" : "") : " is-free"}" data-carry="${esc(it.name)}" type="button">${who ? av(person(who)) + esc(first(person(who))) : "Ich nehm's"}</button>` : "";
              return `<label class="item${checked.has(it.name) ? " is-checked" : ""}"><input type="checkbox" data-item="${esc(it.name)}" ${checked.has(it.name) ? "checked" : ""}>
              <span>${esc(it.name)}${it.note ? `<small>${esc(it.note)}</small>` : ""}</span><span class="tags">${it.have ? '<span class="tag tag--have">habt ihr</span>' : ""}${it.rent ? '<span class="tag tag--rent">leihen</span>' : ""}${carry}</span></label>`;
            }).join("")}</div>`).join("")}</div>
        </div>
      </div>
      <div class="stack">
        <div class="card reveal"><h3 style="margin-bottom:16px">Tour bearbeiten</h3>
          <div class="field"><label for="e-title">Name</label><input class="input" id="e-title" maxlength="80" value="${esc(t.title)}"></div>
          <div class="field" style="margin-top:14px"><span>Status</span><div class="seg" id="e-status">${Object.entries(STATUS).map(([k, v]) => `<button data-v="${k}" class="${t.status === k ? "is-on" : ""}">${v}</button>`).join("")}</div></div>
          <label class="toggle" style="margin-top:18px"><input type="checkbox" id="e-open" ${t.start_date ? "" : "checked"}>Termin noch offen</label>
          <div class="grid grid--2" id="e-dates" style="margin-top:14px" ${t.start_date ? "" : "hidden"}>
            <div class="field"><label for="e-start">Start</label><input class="input" type="date" id="e-start" value="${esc(t.start_date || "")}"></div>
            <div class="field"><label for="e-end">Ende</label><input class="input" type="date" id="e-end" value="${esc(t.end_date || "")}"></div></div>
          <div class="field" style="margin-top:14px"><label for="e-notes">Notizen</label><textarea class="input" id="e-notes" maxlength="3000">${esc(t.notes)}</textarea></div>
          <div class="btns" style="margin-top:18px"><button class="btn btn--grad btn--sm" id="e-save">${icon("check")}Speichern</button>${canDelete ? `<button class="btn btn--glass btn--sm btn--danger" id="e-del">${icon("trash")}Löschen</button>` : ""}</div>
        </div>
        <div class="card reveal"><h3 style="margin-bottom:16px">${icon("euro")} Kosten pro Person</h3><div class="cost">
          <div><span>Sprit (÷ ${going})</span><b>${c.fuel} €</b></div>${c.toll ? `<div><span>Vignette / Maut</span><b>${c.toll} €</b></div>` : ""}
          <div><span>Übernachtung</span><b>${c.nights} €</b></div><div><span>Essen</span><b>${c.food} €</b></div><div class="total"><span>Ca.</span><b>${c.total} €</b></div></div></div>
        ${p.warn.map((w) => `<div class="warn">${icon("alert")}<span>${esc(w)}</span></div>`).join("")}
        <div class="links">
          <a class="extlink" target="_blank" rel="noopener" href="https://www.meteoblue.com/de/wetter/woche/${p.lat.toFixed(3)}N${p.lon.toFixed(3)}E">${icon("cloud")}Wetter${icon("external")}</a>
          <a class="extlink" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/Hennef/${p.lat},${p.lon}">${icon("car")}Anfahrt${icon("external")}</a>
          <a class="extlink" target="_blank" rel="noopener" href="https://www.google.com/maps/search/Campingplatz/@${p.lat},${p.lon},11z">${icon("tent")}Camping${icon("external")}</a>
        </div>
      </div>
    </section>
    ${foot()}</div>`;

  // Neu zeichnen ohne Einblend-Animation und ohne Sprung
  const refresh = async () => {
    const y = scrollY;
    await reload();
    document.body.classList.add("no-anim");
    tourView(id);
    scrollTo({ top: y, behavior: "instant" });
    requestAnimationFrame(() => document.body.classList.remove("no-anim"));
  };
  $("#rsvp").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) api("tours/rsvp", { id: t.id, status: b.dataset.v }).then(refresh).catch(fail); });
  $("#pack").addEventListener("change", (e) => {
    const cb = e.target.closest("[data-item]"); if (!cb) return;
    cb.closest(".item").classList.toggle("is-checked", cb.checked);
    api("tours/item", { id: t.id, item: cb.dataset.item, checked: cb.checked }).then(refresh).catch(fail);
  });
  $("#pack").addEventListener("click", (e) => {
    const b = e.target.closest("[data-carry]"); if (!b) return;
    e.preventDefault();
    const who = carriers[b.dataset.carry];
    if (who && who !== S.me.id) { toast(`${first(person(who))} trägt das schon`); return; }
    api("tours/carry", { id: t.id, item: b.dataset.carry, carry: !who }).then(refresh).catch(fail);
  });
  let status = t.status;
  $("#e-status").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; status = b.dataset.v; $$("#e-status button").forEach((x) => x.classList.toggle("is-on", x === b)); });
  $("#e-open").addEventListener("change", (e) => { $("#e-dates").hidden = e.target.checked; });
  $("#e-start").addEventListener("change", (e) => { if (!$("#e-end").value || $("#e-end").value < e.target.value) $("#e-end").value = addDays(e.target.value, NIGHTS[t.kind]); });
  $("#e-save").addEventListener("click", async () => {
    const open = $("#e-open").checked;
    try {
      await api("tours", { id: t.id, peak: t.peak, route: t.route, kind: t.kind, sleep: t.sleep, title: $("#e-title").value, status, notes: $("#e-notes").value,
        start_date: open ? null : $("#e-start").value || null, end_date: open ? null : $("#e-end").value || $("#e-start").value || null });
      if (status === "erledigt" && t.status !== "erledigt" && mine === "dabei" && !iDid(t.peak)) { await api("summit", { peak: t.peak, on: true, date: t.end_date || t.start_date }); toast("Gespeichert – Gipfel bei dir eingetragen 🏔️"); }
      else toast("Gespeichert ✓");
      refresh();
    } catch (err) { fail(err); }
  });
  $("#e-del")?.addEventListener("click", async () => {
    if (!confirm(`„${t.title}“ wirklich löschen?`)) return;
    try { await api("tours/delete", { id: t.id }); await reload(); toast("Tour gelöscht"); location.hash = "#/touren"; } catch (err) { fail(err); }
  });
}

// ---------------------------------------------------------------------------------------------
// Ausrüstung
// ---------------------------------------------------------------------------------------------
const PRESETS = {
  tag: ["Tagestour", "sun", ["basis"]], huette: ["Hüttentour", "hut", ["basis", "huette"]], zelt: ["Zelt & Camping", "tent", ["basis", "zelt"]],
  auto: ["Auto-Nacht", "car", ["basis", "auto"]], ks: ["Klettersteig", "carabiner", ["basis", "klettersteig"]], gl: ["Hochtour", "ice", ["basis", "huette", "gletscher"]],
};
function gearView() {
  let preset = localStorage.getItem("mt-preset") || "huette";
  const ticks = new Set(JSON.parse(localStorage.getItem("mt-ticks") || "[]"));
  const total = (k) => GEAR[k].items.filter((it) => !it.have && !it.rent && it.price).reduce((a, it) => a + it.price, 0);
  view.innerHTML = `<div class="wrap">
    <header class="page-head"><div><div class="kicker reveal">${icon("pack")}Ausrüstung</div><h1 class="reveal" style="--i:1">Gut ausgerüstet. <span class="grad-text">Günstig.</span></h1>
      <p class="reveal" style="--i:2">Was ihr habt, was fehlt und was man besser leiht. Preise sind grobe Günstig-Preise (Decathlon, gebraucht, Sale).</p></div></header>
    <div class="grid grid--3">${SAVE.map((s, i) => `<div class="card reveal" style="--i:${i}"><h3 style="font-size:17px;margin-bottom:8px">${esc(s.title)}</h3><p class="muted" style="font-size:14px">${esc(s.text)}</p></div>`).join("")}</div>

    <section class="section"><div class="section__head"><div><h2>Packliste zum Abhaken</h2><p>Tourart wählen, abhaken – wird auf deinem Handy gespeichert.</p></div><button class="btn btn--glass btn--sm" id="reset">${icon("x")}Häkchen zurücksetzen</button></div>
      <div class="seg" id="preset" style="margin-bottom:18px">${Object.entries(PRESETS).map(([k, [t, i]]) => `<button data-k="${k}" class="${preset === k ? "is-on" : ""}">${icon(i)}${t}</button>`).join("")}</div>
      <div class="card"><div class="progress" style="margin-bottom:20px"><span id="pbar"></span></div><div class="pack grid grid--2" id="plist"></div></div>
    </section>

    <section class="section"><div class="section__head"><div><h2>Alle Ausrüstungs-Bereiche</h2><p>Grün = habt ihr schon. Blau = leihen. Lila = einmal für die Crew.</p></div></div>
      <div class="chips" id="jump" style="margin-bottom:22px">${Object.entries(GEAR).map(([k, g]) => `<button class="chip" data-jump="${k}" style="cursor:pointer;border:0">${icon(g.icon)}${g.name}</button>`).join("")}</div>
      <div class="grid grid--2">${Object.entries(GEAR).map(([k, g], i) => `<div class="card gearset reveal" id="g-${k}" style="--i:${i % 4}">
        <div class="gearset__head"><span class="gearset__ic">${icon(g.icon)}</span><div><h3>${esc(g.name)}</h3><p>${esc(g.text)}</p></div>
        <div class="gearset__sum">${total(k) ? `ca. ${total(k)} €` : "✓"}<small>${total(k) ? "fehlt noch" : "alles da"}</small></div></div>
        ${g.items.map((it) => `<div class="row-item">${it.have ? `<span class="ok">${icon("check")}</span>` : icon(it.rent ? "carabiner" : "plus")}<span>${esc(it.name)}${it.note ? `<small>${esc(it.note)}</small>` : ""}</span>
          ${it.have ? '<span class="tag tag--have">habt ihr</span>' : ""}${it.rent ? '<span class="tag tag--rent">leihen</span>' : ""}${it.shared ? '<span class="tag tag--shared">gemeinsam</span>' : ""}${!it.have && it.price ? `<span class="tag tag--price">${it.price} €</span>` : ""}</div>`).join("")}
      </div>`).join("")}</div>
    </section>
    ${foot()}</div>`;
  const drawList = () => {
    const sets = PRESETS[preset][2].map((k) => ({ key: k, ...GEAR[k] }));
    const items = sets.flatMap((s) => s.items.map((it) => `${s.key}:${it.name}`));
    $("#plist").innerHTML = sets.map((s) => `<div class="pack__set"><h4>${icon(s.icon)}${s.name}</h4>${s.items.map((it) => {
      const k = `${s.key}:${it.name}`;
      return `<label class="item${ticks.has(k) ? " is-checked" : ""}"><input type="checkbox" data-k="${esc(k)}" ${ticks.has(k) ? "checked" : ""}><span>${esc(it.name)}</span><span class="tags">${it.shared ? '<span class="tag tag--shared">gemeinsam</span>' : ""}</span></label>`;
    }).join("")}</div>`).join("");
    $("#pbar").style.width = `${(items.filter((k) => ticks.has(k)).length / items.length) * 100}%`;
  };
  drawList();
  $("#preset").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; preset = b.dataset.k; localStorage.setItem("mt-preset", preset); $$("#preset button").forEach((x) => x.classList.toggle("is-on", x === b)); drawList(); });
  $("#plist").addEventListener("change", (e) => { const k = e.target.dataset.k; if (!k) return; e.target.checked ? ticks.add(k) : ticks.delete(k); localStorage.setItem("mt-ticks", JSON.stringify([...ticks])); drawList(); });
  $("#reset").addEventListener("click", () => { ticks.clear(); localStorage.removeItem("mt-ticks"); drawList(); });
  $("#jump").addEventListener("click", (e) => { const j = e.target.closest("[data-jump]"); if (j) $("#g-" + j.dataset.jump).scrollIntoView({ behavior: "smooth" }); });
}

// ---------------------------------------------------------------------------------------------
// Training
// ---------------------------------------------------------------------------------------------
function trainingView() {
  const done = crewDone();
  view.innerHTML = `<div class="wrap">
    <header class="page-head"><div><div class="kicker reveal">${icon("run")}Training</div><h1 class="reveal" style="--i:1">Fit werden <span class="grad-text">vor der Haustür.</span></h1>
      <p class="reveal" style="--i:2">Keine Kurse – einfach losgehen. Siebengebirge, Eifel, Sauerland und euer erster Klettersteig am Rhein. Tipp: Immer mit dem Rucksack trainieren, den ihr in den Alpen tragt.</p></div></header>
    <div class="map-box reveal" id="tmap"></div>
    <section class="section"><div class="grid grid--3">${TRAINING.map((s, i) => `<div class="card spot reveal" style="--i:${i % 3}">
      <div class="spot__top"><h3>${esc(s.name)}</h3><span class="chip">${esc(s.tag)}</span></div>
      <div class="chips">${s.km ? `<span class="chip">${icon("route")}${s.km} km</span>` : ""}${s.hm ? `<span class="chip">${icon("up")}${num(s.hm)} Hm</span>` : ""}<span class="chip">${icon("clock")}${esc(s.time)}</span><span class="chip">${icon("car")}${esc(s.drive)}</span></div>
      <p>${esc(s.text)}</p>
      <a class="link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lon}">Auf der Karte ${icon("external")}</a></div>`).join("")}</div></section>
    <section class="section"><div class="card reveal"><h3 style="margin-bottom:12px">Faustregel für die Kondition</h3>
      <p class="muted">Wer im Siebengebirge 1000 Höhenmeter mit 8–10 kg Rucksack locker in einem Tag schafft, ist bereit für Zwei-Tages-Hüttentouren. Für den Großglockner: zweimal hintereinander 1500 Hm an aufeinanderfolgenden Tagen – das ist der Gipfeltag nach der Hüttennacht.</p></div></section>
    <section class="section"><div class="section__head"><div><h2>Fahrplan zum Großglockner</h2><p>Jede Etappe baut auf der vorherigen auf.</p></div></div>${roadmapHtml(done, ROADMAP.findIndex((r) => !r.peaks.some((id) => done.has(id))))}</section>
    ${foot()}</div>`;
  makeMap($("#tmap"), { center: [50.7, 7.3], zoom: 9 }).then(({ L, map }) => {
    L.marker([HOME.lat, HOME.lon], { icon: marker(L, "#fff", "⌂", "mk--home") }).addTo(map).bindPopup("<b>Zuhause</b>Hennef");
    const pts = TRAINING.map((s, i) => {
      L.marker([s.lat, s.lon], { icon: marker(L, "#39E0FF", i + 1, "mk--train") }).addTo(map).bindPopup(`<b>${esc(s.name)}</b>${esc(s.tag)} · ${esc(s.drive)}`);
      return [s.lat, s.lon];
    });
    map.fitBounds([...pts, [HOME.lat, HOME.lon]], { padding: [40, 40] });
  }).catch(fail);
}

// ---------------------------------------------------------------------------------------------
// Wissen
// ---------------------------------------------------------------------------------------------
function knowView() {
  view.innerHTML = `<div class="wrap">
    <header class="page-head"><div><div class="kicker reveal">${icon("book")}Wissen</div><h1 class="reveal" style="--i:1">Was man <span class="grad-text">wissen muss.</span></h1>
      <p class="reveal" style="--i:2">Alpenverein, Skalen, Notfall, Wetter, Höhe, Zelten – kurz und ehrlich.</p></div></header>
    <div class="stack">${KNOW.map((k, i) => `<details class="card know reveal" style="--i:${i}" ${i === 0 ? "open" : ""}><summary><span class="sleep__ic">${icon(k.icon)}</span><div><h3>${esc(k.title)}</h3><p>${esc(k.text)}</p></div></summary>
      <ul>${k.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul></details>`).join("")}</div>
    <section class="section"><div class="hint">${icon("info")}<span>Diese Seite ersetzt keinen Kurs und keinen Bergführer. Für Gletscher und den Großglockner: Hochtourenkurs beim Alpenverein oder mit Bergführer gehen.</span></div></section>
    ${foot()}</div>`;
}

// ---------------------------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------------------------
(async function boot() {
  try {
    await reload();
    shell();
    render();
  } catch (e) {
    view.innerHTML = `<div class="wrap"><div class="empty" style="margin-top:80px">${icon("alert")}<p>${esc(e.message)}</p><a class="btn btn--grad" href="${MAIN}/app">Zum Dashboard</a></div></div>`;
  } finally {
    $("#boot").classList.add("is-gone");
  }
})();
