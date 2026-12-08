// Login- und Einrichtungsseite.
(function () {
  'use strict';

  function post(url, data) {
    return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), credentials: 'same-origin' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          if (!r.ok) throw new Error(body.error || 'Fehler ' + r.status);
          return body;
        });
      });
  }

  function message(el, type, text) {
    if (!el) return;
    if (!type) { el.removeAttribute('data-type'); el.textContent = ''; return; }
    el.setAttribute('data-type', type);
    el.textContent = text;
  }

  // Sechs Einzelfelder für den Code: Auto-Weiter, Rücktaste, Einfügen, SMS/App-Autofill
  function codeInput(box, onComplete) {
    var inputs = [];
    for (var i = 0; i < 6; i++) {
      if (i === 3) box.appendChild(document.createElement('span'));
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'numeric';
      inp.maxLength = 6;
      inp.id = 'c' + i;
      inp.setAttribute('aria-label', 'Ziffer ' + (i + 1));
      if (i === 0) inp.autocomplete = 'one-time-code';
      else inp.autocomplete = 'off';
      box.appendChild(inp);
      inputs.push(inp);
    }
    function fill(from, digits) {
      for (var k = 0; k < digits.length && from + k < 6; k++) inputs[from + k].value = digits[k];
      var next = Math.min(from + digits.length, 5);
      inputs[next].focus();
      check();
    }
    function value() { return inputs.map(function (x) { return x.value; }).join(''); }
    function check() { box.classList.remove('is-error'); if (/^\d{6}$/.test(value()) && onComplete) onComplete(); }
    inputs.forEach(function (inp, idx) {
      inp.addEventListener('input', function () {
        var d = inp.value.replace(/\D/g, '');
        inp.value = '';
        if (d) fill(idx, d.split(''));
      });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Backspace' && !inp.value && idx > 0) { inputs[idx - 1].value = ''; inputs[idx - 1].focus(); e.preventDefault(); }
        if (e.key === 'ArrowLeft' && idx > 0) inputs[idx - 1].focus();
        if (e.key === 'ArrowRight' && idx < 5) inputs[idx + 1].focus();
      });
      inp.addEventListener('paste', function (e) {
        var d = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '');
        if (d) { e.preventDefault(); fill(0, d.slice(0, 6).split('')); }
      });
      inp.addEventListener('focus', function () { inp.select(); });
    });
    return {
      value: value,
      clear: function () { inputs.forEach(function (x) { x.value = ''; }); inputs[0].focus(); },
      error: function () { box.classList.remove('is-error'); void box.offsetWidth; box.classList.add('is-error'); },
      focus: function () { inputs[0].focus(); }
    };
  }

  function busy(btn, on, label) {
    if (on) { btn.dataset.label = btn.textContent; btn.textContent = label || 'Einen Moment …'; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }

  // ---------- Login ----------
  var loginForm = document.getElementById('login');
  if (loginForm) {
    var nameEl = document.getElementById('name');
    var pwEl = document.getElementById('password');
    var msg = loginForm.querySelector('.auth__msg');
    var btn = loginForm.querySelector('button[type=submit]');
    var sending = false;
    var mode = 'password';
    var code = codeInput(loginForm.querySelector('[data-code]'), function () { if (nameEl.value.trim()) submit(); });
    var next = new URLSearchParams(location.search).get('weiter') || '';

    function setMode(m, focus) {
      mode = m === 'app' ? 'app' : 'password';
      document.querySelectorAll('[data-mode]').forEach(function (b) {
        b.setAttribute('aria-selected', b.getAttribute('data-mode') === mode ? 'true' : 'false');
      });
      loginForm.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = el.getAttribute('data-for') !== mode; });
      document.getElementById('login-sub').textContent = mode === 'app'
        ? 'Melde dich mit deinem Namen und dem Code aus deiner Authenticator-App an.'
        : 'Melde dich mit deinem Namen und deinem Passwort an.';
      message(msg);
      try { localStorage.setItem('ds-login-mode', mode); } catch (e) {}
      if (focus) { if (!nameEl.value.trim()) nameEl.focus(); else if (mode === 'app') code.focus(); else pwEl.focus(); }
    }
    document.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.getAttribute('data-mode'), true); });
    });

    // Link aus der Einladung: /login#u=leon&p=Tiger-Wolke-4821 → Felder vorausfüllen (nicht automatisch absenden)
    var hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get('u')) {
      nameEl.value = hash.get('u');
      if (hash.get('p')) pwEl.value = hash.get('p');
      history.replaceState(null, '', location.pathname + location.search);
      setMode('password', false);
      btn.focus();
    } else {
      var lastMode = null, lastName = null;
      try { lastMode = localStorage.getItem('ds-login-mode'); lastName = localStorage.getItem('ds-login-name'); } catch (e) {}
      if (lastName) nameEl.value = lastName;
      setMode(lastMode || 'password', true);
    }

    function submit() {
      if (sending) return;
      message(msg);
      if (!nameEl.value.trim()) { message(msg, 'error', 'Bitte gib deinen Login-Name ein.'); nameEl.focus(); return; }
      var body = { name: nameEl.value, next: next };
      if (mode === 'app') {
        if (!/^\d{6}$/.test(code.value())) { message(msg, 'error', 'Bitte alle 6 Ziffern eingeben.'); return; }
        body.code = code.value();
      } else {
        if (!pwEl.value.trim()) { message(msg, 'error', 'Bitte gib dein Passwort ein.'); pwEl.focus(); return; }
        body.method = 'password';
        body.password = pwEl.value;
      }
      sending = true;
      busy(btn, true, 'Prüfe …');
      post('/api/login', body)
        .then(function (res) {
          try { localStorage.setItem('ds-login-name', nameEl.value.trim().toLowerCase()); } catch (e) {}
          btn.textContent = 'Willkommen ✓';
          location.href = res.next || '/app';
        })
        .catch(function (err) {
          sending = false;
          busy(btn, false);
          message(msg, 'error', err.message);
          if (mode === 'app') { code.error(); code.clear(); } else pwEl.select();
        });
    }
    loginForm.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
  }

  // ---------- Einrichtung ----------
  var finishForm = document.getElementById('finish');
  if (finishForm) {
    var token = location.hash.slice(1);
    // Token aus der Adresszeile entfernen (Verlauf, Screenshots) und nur für diesen Tab merken –
    // falls die Seite beim Wechsel in die Authenticator-App neu lädt.
    try {
      if (token) sessionStorage.setItem('ds-setup', token);
      else token = sessionStorage.getItem('ds-setup') || '';
    } catch (e) {}
    history.replaceState(null, '', location.pathname);
    var fail = document.getElementById('fail');
    var sub = document.getElementById('sub');
    var fmsg = finishForm.querySelector('.auth__msg');
    var fbtn = finishForm.querySelector('button');
    var fsending = false;
    var fcode = codeInput(finishForm.querySelector('[data-code]'), function () { finish(); });

    if (!token) {
      sub.textContent = '';
      message(fail, 'error', 'Dieser Link ist unvollständig. Bitte öffne den Einladungslink genau so, wie du ihn bekommen hast.');
    } else {
      post('/api/setup/start', { token: token })
        .then(function (res) {
          document.getElementById('title').textContent = 'Hi ' + res.displayName + ' 👋';
          sub.textContent = 'Richte in einer Minute deinen Zugang ein. Statt eines Passworts nutzt du Codes, die sich alle 30 Sekunden ändern.';
          document.getElementById('qr').innerHTML = res.qr;
          document.getElementById('secret').textContent = res.secret.replace(/(.{4})/g, '$1 ').trim();
          document.getElementById('applink').href = res.otpauth;
          document.getElementById('loginname').textContent = res.name;
          document.getElementById('setup').hidden = false;
        })
        .catch(function (err) { sub.textContent = ''; message(fail, 'error', err.message); });
    }

    function finish() {
      if (fsending) return;
      message(fmsg);
      if (!/^\d{6}$/.test(fcode.value())) { message(fmsg, 'error', 'Bitte alle 6 Ziffern eingeben.'); return; }
      fsending = true;
      busy(fbtn, true, 'Prüfe …');
      post('/api/setup/finish', { token: token, code: fcode.value() })
        .then(function (res) {
          message(fmsg, 'ok', 'Geschafft! Du wirst weitergeleitet …');
          try { sessionStorage.removeItem('ds-setup'); } catch (e) {}
          try { localStorage.setItem('ds-login-name', document.getElementById('loginname').textContent); } catch (e) {}
          setTimeout(function () { location.href = res.next || '/app'; }, 900);
        })
        .catch(function (err) {
          fsending = false;
          busy(fbtn, false);
          message(fmsg, 'error', err.message);
          fcode.error();
          fcode.clear();
        });
    }
    finishForm.addEventListener('submit', function (e) { e.preventDefault(); finish(); });
  }
})();
