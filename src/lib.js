// Hilfsfunktionen: Antworten, Cookies, Hashes, TOTP (Authenticator-Codes), Rate-Limits.

const enc = new TextEncoder();

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

export const redirect = (location, status = 302) => new Response(null, { status, headers: { location } });

export function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

export function randomToken(bytes = 32) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sha256(text) {
  const h = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// IP-Adressen werden nie im Klartext gespeichert, nur als Tages-Hash für Rate-Limits.
export async function ipHash(request) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  return (await sha256(`ip:${ip}:${new Date().toISOString().slice(0, 10)}`)).slice(0, 32);
}

export async function readJson(request, maxBytes = 20000) {
  const len = Number(request.headers.get("content-length") || 0);
  if (len > maxBytes) throw new HttpError(413, "Anfrage zu groß.");
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, "Anfrage zu groß.");
  try {
    const data = JSON.parse(text || "{}");
    return data && typeof data === "object" ? data : {};
  } catch {
    throw new HttpError(400, "Ungültige Anfrage.");
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ---------- TOTP (RFC 6238), kompatibel mit Google Authenticator, Microsoft Authenticator, 1Password … ----------

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes) {
  let bits = 0, value = 0, out = "";
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(text) {
  let bits = 0, value = 0;
  const out = [];
  for (const ch of text.toUpperCase().replace(/[^A-Z2-7]/g, "")) {
    value = ((value << 5) | B32.indexOf(ch)) & 0xffff;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export const newTotpSecret = () => base32Encode(crypto.getRandomValues(new Uint8Array(20)));

async function hotp(secretB32, counter) {
  const key = await crypto.subtle.importKey("raw", base32Decode(secretB32), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const msg = new DataView(new ArrayBuffer(8));
  msg.setUint32(0, Math.floor(counter / 2 ** 32));
  msg.setUint32(4, counter >>> 0);
  const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg.buffer));
  const o = h[19] & 15;
  const num = (((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1_000_000;
  return String(num).padStart(6, "0");
}

function sameString(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Prüft den Code mit ±30 Sekunden Toleranz. Gibt den genutzten Zeitschritt zurück (oder null).
// Schritte <= lastStep werden abgelehnt: jeder Code funktioniert genau einmal.
export async function verifyTotp(secretB32, code, lastStep = 0) {
  if (!/^\d{6}$/.test(code)) return null;
  const now = Math.floor(Date.now() / 30000);
  for (const step of [now, now - 1, now + 1]) {
    if (step <= lastStep) continue;
    if (sameString(await hotp(secretB32, step), code)) return step;
  }
  return null;
}

// ---------- Einmal-Passwörter: leicht abzutippen, z. B. "Tiger-Wolke-4821" ----------

const WORDS = (
  "Apfel Anker Ballon Banane Berg Birne Blitz Blume Boot Brot Burg Dach Drache Eule Fahne Falke Feder Fels Fisch " +
  "Flamme Fluss Frosch Fuchs Gabel Garten Geist Gipfel Glocke Gold Gurke Hafen Hammer Hase Herz Himmel Hirsch Honig " +
  "Hund Insel Jacke Kaffee Kaktus Kamel Kanu Karte Katze Kerze Kiwi Koala Komet Krone Kugel Lampe Laser Leiter Limo " +
  "Linse Lotse Luchs Mango Mantel Marmor Maus Melone Mond Motor Nebel Nudel Ofen Orgel Otter Palme Panda Papier " +
  "Pinguin Pirat Pizza Planet Pudel Quelle Rabe Rakete Regen Ritter Robbe Roboter Rose Sattel Schaf Schiff Schnee " +
  "Sonne Stern Sturm Tafel Tiger Tomate Turm Vogel Vulkan Wal Wald Welle Wolke Wolf Zebra Zelt Zitrone Zucker"
).split(" ");

const randomInt = (max) => crypto.getRandomValues(new Uint32Array(1))[0] % max;

export function newPassword() {
  let a = WORDS[randomInt(WORDS.length)], b;
  do b = WORDS[randomInt(WORDS.length)]; while (b === a);
  return `${a}-${b}-${1000 + randomInt(9000)}`;
}

// Groß-/Kleinschreibung, Leerzeichen und Bindestriche spielen beim Eintippen keine Rolle
export const normPassword = (p) => String(p || "").toLowerCase().replace(/[^a-z0-9]/g, "");

export function samePassword(a, b) {
  return sameString(normPassword(a), normPassword(b)) && normPassword(a).length > 0;
}

// ---------- Rate-Limits (feste Zeitfenster in D1) ----------

export async function isLimited(db, key, limit, windowMs) {
  const row = await db.prepare("SELECT count, window_start FROM rate_limits WHERE key = ?").bind(key).first();
  return !!row && Date.now() - row.window_start < windowMs && row.count >= limit;
}

export async function countHit(db, key, windowMs) {
  const now = Date.now();
  await db
    .prepare(
      `INSERT INTO rate_limits (key, count, window_start) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN ?2 - window_start >= ?3 THEN 1 ELSE count + 1 END,
         window_start = CASE WHEN ?2 - window_start >= ?3 THEN ?2 ELSE window_start END`
    )
    .bind(key, now, windowMs)
    .run();
}

export const clearHits = (db, key) => db.prepare("DELETE FROM rate_limits WHERE key = ?").bind(key).run();
