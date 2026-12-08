// Dashboard: eigene Apps + Verwaltung (nur Admin).
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var date = function (ms) {
    return ms ? new Date(ms).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–';
  };
  var safeUrl = function (u) { return /^(\/apps\/|https:\/\/)/.test(u) ? u : '#'; };

  function api(path, data) {
    var opts = data === undefined
      ? { credentials: 'same-origin' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) };
    return fetch(path, opts).then(function (r) {
      if (r.status === 401) { location.href = '/login'; throw new Error('Bitte anmelden.'); }
      return r.json().catch(function () { return {}; }).then(function (b) {
        if (!r.ok) throw new Error(b.error || 'Fehler ' + r.status);
        return b;
      });
    });
  }

  var toastTimer;
  function toast(text) {
    var t = $('toast');
    t.textContent = text;
    t.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-visible'); }, 2600);
  }
  function fail(err) { toast('⚠️ ' + err.message); }

  // ---------- Start ----------
  var me;
  api('/api/me').then(function (res) {
    me = res;
    var first = res.user.displayName.split(' ')[0];
    var h = new Date().getHours();
    var greet = h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
    $('hello').textContent = greet + ', ' + first + ' 👋';
    $('who').textContent = res.user.displayName;
    setAvatar($('avatar'), res.user.avatar, first);
    $('hello-sub').textContent = res.apps.length
      ? (res.apps.length === 1 ? 'Eine App wartet auf dich.' : res.apps.length + ' Apps warten auf dich.')
      : 'Noch keine Apps freigegeben – das ändert sich bald.';
    renderTiles(res.apps);
    if (res.user.role === 'admin') {
      $('tabs').hidden = false;
      setUnread(res.unread);
      loadAdmin();
    }
  }).catch(fail);

  // ---------- Profilbilder (vergibt nur der Admin) ----------
  var PRESETS = ['lasse', 'leon', 'levin', 'steinbock', 'adler', 'murmel'];
  function avatarSrc(a) {
    if (!a) return '';
    if (/^preset:[a-z0-9-]+$/.test(a)) return '/assets/avatars/' + a.slice(7) + '.svg';
    return /^data:image\/(png|jpeg|webp);base64,/.test(a) ? a : '';
  }
  function setAvatar(el, a, name) {
    var src = avatarSrc(a);
    el.innerHTML = src ? '<img src="' + esc(src) + '" alt="">' : esc(String(name || '?').charAt(0).toUpperCase());
    el.classList.toggle('has-img', !!src);
  }

  function renderTiles(apps) {
    $('tiles').innerHTML = apps.length ? apps.map(function (a, i) {
      var ext = /^https:/.test(a.url);
      return '<a class="tile" style="animation-delay:' + (i * 60) + 'ms" href="' + esc(safeUrl(a.url)) + '"' +
        (ext ? ' target="_blank" rel="noopener"' : '') + '>' +
        '<span class="tile__icon" aria-hidden="true">' + esc(a.icon) + '</span>' +
        '<strong>' + esc(a.name) + '</strong><small>' + esc(a.description) + '</small>' +
        (ext ? '<span class="tile__ext" aria-label="öffnet neuen Tab">↗</span>' : '') + '</a>';
    }).join('') : '<p class="empty">Hier erscheinen deine Apps, sobald Lasse sie freigibt.</p>';
  }

  $('logout').addEventListener('click', function () {
    api('/api/logout', {}).then(function () { location.href = '/login'; }).catch(fail);
  });

  // ---------- Tabs ----------
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
      document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== b.getAttribute('data-tab'); });
    });
  });

  function setUnread(n) {
    $('unread').hidden = !n;
    $('unread').textContent = n;
  }

  // ---------- Verwaltung ----------
  var data;
  function loadAdmin() {
    return api('/api/admin/overview').then(function (res) {
      data = res;
      renderMessages();
      renderPeople();
      renderApps();
      setUnread(res.messages.filter(function (m) { return !m.is_read; }).length);
    }).catch(fail);
  }

  var TOPIC = { projekt: 'Projekt starten', hilfe: 'Braucht Hilfe', erstgespraech: 'Erstgespräch', sonstiges: 'Sonstiges' };
  function renderMessages() {
    var list = data.messages;
    $('messages').innerHTML = list.length ? list.map(function (m) {
      return '<div class="msg' + (m.is_read ? '' : ' is-unread') + '">' +
        '<div class="msg__head"><strong>' + esc(m.name) + '</strong>' +
        '<a href="mailto:' + esc(m.email) + '?subject=' + encodeURIComponent('Deine Anfrage bei Deiterding Solutions') + '">' + esc(m.email) + '</a>' +
        '<span class="pill">' + esc(TOPIC[m.topic] || m.topic) + '</span>' +
        '<span class="pill">' + esc(m.lang.toUpperCase()) + '</span><span>' + date(m.created_at) + '</span></div>' +
        '<div class="msg__body">' + esc(m.message) + '</div>' +
        '<div class="actions"><button class="mini" data-read="' + m.id + '" data-v="' + (m.is_read ? 0 : 1) + '">' + (m.is_read ? 'Als ungelesen markieren' : 'Als gelesen markieren') + '</button>' +
        '<button class="mini mini--danger" data-delmsg="' + m.id + '">Löschen</button></div></div>';
    }).join('') : '<p class="empty">Noch keine Nachrichten.</p>';
  }

  function renderPeople() {
    var byUser = {}, codeOf = {};
    data.sessions.forEach(function (s) { (byUser[s.user_id] = byUser[s.user_id] || []).push(s); });
    data.codes.forEach(function (c) { codeOf[c.user_id] = c; });
    $('people').innerHTML = '<tr><th>Person</th><th>Status</th><th>Einmal-Passwort</th><th>Zuletzt da</th><th>Angemeldete Geräte</th><th></th></tr>' +
      data.users.map(function (u) {
        var devices = byUser[u.id] || [];
        var pw = codeOf[u.id];
        var status = u.ready ? '<span class="pill pill--ok">App eingerichtet</span>'
          : u.setup_expires > Date.now() ? '<span class="pill pill--wait">App-Einladung offen</span>'
          : pw ? '<span class="pill pill--wait">Passwort noch nicht benutzt</span>'
          : u.last_login ? '<span class="pill pill--ok">Aktiv (Passwort)</span>' : '<span class="pill">Kein Zugang offen</span>';
        var self = me && u.name === me.user.name;
        var pwCell = pw
          ? '<div class="pw"><code>' + esc(pw.code) + '</code>' +
            '<button class="mini" data-sendpw="' + u.id + '">Text kopieren</button>' +
            '<button class="mini mini--danger" data-delpw="' + u.id + '" title="Passwort ungültig machen">✕</button>' +
            '<small>gültig bis ' + date(pw.expires_at) + ', klappt einmal</small></div>'
          : '–';
        var src = avatarSrc(u.avatar);
        return '<tr><td><div class="person"><button class="person__av" data-avfor="' + u.id + '" title="Profilbild ändern">' +
          (src ? '<img src="' + esc(src) + '" alt="">' : esc(u.display_name.charAt(0).toUpperCase())) + '</button>' +
          '<div><strong>' + esc(u.display_name) + '</strong><br>' + esc(u.name) +
          (u.role === 'admin' ? ' <span class="pill pill--admin">Admin</span>' : '') + '</div></div></td>' +
          '<td>' + status + '</td><td>' + pwCell + '</td><td>' + date(u.last_login) + '</td>' +
          '<td>' + (devices.length ? devices.map(function (d) {
            return esc(d.device) + ' <small style="opacity:.6">(' + (d.days === 30 ? 'Passwort' : 'App') + ', bis ' + date(d.expires_at).split(',')[0] + ')</small>';
          }).join('<br>') : '–') + '</td>' +
          '<td><div class="actions">' +
          '<button class="mini" data-newpw="' + u.id + '" data-n="' + esc(u.display_name) + '" data-u="' + esc(u.name) + '">' + (pw ? 'Neues Passwort' : 'Einmal-Passwort') + '</button>' +
          (self ? '' : '<button class="mini" data-reset="' + u.id + '" data-n="' + esc(u.display_name) + '" data-u="' + esc(u.name) + '">App-Einladung</button>') +
          (devices.length ? '<button class="mini" data-logoutall="' + u.id + '">Überall abmelden</button>' : '') +
          (self ? '' : '<button class="mini mini--danger" data-deluser="' + u.id + '" data-n="' + esc(u.display_name) + '">Löschen</button>') +
          '</div></td></tr>';
      }).join('');
  }

  function renderApps() {
    var users = data.users.filter(function (u) { return u.role !== 'admin'; });
    var allowed = {};
    data.access.forEach(function (a) { allowed[a.slug + ':' + a.user_id] = true; });
    $('applist').innerHTML = '<tr><th>App</th><th>Adresse</th><th>Wer darf sie sehen?</th><th></th></tr>' +
      data.apps.map(function (a) {
        var who = a.everyone ? '<span class="pill pill--ok">Alle Angemeldeten</span>'
          : '<div class="access">' + (users.length ? users.map(function (u) {
              return '<label><input type="checkbox" data-access="' + esc(a.slug) + '" data-user="' + u.id + '"' +
                (allowed[a.slug + ':' + u.id] ? ' checked' : '') + '>' + esc(u.display_name) + '</label>';
            }).join('') : 'Nur Admins') + '</div>';
        return '<tr><td><strong>' + esc(a.icon) + ' ' + esc(a.name) + '</strong><br>' + esc(a.slug) + '</td>' +
          '<td>' + esc(a.url) + '</td><td>' + who + '</td>' +
          '<td><div class="actions"><button class="mini" data-editapp="' + esc(a.slug) + '">Bearbeiten</button>' +
          '<button class="mini mini--danger" data-delapp="' + esc(a.slug) + '">Entfernen</button></div></td></tr>';
      }).join('');
  }

  var origin = location.origin;
  function passwordText(first, name, pw) {
    return 'Hey ' + first + '! 👋\nHier ist dein Zugang zu unseren Apps:\n\n' +
      '👉 ' + origin + '/login#u=' + encodeURIComponent(name) + '&p=' + encodeURIComponent(pw) + '\n' +
      'Link öffnen, auf „Anmelden“ tippen – fertig.\n\n' +
      'Falls der Link nicht klappt: ' + origin.replace(/^https?:\/\//, '') + '/login öffnen, „Mit Passwort“ wählen und eingeben:\n' +
      'Login-Name: ' + name + '\nPasswort: ' + pw + '\n\n' +
      'Das Passwort funktioniert nur einmal. Danach bleibst du auf dem Gerät 30 Tage angemeldet.';
  }
  function appText(first, url) {
    return 'Hey ' + first + '! 👋\nHier ist dein Einladungslink zu unseren Apps:\n\n' + url + '\n\n' +
      'Am besten am Handy öffnen und den drei Schritten folgen (du brauchst eine Authenticator-App). Der Link gilt 7 Tage.';
  }

  // Zeigt Passwort bzw. Einladungslink groß an, mit fertigem Text zum Verschicken
  function showAccess(displayName, name, res) {
    var first = displayName.split(' ')[0];
    if (res.password) {
      $('box-title').textContent = 'Einmal-Passwort für ' + displayName + ' (Login-Name: ' + name + ')';
      $('box-big').textContent = res.password;
      $('box-text').textContent = passwordText(first, name, res.password);
    } else {
      $('box-title').textContent = 'Einladungslink für ' + displayName + ' (Login-Name: ' + name + ')';
      $('box-big').textContent = res.setupUrl;
      $('box-text').textContent = appText(first, res.setupUrl);
    }
    $('box-big').style.fontSize = res.password ? '' : '13px';
    $('linkbox').classList.add('is-visible');
    document.querySelector('[data-tab=people]').click();
    $('linkbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function copy(text, what) {
    navigator.clipboard.writeText(text).then(function () { toast(what + ' kopiert ✓'); }, function () { toast('⚠️ Kopieren ging nicht – bitte markieren und kopieren.'); });
  }
  $('copy-text').addEventListener('click', function () { copy($('box-text').textContent, 'Text'); });
  $('copy-big').addEventListener('click', function () { copy($('box-big').textContent, 'Passwort/Link'); });

  $('invite').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var body = { displayName: f.displayName.value, name: f.name.value, role: f.role.value, method: f.method.value };
    api('/api/admin/users', body).then(function (res) {
      showAccess(body.displayName, res.name, res);
      f.reset();
      delete f.name.dataset.touched;
      loadAdmin();
    }).catch(fail);
  });

  // Login-Name aus dem Anzeigenamen vorschlagen
  var inv = $('invite');
  inv.displayName.addEventListener('input', function () {
    if (inv.name.dataset.touched) return;
    inv.name.value = inv.displayName.value.toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9._-]/g, '');
  });
  inv.name.addEventListener('input', function () { inv.name.dataset.touched = '1'; });

  $('appform').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    api('/api/admin/apps', {
      icon: f.icon.value, slug: f.slug.value, name: f.name.value, description: f.description.value,
      url: f.url.value, sort: f.sort.value, everyone: f.everyone.checked
    }).then(function () {
      toast('App gespeichert ✓');
      f.reset();
      return Promise.all([loadAdmin(), api('/api/me').then(function (r) { renderTiles(r.apps); })]);
    }).catch(fail);
  });

  // Klicks in Listen
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    var d = t.dataset;
    if (d.read) api('/api/admin/messages/read', { id: +d.read, read: d.v === '1' }).then(loadAdmin).catch(fail);
    if (d.delmsg && confirm('Diese Nachricht endgültig löschen?')) api('/api/admin/messages/delete', { id: +d.delmsg }).then(loadAdmin).catch(fail);
    if (d.reset && confirm(d.n + ' bekommt einen Einladungslink für die Authenticator-App. Eine bisherige App-Verbindung und alle Anmeldungen werden ungültig. Fortfahren?')) {
      api('/api/admin/users/reset', { id: +d.reset }).then(function (res) { showAccess(d.n, d.u, res); loadAdmin(); }).catch(fail);
    }
    if (d.newpw) {
      var hasPw = data.codes.some(function (c) { return c.user_id === +d.newpw; });
      if (!hasPw || confirm('Neues Einmal-Passwort für ' + d.n + '? Das alte funktioniert dann nicht mehr.')) {
        api('/api/admin/users/password', { id: +d.newpw }).then(function (res) { showAccess(d.n, d.u, res); loadAdmin(); }).catch(fail);
      }
    }
    if (d.sendpw) {
      var u = data.users.filter(function (x) { return x.id === +d.sendpw; })[0];
      var c = data.codes.filter(function (x) { return x.user_id === +d.sendpw; })[0];
      if (u && c) copy(passwordText(u.display_name.split(' ')[0], u.name, c.code), 'Text für ' + u.display_name);
    }
    if (d.delpw && confirm('Dieses Passwort ungültig machen?')) api('/api/admin/users/password/delete', { id: +d.delpw }).then(loadAdmin).catch(fail);
    if (d.logoutall) api('/api/admin/users/logout', { id: +d.logoutall }).then(function () { toast('Abgemeldet ✓'); loadAdmin(); }).catch(fail);
    if (d.deluser && confirm(d.n + ' endgültig löschen?')) api('/api/admin/users/delete', { id: +d.deluser }).then(loadAdmin).catch(fail);
    if (d.delapp && confirm('App „' + d.delapp + '“ aus dem Dashboard entfernen? (Die Dateien bleiben erhalten.)')) {
      api('/api/admin/apps/delete', { slug: d.delapp }).then(function () { loadAdmin(); return api('/api/me').then(function (r) { renderTiles(r.apps); }); }).catch(fail);
    }
    if (d.editapp) {
      var a = data.apps.filter(function (x) { return x.slug === d.editapp; })[0];
      var f = $('appform');
      f.icon.value = a.icon; f.slug.value = a.slug; f.name.value = a.name; f.description.value = a.description;
      f.url.value = a.url; f.sort.value = a.sort; f.everyone.checked = !!a.everyone;
      f.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  // ---------- Profilbild-Auswahl ----------
  var avUser = null;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-avfor]');
    if (!b || !data) return;
    avUser = data.users.filter(function (x) { return x.id === +b.getAttribute('data-avfor'); })[0];
    $('avpick-title').textContent = 'Profilbild für ' + avUser.display_name;
    $('avpick-grid').innerHTML = PRESETS.map(function (p) {
      var on = avUser.avatar === 'preset:' + p;
      return '<button type="button" class="avpick__opt' + (on ? ' is-on' : '') + '" data-av="preset:' + p + '">' +
        '<img src="/assets/avatars/' + p + '.svg" alt=""><span>' + p.charAt(0).toUpperCase() + p.slice(1) + '</span></button>';
    }).join('');
    $('avpick').showModal();
  });
  function saveAvatar(value) {
    api('/api/admin/users/avatar', { id: avUser.id, avatar: value }).then(function () {
      $('avpick').close();
      toast('Profilbild gespeichert ✓');
      if (me && avUser.name === me.user.name) setAvatar($('avatar'), value, avUser.display_name);
      loadAdmin();
    }).catch(fail);
  }
  $('avpick').addEventListener('click', function (e) {
    var b = e.target.closest('[data-av]');
    if (b) saveAvatar(b.getAttribute('data-av'));
    else if (e.target === $('avpick')) $('avpick').close();
  });
  $('avpick-close').addEventListener('click', function () { $('avpick').close(); });
  // Eigenes Bild: im Browser quadratisch auf 192 px verkleinern, damit es klein bleibt
  $('avpick-file').addEventListener('change', function () {
    var file = this.files[0];
    this.value = '';
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'), s = Math.min(img.width, img.height);
      c.width = c.height = 192;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 192, 192);
      saveAvatar(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = function () { toast('⚠️ Das Bild konnte nicht gelesen werden.'); };
    var reader = new FileReader();
    reader.onload = function () { img.src = reader.result; };
    reader.readAsDataURL(file);
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.access) {
      api('/api/admin/access', { slug: t.dataset.access, userId: +t.dataset.user, allow: t.checked })
        .then(function () { toast('Freigabe gespeichert ✓'); }).catch(fail);
    }
  });
})();
