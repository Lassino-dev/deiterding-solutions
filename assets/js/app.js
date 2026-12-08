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
    $('avatar').textContent = first.charAt(0).toUpperCase();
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
    var byUser = {};
    data.sessions.forEach(function (s) { (byUser[s.user_id] = byUser[s.user_id] || []).push(s); });
    $('people').innerHTML = '<tr><th>Person</th><th>Status</th><th>Zuletzt da</th><th>Geräte</th><th></th></tr>' +
      data.users.map(function (u) {
        var devices = byUser[u.id] || [];
        var status = u.ready ? '<span class="pill pill--ok">Aktiv</span>'
          : u.setup_expires > Date.now() ? '<span class="pill pill--wait">Einladung offen</span>' : '<span class="pill">Einladung abgelaufen</span>';
        var self = me && u.name === me.user.name;
        return '<tr><td><strong>' + esc(u.display_name) + '</strong><br>' + esc(u.name) +
          (u.role === 'admin' ? ' <span class="pill pill--admin">Admin</span>' : '') + '</td>' +
          '<td>' + status + '</td><td>' + date(u.last_login) + '</td>' +
          '<td>' + (devices.length ? devices.map(function (d) { return esc(d.device); }).join('<br>') : '–') + '</td>' +
          '<td><div class="actions">' +
          (self ? '' : '<button class="mini" data-reset="' + u.id + '" data-n="' + esc(u.display_name) + '">Neuer Einladungslink</button>') +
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

  function showLink(name, url) {
    $('link-for').textContent = name;
    $('link').textContent = url;
    $('linkbox').classList.add('is-visible');
    document.querySelector('[data-tab=people]').click();
    $('linkbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  $('copy').addEventListener('click', function () {
    navigator.clipboard.writeText($('link').textContent).then(function () { toast('Link kopiert ✓'); });
  });

  $('invite').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var body = { displayName: f.displayName.value, name: f.name.value, role: f.role.value };
    api('/api/admin/users', body).then(function (res) {
      showLink(body.displayName, res.setupUrl);
      f.reset();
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
    if (d.reset && confirm(d.n + ' bekommt einen neuen Einladungslink. Der alte Zugang und alle Anmeldungen werden ungültig. Fortfahren?')) {
      api('/api/admin/users/reset', { id: +d.reset }).then(function (res) { showLink(d.n, res.setupUrl); loadAdmin(); }).catch(fail);
    }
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

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.access) {
      api('/api/admin/access', { slug: t.dataset.access, userId: +t.dataset.user, allow: t.checked })
        .then(function () { toast('Freigabe gespeichert ✓'); }).catch(fail);
    }
  });
})();
