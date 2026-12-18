// Le Grand Défi · Salle de jeux : mode téléphones (chacun joue seul sur son téléphone, façon Kahoot).
// Ce fichier est l'écran de l'animateur : salon avec QR code, choix du jeu, questions, résultats, podium.
// Les téléphones ouvrent jouer.html (voir tel-bus.js pour la messagerie). Les bonnes réponses ne quittent jamais cet écran avant la révélation.
(function (root) {
  'use strict';
  if (!root.SALLE || !root.TELBUS) return;
  var U = root.SALLE.u, esc = U.esc, TB = root.TELBUS, MAX_PLAYERS = 40;
  var T = null, el = null, timerId = 0, keyFn = null, wakeFn = null, visFn = null, cssDone = false;
  var COL = ['#e8505b', '#3b82f6', '#e5a300', '#22a861'];
  var shape = function () { return ''; }; // réponses : couleurs seules, sans symboles
  var now = function () { return Date.now(); };
  var M = function () { return root.SALLE_FILTRE; };
  var pickL = function (num, list, cfg, need) { return M() ? M().pick(num, list, cfg, need) : (list || []); };
  var mask = function (id, size, mood) { return root.SALLE_MASC && id ? root.SALLE_MASC.svg(id, size, mood || '') : ''; };
  var ord = function (n) { return n + (n === 1 ? 'er' : 'ᵉ'); };

  // ---------------------------------------------------------------------------------------------------------------
  // Les jeux disponibles sur téléphone
  // ---------------------------------------------------------------------------------------------------------------
  function qcmItem() {
    for (var tries = 0; tries < 16; tries++) {
      var c = U.isProg(T.cfg) ? U.progCls(T.qi, T.n) : 0, dq = U.drawQ(T.cfg, T.used, c);
      if (!dq) return null;
      var d = U.distract(dq, T.cfg, 3);
      if (!d) continue;
      var ch = U.shuffle([dq.a].concat(d));
      return { q: dq.q, ch: ch, cor: ch.indexOf(dq.a), a: dq.a, x: dq.x, pm: c ? U.pmul(c) : 1, cat: dq.mat };
    }
    return null;
  }
  var GAMES = {
    26: {
      num: 26, title: 'Jeux éclair', tag: '4 choix, le plus rapide gagne', kind: 'qcm', acc: '#8a4ff0', n: 10, sec: 15,
      prep: function () { T.used = {}; },
      ask: function () {
        var it = qcmItem();
        if (!it) return null;
        var sc = (+T.cfg.sec || this.sec) * 1000; T.cur = it; T.qEnd = now() + sc; T.T = sc;
        return { kind: 'qcm', q: it.q, ch: it.ch, cat: it.cat };
      },
      answer: function (p, v) {
        if (p.ans || typeof v !== 'number' || v < 0 || v >= T.cur.ch.length) return null;
        p.ans = { v: v, t: now() };
        return { locked: 1 };
      },
      score: function () {
        var C = T.cur;
        plist().forEach(function (p) {
          if (!p.ans) { p.res = { ok: null, pts: 0 }; p.streak = 0; return; }
          if (p.ans.v === C.cor) {
            var e = Math.min(1, Math.max(0, (p.ans.t - T.qStart) / T.T));
            p.streak++;
            var base = Math.round(10 - 5 * e) * C.pm, bonus = p.streak >= 2 ? Math.min(3, p.streak - 1) : 0;
            p.res = { ok: 1, pts: base + bonus, st: p.streak };
          } else { p.streak = 0; p.res = { ok: 0, pts: 0 }; }
        });
        var cnt = [0, 0, 0, 0];
        plist().forEach(function (p) { if (p.ans) cnt[p.ans.v]++; });
        return { ans: C.a, cor: C.cor, cnt: cnt };
      }
    },
    2: {
      num: 2, title: 'Indices qui tombent', tag: 'Plus tôt tu trouves, plus tu gagnes', kind: 'txt', acc: '#f0883a', n: 6, gap: 9000,
      prep: function () {
        var list = pickL(2, U.data().indices, T.cfg, T.n), id = function (x) { return x.r; };
        if (U.isProg(T.cfg)) { var r = U.drawProg(2, list, T.n, id); T.items = r.items; T.cls = r.cls; }
        else { T.items = U.drawN(2, list, T.n, id); T.cls = null; }
      },
      ask: function () {
        var it = T.items[T.qi];
        if (!it) return null;
        var c = T.cls ? T.cls[T.qi] : 0;
        T.cur = { it: it, pm: c ? U.pmul(c) : 1, a: it.r };
        T.k = 1; T.clueEnd = now() + T.gap; T.qEnd = T.clueEnd; T.T = T.gap;
        try { U.seenMarkN(T.g, it.r); } catch (e) { /* ignoré */ }
        return { kind: 'txt', cat: it.cat, clues: it.c, k: 1 };
      },
      answer: function (p, v, m) {
        if (typeof v !== 'string' || p.found) return null;
        if (p.lockK === T.k) return { locked: 1, ok: false };
        var ok = TB.sameAnswer(v, [T.cur.it.r].concat(T.cur.it.ok || []));
        if (ok) { var pts = (6 - T.k) * 2 * T.cur.pm; p.found = { k: T.k, pts: pts, t: now() }; p.ans = { v: v, t: now() }; return { ok: true, pts: pts, locked: 1 }; }
        p.lockK = T.k; p.tries = (p.tries || 0) + 1;
        return { ok: false };
      },
      allDone: function () { var o = online(); return o.length > 0 && o.every(function (p) { return p.found; }); },
      score: function () {
        var found = [];
        plist().forEach(function (p) {
          if (p.found) { p.res = { ok: 1, pts: p.found.pts, k: p.found.k }; found.push(p); } else p.res = { ok: p.tries ? 0 : null, pts: 0 };
        });
        found.sort(function (a, b) { return b.found.pts - a.found.pts || a.found.t - b.found.t; });
        return { ans: T.cur.it.r, found: found.map(function (p) { return { pid: p.pid, k: p.found.k, pts: p.found.pts }; }) };
      }
    },
    7: {
      num: 7, title: 'Estimation', tag: 'Le plus proche gagne', kind: 'num', acc: '#33b5e5', n: 6, sec: 30,
      prep: function () {
        var list = pickL(7, U.data().estim, T.cfg, T.n), id = function (x) { return x.q; };
        if (U.isProg(T.cfg)) { var r = U.drawProg(7, list, T.n, id); T.items = r.items; T.cls = r.cls; }
        else { T.items = U.drawN(7, list, T.n, id); T.cls = null; }
      },
      ask: function () {
        var it = T.items[T.qi];
        if (!it) return null;
        var c = T.cls ? T.cls[T.qi] : 0;
        var sc = (+T.cfg.sec || this.sec) * 1000;
        T.cur = { it: it, pm: c ? U.pmul(c) : 1, a: it.a };
        T.qEnd = now() + sc; T.T = sc;
        try { U.seenMarkN(T.g, it.q); } catch (e) { /* ignoré */ }
        return { kind: 'num', q: it.q, unit: it.u || '' };
      },
      answer: function (p, v) {
        var g = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
        if (p.ans || isNaN(g)) return null;
        p.ans = { v: g, t: now() };
        return { locked: 1 };
      },
      score: function () {
        var a = T.cur.a, rows = plist().filter(function (p) { return p.ans; }).map(function (p) { return { p: p, g: p.ans.v, e: Math.abs(p.ans.v - a) / Math.max(Math.abs(a), 1e-9) }; });
        rows.sort(function (x, y) { return x.e - y.e || x.p.ans.t - y.p.ans.t; });
        var best = rows.length ? rows[0].e : 0;
        plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; });
        rows.forEach(function (r) {
          var pts = Math.round(10 * Math.max(0, 1 - r.e / 0.5)) + (r.e === best ? 2 : 0);
          pts *= T.cur.pm;
          r.p.res = { ok: pts > 0 ? 1 : 0, pts: pts, g: r.g };
        });
        return { ans: String(a).replace('.', ',') + (T.cur.it.u ? ' ' + T.cur.it.u : ''), unit: T.cur.it.u || '', near: rows.slice(0, 5).map(function (r) { return { pid: r.p.pid, g: r.g, pts: r.p.res.pts }; }), note: T.cur.it.n || '' };
      }
    }
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Réglages avant le lancement (mêmes sujets, niveaux et difficultés que dans la salle de jeux)
  // ---------------------------------------------------------------------------------------------------------------
  var KEYS = { 26: ['mat', 'niv', 'diff', 'n', 'sec'], 2: ['th', 'diff', 'nb', 'gap'], 7: ['th', 'diff', 'nb', 'sec'], 4: ['lvl', 'st'] };
  var sc = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var OWN = {
    4: { lvl: { k: 'lvl', lab: 'Difficulté', choices: [{ v: 'f', l: 'Facile' }, { v: 'm', l: 'Moyen' }, { v: 'd', l: 'Difficile' }], def: 'm' },
      st: { k: 'st', lab: 'Style de musique', choices: (root.DZ && root.DZ.styles) || [{ v: 'all', l: 'Tous les styles' }], def: 'all' } },
    26: { n: { k: 'n', lab: 'Nombre de questions', choices: ['6', '10', '15'], def: '10' }, sec: { k: 'sec', lab: 'Temps pour répondre', choices: sc([10, 15, 20, 30]), def: '15' } },
    2: { nb: { k: 'nb', lab: 'Nombre d\'énigmes', choices: ['4', '6', '8'], def: '6' }, gap: { k: 'gap', lab: 'Un nouvel indice toutes les', choices: sc([6, 9, 14]), def: '9' } },
    7: { nb: { k: 'nb', lab: 'Nombre de questions', choices: ['4', '6', '8'], def: '6' }, sec: { k: 'sec', lab: 'Temps pour répondre', choices: sc([20, 30, 45]), def: '30' } }
  };
  var chV = function (c) { return String(typeof c === 'object' ? c.v : c); };
  var chL = function (c) { return String(typeof c === 'object' ? c.l : c); };
  // ---- difficulté pour tous les jeux --------------------------------------------------------------------------------------
  // Les jeux sans réglage de difficulté en reçoivent un (sauf jeux d'opinion ou de pure vitesse, où ça n'a pas de sens).
  // Effet commun : plus ou moins de temps pour répondre ; certains jeux règlent en plus leur contenu (A.lv / A.prog).
  var NODIFF = { 13: 1, 14: 1, 18: 1, 19: 1, 23: 1, 24: 1, 27: 1, 29: 1, 30: 1, 31: 1, 38: 1, 39: 1, 40: 1, 60: 1 };
  var GENDIFF = { k: 'diff', lab: 'Difficulté', choices: ['Facile', 'Moyen', 'Difficile', 'Progressif'], def: 'Progressif' };
  function patchDiff() {
    Object.keys(GAMES).forEach(function (n) {
      if (NODIFF[n] || GAMES[n].gdiff === 0) return;
      var ks = KEYS[n] = KEYS[n] || [];
      if (ks.indexOf('diff') >= 0 || ks.indexOf('lvl') >= 0) return;
      ks.unshift('diff'); OWN[n] = OWN[n] || {}; OWN[n].diff = GENDIFF; GAMES[n].gdiff = 1;
    });
  }
  function lvName() { var c = (T && T.cfg) || {}; return c.diff || ({ f: 'Facile', m: 'Moyen', d: 'Difficile' })[c.lvl] || 'Progressif'; }
  // avancement de la difficulté de 0 (très facile) à 1 (très dur), selon le réglage et la manche en cours
  function prog(t) {
    t = t || T; var r = !t || t.n <= 1 ? 0.5 : t.qi / (t.n - 1), d = lvName();
    if (d === 'Facile') return 0.3 * r; if (d === 'Moyen') return 0.3 + 0.35 * r; if (d === 'Difficile') return 0.7 + 0.3 * r; return r;
  }
  function lv() { var d = lvName(); if (d === 'Facile') return 1; if (d === 'Moyen') return 2; if (d === 'Difficile') return 3; var r = T && T.n ? T.qi / T.n : 0; return r < 0.4 ? 1 : r < 0.8 ? 2 : 3; }
  var TMUL = { 1: 1.4, 2: 1, 3: 0.7 }, TKIND = { qcm: 1, num: 1, word: 1, order: 1, multi: 1, txt: 1, photo: 1 };
  function optDefs(num) {
    var g = root.SALLE._games && root.SALLE._games[num], base = (g && g.opts) || [];
    return (KEYS[num] || []).map(function (k) {
      return (OWN[num] && OWN[num][k]) || base.filter(function (o) { return o.k === k; })[0];
    }).filter(Boolean);
  }
  function cfgKey(num) { return 'gd_tel_cfg_' + num; }
  function defCfg(num) {
    var defs = optDefs(num), cfg = {}, d = {}, saved = {};
    try { d = U.defOpts(num) || {}; } catch (e) { d = {}; }
    try { saved = JSON.parse(localStorage.getItem(cfgKey(num))) || {}; } catch (e) { saved = {}; }
    defs.forEach(function (o) {
      if (o.area) { cfg[o.k] = String(saved[o.k] != null ? saved[o.k] : (d[o.k] != null ? d[o.k] : (o.def || ''))); return; }
      var has = function (v) { return o.choices.some(function (c) { return chV(c) === String(v); }); };
      var ok = function (v) { return v != null && (has(v) || (o.k === 'st' && String(v).split(/[|,]/).every(has))); };
      var own = OWN[num] && OWN[num][o.k];
      cfg[o.k] = ok(saved[o.k]) ? String(saved[o.k]) : (!own && ok(d[o.k])) ? String(d[o.k]) : String(o.def);
    });
    return cfg;
  }
  function openSetup(num) {
    if (!GAMES[num]) { toastText('Ce jeu arrive bientôt sur téléphone'); return; }
    if (!online().length) { toastText('Il faut au moins un joueur connecté'); return; }
    T.setup = num; T.cfg = defCfg(num); T.pick = null;
    var seen = null; try { seen = localStorage.getItem(cfgKey(num)); } catch (e) { seen = null; }
    if (!seen) optDefs(num).forEach(function (o) { if (o.k === 'diff' && o.choices.some(function (c) { return chV(c) === 'Progressif'; })) T.cfg.diff = 'Progressif'; });
    if (+num === 4 && root.DZ && T.cfg.st) root.DZ.load(String(T.cfg.st));
    T.ph = 'menu2'; render(); broadcast();
  }
  function cfgOk(num) {
    var g = root.SALLE._games && root.SALLE._games[num], msg = '';
    optDefs(num).forEach(function (o) { if (!msg && o.area && g && g.optCheck) msg = g.optCheck(T.cfg, o.k) || ''; });
    if (msg) { toastText(msg); return false; }
    return true;
  }
  function setOpt(k, v) {
    if (!T.cfg) return;
    T.cfg[k] = String(v);
    if (k === 'st' && root.DZ) root.DZ.load(String(v));
    try { localStorage.setItem(cfgKey(T.setup), JSON.stringify(T.cfg)); } catch (e) { /* ignoré */ }
    renderSetup(); fit();
  }
  function visDefs(num) { return optDefs(num).filter(function (o) { return o.k !== 'niv' || /^ecole/.test((T.cfg && T.cfg.mat) || ''); }); }
  function reqOk(num) { return visDefs(num).every(function (o) { return o.area || !!(T.cfg && T.cfg[o.k]); }); }
  // Blind test : choix de la musique (époques et genres qui se combinent), affiché dans la fenêtre « Musique »
  function stGroupsHTML() {
    var S = (root.DZ && root.DZ.styles) || [], by = {}; S.forEach(function (x) { by[x.v] = x; });
    var ERA = ['y50', 'y60', 'y70', 'y80', 'y90', 'y00', 'y10', 'y20'], MIX = ['top', 'all'], cur = String(T.cfg.st || ''), se = [], sg = [], cm = '';
    if (MIX.indexOf(cur) >= 0) cm = cur; else cur.split(/[|,]/).forEach(function (x) { if (ERA.indexOf(x) >= 0) se.push(x); else if (x) sg.push(x); });
    // on peut cocher plusieurs époques et plusieurs genres : « (époque 1 ou 2) et (genre 1 ou 2) »
    var nextSt = function (k) {
      if (MIX.indexOf(k) >= 0) return cm === k ? 'all' : k;
      var E = se.slice(), G = sg.slice(), arr = ERA.indexOf(k) >= 0 ? E : G, i = arr.indexOf(k);
      if (i >= 0) arr.splice(i, 1); else arr.push(k);
      var parts = []; if (E.length) parts.push(E.join(',')); if (G.length) parts.push(G.join(','));
      return parts.join('|') || 'all';
    };
    var grp = function (t, ids) {
      var cs = ids.filter(function (k) { return by[k]; }).map(function (k) { var l = by[k].l.replace(/^Années /, ''); var on = k === cm || se.indexOf(k) >= 0 || sg.indexOf(k) >= 0, v = nextSt(k), no = !on && root.DZ && root.DZ.ready && !root.DZ.ready(v); return '<button class="tv-chip' + (on ? ' on' : '') + (no ? ' nope' : '') + '"' + (no ? ' disabled' : '') + ' data-t="opt" data-k="st" data-v="' + v + '">' + esc(l) + '</button>'; }).join('');
      return '<div class="tv-gl">' + t + '</div><div class="tv-chips">' + cs + '</div>';
    };
    var mix = ['top', 'all'], ep = ['y50', 'y60', 'y70', 'y80', 'y90', 'y00', 'y10', 'y20'], ge = S.map(function (x) { return x.v; }).filter(function (k) { return mix.indexOf(k) < 0 && ep.indexOf(k) < 0; });
    return grp('POUR TOUT MÉLANGER', mix) + grp('PAR ÉPOQUE', ep) + grp('PAR GENRE', ge);
  }
  // vignette de l'écran de réglages : photo du jeu s'il y en a une (jeux 1 à 27), sinon la miniature du carrousel
  function setupThumb(num, pad) {
    var m = +num > 27 && root.GD_CHOIX && root.GD_CHOIX.mini ? root.GD_CHOIX.mini(+num) : '';
    if (m) return '<div class="tv-th">' + m + '</div>';
    return '<img src="jeux/' + (/^(2|5|6|7|8|15|26)$/.test(num) ? 's' : '') + pad + '.jpg" alt="">';
  }
  // ---- écran de réglages « tout sur un écran » : tout est déjà réglé, on ajuste ce qu'on veut puis on lance ----
  var RG_COL = ['#e8505b', '#3b82f6', '#22a861', '#e5a300', '#8e6bd1'];
  var RG_LEVELS = { Facile: 1, Moyen: 1, Difficile: 1, f: 1, m: 1, d: 1 };
  function rgRoles(num) {
    var r = { count: null, diff: null, theme: null, area: [], extra: [] };
    visDefs(num).forEach(function (o) {
      if (o.area) r.area.push(o);
      else if (!r.count && (o.k === 'n' || o.k === 'nb')) r.count = o;
      else if (!r.diff && (o.k === 'diff' || o.k === 'lvl')) r.diff = o;
      else if (!r.theme && (o.k === 'th' || o.k === 'mat' || o.k === 'st')) r.theme = o;
      else r.extra.push(o);
    });
    return r;
  }
  function rgSecPer(cfg) { return (cfg.sec ? +cfg.sec : cfg.dur ? +cfg.dur : cfg.gap ? (+cfg.gap) * 5 : 20) + (cfg.show ? +cfg.show : 0) + 9; }
  function rgMin(cfg, cnt) { return Math.max(1, Math.round(cnt * rgSecPer(cfg) / 60)); }
  function rgUnit(o) { var m = /^Nombre (?:de |d')(.+?)(?: maximum)?$/.exec((o && o.lab) || ''); return m ? m[1] : 'tours'; }
  function rgSave() { try { localStorage.setItem(cfgKey(T.setup), JSON.stringify(T.cfg)); } catch (e) { /* ignoré */ } }
  function rgSliderHTML(o, stops, kind) {
    var cur = T.cfg[o.k], n = stops.length, i = -1;
    stops.forEach(function (c, j) { if (chV(c) === cur) i = j; });
    var pct = function (j) { return n > 1 ? j / (n - 1) * 100 : 50; };
    var bub = stops.map(function (c) { if (kind !== 'dur') return chL(c); var c2 = {}; Object.keys(T.cfg).forEach(function (x) { c2[x] = T.cfg[x]; }); return '≈ ' + rgMin(c2, +chV(c)) + ' min'; });
    var h = '<div class="rg-slw"><div class="rg-sl ' + kind + (i < 0 ? ' offk' : '') + '" data-k="' + o.k + '" data-i="' + i + '" data-vs="' + esc(stops.map(chV).join('~')) + '" data-bt="' + esc(bub.join('~')) + '"><div class="rg-tr"></div><div class="rg-f" style="width:' + pct(Math.max(i, 0)) + '%"></div>';
    stops.forEach(function (c, j) { h += '<i class="rg-st' + (j <= i ? ' on' : '') + '" style="left:' + pct(j) + '%"></i>'; });
    h += '<div class="rg-k" style="left:' + pct(Math.max(i, 0)) + '%"></div><div class="rg-b" style="left:' + pct(Math.max(i, 0)) + '%">' + esc(bub[Math.max(i, 0)] || '') + '</div></div>';
    h += '<div class="rg-tk">' + stops.map(function (c, j) { return '<span style="left:' + pct(j) + '%">' + esc(chL(c)) + '</span>'; }).join('') + '</div></div>';
    return h;
  }
  function rgPills(o, list) {
    return '<div class="rg-seg">' + list.map(function (c) { return '<button class="rg-pill' + (chV(c) === T.cfg[o.k] ? ' on' : '') + '" data-t="opt" data-k="' + o.k + '" data-v="' + esc(chV(c)) + '">' + esc(chL(c)) + '</button>'; }).join('') + '</div>';
  }
  function rgSumHTML() {
    var r = rgRoles(T.setup), h = '';
    if (r.count) { var cnt = +T.cfg[r.count.k] || 0; h += '<div class="rg-ch">≈ <b>' + rgMin(T.cfg, cnt) + '</b> min</div><div class="rg-ch"><b>' + cnt + '</b> ' + esc(rgUnit(r.count)) + '</div>'; }
    if (T.cfg.sec) h += '<div class="rg-ch"><b>' + esc(T.cfg.sec) + ' s</b> par tour</div>';
    return h;
  }
  function rgLive(s, j) {
    var vs = s.getAttribute('data-vs').split('~'), bt = s.getAttribute('data-bt').split('~'), p = vs.length > 1 ? j / (vs.length - 1) * 100 : 50;
    s.classList.remove('offk');
    var f = s.querySelector('.rg-f'), k = s.querySelector('.rg-k'), b = s.querySelector('.rg-b');
    if (f) f.style.width = p + '%'; if (k) k.style.left = p + '%'; if (b) { b.style.left = p + '%'; b.textContent = bt[j] || ''; }
    s.querySelectorAll('.rg-st').forEach(function (d, x) { d.classList.toggle('on', x <= j); });
    var sm = el.querySelector('.rg-sum'); if (sm) sm.innerHTML = rgSumHTML();
  }
  function rgBind() {
    el.querySelectorAll('.rg-sl').forEach(function (s) {
      var vs = s.getAttribute('data-vs').split('~'), k = s.getAttribute('data-k'), down = false;
      var at = function (ev) {
        var r = s.getBoundingClientRect(), x = (ev.clientX - r.left) / Math.max(1, r.width), j = Math.round(Math.max(0, Math.min(1, x)) * (vs.length - 1));
        if (String(j) !== s.getAttribute('data-i')) { s.setAttribute('data-i', j); T.cfg[k] = vs[j]; rgSave(); rgLive(s, j); }
      };
      s.onpointerdown = function (ev) { down = true; try { s.setPointerCapture(ev.pointerId); } catch (e) { /* ignoré */ } at(ev); ev.preventDefault(); };
      s.onpointermove = function (ev) { if (down) at(ev); };
      s.onpointerup = s.onpointercancel = function () { if (down) { down = false; renderSetup(); fit(); } };
    });
  }
  // « Surprends-moi » : tout est tiré au hasard parmi les choix possibles
  function rgRand() {
    var r = rgRoles(T.setup), any = function (o, bad) {
      var cs = o.choices.map(chV).filter(function (v) { return v && (bad || []).indexOf(v) < 0; });
      return cs.length ? cs[Math.floor(Math.random() * cs.length)] : T.cfg[o.k];
    };
    [r.count, r.diff, r.theme].concat(r.extra).forEach(function (o) {
      if (!o) return;
      if (o.k === 'st') { var L = ['top', 'all', 'y70', 'y80', 'y90', 'y00', 'y10', 'pop', 'rock', 'rap', 'fr', 'elec'].filter(function (v) { return !root.DZ || !root.DZ.ready || root.DZ.ready(v); }); T.cfg.st = L.length ? L[Math.floor(Math.random() * L.length)] : 'all'; if (root.DZ) root.DZ.load(T.cfg.st); }
      else T.cfg[o.k] = any(o, o.k === 'mat' ? ['ecole:*'] : []);
    });
    rgSave(); renderSetup(); fit();
  }
  function rgModalHTML() {
    var r = rgRoles(T.setup), o = r.theme;
    if (!T.pick || !o || o.k !== T.pick) return '';
    var body, ttl = o.k === 'st' ? 'Quelle musique ?' : o.lab;
    if (o.k === 'st') body = '<div class="rg-mst">' + stGroupsHTML() + '</div><div class="rg-mok"><button class="tv-btn" data-t="pickx">OK</button></div>';
    else body = '<div class="rg-mgrid">' + o.choices.filter(function (c) { return chV(c); }).map(function (c, i) { return '<button class="rg-tile' + (chV(c) === T.cfg[o.k] ? ' on' : '') + '" style="background:' + RG_COL[i % 5] + '" data-t="opt" data-k="' + o.k + '" data-v="' + esc(chV(c)) + '">' + esc(chL(c)) + '</button>'; }).join('') + '</div>';
    return '<div class="rg-modal" data-t="pickx"><div class="rg-mbox" data-t="noop"><h3>' + esc(ttl) + '</h3>' + body + '</div></div>';
  }
  function renderSetup() {
    var num = T.setup, def = GAMES[num], r = rgRoles(num), h = '', col = def.col || ['#8e6bd1', '#4a2f9e'];
    if (r.count) h += '<div class="rg-row"><div class="rg-lab">Durée</div>' + rgSliderHTML(r.count, r.count.choices, 'dur') + '</div>';
    if (r.diff) {
      var lv = r.diff.choices.filter(function (c) { return RG_LEVELS[chV(c)]; }), ot = r.diff.choices.filter(function (c) { return !RG_LEVELS[chV(c)]; });
      h += '<div class="rg-row"><div class="rg-lab">' + (r.diff.k === 'lvl' ? 'Difficulté' : 'Difficulté') + '</div>' + (lv.length > 1 ? rgSliderHTML(r.diff, lv, 'dif') : '') + (ot.length ? rgPills(r.diff, ot) : '') + '</div>';
    }
    var hx = '', ht = '';
    r.extra.forEach(function (o) { hx += '<div class="rg-row"><div class="rg-lab">' + esc(o.lab) + '</div>' + rgPills(o, o.choices) + '</div>'; });
    var th = r.theme;
    if (th && th.k === 'st') {
      var lab = ''; try { lab = String((root.DZ && root.DZ.label) ? root.DZ.label(T.cfg.st) : 'Tous les styles'); } catch (e) { lab = 'Tous les styles'; }
      ht += '<div class="rg-row"><div class="rg-lab">Musique</div><button class="rg-pickb" data-t="pick" data-k="st"><span>' + esc(lab) + '</span><i>▾</i></button></div>';
    } else if (th && th.choices.length <= 8) {
      ht += '<div class="rg-row top"><div class="rg-lab">Thèmes</div><div class="rg-th">' + th.choices.filter(function (c) { return chV(c); }).map(function (c, i) { return '<button class="rg-tile' + (chV(c) === T.cfg[th.k] ? ' on' : '') + '" style="background:' + RG_COL[i % 5] + '" data-t="opt" data-k="' + th.k + '" data-v="' + esc(chV(c)) + '">' + esc(chL(c)) + '</button>'; }).join('') + '</div></div>';
    } else if (th) {
      var cc = th.choices.filter(function (c) { return chV(c) === T.cfg[th.k]; })[0];
      ht += '<div class="rg-row"><div class="rg-lab">' + esc(th.lab) + '</div><button class="rg-pickb" data-t="pick" data-k="' + th.k + '"><span>' + esc(cc ? chL(cc) : 'Choisir…') + '</span><i>▾</i></button></div>';
    }
    h += (th && (th.k === 'st' || th.choices.length > 8)) ? ht + hx : hx + ht;
    r.area.forEach(function (o) {
      var cur = T.cfg[o.k], inf = o.info ? o.info(T.cfg) : '';
      h += '<div class="rg-row top grow"><div class="rg-lab">' + esc(o.lab) + '</div><div class="rg-area"><textarea class="tv-area" data-k="' + o.k + '" placeholder="' + esc(o.ph || '') + '" rows="6">' + esc(cur) + '</textarea><div class="tv-ainfo" id="tvAi">' + esc(inf) + '</div></div></div>';
    });
    var pad = String(num).padStart(2, '0');
    var inner = '<div class="tv-setup"><div class="rg-card" style="background:linear-gradient(160deg,' + col[0] + ',' + col[1] + ')">' + setupThumb(num, pad) + '<h2>' + esc(def.title) + '</h2><p>' + esc(def.tag) + '</p></div><div class="tv-opts rg-panel">' + h + '<div class="rg-sum">' + rgSumHTML() + '</div><div class="tv-dzw" id="tvDzw"></div></div></div>';
    chrome(inner, '<button class="tv-btn ghost" data-t="menu">← Autre jeu</button><div class="rg-act"><button class="tv-btn ghost" data-t="rand">Surprends-moi</button><button class="tv-btn' + (reqOk(num) ? '' : ' off') + '" data-t="launch">Lancer ▶</button></div>');
    var mod = rgModalHTML(); if (mod) el.insertAdjacentHTML('beforeend', mod);
    updateDzw(); rgBind();
    el.querySelectorAll('.tv-area').forEach(function (a) {
      a.oninput = function () {
        var k = a.getAttribute('data-k'), o = optDefs(T.setup).filter(function (x) { return x.k === k; })[0];
        T.cfg[k] = a.value; rgSave();
        var ai = el.querySelector('#tvAi'); if (ai && o && o.info) ai.textContent = o.info(T.cfg);
      };
    });
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Joueurs
  // ---------------------------------------------------------------------------------------------------------------
  // ---------------------------------------------------------------------------------------------------------------
  function plist() { return T.order.map(function (id) { return T.players[id]; }).filter(Boolean); }
  var PRES = 5500;   // un téléphone sans nouvelles depuis 5,5 s est considéré parti (il envoie un signal toutes les 1,5 s)
  function online() { return plist().filter(function (p) { return p.on; }); }
  function ranked() {
    var l = plist().slice().sort(function (a, b) { return b.score - a.score || (a.tb || 0) - (b.tb || 0); });
    l.forEach(function (p, i) { p.rk = i && l[i - 1].score === p.score ? l[i - 1].rk : i + 1; });
    return l;
  }
  function cleanName(n) { return String(n || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function uniqueName(n, pid) {
    var base = n || 'Joueur', name = base, i = 2;
    var taken = function (x) { return plist().some(function (p) { return p.pid !== pid && p.name.toLowerCase() === x.toLowerCase(); }); };
    while (taken(name)) name = base + ' ' + (i++);
    return name;
  }
  function validMk(id) { return root.SALLE_MASC && root.SALLE_MASC.list.some(function (m) { return m.id === id; }) ? id : (root.SALLE_MASC ? root.SALLE_MASC.list[0].id : ''); }

  function onMsg(m) {
    if (!T || !m || !m.t || !m.pid && m.t !== 'x') return;
    if (m.t === 'x') {   // échange entre écrans : un autre écran utilise déjà ce code
      if (m.k === 'whois' && m.id !== T.hid) send({ t: 'x', k: 'taken', to: m.id });
      else if (m.k === 'taken' && m.to === T.hid && !T.sv && !T.order.length && T.ph === 'lobby' && T.codeTry < 6) recode();
      return;
    }
    var p = T.players[m.pid];
    if (m.t === 'profs?') {
      var taken = plist().filter(function (x) { return x.on; }).map(function (x) { return x.name.toLowerCase(); }), list = [];
      try { list = (U.profiles && U.profiles()) || []; } catch (e) { list = []; }
      send({ t: 'profs', pid: m.pid, list: list.map(function (x) { return { id: x.id, nom: x.nom, mk: x.mk, n: x.n, win: x.win, last: x.last || 0, off: taken.indexOf(String(x.nom).toLowerCase()) >= 0 ? 1 : 0 }; }) });
      return;
    }
    if (m.t === 'join') {
      if (!p && m.claim) {
        // profil retrouvé depuis un autre téléphone : on reprend la place laissée par ce joueur (score et statistiques de la séance)
        var cn = cleanName(m.name).toLowerCase(), old = plist().filter(function (x) { return !x.on && x.name.toLowerCase() === cn; })[0];
        if (old) {
          var oldPid = old.pid;
          delete T.players[oldPid]; T.order = T.order.map(function (id) { return id === oldPid ? m.pid : id; });
          old.pid = m.pid; T.players[m.pid] = p = old;
          if (T.sess && T.sess.st[oldPid]) { T.sess.st[m.pid] = T.sess.st[oldPid]; delete T.sess.st[oldPid]; }
        }
      }
      if (!p) {
        if (T.order.length >= MAX_PLAYERS) { send({ t: 'full', pid: m.pid }); return; }
        var want = cleanName(m.name);
        if (m.nw && want) {   // « nouveau joueur » : jamais deux profils avec exactement le même nom
          var wl = want.toLowerCase(), dupP = false;
          try { dupP = !!(U.profileHas && U.profileHas(want)); } catch (e) { dupP = false; }
          if (dupP || plist().some(function (x) { return x.pid !== m.pid && x.name.toLowerCase() === wl; })) { send({ t: 'dup', pid: m.pid }); return; }
        }
        p = T.players[m.pid] = { pid: m.pid, name: uniqueName(want, m.pid), mk: validMk(m.mk), score: 0, streak: 0, on: 1, last: now(), joined: now(), tb: Math.random(), res: null, ans: null };
        T.order.push(m.pid);
        if (want && p.name === want) { try { U.profileAdd && U.profileAdd(p.name, p.mk); } catch (e) { /* ignoré */ } }
        toast(p);
        sfx('join');
      } else { p.on = 1; p.last = now(); p.bye = 0; p.skip = 0; }
      send({ t: 'joined', pid: p.pid, name: p.name, mk: p.mk });
      send(stMsg());
      if (T.ph === 'q' && (p.ans || p.found || T.def.ack)) send(ackOf(p));
      if (T.ph === 'q') sendPriv(p);
      if (T.ph === 'lobby') renderLobby();
      else updateCount();
      return;
    }
    if (!p) return;
    var wasOn = p.on; p.last = now(); p.on = 1; p.bye = 0; p.skip = 0;
    if (!wasOn) { if (T.ph === 'lobby') renderLobby(); else updateCount(); }
    if (m.t === 'hb') return;
    if (m.t === 'pl') { if (root.SALLE_PLAT) root.SALLE_PLAT.onMsg(p, m); return; }
    if (m.t === 'ping') {
      // « je suis là » du téléphone : on lui renvoie l'état à jour (rattrape un message raté), au plus une fois toutes les 1,5 s
      if (now() - (T.stAt || 0) > 1500) { T.stAt = now(); send(stMsg()); }
      if (T.ph === 'q' && p.priv && now() - (p.privAt || 0) > 10000) { p.privAt = now(); sendPriv(p); }
      return;
    }
    if (m.t === 'bye') { p.on = 0; p.bye = 1; if (T.ph === 'lobby') renderLobby(); else menuSync(); return; }
    if (m.t === 'draw') { if (T.ph === 'q' && T.cur && m.qi === T.qi) { if (T.cur.dpid === p.pid) drawIn(m); else if (T.def.drawIn) T.def.drawIn(p, m); } return; }
    if (m.t === 'ans' && root.GD_PING) { try { root.GD_PING(); } catch (e) { /* ignoré */ } }
    if (m.t === 'ans' && T.ph === 'q' && !T.paused && m.qi === T.qi) {
      var r = T.def.answer(p, m.v, m);
      if (r) { r.t = 'ack'; r.pid = p.pid; r.qi = T.qi; send(r); updateCount(); }
      else if (p.ans && (T.def.kind === 'qcm' || T.def.kind === 'num' || T.def.kind === 'order') && now() - (p.ackAt || 0) > 1000) { p.ackAt = now(); send(ackOf(p)); }   // doublon : la confirmation s'est peut-être perdue
    }
  }
  // Dessin en direct : le dessinateur trace sur son téléphone, l'écran rejoue les traits (coordonnées de 0 à 1).
  function drawLine(ctx, W, st, a, b) {
    ctx.strokeStyle = st.c; ctx.lineWidth = Math.max(1, st.w * W); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(a[0] * W, a[1] * W); ctx.lineTo(b[0] * W, b[1] * W); ctx.stroke();
  }
  function drawIn(m) {
    if (!T.dr || T.dr.qi !== m.qi) T.dr = { qi: m.qi, s: {} };
    if (m.clr) { T.dr.s = {}; }
    else if (m.p && m.p.length) {
      var st = T.dr.s[m.i] || (T.dr.s[m.i] = { c: m.c || '#111', w: m.w || 0.012, p: [] }), from = st.p.length;
      m.p.forEach(function (q) { st.p.push(q); });
      var cv = el && el.querySelector('#tvDraw');
      if (cv) {
        var ctx = cv.getContext('2d');
        if (st.p.length === 1) { var q0 = st.p[0]; drawLine(ctx, cv.width, st, q0, [q0[0] + 0.0005, q0[1]]); }
        for (var j = Math.max(1, from); j < st.p.length; j++) drawLine(ctx, cv.width, st, st.p[j - 1], st.p[j]);
        return;
      }
    }
    replayDraw();
  }
  function replayDraw() {
    var cv = el && el.querySelector('#tvDraw'); if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    if (!T.dr || T.dr.qi !== T.qi) return;
    Object.keys(T.dr.s).forEach(function (k) {
      var st = T.dr.s[k], i;
      if (st.p.length === 1) drawLine(ctx, cv.width, st, st.p[0], [st.p[0][0] + 0.0005, st.p[0][1]]);
      for (i = 1; i < st.p.length; i++) drawLine(ctx, cv.width, st, st.p[i - 1], st.p[i]);
    });
  }
  function ackOf(p) {
    if (T.def.ack) { var a = T.def.ack(p) || { locked: p.ans ? 1 : 0 }; return Object.assign({ t: 'ack', pid: p.pid, qi: T.qi }, a); }
    if (T.def.kind === 'txt') return { t: 'ack', pid: p.pid, qi: T.qi, ok: p.found ? true : (p.lockK === T.k ? false : undefined), pts: p.found ? p.found.pts : 0, locked: p.found ? 1 : 0 };
    return { t: 'ack', pid: p.pid, qi: T.qi, locked: 1 };
  }
  function send(m) { if (T && T.bus) T.bus.send(m); }
  // Message privé : seul le téléphone du joueur concerné l'affiche (mot secret, liste de vote…).
  function sendPriv(only) { plist().forEach(function (p) { if ((!only || only === p) && p.priv) send({ t: 'priv', pid: p.pid, v: Object.assign({ qi: T.qi }, p.priv) }); }); }

  // ---------------------------------------------------------------------------------------------------------------
  // Messages vers les téléphones
  // ---------------------------------------------------------------------------------------------------------------
  function stMsg() {
    var o = { t: 'st', ph: T.ph === 'menu2' || T.ph === 'par2' || T.ph === 'road' ? 'menu' : T.ph, n: plist().length, N: plist().length, pause: T.paused ? (T.paused.manual ? [] : pausedNames()) : null };
    if (T.ph === 'intro') { o.g = T.g; o.title = T.def.title; if (T.def.motion) o.mo = 1; o.par = T.par ? { m: T.par.m + 1, N: T.par.N } : null; }
    if (T.ph === 'q') {
      var rem = Math.max(0, T.qEnd - now());
      o = Object.assign(o, T.qmsg, { g: T.g, qi: T.qi, n: T.n, rem: rem, T: T.T, k: T.k, par: T.par ? { m: T.par.m + 1, N: T.par.N } : null });
    }
    if (T.ph === 'rev') o = Object.assign(o, T.rmsg, { g: T.g, qi: T.qi, n: T.n });
    if (T.ph === 'mid') o = Object.assign(o, T.mmsg);
    if (T.ph === 'stars' && T.stars) { var sx = T.stars.list[T.stars.i], sp = T.players[sx.pid]; o.star = { i: T.stars.i + 1, N: T.stars.list.length, t: sx.t, shown: T.stars.step === 'show' ? 1 : 0, pid: sx.pid, name: sp ? sp.name : '', pts: sx.pts, stat: sx.stat }; o.res = {}; plist().forEach(function (q) { o.res[q.pid] = { tot: q.score }; }); }
    if (T.ph === 'end') o = Object.assign(o, T.emsg);
    if (T.ph === 'bilan') o = Object.assign(o, T.bmsg);
    if (root.SALLE_PLAT && root.SALLE_PLAT.owns(T.ph)) { o = Object.assign(o, root.SALLE_PLAT.msg()); o.ph = 'plat'; }
    else if (T.plat) o.plat = root.SALLE_PLAT ? root.SALLE_PLAT.mini() : null;
    return o;
  }
  function broadcast() { send(stMsg()); }

  // ---------------------------------------------------------------------------------------------------------------
  // Déroulement
  // ---------------------------------------------------------------------------------------------------------------
  function startGame(num, par) {
    var def = GAMES[num];
    if (!def) { toastText('Ce jeu arrive bientôt sur téléphone'); return; }
    if (!online().length) { toastText('Il faut au moins un joueur connecté'); return; }
    var lm = lim(num);
    if (lm.min && online().length < lm.min) { toastText('Il faut au moins ' + lm.min + ' joueurs pour « ' + def.title + ' »'); return; }
    if (lm.max && online().length > lm.max) { toastText('« ' + def.title + ' » se joue à ' + lm.max + ' joueurs au plus'); return; }
    if (num === 4 && root.DZ) {
      var dst = defCfg(4).st;
      if (!root.DZ.ready(dst)) { toastText('Pas assez de morceaux pour ce choix : prends un autre style'); return; }
    }
    if (!par) T.par = null;
    if (par) {
      T.cfg = defCfg(num); T.cfg[T.cfg.n != null ? 'n' : 'nb'] = String(T.par.per);
      var pd = T.par.diff;
      if (pd) { if ('diff' in T.cfg) T.cfg.diff = pd; if ('lvl' in T.cfg) T.cfg.lvl = { Facile: 'f', Moyen: 'm', Difficile: 'd' }[pd] || 'm'; }
    }
    else if (!T.cfg || T.cfgNum !== num) { T.cfg = T.cfg && T.setup === num ? T.cfg : defCfg(num); }
    if (T.plat && !par && root.SALLE_PLAT) T.cfg = root.SALLE_PLAT.cfg(num, defCfg(num), optDefs(num));
    if (!par || T.par.m === 0) { T.t0 = now(); T.recorded = 0; T.sessDone = 0; T.rc = {}; T.pst = {}; T.starsDone = 0; T.stars = null; }
    T.ab = 0; T.cfgNum = num; T.g = num; T.def = def; T.n = def.calcN ? def.calcN(T.cfg) : (+(T.cfg.n || T.cfg.nb) || def.n); T.gap = (+T.cfg.gap || 9) * 1000; T.qi = -1; T.used = {}; T.items = null; T.cls = null;
    if (par && T.par.m > 0) ranked();
    plist().forEach(function (p) { if (!par) p.score = 0; p.rkS = p.rk || 0; p.mstart = p.score; p.streak = 0; p.res = null; p.ans = null; p.prev = p.score; p.priv = null; });
    T.gst = {};
    def.prep();
    T.say = ''; T.cb = 0;
    T.ph = 'intro'; T.cb = null; T.introEnd = now() + 8300;
    music('lobby', 0.2);
    broadcast(); render();
  }
  // le rideau s'ouvre par-dessus le jeu déjà affiché
  function curtainOpen() {
    if (!el) return;
    var c = document.createElement('div'); c.className = 'tv-cr'; c.innerHTML = '<i></i><i></i>'; el.appendChild(c);
    setTimeout(function () { c.classList.add('go'); }, 40);
    setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1200);
  }
  function nextQuestion() {
    T.qi++;
    if (T.qi >= T.n) return finish();
    plist().forEach(function (p) { p.priv = null; });
    var def = T.def, m = def.ask();
    if (m && def.gdiff && TKIND[m.kind] && T.qEnd && T.T) { var mul = TMUL[lv()] || 1, left = T.qEnd - now(); if (left > 0 && mul !== 1) { T.qEnd = now() + Math.round(left * mul); T.T = Math.round(T.T * mul); } }
    if (def.seenId && T.items && T.items[T.qi]) { try { U.seenMarkN(def.seenNum || T.g, def.seenId(T.items[T.qi])); } catch (e) { /* ignoré */ } }
    else if (T.cur && T.cur.key != null) { try { U.seenMarkN(T.g, String(T.cur.key)); } catch (e) { /* ignoré */ } }   // questions fabriquées : on retient aussi ce que chaque profil a eu
    if (!m) { T.n = T.qi; return finish(); }   // plus de questions disponibles
    plist().forEach(function (p) { p.ans = null; p.found = null; p.lockK = null; p.tries = 0; p.res = null; p.prev = p.score; });
    T.qmsg = m; T.qStart = now(); T.ph = 'q'; T.allAt = 0; T.cs = 0; T.say = '';
    music('play', T.n > 1 ? T.qi / (T.n - 1) * 0.8 + 0.1 : 0.5);
    broadcast(); render(); sendPriv();
  }
  function reveal() {
    if (T.ph !== 'q') return;
    var info = T.def.score(), res = {};
    var rk0 = { m: {}, lead: null };
    ranked().forEach(function (p, i) { rk0.m[p.pid] = p.rk; if (i === 0 && p.score > 0) rk0.lead = p.pid; });
    plist().forEach(function (p) { p.score += (p.res && p.res.pts) || 0; sessAnswer(p); });
    if (T.par) parStat();
    var rk = ranked();
    rk.forEach(function (p) { var r = p.res || { ok: null, pts: 0 }; res[p.pid] = { ok: r.ok, pts: r.pts || 0, tot: p.score, rk: p.rk, st: r.st || 0, msg: r.msg || '' }; });
    T.say = phraseRev(rk0, rk);
    T.rmsg = Object.assign({ ph: 'rev', kind: T.def.kind, res: res, say: T.say }, info);
    T.rinfo = info; T.ph = 'rev';
    music('play', T.qi / Math.max(1, T.n - 1) * 0.8 + 0.1, 0);
    sfx('rev');
    broadcast(); render();
  }
  // le jeu a corrigé ses points pendant la révélation (ex. photo refusée par l'animateur) : on recalcule tout
  function rescore() {
    if (T.ph !== 'rev' || !T.def.score) return;
    plist().forEach(function (p) { p.score -= (p.res && p.res.pts) || 0; });
    var info = T.def.score(), res = {};
    plist().forEach(function (p) { p.score += (p.res && p.res.pts) || 0; });
    var rk = ranked();
    rk.forEach(function (p) { var r = p.res || { ok: null, pts: 0 }; res[p.pid] = { ok: r.ok, pts: r.pts || 0, tot: p.score, rk: p.rk, st: r.st || 0, msg: r.msg || '' }; });
    T.rmsg = Object.assign({ ph: 'rev', kind: T.def.kind, res: res, say: T.say }, info);
    T.rinfo = info; broadcast(); render();
  }
  function finish() {
    if (T.plat && root.SALLE_PLAT) return root.SALLE_PLAT.gameEnd(ranked());
    var rk = ranked(), res = {};
    if (T.par && T.par.m + 1 < T.par.N) return toMid(rk);
    if (T.par && !T.starsDone) return toStars(rk);
    rk.forEach(function (p) { res[p.pid] = { rk: p.rk, tot: p.score }; });
    T.say = (T.def && T.def.endSay && T.def.endSay(rk)) || phraseEnd(rk);
    T.emsg = { ph: 'end', res: res, N: rk.length, par: T.par ? 1 : 0, say: T.say };
    T.ph = 'end';
    sessAdd(rk);
    record(rk);
    music('end', 0.7, 0); sfx('win');
    broadcast(); render();
  }
  // ---- bilan de la séance : statistiques cumulées sur tous les jeux joués depuis l'ouverture du salon -----------------------
  function sessSt(p) {
    var S = T.sess, o = S.st[p.pid] = S.st[p.pid] || { q: 0, ok: 0, ts: 0, tn: 0, cur: 0, best: 0, pts: 0, wins: 0, rk1: 0 };
    o.name = p.name; o.mk = p.mk;
    return o;
  }
  function sessAnswer(p) {
    var r = p.res; if (!r || (r.ok !== 0 && r.ok !== 1)) { if (r && r.ok === null) sessSt(p).cur = 0; return; }
    var o = sessSt(p);
    o.q++;
    if (r.ok === 1) { o.ok++; o.cur++; if (o.cur > o.best) o.best = o.cur; } else o.cur = 0;
    if (p.ans && p.ans.t && T.qStart && p.ans.t >= T.qStart && p.ans.t - T.qStart < 600000) { o.ts += (p.ans.t - T.qStart) / 1000; o.tn++; }
  }
  function sessAdd(rk) {
    if (T.sessDone) return; T.sessDone = 1; T.bilanSeen = 0;
    var S = T.sess, N = rk.length, win = [];
    rk.forEach(function (p) { var o = sessSt(p); o.pts += p.score; if (p.rk === 1 && N >= 2) { o.wins++; win.push(p.name); } });
    S.games.push({ num: T.par ? 'P' : T.g, title: T.par ? 'Parcours' : (T.def && T.def.title) || '', win: win.slice(0, 2).join(' + ') });
    var sr = sessRows();
    if (S.games.length === 1) sr.forEach(function (r) { S.st[r.pid].rk1 = r.rk; });
  }
  function sessRows() {
    var S = T.sess, rows = Object.keys(S.st).map(function (k) { var o = S.st[k]; return Object.assign({ pid: k }, o); });
    rows.sort(function (a, b) { return b.pts - a.pts || b.wins - a.wins || String(a.name).localeCompare(String(b.name), 'fr'); });
    rows.forEach(function (r, i) { r.rk = i && rows[i - 1].pts === r.pts && rows[i - 1].wins === r.wins ? rows[i - 1].rk : i + 1; });
    return rows;
  }
  function sessPrizes(rows) {
    var out = [], pick = function (list, key, dir) { return list.slice().sort(function (a, b) { return dir * (a[key] - b[key]); })[0]; };
    var fast = rows.filter(function (r) { return r.tn >= 3; }); fast.forEach(function (r) { r.avg = r.ts / r.tn; });
    if (fast.length >= 2) { var a = pick(fast, 'avg', 1); out.push({ k: 'fast', t: 'Le plus rapide', pid: a.pid, v: String(a.avg.toFixed(1)).replace('.', ','), u: 's en moyenne' }); }
    var st = rows.filter(function (r) { return r.best >= 3; });
    if (st.length) { var b = pick(st, 'best', -1); out.push({ k: 'streak', t: 'La plus belle série', pid: b.pid, v: String(b.best), u: 'bonnes d\'affilée' }); }
    var pr = rows.filter(function (r) { return r.q >= 5; }); pr.forEach(function (r) { r.pct = r.ok / r.q; });
    if (pr.length >= 2) { var c = pr.slice().sort(function (x, y) { return y.pct - x.pct || y.q - x.q; })[0]; out.push({ k: 'prec', t: 'Le plus précis', pid: c.pid, v: Math.round(c.pct * 100) + ' %', u: 'de bonnes réponses' }); }
    if (T.sess.games.length >= 2) {
      var cl = rows.filter(function (r) { return r.rk1 && r.rk1 - r.rk >= 2; });
      if (cl.length) { var d = cl.slice().sort(function (x, y) { return (y.rk1 - y.rk) - (x.rk1 - x.rk); })[0]; out.push({ k: 'climb', t: 'La plus grande remontée', pid: d.pid, v: '+' + (d.rk1 - d.rk), u: 'places' }); }
    }
    return out;
  }
  function toBilan() {
    if (!T || !T.sess.games.length) return toastText('Joue d\'abord un jeu');
    var rows = sessRows(), pz = sessPrizes(rows), res = {};
    rows.forEach(function (r) {
      var mine = pz.filter(function (z) { return z.pid === r.pid; })[0];
      res[r.pid] = { rk: r.rk, pts: r.pts, pct: r.q >= 3 ? Math.round(r.ok * 100 / r.q) : null, avg: r.tn >= 3 ? String((r.ts / r.tn).toFixed(1)).replace('.', ',') : null, best: r.best, prize: mine ? mine.t : '' };
    });
    T.bmsg = { ph: 'bilan', N: rows.length, res: res };
    T.ph = 'bilan'; T.bilanSeen = 1; T.askQuit = 0;
    music('end', 0.5, 0); sfx('win');
    broadcast(); render();
  }
  function endSession() {
    var S = T && T.sess;
    if (S && S.games.length && !T.bilanRec && U.record) {
      T.bilanRec = 1;
      var rows = sessRows().map(function (r) { return { nom: r.name, sc: r.pts, rk: r.rk, mk: r.mk }; });
      if (rows.length) { try { U.record({ num: 'S', mode: 'tel', bilan: 1, rows: rows, dur: Math.round((now() - S.t0) / 1000), sub: S.games.map(function (g) { return g.num; }) }); } catch (e) { /* ignoré */ } }
    }
  }
  function renderBilan() {
    var rows = sessRows(), pz = sessPrizes(rows), S = T.sess, byId = {};
    rows.forEach(function (r) { byId[r.pid] = r; });
    var mk = function (r, px, ex) { return r ? mask(r.mk, px, ex || '') : ''; };
    var top = rows.slice(0, 8);
    var list = top.map(function (r) {
      return '<div class="bl-r"><i>' + r.rk + '</i>' + mk(r, 44, r.rk === 1 ? 'joie' : '') + '<span>' + esc(r.name) + '</span><em>' + (r.wins ? r.wins + ' victoire' + (r.wins > 1 ? 's' : '') : '') + '</em><b>' + r.pts + '<small>pts</small></b></div>';
    }).join('') + (rows.length > 8 ? '<div class="bl-more">+ ' + (rows.length - 8) + ' autres joueurs</div>' : '');
    var prix = pz.map(function (z) {
      var r = byId[z.pid];
      return '<div class="bl-z"><small>' + esc(z.t) + '</small>' + mk(r, 58, 'joie') + '<span>' + esc(r ? r.name : '') + '</span><b>' + esc(z.v) + '<small>' + esc(z.u) + '</small></b></div>';
    }).join('');
    var mins = Math.max(1, Math.round((now() - S.t0) / 60000));
    var jg = S.games.slice(-6).map(function (g) { return '<span>' + esc(g.title) + (g.win ? '<i>' + esc(g.win) + '</i>' : '') + '</span>'; }).join('');
    var inner = '<div class="bl"><div class="bl-h"><h2>Bilan de la séance</h2><div class="bl-c"><span><b>' + S.games.length + '</b>jeu' + (S.games.length > 1 ? 'x' : '') + '</span><span><b>' + mins + '</b>min</span><span><b>' + rows.length + '</b>joueur' + (rows.length > 1 ? 's' : '') + '</span></div></div>' +
      '<div class="bl-cols' + (pz.length ? '' : ' one') + '"><div class="bl-box"><h3>Classement de la séance</h3><div class="bl-rows">' + list + '</div></div>' + (pz.length ? '<div class="bl-px n' + pz.length + '">' + prix + '</div>' : '') + '</div>' +
      '<div class="bl-g">Jeux joués :' + jg + '</div></div>';
    chrome(inner, '<button class="tv-btn ghost" data-t="lobby">Salon</button><button class="tv-btn" data-t="bend">Terminer ▶</button>');
  }
  // Une ligne dans l'historique de la salle (onglet « Historique des jeux ») + statistiques des joueurs.
  function record(rk) {
    if (T.recorded || !U.record) return;
    T.recorded = 1;
    var rows = rk.filter(function (p) { return p.on || p.score > 0; }).map(function (p) { return { nom: p.name, sc: p.score, rk: p.rk, mk: p.mk }; });
    if (!rows.length) return;
    try { U.record({ num: T.par ? 'P' : T.g, mode: T.par ? 'par' : 'tel', rows: rows, dur: Math.round((now() - (T.t0 || now())) / 1000), sub: T.par ? T.par.seq.slice() : null }); } catch (e) { /* ignoré */ }
  }
  // ---- le Parcours : plusieurs jeux tirés au hasard, les points s'additionnent, classement final -----------------------
  var PAR_SAVE = 'gd_tel_par';
  function parDefault() {
    var all = cxCats(parOk).map(function (x) { return x.k; }), d = { cats: all, min: 30, diff: '' };
    try { var sv = JSON.parse(localStorage.getItem(PAR_SAVE)); if (sv) { var ok = (sv.cats || []).filter(function (k) { return all.indexOf(k) >= 0; }); if (ok.length) d.cats = ok; if ([15, 30, 45, 60].indexOf(+sv.min) >= 0) d.min = +sv.min; } } catch (e) { /* ignoré */ }
    return d;
  }
  function openPar() {
    if (!online().length) { toastText('Il faut au moins un joueur connecté'); return; }
    if (root.DZ) root.DZ.load('all');
    T.parCfg = parDefault(); T.parList = parDraw(); T.ph = 'par2'; render(); broadcast();
  }
  function parSet(k, v) {
    var c = T.parCfg;
    if (k === 'cat') { var i = c.cats.indexOf(v); if (i >= 0) { if (c.cats.length > 1) c.cats.splice(i, 1); } else c.cats.push(v); }
    else if (k === 'diff') c.diff = String(v);
    else c.min = +v;
    try { localStorage.setItem(PAR_SAVE, JSON.stringify({ cats: c.cats, min: c.min })); } catch (e) { /* ignoré */ }
    T.parList = parDraw(); renderParSetup();
  }
  function openRoad() {
    if (!online().length) { toastText('Il faut au moins un joueur connecté'); return; }
    T.ph = 'road'; render(); broadcast();
  }
  function startPar() {
    if (!online().length) { toastText('Il faut au moins un joueur connecté'); return; }
    var seq = (T.parList || []).slice();
    if (!seq.length) return;
    T.par = { sel: seq.slice(), N: seq.length, per: 5, seq: seq, m: 0, diff: (T.parCfg || {}).diff || '' };
    plist().forEach(function (p) { p.score = 0; p.rk = 0; });
    fixNext(0);
    startGame(T.par.seq[0], true);
    if (T.ph === 'road') T.par = null; // lancement refusé : on pourra réessayer
  }
  // ---- étoiles bonus de fin de Parcours (façon Mario Party) : statistiques de chaque joueur pendant le Parcours ------------
  function pstOf(p) { var o = (T.pst = T.pst || {})[p.pid] = (T.pst || {})[p.pid] || { q: 0, ok: 0, err: 0, ts: 0, tn: 0, cur: 0, best: 0, first: 0, rks: [], gains: [], mwin: 0 }; return o; }
  function parStat() {
    var firstP = null;
    plist().forEach(function (p) {
      var r = p.res, o = pstOf(p), ok = r ? (r.ok === true ? 1 : r.ok === false ? 0 : r.ok) : null; if (!r || (ok !== 0 && ok !== 1)) { if (r && r.ok === null) o.cur = 0; return; }
      o.q++;
      if (ok === 1) { o.ok++; o.cur++; if (o.cur > o.best) o.best = o.cur; if (p.ans && p.ans.t && (!firstP || p.ans.t < firstP.ans.t)) firstP = p; } else { o.cur = 0; o.err++; }
      if (p.ans && p.ans.t && T.qStart && p.ans.t >= T.qStart && p.ans.t - T.qStart < 600000) { o.ts += (p.ans.t - T.qStart) / 1000; o.tn++; }
    });
    if (firstP && plist().filter(function (p) { return p.res && (p.res.ok === 1 || p.res.ok === true); }).length >= 2) pstOf(firstP).first++;
  }
  function parMancheEnd(rk) {
    var mr = plist().slice().sort(function (a, b) { return (b.score - b.mstart) - (a.score - a.mstart); }), top = mr.length ? mr[0].score - mr[0].mstart : 0;
    rk.forEach(function (p) { var o = pstOf(p); o.rks.push(p.rk); o.gains.push(p.score - p.mstart); if (top > 0 && p.score - p.mstart === top) o.mwin++; });
  }
  function starCands(rk) {
    var P = T.pst || {}, rows = rk.map(function (p) { return { p: p, o: P[p.pid] || pstOf(p) }; }), out = [];
    var best = function (f, ok, dir) {
      var l = rows.filter(function (r) { return ok(r.o, r.p); }); if (!l.length) return null;
      l = U.shuffle(l); l.sort(function (a, b) { return dir * (f(a.o, a.p) - f(b.o, b.p)); }); return l[0];
    };
    var add = function (k, t, r, stat) { if (r) out.push({ k: k, t: t, pid: r.p.pid, stat: stat(r.o, r.p) }); };
    add('fast', 'Le plus rapide', best(function (o) { return o.ts / o.tn; }, function (o) { return o.tn >= 3; }, 1), function (o) { return String((o.ts / o.tn).toFixed(1)).replace('.', ',') + ' s en moyenne par réponse'; });
    add('streak', 'La plus longue série', best(function (o) { return o.best; }, function (o) { return o.best >= 3; }, -1), function (o) { return o.best + ' bonnes réponses d\'affilée'; });
    add('climb', 'La grande remontée', best(function (o, p) { return o.rks[0] - p.rk; }, function (o, p) { return o.rks.length >= 2 && o.rks[0] - p.rk >= 1; }, -1), function (o, p) { var d = o.rks[0] - p.rk; return '+' + d + ' place' + (d > 1 ? 's' : '') + ' depuis la 1re manche'; });
    add('first', 'Le premier à trouver', best(function (o) { return o.first; }, function (o) { return o.first >= 2; }, -1), function (o) { return o.first + ' fois le plus rapide à répondre juste'; });
    add('mwin', 'Le roi des manches', best(function (o) { return o.mwin; }, function (o) { return o.mwin >= 2; }, -1), function (o) { return o.mwin + ' manches gagnées'; });
    add('prec', 'Le plus précis', best(function (o) { return o.ok / o.q; }, function (o) { return o.q >= 6; }, -1), function (o) { return Math.round(o.ok / o.q * 100) + ' % de bonnes réponses'; });
    add('unlucky', 'Le plus malchanceux', best(function (o) { return o.err; }, function (o) { return o.err >= 3; }, -1), function (o) { return o.err + ' réponses ratées… voici un peu de réconfort'; });
    add('sprint', 'Le sprint final', best(function (o) { return o.gains[o.gains.length - 1] || 0; }, function (o) { return (o.gains[o.gains.length - 1] || 0) > 0; }, -1), function (o) { return '+' + o.gains[o.gains.length - 1] + ' points dans la dernière manche'; });
    out = U.shuffle(out); var pick = [], used = {};
    out.forEach(function (x) { if (pick.length < 3 && !used[x.pid]) { pick.push(x); used[x.pid] = 1; } });
    out.forEach(function (x) { if (pick.length < 3 && pick.indexOf(x) < 0) pick.push(x); });
    return pick;
  }
  function toStars(rk) {
    parMancheEnd(rk);
    var list = rk.length >= 2 ? starCands(rk) : [];
    T.starsDone = 1;
    if (!list.length) return finish();
    var lead = rk[0] ? rk[0].score : 0, pts = Math.max(5, Math.round(lead * 0.1 / 5) * 5);
    list.forEach(function (x) { x.pts = pts; });
    T.stars = { list: list, i: 0, step: 'drum', at: now() };
    T.ph = 'stars'; music('play', 0.95, 1); sfx('next');
    broadcast(); render();
  }
  function starTick(t) {
    var S = T.stars; if (!S) return;
    if (S.step === 'drum' && t - S.at > 2800) { starShow(); return; }
    if (S.step === 'show' && t - S.at > 5200) starNext();
  }
  function starShow() {
    var S = T.stars, x = S.list[S.i], p = T.players[x.pid];
    if (p && !x.given) { p.score += x.pts; x.given = 1; }
    S.step = 'show'; S.at = now(); sfx('win'); broadcast(); render();
  }
  function starNext() {
    var S = T.stars;
    if (S.step === 'drum') return starShow();
    if (S.i + 1 < S.list.length) { S.i++; S.step = 'drum'; S.at = now(); sfx('next'); broadcast(); render(); return; }
    T.stars = null; finish();
  }
  function renderStars() {
    var S = T.stars, x = S.list[S.i], p = T.players[x.pid], shown = S.step === 'show', rk = ranked().slice(0, 6);
    var card = '<div class="st-card' + (shown ? ' on' : '') + '"><div class="st-star"></div><div class="st-cat">ÉTOILE BONUS</div><div class="st-what">' + esc(x.t) + '</div>' +
      (shown && p ? '<div class="st-who">' + mask(p.mk, 96, 'joie') + '<b>' + esc(p.name) + '</b></div><div class="st-stat">' + esc(x.stat) + '</div><div class="st-pts">+ ' + x.pts + '</div>' : '<div class="st-drum">? ? ?</div>') + '</div>';
    var side = '<div class="st-side">' + rk.map(function (q) { var me = shown && p && q.pid === p.pid; return '<div class="st-row' + (me ? ' up' : '') + '"><i>' + q.rk + '</i>' + mask(q.mk, 34) + '<span>' + esc(q.name) + '</span><b>' + q.score + '</b></div>'; }).join('') + '</div>';
    chrome('<div class="st-wrap">' + card + side + '</div>', '<div class="tv-info">Étoile ' + (S.i + 1) + ' / ' + S.list.length + '</div><button class="tv-btn" data-t="next">' + (S.i + 1 < S.list.length || !shown ? 'Suivant ▶' : 'Voir le podium ▶') + '</button>');
  }
  function toMid(rk) {
    var P = T.par, res = {};
    parMancheEnd(rk);
    var mr = plist().slice().sort(function (a, b) { return (b.score - b.mstart) - (a.score - a.mstart) || (a.tb || 0) - (b.tb || 0); });
    mr.forEach(function (p, i) { p.mrk = i && (mr[i - 1].score - mr[i - 1].mstart) === (p.score - p.mstart) ? mr[i - 1].mrk : i + 1; });
    rk.forEach(function (p) { res[p.pid] = { rk: p.rk, tot: p.score, gain: p.score - p.mstart, mrk: p.mrk }; });
    T.say = phraseMid(rk, mr);
    T.mmsg = { ph: 'mid', m: P.m + 1, N: P.N, res: res, say: T.say };
    T.ph = 'mid';
    music('lobby', 0.3, 0); sfx('next');
    broadcast(); render();
  }

  // ---- pause : si un joueur se déconnecte, tout s'arrête jusqu'à son retour (ou jusqu'à ce que l'animateur continue sans lui) ----
  function pausedNames() {
    return Object.keys(T.players).map(function (k) { return T.players[k]; }).filter(function (p) { return !p.on && !p.skip; }).map(function (p) { return p.name; });
  }
  function pauseGame(gone) {
    T.paused = { at: now(), ids: gone.map(function (p) { return p.pid; }).join() };
    if (root.SALLE_MEL) { try { root.SALLE_MEL.sync(null); } catch (e) { /* ignoré */ } }
    music('lobby', 0.05, 0); sfx('bad');
    broadcast(); showPause();
  }
  // Blind test : l'extrait est mauvais (coupé, pub, mauvaise version) → un autre morceau, la question repart
  function badExtract() {
    if (!T || T.ph !== 'q' || +T.g !== 4 || T.paused || !root.DZ || !T.items) return;
    var pool = root.DZ.tracks(T.cfg.st, T.cfg.lvl) || [], have = {};
    T.items.forEach(function (i) { if (i) have[i.id] = 1; });
    var cand = pool.filter(function (x) { return !have[x.id]; });
    if (!cand.length) { toastText('Plus d\'autre morceau disponible'); return; }
    T.items[T.qi] = cand[Math.floor(Math.random() * cand.length)];
    try { root.DZ.prepare(T.items); } catch (e) { /* ignoré */ }
    T.qi--; nextQuestion();
  }
  function pauseManual() {
    if (!T || T.paused || !/^(intro|q|rev)$/.test(T.ph)) return;
    T.paused = { at: now(), ids: '', manual: 1 };
    if (root.SALLE_MEL) { try { root.SALLE_MEL.sync(null); } catch (e) { /* ignoré */ } }
    music('lobby', 0.05, 0); sfx('bad');
    broadcast(); render();
  }
  // « Passer le jeu » : en Parcours on file à l'écran de la manche suivante (ou à la fin), sinon retour au choix des jeux
  function skipGame() {
    if (!T || T.paused || !/^(intro|q|rev)$/.test(T.ph)) return;
    T.askSkip = 0;
    if (root.SALLE_MEL) { try { root.SALLE_MEL.sync(null); } catch (e) { /* ignoré */ } }
    if (T.par || T.plat) finish(); else abandonGame();
  }
  // Abandon en pleine partie : classement final du jeu (ou du parcours), puis retour au choix des jeux
  function abandonGame() {
    T.askQuit = 0; T.askSkip = 0; T.paused = null;
    if (T.plat) { finish(); return; }
    if (root.SALLE_MEL) { try { root.SALLE_MEL.sync(null); } catch (e) { /* ignoré */ } }
    if (!plist().some(function (p) { return p.score > 0; })) { toMenu(); toastText('Jeu abandonné'); return; }
    if (T.par) { T.par.N = T.par.m + 1; T.par.seq = T.par.seq.slice(0, T.par.m + 1); }
    T.ab = 1;
    finish();
  }
  function resumeGame() {
    var dt = now() - T.paused.at;
    ['introEnd', 'qEnd', 'qStart', 'clueEnd'].forEach(function (k) { if (T[k]) T[k] += dt; });
    plist().forEach(function (p) { if (p.ans && p.ans.t) p.ans.t += dt; if (p.found && p.found.t) p.found.t += dt; });
    T.allAt = 0; T.cs = 0; T.paused = null;
    if (T.ph === 'q') music('play', T.n > 1 ? T.qi / (T.n - 1) * 0.8 + 0.1 : 0.5, 0); else if (T.ph === 'rev') music('play', T.qi / Math.max(1, T.n - 1) * 0.8 + 0.1, 0); else music('lobby', T.ph === 'mid' ? 0.3 : 0.2, 0);
    sfx('go'); broadcast(); render();
  }
  function showPause() {
    if (!el || !T || !T.paused) return;
    var old = el.querySelector('.tv-pause'); if (old) old.remove();
    var who = plist().filter(function (p) { return !p.on && !p.skip; });
    var d = document.createElement('div'); d.className = 'tv-pause';
    if (T.paused.manual) {
      d.innerHTML = '<div class="tv-pbox"><h2>Pause</h2><p>La partie est en pause.<br>Les chronos sont arrêtés.</p><button class="tv-btn" data-t="resume">▶ Reprendre</button></div>';
      el.appendChild(d); return;
    }
    d.innerHTML = '<div class="tv-pbox"><h2>Pause</h2><div class="tv-pw">' + who.map(function (p) { return '<div>' + mask(p.mk, 84) + '<b>' + esc(p.name) + '</b></div>'; }).join('') + '</div><p>' + (who.length > 1 ? 'Ces joueurs sont déconnectés.' : 'Ce joueur est déconnecté.') + '<br>La partie reprend toute seule dès qu\'' + (who.length > 1 ? 'ils reviennent' : 'il revient') + '.</p><div class="tv-pq"><div class="tv-qr">' + qrSvg(TB.joinUrl(T.code)) + '</div><div class="tv-code"><small>Pour revenir : scanne le QR code<br>ou va sur ' + esc(shortUrl()) + '</small><b>' + esc(T.code) + '</b></div></div><button class="tv-btn ghost" data-t="skip">Continuer sans ' + (who.length > 1 ? 'eux' : 'lui') + '</button></div>';
    el.appendChild(d);
  }
  // fenêtre « Ajouter des joueurs » : QR code + code, accessible depuis les écrans de choix du jeu
  function showJoin() {
    if (!el || !T) return;
    var old = el.querySelector('.tv-join'); if (old) old.remove();
    if (!T.joinOpen || T.paused) return;
    var d = document.createElement('div'); d.className = 'tv-pause tv-join';
    var ps = online();
    d.innerHTML = '<div class="tv-pbox"><h2>Ajouter des joueurs</h2><div class="tv-pq"><div class="tv-qr">' + qrSvg(TB.joinUrl(T.code)) + '</div><div class="tv-code"><small>Scanne le QR code<br>ou va sur ' + esc(shortUrl()) + '</small><b>' + esc(T.code) + '</b></div></div>' +
      (ps.length ? '<div class="tv-pw">' + ps.map(function (p) { return '<div>' + mask(p.mk, 64) + '<b>' + esc(p.name) + '</b></div>'; }).join('') + '</div>' : '') +
      '<button class="tv-btn" data-t="joinx">Fermer</button></div>';
    el.appendChild(d);
  }
  // le jeu suivant du parcours demande plus de joueurs qu'il n'en reste : on le remplace par un jeu jouable
  function fixNext(i) {
    var q = T.par && T.par.seq, g = q && GAMES[q[i]];
    if (!q || q[i] == null || (g && fitsPlayers(q[i]))) return;
    var used = q.slice(0, i + 1), pool = [];
    cxCats(parOk).forEach(function (c) { c.g.forEach(function (x) { if (used.indexOf(x.id) < 0) pool.push(x.id); }); });
    if (pool.length) q[i] = pool[Math.floor(Math.random() * pool.length)];
  }
  function nextManche() { fixNext(T.par ? T.par.m + 1 : 0); T.ph = 'road'; render(); broadcast(); }
  function roadGo() {
    if (!T.par) return startPar();
    fixNext(T.par.m + 1);
    T.par.m++; startGame(T.par.seq[T.par.m], true);
    if (T.ph === 'road') T.par.m--; // lancement refusé (pas assez de joueurs)
  }

  // ---- les petites phrases de l'animateur ------------------------------------------------------------------------------
  var pick1 = function (a) { // une phrase pas encore entendue, tant qu'il en reste
    var seen = (T && (T.said = T.said || {})) || {}, free = a.filter(function (x) { return !seen[x]; }), t = (free.length ? free : a)[Math.floor(Math.random() * (free.length || a.length))];
    seen[t] = 1; return t;
  };
  var fill = function (list, o) { return pick1(list).replace(/\{(\w)\}/g, function (m, k) { return o[k]; }); };
  var PH = {
    lead: ['{a} prend la tête !', '{a} passe devant tout le monde !', 'Nouveau patron : {a} !', '{a} vient de doubler tout le monde !', 'La couronne change de tête : {a} !', 'Attention, {a} est passé premier !'],
    keep: ['{a} garde la tête !', '{a} est toujours devant, qui va l\'arrêter ?', 'Personne ne rattrape {a} pour l\'instant !', '{a} ne lâche rien !', 'Le trône reste à {a} !'],
    tie: ['Égalité en tête entre {a} et {b} !', '{a} et {b} sont au coude à coude !', 'Impossible de départager {a} et {b} !'],
    duel: ['Duel serré entre {a} et {b} : {n} point(s) d\'écart !', '{b} colle aux talons de {a} !', '{a}, regarde derrière toi : {b} arrive !'],
    last: ['Courage {a}, rien n\'est joué !', 'Allez {a}, on croit en toi !', '{a}, c\'est le moment de se réveiller !', 'Ne lâche rien {a} !', '{a} prépare une remontée surprise… enfin on l\'espère !', 'Petit coup de mou pour {a}, ça va revenir !', '{a}, la prochaine est pour toi !', 'On encourage très fort {a} !', 'Dernier pour l\'instant, mais {a} n\'a pas dit son dernier mot !', '{a} garde des forces pour la fin !'],
    hot: ['{a} est en feu : {n} d\'affilée !', '{n} de suite pour {a} !', '{a} ne s\'arrête plus !', 'Quelqu\'un peut arrêter {a} ?', '{a} est intouchable : {n} à la suite !'],
    up: ['{a} remonte de {n} places !', 'Quelle remontée de {a} !', '{a} met le turbo : {n} places gagnées !'],
    down: ['Aïe, {a} recule de {n} places !', '{a} glisse un peu, ça va remonter !', 'Coup dur pour {a} !'],
    fast: ['{a} a répondu le plus vite !', '{a} dégaine en premier !', 'Des réflexes d\'éclair pour {a} !', '{a}, plus rapide que son ombre !'],
    all: ['Tout le monde a trouvé !', 'Sans faute pour toute la salle !', 'Carton plein, bravo à tous !', 'Trop facile pour vous, apparemment !'],
    none: ['Personne n\'a trouvé, quelle question !', 'Celle-là, elle a piégé tout le monde !', 'Zéro pointé pour la salle, on se reprend !', 'Même les meilleurs ont séché !'],
    one: ['{a} est seul à trouver, chapeau !', 'Bravo {a}, bien vu !', 'Un seul cerveau allumé : {a} !'],
    few: ['{n} bonnes réponses sur {m} !', '{n} joueurs marquent, les autres se réveillent quand ?', 'Ça marque chez certains !'],
    near: ['{a} est le plus proche !', 'Le nez fin, c\'est {a} !', 'Presque parfait, {a} !'],
    quick: ['{a} a deviné très tôt !', 'Un indice a suffi ou presque à {a} !'],
    ok: ['{a} fait mouche !', 'Bien joué {a} !', 'Joli, {a} !', 'Continue comme ça {a} !'],
    ko: ['Raté {a}, au suivant !', 'Pas grave {a}, on se rattrape !', '{a} retente sa chance !']
  };
  function phraseRev(r0, rk) {
    var n = rk.length, kind = T.def.kind, c = [], lead = rk[0], last = rk[n - 1];
    if (!n) return '';
    var add = function (pr, cat, o) { c.push({ pr: pr, cat: cat, o: o || {} }); };
    var oks = rk.filter(function (p) { return p.res && p.res.ok === 1; });
    if (n === 1) add(2, lead.res && lead.res.ok === 1 ? 'ok' : 'ko', { a: lead.name });
    else {
      if (lead.score > 0 && rk[1].score === lead.score) add(7, 'tie', { a: lead.name, b: rk[1].name });
      else if (r0.lead && lead.pid !== r0.lead && lead.score > 0) add(9, 'lead', { a: lead.name });
      else if (lead.score > 0 && T.qi >= 1) add(3, 'keep', { a: lead.name });
      var gap = lead.score - rk[1].score;
      if (T.qi >= 1 && gap > 0 && gap <= 2) add(5, 'duel', { a: lead.name, b: rk[1].name, n: gap });
      var up = null, down = null;
      rk.forEach(function (p) { var k = (r0.m[p.pid] || p.rk) - p.rk; if (k >= 2 && (!up || k > up.k)) up = { p: p, k: k }; if (k <= -2 && (!down || k < down.k)) down = { p: p, k: k }; });
      if (up) add(7, 'up', { a: up.p.name, n: up.k });
      if (down) add(4, 'down', { a: down.p.name, n: -down.k });
      if (kind === 'qcm') {
        var ok = oks.filter(function (p) { return p.ans; }).sort(function (a, b) { return a.ans.t - b.ans.t; });
        if (ok.length >= 2) add(6, 'fast', { a: ok[0].name });
        if (ok.length === n) add(6, 'all');
      }
      if (!oks.length && (kind === 'qcm' || kind === 'txt')) add(8, 'none');
      if (oks.length === 1) add(6, 'one', { a: oks[0].name });
      else if (oks.length) add(2, 'few', { n: oks.length, m: n });
    }
    var hot = rk.filter(function (p) { return p.streak >= 3; }).sort(function (a, b) { return b.streak - a.streak; })[0];
    if (hot) add(8, 'hot', { a: hot.name, n: hot.streak });
    if (kind === 'txt') { var fs = rk.filter(function (p) { return p.found && p.found.k <= 2; })[0]; if (fs) add(7, 'quick', { a: fs.name }); }
    if (kind === 'num' && n > 1) { var nr = rk.filter(function (p) { return p.res && p.res.pts > 0; }).sort(function (a, b) { return b.res.pts - a.res.pts; })[0]; if (nr) add(5, 'near', { a: nr.name }); }
    var out = [];
    if (c.length) { // au hasard parmi les évènements les plus marquants, sans répéter deux fois le même genre
      var pool = c.filter(function (x) { return x.cat !== T.lastCat; }); if (!pool.length) pool = c;
      pool.sort(function (a, b) { return (b.pr + Math.random() * 3) - (a.pr + Math.random() * 3); });
      T.lastCat = pool[0].cat; out.push(fill(PH[pool[0].cat], pool[0].o));
    }
    if (n >= 3 && last.score < rk[n - 2].score && Math.random() < 0.6) out.push(fill(PH.last, { a: last.name }));
    return out.join(' ');
  }
  function phraseMid(rk, mr) {
    var out = [], w = mr[0], lead = rk[0], last = rk[rk.length - 1];
    if (w && w.score - w.mstart > 0) out.push(fill(['{a} remporte la manche !', 'Belle manche de {a} !', 'Cette manche était pour {a} !', '{a} a tout donné sur ce jeu !'], { a: w.name }));
    if (rk.length > 2 && last.score < rk[rk.length - 2].score) out.push(fill(PH.last, { a: last.name }));
    else if (rk.length > 1 && lead.score > 0) out.push(fill(['{a} mène avec {n} points.', '{a} est devant avec {n} points !'], { a: lead.name, n: lead.score }));
    return out.join(' ');
  }
  function phraseEnd(rk) {
    var n = rk.length, w = rk[0]; if (!w) return '';
    var what = T.par ? 'le parcours' : 'la partie';
    if (n === 1) return 'Bravo ' + w.name + ' : ' + w.score + ' points !';
    var tie = rk.filter(function (p) { return p.score === w.score; });
    if (tie.length > 1) {
      if (!w.score) return 'Personne n\'a marqué de point cette fois. On remet ça ?';
      var nm = tie.map(function (p) { return p.name; }), last = nm.pop();
      return nm.join(', ') + ' et ' + last + ' sont à égalité avec ' + w.score + ' points !';
    }
    var gap = w.score - rk[1].score, t = w.name + ' remporte ' + what + ' avec ' + w.score + ' points !';
    if (gap <= 2) t += ' Quel suspense : seulement ' + gap + ' point' + (gap > 1 ? 's' : '') + ' d\'écart !';
    else if (gap >= 15) t += ' Une victoire écrasante !';
    else if (n >= 3) t += ' Bravo aussi à ' + rk[1].name + ' et ' + rk[2].name + ' !';
    return t;
  }
  function toLobby() { T.ph = 'lobby'; T.g = null; T.par = null; T.plat = null; music('lobby', 0.1, 0); broadcast(); render(); }
  function toMenu() { T.ph = 'menu'; T.setup = null; T.par = null; T.plat = null; music('lobby', 0.1, 0); broadcast(); render(); }

  function primary() {
    if (!T || T.paused) return;
    if (root.SALLE_PLAT && root.SALLE_PLAT.owns(T.ph)) return root.SALLE_PLAT.primary();
    if (T.ph === 'menu2') { if (!cfgOk(T.setup)) return; T.cfgNum = T.setup; startGame(T.setup); }
    else if (T.ph === 'lobby') { if (online().length) toMenu(); else toastText('Attends qu\'un joueur se connecte'); }
    else if (T.ph === 'par2') openRoad();
    else if (T.ph === 'road') { if (el.querySelector('[data-t=pgo]')) roadGo(); }
    else if (T.ph === 'mid') nextManche();
    else if (T.ph === 'stars') starNext();
    else if (T.ph === 'q') { if (T.cur && T.cur.step) nextQuestion(); else reveal(); }   // étape sans résultat (écriture, préparation, dessin) : on passe à la suivante
    else if (T.ph === 'rev') nextQuestion();
    else if (T.ph === 'end') { if (T.ab) toMenu(); else if (T.par) startPar(); else startGame(T.g); }
  }

  function updateDzw() {
    var d = el && el.querySelector('#tvDzw'), D = root.DZ || { failed: function () { return false; }, ready: function () { return true; } }; if (!d) return;
    var st = T.cfg && T.cfg.st || 'all', txt = '';
    if (!reqOk(T.setup)) txt = 'Choisis tous les réglages pour lancer';
    else if (+T.setup !== 4) txt = '';
    else if (D.failed(st)) txt = '⚠️ Pas assez de morceaux pour cette combinaison : choisis un autre style.';
    if (d.textContent !== txt) { d.textContent = txt; fitSoon(); }
    d.style.display = txt ? 'block' : 'none';
  }
  function tick() {
    if (!T) return;
    if (!T.busOk && !T.netWarn && T.bus && T.bus.kind === 'sb' && now() - (T.openAt || now()) > 9000) { T.netWarn = 1; toastText('Pas de connexion au salon : le réseau bloque peut-être le jeu. Essaie un partage de connexion 4G/5G.'); }
    if (T.ph === 'menu2') updateDzw();
    var t = now(), changed = false;
    if (T.ph === 'stars') starTick(t);
    if (t - (T.beatAt || 0) >= 1500) { T.beatAt = t; send({ t: 'beat' }); }
    if (T.busDown && t - T.busDown > 3500 && t - (T.reTry || 0) > 5000) reopenBus();
    if (t - runAt > 1500) { runAt = t; saveRun(); }
    plist().forEach(function (p) { var on = !p.bye && t - p.last < PRES ? 1 : 0; if (on !== p.on) { p.on = on; changed = true; } });
    if (changed) menuSync();
    if (root.SALLE_PLAT && root.SALLE_PLAT.owns(T.ph) && !T.paused) root.SALLE_PLAT.tick(t);
    var gone = /^(intro|q|rev|mid)$/.test(T.ph) ? plist().filter(function (p) { return !p.on && !p.skip; }) : [];
    if (T.paused) {
      if (T.paused.manual) return;
      if (!gone.length) { resumeGame(); return; }
      var ids = gone.map(function (p) { return p.pid; }).join();
      if (ids !== T.paused.ids) { T.paused.ids = ids; broadcast(); showPause(); }
      return;
    }
    if (gone.length) { pauseGame(gone); return; }
    if (T.ph === 'intro') {
      var left = T.introEnd - t, ir = left > 6900 ? null : left > 5800 ? 3 : left > 4700 ? 2 : left > 3600 ? 1 : 0;
      if (ir !== null && ir !== T.cb) { T.cb = ir; sfx(ir ? 'beep' : 'go'); if (ir) updateIntro(ir); }
      if (ir === 0) { nextQuestion(); curtainOpen(); return; }
    }
    if (T.ph === 'q') {
      var def = T.def;
      if (def.own) { def.tick(t); if (T.ph !== 'q') return; }
      else if (def.kind === 'txt') {
        if (def.allDone()) { if (!T.allAt) T.allAt = t; if (t - T.allAt > 900) return reveal(); }
        else if (t >= T.clueEnd) {
          if (T.k < 5) { T.k++; T.cs = 0; T.clueEnd = t + T.gap; T.qEnd = T.clueEnd; T.T = T.gap; plist().forEach(function (p) { p.lockK = null; }); T.qmsg.k = T.k; broadcast(); renderQ(); sfx('tick'); }
          else return reveal();
        }
      } else {
        var o = online(), done = o.length > 0 && o.every(function (p) { return p.ans; });
        if (done) { if (!T.allAt) T.allAt = t; if (t - T.allAt > 900) return reveal(); } else T.allAt = 0;
        if (t >= T.qEnd) return reveal();
      }
      var rs = Math.ceil((T.qEnd - t) / 1000);
      if (!def.quiet && rs >= 1 && rs <= 5 && rs !== T.cs && T.ph === 'q') {
        T.cs = rs; sfx(rs <= 3 ? 'beep2' : 'tick');
        if (rs === 5 && def.kind !== 'txt') music('play', T.qi / Math.max(1, T.n - 1) * 0.8 + 0.1, 1);
      }
      updateTimer(); updateCount();
      if (def.live && T.ph === 'q') def.live(t);
    }
    if (changed) { if (T.ph === 'lobby') renderLobby(); else updateCount(); }
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Affichage
  // ---------------------------------------------------------------------------------------------------------------
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'telCss';
    s.textContent = [
      '#telRoot{position:fixed;inset:0;z-index:9000;color:#fff;font-family:Inter,system-ui,sans-serif;background:radial-gradient(circle at 18% 8%,#2b3fb8,#101a63 58%,#0a1040);overflow:hidden;display:flex;flex-direction:column;container-type:size;user-select:none}',
      '#telRoot *{box-sizing:border-box}',
      '.tv-top{display:flex;align-items:center;justify-content:space-between;padding:1.6cqh 2.6cqw;gap:2cqw;flex:none}',
      '.tv-brand{font:900 clamp(20px,2.6cqw,44px) Montserrat,Inter,sans-serif}.tv-brand span{color:#ffd23f}',
      '.tv-tag{display:flex;align-items:center;gap:1cqw;font:800 clamp(14px,1.7cqw,28px) Montserrat,Inter,sans-serif}',
      '.tv-tag b{background:rgba(255,255,255,.16);padding:.5cqh 1.4cqw;border-radius:99px}',
      '.tv-x{border:2px solid rgba(255,255,255,.35);background:transparent;color:#fff;border-radius:12px;padding:.8cqh 1.4cqw;font:700 clamp(13px,1.4cqw,22px) Inter,sans-serif;cursor:pointer}',
      '.tv-main{flex:1;min-height:0;position:relative;padding:0 2.6cqw;display:flex;flex-direction:column}',
      '.tv-bot{display:flex;align-items:center;justify-content:space-between;gap:2cqw;padding:1.6cqh 2.6cqw 2.2cqh;flex:none;min-height:11cqh}',
      '.tv-btn{border:0;border-radius:99px;background:#ffd23f;color:#14204d;font:900 clamp(18px,2.4cqw,40px) Montserrat,Inter,sans-serif;padding:1.4cqh 3cqw;box-shadow:0 .8cqh 0 #b8901a;cursor:pointer}',
      '.tv-btn:active{transform:translateY(.5cqh);box-shadow:0 .2cqh 0 #b8901a}.tv-btn[disabled]{opacity:.4}',
      '.tv-chip.nope{opacity:.28;pointer-events:none}',
      '.tv-btn.ghost{background:transparent;color:#fff;border:3px solid rgba(255,255,255,.45);box-shadow:none}',
      ':root #telRoot .tv-btn.ghost{background:transparent;color:#fff;border:3px solid rgba(255,255,255,.45);box-shadow:none}',
      '.tv-info{font:700 clamp(14px,1.8cqw,30px) Inter,sans-serif;color:#c4d0ff}',
      '.tv-lobby{--u:min(1cqw,1.62cqh);display:grid;grid-template-columns:calc(var(--u)*30) 1fr;gap:calc(var(--u)*3);flex:1;min-height:0;align-items:start;padding-top:1cqh}',
      '.tv-qr{background:#fff;border-radius:calc(var(--u,1cqw)*2.2);padding:calc(var(--u,1cqw)*1.6);box-shadow:0 1cqh 0 rgba(0,0,0,.3)}.tv-qr svg{display:block;width:100%;height:auto}',
      '.tv-code{text-align:center;margin-top:1.6cqh}.tv-code small{display:block;font:700 clamp(12px,calc(var(--u,1cqw)*1.35),22px) Inter,sans-serif;color:#b9c6ff}.tv-code b{display:block;font:900 clamp(36px,calc(var(--u,1cqw)*6),108px) Montserrat,Inter,sans-serif;letter-spacing:.5cqw;color:#ffd23f;line-height:1.1}',
      '.tv-who h2{font:800 clamp(18px,2.2cqw,38px) Montserrat,Inter,sans-serif;color:#b9c6ff;margin-bottom:2cqh}.tv-who h2 b{color:#fff;font-size:1.25em}',
      '.tv-pl{display:flex;flex-wrap:wrap;gap:1.2cqh 1cqw;align-content:flex-start;max-height:62cqh;overflow:hidden}',
      '.tv-p{display:flex;align-items:center;gap:.8cqw;background:rgba(255,255,255,.12);border:3px solid rgba(255,255,255,.22);border-radius:99px;padding:.5cqh 1.8cqw .5cqh .6cqw;font:800 clamp(14px,1.9cqw,32px) Montserrat,Inter,sans-serif;cursor:pointer;max-width:100%}',
      '.tv-p svg{width:3.4cqw;height:3.4cqw;min-width:30px;min-height:30px;flex:none}.tv-p.off{opacity:.45}.tv-p span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.tv-p.new{background:#fff;color:#14204d;border-color:#ffd23f;animation:tvPop .5s ease-out}',
      '@keyframes tvPop{0%{transform:scale(.5);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}',
      '.tv-empty{font:700 clamp(16px,2cqw,32px) Inter,sans-serif;color:#8ea0e0}',
      '.tv-toasts{position:absolute;left:36.5cqw;bottom:2cqh;z-index:5;display:flex;flex-direction:column;gap:1cqh;pointer-events:none}',
      '.tv-toast{display:flex;align-items:center;gap:1.2cqw;background:#0a1040;border:3px solid #ffd23f;border-radius:2cqw;padding:1cqh 2cqw 1cqh 1.2cqw;font:800 clamp(16px,2.2cqw,38px) Montserrat,Inter,sans-serif;animation:tvToast 4s ease-out both}',
      '.tv-toast b{color:#ffd23f}.tv-toast svg{width:4cqw;height:4cqw;min-width:34px}',
      '@keyframes tvToast{0%{opacity:0;transform:translateY(2cqh)}8%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}',
      '.tv-setup{flex:1;min-height:0;display:grid;grid-template-columns:30cqw 1fr;gap:3cqw;padding-top:1cqh;overflow:hidden}',
      '.tv-sh{display:flex;flex-direction:column;gap:1.6cqh}.tv-th{width:100%;border-radius:1.6cqw;aspect-ratio:16/9;overflow:hidden;box-shadow:0 .9cqh 0 rgba(0,0,0,.3)}.tv-th svg{width:100%;height:100%;display:block}.tv-sh img{width:100%;border-radius:1.6cqw;aspect-ratio:16/9;object-fit:cover;box-shadow:0 .9cqh 0 rgba(0,0,0,.3)}',
      '.tv-sh h2{font:900 clamp(24px,3.4cqw,58px) Montserrat,Inter,sans-serif;line-height:1.05}.tv-sh p{font:700 clamp(14px,1.7cqw,28px) Inter,sans-serif;color:#c4d0ff;margin-top:.8cqh}',
      '.tv-opts{display:flex;flex-direction:column;gap:2.2cqh;overflow:hidden;padding-right:.6cqw;min-height:0}',
      '.tv-opt .spot-row{margin:.4cqh 0}.tv-opt .spot-b{min-height:0;padding:.7cqh 1.6cqw;font-size:clamp(12px,1.4cqw,24px)}.tv-opt .spot-g4{grid-template-columns:repeat(6,minmax(0,1fr));gap:.9cqh .8cqw;margin:.6cqh 0}.tv-opt .spot-t{height:auto;min-height:0;padding:1cqh .4cqw;gap:.3cqh;font-size:clamp(10px,1.15cqw,20px);border-radius:1.2cqh}.tv-opt .spot-t svg{width:2.2cqw;height:2.2cqw;min-width:18px;min-height:18px}.tv-opt .spot-t .ck{width:1.5cqw;height:1.5cqw;min-width:14px;min-height:14px;top:.4cqh;right:.4cqw}.tv-opt .spot-g7{gap:.8cqw;margin:.6cqh 0}.tv-opt .spot-d{height:auto;padding:.6cqh .2cqw}.tv-opt .spot-d b{font-size:clamp(14px,2cqw,34px)}.tv-opt .spot-d.l4 b{font-size:clamp(12px,1.7cqw,28px)}.tv-opt .spot-d span:not(.ck){font-size:clamp(9px,.95cqw,16px);margin-top:.2cqh}',
      '.tv-ol{font:800 clamp(13px,1.5cqw,25px) Montserrat,Inter,sans-serif;color:#b9c6ff;margin-bottom:.9cqh}',
      '.tv-chips{display:flex;flex-wrap:wrap;gap:1cqh 1cqw;padding:5px}',
      '.tv-chip{border:3px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;border-radius:99px;padding:.9cqh 2cqw;font:800 clamp(15px,2cqw,34px) Montserrat,Inter,sans-serif;cursor:pointer}',
      '.tv-chip.on{background:#ffd23f;border-color:#ffd23f;color:#14204d}',
      '.tv-cr{position:absolute;inset:0;z-index:50;pointer-events:none;overflow:hidden}.tv-cr i{position:absolute;top:0;bottom:0;width:50%;background:repeating-linear-gradient(90deg,#c9364a 0 4%,#a82a3d 4% 8%);transition:transform .9s ease-in-out}.tv-cr i:first-child{left:0}.tv-cr i:last-child{right:0}.tv-cr.go i:first-child{transform:translateX(-100%)}.tv-cr.go i:last-child{transform:translateX(100%)}',
      '.tv-stp{display:flex;gap:1.4cqw;align-items:flex-start}.tv-sn{flex:none;width:3cqw;height:3cqw;border-radius:50%;background:#ffd23f;color:#14204d;font:900 1.9cqw Montserrat,Inter,sans-serif;display:flex;align-items:center;justify-content:center;margin-top:.2cqh}.tv-sn.ok{background:#3ecf8e}.tv-sn.no{background:#3a4cc0;color:#cfd6ff;font-size:1.5cqw}.tv-sb{flex:1;min-width:0}.tv-gl{font:800 1.15cqw Montserrat,Inter,sans-serif;color:#8fa0ff;letter-spacing:.06em;margin:.6cqh 0 0 .4cqw}#telRoot .tv-btn.off{background:#2a3a9a;color:#7f8fe0;box-shadow:none}',
      '.tv-dzw{position:static;align-self:center;margin-top:.4cqh;max-width:60cqw;text-align:center;box-shadow:0 .5cqh 0 #0003;background:#ffd23f;color:#14204d;border-radius:14px;padding:1.1cqh 1.6cqw;font:800 clamp(13px,1.6cqw,26px) Montserrat,Inter,sans-serif;display:none}',
      '.rg-card{align-self:start;border-radius:2.3cqw;padding:1.5cqw;box-shadow:0 .9cqh 0 rgba(0,0,0,.28);display:flex;flex-direction:column;gap:1.4cqh}.rg-card .tv-th,.rg-card img{box-shadow:none;border-radius:1.2cqw}',
      '.rg-card h2{font:900 clamp(22px,3cqw,52px) Montserrat,Inter,sans-serif;line-height:1.05}.rg-card p{font:700 clamp(13px,1.5cqw,26px) Inter,sans-serif;color:rgba(255,255,255,.82)}',
      '.rg-panel{gap:1.8cqh}.rg-row{display:flex;align-items:center;gap:1.6cqw;flex:none}.rg-row.top{align-items:flex-start}.rg-row.grow{flex:1;min-height:0}',
      '.rg-lab{flex:none;width:11cqw;font:800 clamp(13px,1.5cqw,25px) Montserrat,Inter,sans-serif;color:#b9c6ff;line-height:1.15}',
      '.rg-seg{display:flex;flex-wrap:wrap;gap:.9cqh .8cqw}:root #telRoot .rg-pill{border:0;border-radius:99px;background:rgba(255,255,255,.13);color:#fff;font:900 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif;padding:1cqh 1.9cqw;cursor:pointer}:root #telRoot .rg-pill.on{background:#ffd23f;color:#14204d}',
      '.rg-slw{flex:1;min-width:0;padding:0 2.2cqw}.rg-sl{position:relative;height:1.3cqw;margin-top:5.4cqh;touch-action:none;cursor:pointer}',
      '.rg-tr{position:absolute;inset:0;border-radius:99px;background:rgba(255,255,255,.18)}.rg-sl.dif .rg-tr{background:linear-gradient(90deg,#22a861,#e5a300 55%,#e8505b)}',
      '.rg-f{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:#ffd23f}.rg-sl.dif .rg-f{display:none}',
      '.rg-st{position:absolute;top:50%;width:.9cqw;height:.9cqw;border-radius:50%;background:rgba(255,255,255,.5);transform:translate(-50%,-50%)}.rg-st.on{background:rgba(20,32,77,.35)}',
      '.rg-k{position:absolute;top:50%;width:3.2cqw;height:3.2cqw;border-radius:50%;background:#fff;transform:translate(-50%,-50%);box-shadow:0 .5cqh 0 rgba(0,0,0,.25)}',
      '.rg-b{position:absolute;bottom:3.6cqh;transform:translateX(-50%);background:#ffd23f;color:#14204d;border-radius:1.2cqh;padding:.4cqh 1.2cqw;font:900 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif;white-space:nowrap}',
      '.rg-sl.offk .rg-k,.rg-sl.offk .rg-b,.rg-sl.offk .rg-f{display:none}',
      '.rg-tk{position:relative;height:2.6cqh;margin-top:1.8cqh}.rg-tk span{position:absolute;transform:translateX(-50%);font:800 clamp(11px,1.25cqw,22px) Montserrat,Inter,sans-serif;color:#b9c6ff;white-space:nowrap}',
      '.rg-th{flex:1;display:grid;grid-template-columns:repeat(4,1fr);gap:1.2cqh .9cqw}',
      ':root #telRoot .rg-tile{border:0;border-radius:1.6cqw;min-height:8.2cqh;padding:0 .8cqw;color:#fff;font:900 clamp(13px,1.6cqw,27px) Montserrat,Inter,sans-serif;box-shadow:0 .6cqh 0 rgba(0,0,0,.22);opacity:.72;cursor:pointer;line-height:1.1}:root #telRoot .rg-tile.on{opacity:1;outline:.45cqw solid #fff}',
      ':root #telRoot .rg-pickb{display:flex;align-items:center;gap:1.2cqw;border:0;border-radius:99px;background:rgba(255,255,255,.14);color:#fff;font:900 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif;padding:1.1cqh 2cqw;cursor:pointer}.rg-pickb i{font-style:normal;color:#ffd23f}',
      '.rg-sum{display:flex;gap:1cqw;margin-top:auto;flex:none}.rg-ch{background:rgba(255,255,255,.14);border-radius:1.5cqh;padding:1cqh 1.6cqw;font:800 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif}.rg-ch b{color:#ffd23f}',
      '.rg-act{display:flex;gap:1.2cqw;align-items:center}.rg-area{flex:1;min-width:0}',
      '.rg-modal{position:absolute;inset:0;z-index:95;background:rgba(6,10,40,.78);display:grid;place-items:center}',
      '.rg-mbox{background:#1d2c8c;border-radius:2.4cqw;padding:2.4cqh 2.4cqw;max-width:86cqw;max-height:90cqh;display:flex;flex-direction:column;gap:1.6cqh;box-shadow:0 1cqh 0 rgba(0,0,0,.3);overflow:hidden}.rg-mbox h3{font:900 clamp(18px,2.4cqw,40px) Montserrat,Inter,sans-serif}',
      '.rg-mgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:1.1cqh .8cqw}:root #telRoot .rg-mgrid .rg-tile{opacity:.85}:root #telRoot .rg-mgrid .rg-tile.on{opacity:1}.rg-mst{overflow:hidden}.rg-mok{display:flex;justify-content:flex-end}',
      '#telRoot .tv-chip{box-shadow:none;border:3px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff}#telRoot .tv-chip.on{background:#ffd23f;border-color:#fff;color:#14204d;box-shadow:0 0 0 4px rgba(255,210,63,.35)}',
      '.tv-sel{width:100%;max-width:40cqw;background:#fff;color:#14204d;border:0;border-radius:1.4cqw;padding:1.2cqh 1.4cqw;font:800 clamp(15px,2cqw,34px) Montserrat,Inter,sans-serif}',
      // menu
      '.tv-menu{flex:1;min-height:0;overflow:hidden;padding:1cqh 0 2cqh}.tv-menu h2{font:900 clamp(22px,3cqw,50px) Montserrat,Inter,sans-serif;margin-bottom:2cqh}',
      '.tv-tile.par{grid-column:1/-1;background:linear-gradient(115deg,#ff7a45,#d12f7a 55%,#5b3cc4);flex-direction:row;align-items:center}.tv-tile.par .tb{display:flex;align-items:center;gap:2cqw;padding:2cqh 2.4cqw;width:100%}.tv-tile.par svg{width:6cqw;height:6cqw;flex:none;fill:none;stroke:#fff;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.tv-tile.par b{font-size:clamp(20px,3cqw,50px)}.tv-tile.par span span{display:block;font-size:clamp(13px,1.6cqw,26px)}',
      '.tv-sh.par{background:linear-gradient(115deg,#ff7a45,#d12f7a 55%,#5b3cc4);border-radius:1.6cqw;padding:2cqh 1.4cqw;box-shadow:0 .9cqh 0 rgba(0,0,0,.3)}.tv-sh.par svg{width:9cqw;height:9cqw;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;margin:3cqh auto 1cqh;display:block}',
      '.tv-say{flex:1;max-width:62cqw;background:#ffd23f;color:#14204d;border-radius:2cqw;padding:1.2cqh 2cqw;font:800 clamp(15px,2cqw,34px) Montserrat,Inter,sans-serif;animation:tvSay .5s cubic-bezier(.2,1.4,.4,1) both;position:relative}.tv-say.big{flex:none;margin:1cqh 0;font-size:clamp(17px,2.4cqw,40px);text-align:center}@keyframes tvSay{from{transform:translateY(2cqh) scale(.9);opacity:0}to{transform:none;opacity:1}}',
      '.tv-cd{font:900 clamp(60px,14cqw,240px) Montserrat,Inter,sans-serif;color:#ffd23f;line-height:1;min-height:1em;margin-top:2cqh}.tv-cd.pop{animation:tvCd .9s ease-out both}@keyframes tvCd{from{transform:scale(1.7);opacity:0}25%{opacity:1}to{transform:scale(1)}}.tv-intro p.mn{font-weight:900;color:#ffd23f;letter-spacing:.08em;text-transform:uppercase}',
      '.tv-pq{display:flex;align-items:center;gap:2.4cqw;text-align:left}.tv-pq .tv-qr{width:15cqw;flex:none;padding:1cqw;border-radius:1.4cqw}.tv-pq .tv-code{align-items:flex-start;text-align:left}',
      '.tv-join{z-index:99!important;background:#0a0f33!important}.tv-pause{position:absolute;inset:0;z-index:30;background:rgba(6,10,40,.95);display:flex;align-items:center;justify-content:center;animation:tvSay .35s both}.tv-pbox{text-align:center;display:flex;flex-direction:column;align-items:center;gap:2.4cqh;max-width:70cqw}.tv-pbox h2{font:900 clamp(40px,7cqw,120px) Montserrat,Inter,sans-serif;color:#ffd23f}.tv-pw{display:flex;flex-wrap:wrap;gap:2cqw;justify-content:center}.tv-pw div{display:flex;flex-direction:column;align-items:center;gap:.6cqh;opacity:.85;font:800 clamp(16px,2.2cqw,36px) Montserrat,Inter,sans-serif}.tv-pbox p{font:700 clamp(16px,2cqw,34px) Inter,sans-serif;color:#c4d0ff}',
      '.tv-menu h2{font-size:clamp(18px,2.2cqw,38px);margin-bottom:1.2cqh}.tv-cats{display:flex;flex-wrap:nowrap;gap:.9cqw;margin:0 0 1.8cqh}.tv-cats .tv-chip{padding:.6cqh 1.25cqw;font-size:clamp(11px,1.35cqw,24px);white-space:nowrap}.tv-tile.par .tb{padding:1.2cqh 2.4cqw!important}.tv-cats .tv-chip.on{background:var(--c,#ffd23f);border-color:var(--c,#ffd23f);color:#14204d}',
      '.tv-cat{display:flex;align-items:center;gap:1cqw;margin:2.6cqh 0 1.2cqh;font:900 clamp(16px,2cqw,34px) Montserrat,Inter,sans-serif}.tv-cat:before{content:"";width:1.2cqw;height:1.2cqw;border-radius:50%;background:var(--c,#6b7bd6)}',
      '.tv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(19cqw,1fr));gap:1.6cqw}',
      '.tv-tile{border:0;border-radius:1.6cqw;background:var(--gc,#3a4694);color:#fff;text-align:left;overflow:hidden;cursor:pointer;box-shadow:0 .9cqh 0 rgba(0,0,0,.3);padding:0;display:flex;flex-direction:column}',
      '.tv-tile img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0b1020}.tv-tile .tb{padding:1.2cqh 1.2cqw 1.4cqh;display:block}',
      '.tv-tile b{display:block;font:900 clamp(15px,1.8cqw,30px) Montserrat,Inter,sans-serif}.tv-tile span{font:700 clamp(11px,1.2cqw,20px) Inter,sans-serif;opacity:.85}',
      '.tv-tile.soon{opacity:.38;filter:grayscale(.6);box-shadow:none}.tv-tile:not(.soon):hover{transform:translateY(-.5cqh)}',
      '.tv-area{width:100%;max-width:62cqw;background:#fff;color:#14204d;border:0;border-radius:1.4cqw;padding:1.4cqh 1.4cqw;font:700 clamp(14px,1.7cqw,28px)/1.35 Inter,sans-serif;resize:none;user-select:text}.tv-ainfo{font:700 clamp(13px,1.5cqw,24px) Inter,sans-serif;color:#7ee2a8;margin-top:.8cqh}',
      '.tv-stage{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;text-align:center}',
      '.tv-chs.many{grid-template-columns:1fr 1fr 1fr}.tv-chs.many .tv-ch{font-size:clamp(14px,2.2cqw,40px)}.tv-img{display:block;max-height:26cqh;margin:0 auto 1cqh;border-radius:1cqw}',
      '.tv-cl2{flex:none}.tv-cl2 div{flex:none;font-size:clamp(14px,1.9cqw,34px)}',
      '.tv-big{font:900 clamp(40px,9cqw,170px) Montserrat,Inter,sans-serif;line-height:1.05}.tv-mid{font:800 clamp(18px,2.8cqw,50px) Montserrat,Inter,sans-serif;color:#c4d0ff}',
      '.tv-pad{display:flex;gap:2cqw}.tv-pad i{width:14cqh;height:14cqh;border-radius:2cqw;opacity:.42;transition:opacity .12s,transform .12s}.tv-pad i.on{opacity:1;transform:scale(1.12);box-shadow:0 0 4cqw currentColor}',
      '.tv-lamps{display:flex;gap:2cqw}.tv-lamps i{width:11cqh;height:11cqh;border-radius:50%;background:#2a0f14;border:.8cqh solid #111}.tv-lamps i.on{background:#ff2d3a;box-shadow:0 0 4cqw #ff2d3a}.tv-lamps.go i{background:#22d65a;box-shadow:0 0 4cqw #22d65a}',
      '.tv-letters{display:flex;flex-wrap:wrap;gap:1.2cqw;justify-content:center}.tv-letters i{font-style:normal;width:5.6cqw;min-width:34px;height:7.4cqw;min-height:46px;border-radius:1cqw;background:#fff;color:#14204d;font:900 clamp(24px,4cqw,70px) Montserrat,Inter,sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 .6cqh 0 rgba(0,0,0,.28)}.tv-letters i.h{background:rgba(255,255,255,.14);color:transparent;box-shadow:none}',
      '.tv-emoji{font-size:clamp(90px,26cqh,380px);line-height:1;transition:filter .3s linear}',
      '.tv-bar{width:62cqw;height:3cqh;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden}.tv-bar i{display:block;height:100%;background:#ffd23f}',
      '.tv-sus{display:flex;flex-wrap:wrap;gap:1.4cqw;justify-content:center}.tv-sus span{background:rgba(255,255,255,.14);border-radius:1.6cqw;padding:1cqh 1.6cqw;font:800 clamp(14px,2cqw,34px) Montserrat,Inter,sans-serif}',
      // question
      '.tv-q{flex:1;min-height:0;display:flex;flex-direction:column;gap:1.8cqh;padding-top:.6cqh}',
      '.tv-meta{display:flex;align-items:center;justify-content:space-between;font:800 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif}.tv-meta span{background:rgba(255,255,255,.16);padding:.5cqh 1.5cqw;border-radius:99px}',
      '.tv-qbox{background:#fff;color:#14204d;border-radius:2cqw;padding:2.4cqh 2.6cqw;text-align:center;font:800 clamp(22px,3.5cqw,64px)/1.2 Montserrat,Inter,sans-serif;box-shadow:0 .9cqh 0 rgba(0,0,0,.28);text-wrap:balance}',
      '.tv-tb{height:1.6cqh;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden;flex:none}.tv-tb i{display:block;height:100%;width:100%;background:#ffd23f;transform-origin:left}',
      '.tv-chs{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:1.6cqw;align-content:stretch}.tv-chs.two{grid-template-columns:1fr}',
      '.tv-ch{border-radius:1.8cqw;display:flex;align-items:center;gap:1.6cqw;padding:1cqh 2cqw;font:900 clamp(18px,2.9cqw,52px)/1.1 Montserrat,Inter,sans-serif;box-shadow:0 .8cqh 0 rgba(0,0,0,.28);position:relative;text-align:left;min-height:0}',
      '.tv-ch svg{width:4cqw;height:4cqw;min-width:30px;fill:#fff;flex:none}.tv-ch.dim{opacity:.28}.tv-ch.cor{outline:.7cqw solid #fff;box-shadow:0 0 0 .7cqw rgba(255,255,255,.3),0 .8cqh 0 rgba(0,0,0,.28)}',
      '.tv-ch em{margin-left:auto;font-style:normal;background:rgba(0,0,0,.28);border-radius:99px;padding:.3cqh 1.2cqw;font-size:.7em}',
      '.k0{background:#e8505b}.k1{background:#3b82f6}.k2{background:#e5a300;color:#3a2600}.k2 svg{fill:#3a2600}.k3{background:#22a861}',
      '.tv-rv{flex:1;min-height:0;display:grid;grid-template-columns:1.25fr 1fr;gap:2.4cqw}.tv-rv .tv-chs{grid-template-columns:1fr;grid-auto-rows:1fr}.tv-rv .tv-ch{font-size:clamp(15px,2.2cqw,40px)}',
      '.tv-board{background:rgba(0,0,0,.22);border-radius:2cqw;padding:2cqh 1.6cqw;display:flex;flex-direction:column;gap:1.1cqh;min-height:0;overflow:hidden}',
      '.tv-board h3{font:800 clamp(14px,1.7cqw,28px) Montserrat,Inter,sans-serif;color:#b9c6ff;letter-spacing:.08em;text-transform:uppercase}',
      '.tv-row{display:flex;align-items:center;gap:1cqw;background:rgba(255,255,255,.1);border-radius:99px;padding:.5cqh 1.6cqw .5cqh .6cqw;font:800 clamp(14px,2cqw,34px) Montserrat,Inter,sans-serif}',
      '.tv-row i{font-style:normal;width:2.2cqw;min-width:22px;text-align:center;color:#ffd23f}.tv-row svg{width:3.4cqw;height:3.4cqw;min-width:28px;flex:none}.tv-row span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.tv-row b{color:#ffd23f}.tv-row small{font:800 .65em Inter,sans-serif;color:#7ee2a8;margin-right:.6cqw}.tv-row.me1{background:rgba(255,210,63,.25)}',
      '.tv-ans{text-align:center;font:900 clamp(26px,5cqw,92px) Montserrat,Inter,sans-serif;color:#ffd23f;line-height:1.1;text-wrap:balance}.tv-ans small{display:block;font:700 clamp(13px,1.6cqw,26px) Inter,sans-serif;color:#c4d0ff;margin-top:.6cqh}',
      // indices
      '.tv-cl{display:flex;flex-direction:column;gap:1.2cqh;flex:1;min-height:0}.tv-cl div{background:#fff;color:#14204d;border-radius:1.6cqw;padding:1.1cqh 2cqw;font:800 clamp(16px,2.4cqw,44px)/1.2 Montserrat,Inter,sans-serif;display:flex;gap:1.4cqw;align-items:center;flex:1;min-height:0;animation:tvPop .45s ease-out}',
      '.tv-cl div b{flex:none;width:3.4cqw;height:3.4cqw;min-width:30px;min-height:30px;border-radius:50%;background:#223aa8;color:#fff;display:flex;align-items:center;justify-content:center;font-size:.8em}',
      '.tv-cl div i{margin-left:auto;font-style:normal;color:#e8780a;font-size:.8em;white-space:nowrap}',
      '.tv-cl div.no{background:rgba(255,255,255,.1);color:#8ea0e0;border:3px dashed rgba(255,255,255,.28);animation:none}.tv-cl div.no b{background:rgba(255,255,255,.2)}',
      '.tv-found{display:flex;flex-wrap:wrap;gap:1cqh 1cqw;min-height:5cqh}.tv-found .tv-p{padding-right:1.4cqw}.tv-found .tv-p b{color:#e8780a;margin-left:.4cqw}',
      // bilan de séance
      '.bl{--u:min(1cqw,1.75cqh);flex:1;min-height:0;display:flex;flex-direction:column;gap:calc(var(--u)*1.2)}',
      '.bl-h{display:flex;align-items:baseline;justify-content:space-between}.bl-h h2{font:900 calc(var(--u)*3.4) Montserrat,Inter,sans-serif}',
      '.bl-c{display:flex;gap:var(--u)}.bl-c span{background:#1b2a7a;border:calc(var(--u)*.2) solid #3a4cc0;border-radius:99px;padding:calc(var(--u)*.5) calc(var(--u)*1.6);font:800 calc(var(--u)*1.5) Inter,sans-serif;color:#dfe5ff}.bl-c b{color:#ffd23f;font-size:calc(var(--u)*1.7);margin-right:calc(var(--u)*.5)}',
      '.bl-cols{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*2.2)}.bl-cols.one{grid-template-columns:1fr}',
      '.bl-box{background:#14204d;border:calc(var(--u)*.2) solid #3a4cc0;border-radius:calc(var(--u)*2);padding:calc(var(--u)*1.1) calc(var(--u)*2) calc(var(--u)*.5);display:flex;flex-direction:column;min-height:0}',
      '.bl-box h3{margin:0 0 calc(var(--u)*.5);font:800 calc(var(--u)*1.4) Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9fb0ff}',
      '.bl-rows{flex:1;min-height:0;display:flex;flex-direction:column}',
      '.bl-r{flex:1;min-height:0;display:flex;align-items:center;gap:calc(var(--u)*1.3);border-top:calc(var(--u)*.15) solid #26357f}.bl-r:first-child{border-top:0}',
      '.bl-r>i{width:calc(var(--u)*2.4);font:900 calc(var(--u)*2) Montserrat,sans-serif;font-style:normal;color:#ffd23f;text-align:center}',
      '.bl-r svg,.bl-r img,.bl-z svg,.bl-z img{max-height:100%;height:auto;width:auto;max-width:calc(var(--u)*4.4);flex:none}',
      '.bl-r>span{flex:1;font:800 calc(var(--u)*2) Montserrat,Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.bl-r>em{font:700 calc(var(--u)*1.4) Inter,sans-serif;font-style:normal;color:#9fb0ff}',
      '.bl-r>b{min-width:calc(var(--u)*7);text-align:right;font:900 calc(var(--u)*2.2) Montserrat,sans-serif}.bl-r small,.bl-z b small{font:700 calc(var(--u)*1.2) Inter,sans-serif;color:#9fb0ff;margin-left:calc(var(--u)*.3)}',
      '.bl-more{font:700 calc(var(--u)*1.3) Inter,sans-serif;color:#9fb0ff;text-align:center;padding:calc(var(--u)*.3)}',
      '.bl-px{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:calc(var(--u)*1.4);min-height:0}.bl-px.n1,.bl-px.n2{grid-template-rows:1fr}',
      '.bl-z{background:#14204d;border:calc(var(--u)*.2) solid #3a4cc0;border-radius:calc(var(--u)*2);padding:calc(var(--u)*.7);min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:calc(var(--u)*.3);overflow:hidden}',
      '.bl-z>small{font:800 calc(var(--u)*1.2) Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#ffd23f}',
      '.bl-z>span{font:900 calc(var(--u)*1.9) Montserrat,Inter,sans-serif}.bl-z>b{font:900 calc(var(--u)*2.2) Montserrat,sans-serif}',
      '.bl-g{display:flex;gap:var(--u);align-items:center;flex-wrap:nowrap;overflow:hidden;font:700 calc(var(--u)*1.4) Inter,sans-serif;color:#aab6ff;white-space:nowrap}',
      '.bl-g span{background:#101a63;border-radius:var(--u);padding:calc(var(--u)*.5) calc(var(--u)*1.2);color:#dfe5ff}.bl-g i{font-style:normal;color:#ffd23f;margin-left:calc(var(--u)*.5)}',
      // podium
      '.tv-end{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:1cqh}.tv-end h2{font:900 clamp(28px,4.4cqw,76px) Montserrat,Inter,sans-serif}',
      '.tv-pod{display:flex;align-items:flex-end;justify-content:center;gap:2cqw;flex:1;min-height:0;width:100%;padding-top:1cqh}',
      '.tv-pc{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;width:22cqw;animation:tvPop .7s ease-out both}',
      '.tv-pc .nm{font:900 clamp(16px,2.6cqw,46px) Montserrat,Inter,sans-serif;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:.6cqh}',
      '.tv-pc .pt{font:800 clamp(13px,1.8cqw,30px) Inter,sans-serif;color:#ffd23f;margin-bottom:.8cqh}',
      '.tv-pc .col{width:100%;border-radius:1.4cqw 1.4cqw 0 0;display:flex;align-items:flex-start;justify-content:center;font:900 clamp(30px,5cqw,90px) Montserrat,Inter,sans-serif;color:#14204d;padding-top:1cqh}',
      '.tv-rest{margin-top:1.4cqh;display:flex;flex-wrap:wrap;gap:1cqh 1cqw;justify-content:center;max-height:15cqh;overflow:hidden;flex:none}.tv-rest .tv-p{cursor:default;font-size:clamp(12px,1.5cqw,24px)}',
      '.tv-intro{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqh;text-align:center}.tv-intro h1{font:900 clamp(34px,7cqw,120px) Montserrat,Inter,sans-serif;animation:tvPop .6s ease-out}.tv-intro p{font:700 clamp(18px,2.4cqw,40px) Inter,sans-serif;color:#c4d0ff}',
      '.tv-conf{position:absolute;inset:0;pointer-events:none;overflow:hidden}.tv-conf i{position:absolute;top:-4cqh;width:1cqw;height:1.6cqw;opacity:.9;animation:tvFall linear infinite}',
      '@keyframes tvFall{to{transform:translateY(112cqh) rotate(540deg)}}',
      '@media(prefers-reduced-motion:reduce){.tv-conf{display:none}.tv-toast,.tv-p.new,.tv-cl div,.tv-pc{animation:none!important}}'
    ].join('');
    document.head.appendChild(s);
  }

  var QRC = 0;
  function qrSvg(url) {
    try {
      var q = root.qrcode(0, 'M'); q.addData(url); q.make();
      var n = q.getModuleCount(), d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
      return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"><path d="' + d + '" fill="#111"/></svg>';
    } catch (e) { return '<div style="padding:3cqw;color:#222;font:800 3cqw Inter">QR indisponible</div>'; }
  }
  var shortUrl = function () { var u = TB.joinUrl(T.code).replace(/^https?:\/\//, '').replace(/\?.*$/, '').replace(/\.html$/, ''); return u; };

  function chrome(inner, bottom, topExtra) {
    el.innerHTML = '<div class="tv-top"><div class="tv-brand">Le Grand <span>Défi</span></div><div class="tv-tag">' + (topExtra || '') + '<b>Code ' + esc(T.code) + '</b>' + (/^(menu2|par2|end|bilan|mid)$/.test(T.ph) ? '<button class="tv-x" data-t="join" data-cnt="1">' + online().length + ' joueur' + (online().length > 1 ? 's' : '') + ' ＋</button>' : '<b data-cnt="1">' + online().length + ' joueur' + (online().length > 1 ? 's' : '') + '</b>') + (+T.g === 4 && T.ph === 'q' && !T.paused ? '<button class="tv-x" data-t="badx">🎵 Autre extrait</button>' : '') + (/^(intro|q|rev)$/.test(T.ph) ? '<button class="tv-x" data-t="pause">⏸ Pause</button>' + (T.par ? '<button class="tv-x" data-t="skipg">' + (T.askSkip ? 'Confirmer : passer' : '⏭ Passer le jeu') + '</button>' : '') : '') + '<button class="tv-x" data-t="quit">' + (/^(intro|q|rev|mid)$/.test(T.ph) ? (T.askQuit ? 'Confirmer : abandonner' : (T.par ? '✕ Abandonner le parcours' : '✕ Abandonner')) : (T.askQuit ? 'Confirmer : quitter' : '✕ Quitter')) + '</button></div></div>' +
      '<div class="tv-main">' + inner + '<div class="tv-toasts" id="tvToasts"></div></div><div class="tv-bot">' + bottom + '</div>';
  }
  function pill(p, cls) { return '<div class="tv-p ' + (cls || '') + (p.on ? '' : ' off') + '" data-t="kick" data-v="' + esc(p.pid) + '">' + mask(p.mk, 52) + '<span>' + esc(p.name) + '</span></div>'; }

  // tout doit tenir dans la fenêtre : si un bloc déborde, on le réduit juste ce qu'il faut
  function fit() {
    if (!el) return;
    var list = el.querySelectorAll('.tv-opts,.tv-menu');
    for (var i = 0; i < list.length; i++) {
      var b = list[i]; b.style.zoom = ''; var h = b.clientHeight, sh = b.scrollHeight;
      if (h > 0 && sh > h + 1) b.style.zoom = Math.max(0.4, h / sh * 0.985).toFixed(3);
    }
  }
  var fitT = 0;
  function fitSoon() { clearTimeout(fitT); fitT = setTimeout(fit, 40); }
  try { addEventListener('resize', fitSoon); } catch (e) { /* ignoré */ }
  function render() {
    if (!T) return;
    css();
    fitSoon();
    if (/^(intro|q|rev)$/.test(T.ph)) T.joinOpen = 0;
    if (T.paused) setTimeout(showPause, 0); else if (T.joinOpen) setTimeout(showJoin, 0);
    ({ lobby: renderLobby, menu: renderMenu, menu2: renderSetup, par2: renderParSetup, road: renderRoad, mid: renderMid, stars: renderStars, intro: renderIntro, q: renderQ, rev: renderRev, end: renderEnd, bilan: renderBilan }[T.ph] || (root.SALLE_PLAT && root.SALLE_PLAT.owns(T.ph) ? root.SALLE_PLAT.render : renderLobby))();
    fit();
  }
  function renderLobby() {
    var ps = plist(), n = online().length;
    var inner = '<div class="tv-lobby"><div><div class="tv-qr">' + qrSvg(TB.joinUrl(T.code)) + '</div><div class="tv-code"><small>ou va sur ' + esc(shortUrl()) + ' et tape le code</small><b>' + esc(T.code) + '</b></div></div>' +
      '<div class="tv-who"><h2>Scanne le QR code avec ton téléphone' + (ps.length ? ' · <b>' + n + ' joueur' + (n > 1 ? 's' : '') + '</b>' : '') + '</h2>' +
      (ps.length ? '<div class="tv-pl">' + ps.map(function (p) { return pill(p, T.fresh && T.fresh[p.pid] ? 'new' : ''); }).join('') + '</div>' : '<div class="tv-empty">En attente des premiers joueurs…</div>') + '</div></div>';
    chrome(inner, '<div class="tv-info">Touche un joueur pour le retirer</div><div style="display:flex;gap:1.6cqw">' + (T.sess && T.sess.games.length ? '<button class="tv-btn ghost" data-t="bilan">Bilan</button>' : '') + '<button class="tv-btn" data-t="menu"' + (n ? '' : ' disabled') + '>Choisir un jeu ▶</button></div>');
    T.fresh = {};
  }
  // ---- choix des jeux : carrousel, parcours et route (salle-choix.js) -------------------------------------------------
  function cxCats(ok) {
    var FM = (root.SALLE && root.SALLE.fams) || {}, meta = root.SALLE_META || [];
    return Object.keys(FM).map(function (k) {
      return { k: k, n: FM[k][0], c: FM[k][1], g: meta.filter(function (m) { return GAMES[m.num] && m.fam === k && (!ok || ok(m.num)); }).map(function (m) { return { id: m.num, n: m.titre }; }) };
    }).filter(function (c) { return c.g.length; });
  }
  function cxBase() { return { T: T, code: T.code, n: online().length, ask: T.askQuit }; }
  function cxTitle(n) { var m = (root.SALLE_META || []).filter(function (x) { return x.num === +n; })[0]; return m ? m.titre : (GAMES[n] ? GAMES[n].title : ''); }
  // un jeu n'est proposé que s'il convient au nombre de joueurs connectés (min et max)
  // nombre de joueurs voulu par jeu : [min, max] (min seul si pas de max) — s'ajoute à « min » / « max » écrits dans le jeu lui-même
  var PLAYERS = { 13: [2], 14: [2], 17: [2], 18: [3], 19: [2] };
  function lim(n) { var g = GAMES[n] || {}, p = PLAYERS[n] || []; return { min: g.min || p[0] || 0, max: g.max || p[1] || 0 }; }
  function fitsPlayers(n) { var c = online().length, l = lim(n); return !!GAMES[n] && !(l.min && c < l.min) && !(l.max && c > l.max); }
  function renderMenu() { menuSig = fitSig(); var o = cxBase(); o.cats = cxCats(fitsPlayers); root.GD_CHOIX.menu(el, o); }
  var menuSig = '';
  function fitSig() { return Object.keys(GAMES).filter(function (n) { return fitsPlayers(+n); }).join(); }
  // quand un joueur arrive ou part pendant le choix du jeu, la liste se met à jour toute seule (seulement si elle change)
  function menuSync() { if (T && T.ph === 'menu') { var sg = fitSig(); if (sg !== menuSig) { menuSig = sg; render(); } } }
  function parOk(n) { var g = GAMES[n]; return !g.noPar && fitsPlayers(n); }
  // environ 6 minutes par jeu ; les catégories choisies alternent
  function parDraw() {
    var c = T.parCfg, piles = U.shuffle(cxCats(parOk).filter(function (x) { return c.cats.indexOf(x.k) >= 0; }).map(function (x) { return U.shuffle(x.g.map(function (g) { return g.id; })); }));
    var want = Math.round(c.min / 6), out = [], i = 0;
    var total = piles.reduce(function (a, p) { return a + p.length; }, 0);
    if (!total) return [26];
    var base = piles.map(function (p) { return p.slice(); });
    while (out.length < want) {
      if (!piles.some(function (p) { return p.length; })) piles = base.map(function (p) { return U.shuffle(p.slice()); });
      var p = piles[i++ % piles.length]; if (p.length) out.push(p.pop());
    }
    return out;
  }
  function renderParSetup() {
    var o = cxBase(); o.cats = cxCats(parOk); o.on = T.parCfg.cats; o.min = T.parCfg.min; o.diff = T.parCfg.diff; o.list = T.parList; root.GD_CHOIX.config(el, o);
  }
  function renderRoad() {
    var o = cxBase(); o.done = T.par ? T.par.m + 1 : 0; o.list = T.par ? T.par.seq : T.parList; o.title = cxTitle;
    o.pawns = online().map(function (p) { return mask(p.mk, 90, 'joie'); }); o.tick = function () { sfx('next'); }; root.GD_CHOIX.road(el, o); }
  function renderMid() {
    var P = T.par, rk = ranked(), mr = plist().slice().sort(function (a, b) { return a.mrk - b.mrk; });
    var left = mr.slice(0, 6).map(function (p) { var g = p.score - p.mstart; return '<div class="tv-row"><i>' + p.mrk + '</i>' + mask(p.mk, 44, g > 0 ? 'joie' : 'triste') + '<span>' + esc(p.name) + '</span><b>' + (g < 0 ? '−' + Math.abs(g) : '+' + g) + '</b></div>'; }).join('');
    var inner = '<div class="tv-q"><div class="tv-meta"><span>Manche ' + (P.m + 1) + ' / ' + P.N + ' terminée</span></div><div class="tv-rv"><div class="tv-board"><h3>' + esc(GAMES[P.seq[P.m]].title) + ' · la manche</h3>' + left + '</div>' + boardHTML(false).replace('>Classement<', '>Classement général<') + '</div></div>';
    chrome(inner, sayHTML() + '<button class="tv-btn" data-t="next">Manche suivante ▶</button>');
  }
  function sayHTML() { return T.say ? '<div class="tv-say" key="' + Math.random().toString(36).slice(2, 6) + '">' + esc(T.say) + '</div>' : '<div class="tv-info"></div>'; }
  // rideau : 3, 2, 1 devant le rideau, puis il s'ouvre sur le jeu (T.cb = dernier chiffre affiché, 0 = ouvert)
  function updateIntro(n) { root.GD_CHOIX.introStep(el, n); }
  function renderIntro() {
    var m = (root.SALLE_META || []).filter(function (x) { return x.num === T.g; })[0], fam = m && root.SALLE && root.SALLE.fams && root.SALLE.fams[m.fam];
    root.GD_CHOIX.intro(el, { key: T.g + '-' + (T.par ? T.par.m : 'x'), num: T.g, title: cxTitle(T.g), col: fam ? fam[1] : '#3b82f6', ask: T.askQuit, askSkip: T.askSkip, par: !!T.par,
      step: T.cb, pawns: [] });
  }
  function timerHTML() { return '<div class="tv-tb"><i id="tvTb"></i></div>'; }
  function metaRow() { return '<div class="tv-meta"><span>' + (T.par ? 'Manche ' + (T.par.m + 1) + '/' + T.par.N + ' · ' : '') + esc(T.def.title) + '</span><span>' + (T.qmsg && T.qmsg.lab ? esc(T.qmsg.lab) : (T.def.kind === 'txt' ? 'Énigme ' : 'Question ') + (T.qi + 1) + ' / ' + T.n) + '</span><span id="tvCnt"' + (T.ph === 'q' ? '' : ' hidden') + '></span></div>'; }
  function renderQ() {
    var d = T.def, m = T.qmsg, inner, strip = d.strip ? d.strip() : '';
    var cv = d.qView ? d.qView(m) : null;
    if (cv != null) {
      inner = '<div class="tv-q">' + metaRow() + strip + '<div class="tv-stage" id="tvStage">' + cv + '</div>' + (d.noTimer ? '' : timerHTML()) + '</div>';
    } else if (d.kind === 'qcm') {
      inner = '<div class="tv-q">' + metaRow() + strip + (m.clues ? '<div class="tv-cl tv-cl2">' + m.clues.map(function (c, i) { return '<div><b>' + (i + 1) + '</b>' + esc(c) + '</div>'; }).join('') + '</div>' : '') + '<div class="tv-qbox">' + (m.img ? '<img class="tv-img" src="' + esc(m.img) + '" alt="">' : '') + esc(m.q) + '</div>' + timerHTML() + '<div class="tv-chs' + (m.ch.length === 2 ? ' two' : '') + (m.ch.length > 4 ? ' many' : '') + '">' + m.ch.map(function (c, i) { return '<div class="tv-ch k' + i + '">' + shape(i) + esc(c) + '</div>'; }).join('') + '</div></div>';
    } else if (d.kind === 'txt') {
      inner = '<div class="tv-q">' + metaRow() + '<div class="tv-meta" style="justify-content:center"><span>' + esc(m.cat) + ' · une bonne réponse vaut ' + ((6 - T.k) * 2 * T.cur.pm) + ' points</span></div>' + timerHTML() + '<div class="tv-cl">' + [0, 1, 2, 3, 4].map(function (i) {
        return i < T.k ? '<div><b>' + (i + 1) + '</b>' + esc(m.clues[i]) + '<i>' + ((5 - i) * 2 * T.cur.pm) + ' pts</i></div>' : '<div class="no"><b>' + (i + 1) + '</b>Indice à venir…<i style="color:#8ea0e0">' + ((5 - i) * 2 * T.cur.pm) + ' pts</i></div>';
      }).join('') + '</div><div class="tv-found" id="tvFound"></div></div>';
    } else {
      inner = '<div class="tv-q">' + metaRow() + '<div class="tv-qbox" style="flex:1;display:flex;align-items:center;justify-content:center;font-size:clamp(26px,4.4cqw,80px)">' + esc(m.q) + '</div>' + (m.unit ? '<div class="tv-ans" style="color:#c4d0ff;font-size:clamp(18px,2.6cqw,44px)">Réponds en ' + esc(m.unit) + '</div>' : '') + timerHTML() + '</div>';
    }
    chrome(inner, '<div class="tv-info">' + (d.hint ? d.hint : d.kind === 'txt' ? 'Un nouvel indice tombe toutes les ' + (T.gap / 1000) + ' secondes' : 'Réponds sur ton téléphone') + '</div><button class="tv-btn ghost" data-t="next">Passer ▶</button>');
    updateTimer(); updateCount(); updateFound(); replayDraw();
  }
  function updateTimer() {
    var b = el && el.querySelector('#tvTb');
    if (!b || T.ph !== 'q') return;
    var f = Math.max(0, (T.qEnd - now()) / Math.max(1, T.T));
    b.style.transform = 'scaleX(' + f.toFixed(3) + ')';
    if (f < 0.25) b.style.background = '#ff5d6c';
  }
  function updateCount() {
    var c = el && el.querySelector('#tvCnt');
    if (c && T.ph === 'q') { var o = online(); if (T.def.cntOf) o = o.filter(T.def.cntOf); var a = o.filter(function (p) { return T.def.answered ? T.def.answered(p) : p.ans; }).length; c.textContent = a + ' / ' + o.length + ' ont répondu'; }
    var cj = el && el.querySelectorAll('[data-cnt]'); if (cj) { var n = online().length; for (var ci = 0; ci < cj.length; ci++) cj[ci].textContent = n + ' joueur' + (n > 1 ? 's' : '') + (cj[ci].tagName === 'BUTTON' ? ' ＋' : ''); }
    if (T.joinOpen) showJoin();
    menuSync();
    updateFound();
  }
  function updateFound() {
    var f = el && el.querySelector('#tvFound');
    if (!f || T.def.kind !== 'txt') return;
    var l = plist().filter(function (p) { return p.found; }).sort(function (a, b) { return a.found.t - b.found.t; });
    f.innerHTML = l.map(function (p) { return '<div class="tv-p">' + mask(p.mk, 40, 'joie') + '<span>' + esc(p.name) + '</span><b>+' + p.found.pts + '</b></div>'; }).join('');
  }
  function boardHTML(withGain) {
    var rk = ranked().slice(0, 5);
    return '<div class="tv-board"><h3>Classement</h3>' + rk.map(function (p) {
      var g = (p.res && p.res.pts) || 0;
      return '<div class="tv-row"><i>' + p.rk + '</i>' + mask(p.mk, 44, withGain ? (g > 0 ? 'joie' : 'triste') : '') + '<span>' + esc(p.name) + '</span>' + (withGain && g ? '<small>' + (g > 0 ? '+' : '−') + Math.abs(g) + '</small>' : '') + '<b>' + p.score + '</b></div>';
    }).join('') + '</div>';
  }
  function renderRev() {
    var d = T.def, r = T.rinfo, left, strip = d.strip ? d.strip() : '';
    var cr = d.rView ? d.rView(r) : null;
    if (cr != null) {
      left = cr;
    } else if (d.kind === 'qcm') {
      left = '<div class="tv-chs">' + T.qmsg.ch.map(function (c, i) { return '<div class="tv-ch k' + i + (i === r.cor ? ' cor' : ' dim') + '">' + shape(i) + esc(c) + '<em>' + r.cnt[i] + '</em></div>'; }).join('') + '</div>';
      if (T.cur.x) left = '<div style="display:flex;flex-direction:column;gap:1.4cqh;min-height:0;flex:1">' + left + '<div class="tv-info" style="text-align:center">' + esc(T.cur.x) + '</div></div>';
    } else if (d.kind === 'txt') {
      var fnd = r.found.map(function (f) { var p = T.players[f.pid]; return p ? '<div class="tv-row"><i>' + f.k + '</i>' + mask(p.mk, 44, 'joie') + '<span>' + esc(p.name) + '</span><b>+' + f.pts + '</b></div>' : ''; }).join('');
      left = '<div style="display:flex;flex-direction:column;gap:1.6cqh;min-height:0"><div class="tv-ans">' + esc(r.ans) + '<small>' + esc(T.cur.it.cat) + '</small></div><div class="tv-board"><h3>Ont trouvé (indice n°)</h3>' + (fnd || '<div class="tv-info">Personne n\'a trouvé…</div>') + '</div></div>';
    } else {
      var nr = r.near.map(function (n, i) { var p = T.players[n.pid]; return p ? '<div class="tv-row"><i>' + (i + 1) + '</i>' + mask(p.mk, 44, 'pense') + '<span>' + esc(p.name) + '</span><small>' + String(n.g).replace('.', ',') + '</small><b>+' + n.pts + '</b></div>' : ''; }).join('');
      left = '<div style="display:flex;flex-direction:column;gap:1.6cqh;min-height:0"><div class="tv-ans">' + esc(r.ans) + (r.note ? '<small>' + esc(r.note) + '</small>' : '') + '</div><div class="tv-board"><h3>Les plus proches</h3>' + (nr || '<div class="tv-info">Personne n\'a répondu…</div>') + '</div></div>';
    }
    var inner = '<div class="tv-q">' + metaRow() + strip + '<div class="tv-rv">' + left + boardHTML(true) + '</div></div>';
    var last = T.qi + 1 >= T.n || !!T.stopNow;
    chrome(inner, sayHTML() + '<button class="tv-btn" data-t="next">' + (last ? (T.par && T.par.m + 1 < T.par.N ? 'Fin de la manche ▶' : 'Voir le podium ▶') : 'Suivant ▶') + '</button>');
    var c = el.querySelector('#tvCnt'); if (c) c.textContent = '';
  }
  function renderEnd() {
    var rk = ranked(), top = rk.filter(function (p) { return p.rk <= 3; }).slice(0, 6), seq = top.length <= 3 ? [1, 0, 2] : top.map(function (p, i) { return i; }), hs = ['19cqh', '13cqh', '9cqh'], cl = ['#ffd23f', '#cfd6e6', '#d9965b'];
    var conf = ''; for (var i = 0; i < 26; i++) conf += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + ['#ffd23f', '#ff5d6c', '#3b82f6', '#3ddc84', '#fff'][i % 5] + ';animation-duration:' + (3 + Math.random() * 3).toFixed(1) + 's;animation-delay:-' + (Math.random() * 5).toFixed(1) + 's"></i>';
    var pod = seq.map(function (k) { var p = top[k]; if (!p) return ''; var lv = Math.min(2, p.rk - 1); return '<div class="tv-pc" style="animation-delay:' + (lv === 0 ? .9 : lv === 1 ? .3 : .6) + 's">' + mask(p.mk, top.length > 3 ? 90 : 118, lv === 0 ? 'joie' : '') + '<div class="nm">' + esc(p.name) + '</div><div class="pt">' + p.score + ' pts</div><div class="col" style="height:' + hs[lv] + ';background:' + cl[lv] + '">' + p.rk + '</div></div>'; }).join('');
    var rest = rk.filter(function (p) { return p.rk > 3; }).slice(0, 8).map(function (p) { return '<div class="tv-p"><b style="color:#ffd23f">' + p.rk + '</b>' + mask(p.mk, 36) + '<span>' + esc(p.name) + '</span></div>'; }).join('');
    var inner = '<div class="tv-end"><h2>' + (T.par ? 'Parcours' : esc(T.def.title)) + (T.ab ? ' · Classement final' : ' · Le podium') + '</h2>' + (T.say ? '<div class="tv-say big">' + esc(T.say) + '</div>' : '') + '<div class="tv-pod">' + pod + '</div><div class="tv-rest">' + rest + '</div></div><div class="tv-conf">' + conf + '</div>';
    if (T.ab) chrome(inner, '<div></div><div style="display:flex;gap:1.6cqw"><button class="tv-btn ghost" data-t="next">Rejouer</button><button class="tv-btn" data-t="menu">Choisir un jeu ▶</button></div>');
    else chrome(inner, '<button class="tv-btn ghost" data-t="lobby">Salon</button><div style="display:flex;gap:1.6cqw"><button class="tv-btn ghost" data-t="menu">Autre jeu</button><button class="tv-btn" data-t="next">Rejouer ▶</button></div>');
  }

  // ---- bulles « X a rejoint la session » -------------------------------------------------------------------------
  function toast(p) {
    T.fresh = T.fresh || {}; T.fresh[p.pid] = 1;
    var box = el && el.querySelector('#tvToasts');
    if (!box) return;
    var d = document.createElement('div'); d.className = 'tv-toast'; d.innerHTML = mask(p.mk, 60) + '<span><b>' + esc(p.name) + '</b> a rejoint la session</span>';
    box.appendChild(d); while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 4100);
  }
  function toastText(t) {
    var box = el && el.querySelector('#tvToasts'); if (!box) return;
    var d = document.createElement('div'); d.className = 'tv-toast'; d.innerHTML = '<span>' + esc(t) + '</span>'; box.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3200);
  }

  // ---- sons et musique -------------------------------------------------------------------------------------------
  function sfx(k) { try { if (U.snd) U.snd(k === 'join' ? 'buzz' : k === 'rev' ? 'ding' : k); } catch (e) { /* ignoré */ } }
  function music(mode, level, hot) {
    if (root.SALLE_MEL && !(T && T.def && T.def.noMusic && T.ph === 'q')) { try { root.SALLE_MEL.sync(null); } catch (e) { /* ignoré */ } }
    var Mu = root.SALLE_MUSIC; if (!Mu) return;
    var o = U.musicOpts();
    try { Mu.apply({ on: o.ok && !!T && !(T.def && T.def.noMusic && /^(intro|q|rev|end)$/.test(T.ph)), game: T && T.g && /^(intro|q|rev|end)$/.test(T.ph) ? T.g : 0, mode: mode, level: level, hot: hot ? 1 : 0, vol: o.vol }); } catch (e) { /* ignoré */ }
  }

  // ---- clics et clavier --------------------------------------------------------------------------------------------
  function onClick(e) {
    var b = e.target.closest('[data-t]'); if (!b || !T) return;
    var a = b.getAttribute('data-t'), v = b.getAttribute('data-v');
    if (a === 'quit') { if (T.askQuit) return quitTel(); T.askQuit = 1; setTimeout(function () { if (T) { T.askQuit = 0; render(); } }, 3500); render(); return; }
    T.askQuit = 0;
    if (root.SALLE_PLAT && root.SALLE_PLAT.click(a, v, b)) return;
    if (a === 'resume') { if (T.paused && T.paused.manual) resumeGame(); return; }
    if (a === 'pause') { pauseManual(); return; }
    if (a === 'skipg') { if (T.askSkip) return skipGame(); T.askSkip = 1; setTimeout(function () { if (T && T.askSkip) { T.askSkip = 0; render(); } }, 3500); render(); return; }
    if (a === 'skip') { plist().forEach(function (p) { if (!p.on) p.skip = 1; }); if (T.paused) resumeGame(); return; }
    if (a === 'join') { T.joinOpen = 1; showJoin(); return; }
    if (a === 'joinx') { T.joinOpen = 0; showJoin(); return; }
    if (T.paused) return;
    if (a === 'menu') { if (T.ph === 'lobby' && !online().length) return toastText('Attends qu\'un joueur se connecte'); toMenu(); }
    else if (a === 'lobby') toLobby();
    else if (a === 'bilan') toBilan();
    else if (a === 'bend') quitTel();
    else if (a === 'cat') { T.menuCat = v; render(); }
    else if (a === 'game') { var cc = cxCats().filter(function (c) { return c.k === T.menuCat; })[0]; root.GD_CHOIX.wipe(+v, cxTitle(v), cc && cc.c); openSetup(+v); }
    else if (a === 'cmove') root.GD_CHOIX.move(+v);
    else if (a === 'cfoc') root.GD_CHOIX.focus(v);
    else if (a === 'launch') { if (!reqOk(T.setup)) return toastText('Choisis d\'abord tous les réglages'); if (!cfgOk(T.setup)) return; T.cfgNum = T.setup; startGame(T.setup); }
    else if (a === 'par') openPar();
    else if (a === 'pcat') parSet('cat', v);
    else if (a === 'pmin') parSet('min', v);
    else if (a === 'pdiff') parSet('diff', v);
    else if (a === 'badx') badExtract();
    else if (a === 'plaunch') { if (!T.parCfg.diff) return toastText('Choisis d\'abord la difficulté'); openRoad(); }
    else if (a === 'pgo') roadGo();
    else if (a === 'opt') { if (T.pick && T.pick !== 'st') T.pick = null; setOpt(b.getAttribute('data-k'), v); }
    else if (a === 'pick') { T.pick = b.getAttribute('data-k'); renderSetup(); fit(); }
    else if (a === 'pickx') { T.pick = null; renderSetup(); fit(); }
    else if (a === 'rand') rgRand();
    else if (a === 'next') { if (T.ph === 'q') reveal(); else primary(); }
    else if (a === 'gclick') { if (T.def && T.def.click) T.def.click(v, T.ph); }
    else if (a === 'kick') {
      var p = T.players[v]; if (!p || T.ph !== 'lobby') return;
      delete T.players[v]; T.order = T.order.filter(function (x) { return x !== v; }); send({ t: 'kick', pid: v }); renderLobby();
    }
  }

  // ---- ouverture et fermeture --------------------------------------------------------------------------------------
  // ---- sauvegarde de la partie : si la fenêtre se ferme ou plante, on reprend au même point ----------------------------
  var RUN = 'gd_tel_run', runAt = 0;
  function saveRun() {
    if (!T || (!T.order.length && T.ph === 'lobby')) return;
    try {
      var plain = function (v, anc) {
        if (typeof v === 'function') return undefined;
        if (!v || typeof v !== 'object') return v;
        if (anc.indexOf(v) >= 0) return undefined;
        anc.push(v);
        var o;
        if (Array.isArray(v)) o = v.map(function (x) { var r = plain(x, anc); return r === undefined ? null : r; });
        else { o = {}; Object.keys(v).forEach(function (k) { if (k === 'bus' || k === 'def') return; var r = plain(v[k], anc); if (r !== undefined) o[k] = r; }); }
        anc.pop(); return o;
      };
      localStorage.setItem(RUN, JSON.stringify({ at: now(), T: plain(T, []) }));
    } catch (e) { /* ignoré */ }
  }
  function actOk() { try { var a = JSON.parse(localStorage.getItem('gdefi_act')); return typeof a === 'number' && Date.now() - a < 600000; } catch (e) { return false; } }
  function loadRun() {
    try {
      var sv = JSON.parse(localStorage.getItem(RUN));
      if (sv && sv.T && sv.T.code && sv.T.order && now() - sv.at < 10 * 60 * 1000 && actOk()) return sv;
    } catch (e) { /* ignoré */ }
    return null;
  }
  function clearRun() { try { localStorage.removeItem(RUN); } catch (e) { /* ignoré */ } }
  function restoreRun(sv) {
    var t = sv.T; t.fresh = {}; t.bus = null;
    t.def = (t.g != null && GAMES[t.g]) || null;
    Object.keys(t.players || {}).forEach(function (k) { var p = t.players[k]; p.on = 0; p.last = 0; p.bye = 0; });
    if (/^(intro|q|rev|mid)$/.test(t.ph) && t.def && !t.paused) t.paused = { at: sv.at, ids: '' };
    else if (/^(intro|q|rev|mid)$/.test(t.ph) && !t.def) { t.ph = 'menu'; t.paused = null; }
    return t;
  }
  // ouverture du canal ; un salon neuf demande « y a-t-il déjà un écran avec ce code ? » et change de code si oui
  function busOpen() {
    T.bus = TB.open(T.code, onMsg, function (s) {
      if (T) T.busDown = s === 'ok' ? 0 : (T.busDown || now());
      if (s === 'ok' && T) { T.busOk = 1; send(stMsg()); if (!T.sv) send({ t: 'x', k: 'whois', id: T.hid }); }
      if (T && s === 'off') toastText('Connexion perdue…');
    });
  }
  // le canal est tombé depuis plus de 3,5 s : on le rouvre tout de suite au lieu d'attendre
  function reopenBus() {
    if (!T || !T.bus) return;
    T.reTry = now();
    try { T.bus.close(); } catch (e) { /* ignoré */ }
    busOpen();
  }
  function recode() {
    try { T.bus.close(); } catch (e) { /* ignoré */ }
    T.codeTry++; T.code = TB.newCode(); T.busOk = 0; T.openAt = now(); busOpen(); if (T.ph === 'lobby') renderLobby();
  }
  function open() {
    patchDiff();
    if (T) return;
    css();
    el = document.createElement('div'); el.id = 'telRoot'; document.body.appendChild(el);
    document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
    if (root.DZ) setTimeout(function () { root.DZ.load('top'); }, 500);
    var sv = loadRun(), code = sv ? sv.T.code : TB.newCode();
    T = sv ? restoreRun(sv) : { code: code, players: {}, order: [], ph: 'lobby', g: null, fresh: {} };
    if (!T.sess) T.sess = { t0: now(), games: [], st: {} };
    T.hid = Math.random().toString(36).slice(2, 9); T.codeTry = 0; T.sv = sv ? 1 : 0; T.busOk = 0; T.openAt = now(); T.netWarn = 0;
    busOpen();
    el.addEventListener('click', onClick);
    keyFn = function (e) {
      if (!T) return;
      if (T.ph === 'menu' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) root.GD_CHOIX.move(e.key === 'ArrowRight' ? 1 : -1);
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); primary(); }
      else if ((e.key === 'p' || e.key === 'P') && /^(intro|q|rev)$/.test(T.ph) && !T.paused) pauseManual();
      else if ((e.key === 'p' || e.key === 'P') && T.paused && T.paused.manual) resumeGame();
      else if (e.key === 'Escape') { T.askQuit ? quitTel() : (T.askQuit = 1, render()); }
    };
    document.addEventListener('keydown', keyFn);
    wakeFn = function () { if (T && T.bus && T.bus.kind === 'sb' && (T.busDown || !T.busOk)) reopenBus(); else if (T) send(stMsg()); };
    visFn = function () { if (!document.hidden && wakeFn) wakeFn(); };
    window.addEventListener('online', wakeFn); document.addEventListener('visibilitychange', visFn);
    if (U.setRoster) U.setRoster(function () { return T ? plist().map(function (p) { return p.name; }) : []; });
    timerId = setInterval(tick, 250);
    music('lobby', 0.1);
    render();
  }
  // « Quitter » pendant une partie : on ferme la télécommande puis on revient au choix du mode
  function quitTel() {
    if (T && T.plat && root.SALLE_PLAT && root.SALLE_PLAT.owns(T.ph)) { toMenu(); return; }
    if (T && /^(intro|q|rev|mid)$/.test(T.ph)) return abandonGame();
    if (T && T.sess && T.sess.games.length && !T.bilanSeen && T.ph !== 'bilan') return toBilan();
    endSession(); close(); var AP = root.SALLE_APP; if (AP && AP.goHome) AP.goHome();
  }
  function close() {
    if (!T) return;
    clearRun();
    try { send({ t: 'st', ph: 'closed' }); } catch (e) { /* ignoré */ }
    clearInterval(timerId); document.removeEventListener('keydown', keyFn); if (U.setRoster) U.setRoster(null);
    if (wakeFn) window.removeEventListener('online', wakeFn); if (visFn) document.removeEventListener('visibilitychange', visFn); wakeFn = visFn = null;
    if (root.SALLE_MEL) { try { root.SALLE_MEL.sync(null); } catch (e) { /* ignoré */ } }
    try { T.bus.close(); } catch (e) { /* ignoré */ }
    var Mu = root.SALLE_MUSIC; if (Mu) { try { Mu.apply({ on: false }); } catch (e) { /* ignoré */ } }
    if (el && el.parentNode) el.parentNode.removeChild(el);
    document.documentElement.style.overflow = ''; document.body.style.overflow = '';
    el = null; T = null;
  }

  var api = { lv: function () { return lv(); }, prog: function (t) { return prog(t); }, lvName: function () { return lvName(); },
    GAMES: GAMES, KEYS: KEYS, OWN: OWN, U: U, TB: TB, esc: esc, mask: mask, shape: shape, now: now, pickL: pickL, qcmItem: qcmItem, ord: ord,
    T: function () { return T; }, plist: plist, online: online, ranked: ranked, send: send, broadcast: broadcast, sendPriv: sendPriv, toast: toastText,
    reveal: function () { reveal(); }, rescore: function () { rescore(); }, nextQ: function () { nextQuestion(); }, openSetup: openSetup, rerender: function () { if (T && T.ph === 'q') renderQ(); }, music: music,
    musicOff: function () { var Mu = root.SALLE_MUSIC; if (Mu) { try { Mu.apply({ on: false }); } catch (e) { /* ignoré */ } } },
    fits: fitsPlayers, sfx: sfx, chrome: function (a, b, c) { chrome(a, b, c); }, render: function () { render(); }, toMenu: function () { toMenu(); }, el: function () { return el; }, defCfg: function (n) { return defCfg(n); }, cxCats: function (f) { return cxCats(f); }, curtain: function () { curtainOpen(); }, COL: COL, fixNext: function (i) { fixNext(i); }, startGame: function (n, par) { startGame(n, par); }, primary: function () { primary(); }
  };
  root.SALLE_TEL = { open: open, close: close, stop: function () { if (T) { endSession(); close(); } }, active: function () { return !!T; }, _state: function () { return T; }, _games: GAMES, _api: api };
  // fenêtre rouverte après un plantage : on revient directement à la partie en cours
  try {
    if (!/jouer/.test(location.pathname)) setTimeout(function () {
      if (!T && loadRun() && typeof root.chooseMode === 'function') { try { root.chooseMode('tel'); } catch (e) { /* ignoré */ } }
    }, 1500);
  } catch (e) { /* ignoré */ }
})(typeof window !== 'undefined' ? window : this);
