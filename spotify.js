// Le Grand Défi : connexion à Spotify Premium pour le Blind test (vraies musiques).
// Tout se passe dans l'application, dans le navigateur de l'ordinateur de la salle : la connexion utilise le
// protocole officiel « Authorization Code + PKCE » (aucun mot de passe, aucun secret, aucun serveur à nous).
// Les jetons restent dans ce navigateur. La musique est lue par le lecteur web de Spotify (compte Premium).
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;

  var K = { cid: 'gd_spot_cid', tok: 'gd_spot_tok', pkce: 'gd_spot_pkce', pl: 'gd_spot_pl', tr: 'gd_spot_tr', use: 'gd_spot_use', me: 'gd_spot_me', mode: 'gd_spot_mode', gen: 'gd_spot_gen', dec: 'gd_spot_dec', tr2: 'gd_spot_tr2', out: 'gd_spot_out', dev: 'gd_spot_dev' };
  var SCOPES = 'streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state playlist-read-private playlist-read-collaborative';
  var AUTH = 'https://accounts.spotify.com/authorize', TOKEN = 'https://accounts.spotify.com/api/token', API = 'https://api.spotify.com/v1';

  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignoré */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignoré */ } }
  };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var st = { msg: '', err: '', busy: '', pls: null, me: ls.get(K.me), player: null, dev: null, state: 'off', pend: null, cur: null, loading: false };

  // ---- adresse de retour à déclarer chez Spotify ------------------------------------------------------------------
  function redirectUri() {
    var p = location.pathname.replace(/[^/]*$/, '');
    return location.origin + (p || '/');
  }
  // Identifiant public de l'application Spotify « Jeux » (pas un secret : la connexion PKCE n'en utilise aucun). Valable dans tous les navigateurs.
  var DEFAULT_CID = 'ce05dfbee3e84a2fa73089cb3bbabe28';
  var clientId = function () { return String(ls.get(K.cid) || DEFAULT_CID || '').trim(); };
  var tokens = function () { return ls.get(K.tok); };
  var connected = function () { var t = tokens(); return !!(t && t.refresh); };

  // journal des incidents (gardé dans ce navigateur) : visible dans « Mode essai »
  function lg(m) { var a = ls.get('gd_spot_log') || []; a.push(new Date().toTimeString().slice(0, 8) + ' ' + m); ls.set('gd_spot_log', a.slice(-30)); }
  function toastE(t) {
    if (typeof document === 'undefined' || !document.body) return;
    var d = document.createElement('div'); d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#d9455a;color:#fff;font:800 16px system-ui;padding:12px 20px;border-radius:99px;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.35);max-width:90vw;text-align:center';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 6000);
  }

  // ---- lien Spotify partagé entre tous les navigateurs du même compte (table privée defi_spotify) -----------------
  function cloud() { try { var a = root.SALLE_APP && root.SALLE_APP.cloud && root.SALLE_APP.cloud(); return a && a.sb && a.uid ? a : null; } catch (e) { return null; } }
  function whenCloud(fn, tries) { if (cloud()) return fn(); if ((tries || 0) < 40) setTimeout(function () { whenCloud(fn, (tries || 0) + 1); }, 1500); }
  function cloudGet() {
    var c = cloud(); if (!c) return Promise.resolve(null);
    return c.sb.from('defi_spotify').select('data').maybeSingle().then(function (r) { return r && !r.error && r.data && r.data.data && r.data.data.refresh ? r.data.data : null; }).catch(function () { return null; });
  }
  function cloudSet(refresh) {
    if (!refresh || st.cloudRt === refresh) return;
    whenCloud(function () {
      var c = cloud(); st.cloudRt = refresh;
      try { c.sb.from('defi_spotify').upsert({ user_id: c.uid, data: { refresh: refresh }, updated_at: new Date().toISOString() }).then(function () {}, function () {}); } catch (e) { /* ignoré */ }
    });
  }
  function cloudDel() { var c = cloud(); st.cloudRt = null; if (!c) return; try { c.sb.from('defi_spotify').delete().eq('user_id', c.uid).then(function () {}, function () {}); } catch (e) { /* ignoré */ } }
  // au démarrage : on reprend le lien du compte (autre navigateur), ou on y dépose le nôtre s'il n'y en a pas encore
  function cloudSync() {
    whenCloud(function () {
      cloudGet().then(function (d) {
        var t = tokens();
        if (!t || !t.refresh) {
          if (!d) return;
          ls.set(K.tok, { access: '', exp: 0, refresh: d.refresh }); st.cloudRt = d.refresh;
          refreshInfo().then(function () { if (enabled()) initPlayer(); autoBuild(); draw(); });
        } else if (!d) cloudSet(t.refresh);
        else if (d.refresh !== t.refresh) { ls.set(K.tok, { access: '', exp: 0, refresh: d.refresh }); st.cloudRt = d.refresh; }
        else st.cloudRt = d.refresh;
      });
    });
  }

  // ---- PKCE ----------------------------------------------------------------------------------------------------------
  function rnd(n) {
    var a = new Uint8Array(n), cs = '';
    crypto.getRandomValues(a);
    var al = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    for (var i = 0; i < n; i++) cs += al[a[i] % al.length];
    return cs;
  }
  function b64url(buf) {
    var s = '', b = new Uint8Array(buf);
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function login() {
    var cid = clientId();
    if (!cid) { st.err = 'Colle d\'abord ton identifiant d\'application Spotify.'; draw(); return Promise.resolve(); }
    var verifier = rnd(96), state = rnd(24);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(function (h) {
      ls.set(K.pkce, { v: verifier, s: state, at: Date.now(), cid: cid, ru: redirectUri() });
      var q = new URLSearchParams({ client_id: cid, response_type: 'code', redirect_uri: redirectUri(), scope: SCOPES, code_challenge_method: 'S256', code_challenge: b64url(h), state: state });
      location.href = AUTH + '?' + q.toString();
    }).catch(function () { st.err = 'Ce navigateur ne permet pas la connexion sécurisée à Spotify.'; draw(); });
  }
  function form(o) { return new URLSearchParams(o).toString(); }
  function saveTok(j, old) {
    var t = { access: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, refresh: j.refresh_token || (old && old.refresh) || '' };
    ls.set(K.tok, t); if (t.refresh) cloudSet(t.refresh); return t;
  }
  // retour de Spotify : ?code=…&state=…
  function handleReturn() {
    var q = new URLSearchParams(location.search), code = q.get('code'), state = q.get('state'), err = q.get('error');
    if (!code && !err) return Promise.resolve();
    var p = ls.get(K.pkce);
    if (!state || !p || p.s !== state) return Promise.resolve();   // ce n'est pas notre retour
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignoré */ }
    ls.del(K.pkce);
    if (err) { st.err = 'Connexion à Spotify annulée.'; return Promise.resolve(); }
    return fetch(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: p.cid, grant_type: 'authorization_code', code: code, redirect_uri: p.ru, code_verifier: p.v }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (x) {
        if (!x.ok) { st.err = 'Spotify a refusé la connexion (' + ((x.j && (x.j.error_description || x.j.error)) || 'erreur') + ').'; return; }
        saveTok(x.j); st.msg = 'Spotify connecté.'; toast('Spotify connecté ✓');
        return refreshInfo();
      }).catch(function () { st.err = 'Impossible de joindre Spotify. Vérifie la connexion Internet.'; });
  }
  function token() {
    var t = tokens(); if (!t) return Promise.reject(new Error('non connecté'));
    if (t.access && t.exp - Date.now() > 60000) return Promise.resolve(t.access);
    return cloudGet().then(function (d) {
      if (d && d.refresh && d.refresh !== t.refresh) t = { access: t.access, exp: t.exp, refresh: d.refresh };   // un autre navigateur a renouvelé le lien
      return fetch(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ client_id: clientId(), grant_type: 'refresh_token', refresh_token: t.refresh }) });
    })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'refus'); return j; }); })
      .then(function (j) { return saveTok(j, t).access; })
      .catch(function (e) { lg('jeton refusé : ' + (e && e.message)); throw e; });
  }
  function api(path, opt, tries) {
    opt = opt || {}; tries = tries || 0;
    var wait = Math.max(0, (st.cool || 0) - Date.now());
    return new Promise(function (ok) { setTimeout(ok, Math.min(wait, 12000)); }).then(token).then(function (tk) {
      return fetch(path.indexOf('http') === 0 ? path : API + path, { method: opt.method || 'GET', headers: Object.assign({ Authorization: 'Bearer ' + tk }, opt.body ? { 'Content-Type': 'application/json' } : {}), body: opt.body ? JSON.stringify(opt.body) : undefined })
        .then(function (r) {
          if (r.status === 429) {
            var ra = Math.min(30, parseInt(r.headers.get('Retry-After'), 10) || 4);
            st.cool = Date.now() + (ra + 1) * 1000; lg('Spotify demande de patienter ' + ra + ' s (429)');
            if (tries < 3 && ra <= 12) return api(path, opt, tries + 1);
            return { ok: false, status: 429, j: null, ra: ra };
          }
          if (r.status === 204) return { ok: true, status: 204, j: null };
          return r.json().catch(function () { return null; }).then(function (j) { return { ok: r.ok, status: r.status, j: j }; });
        });
    });
  }

  // ---- profil, playlists, pistes ---------------------------------------------------------------------------------
  function refreshInfo() {
    return api('/me').then(function (x) {
      if (!x.ok) { st.err = 'Spotify ne répond pas pour ton profil (' + x.status + ').'; return; }
      st.me = { id: x.j.id, name: x.j.display_name || x.j.id, product: x.j.product };
      ls.set(K.me, st.me);
      return api('/me/playlists?limit=50');
    }).then(function (x) {
      if (x && x.ok) st.pls = (x.j.items || []).filter(function (p) { return p && (!st.me || (p.owner && p.owner.id === st.me.id) || p.collaborative); }).map(function (p) { return { id: p.id, name: p.name, n: ((p.items || p.tracks || {}).total) || 0 }; });
    }).catch(function () { st.err = 'Impossible de joindre Spotify.'; });
  }
  // pochette de l'album (taille moyenne, 300 px) ; vide si Spotify n'en donne pas
  function cover(tr) {
    var im = (tr && tr.album && tr.album.images) || [];
    var p = im[1] || im[0];
    return p && /^https:\/\//.test(p.url || '') ? p.url : '';
  }
  function cleanTitle(t) {
    return String(t || '').replace(/\s*[\(\[][^)\]]*[\)\]]\s*/g, ' ').replace(/\s+-\s+(remaster(ed)?|live|radio edit|single version|mono|stereo|version|edit|from|bonus|deluxe|\d{4}).*$/i, '').replace(/\s+/g, ' ').trim();
  }
  function loadTracks(plId, plName) {
    st.loading = true; st.err = ''; draw();
    var out = [];
    var page = function (url, tried) {
      return api(url).then(function (x) {
        if (!x.ok && x.status === 404 && !tried && url.indexOf('/items') < 0) return page(url.replace('/tracks', '/items'), 1);
        if (!x.ok) throw new Error('refus ' + x.status);
        (x.j.items || []).forEach(function (e) {
          var tr = e && (e.item || e.track); if (!tr || tr.type === 'episode' || tr.is_local || !tr.uri || !tr.name) return;
          if ((tr.duration_ms || 0) < 45000) return;
          out.push({ id: 'sp:' + tr.id, t: cleanTitle(tr.name) || tr.name, who: (tr.artists || []).map(function (a) { return a.name; }).slice(0, 2).join(', '), uri: tr.uri, d: tr.duration_ms, img: cover(tr) });
        });
        if (x.j.next && out.length < 400) return page(x.j.next, 1);
      });
    };
    return page('/playlists/' + encodeURIComponent(plId) + '/items?limit=100&additional_types=track')
      .then(function () {
        if (!out.length) { st.err = 'Cette playlist ne contient aucun morceau lisible (les fichiers locaux sont ignorés).'; return; }
        ls.set(K.pl, { id: plId, name: plName }); ls.set(K.tr, out);
        st.msg = out.length + ' morceaux prêts pour le Blind test.';
      }).catch(function (e) { st.err = 'Impossible de lire cette playlist (' + (e && e.message || 'erreur') + '). Seules tes propres playlists sont lisibles.'; })
      .then(function () { st.loading = false; draw(); });
  }
  var mode = function () { return ls.get(K.mode) === 'pl' ? 'pl' : 'st'; };
  var tracks = function () { return ls.get(mode() === 'st' ? K.tr2 : K.tr) || []; };

  // ---- morceaux par style de musique et par période de dix ans (recherche Spotify) ---------------------------------
  var GENRES = [
    { id: 'pop', l: 'Pop', g: ['pop'], c: '#D4537E', ic: ['M15 12.9a5 5 0 1 0 -3.902 -3.9', 'M15 12.9l-3.902 -3.899l-7.513 8.584a2 2 0 1 0 2.827 2.83l8.588 -7.515'] },
    { id: 'rock', l: 'Rock', g: ['rock'], c: '#E24B4A', ic: ['M16 18.5c2 -2.5 4 -6.5 4 -10.5c0 -2.946 -2.084 -4.157 -4.204 -4.654c-.864 -.23 -2.13 -.346 -3.796 -.346c-1.667 0 -2.932 .115 -3.796 .346c-2.12 .497 -4.204 1.708 -4.204 4.654c0 3.312 2 8 4 10.5c.297 .37 .618 .731 .963 1.081l.354 .347a3.9 3.9 0 0 0 5.364 0a14.05 14.05 0 0 0 1.319 -1.428'] },
    { id: 'rap', l: 'Rap', g: ['hip hop', 'rap'], c: '#7F77DD', ic: ['M4 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3', 'M15 15a2 2 0 0 1 2 -2h1a2 2 0 0 1 2 2v3a2 2 0 0 1 -2 2h-1a2 2 0 0 1 -2 -2l0 -3', 'M4 15v-3a8 8 0 0 1 16 0v3'] },
    { id: 'fr', l: 'Chanson française', g: ['variété française', 'french pop', 'chanson'], c: '#378ADD', ic: ['M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572'] },
    { id: 'elec', l: 'Électro', g: ['dance', 'electronic'], c: '#EF9F27', ic: ['M13 3l0 7l6 0l-8 11l0 -7l-6 0l8 -11'] },
    { id: 'rnb', l: 'R&B / Soul', g: ['r&b', 'soul'], c: '#D85A30', ic: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M7 12a5 5 0 0 1 5 -5', 'M12 17a5 5 0 0 0 5 -5'] },
    { id: 'disco', l: 'Disco / Funk', g: ['disco', 'funk'], c: '#EF9F27', ic: ['M12 10.941c2.333 -3.308 .167 -7.823 -1 -8.941c0 3.395 -2.235 5.299 -3.667 6.706c-1.43 1.408 -2.333 3.294 -2.333 5.588c0 3.704 3.134 6.706 7 6.706c3.866 0 7 -3.002 7 -6.706c0 -1.712 -1.232 -4.403 -2.333 -5.588c-2.084 3.353 -3.257 3.353 -4.667 2.235'] },
    { id: 'reggae', l: 'Reggae', g: ['reggae'], c: '#639922', ic: ['M5 21c.5 -4.5 2.5 -8 7 -10', 'M9 18c6.218 0 10.5 -3.288 11 -12v-2h-4.014c-9 0 -11.986 4 -12 9c0 1 0 3 2 5h3l.014 0'] },
    { id: 'latino', l: 'Latino', g: ['latin', 'reggaeton'], c: '#EF9F27', ic: ['M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7'] },
    { id: 'metal', l: 'Metal', g: ['metal'], c: '#878787', ic: ['M12 4c4.418 0 8 3.358 8 7.5c0 1.901 -.755 3.637 -2 4.96l0 2.54a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1v-2.54c-1.245 -1.322 -2 -3.058 -2 -4.96c0 -4.142 3.582 -7.5 8 -7.5', 'M10 17v3', 'M14 17v3', 'M8 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0', 'M14 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'] },
    { id: 'jazz', l: 'Jazz', g: ['jazz'], c: '#1D9E75', ic: ['M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0', 'M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0', 'M9 17v-13h10v13', 'M9 8h10'] },
    { id: 'films', l: 'Films', g: ['soundtrack'], c: '#378ADD', ic: ['M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12', 'M8 4l0 16', 'M16 4l0 16', 'M4 8l4 0', 'M4 16l4 0', 'M4 12l16 0', 'M16 8l4 0', 'M16 16l4 0'] }
  ];
  var CHECK = 'M5 12l5 5l10 -10';
  var DCOL = ['#85B7EB', '#EF9F27', '#D85A30', '#1D9E75', '#534AB7', '#D4537E', '#5DCAA5'];
  var svgI = function (ds, cls) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + ds.map(function (d) { return '<path d="' + d + '"/>'; }).join('') + '</svg>'; };
  var DECS = [[1960, 'Années 60'], [1970, 'Années 70'], [1980, 'Années 80'], [1990, 'Années 90'], [2000, 'Années 2000'], [2010, 'Années 2010'], [2020, 'Années 2020']];
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var buildSeq = 0;
  function oneSearch(c, off) {
    var years = c.d ? 'year:' + c.d + '-' + (c.d + 9) : '';
    var tryG = function (i) {
      var q = ((c.g ? 'genre:"' + c.g.g[i] + '" ' : '') + years).trim() || 'year:1960-2029';
      return api('/search?type=track&limit=10&offset=' + off + '&q=' + encodeURIComponent(q)).then(function (x) {
        var it = (x.ok && x.j && x.j.tracks && x.j.tracks.items) || [];
        if (!it.length && x.ok && c.g && i + 1 < c.g.g.length) return tryG(i + 1);
        return { items: it, status: x.status };
      });
    };
    return tryG(0).catch(function () { return { items: [], status: 0 }; });
  }
  function buildPool() {
    var gens = ls.get(K.gen) || [], decs = (ls.get(K.dec) || []).slice().sort();
    var G = GENRES.filter(function (g) { return gens.indexOf(g.id) >= 0; }); if (!G.length) G = [null];
    var D = decs.length ? decs : [null], combos = [];
    G.forEach(function (g) { D.forEach(function (d) { combos.push({ g: g, d: d }); }); });
    if (combos.length > 8) combos = shuffle(combos).slice(0, 8);
    var pages = Math.max(1, Math.min(3, Math.ceil(10 / combos.length))), jobs = [];
    combos.forEach(function (c) { shuffle([0, 10, 20, 30, 40, 50, 60, 70]).slice(0, pages).forEach(function (o) { jobs.push([c, o]); }); });
    var seq = ++buildSeq, res = [], fail = 0, last = 0;
    st.wait = 0; st.loading = true; st.err = ''; st.msg = ''; draw();
    var run = function (i) {
      if (i >= jobs.length || seq !== buildSeq) return Promise.resolve();
      return Promise.all(jobs.slice(i, i + 2).map(function (j) { return oneSearch(j[0], j[1]); })).then(function (r) {
        r.forEach(function (x) { if (x.items.length) res = res.concat(x.items); else if (x.status && x.status !== 200) { fail++; last = x.status; } });
        if (r.some(function (x) { return x.status === 429; })) return;
        return new Promise(function (ok) { setTimeout(ok, 350); }).then(function () { return run(i + 2); });
      });
    };
    return run(0).then(function () {
      if (seq !== buildSeq) return;
      var seen = {}, perArtist = {}, out = [];
      shuffle(res).forEach(function (tr) {
        if (!tr || tr.type === 'episode' || !tr.uri || !tr.name || tr.explicit || (tr.duration_ms || 0) < 45000) return;
        var who = (tr.artists || []).map(function (a) { return a.name; }).slice(0, 2).join(', '), t = cleanTitle(tr.name) || tr.name;
        var key = (t + '|' + who).toLowerCase(); if (seen[tr.id] || seen[key]) return;
        var a0 = ((tr.artists || [])[0] || {}).id || who; if ((perArtist[a0] || 0) >= 3) return;
        seen[tr.id] = seen[key] = 1; perArtist[a0] = (perArtist[a0] || 0) + 1;
        out.push({ id: 'sp:' + tr.id, t: t, who: who, uri: tr.uri, d: tr.duration_ms, img: cover(tr) });
      });
      st.loading = false;
      if (out.length < 6) { st.err = last === 429 ? 'Spotify demande de patienter une minute, puis clique sur Renouveler.' : fail ? 'Spotify refuse la recherche (' + last + ').' : 'Pas assez de morceaux trouvés. Essaie d\'autres styles ou d\'autres années.'; }
      else { ls.set(K.tr2, out.slice(0, 300)); st.msg = out.length + ' morceaux prêts pour le Blind test.'; }
      draw();
    }).catch(function () { if (seq !== buildSeq) return; st.loading = false; st.err = 'Impossible de joindre Spotify.'; draw(); });
  }
  // premier chargement automatique : tous les styles et toutes les années, sans rien avoir à choisir
  function autoBuild() {
    if (!connected() || mode() !== 'st' || st.loading || (ls.get(K.tr2) || []).length >= 6 || Date.now() - (st.autoAt || 0) < 60000) return;
    st.autoAt = Date.now(); planBuild(300);
  }
  function planBuild(ms) { clearTimeout(st.bt); st.wait = 1; st.bt = setTimeout(buildPool, ms); }
  function styleHTML() {
    var gens = ls.get(K.gen) || [], decs = ls.get(K.dec) || [];
    var ck = '<span class="ck">' + svgI([CHECK]) + '</span>';
    var g = GENRES.map(function (x) { var on = gens.indexOf(x.id) >= 0; return '<button type="button" class="spot-t' + (on ? ' on' : '') + '" style="--c:' + x.c + '" data-spot="gen" data-v="' + x.id + '">' + ck + svgI(x.ic) + '<span>' + esc(x.l) + '</span></button>'; }).join('');
    var d = DECS.map(function (x, i) { var on = decs.indexOf(x[0]) >= 0; return '<button type="button" class="spot-t spot-d' + (x[0] >= 2000 ? ' l4' : '') + (on ? ' on' : '') + '" style="--c:' + DCOL[i] + '" data-spot="dec" data-v="' + x[0] + '">' + ck + '<b>' + (x[0] >= 2000 ? x[0] : String(x[0]).slice(2)) + '</b><span>années</span></button>'; }).join('');
    return '<div class="spot-g4">' + g + '</div><div class="spot-g7">' + d + '</div><div class="spot-row">' + btn('again', '↻ Renouveler', 'ghost') + '</div>';
  }

  // ---- lecteur Spotify (Web Playback SDK) ------------------------------------------------------------------------
  function loadSdk() {
    return new Promise(function (res, rej) {
      if (root.Spotify && root.Spotify.Player) return res();
      root.onSpotifyWebPlaybackSDKReady = function () { res(); };
      var s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; s.async = true; s.onerror = function () { rej(new Error('sdk')); };
      document.head.appendChild(s);
      setTimeout(function () { rej(new Error('délai')); }, 12000);
    });
  }
  function initPlayer() {
    if (st.player || st.state === 'starting') return Promise.resolve();
    if (!connected()) return Promise.resolve();
    st.state = 'starting'; draw();
    return loadSdk().then(function () {
      return new Promise(function (res) {
        var P = new root.Spotify.Player({ name: 'Le Grand Défi', getOAuthToken: function (cb) { token().then(cb).catch(function () { cb(''); }); }, volume: 0.5 });
        var done = false, fin = function (s, e) { if (done) return; done = true; st.state = s; if (e) { st.err = e; lg('lecteur : ' + e); toastE(e); } else lg('lecteur : ' + s); draw(); res(); };
        P.addListener('ready', function (d) { st.dev = d.device_id; st.player = P; fin('ready'); if (st.pend) { var p = st.pend; st.pend = null; spPlay(p.key, p.vol); } });
        P.addListener('autoplay_failed', function () { lg('autoplay bloqué'); st.needGesture = 1; unlockBtn(); });
        P.addListener('not_ready', function () { st.dev = null; st.state = 'starting'; draw(); });
        P.addListener('initialization_error', function () { fin('error', 'Ce navigateur ne peut pas lire Spotify (protection de contenu absente).'); });
        P.addListener('authentication_error', function () { fin('error', 'Spotify a refusé la connexion du lecteur. Reconnecte-toi.'); });
        P.addListener('account_error', function () { fin('error', 'Le lecteur de Spotify demande un compte Premium (pas Lite/Mini).'); });
        P.addListener('playback_error', function (e) { if (/no list was loaded|Cannot perform operation/i.test((e && e.message) || '')) { lg('ignoré : ' + e.message); return; } st.err = 'Lecture impossible : ' + ((e && e.message) || 'erreur'); lg(st.err); toastE(st.err); draw(); });
        st.player = P;
        P.connect().then(function (ok) { if (ok === false) fin('error', 'Le lecteur Spotify n\'a pas pu démarrer.'); });
        setTimeout(function () { if (!done) { st.player = null; fin('error', 'Le lecteur Spotify ne répond pas (essaie de te reconnecter, ou utilise les mélodies).'); } }, 9000);
      });
    }).catch(function () { st.player = null; st.state = 'error'; st.err = 'Impossible de charger le lecteur Spotify (Internet ?).'; draw(); });
  }
  var ready = function () { return st.state === 'ready' && !!st.dev; };

  // ---- ce que le jeu utilise ---------------------------------------------------------------------------------------
  function enabled() { var u = ls.get(K.use); if (!connected()) { if (Date.now() - (st.linkAt || 0) > 8000) { st.linkAt = Date.now(); cloudSync(); } return false; } return u === null || u === 1; }
  // liste de morceaux pour le Blind test, ou null (alors le jeu garde ses petites mélodies)
  function tunes(lvl) {
    if (!enabled()) { lg('jeu : Spotify inactif (' + (connected() ? 'désactivé' : 'non connecté') + ') → mélodies'); if (!connected()) toastE('Spotify n\'est pas connecté sur cet ordinateur : le jeu utilise les petites mélodies'); return null; }
    var t = tracks();
    if (LV[lvl]) { var lv = lvList(lvl); buildLevel(lvl); if (lv.length >= 5) t = lv; else toast('Liste en préparation : morceaux habituels pour cette partie'); }
    if (t.length < 6 && !(LV[lvl] && t.length >= 5)) { lg('jeu : seulement ' + t.length + ' morceaux → mélodies'); toastE('Pas assez de morceaux Spotify prêts (' + t.length + ') : le jeu utilise les petites mélodies'); autoBuild(); return null; }
    lg('jeu : ' + t.length + ' morceaux Spotify, lecteur ' + st.state); toast('Spotify : ' + t.length + ' morceaux prêts');
    if (!ready()) initPlayer();
    return t.map(function (x) { return { id: x.id, t: x.t, who: x.who, sp: 1, uri: x.uri, d: x.d, img: x.img || '' }; });
  }
  // ---- listes Facile / Moyen / Difficile : [titre, artiste, seconde de départ (quelques secondes avant le passage connu)] ----
  // Minutages approximatifs, à corriger à l'oreille : changer le 3e nombre.
  var LV = {
    f: [['We Will Rock You', 'Queen', 0], ['Billie Jean', 'Michael Jackson', 0], ['Alors on danse', 'Stromae', 0], ['Dernière danse', 'Indila', 50], ['Take On Me', 'a-ha', 5],
      ['Another One Bites the Dust', 'Queen', 0], ['Happy', 'Pharrell Williams', 42], ['Shape of You', 'Ed Sheeran', 0], ['Blinding Lights', 'The Weeknd', 20], ['Seven Nation Army', 'The White Stripes', 0]],
    m: [['Un autre monde', 'Téléphone', 0], ['September', 'Earth, Wind & Fire', 42], ['Africa', 'Toto', 62], ['Sweet Dreams', 'Eurythmics', 0], ['Wonderwall', 'Oasis', 0],
      ['Get Lucky', 'Daft Punk', 72], ['L\'aventurier', 'Indochine', 0], ['Ça plane pour moi', 'Plastic Bertrand', 0], ['Smells Like Teen Spirit', 'Nirvana', 0], ['Born to Be Alive', 'Patrick Hernandez', 0]],
    d: [['Psycho Killer', 'Talking Heads', 0], ['La nuit je mens', 'Alain Bashung', 0], ['A Forest', 'The Cure', 40], ['Love Will Tear Us Apart', 'Joy Division', 0], ['Heroes', 'David Bowie', 0],
      ['Once in a Lifetime', 'Talking Heads', 0], ['Osez Joséphine', 'Alain Bashung', 0], ['Nougayork', 'Claude Nougaro', 0], ['Golden Brown', 'The Stranglers', 0], ['Road to Nowhere', 'Talking Heads', 20]]
  };
  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var lvList = function (l) { return (ls.get('gd_spot_lv') || {})[l] || []; };
  var lvBusy = {};
  // retrouve sur Spotify les morceaux d'une liste (une fois, puis gardés sur l'ordinateur)
  function buildLevel(l) {
    if (!LV[l] || lvBusy[l] || !connected()) return Promise.resolve();
    lvBusy[l] = 1;
    var have = {}; lvList(l).forEach(function (x) { have[x.k] = x; });
    var out = [];
    var one = function (i) {
      if (i >= LV[l].length) return Promise.resolve();
      var e = LV[l][i], k = norm(e[0] + e[1]);
      if (have[k]) { have[k].s = e[2]; out.push(have[k]); return one(i + 1); }
      return api('/search?type=track&limit=5&q=' + encodeURIComponent(e[0] + ' ' + e[1])).then(function (x) {
        var a0 = norm(e[1].split(',')[0]);
        var tr = ((x.ok && x.j && x.j.tracks && x.j.tracks.items) || []).filter(function (t) { return t && t.uri && (t.artists || []).some(function (a) { return norm(a.name).indexOf(a0) >= 0; }) && norm(t.name).indexOf(norm(e[0])) >= 0; })[0];
        if (tr) out.push({ k: k, id: 'sp:' + l + ':' + tr.id, t: e[0], who: e[1], uri: tr.uri, d: tr.duration_ms, img: cover(tr), s: e[2] });
        return new Promise(function (ok) { setTimeout(ok, 250); }).then(function () { return one(i + 1); });
      });
    };
    return one(0).catch(function () { /* on garde ce qui est trouvé */ }).then(function () {
      var all = ls.get('gd_spot_lv') || {}; if (out.length) { all[l] = out; ls.set('gd_spot_lv', all); } lvBusy[l] = 0; lg('liste ' + l + ' : ' + out.length + ' morceaux');
    });
  }
  // ---- repérage du refrain : paroles minutées de LRCLIB (gratuit, sans clé) ----------------------------------------
  // on démarre 6 s avant le premier passage dont les phrases reviennent le plus dans la chanson
  function chorusAt(lrc) {
    var L = [];
    String(lrc || '').split('\n').forEach(function (l) { var m = /^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(l.trim()); if (m && norm(m[3])) L.push({ t: +m[1] * 60 + +m[2], x: norm(m[3]) }); });
    var n = {}; L.forEach(function (l) { n[l.x] = (n[l.x] || 0) + 1; });
    var w = L.map(function (l, i) { if (n[l.x] < 2) return 0; var v = 0; for (var k = i; k < i + 4 && k < L.length; k++) if (n[L[k].x] > 1) v += n[L[k].x]; return v; });
    var max = Math.max.apply(null, w.concat(0));
    if (!max) return -1;
    for (var i = 0; i < L.length; i++) if (w[i] >= max * 0.75) return Math.max(0, Math.round(L[i].t - 6));
    return -1;
  }
  function chorus(list) {
    var todo = (list || []).map(function (x) { return byId(x.id); }).filter(function (tr) { return tr && (ls.get('gd_spot_at') || {})[tr.uri] === undefined; });
    var one = function (i) {
      if (i >= todo.length) return Promise.resolve();
      var tr = todo[i];
      return fetch('https://lrclib.net/api/search?track_name=' + encodeURIComponent(tr.t) + '&artist_name=' + encodeURIComponent(String(tr.who).split(', ')[0]))
        .then(function (r) { if (!r.ok) throw new Error('lrclib ' + r.status); return r.json(); })
        .then(function (j) {
          // la version la plus proche en durée de celle de Spotify, sinon les minutages seraient décalés
          var v = (j || []).filter(function (x) { return x.syncedLyrics && Math.abs(x.duration - tr.d / 1000) <= 4; }).sort(function (a, b) { return Math.abs(a.duration - tr.d / 1000) - Math.abs(b.duration - tr.d / 1000); })[0];
          var all = ls.get('gd_spot_at') || {}; all[tr.uri] = v ? chorusAt(v.syncedLyrics) : -1; ls.set('gd_spot_at', all);
          lg('refrain ' + tr.t + ' : ' + all[tr.uri] + ' s');
        }).catch(function (e) { lg('refrain introuvable : ' + (e && e.message)); })
        .then(function () { return one(i + 1); });
    };
    return one(0);
  }
  function buildLevels() { return buildLevel('f').then(function () { return buildLevel('m'); }).then(function () { return buildLevel('d'); }); }
  var byId = function (id) { var a = tracks().concat(lvList('f'), lvList('m'), lvList('d')); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; };

  // ---- où sort le son ? « Appli Spotify » (Spotify Connect : ton PC ou ton téléphone, fiable) ou « Ce navigateur » (lecteur intégré) ----
  var NOOP = function () { /* ignoré */ };
  function outMode() { return ls.get(K.out) === 'app' ? 'app' : 'sdk'; }
  function getDevs(force) {
    if (!force && st.devs && Date.now() - (st.devsAt || 0) < 15000) return Promise.resolve(st.devs);
    return api('/me/player/devices').then(function (x) { st.devs = (x && x.ok && x.j && x.j.devices) || []; st.devsAt = Date.now(); if (!force) lg('appareils Spotify : ' + (st.devs.map(function (d) { return d.name; }).join(', ') || 'aucun')); return st.devs; }).catch(function () { return st.devs || []; });
  }
  function appList(list) { return (list || []).filter(function (d) { return d.id !== st.dev && d.name !== 'Le Grand Défi' && !d.is_restricted; }); }
  function pickApp(list) {
    var c = appList(list), pref = ls.get(K.dev); if (!c.length) return null;
    var f = function (fn) { for (var i = 0; i < c.length; i++) if (fn(c[i])) return c[i]; return null; };
    return (pref && (f(function (d) { return d.id === pref.id; }) || f(function (d) { return d.name === pref.name; }))) || f(function (d) { return /computer/i.test(d.type) && d.is_active; }) || f(function (d) { return /computer/i.test(d.type); }) || f(function (d) { return d.is_active; }) || c[0];
  }
  function route() {
    var m = outMode(); if (m === 'sdk') return Promise.resolve({ k: 'sdk' });
    if (m === 'auto' && Date.now() - (st.appBad || 0) < 120000) return Promise.resolve({ k: 'sdk' });
    return getDevs(false).then(function (l) { var d = pickApp(l); if (d) return { k: 'app', d: d }; return { k: m === 'app' ? 'none' : 'sdk' }; });
  }
  function spPlay(key, vol, n) {
    var id = String(key).split(',')[0], tr = byId(id);
    if (!tr) return;
    if (st.cur === key) return;
    if (st.live && key.indexOf('trial') < 0 && st.lastId === id && Date.now() - (st.lastAt || 0) < 25000) { st.cur = key; lg('relance ignorée (même morceau)'); return; }
    if (st.busy) { st.nx = [key, vol, n]; return; }
    st.busy = 1; st.cur = key; st.lastId = id; st.lastAt = Date.now();
    route().then(function (r) {
      if (st.cur !== key) { st.busy = 0; return; }
      if (r.k === 'none') { st.busy = 0; st.cur = null; st.outName = ''; st.err = 'Aucun appareil Spotify trouvé : ouvre l\'appli Spotify sur ton PC ou ton téléphone.'; toastE(st.err); draw(); return; }
      if (r.k === 'app') return playApp(r.d, tr, key, vol, n);
      return playSdk(tr, key, vol, n);
    }).catch(function () { st.busy = 0; st.cur = null; lg('lecture : erreur'); });
  }
  function startPos(tr) { var c = (ls.get('gd_spot_at') || {})[tr.uri]; if (c >= 0) return Math.min(c * 1000, tr.d - 30000); return tr.s != null ? tr.s * 1000 : Math.round(tr.d * (0.12 + Math.random() * 0.4)); }
  function playApp(d, tr, key, vol, n) {
    st.outName = d.name; st.outKind = 'app'; lg('son sur : ' + d.name + ' (' + d.type + ')');
    return api('/me/player/play?device_id=' + encodeURIComponent(d.id), { method: 'PUT', body: { uris: [tr.uri], position_ms: startPos(tr) } }).then(function (x) {
      if (x && (x.ok || x.status === 204)) st.liveApp = d.id; else if (x && x.status === 404) { st.devsAt = 0; if ((n || 0) >= 1 && outMode() === 'auto') st.appBad = Date.now(); }
      afterPlay(x, key, vol, n, function () {
        api('/me/player').then(function (z) {
          if (st.cur !== key) return;
          if (z && z.j && z.j.is_playing) { lg('ça joue sur ' + d.name); draw(); return; }
          lg('rien ne joue sur ' + d.name);
          if ((n || 0) < 2) { st.cur = null; st.devsAt = 0; spPlay(key, vol, (n || 0) + 1); }
          else if (outMode() === 'auto') { st.appBad = Date.now(); st.cur = null; spPlay(key, vol, 0); }
          else { st.err = 'L\'appli Spotify ne joue pas : ouvre-la sur ' + d.name + ' puis réessaie.'; toastE(st.err); draw(); }
        }).catch(NOOP);
      });
    }).catch(function () { st.busy = 0; st.cur = null; lg('lecture : erreur réseau'); });
  }
  function playSdk(tr, key, vol, n) {
    if (!ready()) { st.busy = 0; st.cur = null; st.pend = { key: key, vol: vol }; lg('musique en attente : lecteur pas prêt (' + st.state + ')'); initPlayer(); setTimeout(function () { if (st.pend && st.pend.key === key && !ready()) toastE('Spotify : le lecteur n\'est pas prêt' + (st.err ? ' (' + st.err + ')' : '') + '. Ouvre l\'appli Spotify sur ton PC et choisis « Appli Spotify » dans les Réglages.'); }, 6000); return; }
    st.outName = 'ce navigateur'; st.outKind = 'sdk'; st.liveApp = null;
    try { st.player.setVolume(Math.max(0.2, Math.min(1, vol || 0.6))); st.player.activateElement && st.player.activateElement(); } catch (e) { /* ignoré */ }
    return api('/me/player/play?device_id=' + encodeURIComponent(st.dev), { method: 'PUT', body: { uris: [tr.uri], position_ms: startPos(tr) } }).then(function (x) {
      afterPlay(x, key, vol, n, function () {
        if (st.cur !== key || !st.player || !st.player.getCurrentState) return;
        st.player.getCurrentState().then(function (z) {
          if (st.cur !== key) return;
          if (!z) { lg('rien ne joue → nouvel essai'); if ((n || 0) < 3) { st.cur = null; spPlay(key, vol, (n || 0) + 1); } return; }
          if (z.paused) {
            lg('lecteur en pause (son bloqué ?) → reprise'); try { st.player.activateElement && st.player.activateElement(); } catch (e) { /* ignoré */ }
            st.player.resume().then(function () { return new Promise(function (r) { setTimeout(r, 1200); }); }).then(function () { return st.player.getCurrentState(); }).then(function (z2) {
              if (st.cur !== key) return;
              if (z2 && !z2.paused) { lg('ça joue (reprise)'); return; }
              lg('son bloqué par le navigateur'); st.needGesture = 1; unlockBtn(); return getDevs(true).then(function (l) { if (pickApp(l)) { st.appBad = 0; st.cur = null; ls.get(K.out) !== 'sdk' && spPlay(key, vol, 0); toastE('Le navigateur bloque le son : bascule sur l\'appli Spotify'); } else toastE('Le navigateur bloque le son : clique sur l\'écran, ou ouvre l\'appli Spotify sur ton PC'); });
            }).catch(NOOP);
          } else lg('ça joue');
        }).catch(NOOP);
      });
    }).catch(function () { st.busy = 0; st.cur = null; lg('lecture : erreur réseau'); });
  }
  function afterPlay(x, key, vol, n, verify) {
    st.busy = 0; var q = st.nx; st.nx = null;
    if (q && q[0] !== key) { if (st.cur === key) st.cur = null; setTimeout(function () { spPlay(q[0], q[1], q[2]); }, 300); return; }
    if (x && !x.ok && x.status !== 204) {
      var why = x.j && x.j.error && x.j.error.message ? ' ' + x.j.error.message : '';
      lg('lecture refusée ' + x.status + why); st.cur = null;
      if ((x.status === 404 || x.status === 502 || x.status === 429) && (n || 0) < 3) setTimeout(function () { spPlay(key, vol, (n || 0) + 1); }, x.status === 429 ? 2500 : 900);
      else { st.err = 'Spotify refuse de lancer le morceau (' + x.status + ').'; toastE(st.err + why); }
      return;
    }
    lg('lecture lancée'); st.live = true; if (st.cur !== key) { if (!st.cur) spStop(1); return; }
    setTimeout(verify, 2500);
  }
  function spStop(force) {
    st.pend = null;
    if (!st.cur && !force) return;
    st.cur = null;
    if (!st.live) return;
    st.live = false;
    if (st.liveApp) { var dv = st.liveApp; st.liveApp = null; api('/me/player/pause?device_id=' + encodeURIComponent(dv), { method: 'PUT' }).catch(NOOP); }
    try { if (st.player) st.player.pause().catch(function () { /* rien ne jouait */ }); } catch (e) { /* ignoré */ }
  }
  // Le jeu parle toujours à « SALLE_MEL.sync » : on y branche Spotify pour les morceaux « sp: »
  function wrapMel() {
    var M = root.SALLE_MEL; if (!M || M.__spot) return;
    var orig = M.sync; M.__spot = 1;
    M.sync = function (key, t, vol) {
      if (key && String(key).indexOf('sp:') === 0) { if (M.key) M.stop(); spPlay(key, vol); return; }
      spStop();
      return orig.call(M, key, t, vol);
    };
  }
  // les navigateurs veulent un geste de l'utilisateur avant de laisser jouer du son
  var unlock = function () { if (st.player && st.player.activateElement) { try { st.player.activateElement(); } catch (e) { /* ignoré */ } } if (st.needGesture && st.player && st.live) { st.needGesture = 0; try { st.player.resume().catch(NOOP); } catch (e) { /* ignoré */ } } };
  ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { document.addEventListener(ev, unlock, true); });
  // bouton bien visible quand le navigateur refuse de lancer le son sans clic : un seul clic suffit, ensuite tout le Blind test sonne
  function unlockBtn() {
    if (document.getElementById('spUnlock')) return;
    var b = document.createElement('button'); b.id = 'spUnlock'; b.type = 'button'; b.textContent = '🔊 Activer le son';
    b.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;padding:16px 28px;border:0;border-radius:18px;background:#F2B01E;color:#1F3A5F;font:700 22px Lilita One,Nunito,sans-serif;box-shadow:0 5px 0 #b9820f,0 10px 24px rgba(0,0,0,.3);cursor:pointer';
    b.addEventListener('click', function () {
      st.needGesture = 0; try { st.player && st.player.activateElement && st.player.activateElement(); st.player && st.player.resume().catch(NOOP); } catch (e) { /* ignoré */ }
      lg('bouton « Activer le son » cliqué'); b.remove(); st.cur = null;
    });
    document.body.appendChild(b); setTimeout(function () { b.remove(); }, 20000);
  }

  // ---- encart dans les Réglages ----------------------------------------------------------------------------------
  function toast(t) {
    var d = document.createElement('div'); d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1db954;color:#fff;font:800 16px system-ui;padding:12px 20px;border-radius:99px;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.35)';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500);
  }
  var btn = function (a, l, cls, v) { return '<button type="button" class="spot-b ' + (cls || '') + '" data-spot="' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : '') + '>' + l + '</button>'; };
  function boxInner() {
    var cid = clientId(), h = '<b class="rgt">Spotify · Blind test avec de vraies musiques</b>';
    h += '<p class="spot-p">Utilise ton compte Spotify Premium : le Blind test joue des extraits de ta playlist, dans ce navigateur, où que tu sois (ou sur ton appli Spotify si tu préfères).</p>';
    var okHost = location.protocol === 'https:' || location.hostname === '127.0.0.1';
    if (!okHost) h += '<p class="spot-e">Spotify n\'accepte la connexion que depuis une adresse https (ou 127.0.0.1). Ouvre l\'appli depuis son adresse en ligne.</p>';
    if (!connected()) {
      if (!DEFAULT_CID) {
        h += '<ol class="spot-ol"><li>Va sur <b>developer.spotify.com/dashboard</b> et crée une application (nom libre).</li>' +
          '<li>Dans « Redirect URIs », ajoute exactement : <code class="spot-c">' + esc(redirectUri()) + '</code> ' + btn('copy', 'Copier') + '</li>' +
          '<li>Coche « Web API » et « Web Playback SDK », puis enregistre.</li>' +
          '<li>Copie le « Client ID » de ton application ici :</li></ol>';
        h += '<div class="spot-row"><input class="spot-i" id="spotCid" placeholder="Client ID (32 caractères)" value="' + esc(cid) + '" autocomplete="off" spellcheck="false">' + btn('save', 'Enregistrer') + '</div>';
      }
      h += '<div class="spot-row">' + btn('login', 'Connecter Spotify', 'pri' + (cid ? '' : ' off')) + '</div>';
    } else {
      var me = st.me;
      h += '<div class="spot-ok">Connecté' + (me ? ' : <b>' + esc(me.name) + '</b>' + (me.product === 'premium' ? ' · Premium ✓' : ' · <span class="spot-w">compte non Premium</span>') : '') + '</div>';
      var sel = ls.get(K.pl), pls = st.pls, md = mode();
      h += '<div class="spot-row">' + btn('src_pl', 'Ma playlist', md === 'pl' ? 'on' : '') + btn('src_st', 'Styles et années', md === 'st' ? 'on' : '') + '</div>';
      if (md === 'st') h += styleHTML();
      else if (pls && pls.length) {
        h += '<div class="spot-row"><select class="spot-i" id="spotPl"><option value="">Choisis une playlist…</option>' + pls.map(function (p) { return '<option value="' + esc(p.id) + '"' + (sel && sel.id === p.id ? ' selected' : '') + '>' + esc(p.name) + (p.n ? ' (' + p.n + ')' : '') + '</option>'; }).join('') + '</select></div>';
      } else if (pls) h += '<p class="spot-p">Aucune de tes playlists n\'est lisible. Crée une playlist à ton nom sur Spotify.</p>';
      else h += '<p class="spot-p">Chargement de tes playlists…</p>';
      var n = tracks().length;
      if (md === 'pl' && sel && n) h += '<p class="spot-p"><b>' + esc(sel.name) + '</b> : ' + n + ' morceaux.</p>';
      else if (md === 'st' && n) h += '<p class="spot-p">' + n + ' morceaux prêts.</p>';
      var use = ls.get(K.use) !== 0;
      h += '<div class="spot-row"><span>Blind test avec Spotify :</span>' + btn('use1', 'Oui', use ? 'on' : '') + btn('use0', 'Non (mélodies)', use ? '' : 'on') + '</div>';
      var s = st.state === 'ready' ? '<span class="spot-g">Lecteur prêt ✓</span>' : st.state === 'starting' ? 'Lecteur en démarrage…' : st.state === 'error' ? '<span class="spot-w">Lecteur indisponible</span>' : 'Lecteur arrêté';
      h += '<div class="spot-row"><span>' + s + '</span>' + btn('player', 'Démarrer le lecteur') + (n ? btn('test', '▶ Écouter un extrait') : '') + btn('logout', 'Déconnecter', 'ghost') + '</div>';
      h += outHTML() + trialHTML();
    }
    if (st.loading) h += '<p class="spot-p">Chargement de la playlist…</p>';
    if (st.err) h += '<p class="spot-e">' + esc(st.err) + '</p>'; else if (st.msg) h += '<p class="spot-m">' + esc(st.msg) + '</p>';
    return h;
  }
  // ---- choix de la sortie du son (Réglages) ----------------------------------------------------------------------
  function outHTML() {
    var m = outMode(), pref = ls.get(K.dev), L = appList(st.devs);
    var h = '<div class="spot-sep"></div><b class="rgt">Où sort le son ?</b><div class="spot-row">' + btn('out_sdk', 'Ce navigateur (partout)', m === 'sdk' ? 'on' : '') + btn('out_app', 'Appli Spotify (PC ou téléphone)', m === 'app' ? 'on' : '') + '</div>';
    if (m !== 'sdk') {
      if (L.length) h += '<div class="spot-row"><select class="spot-i" id="spotDev">' + L.map(function (d) { var cur = pickApp(st.devs); return '<option value="' + esc(d.id) + '"' + (cur && cur.id === d.id ? ' selected' : '') + '>' + esc(d.name) + ' (' + esc(d.type) + ')</option>'; }).join('') + '</select>' + btn('devs', '↻ Chercher') + '</div>';
      else h += '<p class="spot-p">Aucun appareil Spotify trouvé. Ouvre l\'appli Spotify sur ton PC ou ton téléphone, puis ' + btn('devs', '↻ Chercher') + '</p>';
    }
    if (st.outName) h += '<p class="spot-p">Dernier son envoyé sur : <b>' + esc(st.outName) + '</b></p>';
    return h;
  }
  // ---- mode essai : tester la musique et l'écran de réponse sans lancer une vraie partie ----------------------------
  function trialHTML() {
    var t = tracks(), im = t.filter(function (x) { return x.img; }).length, tr = st.trial;
    var pill = function (ok, txt) { return '<span class="spot-pl ' + (ok ? 'ok' : 'ko') + '">' + txt + '</span>'; };
    var h = '<div class="spot-sep"></div><b class="rgt">Mode essai</b><div class="spot-row">' +
      pill(!!st.cloudRt, st.cloudRt ? 'Compte lié ✓' : 'Compte non lié') + pill(ready(), ready() ? 'Lecteur prêt ✓' : 'Lecteur arrêté') +
      pill(t.length >= 6, t.length + ' morceaux') + pill(im > 0, im + ' pochettes') + '</div>';
    var L = (ls.get('gd_spot_log') || []).slice(-6);
    if (L.length) h += '<div class="spot-lg">' + L.map(esc).join('<br>') + '</div>';
    if (!tr) return h + '<div class="spot-row">' + btn('trial', '▶ Essayer un tour', t.length ? 'pri' : 'pri off') + '</div>';
    var rev = tr.ph === 'rev', cov = rev && tr.t.img && /^https:\/\//.test(tr.t.img) ? '<div class="spot-cov" style="background-image:url(' + esc(tr.t.img) + ')"></div>' : '';
    var eq = '<div class="spot-eq">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return '<i style="animation-delay:-' + (i * 0.17).toFixed(2) + 's"></i>'; }).join('') + '</div>';
    h += '<div class="spot-sg">' + cov + (rev ? '<div class="spot-ba">' + esc(tr.t.t) + '</div><div class="spot-bs">' + esc(tr.t.who) + '</div>' : '<div class="spot-dk"></div>' + eq) + '</div>';
    return h + '<div class="spot-row">' + (rev ? '' : btn('trev', 'Révéler', 'pri')) + btn('trial', 'Morceau suivant') + btn('tstop', 'Fermer', 'ghost') + '</div>';
  }
  function trialPlay() {
    var t = tracks(); if (!t.length) return;
    var pick = t[Math.floor(Math.random() * t.length)];
    if (t.length > 1 && st.trial && st.trial.t.id === pick.id) pick = t[(t.indexOf(pick) + 1) % t.length];
    st.trial = { t: pick, ph: 'listen' }; st.cur = null; draw();
    var go = function () { spPlay(pick.id + ',trial' + Date.now(), 0.7); };
    if (ready()) go(); else initPlayer().then(go);
  }
  function css() {
    if (document.getElementById('spotCss')) return;
    var s = document.createElement('style'); s.id = 'spotCss';
    s.textContent = '.spot-p{margin:6px 0 10px;opacity:.85;font-size:14px;line-height:1.4}.spot-ol{margin:6px 0 10px 18px;font-size:14px;line-height:1.55}.spot-c{background:rgba(0,0,0,.28);padding:2px 7px;border-radius:6px;word-break:break-all;font-size:13px}' +
      '.spot-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.spot-i{flex:1;min-width:200px;min-height:42px;border-radius:10px;border:2px solid var(--line,#3b4a8f);background:var(--surf,#14204d);color:var(--ink,#fff);padding:0 12px;font:600 15px system-ui}' +
      '.spot-b{min-height:42px;padding:0 16px;border-radius:999px;font-weight:700;border:2px solid var(--line,#3b4a8f);background:var(--surf,#14204d);color:var(--ink,#fff);cursor:pointer}.spot-b.on{border-color:#1db954;color:#1db954}.spot-b.pri{background:#1db954;border-color:#1db954;color:#06210f}.spot-b.off{opacity:.4;pointer-events:none}.spot-b.ghost{opacity:.8}' +
      '.spot-g4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0}@media(max-width:560px){.spot-g4{grid-template-columns:repeat(3,minmax(0,1fr))}.spot-g7{grid-template-columns:repeat(4,minmax(0,1fr))}}.spot-g7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin:14px 0}.spot-t{position:relative;height:92px;border-radius:14px;background:var(--surf,#14204d);border:2px solid var(--line,#3b4a8f);color:var(--ink,#fff);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font:700 14px system-ui;cursor:pointer;padding:0 6px;text-align:center}.spot-t svg{width:30px;height:30px;fill:none;stroke:var(--c);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.spot-t.on{background:var(--c);border-color:#fff;color:#fff}.spot-t.on svg{stroke:#fff}.spot-t .ck{position:absolute;top:6px;right:6px;width:20px;height:20px;border-radius:50%;background:#fff;display:none;align-items:center;justify-content:center}.spot-t.on .ck{display:flex}.spot-t .ck svg{width:14px;height:14px;stroke:#0b1535;stroke-width:3}.spot-d{height:74px;gap:0}.spot-d b{font-size:26px;font-weight:800;line-height:1;color:var(--c)}.spot-d.l4 b{font-size:21px}.spot-d .ck{top:4px;right:4px;width:16px;height:16px}.spot-d .ck svg{width:11px;height:11px}.spot-d.on b{color:#fff}.spot-d span:not(.ck){font-size:11px;opacity:.85;margin-top:4px}.spot-lg{font:600 12px ui-monospace,Consolas,monospace;opacity:.85;background:rgba(0,0,0,.25);border-radius:10px;padding:8px 10px;margin:6px 0;line-height:1.5;word-break:break-word}.spot-sep{height:2px;background:var(--line,#3b4a8f);opacity:.5;margin:16px 0 10px}.spot-pl{font:700 13px system-ui;padding:5px 11px;border-radius:99px;border:2px solid var(--line,#3b4a8f)}.spot-pl.ok{border-color:#1db954;color:#1db954}.spot-pl.ko{border-color:#ffb454;color:#ffb454}.spot-sg{position:relative;aspect-ratio:16/9;max-width:560px;border-radius:14px;overflow:hidden;background:#0b1535;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;margin:10px 0;color:#fff}.spot-cov{position:absolute;inset:-3%;background-size:cover;background-position:center;filter:brightness(.62)}.spot-dk{width:34%;aspect-ratio:1;border-radius:50%;background:repeating-radial-gradient(circle,#1a1f3a 0 3px,#10142b 3px 6px);border:3px solid #2c3a7a;position:relative;animation:spotspin 3s linear infinite}.spot-dk::after{content:"";position:absolute;inset:32%;border-radius:50%;background:#1db954}.spot-eq{display:flex;gap:4px;align-items:flex-end;height:26px}.spot-eq i{width:6px;background:#1db954;border-radius:2px;animation:spoteq .9s ease-in-out infinite}@keyframes spoteq{0%,100%{height:8px}50%{height:26px}}@keyframes spotspin{to{transform:rotate(360deg)}}.spot-ba{position:relative;font:800 clamp(18px,4vw,28px) system-ui;text-transform:uppercase;text-align:center;background:rgba(0,0,0,.5);padding:8px 16px;border-radius:12px;max-width:90%}.spot-bs{position:relative;background:rgba(0,0,0,.5);font:800 13px system-ui;letter-spacing:.1em;text-transform:uppercase;padding:4px 12px;border-radius:6px}.spot-ch{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.spot-b.sm{min-height:36px;padding:0 13px;font-size:14px}.spot-ok{font-size:15px;margin:6px 0}.spot-g{color:#1db954;font-weight:800}.spot-w{color:#ffb454;font-weight:800}.spot-e{color:#ff8a8a;font-weight:700;font-size:14px}.spot-m{color:#1db954;font-weight:700;font-size:14px}';
    document.head.appendChild(s);
  }
  function boxHTML() {
    css();
    autoBuild();
    if (connected() && !st.devs && !st.devLoad) { st.devLoad = 1; getDevs(true).then(function () { st.devLoad = 0; draw(); }); }
    if (connected() && st.pls == null && !st.loadingInfo) { st.loadingInfo = true; refreshInfo().then(function () { st.loadingInfo = false; draw(); }); }
    return '<div class="sl-card" data-spot-box>' + boxInner() + '</div>';
  }
  function draw() {
    var b = document.querySelector('[data-spot-box]'); if (b) b.innerHTML = boxInner();
    var p = document.querySelectorAll('[data-spot-pick]'); for (var i = 0; i < p.length; i++) p[i].innerHTML = pickerInner();
    if (p.length) { try { dispatchEvent(new Event('resize')); } catch (e) { /* ignoré */ } }
  }
  // choix de la musique, directement sur l'écran de préparation du Blind test (salle normale et télécommande)
  function pickerInner() {
    if (!connected()) { cloudSync(); return '<div class="spot-row">' + btn('login', 'Connecter Spotify', 'pri') + '</div>'; }
    var use = ls.get(K.use) !== 0, n = (ls.get(K.tr2) || []).length;
    var h = '<div class="spot-row">' + btn('use1', 'Spotify', use ? 'on' : '') + btn('use0', 'Mélodies', use ? '' : 'on') + '</div>';
    if (use) h += styleHTML().replace(/<div class="spot-row">.*<\/div>$/, '') + '<div class="spot-row">' + btn('again', '↻ Renouveler', 'ghost') + '<span>' + (st.loading || st.wait ? 'Chargement…' : n >= 6 ? n + ' morceaux prêts' : '') + '</span></div>';
    if (st.err) h += '<p class="spot-e">' + esc(st.err) + '</p>';
    return h;
  }
  function pickerHost() { css(); autoBuild(); if (connected() && ls.get(K.use) !== 0) initPlayer(); return '<div class="spot-pick" data-spot-pick>' + pickerInner() + '</div>'; }
  function pickerSum() {
    if (!connected() || ls.get(K.use) === 0) return 'Petites mélodies';
    var g = (ls.get(K.gen) || []).map(function (id) { var x = GENRES.filter(function (q) { return q.id === id; })[0]; return x ? x.l : ''; }).filter(Boolean);
    var d = (ls.get(K.dec) || []).slice().sort().map(function (v) { var x = DECS.filter(function (q) { return q[0] === v; })[0]; return x ? x[1] : ''; }).filter(Boolean);
    return esc((g.length ? g.join(', ') : 'Tous les styles') + ' · ' + (d.length ? d.join(', ') : 'Toutes les années'));
  }

  function act(a, v, el) {
    st.err = ''; st.msg = '';
    if (a === 'save') { var i = document.getElementById('spotCid'); ls.set(K.cid, i ? i.value.trim() : ''); st.msg = 'Identifiant enregistré.'; draw(); }
    else if (a === 'login') { var i2 = document.getElementById('spotCid'); if (i2 && i2.value.trim()) ls.set(K.cid, i2.value.trim()); login(); }
    else if (a === 'copy') { try { navigator.clipboard.writeText(redirectUri()); st.msg = 'Adresse copiée.'; } catch (e) { st.msg = 'Sélectionne et copie l\'adresse à la main.'; } draw(); }
    else if (a === 'logout') { try { if (st.player) st.player.disconnect(); } catch (e) { /* ignoré */ } st.player = null; st.dev = null; st.state = 'off'; st.pls = null; cloudDel(); ls.del(K.tok); ls.del(K.use); ls.del(K.me); draw(); }
    else if (a === 'trial') { trialPlay(); }
    else if (a === 'trev') { if (st.trial) st.trial.ph = 'rev'; draw(); }
    else if (a === 'tstop') { spStop(); st.trial = null; draw(); }
    else if (a === 'src_pl') { ls.set(K.mode, 'pl'); st.cur = null; draw(); }
    else if (a === 'src_st') { ls.set(K.mode, 'st'); st.cur = null; draw(); if (!(ls.get(K.tr2) || []).length) planBuild(0); }
    else if (a === 'gen' || a === 'dec') {
      var kk = a === 'gen' ? K.gen : K.dec, cur = (ls.get(kk) || []).slice(), vv = a === 'dec' ? +v : v, ix = cur.indexOf(vv);
      if (ix >= 0) cur.splice(ix, 1); else cur.push(vv);
      ls.set(kk, cur); ls.set(K.mode, 'st'); draw(); planBuild(1000);
    }
    else if (a === 'again') { clearTimeout(st.bt); buildPool(); }
    else if (a === 'out_app' || a === 'out_sdk') { ls.set(K.out, a.slice(4)); st.appBad = 0; st.cur = null; getDevs(true).then(draw); draw(); }
    else if (a === 'devs') { st.msg = 'Recherche des appareils…'; draw(); getDevs(true).then(function () { st.msg = ''; draw(); }); }
    else if (a === 'use1') { ls.set(K.use, 1); initPlayer(); draw(); }
    else if (a === 'use0') { ls.set(K.use, 0); spStop(); draw(); }
    else if (a === 'player') { initPlayer(); try { if (st.player && st.player.activateElement) st.player.activateElement(); } catch (e) { /* ignoré */ } }
    else if (a === 'test') {
      var t = tracks(); if (!t.length) return;
      var go = function () { var tr = t[Math.floor(Math.random() * t.length)]; st.cur = null; st.msg = 'Extrait : ' + tr.t + ' — ' + tr.who; draw(); spPlay(tr.id + ',test', 0.7); setTimeout(spStop, 9000); };
      if (ready()) go(); else initPlayer().then(go);
    }
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-spot]'); if (b) act(b.getAttribute('data-spot'), b.getAttribute('data-v'), b); });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'spotDev' && e.target.value) { var dv = appList(st.devs).filter(function (d) { return d.id === e.target.value; })[0]; if (dv) { ls.set(K.dev, { id: dv.id, name: dv.name }); st.cur = null; draw(); } return; }
    if (e.target && e.target.id === 'spotPl' && e.target.value) { var o = e.target.options[e.target.selectedIndex]; loadTracks(e.target.value, o ? o.textContent.replace(/\s*\(\d+\)$/, '') : ''); }
  });

  // ---- démarrage ----------------------------------------------------------------------------------------------------
  wrapMel();
  document.addEventListener('DOMContentLoaded', wrapMel);
  handleReturn().then(function () { if (enabled()) setTimeout(initPlayer, 1500); autoBuild(); setTimeout(buildLevels, 4000); draw(); cloudSync(); });

  root.SPOT = { pickerHost: pickerHost, pickerSum: pickerSum, link: cloudSync, boxHTML: boxHTML, tunes: tunes, enabled: enabled, ready: ready, redirectUri: redirectUri, _st: st, _k: K, _wrap: wrapMel, _track: byId, _cleanTitle: cleanTitle, _buildPool: buildPool, prepare: chorus, _chorusAt: chorusAt };
})(typeof window !== 'undefined' ? window : this);
