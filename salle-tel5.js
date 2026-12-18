// Le Grand Défi · Mode télécommande, jeux de réflexion (troisième lot) :
// 48 Suites logiques · 49 Le compte est bon · 50 Signes manquants · 51 Énigmes · 52 Le nombre mystère · 53 Code secret
// 54 Pyramide de nombres · 55 La balance des fruits · 56 Logique pure · 57 Casse-tête du temps · 58 Le mot en commun · 59 Compte les formes
// Presque tout est fabriqué à la volée (jamais deux fois la même partie) ; énigmes et mots en commun viennent de salle-data-tel5.js.
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api || !root.SALLE) return;
  var A = TEL._api, G = A.GAMES, U = A.U, TB = A.TB, esc = A.esc, now = A.now, mask = A.mask, T = A.T, plist = A.plist, online = A.online, K = A.KEYS, O = A.OWN;
  var D5 = root.TEL5_DATA || { enig: [], commun: [] };
  var sec = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var opt = function (k, lab, choices, def) { return { k: k, lab: lab, choices: choices, def: def }; };
  var plus = function (n) { return (n > 0 ? '+' : '') + n; };
  var clamp01 = function (x) { return Math.min(1, Math.max(0, x)); };
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var shuf = function (a) { return U.shuffle(a); };
  var fast = function (p, t) { return clamp01((p.ans.t - t.qStart) / Math.max(1, t.T)); };
  var DIFF = opt('diff', 'Difficulté', ['Facile', 'Moyen', 'Difficile', 'Progressif'], 'Progressif');
  var fr = function (x) { return String(x).replace('.', ','); };
  // déjà eu par un des profils présents (mémoire par joueur, gardée d'une partie à l'autre)
  var seenP = function (k) { try { return k != null && U.seen ? U.seen(T().g, String(k)) : false; } catch (e) { return false; } };

  // ---- morceaux communs ---------------------------------------------------------------------------------------------------
  function setQ(ms) { var t = T(); t.qEnd = now() + ms; t.T = ms; }
  function resetQ() { plist().forEach(function (p) { p.q = {}; p.ans = null; }); }
  function endTo(t, isDone, fn) {
    var Tt = T(), o = online();
    var done = o.length > 0 && o.every(isDone);
    if (done) { if (!Tt.allAt) Tt.allAt = t; if (t - Tt.allAt > 900) return fn(); } else Tt.allAt = 0;
    if (t >= Tt.qEnd) fn();
  }
  var toReveal = function () { A.reveal(); };
  // niveau de la question : fixé par le réglage, ou progressif (40 % faciles, 40 % moyennes, 20 % difficiles)
  function lvl() { var t = T(), lv = String(t.cfg.diff || 'Progressif'), r = t.qi / Math.max(1, t.n); return lv === 'Facile' ? 1 : lv === 'Moyen' ? 2 : lv === 'Difficile' ? 3 : r < 0.4 ? 1 : r < 0.8 ? 2 : 3; }
  function rowsHTML(rows) {
    return (rows || []).map(function (x, i) {
      var p = T().players[x.pid];
      return p ? '<div class="tv-row"><i>' + (i + 1) + '</i>' + mask(p.mk, 44, x.pts > 0 ? 'joie' : x.pts < 0 ? 'triste' : '') + '<span>' + esc(p.name) + '</span>' + (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '<b>' + plus(x.pts) + '</b></div>' : '';
    }).join('');
  }
  function rv(r, extra) {
    return '<div class="t3-col">' + (extra || '') + '<div class="tv-ans">' + esc(r.ans || '') + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div><div class="tv-board"><h3>' + esc(r.title || 'Ont trouvé') + '</h3>' + (rowsHTML(r.rows) || '<div class="tv-info">' + esc(r.none || 'Personne n\'a trouvé…') + '</div>') + '</div></div>';
  }
  var cntBox = '<div class="tv-found" id="tvFound"></div>';
  function liveList(pred, tag) {
    return function () {
      var f = document.getElementById('tvFound'); if (!f) return;
      var h = plist().filter(function (p) { return pred(p) || (tag && tag(p)); }).map(function (p) { var ok = pred(p); return '<div class="tv-p">' + mask(p.mk, 40, ok ? 'joie' : '') + '<span>' + esc(p.name) + '</span><b>' + (ok ? '✓' : esc(tag(p))) + '</b></div>'; }).join('');
      if (f.innerHTML !== h) f.innerHTML = h;
    };
  }
  var answeredL = liveList(function (p) { return !!p.ans; });
  var tiles = function (ch, cls) { return '<div class="t3-tiles' + (cls || '') + '">' + ch.map(function (x, i) { return '<div class="k' + i + '">' + esc(x) + '</div>'; }).join('') + '</div>'; };
  function qcmPts(p, t, good) {
    if (!p.ans) { p.res = { ok: null, pts: 0 }; p.streak = 0; return null; }
    if (!good) { p.streak = 0; p.res = { ok: 0, pts: 0 }; return null; }
    p.streak = (p.streak || 0) + 1;
    var pts = Math.round(10 - 5 * fast(p, t)) + (p.streak >= 2 ? Math.min(3, p.streak - 1) : 0);
    p.res = { ok: 1, pts: pts, st: p.streak }; return pts;
  }
  function qcmScore(ans, sub) {
    var t = T(), c = t.cur, rows = [];
    plist().forEach(function (p) { var pts = qcmPts(p, t, p.ans && p.ans.v === c.cor); if (pts != null) rows.push({ pid: p.pid, pts: pts, t: p.ans.t, tag: p.res.st >= 2 ? 'série de ' + p.res.st : '' }); });
    rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
    return { ans: ans, sub: sub, rows: rows };
  }
  // jeu à une seule réponse chiffrée : 10 points au plus selon la rapidité, +2 pour le plus rapide
  function numGame(o) {
    return {
      num: o.num, title: o.title, tag: o.tag, kind: 'num', col: o.col, n: o.n, unit: o.unit, sec: o.sec, own: true, quiet: true, hint: o.hint,
      prep: function () { T().gst = { used: {} }; },
      ask: function () {
        var t = T(), g = t.gst, c, k = 0; resetQ();
        do { c = o.gen(lvl()); k++; } while (c.key != null && (g.used[c.key] || seenP(c.key)) && k < 40); if (c.key != null) g.used[c.key] = 1;
        t.cur = c; setQ((+t.cfg.sec || o.sec) * 1000);
        return { kind: 'num', q: c.pq, unit: c.unit || '', noComma: !c.dec, maxLen: 7, lab: o.lab + ' ' + (t.qi + 1) + ' / ' + t.n };
      },
      answered: function (p) { return !!p.ans; },
      answer: function (p, v) {
        var g = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
        if (p.ans || isNaN(g)) return null;
        p.ans = { v: g, t: now() }; return { locked: 1 };
      },
      tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
      live: answeredL,
      qView: function () { return o.view(T().cur) + cntBox; },
      score: function () {
        var t = T(), c = t.cur, ok = [], rows = [];
        plist().forEach(function (p) {
          if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
          if (Math.abs(p.ans.v - c.a) < 1e-9) { p.res = { ok: 1, pts: Math.round(10 - 5 * fast(p, t)) }; ok.push(p); } else p.res = { ok: 0, pts: 0 };
        });
        ok.sort(function (a, b) { return a.ans.t - b.ans.t; });
        if (ok.length > 1) { ok[0].res.pts += 2; ok[0].res.msg = 'Le plus rapide ! +2'; }
        ok.forEach(function (p) { rows.push({ pid: p.pid, pts: p.res.pts, tag: fr(Math.round((p.ans.t - t.qStart) / 100) / 10) + ' s' }); });
        return { ans: fr(c.a), sub: c.expl || '', rows: rows };
      },
      rView: function (r) { return rv(r, o.rView ? o.rView(T().cur) : ''); }
    };
  }
  // jeu « trouve le mot » avec plusieurs essais (énigmes, mot en commun) ; un indice apparaît aux deux tiers du temps
  function wordGame(o) {
    return {
      num: o.num, title: o.title, tag: o.tag, kind: 'word', col: o.col, n: o.n, unit: o.unit, sec: o.sec, own: true, quiet: true, hint: o.hint, seenId: o.id,
      prep: function () {
        var t = T(), lv = String(t.cfg.diff || 'Progressif'), all = o.list(), L = { Facile: 1, Moyen: 2, Difficile: 3 }[lv], pool = all;
        if (L) { pool = all.filter(function (x) { return o.lv(x) === L || (L === 2 && o.lv(x) === 1); }); if (pool.length < t.n) pool = all; }
        var it = U.drawN(o.num, pool, Math.min(t.n, pool.length), o.id);
        if (!L) it.sort(function (a, b) { return o.lv(a) - o.lv(b); });
        t.items = it; if (t.n > it.length) t.n = it.length;
      },
      ask: function () {
        var t = T(), it = t.items[t.qi]; if (!it) return null; resetQ();
        var c = o.start(it); t.cur = c; setQ((+t.cfg.sec || o.sec) * 1000);
        return { kind: 'word', q: c.pq, look: c.look || '', ph2: c.ph2 || 'Ta réponse :', max: 40, lab: o.lab + ' ' + (t.qi + 1) + ' / ' + t.n };
      },
      answered: function (p) { return !!(p.q && p.q.found); },
      answer: function (p, v) {
        var t = T(), c = t.cur, q = p.q || (p.q = {});
        if (typeof v !== 'string' || q.found) return null;
        if (now() < (q.lock || 0)) return { ok: false, msg: 'Un instant…', wait: q.lock - now() + 100 };
        if (TB.sameAnswer(v, c.oks)) {
          var first = !plist().some(function (x) { return x.q && x.q.found; }), f = clamp01((now() - t.qStart) / t.T);
          var pts = Math.max(1, Math.round(10 - 5 * f) - (q.tries || 0) - (f > 0.66 ? 2 : 0)) + (first ? 2 : 0);
          q.found = { pts: pts, t: now() }; p.ans = { v: v, t: now() }; return { ok: true, pts: pts, locked: 1 };
        }
        q.tries = (q.tries || 0) + 1; q.lock = now() + 1200;
        return { ok: false, msg: 'Raté… retente !', wait: 1200 };
      },
      ack: function (p) { var q = p.q || {}; return q.found ? { ok: true, pts: q.found.pts, locked: 1 } : { locked: 0 }; },
      tick: function (t) { endTo(t, function (p) { return p.q && p.q.found; }, toReveal); },
      live: function (t) {
        liveList(function (p) { return p.q && p.q.found; })();
        var Tt = T(), h = document.getElementById('t5Hint'); if (!h || !Tt.cur) return;
        var show = (t - Tt.qStart) / Math.max(1, Tt.T) > 0.66, txt = show ? Tt.cur.hint : '';
        if (h.textContent !== txt) { h.textContent = txt; h.style.visibility = show ? 'visible' : 'hidden'; }
      },
      qView: function () { return o.view(T().cur) + '<div class="t5-hint" id="t5Hint" style="visibility:hidden"></div>' + cntBox; },
      score: function () {
        var t = T(), c = t.cur, rows = [];
        plist().forEach(function (p) { var q = p.q || {}; if (q.found) { p.res = { ok: 1, pts: q.found.pts }; rows.push({ pid: p.pid, pts: q.found.pts, t: q.found.t }); } else p.res = { ok: q.tries ? 0 : null, pts: 0 }; });
        rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
        return { ans: c.ans, sub: c.sub || '', rows: rows };
      },
      rView: function (r) { return rv(r); }
    };
  }
  // indice : première lettre du mot principal puis des tirets
  function skel(s) {
    var w = String(s).replace(/^(un |une |le |la |les |l'|l’|des |du |ton |mon )/i, '');
    return w.split('').map(function (ch, i) { return /[a-zà-ÿœæ]/i.test(ch) ? (i === 0 ? ch.toUpperCase() : '_') : ch === ' ' ? ' ' : ch; }).join(' ').replace(/ {3}/g, '   ');
  }

  // ====================================================================================================================
  // 48. Suites logiques
  // ====================================================================================================================
  var PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
  function suite(L) {
    var s = [], k, a, b, d, e, x;
    var mk = function (n, f) { var r = []; for (var i = 0; i < n; i++) r.push(f(i)); return r; };
    var kinds = L === 1 ? ['plus', 'moins', 'x2', 'plus'] : L === 2 ? ['ecart', 'x3', 'carres', 'alt', 'fibo'] : ['x2p1', 'cubes', 'mele', 'double', 'nn1', 'premiers', 'x3m1'];
    k = pick(kinds);
    if (k === 'plus') { a = rnd(1, 30); d = rnd(2, 9); s = mk(6, function (i) { return a + d * i; }); e = '+' + d + ' à chaque fois'; }
    else if (k === 'moins') { d = rnd(2, 9); a = rnd(6 * d, 99); s = mk(6, function (i) { return a - d * i; }); e = '−' + d + ' à chaque fois'; }
    else if (k === 'x2') { a = rnd(1, 6); s = mk(6, function (i) { return a * Math.pow(2, i); }); e = '×2 à chaque fois'; }
    else if (k === 'ecart') { a = rnd(1, 12); d = rnd(1, 4); x = a; s = mk(6, function (i) { var v = x; x += d + i; return v; }); e = 'L\'écart augmente de 1 : +' + d + ', +' + (d + 1) + ', +' + (d + 2) + '…'; }
    else if (k === 'x3') { a = rnd(1, 3); s = mk(6, function (i) { return a * Math.pow(3, i); }); e = '×3 à chaque fois'; }
    else if (k === 'carres') { b = rnd(1, 6); s = mk(6, function (i) { return (b + i) * (b + i); }); e = 'Les carrés : ' + b + '×' + b + ', ' + (b + 1) + '×' + (b + 1) + '…'; }
    else if (k === 'alt') { a = rnd(10, 30); b = rnd(4, 9); d = rnd(1, b - 1); x = a; s = mk(6, function (i) { var v = x; x += i % 2 ? -d : b; return v; }); e = '+' + b + ' puis −' + d + ', et on recommence'; }
    else if (k === 'fibo') { a = rnd(1, 4); b = rnd(a, a + 4); s = [a, b]; while (s.length < 6) s.push(s[s.length - 1] + s[s.length - 2]); e = 'Chaque nombre = la somme des deux précédents'; }
    else if (k === 'x2p1') { a = rnd(1, 5); x = a; s = mk(6, function () { var v = x; x = x * 2 + 1; return v; }); e = '×2 puis +1'; }
    else if (k === 'x3m1') { a = rnd(1, 3); x = a; s = mk(6, function () { var v = x; x = x * 3 - 1; return v; }); e = '×3 puis −1'; }
    else if (k === 'cubes') { b = rnd(1, 3); s = mk(6, function (i) { return Math.pow(b + i, 3); }); e = 'Les cubes : ' + b + '×' + b + '×' + b + ', ' + (b + 1) + '×' + (b + 1) + '×' + (b + 1) + '…'; }
    else if (k === 'mele') { a = rnd(1, 9); b = rnd(20, 40); d = rnd(2, 5); var d2 = rnd(2, 6); s = mk(7, function (i) { return i % 2 ? b - d2 * ((i - 1) / 2) : a + d * (i / 2); }); e = 'Deux suites mêlées : +' + d + ' pour l\'une, −' + d2 + ' pour l\'autre'; }
    else if (k === 'double') { a = rnd(1, 9); x = a; d = 1; s = mk(6, function () { var v = x; x += d; d *= 2; return v; }); e = 'L\'écart double : +1, +2, +4, +8…'; }
    else if (k === 'nn1') { b = rnd(1, 4); s = mk(6, function (i) { return (b + i) * (b + i + 1); }); e = 'n × (n+1) : ' + b + '×' + (b + 1) + ', ' + (b + 1) + '×' + (b + 2) + '…'; }
    else { b = rnd(0, 6); s = PRIMES.slice(b, b + 6); e = 'Les nombres premiers'; }
    var ans = s.pop();
    return { s: s, a: ans, expl: e, key: s.join(','), pq: s.join(' · ') + ' · ?' };
  }
  G[48] = numGame({
    num: 48, title: 'Suites logiques', tag: 'Quel nombre vient ensuite ?', col: ['#6c4fe0', '#33208f'], n: 8, unit: 'suites', sec: 30, lab: 'Suite', hint: 'Trouve la règle, puis le nombre suivant',
    gen: suite,
    view: function (c) { return '<div class="tv-mid">Quel nombre vient ensuite ?</div><div class="t5-seq">' + c.s.map(function (x) { return '<b>' + x + '</b>'; }).join('') + '<b class="q">?</b></div>'; },
    rView: function (c) { return '<div class="t5-seq sm">' + c.s.map(function (x) { return '<b>' + x + '</b>'; }).join('') + '<b class="ok">' + c.a + '</b></div>'; }
  });

  // ====================================================================================================================
  // 49. Le compte est bon : atteindre la cible avec les plaques (chaque plaque une fois au plus)
  // ====================================================================================================================
  // calcul tapé sur le téléphone : chiffres, + − × ÷ et parenthèses ; division exacte seulement
  function evalCalc(src, plates) {
    var s = String(src || '').replace(/[x×X*]/g, '*').replace(/[÷:/]/g, '/').replace(/[−–—]/g, '-').replace(/\s+/g, '');
    if (!s || /[^0-9+\-*/()]/.test(s)) return { err: 'Utilise seulement des nombres, + − × ÷ et des parenthèses' };
    var i = 0, used = [];
    function num() { var m = /^\d+/.exec(s.slice(i)); if (!m) throw 'syntaxe'; i += m[0].length; used.push(+m[0]); return +m[0]; }
    function fac() { if (s[i] === '(') { i++; var v = expr(); if (s[i] !== ')') throw 'syntaxe'; i++; return v; } return num(); }
    function term() { var v = fac(); while (s[i] === '*' || s[i] === '/') { var op = s[i++], w = fac(); if (op === '*') v *= w; else { if (!w || v % w) throw 'division'; v /= w; } } return v; }
    function expr() { var v = term(); while (s[i] === '+' || s[i] === '-') { var op = s[i++], w = term(); v = op === '+' ? v + w : v - w; } return v; }
    var v;
    try { v = expr(); if (i !== s.length) throw 'syntaxe'; } catch (e) { return { err: e === 'division' ? 'Division qui ne tombe pas juste' : 'Calcul incompréhensible' }; }
    var left = plates.slice();
    for (var k = 0; k < used.length; k++) { var j = left.indexOf(used[k]); if (j < 0) return { err: 'Le ' + used[k] + ' n\'est pas une plaque (ou déjà utilisé)' }; left.splice(j, 1); }
    return { v: v };
  }
  function compte(L) {
    var smalls = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], bigs = [25, 50, 75, 100];
    var np = L === 1 ? 4 : L === 2 ? 5 : 6, nb = L === 1 ? 0 : L === 2 ? 1 : rnd(1, 2), lo = L === 1 ? 12 : L === 2 ? 60 : 101, hi = L === 1 ? 60 : L === 2 ? 300 : 999;
    for (var tries = 0; tries < 400; tries++) {
      var pl = shuf(bigs).slice(0, nb).concat(shuf(smalls).slice(0, np - nb));
      var items = shuf(pl).slice(0, rnd(L === 1 ? 2 : 3, L === 1 ? 3 : L === 2 ? 4 : 5)).map(function (v) { return { v: v, e: String(v), lv: 0 }; });
      while (items.length > 1) {
        var a = items.splice(rnd(0, items.length - 1), 1)[0], b = items.splice(rnd(0, items.length - 1), 1)[0], ops = [];
        if (a.v < b.v) { var tmp = a; a = b; b = tmp; }
        ops.push('+'); if (a.v - b.v > 0) ops.push('-'); if (b.v > 1 && a.v * b.v <= 1200) ops.push('*', '*'); if (b.v > 1 && a.v % b.v === 0) ops.push('/');
        var op = pick(ops), w = op === '+' ? a.v + b.v : op === '-' ? a.v - b.v : op === '*' ? a.v * b.v : a.v / b.v;
        var par = function (x, need) { return need ? '(' + x.e + ')' : x.e; };
        var e = op === '+' ? a.e + ' + ' + b.e : op === '-' ? a.e + ' − ' + par(b, b.lv === 1) : op === '*' ? par(a, a.lv === 1) + ' × ' + par(b, b.lv === 1) : par(a, a.lv === 1) + ' ÷ ' + par(b, b.lv >= 1);
        items.push({ v: w, e: e, lv: op === '+' || op === '-' ? 1 : 2 });
      }
      var tg = items[0].v;
      if (tg >= lo && tg <= hi && pl.indexOf(tg) < 0) return { pl: pl.sort(function (x, y) { return x - y; }), tg: tg, sol: items[0].e + ' = ' + tg, key: pl.join(',') + '>' + tg };
    }
    return { pl: [2, 3, 5, 7], tg: 41, sol: '7 × 5 + 3 × 2 = 41', key: 'x' };
  }
  function cePts(d) { return d === 0 ? 10 : d <= 2 ? 5 : d <= 5 ? 4 : d <= 10 ? 2 : 0; }
  G[49] = {
    num: 49, title: 'Le compte est bon', tag: 'Atteins le nombre avec les plaques', kind: 'word', col: ['#1f7ae0', '#0b3f8a'], n: 4, unit: 'tirages', sec: 75, own: true, quiet: true, hint: 'Chaque plaque une seule fois · + − × ÷ · tu peux améliorer ton calcul',
    prep: function () { T().gst = { used: {} }; },
    ask: function () {
      var t = T(), g = t.gst, c, k = 0; resetQ();
      do { c = compte(lvl()); k++; } while (c.key != null && (g.used[c.key] || seenP(c.key)) && k < 40); if (c.key != null) g.used[c.key] = 1;
      t.cur = c; setQ((+t.cfg.sec || 75) * 1000);
      return { kind: 'word', q: 'Atteins ' + c.tg, look: c.pl.join(' · '), ph2: 'Ton calcul (ex : 25×4+3) :', max: 60, lab: 'Tirage ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!(p.q && p.q.best && p.q.best.d === 0); },
    answer: function (p, v) {
      var t = T(), c = t.cur, q = p.q || (p.q = {});
      if (typeof v !== 'string' || (q.best && q.best.d === 0)) return null;
      if (now() < (q.lock || 0)) return { ok: false, msg: 'Un instant…', wait: q.lock - now() + 100 };
      var r = evalCalc(v, c.pl);
      if (r.err) { q.lock = now() + 1500; return { ok: false, msg: r.err, wait: 1500 }; }
      var d = Math.abs(r.v - c.tg);
      if (!q.best || d < q.best.d) q.best = { d: d, v: r.v, e: v.trim(), t: now() };
      if (d === 0) {
        var first = !plist().some(function (x) { return x !== p && x.q && x.q.best && x.q.best.d === 0; });
        var pts = Math.round(10 - 4 * clamp01((now() - t.qStart) / t.T)) + (first ? 3 : 0);
        q.best.pts = pts; p.ans = { v: v, t: now() }; return { ok: true, pts: pts, locked: 1 };
      }
      return { ok: null, half: 1, locked: 0, msg: '= ' + r.v + ' · à ' + d + ' du compte' + (q.best.d < d ? ' (ton meilleur : à ' + q.best.d + ')' : '') };
    },
    ack: function (p) { var q = p.q || {}; return q.best && q.best.d === 0 ? { ok: true, pts: q.best.pts, locked: 1 } : q.best ? { ok: null, half: 1, locked: 0, msg: 'Ton meilleur : à ' + q.best.d + ' du compte' } : { locked: 0 }; },
    tick: function (t) { endTo(t, function (p) { return p.q && p.q.best && p.q.best.d === 0; }, toReveal); },
    live: liveList(function (p) { return p.q && p.q.best && p.q.best.d === 0; }, function (p) { return p.q && p.q.best ? 'à ' + p.q.best.d : ''; }),
    qView: function () { var c = T().cur; return '<div class="t5-cible">' + c.tg + '</div><div class="t5-plq">' + c.pl.map(function (x) { return '<b' + (x >= 25 ? ' class="big"' : '') + '>' + x + '</b>'; }).join('') + '</div>' + cntBox; },
    score: function () {
      var t = T(), c = t.cur, rows = [];
      plist().forEach(function (p) {
        var b = p.q && p.q.best;
        if (!b) { p.res = { ok: null, pts: 0 }; return; }
        var pts = b.d === 0 ? b.pts : cePts(b.d);
        p.res = { ok: b.d === 0 ? 1 : 0, pts: pts, msg: b.d === 0 ? 'Le compte est bon !' : 'À ' + b.d + ' du compte' };
        if (pts > 0) rows.push({ pid: p.pid, pts: pts, t: b.t, tag: b.d === 0 ? 'compte bon' : 'à ' + b.d });
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: String(c.tg), sub: 'Une solution : ' + c.sol, rows: rows, none: 'Personne ne s\'est approché…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 50. Signes manquants : retrouver les opérations (× et ÷ passent avant + et −)
  // ====================================================================================================================
  var OPS = ['+', '−', '×', '÷'];
  function calcOps(nums, ops) {
    // priorité : d'abord × et ÷ (divisions exactes seulement), puis + et − de gauche à droite
    var v = [nums[0]], o = [];
    for (var i = 0; i < ops.length; i++) {
      var op = ops[i], n = nums[i + 1];
      if (op === '×') v[v.length - 1] *= n;
      else if (op === '÷') { if (!n || v[v.length - 1] % n) return null; v[v.length - 1] /= n; }
      else { v.push(n); o.push(op); }
    }
    var r = v[0]; for (var j = 0; j < o.length; j++) r = o[j] === '+' ? r + v[j + 1] : r - v[j + 1];
    return r;
  }
  function combos(k) { var r = [[]]; for (var i = 0; i < k; i++) { var nr = []; r.forEach(function (c) { OPS.forEach(function (o) { nr.push(c.concat([o])); }); }); r = nr; } return r; }
  function signes(L) {
    var k = L, all = combos(k);
    for (var t = 0; t < 300; t++) {
      var nums = []; for (var i = 0; i <= k; i++) nums.push(rnd(L === 1 ? 2 : 1, L === 3 ? 9 : 12));
      var good = pick(all), r = calcOps(nums, good);
      if (r == null || r < 0 || r > 200) continue;
      var ok = all.filter(function (c) { return calcOps(nums, c) === r; });
      if (ok.length !== 1) continue;
      var ch;
      if (k === 1) ch = OPS.map(function (x) { return [x]; });
      else { var bad = shuf(all.filter(function (c) { return c.join() !== good.join() && calcOps(nums, c) !== null; })).slice(0, 3); if (bad.length < 3) continue; ch = shuf(bad.concat([good])); }
      var lab = function (c) { return c.join('   '); };
      var eq = nums.map(function (n, j) { return j < k ? n + ' ? ' : n; }).join('') + ' = ' + r;
      var full = nums.map(function (n, j) { return j < k ? n + ' ' + good[j] + ' ' : n; }).join('') + ' = ' + r;
      return { nums: nums, r: r, ch: ch.map(lab), cor: ch.map(lab).indexOf(lab(good)), eq: eq, full: full, key: eq };
    }
    return { nums: [6, 3], r: 18, ch: ['+', '−', '×', '÷'], cor: 2, eq: '6 ? 3 = 18', full: '6 × 3 = 18', key: 'x' };
  }
  G[50] = {
    num: 50, title: 'Signes manquants', tag: 'Retrouve les bonnes opérations', kind: 'qcm', col: ['#e0603a', '#8f2a0d'], n: 10, unit: 'calculs', sec: 20, own: true, quiet: true, hint: 'Attention : × et ÷ se calculent avant + et −',
    prep: function () { T().gst = { used: {} }; },
    ask: function () {
      var t = T(), g = t.gst, c, k = 0; resetQ();
      do { c = signes(lvl()); k++; } while (c.key != null && (g.used[c.key] || seenP(c.key)) && k < 40); if (c.key != null) g.used[c.key] = 1;
      t.cur = c; setQ((+t.cfg.sec || 20) * 1000);
      return { kind: 'qcm', q: c.eq, ch: c.ch, lab: 'Calcul ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || typeof v !== 'number' || v < 0 || v >= T().cur.ch.length) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: answeredL,
    qView: function () { var c = T().cur; return '<div class="t5-eq">' + esc(c.eq).replace(/\?/g, '<i>?</i>') + '</div>' + tiles(c.ch, ' t5-ops') + cntBox; },
    score: function () { var c = T().cur; return qcmScore(c.full, ''); },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 51. Énigmes · 58. Le mot en commun
  // ====================================================================================================================

  // Devinettes de nombres fabriquées (toujours les mêmes, pour la mémoire des profils) : « Je suis un nombre à deux chiffres… »
  var NUMRID = (function () {
    var P = [
      function (n) { var a = Math.floor(n / 10), b = n % 10; return { t: 'la somme de mes chiffres fait ' + (a + b), f: function (m) { return Math.floor(m / 10) + m % 10 === a + b; } }; },
      function (n) { var a = Math.floor(n / 10), b = n % 10; return { t: 'le produit de mes chiffres fait ' + (a * b), f: function (m) { return Math.floor(m / 10) * (m % 10) === a * b; } }; },
      function (n) { return n % 2 ? { t: 'je suis impair', f: function (m) { return m % 2 === 1; } } : { t: 'je suis pair', f: function (m) { return m % 2 === 0; } }; },
      function (n) { var k = [3, 4, 5, 6, 7, 8, 9, 11].filter(function (d) { return n % d === 0; }); if (!k.length) return null; var d = k[n % k.length]; return { t: 'je suis dans la table de ' + d, f: function (m) { return m % d === 0; } }; },
      function (n) { var a = Math.floor(n / 10), b = n % 10; if (a === b) return { t: 'mes deux chiffres sont identiques', f: function (m) { return Math.floor(m / 10) === m % 10; } }; return a > b ? { t: 'mon chiffre des dizaines est plus grand que celui des unités', f: function (m) { return Math.floor(m / 10) > m % 10; } } : { t: 'mon chiffre des unités est plus grand que celui des dizaines', f: function (m) { return m % 10 > Math.floor(m / 10); } }; },
      function (n) { var lo = Math.max(10, n - 3 - n % 7), hi = Math.min(99, lo + 12 + n % 5); return { t: 'je suis entre ' + lo + ' et ' + hi, f: function (m) { return m >= lo && m <= hi; } }; },
      function (n) { var a = Math.floor(n / 10), b = n % 10; if (!b || a === b) return null; var r = b * 10 + a, d = r - n; return { t: 'si on inverse mes chiffres, j\'' + (d > 0 ? 'augmente de ' + d : 'diminue de ' + (-d)), f: function (m) { var x = Math.floor(m / 10), y = m % 10; return y > 0 && y * 10 + x - m === d; } }; },
      function (n) { var a = Math.floor(n / 10), b = n % 10; if (b && a === 2 * b) return { t: 'mon chiffre des dizaines est le double de celui des unités', f: function (m) { return m % 10 > 0 && Math.floor(m / 10) === 2 * (m % 10); } }; if (a && b === 2 * a) return { t: 'mon chiffre des unités est le double de celui des dizaines', f: function (m) { return m % 10 === 2 * Math.floor(m / 10); } }; return null; }
    ];
    var out = [], seen = {};
    for (var i = 0; i < 2000 && out.length < 320; i++) {
      var r = seeded(9000 + i), n = 10 + Math.floor(r() * 90), ps = sShuf(r, P).map(function (f) { return f(n); }).filter(Boolean), used = [], cand = [];
      for (var m = 10; m < 100; m++) cand.push(m);
      for (var k = 0; k < ps.length && cand.length > 1; k++) { var nc = cand.filter(ps[k].f); if (nc.length < cand.length) { cand = nc; used.push(ps[k].t); } }
      if (cand.length !== 1 || cand[0] !== n || used.length < 2) continue;
      var q = 'Je suis un nombre à deux chiffres : ' + used.join(', ') + '. Qui suis-je ?';
      if (seen[q]) continue; seen[q] = 1;
      out.push([q, String(n), [String(n)], used.length >= 4 ? 3 : used.length === 3 ? 2 : 2]);
    }
    return out;
  })();
  // « Le mot en commun » version devinette : trois mots associés (pris des cartes de « Devine le mot ») → le mot
  var TABCOM = function () {
    return ((root.SALLE && root.SALLE.gen && root.SALLE.gen.tabou) || []).filter(function (x) { return x.i && x.i.length >= 3 && x.m.length < 16; }).map(function (x) { return [x.i[0].charAt(0).toUpperCase() + x.i[0].slice(1), x.i[1].charAt(0).toUpperCase() + x.i[1].slice(1), x.i[2].charAt(0).toUpperCase() + x.i[2].slice(1), x.m, [], 1]; });
  };
  G[51] = wordGame({
    num: 51, title: 'Énigmes', tag: 'Devinettes et casse-tête', col: ['#8e44ad', '#4a1d63'], n: 8, unit: 'énigmes', sec: 45, lab: 'Énigme', hint: 'Plusieurs essais possibles · un indice arrive à la fin',
    list: function () { return (D5.enig || []).concat(NUMRID); }, lv: function (x) { return x[3]; }, id: function (x) { return x[0]; },
    start: function (it) { return { pq: it[0], ans: it[1], oks: [it[1]].concat(it[2] || []), hint: 'Indice : ' + skel(it[1]), q: it[0] }; },
    view: function (c) { return '<div class="t3-quote t5-enig">' + esc(c.q) + '</div>'; }
  });
  G[58] = wordGame({
    num: 58, title: 'Le mot en commun', tag: 'Un mot qui va avec les trois', col: ['#16a085', '#0b5345'], n: 8, unit: 'mots', sec: 40, lab: 'Mot', hint: 'Trouve le mot qui forme une expression avec chacun des trois',
    list: function () { return (D5.commun || []).concat(TABCOM()); }, lv: function (x) { return x[5]; }, id: function (x) { return x[3] + ':' + x[0]; },
    start: function (it) { return { pq: it[0] + ' · ' + it[1] + ' · ' + it[2], ans: it[3], oks: [it[3]].concat(it[4] || []), hint: 'Indice : ' + skel(it[3]) + ' (' + it[3].replace(/[^a-zà-ÿœæ]/gi, '').length + ' lettres)', w: [it[0], it[1], it[2]], sub: it[0] + ', ' + it[1] + ', ' + it[2] }; },
    view: function (c) { return '<div class="t5-three">' + c.w.map(function (w, i) { return '<b class="k' + i + '">' + esc(w) + '</b>'; }).join('') + '</div><div class="t5-qm">?</div>'; }
  });

  // ====================================================================================================================
  // 52. Le nombre mystère · 53. Code secret : plusieurs essais, chaque téléphone reçoit sa propre réponse
  // ====================================================================================================================
  function tryGame(o) {
    return {
      num: o.num, title: o.title, tag: o.tag, kind: 'num', col: o.col, n: o.n, unit: o.unit, sec: o.sec, own: true, quiet: true, hint: o.hint,
      prep: function () { },
      ask: function () {
        var t = T(), c, k = 0; resetQ(); do { c = o.make(lvl()); k++; } while (seenP(c.key) && k < 40); t.cur = c; setQ((+t.cfg.sec || o.sec) * 1000);
        return { kind: 'num', q: c.pq, retry: 1, noComma: 1, maxLen: c.len || 4, ph0: c.ph0 || '?', lab: o.lab + ' ' + (t.qi + 1) + ' / ' + t.n };
      },
      answered: function (p) { return !!(p.q && p.q.found); },
      answer: function (p, v, m) {
        var t = T(), c = t.cur, q = p.q || (p.q = {}); q.h = q.h || [];
        if (q.found) return null;
        if (m && m.k) { if (q.k === m.k) return { locked: 0, hist: q.h, msg: q.msg || '' }; q.k = m.k; }   // même essai renvoyé : on ne le compte pas deux fois
        var s = String(v).replace(/\D/g, '');
        var bad = o.check(c, s); if (bad) return { ok: null, locked: 0, msg: bad, hist: q.h };
        q.tries = (q.tries || 0) + 1;
        var r = o.test(c, s);
        q.h.push(r.h);
        if (r.ok) {
          var first = !plist().some(function (x) { return x !== p && x.q && x.q.found; });
          var pts = Math.max(2, 10 - Math.max(0, q.tries - c.opt)) + (first ? 3 : 0);
          q.found = { pts: pts, t: now(), n: q.tries }; p.ans = { v: s, t: now() };
          return { ok: true, pts: pts, locked: 1, hist: q.h };
        }
        q.msg = r.msg; return { ok: null, locked: 0, msg: r.msg, hist: q.h };
      },
      ack: function (p) { var q = p.q || {}; return q.found ? { ok: true, pts: q.found.pts, locked: 1, hist: q.h } : { locked: 0, hist: q.h || [], msg: q.msg || '' }; },
      tick: function (t) { endTo(t, function (p) { return p.q && p.q.found; }, toReveal); },
      live: liveList(function (p) { return p.q && p.q.found; }, function (p) { return p.q && p.q.tries ? p.q.tries + ' essai' + (p.q.tries > 1 ? 's' : '') : ''; }),
      qView: function () { return o.view(T().cur) + cntBox; },
      score: function () {
        var t = T(), c = t.cur, rows = [];
        plist().forEach(function (p) {
          var q = p.q || {};
          if (q.found) { p.res = { ok: 1, pts: q.found.pts, msg: 'Trouvé en ' + q.found.n + ' essai' + (q.found.n > 1 ? 's' : '') }; rows.push({ pid: p.pid, pts: q.found.pts, t: q.found.t, tag: q.found.n + ' essai' + (q.found.n > 1 ? 's' : '') }); }
          else p.res = { ok: q.tries ? 0 : null, pts: 0 };
        });
        rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
        return { ans: c.show, sub: c.sub || '', rows: rows };
      },
      rView: function (r) { return rv(r); }
    };
  }
  G[52] = tryGame({
    num: 52, title: 'Le nombre mystère', tag: 'C\'est plus, c\'est moins…', col: ['#2d9cdb', '#124a6e'], n: 3, unit: 'nombres', sec: 60, lab: 'Nombre', hint: 'Moins tu fais d\'essais, plus tu gagnes de points',
    make: function (L) { var mx = L === 1 ? 100 : L === 2 ? 500 : 1000, x = rnd(1, mx); return { key: mx + ':' + x, x: x, mx: mx, len: String(mx).length, opt: Math.ceil(Math.log(mx) / Math.LN2), pq: 'Le nombre est entre 1 et ' + mx, show: String(x), sub: 'Entre 1 et ' + mx }; },
    check: function (c, s) { var v = +s; return !s ? 'Tape un nombre' : v < 1 || v > c.mx ? 'Entre 1 et ' + c.mx + ' !' : ''; },
    test: function (c, s) { var v = +s; return v === c.x ? { ok: 1, h: v + ' ✓' } : v < c.x ? { msg: 'C\'est plus ↑', h: v + ' ↑' } : { msg: 'C\'est moins ↓', h: v + ' ↓' }; },
    view: function (c) { return '<div class="tv-mid">Entre 1 et ' + c.mx + '</div><div class="t5-big">?</div>'; }
  });
  G[53] = tryGame({
    num: 53, title: 'Code secret', tag: 'Trouve le code avec les indices', col: ['#c0392b', '#5e1610'], n: 3, unit: 'codes', sec: 120, lab: 'Code', hint: '● bon chiffre bien placé · ○ bon chiffre mal placé',
    make: function (L) {
      var n = L === 1 ? 3 : L === 2 ? 4 : 5, code = ''; for (var i = 0; i < n; i++) code += rnd(1, 6);
      return { key: code, code: code, len: n, opt: n + 3, pq: 'Code de ' + n + ' chiffres, de 1 à 6', ph0: new Array(n + 1).join('?'), show: code.split('').join(' '), sub: n + ' chiffres de 1 à 6' };
    },
    check: function (c, s) { return s.length !== c.len ? 'Il faut ' + c.len + ' chiffres' : /[^1-6]/.test(s) ? 'Seulement des chiffres de 1 à 6' : ''; },
    test: function (c, s) {
      var b = 0, w = 0, ca = {}, sa = {};
      for (var i = 0; i < s.length; i++) { if (s[i] === c.code[i]) b++; else { ca[c.code[i]] = (ca[c.code[i]] || 0) + 1; sa[s[i]] = (sa[s[i]] || 0) + 1; } }
      Object.keys(sa).forEach(function (d) { w += Math.min(sa[d], ca[d] || 0); });
      var mk = new Array(b + 1).join('●') + new Array(w + 1).join('○');
      var say = (b ? '● ' + b + ' bien placé' + (b > 1 ? 's' : '') : '') + (b && w ? ' · ' : '') + (w ? '○ ' + w + ' mal placé' + (w > 1 ? 's' : '') : '');
      return b === c.len ? { ok: 1, h: s + ' ✓' } : { msg: say || 'Aucun bon chiffre', h: s + ' ' + (mk || '—') };
    },
    view: function (c) { return '<div class="t5-code">' + c.code.split('').map(function () { return '<b>?</b>'; }).join('') + '</div><div class="t5-legend"><span>● bien placé</span><span>○ mal placé</span></div>'; }
  });

  // ====================================================================================================================
  // 54. Pyramide de nombres : chaque brique = la somme des deux briques du dessous
  // ====================================================================================================================
  function pyramide(L) {
    var rows = L === 1 ? 3 : L === 2 ? 3 : 4, base = [], i, j, P;
    for (i = 0; i < rows; i++) base.push(rnd(L === 3 ? 2 : 1, L === 1 ? 9 : 12));
    P = [base]; for (i = 1; i < rows; i++) { var r = []; for (j = 0; j < rows - i; j++) r.push(P[i - 1][j] + P[i - 1][j + 1]); P.push(r); }
    var show = P.map(function (r) { return r.map(function () { return 0; }); }), qr, qc, expl;
    var mode = L === 1 ? 'top' : L === 2 ? pick(['top', 'bas']) : pick(['top', 'bas', 'bas']);
    if (mode === 'top') { show[0] = show[0].map(function () { return 1; }); qr = rows - 1; qc = 0; expl = 'On additionne étage par étage jusqu\'au sommet'; }
    else { show[0] = show[0].map(function () { return 1; }); qc = pick([0, rows - 1]); show[0][qc] = 0; show[rows - 1][0] = 1; qr = 0; expl = 'On part du sommet et on retire ce qu\'apportent les autres briques'; }
    return { P: P, show: show, qr: qr, qc: qc, a: P[qr][qc], expl: expl, key: base.join(',') + mode + qc, pq: 'Quel nombre remplace le « ? » ?' };
  }
  function pyrHTML(c, reveal) {
    var h = '<div class="t5-pyr">';
    for (var r = c.P.length - 1; r >= 0; r--) {
      h += '<div>' + c.P[r].map(function (v, j) {
        var isQ = r === c.qr && j === c.qc;
        return isQ ? '<b class="' + (reveal ? 'ok' : 'q') + '">' + (reveal ? v : '?') + '</b>' : c.show[r][j] ? '<b>' + v + '</b>' : '<b class="no">' + (reveal ? v : '') + '</b>';
      }).join('') + '</div>';
    }
    return h + '</div>';
  }
  G[54] = numGame({
    num: 54, title: 'Pyramide de nombres', tag: 'Chaque brique = la somme des deux du dessous', col: ['#d35400', '#6e2c00'], n: 8, unit: 'pyramides', sec: 40, lab: 'Pyramide', hint: 'Chaque brique est la somme des deux briques juste en dessous',
    gen: pyramide, view: function (c) { return pyrHTML(c, false); }, rView: function (c) { return '<div class="t5-small">' + pyrHTML(c, true) + '</div>'; }
  });

  // ====================================================================================================================
  // 55. La balance des fruits : des équations en images
  // ====================================================================================================================
  var FRUITS = ['red-apple', 'banana', 'cherries', 'strawberry', 'grapes', 'lemon', 'pineapple', 'pear', 'peach', 'watermelon'];
  var FNAME = { 'red-apple': 'pomme', banana: 'banane', cherries: 'cerises', strawberry: 'fraise', grapes: 'raisin', lemon: 'citron', pineapple: 'ananas', pear: 'poire', peach: 'pêche', watermelon: 'pastèque' };
  function balance(L) {
    var f = shuf(FRUITS).slice(0, 3), a = rnd(2, 10), b = rnd(1, 9), c = rnd(1, 6), lines = [], q, ans, e;
    while (b === a) b = rnd(1, 9);
    var L1 = function (xs) { return xs; };
    lines.push({ t: [0, 0, 0], v: 3 * a });
    if (L === 1) { lines.push({ t: [0, 1], v: a + b }); q = pick([{ t: [1, 1], s: '+' }, { t: [0, 1, 1], s: '+' }]); ans = q.t.reduce(function (s, k) { return s + [a, b][k]; }, 0); e = FNAME[f[0]] + ' = ' + a + ', ' + FNAME[f[1]] + ' = ' + b; }
    else {
      lines.push({ t: [0, 1, 1], v: a + 2 * b }); lines.push({ t: [1, 2, 2], v: b + 2 * c });
      if (L === 2) { q = { t: [0, 1, 2], s: '+' }; ans = a + b + c; }
      else { q = { t: [0, 1, 2], s: 'x' }; ans = a + b * c; }
      e = FNAME[f[0]] + ' = ' + a + ', ' + FNAME[f[1]] + ' = ' + b + ', ' + FNAME[f[2]] + ' = ' + c + (L === 3 ? ' · la multiplication d\'abord !' : '');
    }
    return { f: f, lines: L1(lines), q: q, a: ans, expl: e, key: f.join() + a + b + c + L, pq: 'Regarde l\'écran : combien vaut la dernière ligne ?' };
  }
  function balHTML(c) {
    var img = function (k) { return '<img src="jeux/img/' + c.f[k] + '.webp" alt="">'; };
    var line = function (t, ops, right) { return '<div>' + t.map(function (k, i) { return (i ? '<em>' + (ops ? ops[i - 1] : '+') + '</em>' : '') + img(k); }).join('') + '<em>=</em><b>' + right + '</b></div>'; };
    var qops = c.q.s === 'x' ? ['+', '×'] : null;
    return '<div class="t5-bal">' + c.lines.map(function (l) { return line(l.t, null, l.v); }).join('') + line(c.q.t, qops, '<span>?</span>') + '</div>';
  }
  G[55] = numGame({
    num: 55, title: 'La balance des fruits', tag: 'Des équations en images', col: ['#27ae60', '#145a32'], n: 6, unit: 'énigmes', sec: 45, lab: 'Énigme', hint: 'Trouve la valeur de chaque fruit, ligne par ligne',
    gen: balance, view: balHTML, rView: function (c) { return '<div class="t5-small">' + balHTML(c) + '</div>'; }
  });

  // ====================================================================================================================
  // 56. Logique pure : vrai, faux ou on ne peut pas savoir
  // ====================================================================================================================
  var CR = [['zorbs', 'zorb'], ['glupis', 'glupi'], ['tralos', 'tralo'], ['miffes', 'miffe'], ['brouks', 'brouk'], ['plins', 'plin'], ['snoufs', 'snouf'], ['cracos', 'craco']];
  var PR = [
    ['sont bleus', 'est bleu', 'ne sont pas bleus', 'n\'est pas bleu'], ['savent nager', 'sait nager', 'ne savent pas nager', 'ne sait pas nager'],
    ['aiment le fromage', 'aime le fromage', 'n\'aiment pas le fromage', 'n\'aime pas le fromage'], ['ont trois yeux', 'a trois yeux', 'n\'ont pas trois yeux', 'n\'a pas trois yeux'],
    ['dorment le jour', 'dort le jour', 'ne dorment pas le jour', 'ne dort pas le jour'], ['portent un chapeau', 'porte un chapeau', 'ne portent pas de chapeau', 'ne porte pas de chapeau'],
    ['chantent faux', 'chante faux', 'ne chantent pas faux', 'ne chante pas faux'], ['savent voler', 'sait voler', 'ne savent pas voler', 'ne sait pas voler']
  ];
  var NM = ['Zig', 'Plop', 'Tilu', 'Mabo', 'Kiri', 'Fonzo', 'Lalo', 'Pim', 'Nouk', 'Bibo'];
  var ADJ = ['plus grand', 'plus rapide', 'plus âgé', 'plus fort'];
  var VFN = ['Vrai', 'Faux', 'On ne sait pas'];
  function logique(L) {
    var x = shuf(CR), p = shuf(PR), n = shuf(NM), X = x[0], Y = x[1], P = p[0], Q = p[1], N = n[0], prem, ask, r;
    var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    var T1 = [
      function () { prem = ['Tous les ' + X[0] + ' ' + P[0] + '.', N + ' est un ' + X[1] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 0; },
      function () { prem = ['Tous les ' + X[0] + ' ' + P[0] + '.', N + ' est un ' + X[1] + '.']; ask = N + ' ' + P[3] + ' ?'; r = 1; },
      function () { prem = ['Les ' + X[0] + ' ' + P[2] + '.', N + ' est un ' + X[1] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 1; },
      function () { prem = ['Tous les ' + X[0] + ' ' + P[0] + '.', N + ' ' + P[1] + '.']; ask = N + ' est un ' + X[1] + ' ?'; r = 2; }
    ];
    var cmp = function (k) { var a = ADJ[rnd(0, ADJ.length - 1)], ns = n.slice(0, k); return { a: a, ns: ns, prem: ns.slice(0, -1).map(function (s, i) { return s + ' est ' + a + ' que ' + ns[i + 1] + '.'; }) }; };
    var T2 = [
      function () { prem = ['Tous les ' + X[0] + ' sont des ' + Y[0] + '.', 'Tous les ' + Y[0] + ' ' + P[0] + '.', N + ' est un ' + X[1] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 0; },
      function () { prem = ['Tous les ' + X[0] + ' ' + P[0] + '.', N + ' ' + P[3] + '.']; ask = N + ' est un ' + X[1] + ' ?'; r = 1; },
      function () { prem = ['Certains ' + X[0] + ' ' + P[0] + '.', N + ' est un ' + X[1] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 2; },
      function () { var c = cmp(3); prem = c.prem; ask = c.ns[2] + ' est ' + c.a + ' que ' + c.ns[0] + ' ?'; r = 1; },
      function () { var c = cmp(3); prem = c.prem; ask = c.ns[0] + ' est ' + c.a + ' que ' + c.ns[2] + ' ?'; r = 0; }
    ];
    var T3 = [
      function () { var a = ADJ[rnd(0, ADJ.length - 1)]; prem = [n[0] + ' est ' + a + ' que ' + n[1] + '.', n[0] + ' est ' + a + ' que ' + n[2] + '.']; ask = n[1] + ' est ' + a + ' que ' + n[2] + ' ?'; r = 2; },
      function () { var c = cmp(4); prem = shuf(c.prem); ask = c.ns[3] + ' est ' + c.a + ' que ' + c.ns[1] + ' ?'; r = 1; },
      function () { prem = ['Tous les ' + X[0] + ' sont des ' + Y[0] + '.', 'Certains ' + Y[0] + ' ' + P[0] + '.', N + ' est un ' + X[1] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 2; },
      function () { prem = ['Si ' + N + ' ' + P[1] + ', alors ' + N + ' ' + Q[1] + '.', N + ' ' + Q[3] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 1; },
      function () { prem = ['Si ' + N + ' ' + P[1] + ', alors ' + N + ' ' + Q[1] + '.', N + ' ' + Q[1] + '.']; ask = N + ' ' + P[1] + ' ?'; r = 2; },
      function () { prem = ['Tous les ' + X[0] + ' ' + P[0] + '.', 'Les ' + Y[0] + ' ' + P[2] + '.', N + ' est un ' + Y[1] + '.']; ask = N + ' est un ' + X[1] + ' ?'; r = 1; }
    ];
    pick(L === 1 ? T1 : L === 2 ? T2.concat(T1.slice(3)) : T3)();
    var why = r === 0 ? 'C\'est forcément vrai' : r === 1 ? 'C\'est forcément faux' : 'Les phrases ne permettent pas de le savoir';
    return { prem: prem.map(cap), ask: ask, cor: r, why: why, key: prem.join() + ask };
  }
  G[56] = {
    num: 56, title: 'Logique pure', tag: 'Vrai, faux ou on ne peut pas savoir ?', kind: 'qcm', col: ['#34495e', '#17202a'], n: 10, unit: 'questions', sec: 25, own: true, quiet: true, hint: 'Crois seulement ce qui est écrit, rien de plus',
    prep: function () { T().gst = { used: {} }; },
    ask: function () {
      var t = T(), g = t.gst, c, k = 0; resetQ();
      do { c = logique(lvl()); k++; } while (c.key != null && (g.used[c.key] || seenP(c.key)) && k < 40); if (c.key != null) g.used[c.key] = 1;
      t.cur = c; setQ((+t.cfg.sec || 25) * 1000);
      return { kind: 'qcm', clues: c.prem, q: c.ask, ch: VFN, lab: 'Question ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || typeof v !== 'number' || v < 0 || v > 2) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: answeredL,
    qView: function () { var c = T().cur; return '<div class="t5-prem">' + c.prem.map(function (s) { return '<div>' + esc(s) + '</div>'; }).join('') + '</div><div class="t3-prop t5-ask">' + esc(c.ask) + '</div>' + tiles(VFN, ' t5-three3') + cntBox; },
    score: function () { var c = T().cur; return qcmScore(VFN[c.cor], c.why); },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 57. Casse-tête du temps : jours, heures, mois
  // ====================================================================================================================
  var JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var hm = function (m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60), mn = m % 60; return h + ' h ' + (mn < 10 ? '0' : '') + mn; };
  var capF = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  function temps(L) {
    var q, a, d, ch, j = rnd(0, 6), k, m;
    var dayCh = function (ans) { var i = JOURS.indexOf(ans), o = shuf([1, 2, 3, 5, 6]).slice(0, 3).map(function (s) { return JOURS[(i + s) % 7]; }); return o.concat([ans]); };
    var hourCh = function (ans) { var o = shuf([-60, 60, -10, 10, -5, 5, 30, -30]).slice(0, 3).map(function (s) { return hm(ans + s); }); return o.concat([hm(ans)]); };
    var monCh = function (ans) { var i = MOIS.indexOf(ans), o = shuf([1, 2, 10, 11, 3]).slice(0, 3).map(function (s) { return MOIS[(i + s) % 12]; }); return o.concat([ans]); };
    var g = L === 1 ? pick(['jplus', 'hier', 'heure', 'mois']) : L === 2 ? pick(['jplus2', 'avant', 'film', 'mois2', 'heure2']) : pick(['cent', 'date', 'sur', 'minuit', 'ecart']);
    if (g === 'jplus') { d = rnd(1, 6); q = 'Aujourd\'hui, c\'est ' + JOURS[j] + '. Quel jour serons-nous dans ' + d + ' jour' + (d > 1 ? 's' : '') + ' ?'; a = JOURS[(j + d) % 7]; ch = dayCh(a); }
    else if (g === 'hier') { q = 'Hier, c\'était ' + JOURS[j] + '. Quel jour serons-nous demain ?'; a = JOURS[(j + 2) % 7]; ch = dayCh(a); }
    else if (g === 'heure') { m = rnd(8, 20) * 60 + rnd(0, 11) * 5; d = rnd(2, 11) * 5; q = 'Il est ' + hm(m) + '. Quelle heure sera-t-il dans ' + d + ' minutes ?'; a = hm(m + d); ch = hourCh(m + d); }
    else if (g === 'mois') { k = rnd(0, 11); d = rnd(2, 5); q = 'Nous sommes en ' + MOIS[k] + '. Quel mois serons-nous dans ' + d + ' mois ?'; a = MOIS[(k + d) % 12]; ch = monCh(a); }
    else if (g === 'jplus2') { d = rnd(8, 25); q = 'Aujourd\'hui, c\'est ' + JOURS[j] + '. Quel jour serons-nous dans ' + d + ' jours ?'; a = JOURS[(j + d) % 7]; ch = dayCh(a); }
    else if (g === 'avant') { q = 'Avant-hier, c\'était ' + JOURS[j] + '. Quel jour serons-nous après-demain ?'; a = JOURS[(j + 4) % 7]; ch = dayCh(a); }
    else if (g === 'film') { m = rnd(18, 21) * 60 + rnd(0, 11) * 5; d = rnd(80, 150); d -= d % 5; q = 'Un film commence à ' + hm(m) + ' et dure ' + Math.floor(d / 60) + ' h ' + (d % 60 < 10 ? '0' : '') + (d % 60) + '. À quelle heure finit-il ?'; a = hm(m + d); ch = hourCh(m + d); }
    else if (g === 'mois2') { k = rnd(0, 11); d = rnd(7, 20); q = 'Nous sommes en ' + MOIS[k] + '. Quel mois serons-nous dans ' + d + ' mois ?'; a = MOIS[(k + d) % 12]; ch = monCh(a); }
    else if (g === 'heure2') { m = rnd(7, 19) * 60 + rnd(0, 59); d = rnd(70, 200); q = 'Il est ' + hm(m) + '. Quelle heure sera-t-il dans ' + Math.floor(d / 60) + ' h ' + (d % 60 < 10 ? '0' : '') + (d % 60) + ' ?'; a = hm(m + d); ch = hourCh(m + d); }
    else if (g === 'cent') { d = rnd(30, 200); q = 'Aujourd\'hui, c\'est ' + JOURS[j] + '. Quel jour serons-nous dans ' + d + ' jours ?'; a = JOURS[(j + d) % 7]; ch = dayCh(a); }
    else if (g === 'date') { d = rnd(9, 30); q = 'Le 1er du mois est un ' + JOURS[j] + '. Quel jour de la semaine sera le ' + d + ' ?'; a = JOURS[(j + d - 1) % 7]; ch = dayCh(a); }
    else if (g === 'sur') { q = 'Le surlendemain d\'hier, c\'est ' + JOURS[j] + '. Quel jour sommes-nous aujourd\'hui ?'; a = JOURS[(j + 6) % 7]; ch = dayCh(a); }
    else if (g === 'minuit') { m = 22 * 60 + rnd(0, 23) * 5; d = rnd(95, 250); d -= d % 5; q = 'Il est ' + hm(m) + '. Quelle heure sera-t-il dans ' + Math.floor(d / 60) + ' h ' + (d % 60 < 10 ? '0' : '') + (d % 60) + ' ?'; a = hm(m + d); ch = hourCh(m + d); }
    else { m = rnd(8, 16) * 60 + rnd(0, 59); d = rnd(45, 170); q = 'Combien de minutes entre ' + hm(m) + ' et ' + hm(m + d) + ' ?'; a = d + ' min'; ch = shuf([d - 10, d + 10, d - 20, d + 20, d + 60, d - 60].filter(function (x) { return x > 0; })).slice(0, 3).map(function (x) { return x + ' min'; }).concat([a]); }
    ch = shuf(ch).map(capF); a = capF(a);
    return { q: q, ch: ch, cor: ch.indexOf(a), a: a, key: q };
  }
  G[57] = {
    num: 57, title: 'Casse-tête du temps', tag: 'Jours, heures et calendrier', kind: 'qcm', col: ['#f39c12', '#7e5109'], n: 10, unit: 'questions', sec: 20, own: true, quiet: true, hint: 'Compte bien les jours et les minutes',
    prep: function () { T().gst = { used: {} }; },
    ask: function () {
      var t = T(), g = t.gst, c, k = 0; resetQ();
      do { c = temps(lvl()); k++; } while (c.key != null && (g.used[c.key] || seenP(c.key)) && k < 40); if (c.key != null) g.used[c.key] = 1;
      t.cur = c; setQ((+t.cfg.sec || 20) * 1000);
      return { kind: 'qcm', q: c.q, ch: c.ch, lab: 'Question ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || typeof v !== 'number' || v < 0 || v > 3) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: answeredL,
    qView: function () { var c = T().cur; return '<div class="t3-prop t5-ask">' + esc(c.q) + '</div>' + tiles(c.ch) + cntBox; },
    score: function () { var c = T().cur; return qcmScore(c.a, ''); },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 59. Compte les formes : observation
  // ====================================================================================================================
  var SH = [{ k: 'c', pl: 'ronds', sg: 'rond', f: 0 }, { k: 's', pl: 'carrés', sg: 'carré', f: 0 }, { k: 't', pl: 'triangles', sg: 'triangle', f: 0 }, { k: 'e', pl: 'étoiles', sg: 'étoile', f: 1 }];
  var CO = [{ h: '#e8505b', m: 'rouges', f: 'rouges', sm: 'rouge', sf: 'rouge' }, { h: '#3b82f6', m: 'bleus', f: 'bleues', sm: 'bleu', sf: 'bleue' }, { h: '#f2b01e', m: 'jaunes', f: 'jaunes', sm: 'jaune', sf: 'jaune' }, { h: '#22a861', m: 'verts', f: 'vertes', sm: 'vert', sf: 'verte' }, { h: '#a259e6', m: 'violets', f: 'violettes', sm: 'violet', sf: 'violette' }];
  function formes(L) {
    var ns = L === 1 ? 3 : 4, nc = L === 1 ? 3 : L === 2 ? 4 : 5, N = L === 1 ? 14 : L === 2 ? 22 : 30, sh = shuf(SH).slice(0, ns), co = shuf(CO).slice(0, nc);
    var cols = L === 3 ? 10 : 8, rws = L === 3 ? 4 : L === 2 ? 4 : 3, cells = shuf(Array.from({ length: cols * rws }, function (_, i) { return i; })).slice(0, N);
    var items = cells.map(function (cl) { return { s: pick(sh), c: pick(co), x: (cl % cols + 0.5) / cols, y: (Math.floor(cl / cols) + 0.5) / rws, r: rnd(-25, 25), z: 0.8 + Math.random() * 0.35 }; });
    var ts = pick(sh), tc = pick(co), allC = L === 3 && Math.random() < 0.35;
    if (!items.some(function (it) { return it.s === ts && (allC || it.c === tc); })) { items[0].s = ts; items[0].c = tc; }
    var n = items.filter(function (it) { return it.s === ts && (allC || it.c === tc); }).length;
    var lab = allC ? ts.pl + ' en tout' : ts.pl + ' ' + (ts.f ? tc.f : tc.m);
    return { items: items, cols: cols, rws: rws, a: n, lab: lab, ts: ts, tc: allC ? null : tc, key: null, pq: 'Combien de ' + lab + ' ?', expl: n + ' ' + (n > 1 ? lab : allC ? ts.sg + ' en tout' : ts.sg + ' ' + (ts.f ? tc.sf : tc.sm)) };
  }
  function shapeSVG(c, hi) {
    var W = 1600, H = c.rws * 190, cw = W / c.cols, ch = H / c.rws, s = Math.min(cw, ch) * 0.36;
    var g = c.items.map(function (it) {
      var x = it.x * W, y = it.y * H, r = s * it.z, f = it.c.h, on = hi && it.s === c.ts && (!c.tc || it.c === c.tc), op = hi && !on ? ' opacity="0.18"' : '', d;
      if (it.s.k === 'c') d = '<circle cx="0" cy="0" r="' + r + '" fill="' + f + '"/>';
      else if (it.s.k === 's') d = '<rect x="' + (-r * 0.9) + '" y="' + (-r * 0.9) + '" width="' + (r * 1.8) + '" height="' + (r * 1.8) + '" rx="' + (r * 0.15) + '" fill="' + f + '"/>';
      else if (it.s.k === 't') d = '<path d="M0 ' + (-r) + 'L' + (r * 0.95) + ' ' + (r * 0.75) + 'L' + (-r * 0.95) + ' ' + (r * 0.75) + 'Z" fill="' + f + '"/>';
      else { var p = []; for (var i = 0; i < 10; i++) { var a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r * 1.05; p.push((Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr).toFixed(1)); } d = '<path d="M' + p.join('L') + 'Z" fill="' + f + '"/>'; }
      return '<g transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') rotate(' + it.r + ')"' + op + '>' + d + '</g>';
    }).join('');
    return '<svg class="t5-svg" viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>';
  }
  G[59] = numGame({
    num: 59, title: 'Compte les formes', tag: 'Observe bien avant de répondre', col: ['#e84393', '#7a1d4c'], n: 8, unit: 'tableaux', sec: 20, lab: 'Tableau', hint: 'Compte vite… et sans te tromper',
    gen: formes,
    view: function (c) { return '<div class="tv-mid t5-ask2">Combien de ' + esc(c.lab) + ' ?</div>' + shapeSVG(c, false); },
    rView: function (c) { return '<div class="t5-small">' + shapeSVG(c, true) + '</div>'; }
  });


  // ====================================================================================================================
  // Affaires (Enquête) et pièces (Escape game) fabriquées : 600 de chaque, toujours les mêmes d'une fois sur l'autre
  // (graine fixe), pour que la mémoire de chaque profil sache lesquelles il a déjà jouées.
  // ====================================================================================================================
  function seeded(n) { var a = n * 2654435761 >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function sPick(r, a) { return a[Math.floor(r() * a.length)]; }
  function sShuf(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  var AFF = [['Le collier a disparu', 'le collier'], ['La couronne s\'est envolée', 'la couronne'], ['Le trophée a disparu', 'le trophée'], ['Les clés sont introuvables', 'les clés'],
    ['La tarte aux pommes a été dévorée', 'la tarte'], ['Le vase a été brisé', 'le vase'], ['La tablette a été cachée', 'la tablette'], ['Le diamant a disparu', 'le diamant'],
    ['La recette secrète a été copiée', 'la recette'], ['Le dernier croissant a été mangé', 'le croissant'], ['La télécommande a disparu', 'la télécommande'], ['Le tableau a été taché', 'le tableau'],
    ['Les bonbons ont été volés', 'les bonbons'], ['La partition a été déchirée', 'la partition'], ['Le gâteau d\'anniversaire a été entamé', 'le gâteau'], ['Le ballon a été crevé', 'le ballon'],
    ['La médaille d\'or a disparu', 'la médaille'], ['Le robot a été démonté', 'le robot'], ['La cage du perroquet a été ouverte', 'la cage'], ['Le coffre a été ouvert', 'le coffre'],
    ['La boîte à bijoux a été vidée', 'la boîte à bijoux'], ['Le chapeau du magicien a disparu', 'le chapeau'], ['La console de jeux a disparu', 'la console'], ['Le journal intime a été lu', 'le journal'],
    ['La statue a été déplacée', 'la statue'], ['Le pot de confiture a été vidé', 'le pot de confiture'], ['Le violon a disparu', 'le violon'], ['La carte au trésor a été volée', 'la carte au trésor']];
  var SUS = [['Le Colonel', '🎖️'], ['La Comtesse', '👒'], ['Le Jardinier', '🌱'], ['La Cuisinière', '🍳'], ['Le Docteur', '🩺'], ['Le Majordome', '🎩'], ['La Professeure', '📚'], ['Le Facteur', '✉️'],
    ['La Pianiste', '🎹'], ['Le Boulanger', '🥖'], ['La Pilote', '✈️'], ['Le Magicien', '🪄'], ['La Peintre', '🎨'], ['Le Clown', '🤡'], ['La Danseuse', '🩰'], ['Le Pêcheur', '🎣'], ['La Fleuriste', '💐'],
    ['L\'Astronaute', '🚀'], ['La Photographe', '📷'], ['Le Garagiste', '🔧'], ['La Bibliothécaire', '📖'], ['Le Footballeur', '⚽'], ['La Coiffeuse', '✂️'], ['La Chanteuse', '🎤'], ['Le Pirate', '🏴‍☠️'], ['La Vétérinaire', '🐾']];
  var LIEUX = ['la cuisine', 'le jardin', 'le salon', 'la bibliothèque', 'le garage', 'la cave', 'le grenier', 'la véranda', 'le bureau', 'la salle de jeux'];
  var AILLEURS = ['au marché', 'à la piscine', 'au cinéma', 'chez le dentiste', 'à la gare', 'au stade', 'à la mairie', 'au restaurant', 'à la boulangerie', 'au concert'];
  var TRACES = [['de la farine', 'à la farine'], ['des poils de chat', 'aux poils de chat'], ['du pollen de fleurs', 'au pollen'], ['de la peinture fraîche', 'à la peinture'], ['des plumes', 'aux plumes'], ['de la poussière de craie', 'à la craie'], ['du sable', 'au sable'], ['des miettes de pain', 'au pain']];
  function oneCase(i) {
    var r = seeded(1000 + i), af = AFF[i % AFF.length], sus = sShuf(r, SUS).slice(0, 5), cul = Math.floor(r() * 5), h = 9 + Math.floor(r() * 11), lieu = sPick(r, LIEUX);
    var hh = function (x) { return x + ' h'; }, clues = [], innocents = [0, 1, 2, 3, 4].filter(function (k) { return k !== cul; });
    var first = 'Les faits : entre ' + hh(h) + ' et ' + hh(h + 1) + ', dans ' + lieu + '.';
    var alibis = [
      function (x) { return x + ' était ' + sPick(r, AILLEURS) + ' devant tout le monde de ' + hh(h - 1) + ' à ' + hh(h + 2) + '.'; },
      function (x) { return x + ' est sur une photo prise en ville à ' + h + ' h 30.'; },
      function (x) { return x + ' était en appel vidéo de ' + hh(h) + ' à ' + hh(h + 1) + ' : c\'est enregistré.'; },
      function (x) { return 'Un taxi a déposé ' + x.charAt(0).toLowerCase() + x.slice(1) + ' à ' + hh(h + 2) + ', après les faits.'; },
      function (x) { return 'Tout le monde a entendu ' + x.charAt(0).toLowerCase() + x.slice(1) + ' ronfler de ' + hh(h - 1) + ' à ' + hh(h + 2) + '.'; }
    ];
    if (r() < 0.4) {   // la clé : seuls deux suspects pouvaient entrer, l'un des deux a un alibi
      var other = innocents[Math.floor(r() * 4)], three = innocents.filter(function (k) { return k !== other; });
      var holders = r() < 0.5 ? [cul, other] : [other, cul];
      clues.push('Seuls ' + sus[holders[0]][0].replace(/^L/, 'l') + ' et ' + sus[holders[1]][0].replace(/^L/, 'l') + ' ont la clé ' + (/^le /.test(lieu) ? 'du ' + lieu.slice(3) : 'de ' + lieu) + '.');
      clues.push('La porte n\'a pas été forcée.');
      clues.push(sPick(r, alibis)(sus[other][0]));
      var t3 = sPick(r, TRACES); clues.push('On a retrouvé ' + t3[0] + ' dans ' + lieu + '.');
      clues = sShuf(r, clues);   // les trois autres n'ont pas la clé
    } else {
      var tr = sPick(r, TRACES), al = sShuf(r, alibis);
      clues.push('On a retrouvé ' + tr[0] + ' dans ' + lieu + '.');
      innocents.forEach(function (k, j) { clues.push(j === 3 ? sus[k][0] + ' est allergique ' + tr[1] + ' : impossible d\'y toucher.' : al[j](sus[k][0])); });
      clues = sShuf(r, clues);
    }
    return { id: 'g22:' + i, t: af[0], cul: cul, s: sus, c: [first].concat(clues) };
  }
  // Escape : chaque indice donne un chiffre
  var FACTS = [['Nombre de pattes d\'un insecte', 6], ['Nombre de côtés d\'un hexagone', 6], ['Nombre de couleurs d\'un feu tricolore', 3], ['Nombre de roues d\'un tricycle', 3], ['Nombre d\'anneaux olympiques', 5],
    ['Nombre de jours d\'un week-end', 2], ['Nombre de saisons', 4], ['Nombre de mois qui commencent par J', 3], ['Nombre de notes de musique (do, ré, mi…)', 7], ['Nombre de faces d\'un dé', 6],
    ['Face opposée au 3 sur un dé', 4], ['Face opposée au 1 sur un dé', 6], ['Nombre de couleurs de l\'arc-en-ciel', 7], ['Nombre de lettres du mot CHAT', 4], ['Nombre de voyelles du mot OISEAU', 5],
    ['Nombre de pattes d\'un oiseau', 2], ['Nombre d\'yeux d\'un cyclope', 1], ['Nombre de bosses d\'un chameau', 2], ['Nombre de cornes d\'une licorne', 1], ['Nombre de joueurs au tennis en simple', 2],
    ['Nombre de doigts d\'une main', 5], ['Nombre de pieds d\'un trépied', 3], ['Nombre d\'ailes d\'un papillon', 4], ['Nombre de mousquetaires dans le titre du roman', 3], ['Nombre de petits cochons du conte', 3],
    ['Nombre de nains de Blanche-Neige', 7], ['Nombre de côtés d\'un pentagone', 5], ['Nombre de planètes plus proches du Soleil que la Terre', 2], ['Nombre de roues d\'une moto', 2], ['Nombre de chiffres du nombre 1000', 4],
    ['Nombre de pattes d\'un serpent', 0], ['Nombre de bosses d\'un dromadaire', 1], ['Nombre de lettres du mot ZÈBRE', 5], ['Nombre de mois de 30 jours', 4], ['Nombre de faces d\'une pyramide à base carrée', 5],
    ['Nombre de sommets d\'un cube', 8], ['Nombre de tentacules d\'une pieuvre', 8], ['Nombre de pattes d\'une araignée', 8], ['Nombre de jours d\'une semaine', 7], ['Nombre de couleurs du drapeau français', 3],
    ['Nombre de lettres du mot PARIS', 5], ['Nombre de pattes d\'une vache', 4], ['Nombre de zéros dans mille', 3], ['Nombre de zéros dans un million', 6], ['Nombre de cœurs d\'une pieuvre', 3],
    ['Nombre de côtés d\'un carré', 4], ['Nombre de côtés d\'un octogone', 8], ['Nombre de lettres du mot ÉCOLE', 5], ['Nombre de voyelles du mot CAHIER', 3], ['Nombre de lunes de la Terre', 1],
    ['Nombre de roues d\'un vélo', 2], ['Nombre de joueurs d\'une équipe de volley sur le terrain', 6], ['Nombre de branches d\'une étoile de mer (le plus souvent)', 5], ['Nombre de lettres du mot ZÉRO', 4], ['Nombre de doigts d\'une main, sans le pouce', 4],
    ['Nombre de lettres du mot NEUF', 4], ['Nombre de syllabes du mot ÉLÉPHANT', 3], ['Nombre de syllabes du mot CHOCOLAT', 3], ['Nombre de syllabes du mot PAPILLON', 3], ['Nombre de syllabes du mot CROCODILE', 3],
    ['Nombre de jambes d\'un tabouret à trois pieds', 3], ['Nombre de minutes dans un dixième d\'heure', 6], ['Nombre d\'heures dans un quart de journée', 6], ['Nombre de mois dans un trimestre', 3], ['Nombre de semaines dans un mois de février de 28 jours', 4]];
  var ROOMN = ['Le grenier', 'La cave', 'Le laboratoire', 'Le bateau pirate', 'La pyramide', 'Le château', 'La fusée', 'Le musée', 'La bibliothèque', 'Le sous-marin', 'La cabane', 'Le train fantôme', 'La salle des coffres', 'Le phare', 'L\'igloo', 'La serre', 'Le cirque', 'La grotte', 'La tour de l\'horloge', 'Le manoir'];
  function oneRoom(i) {
    var r = seeded(5000 + i), f = sShuf(r, FACTS), c = [];
    for (var k = 0; c.length < 3 && k < f.length; k++) { var x = f[k]; if (!c.some(function (y) { return y[1] === x[1]; }) || r() < 0.3) c.push(x); }
    if (r() < 0.45) {   // un calcul à la place d'un fait
      var a = 2 + Math.floor(r() * 7), b = 1 + Math.floor(r() * (a - 1)), op = r() < 0.5;
      c[2] = op && a + b <= 9 ? ['Résultat de ' + a + ' + ' + b, a + b] : ['Résultat de ' + a + ' − ' + b, a - b];
    }
    return { id: 'g20:' + i, t: ROOMN[i % ROOMN.length], c: c };
  }
  var GG = root.SALLE.gen = root.SALLE.gen || {};
  GG.cases2 = []; GG.rooms2 = [];
  for (var gi = 0; gi < 600; gi++) { GG.cases2.push(oneCase(gi)); GG.rooms2.push(oneRoom(gi)); }

  // ====================================================================================================================
  // Réglages avant lancement
  // ====================================================================================================================
  var N = function (a, d) { return opt('n', 'Nombre de questions', a, d); };
  K[48] = ['diff', 'n', 'sec']; O[48] = { diff: DIFF, n: opt('n', 'Nombre de suites', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps par suite', sec([20, 30, 45]), '30') };
  K[49] = ['diff', 'n', 'sec']; O[49] = { diff: DIFF, n: opt('n', 'Nombre de tirages', ['3', '4', '6'], '4'), sec: opt('sec', 'Temps par tirage', sec([45, 75, 120]), '75') };
  K[50] = ['diff', 'n', 'sec']; O[50] = { diff: DIFF, n: opt('n', 'Nombre de calculs', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps par calcul', sec([15, 20, 30]), '20') };
  K[51] = ['diff', 'n', 'sec']; O[51] = { diff: DIFF, n: opt('n', 'Nombre d\'énigmes', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps par énigme', sec([30, 45, 60]), '45') };
  K[52] = ['diff', 'n', 'sec']; O[52] = { diff: DIFF, n: opt('n', 'Nombre de nombres', ['2', '3', '5'], '3'), sec: opt('sec', 'Temps par nombre', sec([45, 60, 90]), '60') };
  K[53] = ['diff', 'n', 'sec']; O[53] = { diff: DIFF, n: opt('n', 'Nombre de codes', ['2', '3', '4'], '3'), sec: opt('sec', 'Temps par code', sec([90, 120, 180]), '120') };
  K[54] = ['diff', 'n', 'sec']; O[54] = { diff: DIFF, n: opt('n', 'Nombre de pyramides', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps par pyramide', sec([25, 40, 60]), '40') };
  K[55] = ['diff', 'n', 'sec']; O[55] = { diff: DIFF, n: opt('n', 'Nombre d\'énigmes', ['4', '6', '10'], '6'), sec: opt('sec', 'Temps par énigme', sec([30, 45, 60]), '45') };
  K[56] = ['diff', 'n', 'sec']; O[56] = { diff: DIFF, n: N(['6', '10', '15'], '10'), sec: opt('sec', 'Temps par question', sec([15, 25, 35]), '25') };
  K[57] = ['diff', 'n', 'sec']; O[57] = { diff: DIFF, n: N(['6', '10', '15'], '10'), sec: opt('sec', 'Temps par question', sec([15, 20, 30]), '20') };
  K[58] = ['diff', 'n', 'sec']; O[58] = { diff: DIFF, n: opt('n', 'Nombre de mots', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps par mot', sec([25, 40, 60]), '40') };
  K[59] = ['diff', 'n', 'sec']; O[59] = { diff: DIFF, n: opt('n', 'Nombre de tableaux', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps par tableau', sec([15, 20, 30]), '20') };

  var Mf = 'Montserrat,Inter,sans-serif';
  var css = [
    '#telRoot .t5-seq{display:flex;flex-wrap:wrap;gap:1.6cqw;justify-content:center;align-items:center;max-width:94cqw;flex:none}#telRoot .t5-seq b{min-width:11cqw;padding:2cqh 1.6cqw;border-radius:2cqw;background:#fff;color:#14204d;font:900 clamp(30px,6cqw,120px) ' + Mf + ';box-shadow:0 .7cqh 0 rgba(0,0,0,.25)}#telRoot .t5-seq b.q{background:#ffd23f}#telRoot .t5-seq b.ok{background:#3ddc84}#telRoot .t5-seq.sm b{min-width:6cqw;padding:.8cqh 1cqw;font-size:clamp(18px,2.8cqw,50px)}',
    '#telRoot .t5-cible{font:900 clamp(70px,20cqh,230px) ' + Mf + ';color:#ffd23f;line-height:1;text-shadow:0 1cqh 0 rgba(0,0,0,.3)}#telRoot .t5-plq{display:flex;gap:1.4cqw;flex-wrap:wrap;justify-content:center}#telRoot .t5-plq b{min-width:10cqw;padding:1.6cqh 1cqw;border-radius:1.6cqw;background:#fff;color:#14204d;font:900 clamp(26px,5cqw,90px) ' + Mf + ';box-shadow:0 .6cqh 0 rgba(0,0,0,.25)}#telRoot .t5-plq b.big{background:#4f8cff;color:#fff}',
    '#telRoot .t5-eq{font:900 clamp(40px,7.4cqw,150px) ' + Mf + ';letter-spacing:.02em;white-space:nowrap}#telRoot .t5-eq i{font-style:normal;display:inline-block;background:#ffd23f;color:#14204d;border-radius:1.4cqw;padding:0 1.2cqw;margin:0 .6cqw}',
    '#telRoot .t3-tiles.t5-ops>div{font-size:clamp(36px,6cqw,110px)!important}#telRoot .t3-tiles.t5-three3{grid-template-columns:1fr 1fr 1fr}',
    '#telRoot .t5-enig{max-width:90cqw;font-style:normal}#telRoot .t5-hint{font:900 clamp(22px,3.6cqw,64px) ' + Mf + ';color:#ffd23f;letter-spacing:.06em;min-height:1.2em}',
    '#telRoot .t5-three{display:flex;gap:2cqw;flex-wrap:wrap;justify-content:center}#telRoot .t5-three b{padding:2.4cqh 3cqw;border-radius:2cqw;font:900 clamp(28px,5.4cqw,100px) ' + Mf + ';color:#fff;box-shadow:0 .7cqh 0 rgba(0,0,0,.25)}#telRoot .t5-three .k0{background:#e8505b}#telRoot .t5-three .k1{background:#3b82f6}#telRoot .t5-three .k2{background:#22a861}#telRoot .t5-qm{font:900 clamp(60px,14cqh,170px) ' + Mf + ';color:#ffd23f;line-height:1}',
    '#telRoot .t5-big{font:900 clamp(110px,34cqh,400px) ' + Mf + ';color:#ffd23f;line-height:1;text-shadow:0 1cqh 0 rgba(0,0,0,.3)}',
    '#telRoot .t5-code{display:flex;gap:1.6cqw}#telRoot .t5-code b{width:11cqw;height:11cqw;border-radius:50%;background:#fff;color:#14204d;display:grid;place-items:center;font:900 clamp(40px,7cqw,130px) ' + Mf + ';box-shadow:0 .7cqh 0 rgba(0,0,0,.25)}#telRoot .t5-legend{display:flex;gap:3cqw;font:800 clamp(16px,2.4cqw,42px) ' + Mf + ';color:#c4d0ff}',
    '#telRoot .t5-pyr{display:flex;flex-direction:column;align-items:center;gap:1cqh}#telRoot .t5-pyr>div{display:flex;gap:1cqw}#telRoot .t5-pyr b{width:11cqw;height:9cqh;min-height:40px;border-radius:1.4cqw;background:#fff;color:#14204d;display:grid;place-items:center;font:900 clamp(22px,4.4cqw,80px) ' + Mf + ';box-shadow:0 .6cqh 0 rgba(0,0,0,.25)}#telRoot .t5-pyr b.no{background:rgba(255,255,255,.22);color:#fff}#telRoot .t5-pyr b.q{background:#ffd23f}#telRoot .t5-pyr b.ok{background:#3ddc84}',
    '#telRoot .t5-bal{display:flex;flex-direction:column;gap:1.4cqh;align-items:center}#telRoot .t5-bal>div{display:flex;align-items:center;gap:1cqw;background:rgba(255,255,255,.12);border-radius:2cqw;padding:1cqh 2cqw}#telRoot .t5-bal img{width:min(8cqw,10cqh);height:min(8cqw,10cqh)}#telRoot .t5-bal em{font:900 clamp(24px,4.4cqw,80px) ' + Mf + ';font-style:normal;color:#c4d0ff}#telRoot .t5-bal b{font:900 clamp(28px,5cqw,92px) ' + Mf + ';min-width:7cqw}#telRoot .t5-bal b span{color:#ffd23f}',
    '#telRoot .t5-prem{display:flex;flex-direction:column;gap:1cqh;width:min(90cqw,1500px)}#telRoot .t5-prem div{background:#fff;color:#14204d;border-radius:1.6cqw;padding:1.4cqh 2cqw;font:800 clamp(18px,2.8cqw,50px) ' + Mf + ';text-align:left}#telRoot .t5-ask{font-size:clamp(24px,4cqw,72px)!important}',
    '#telRoot .t5-svg{width:min(94cqw,150cqh);height:auto;max-height:52cqh;background:rgba(255,255,255,.94);border-radius:2cqw}#telRoot .t5-ask2{font-size:clamp(24px,4cqw,70px);color:#fff}',
    '#telRoot .bt-bonus{background:#ffd23f;color:#3a2600;border-radius:99px;padding:.8cqh 2.4cqw;font:900 clamp(18px,2.6cqw,46px) ' + Mf + ';animation:tvPop .9s ease-in-out infinite alternate}#telRoot .bt-hint{font:900 clamp(22px,3.6cqw,64px) ' + Mf + ';color:#ffd23f;letter-spacing:.05em;min-height:1.25em;text-align:center;max-width:92cqw}',
    '#telRoot .bt-ch>div{display:flex;flex-direction:column;justify-content:center;gap:.6cqh;padding:1.6cqh 1.6cqw!important}#telRoot .bt-ch b{font:900 clamp(18px,2.8cqw,50px) ' + Mf + ';line-height:1.1}#telRoot .bt-ch small{font:700 clamp(14px,1.9cqw,34px) ' + Mf + ';opacity:.85}',
    '#telRoot .st-wrap{flex:1;display:flex;align-items:center;justify-content:center;gap:4cqw;min-height:0}#telRoot .st-card{width:min(42cqw,620px);background:#fff;color:#14204d;border-radius:2.6cqw;padding:3cqh 2.4cqw 3.4cqh;text-align:center;position:relative;box-shadow:0 1.4cqh 0 rgba(0,0,0,.28),0 0 12cqw rgba(255,210,63,.4);animation:tvPop .5s ease-out}',
    '#telRoot .st-star{position:absolute;top:-8cqh;left:50%;transform:translateX(-50%);width:16cqh;height:16cqh;background:#ffd23f;clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);animation:stSpin 1.2s ease-in-out infinite alternate}@keyframes stSpin{from{transform:translateX(-50%) rotate(-12deg) scale(.92)}to{transform:translateX(-50%) rotate(12deg) scale(1.08)}}#telRoot .st-card.on .st-star{animation:none}',
    '#telRoot .st-cat{display:inline-block;margin-top:6cqh;background:#fff3c4;color:#7a6400;border-radius:99px;padding:.6cqh 1.6cqw;font:900 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif;letter-spacing:.08em}#telRoot .st-what{font:900 clamp(26px,3.8cqw,68px) Montserrat,Inter,sans-serif;margin-top:1.4cqh}',
    '#telRoot .st-who{display:flex;align-items:center;justify-content:center;gap:1.4cqw;margin-top:1.4cqh;animation:tvPop .45s ease-out}#telRoot .st-who b{font:900 clamp(26px,3.6cqw,64px) Montserrat,Inter,sans-serif}#telRoot .st-stat{font:800 clamp(14px,1.8cqw,30px) Montserrat,Inter,sans-serif;color:#5a6591;margin-top:.6cqh}#telRoot .st-pts{font:900 clamp(40px,6cqw,110px) Montserrat,Inter,sans-serif;color:#22a861;line-height:1.1}#telRoot .st-drum{font:900 clamp(40px,7cqw,120px) Montserrat,Inter,sans-serif;color:#c4cbe6;margin:3cqh 0;letter-spacing:.2em;animation:tvPop .35s ease-in-out infinite alternate}',
    '#telRoot .st-side{width:min(34cqw,520px);display:flex;flex-direction:column;gap:1.2cqh}#telRoot .st-row{display:flex;align-items:center;gap:1cqw;background:rgba(255,255,255,.12);border-radius:99px;padding:.6cqh 1.6cqw .6cqh .8cqw;font:800 clamp(16px,2.1cqw,36px) Montserrat,Inter,sans-serif;transition:background .4s}#telRoot .st-row i{font-style:normal;color:#ffd23f;width:2.4cqw;text-align:center}#telRoot .st-row span{flex:1}#telRoot .st-row.up{background:#22a861}#telRoot .st-row.up i{color:#fff}',
    '#telRoot .t5-small{zoom:.55;flex:none}#telRoot .t5-small .t5-svg{max-height:60cqh}'
  ].join('');
  var st = document.createElement('style'); st.id = 'tel5css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
})(typeof window !== 'undefined' ? window : this);
