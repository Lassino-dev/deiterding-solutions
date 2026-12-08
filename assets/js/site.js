// Startseite: Navigation, Sprachumschalter DE/EN, Kontaktformular.
// Kein Framework, keine externen Dateien, kein Tracking.
(function () {
  'use strict';

  // ---------- Mobile-Navigation ----------
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('hauptnavigation');
  function setOpen(open) {
    if (!nav || !toggle) return;
    nav.setAttribute('data-open', open ? 'true' : 'false');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  }
  var jahr = document.getElementById('jahr');
  if (jahr) jahr.textContent = new Date().getFullYear();

  // ---------- Sprache ----------
  // Deutsch steht im HTML, Englisch im Attribut data-en. Die Wahl wird nur lokal im Browser gemerkt.
  var META = {
    de: { title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content },
    en: {
      title: 'Deiterding Solutions – Web apps, automation & digital tools',
      desc: 'I build web apps, automations and digital tools – from idea to finished product. Fully online. Free intro call.'
    }
  };
  var original = new Map();
  var current = 'de';

  function setLang(lang) {
    current = lang === 'en' ? 'en' : 'de';
    document.documentElement.lang = current;
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (!original.has(el)) original.set(el, el.innerHTML);
      el.innerHTML = current === 'en' ? el.getAttribute('data-en') : original.get(el);
    });
    document.querySelectorAll('[data-en-ph]').forEach(function (el) {
      if (!el.dataset.dePh) el.dataset.dePh = el.getAttribute('placeholder') || '';
      el.setAttribute('placeholder', current === 'en' ? el.getAttribute('data-en-ph') : el.dataset.dePh);
    });
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === current ? 'true' : 'false');
    });
    document.title = META[current].title;
    var d = document.querySelector('meta[name=description]');
    if (d && META[current].desc) d.content = META[current].desc;
    try { localStorage.setItem('ds-lang', current); } catch (e) {}
  }

  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  var saved = null;
  try { saved = localStorage.getItem('ds-lang'); } catch (e) {}
  var initial = saved || ((navigator.language || 'de').toLowerCase().indexOf('de') === 0 ? 'de' : 'en');
  if (initial !== 'de') setLang(initial);

  // ---------- Kontaktformular ----------
  var form = document.getElementById('kontaktformular');
  if (!form) return;
  var startedAt = Date.now();
  var status = form.querySelector('.form__status');
  var button = form.querySelector('button[type=submit]');
  var T = {
    de: { sending: 'Wird gesendet …', ok: 'Danke! Deine Nachricht ist angekommen – ich melde mich innerhalb von 48 Stunden.', missing: 'Bitte Name, eine gültige E-Mail und eine Nachricht eingeben.', fail: 'Das hat leider nicht geklappt. Schreib mir gern direkt an info@deiterding-solutions.de.' },
    en: { sending: 'Sending …', ok: "Thanks! Your message arrived – I'll get back to you within 48 hours.", missing: 'Please enter your name, a valid email and a message.', fail: "That didn't work, sorry. Feel free to email me directly at info@deiterding-solutions.de." }
  };

  function show(type, text) { status.setAttribute('data-type', type); status.textContent = text; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = T[current];
    var data = {
      topic: (form.querySelector('input[name=topic]:checked') || {}).value,
      name: document.getElementById('f-name').value.trim(),
      email: document.getElementById('f-email').value.trim(),
      message: document.getElementById('f-msg').value.trim(),
      website: document.getElementById('f-web').value,
      lang: current,
      t: startedAt
    };
    if (!data.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.message.length < 5) return show('error', t.missing);

    button.disabled = true;
    var label = button.innerHTML;
    button.textContent = t.sending;
    fetch('/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, body: j }; }); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.body && res.body.error);
        form.reset();
        show('ok', t.ok);
      })
      .catch(function (err) { show('error', (err && err.message) || t.fail); })
      .then(function () { button.disabled = false; button.innerHTML = label; });
  });
})();
