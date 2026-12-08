// API der App "Mountains" (/api/mountains/…). Zugang wird im Worker geprüft (canOpen "mountains").
import { json, readJson, HttpError } from "./lib.js";

// Fertige Avatare (Dateien in assets/avatars/<name>.svg). Vergeben kann sie nur der Admin.
export const AVATAR_PRESETS = ["lasse", "leon", "levin", "steinbock", "adler", "murmel"];

const KINDS = ["tag", "wochenende", "lang", "woche"];
const SLEEP = ["huette", "camping", "auto", "zelt", "unterkunft", ""];
const STATUS = ["idee", "geplant", "fix", "erledigt"];
const RSVP = ["dabei", "vielleicht", "nein"];

const slug = (v) => {
  const s = String(v || "").toLowerCase();
  if (!/^[a-z0-9-]{1,40}$/.test(s)) throw new HttpError(400, "Unbekanntes Ziel.");
  return s;
};
const item = (v) => {
  const s = String(v || "").trim().slice(0, 60);
  if (!s) throw new HttpError(400, "Teil fehlt.");
  return s;
};
const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);
const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);

export async function mountainsApi(request, env, url, user) {
  const DB = env.DB;
  const path = url.pathname.slice("/api/mountains".length);

  if (path === "/state" && request.method === "GET") {
    const [people, tours, tp, shared, mine, wishes, summits] = await Promise.all([
      DB.prepare(
        `SELECT id, name, display_name AS displayName, avatar FROM users
          WHERE role = 'admin'
             OR (SELECT everyone FROM apps WHERE slug = 'mountains') = 1
             OR id IN (SELECT user_id FROM app_access WHERE slug = 'mountains')
          ORDER BY display_name`
      ).all(),
      DB.prepare("SELECT * FROM mt_tours ORDER BY COALESCE(start_date, '9999'), created_at").all(),
      DB.prepare("SELECT tour_id, user_id, status FROM mt_tour_people").all(),
      DB.prepare("SELECT tour_id, item, carrier FROM mt_tour_shared").all(),
      DB.prepare("SELECT tour_id, item FROM mt_tour_items WHERE user_id = ?").bind(user.id).all(),
      DB.prepare("SELECT peak, user_id FROM mt_wishes").all(),
      DB.prepare("SELECT peak, user_id, date FROM mt_summits").all(),
    ]);
    const list = tours.results.map((t) => ({
      ...t,
      people: tp.results.filter((p) => p.tour_id === t.id).map(({ user_id, status }) => ({ user_id, status })),
      shared: shared.results.filter((s) => s.tour_id === t.id).map(({ item, carrier }) => ({ item, carrier })),
      checked: mine.results.filter((m) => m.tour_id === t.id).map((m) => m.item),
    }));
    return json({
      me: { id: user.id, name: user.name, displayName: user.display_name, role: user.role, avatar: user.avatar || null },
      people: people.results, tours: list, wishes: wishes.results, summits: summits.results,
    });
  }

  if (request.method !== "POST") throw new HttpError(404, "Nicht gefunden.");
  const b = await readJson(request, 40000);
  const id = Number(b.id);

  const tour = async () => {
    const t = await DB.prepare("SELECT id, created_by FROM mt_tours WHERE id = ?").bind(id).first();
    if (!t) throw new HttpError(404, "Tour gibt es nicht (mehr).");
    return t;
  };

  switch (path) {
    case "/wish": {
      const p = slug(b.peak);
      await (b.on
        ? DB.prepare("INSERT OR IGNORE INTO mt_wishes (peak, user_id) VALUES (?, ?)")
        : DB.prepare("DELETE FROM mt_wishes WHERE peak = ? AND user_id = ?")).bind(p, user.id).run();
      return json({ ok: true });
    }
    case "/summit": {
      const p = slug(b.peak);
      await (b.on
        ? DB.prepare("INSERT INTO mt_summits (peak, user_id, date) VALUES (?, ?, ?) ON CONFLICT(peak, user_id) DO UPDATE SET date = excluded.date").bind(p, user.id, date(b.date))
        : DB.prepare("DELETE FROM mt_summits WHERE peak = ? AND user_id = ?").bind(p, user.id)).run();
      return json({ ok: true });
    }
    case "/tours": {
      const now = Date.now();
      const f = {
        peak: slug(b.peak),
        route: b.route ? slug(b.route) : null,
        title: String(b.title || "").trim().slice(0, 80) || "Neue Tour",
        kind: pick(b.kind, KINDS, "wochenende"),
        start: date(b.start_date),
        end: date(b.end_date),
        sleep: pick(b.sleep || "", SLEEP, ""),
        status: pick(b.status, STATUS, "idee"),
        notes: String(b.notes || "").slice(0, 3000),
      };
      if (f.start && f.end && f.end < f.start) throw new HttpError(400, "Das Ende liegt vor dem Start.");
      let tourId = id;
      if (tourId) {
        await tour();
        await DB.prepare(
          `UPDATE mt_tours SET peak = ?, route = ?, title = ?, kind = ?, start_date = ?, end_date = ?, sleep = ?,
                  status = ?, notes = ?, updated_at = ? WHERE id = ?`
        ).bind(f.peak, f.route, f.title, f.kind, f.start, f.end, f.sleep, f.status, f.notes, now, tourId).run();
      } else {
        const r = await DB.prepare(
          `INSERT INTO mt_tours (peak, route, title, kind, start_date, end_date, sleep, status, notes, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(f.peak, f.route, f.title, f.kind, f.start, f.end, f.sleep, f.status, f.notes, user.id, now, now).run();
        tourId = r.meta.last_row_id;
        // Ersteller ist dabei, eingeladene Leute stehen auf "vielleicht", bis sie zusagen
        const invited = Array.isArray(b.people) ? b.people.map(Number).filter((n) => n && n !== user.id).slice(0, 20) : [];
        await DB.batch([
          DB.prepare("INSERT INTO mt_tour_people (tour_id, user_id, status) VALUES (?, ?, 'dabei')").bind(tourId, user.id),
          ...invited.map((u) =>
            DB.prepare("INSERT OR IGNORE INTO mt_tour_people (tour_id, user_id, status) SELECT ?, id, 'vielleicht' FROM users WHERE id = ?").bind(tourId, u)
          ),
        ]);
      }
      return json({ ok: true, id: tourId });
    }
    case "/tours/delete": {
      const t = await tour();
      if (t.created_by !== user.id && user.role !== "admin") throw new HttpError(403, "Nur wer die Tour angelegt hat, kann sie löschen.");
      await DB.batch([
        DB.prepare("DELETE FROM mt_tour_people WHERE tour_id = ?").bind(id),
        DB.prepare("DELETE FROM mt_tour_items WHERE tour_id = ?").bind(id),
        DB.prepare("DELETE FROM mt_tour_shared WHERE tour_id = ?").bind(id),
        DB.prepare("DELETE FROM mt_tours WHERE id = ?").bind(id),
      ]);
      return json({ ok: true });
    }
    case "/tours/rsvp": {
      await tour();
      const st = pick(b.status, RSVP, null);
      if (!st) throw new HttpError(400, "Unbekannte Antwort.");
      await DB.prepare(
        "INSERT INTO mt_tour_people (tour_id, user_id, status) VALUES (?, ?, ?) ON CONFLICT(tour_id, user_id) DO UPDATE SET status = excluded.status"
      ).bind(id, user.id, st).run();
      return json({ ok: true });
    }
    case "/tours/item": {
      await tour();
      const it = item(b.item);
      await (b.checked
        ? DB.prepare("INSERT OR IGNORE INTO mt_tour_items (tour_id, user_id, item) VALUES (?, ?, ?)")
        : DB.prepare("DELETE FROM mt_tour_items WHERE tour_id = ? AND user_id = ? AND item = ?")).bind(id, user.id, it).run();
      return json({ ok: true });
    }
    case "/tours/carry": {
      await tour();
      const it = item(b.item);
      // Man kann nur sich selbst eintragen oder austragen
      await (b.carry
        ? DB.prepare("INSERT INTO mt_tour_shared (tour_id, item, carrier) VALUES (?, ?, ?) ON CONFLICT(tour_id, item) DO UPDATE SET carrier = excluded.carrier").bind(id, it, user.id)
        : DB.prepare("DELETE FROM mt_tour_shared WHERE tour_id = ? AND item = ? AND carrier = ?").bind(id, it, user.id)).run();
      return json({ ok: true });
    }
  }
  throw new HttpError(404, "Nicht gefunden.");
}
