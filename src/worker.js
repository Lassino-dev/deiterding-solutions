// Deiterding Solutions – ein Worker für alles:
//   /                 One-Pager (statisch, öffentlich)
//   /login            Anmeldung mit Name + Authenticator-Code
//   /einrichten#…     Einmal-Link: Authenticator-App verbinden
//   /app              Dashboard mit den eigenen Apps (+ Verwaltung für Admins)   → nur angemeldet
//   /apps/<slug>/…    Die einzelnen Apps (Ordner apps/)                            → nur angemeldet + freigegeben
//   /api/…            JSON-API
//   mountains.…       App "Mountains" auf eigener Subdomain (Ordner apps/mountains/)   → nur angemeldet + freigegeben
import qrcode from "qrcode-generator";
import { mountainsApi, AVATAR_PRESETS } from "./mountains.js";
import {
  json, redirect, getCookie, randomToken, sha256, ipHash, readJson, HttpError,
  newTotpSecret, verifyTotp, isLimited, countHit, clearHits, newPassword, samePassword,
} from "./lib.js";

const HOST = "deiterding-solutions.de";
const MT_HOST = `mountains.${HOST}`; // eigene Subdomain, teilt sich aber die Anmeldung
const COOKIE = "ds_session";
const DAY = 86400000;
const SESSION_DAYS = 365;          // angemeldet bleiben mit Authenticator: ein Jahr (verlängert sich bei Nutzung)
const PASSWORD_SESSION_DAYS = 30;  // angemeldet bleiben mit Einmal-Passwort: 30 Tage (verlängert sich bei Nutzung)
const PASSWORD_VALID_DAYS = 14;    // ein nicht benutztes Einmal-Passwort verfällt nach 14 Tagen
const SETUP_DAYS = 7;              // Einrichtungs-Links gelten 7 Tage
const LOGIN_WINDOW = 15 * 60000;   // Fehlversuche zählen 15 Minuten
const TOPICS = ["projekt", "hilfe", "erstgespraech", "sonstiges"];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // http:// und www.* → https://deiterding-solutions.de
    const isWww = url.hostname === `www.${HOST}`;
    // (lokal mit "npm run dev" ist DEV gesetzt – dort gibt es kein https)
    const isHttp = !env.DEV && url.protocol === "http:" && url.hostname.endsWith(HOST);
    if (isWww || isHttp) {
      if (isWww) url.hostname = HOST;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    let res;
    try {
      res = await route(request, env, url);
    } catch (err) {
      if (err instanceof HttpError) res = json({ error: err.message }, err.status);
      else {
        console.error(err);
        res = json({ error: "Da ist etwas schiefgelaufen. Bitte später erneut versuchen." }, 500);
      }
    }
    return withSecurityHeaders(res, url);
  },
};

// ---------------------------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------------------------

async function route(request, env, url) {
  const path = url.pathname;

  if (path.startsWith("/api/")) return api(request, env, url);

  // mountains.deiterding-solutions.de → Dateien aus apps/mountains/, nur angemeldet + freigegeben
  if (url.hostname === MT_HOST) {
    if (path.startsWith("/assets/")) return env.ASSETS.fetch(request);
    const user = await currentUser(request, env);
    if (!user) return redirect(`https://${HOST}/login?weiter=${encodeURIComponent(url.href)}`);
    if (!(await canOpen(env, user, "mountains"))) return noMountainsAccess(user);
    return env.ASSETS.fetch(new Request(new URL(`/apps/mountains${path}`, url), { headers: request.headers }));
  }
  // Auf der Hauptdomain: /apps/mountains/ → Subdomain (lokal beim Entwickeln bleibt es unter /apps/mountains/)
  if (!env.DEV && (path === "/apps/mountains" || path.startsWith("/apps/mountains/"))) {
    return redirect(`https://${MT_HOST}${path.slice("/apps/mountains".length) || "/"}${url.search}`, 301);
  }

  // Interne Dateien nie direkt ausliefern
  if (path === "/private" || path.startsWith("/private/")) return notFound(env, url);

  if (path === "/app" || path === "/app/") {
    const user = await currentUser(request, env);
    if (!user) return redirect("/login");
    return env.ASSETS.fetch(new Request(new URL("/private/app", url), { headers: request.headers }));
  }

  if (path === "/apps" || path.startsWith("/apps/")) {
    const user = await currentUser(request, env);
    if (!user) return redirect(`/login?weiter=${encodeURIComponent(path)}`);
    const slug = path.split("/")[2];
    if (!slug || !(await canOpen(env, user, slug))) return redirect("/app");
    return env.ASSETS.fetch(request);
  }

  if (path === "/login" || path === "/login/") {
    if (await currentUser(request, env)) {
      // Ältere Cookies galten nur für die Hauptdomain: einmal neu ausstellen, damit sie auch auf mountains.… gelten
      const headers = { location: safeNext(url.searchParams.get("weiter")) };
      headers["set-cookie"] = sessionCookie(getCookie(request, COOKIE), SESSION_DAYS * 86400, env);
      return new Response(null, { status: 302, headers });
    }
  }

  return env.ASSETS.fetch(request);
}

function notFound(env, url) {
  return env.ASSETS.fetch(new Request(new URL("/__nicht-vorhanden__", url)));
}

async function api(request, env, url) {
  const path = url.pathname;
  const method = request.method;

  // Schutz gegen Cross-Site-Anfragen: Schreibende Anfragen nur von der eigenen Seite
  if (method !== "GET" && method !== "HEAD") {
    const origin = request.headers.get("origin");
    if (origin !== url.origin) throw new HttpError(403, "Nicht erlaubt.");
  }

  if (path === "/api/contact" && method === "POST") return contact(request, env);
  if (path === "/api/login" && method === "POST") return login(request, env);
  if (path === "/api/logout" && method === "POST") return logout(request, env);
  if (path === "/api/setup/start" && method === "POST") return setupStart(request, env);
  if (path === "/api/setup/finish" && method === "POST") return setupFinish(request, env);

  const user = await currentUser(request, env);
  if (!user) throw new HttpError(401, "Bitte anmelden.");

  if (path === "/api/me" && method === "GET") return me(env, user);

  if (path.startsWith("/api/mountains/")) {
    if (!(await canOpen(env, user, "mountains"))) throw new HttpError(403, "Kein Zugang zu Mountains.");
    return mountainsApi(request, env, url, user);
  }

  if (path.startsWith("/api/admin/")) {
    if (user.role !== "admin") throw new HttpError(403, "Nur für Admins.");
    return admin(request, env, url, user);
  }

  throw new HttpError(404, "Nicht gefunden.");
}

// ---------------------------------------------------------------------------------------------
// Sitzungen
// ---------------------------------------------------------------------------------------------

async function currentUser(request, env) {
  if (request.__user !== undefined) return request.__user;
  let user = null;
  const token = getCookie(request, COOKIE);
  if (token && token.length >= 40) {
    const idHash = await sha256(token);
    const row = await env.DB.prepare(
      `SELECT u.id, u.name, u.display_name, u.role, u.avatar, s.last_seen, s.id_hash, s.days
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id_hash = ? AND s.expires_at > ?`
    ).bind(idHash, Date.now()).first();
    if (row) {
      user = row;
      // Höchstens einmal am Tag: "zuletzt gesehen" aktualisieren und Laufzeit verlängern
      // (das Cookie selbst läuft länger; maßgeblich ist das Ablaufdatum in der Datenbank)
      if (Date.now() - row.last_seen > DAY) {
        await env.DB.prepare("UPDATE sessions SET last_seen = ?, expires_at = ? WHERE id_hash = ?")
          .bind(Date.now(), Date.now() + row.days * DAY, idHash).run();
      }
    }
  }
  try { request.__user = user; } catch {}
  return user;
}

async function createSession(env, request, userId, days = SESSION_DAYS) {
  const token = randomToken(32);
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO sessions (id_hash, user_id, created_at, last_seen, expires_at, device, days) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(await sha256(token), userId, now, now, now + days * DAY, deviceName(request), days).run();
  // Cookie hält ein Jahr; ob die Anmeldung noch gilt, entscheidet die Datenbank (30 bzw. 365 Tage seit letzter Nutzung)
  return sessionCookie(token, SESSION_DAYS * 86400, env);
}

// Live gilt das Cookie für deiterding-solutions.de UND die Subdomains (mountains.…), lokal nur für den Host.
function sessionCookie(value, maxAge, env) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax${env.DEV ? "" : `; Domain=${HOST}`}`;
}

// Wohin nach dem Login? Nur eigene Apps, sonst Dashboard.
function safeNext(v) {
  if (typeof v !== "string") return "/app";
  if (/^\/apps\/[\w-]+/.test(v) && !v.includes("//") && !v.includes("\\")) return v;
  if (v.startsWith(`https://${MT_HOST}/`)) return v;
  return "/app";
}

// Angemeldet, aber (noch) nicht für Mountains freigeschaltet: klar sagen statt still umzuleiten
function noMountainsAccess(user) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const html = `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mountains – noch kein Zugang</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#e8eef5;
background:radial-gradient(1200px 600px at 50% 120%,#1c3550 0%,transparent 60%),linear-gradient(180deg,#070b12,#0c1522)}
.card{max-width:440px;width:100%;text-align:center;padding:40px 32px;border-radius:24px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);backdrop-filter:blur(12px);box-shadow:0 30px 80px rgba(0,0,0,.45)}
svg{width:72px;height:72px;margin-bottom:18px}h1{font-size:1.5rem;margin:0 0 8px;letter-spacing:-.01em}p{margin:0 0 26px;color:#9fb0c3}
a{display:inline-flex;gap:8px;align-items:center;padding:12px 22px;border-radius:999px;background:#e8eef5;color:#0b1320;text-decoration:none;font-weight:600}
a:hover{background:#fff}
</style></head><body><main class="card">
<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M4 54 24 18l10 16 8-10 18 30Z" fill="#1d3a57" stroke="#7fb4e6" stroke-width="2.5" stroke-linejoin="round"/><path d="m24 18-5 9 5-2 4 3Z" fill="#e8eef5"/><circle cx="48" cy="14" r="5" fill="#f4c66b"/></svg>
<h1>Hallo ${esc(user.display_name || user.name)}, fast geschafft!</h1>
<p>Du bist angemeldet, aber für Mountains noch nicht freigeschaltet. Sag Lasse kurz Bescheid – sobald er dich freigibt, lädst du diese Seite einfach neu.</p>
<a href="https://${HOST}/app">Zum Dashboard</a>
</main></body></html>`;
  return new Response(html, { status: 403, headers: { "content-type": "text/html; charset=utf-8" } });
}

function deviceName(request) {
  const ua = request.headers.get("user-agent") || "";
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows"
    : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Unbekannt";
  const br = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome"
    : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} · ${os}`;
}

// ---------------------------------------------------------------------------------------------
// Login, Logout, Einrichtung
// ---------------------------------------------------------------------------------------------

const normName = (n) => String(n || "").trim().toLowerCase().slice(0, 40);

async function login(request, env) {
  const body = await readJson(request);
  const name = normName(body.name);
  const code = String(body.code || "").replace(/\s/g, "");
  const ipKey = `login-ip:${await ipHash(request)}`;
  const userKey = `login-user:${name}`;

  if ((await isLimited(env.DB, userKey, 5, LOGIN_WINDOW)) || (await isLimited(env.DB, ipKey, 20, LOGIN_WINDOW))) {
    throw new HttpError(429, "Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen.");
  }

  const user = name
    ? await env.DB.prepare("SELECT id, totp_secret, totp_last_step FROM users WHERE name = ?").bind(name).first()
    : null;
  const usePassword = body.method === "password";
  let days = SESSION_DAYS;

  if (usePassword) {
    // Einmal-Passwort: muss existieren, darf nicht abgelaufen sein, wird beim Benutzen gelöscht
    const pw = user
      ? await env.DB.prepare("SELECT code FROM login_codes WHERE user_id = ? AND expires_at > ?").bind(user.id, Date.now()).first()
      : null;
    // Löschen mit Bedingung: Wenn zwei Anmeldungen gleichzeitig kommen, gewinnt nur eine
    const used = pw && samePassword(pw.code, body.password)
      ? await env.DB.prepare("DELETE FROM login_codes WHERE user_id = ? AND code = ?").bind(user.id, pw.code).run()
      : null;
    if (!used?.meta?.changes) {
      await countHit(env.DB, userKey, LOGIN_WINDOW);
      await countHit(env.DB, ipKey, LOGIN_WINDOW);
      throw new HttpError(401, "Name oder Passwort stimmt nicht – oder das Passwort wurde schon benutzt. Frag Lasse nach einem neuen.");
    }
    days = PASSWORD_SESSION_DAYS;
    await env.DB.prepare("UPDATE users SET last_login = ? WHERE id = ?").bind(Date.now(), user.id).run();
  } else {
    const step = user?.totp_secret ? await verifyTotp(user.totp_secret, code, user.totp_last_step) : null;
    if (step === null) {
      await countHit(env.DB, userKey, LOGIN_WINDOW);
      await countHit(env.DB, ipKey, LOGIN_WINDOW);
      throw new HttpError(401, "Name oder Code stimmt nicht.");
    }
    await env.DB.prepare("UPDATE users SET totp_last_step = ?, last_login = ? WHERE id = ?").bind(step, Date.now(), user.id).run();
  }

  await clearHits(env.DB, userKey);
  const cookie = await createSession(env, request, user.id, days);
  return json({ ok: true, next: safeNext(body.next) }, 200, { "set-cookie": cookie });
}

async function logout(request, env) {
  const token = getCookie(request, COOKIE);
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE id_hash = ?").bind(await sha256(token)).run();
  // Beide Varianten löschen: mit Domain (neu) und ohne (ältere Cookies)
  const res = json({ ok: true });
  res.headers.append("set-cookie", sessionCookie("", 0, env));
  res.headers.append("set-cookie", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  return res;
}

async function setupRow(request, env, body) {
  const ipKey = `setup-ip:${await ipHash(request)}`;
  if (await isLimited(env.DB, ipKey, 20, LOGIN_WINDOW)) throw new HttpError(429, "Zu viele Versuche. Bitte später erneut versuchen.");
  const token = String(body.token || "");
  const row = token.length >= 30
    ? await env.DB.prepare(
        `SELECT t.token_hash, t.pending_secret, u.id AS user_id, u.name, u.display_name
           FROM setup_tokens t JOIN users u ON u.id = t.user_id
          WHERE t.token_hash = ? AND t.expires_at > ?`
      ).bind(await sha256(token), Date.now()).first()
    : null;
  if (!row) {
    await countHit(env.DB, ipKey, LOGIN_WINDOW);
    throw new HttpError(404, "Dieser Einrichtungs-Link ist ungültig oder abgelaufen. Bitte frag Lasse nach einem neuen.");
  }
  return row;
}

async function setupStart(request, env) {
  const row = await setupRow(request, env, await readJson(request));
  let secret = row.pending_secret;
  if (!secret) {
    secret = newTotpSecret();
    await env.DB.prepare("UPDATE setup_tokens SET pending_secret = ? WHERE token_hash = ?").bind(secret, row.token_hash).run();
  }
  const issuer = "Deiterding Solutions";
  const otpauth = `otpauth://totp/${encodeURIComponent(`${issuer}:${row.name}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
  const qr = qrcode(0, "M");
  qr.addData(otpauth);
  qr.make();
  return json({ name: row.name, displayName: row.display_name, secret, otpauth, qr: qr.createSvgTag({ cellSize: 6, margin: 3, scalable: true }) });
}

async function setupFinish(request, env) {
  const body = await readJson(request);
  const row = await setupRow(request, env, body);
  if (!row.pending_secret) throw new HttpError(400, "Bitte die Seite neu laden.");
  const step = await verifyTotp(row.pending_secret, String(body.code || "").replace(/\s/g, ""), 0);
  if (step === null) {
    await countHit(env.DB, `setup-ip:${await ipHash(request)}`, LOGIN_WINDOW);
    throw new HttpError(400, "Der Code passt nicht. Prüf, ob die Uhrzeit am Handy stimmt, und versuch den nächsten Code.");
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET totp_secret = ?, totp_last_step = ?, last_login = ? WHERE id = ?")
      .bind(row.pending_secret, step, Date.now(), row.user_id),
    env.DB.prepare("DELETE FROM setup_tokens WHERE user_id = ?").bind(row.user_id),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(row.user_id),
  ]);
  const cookie = await createSession(env, request, row.user_id);
  return json({ ok: true, next: "/app" }, 200, { "set-cookie": cookie });
}

// ---------------------------------------------------------------------------------------------
// Dashboard-Daten
// ---------------------------------------------------------------------------------------------

async function appsFor(env, user) {
  const q = user.role === "admin"
    ? env.DB.prepare("SELECT * FROM apps ORDER BY sort, name")
    : env.DB.prepare(
        `SELECT * FROM apps WHERE everyone = 1
            OR slug IN (SELECT slug FROM app_access WHERE user_id = ?)
          ORDER BY sort, name`
      ).bind(user.id);
  return (await q.all()).results;
}

async function canOpen(env, user, slug) {
  const app = await env.DB.prepare("SELECT slug, everyone FROM apps WHERE slug = ?").bind(slug).first();
  if (!app) return false;
  if (user.role === "admin" || app.everyone) return true;
  return !!(await env.DB.prepare("SELECT 1 FROM app_access WHERE slug = ? AND user_id = ?").bind(slug, user.id).first());
}

async function me(env, user) {
  const apps = await appsFor(env, user);
  const unread = user.role === "admin"
    ? (await env.DB.prepare("SELECT COUNT(*) AS n FROM messages WHERE is_read = 0").first()).n
    : 0;
  return json({
    user: { name: user.name, displayName: user.display_name, role: user.role, avatar: user.avatar || null },
    apps: apps.map(({ slug, name, description, icon, url }) => ({ slug, name, description, icon, url })),
    unread,
  });
}

// ---------------------------------------------------------------------------------------------
// Kontaktformular
// ---------------------------------------------------------------------------------------------

async function contact(request, env) {
  const b = await readJson(request);
  // Honeypot-Feld (für Menschen unsichtbar) und Mindest-Ausfüllzeit: Bots bekommen ein stilles "ok"
  if (b.website || Date.now() - Number(b.t || 0) < 2500) return json({ ok: true });

  const name = String(b.name || "").trim().slice(0, 100);
  const email = String(b.email || "").trim().slice(0, 200);
  const topic = TOPICS.includes(b.topic) ? b.topic : "sonstiges";
  const message = String(b.message || "").trim().slice(0, 5000);
  const lang = b.lang === "en" ? "en" : "de";
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
    throw new HttpError(400, lang === "en" ? "Please fill in name, email and message." : "Bitte Name, E-Mail und Nachricht ausfüllen.");
  }

  const key = `contact:${await ipHash(request)}`;
  if (await isLimited(env.DB, key, 5, 3600000)) {
    throw new HttpError(429, lang === "en" ? "Too many messages. Please try again later or send an email." : "Zu viele Nachrichten. Bitte später erneut versuchen oder direkt eine E-Mail schreiben.");
  }
  await countHit(env.DB, key, 3600000);
  await env.DB.prepare("INSERT INTO messages (name, email, topic, message, lang, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(name, email, topic, message, lang, Date.now()).run();
  return json({ ok: true });
}

// ---------------------------------------------------------------------------------------------
// Verwaltung (nur Admin)
// ---------------------------------------------------------------------------------------------

async function newSetupLink(env, url, userId) {
  const token = randomToken(32);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM setup_tokens WHERE user_id = ?").bind(userId),
    env.DB.prepare("INSERT INTO setup_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(await sha256(token), userId, Date.now() + SETUP_DAYS * DAY),
  ]);
  return `${url.origin}/einrichten#${token}`;
}

async function newLoginPassword(env, userId) {
  const code = newPassword();
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO login_codes (user_id, code, created_at, expires_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET code = excluded.code, created_at = excluded.created_at, expires_at = excluded.expires_at`
  ).bind(userId, code, now, now + PASSWORD_VALID_DAYS * DAY).run();
  return code;
}

async function admin(request, env, url, me) {
  const path = url.pathname.slice("/api/admin".length);
  const DB = env.DB;

  if (path === "/overview" && request.method === "GET") {
    const [users, apps, access, messages, sessions, codes] = await Promise.all([
      DB.prepare(`SELECT id, name, display_name, role, avatar, created_at, last_login, totp_secret IS NOT NULL AS ready,
                         (SELECT MAX(expires_at) FROM setup_tokens t WHERE t.user_id = users.id) AS setup_expires
                    FROM users ORDER BY role = 'admin' DESC, display_name`).all(),
      DB.prepare("SELECT * FROM apps ORDER BY sort, name").all(),
      DB.prepare("SELECT slug, user_id FROM app_access").all(),
      DB.prepare("SELECT * FROM messages ORDER BY created_at DESC LIMIT 200").all(),
      DB.prepare("SELECT user_id, device, last_seen, created_at, expires_at, days FROM sessions WHERE expires_at > ? ORDER BY last_seen DESC").bind(Date.now()).all(),
      DB.prepare("SELECT user_id, code, created_at, expires_at FROM login_codes WHERE expires_at > ?").bind(Date.now()).all(),
    ]);
    return json({
      users: users.results, apps: apps.results, access: access.results, messages: messages.results,
      sessions: sessions.results, codes: codes.results, loginUrl: `${url.origin}/login`,
    });
  }

  if (request.method !== "POST") throw new HttpError(404, "Nicht gefunden.");
  // Profilbilder brauchen mehr Platz als die übrigen Admin-Aufrufe
  const b = await readJson(request, url.pathname.endsWith("/users/avatar") ? 130000 : 20000);
  const id = Number(b.id);

  switch (path) {
    case "/users": {
      const name = normName(b.name).replace(/[^a-z0-9._-]/g, "");
      const display = String(b.displayName || b.name || "").trim().slice(0, 60);
      if (name.length < 2 || !display) throw new HttpError(400, "Name fehlt (mind. 2 Zeichen, nur a–z, 0–9, . _ -).");
      if (await DB.prepare("SELECT 1 FROM users WHERE name = ?").bind(name).first()) throw new HttpError(409, "Diesen Login-Namen gibt es schon.");
      const role = b.role === "admin" ? "admin" : "user";
      // Für die Crew gibt es fertige Avatare (Login-Name = Avatar-Name)
      const avatar = AVATAR_PRESETS.includes(name) ? `preset:${name}` : null;
      const r = await DB.prepare("INSERT INTO users (name, display_name, role, created_at, avatar) VALUES (?, ?, ?, ?, ?)")
        .bind(name, display, role, Date.now(), avatar).run();
      const id = r.meta.last_row_id;
      if (b.method === "app") return json({ ok: true, name, setupUrl: await newSetupLink(env, url, id) });
      return json({ ok: true, name, password: await newLoginPassword(env, id) });
    }
    case "/users/password": {
      if (!(await DB.prepare("SELECT 1 FROM users WHERE id = ?").bind(id).first())) throw new HttpError(404, "Unbekannt.");
      return json({ ok: true, password: await newLoginPassword(env, id) });
    }
    case "/users/password/delete": {
      await DB.prepare("DELETE FROM login_codes WHERE user_id = ?").bind(id).run();
      return json({ ok: true });
    }
    case "/users/reset": {
      if (!(await DB.prepare("SELECT 1 FROM users WHERE id = ?").bind(id).first())) throw new HttpError(404, "Unbekannt.");
      if (id === me.id) throw new HttpError(400, "Den eigenen Zugang bitte nicht zurücksetzen – sonst sperrst du dich aus.");
      await DB.batch([
        DB.prepare("UPDATE users SET totp_secret = NULL, totp_last_step = 0 WHERE id = ?").bind(id),
        DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
      ]);
      return json({ ok: true, setupUrl: await newSetupLink(env, url, id) });
    }
    case "/users/avatar": {
      // Profilbild vergibt nur der Admin: ein fertiger Avatar oder ein kleines, im Browser verkleinertes Bild
      const a = b.avatar == null || b.avatar === "" ? null : String(b.avatar);
      const okPreset = a && /^preset:[a-z0-9-]+$/.test(a) && AVATAR_PRESETS.includes(a.slice(7));
      const okImage = a && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a) && a.length <= 120000;
      if (a && !okPreset && !okImage) throw new HttpError(400, "Bild zu groß oder unbekanntes Format.");
      await DB.prepare("UPDATE users SET avatar = ? WHERE id = ?").bind(a, id).run();
      return json({ ok: true });
    }
    case "/users/logout": {
      await DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id).run();
      return json({ ok: true });
    }
    case "/users/delete": {
      if (id === me.id) throw new HttpError(400, "Du kannst dich nicht selbst löschen.");
      await DB.batch([
        DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(id),
        DB.prepare("DELETE FROM setup_tokens WHERE user_id = ?").bind(id),
        DB.prepare("DELETE FROM login_codes WHERE user_id = ?").bind(id),
        DB.prepare("DELETE FROM app_access WHERE user_id = ?").bind(id),
        DB.prepare("DELETE FROM users WHERE id = ?").bind(id),
      ]);
      return json({ ok: true });
    }
    case "/apps": {
      const slug = String(b.slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
      const name = String(b.name || "").trim().slice(0, 60);
      const urlField = String(b.url || "").trim() || `/apps/${slug}/`;
      if (!slug || !name) throw new HttpError(400, "Kürzel und Name sind Pflicht.");
      if (!/^\/apps\/[a-z0-9-]+\//.test(urlField) && !/^https:\/\//.test(urlField)) throw new HttpError(400, "Adresse muss mit /apps/… oder https:// beginnen.");
      await DB.prepare(
        `INSERT INTO apps (slug, name, description, icon, url, everyone, sort) VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET name = excluded.name, description = excluded.description, icon = excluded.icon,
           url = excluded.url, everyone = excluded.everyone, sort = excluded.sort`
      ).bind(slug, name, String(b.description || "").slice(0, 200), String(b.icon || "✨").slice(0, 8), urlField,
        b.everyone ? 1 : 0, Number.isFinite(Number(b.sort)) ? Number(b.sort) : 100).run();
      return json({ ok: true });
    }
    case "/apps/delete": {
      await DB.batch([
        DB.prepare("DELETE FROM app_access WHERE slug = ?").bind(String(b.slug)),
        DB.prepare("DELETE FROM apps WHERE slug = ?").bind(String(b.slug)),
      ]);
      return json({ ok: true });
    }
    case "/access": {
      const q = b.allow
        ? DB.prepare("INSERT OR IGNORE INTO app_access (slug, user_id) VALUES (?, ?)")
        : DB.prepare("DELETE FROM app_access WHERE slug = ? AND user_id = ?");
      await q.bind(String(b.slug), Number(b.userId)).run();
      return json({ ok: true });
    }
    case "/messages/read": {
      await DB.prepare("UPDATE messages SET is_read = ? WHERE id = ?").bind(b.read ? 1 : 0, id).run();
      return json({ ok: true });
    }
    case "/messages/delete": {
      await DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }
  }
  throw new HttpError(404, "Nicht gefunden.");
}

// ---------------------------------------------------------------------------------------------
// Sicherheits-Header
// ---------------------------------------------------------------------------------------------

function withSecurityHeaders(res, url) {
  const r = new Response(res.body, res);
  const h = r.headers;
  const path = url.pathname;
  const isMountains = url.hostname === MT_HOST || path.startsWith("/apps/mountains/");
  const isApp = isMountains || path.startsWith("/apps/");
  const isPrivate = isApp || path.startsWith("/app") || path.startsWith("/api/") || path.startsWith("/einrichten") || path.startsWith("/login");

  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  if (url.protocol === "https:") h.set("Strict-Transport-Security", "max-age=31536000");

  // Apps dürfen Inline-Skripte nutzen (bequemer zum Basteln), die Hauptseite und der Login nicht.
  // Mountains lädt Kartenkacheln, Satellitenbilder und Höhendaten von außen (nur im Login-Bereich)
  const tiles = "https://*.tile.opentopomap.org https://tiles.maps.eox.at https://s3.amazonaws.com";
  h.set(
    "Content-Security-Policy",
    isMountains
      ? `default-src 'self'; img-src 'self' data: blob: ${tiles}; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' ${tiles}; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
      : isApp
      ? "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'"
      : "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );
  if (!isApp) h.set("X-Frame-Options", "DENY");
  if (isPrivate) {
    h.set("Cache-Control", "no-store");
    h.set("X-Robots-Tag", "noindex, nofollow");
  }
  return r;
}
