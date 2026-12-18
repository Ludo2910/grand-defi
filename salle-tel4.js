// Le Grand Défi · Mode télécommande, jeux de famille en plus (deuxième lot) :
// 38 Dans la tête de la majorité · 39 Qui me connaît le mieux ? · 40 Stop à 10 secondes · 41 Mémoire éclair · 42 Trouve l'intrus
// 43 Le mot le plus long · 44 Chaîne de mots · 45 Anagramme · 46 Lequel est le plus ? · 47 Complète l'expression
// Mêmes écrans que les autres jeux ; seul « Le mot le plus long » ajoute un écran de saisie de plusieurs mots sur le téléphone.
// Les jeux de mots (43, 44, 45) chargent à la demande un petit dictionnaire (dico-fr.js).
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api || !root.SALLE) return;
  var A = TEL._api, G = A.GAMES, U = A.U, TB = A.TB, esc = A.esc, now = A.now, mask = A.mask, T = A.T, plist = A.plist, online = A.online, K = A.KEYS, O = A.OWN;
  var D3 = root.TEL3_DATA || {}, D4 = root.TEL4_DATA || {};
  var sec = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var opt = function (k, lab, choices, def) { return { k: k, lab: lab, choices: choices, def: def }; };
  var plus = function (n) { return (n > 0 ? '+' : '') + n; };
  var clamp01 = function (x) { return Math.min(1, Math.max(0, x)); };
  var fast = function (p, t) { return clamp01((p.ans.t - t.qStart) / Math.max(1, t.T)); };
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var letters = function (s) { return norm(s).replace(/[^a-z]/g, ''); };
  var clean = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); };
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var ordF = function (n) { return n + (n === 1 ? 'er' : 'ᵉ'); };
  var fmt1 = function (x) { return String(x).replace('.', ','); };

  // ---- morceaux communs (les mêmes que dans le premier lot) -------------------------------------------------------------
  function setQ(ms) { var t = T(); t.qEnd = now() + ms; t.T = ms; }
  function resetQ() { plist().forEach(function (p) { p.q = {}; }); }
  function endTo(t, isDone, fn) {
    var Tt = T(), o = online().filter(function (p) { return !Tt.def.cntOf || Tt.def.cntOf(p); });
    var done = o.length > 0 && o.every(isDone);
    if (done) { if (!Tt.allAt) Tt.allAt = t; if (t - Tt.allAt > 900) return fn(); } else Tt.allAt = 0;
    if (t >= Tt.qEnd) fn();
  }
  var toReveal = function () { A.reveal(); };
  var toNext = function () { A.nextQ(); };
  function pickRole(key, pool) {
    var t = T(), pl = (pool || online()).slice(); if (!pl.length) pl = plist();
    var c = (t.rc || (t.rc = {}))[key] || (t.rc[key] = {}), lo = Math.min.apply(null, pl.map(function (p) { return c[p.pid] || 0; }));
    var cand = pl.filter(function (p) { return (c[p.pid] || 0) === lo; }), p = cand[Math.floor(Math.random() * cand.length)];
    c[p.pid] = (c[p.pid] || 0) + 1; return p;
  }
  function rowsHTML(rows) {
    return (rows || []).map(function (x, i) {
      var p = T().players[x.pid];
      return p ? '<div class="tv-row"><i>' + (i + 1) + '</i>' + mask(p.mk, 44, x.pts > 0 ? 'joie' : x.pts < 0 ? 'triste' : '') + '<span>' + esc(p.name) + '</span>' + (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '<b>' + plus(x.pts) + '</b></div>' : '';
    }).join('');
  }
  function board(r) {
    return '<div class="tv-board"><h3>' + esc(r.title || 'Résultats') + '</h3>' + (rowsHTML(r.rows) || '<div class="tv-info">' + esc(r.none || 'Personne n\'a trouvé…') + '</div>') + '</div>';
  }
  function rv(r) {
    return '<div class="t3-col"><div class="tv-ans">' + esc(r.ans || '') + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div>' + board(r) + '</div>';
  }
  function names(list) { return '<div class="tv-sus">' + list.map(function (p) { return '<span>' + mask(p.mk, 40) + ' ' + esc(p.name) + '</span>'; }).join('') + '</div>'; }
  var cntBox = '<div class="tv-found" id="tvFound"></div>';
  function liveAnswered(pred) {
    return function () {
      var f = document.getElementById('tvFound');
      if (f) f.innerHTML = plist().filter(function (p) { return pred ? pred(p) : p.ans; }).map(function (p) { return '<div class="tv-p">' + mask(p.mk, 40) + '<span>' + esc(p.name) + '</span><b>✓</b></div>'; }).join('');
    };
  }
  var tiles = function (ch) { return '<div class="t3-tiles">' + ch.map(function (x, i) { return '<div class="k' + i + '">' + esc(x) + '</div>'; }).join('') + '</div>'; };
  // bonne réponse à un choix : 10 points au plus, moins si on met du temps, +1 à +3 pour une série
  function qcmPts(p, t, good) {
    if (!p.ans) { p.res = { ok: null, pts: 0 }; p.streak = 0; return null; }
    if (!good) { p.streak = 0; p.res = { ok: 0, pts: 0 }; return null; }
    p.streak++;
    var pts = Math.round(10 - 5 * fast(p, t)) + (p.streak >= 2 ? Math.min(3, p.streak - 1) : 0);
    p.res = { ok: 1, pts: pts, st: p.streak }; return pts;
  }

  // ====================================================================================================================
  // 38. Dans la tête de la majorité : on gagne en votant comme la majorité de la famille
  // ====================================================================================================================
  G[38] = {
    num: 38, title: 'Dans la tête de la majorité', tag: 'Vote comme la majorité de la famille', kind: 'qcm', col: ['#e0558a', '#8f2354'], n: 8, unit: 'questions', min: 3, own: true, quiet: true, hint: 'Choisis ce que la majorité va choisir',
    seenId: function (x) { return x[0] + '|' + x[1]; },
    prep: function () { var t = T(); t.items = U.drawN(38, D4.maj || [], Math.min(Math.max(t.n, 1), (D4.maj || []).length), function (x) { return x[0] + '|' + x[1]; }); },
    ask: function () {
      var t = T(), s = t.items[t.qi]; if (!s) return null; resetQ();
      var sw = Math.random() < 0.5, ch = sw ? [s[1], s[0]] : [s[0], s[1]];
      var qt = s[2] ? 'Ton préféré parmi ' + s[2] + ' ?' : 'Plutôt… ?';
      t.cur = { ch: ch.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }), q: qt, a: '' }; setQ((+t.cfg.sec || 20) * 1000);
      return { kind: 'qcm', q: qt, ch: t.cur.ch, lab: 'Question ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || (v !== 0 && v !== 1)) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: liveAnswered(),
    qView: function () { var c = T().cur; return '<div class="tv-mid">' + esc(c.q || 'Plutôt… ?') + '</div>' + tiles(c.ch) + cntBox; },
    score: function () {
      var t = T(), c = t.cur, cnt = [0, 0], rows = [];
      plist().forEach(function (p) { if (p.ans) cnt[p.ans.v]++; });
      var tot = cnt[0] + cnt[1], maj = cnt[0] > cnt[1] ? 0 : cnt[1] > cnt[0] ? 1 : -1, unan = tot >= 3 && (cnt[0] === 0 || cnt[1] === 0);
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        var pts, msg, ok;
        if (maj < 0) { pts = 5; ok = 1; msg = 'Égalité parfaite !'; }
        else if (p.ans.v === maj) { pts = 8 + (unan ? 3 : 0); ok = 1; msg = unan ? 'Unanimité ! +3' : 'Tu penses comme la majorité !'; }
        else { pts = 2; ok = 0; msg = cnt[p.ans.v] === 1 && tot >= 3 ? 'Seul contre tous !' : 'Tu es dans la minorité'; }
        p.res = { ok: ok, pts: pts, msg: msg };
        rows.push({ pid: p.pid, pts: pts, tag: c.ch[p.ans.v], t: p.ans.t });
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: maj < 0 ? 'Égalité !' : c.ch[maj], sub: tot ? c.ch[0] + ' : ' + cnt[0] + ' · ' + c.ch[1] + ' : ' + cnt[1] : '', rows: rows, title: 'Les votes', none: 'Personne n\'a voté…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 39. Qui me connaît le mieux ? : un joueur répond en secret, les autres devinent
  // ====================================================================================================================
  var connaisId = function (x) { return x[0] + '|' + x[2].join(','); };
  G[39] = {
    num: 39, title: 'Qui me connaît le mieux ?', tag: 'Un joueur répond en secret, les autres devinent', kind: 'qcm', col: ['#2fb5a0', '#0f6b5f'], n: 6, unit: 'phases', min: 3, own: true, quiet: true, hint: 'Réponds sincèrement, ou devine ce qu\'a répondu l\'autre',
    calcN: function (c) { return (+c.n || 3) * 2; },
    prep: function () { var t = T(); t.gst = { qs: U.drawN(39, D4.connais || [], Math.ceil(t.n / 2), connaisId) }; },
    cntOf: function (p) { var t = T(), c = t.cur, g = t.gst; if (!c || !g) return true; return c.ph === 'prep' ? p.pid === g.sp : p.pid !== g.sp; },
    ask: function () {
      var t = T(), g = t.gst, pl = online(), round = Math.floor(t.qi / 2) + 1, R = t.n / 2; resetQ();
      if (t.qi % 2 === 0) {
        var sp = pickRole('c', pl), q = g.qs[round - 1] || (D4.connais || [])[0]; g.sp = sp.pid; g.q = q; g.pick = null; try { U.seenMarkN(39, connaisId(q)); } catch (e) { /* ignoré */ }
        pl.forEach(function (p) { p.priv = p.pid === sp.pid ? { ch: q[2], screen: null } : { screen: 'secret', title: sp.name + ' répond en secret…', big: '🤫', note: 'Tu devineras ensuite ce qu\'il ou elle a choisi.' }; });
        setQ(30000); t.cur = { ph: 'prep', a: '' };
        return { kind: 'qcm', q: q[0], ch: q[2], lab: 'Manche ' + round + ' / ' + R + ' · à toi de répondre' };
      }
      var spp = t.players[g.sp]; if (g.pick == null) g.pick = rnd(0, 3);
      pl.forEach(function (p) { p.priv = p.pid === g.sp ? { screen: 'secret', title: 'Pas un mot !', big: '🤐', note: 'Les autres essaient de te deviner…' } : null; });
      setQ((+t.cfg.sec || 20) * 1000); t.cur = { ph: 'vote', a: '' };
      return { kind: 'qcm', q: g.q[1].replace('{n}', spp ? spp.name : '?'), ch: g.q[2], lab: 'Manche ' + round + ' / ' + R + ' · devine' };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var t = T(), g = t.gst;
      if (p.ans || typeof v !== 'number' || v < 0 || v > 3) return null;
      if (t.cur.ph === 'prep') { if (p.pid !== g.sp) return null; g.pick = v; p.ans = { v: v, t: now() }; return { locked: 1 }; }
      if (p.pid === g.sp) return null;
      p.ans = { v: v, t: now() }; return { locked: 1 };
    },
    tick: function (t) {
      var T_ = T(), g = T_.gst;
      if (T_.cur.ph === 'prep') {
        if (g.pick != null) { if (!T_.allAt) T_.allAt = t; if (t - T_.allAt > 900) toNext(); return; }
        if (t >= T_.qEnd) { g.pick = rnd(0, 3); toNext(); }
        return;
      }
      endTo(t, function (p) { return !!p.ans; }, toReveal);
    },
    live: function () { var T_ = T(); if (T_.cur && T_.cur.ph === 'vote') liveAnswered(function (p) { return p.ans && p.pid !== T_.gst.sp; })(); },
    qView: function () {
      var t = T(), c = t.cur, sp = t.players[t.gst.sp]; if (!sp) return null;
      if (c.ph === 'prep') return mask(sp.mk, 150, 'pense') + '<div class="tv-big" style="font-size:clamp(28px,4.6cqw,84px)">' + esc(sp.name) + ' répond en secret</div><div class="tv-mid">' + esc(t.gst.q[0]) + '</div>';
      return mask(sp.mk, 90, 'pense') + '<div class="tv-mid">' + esc(t.gst.q[1].replace('{n}', sp.name)) + '</div>' + tiles(t.gst.q[2]) + cntBox;
    },
    score: function () {
      var t = T(), g = t.gst, c = t.cur, rows = [], right = 0, sp = t.players[g.sp];
      if (c.ph === 'prep') { plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; }); return { ans: '', rows: [], none: '' }; }
      plist().forEach(function (p) {
        if (p.pid === g.sp) return;
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        if (p.ans.v === g.pick) { var pts = 6 + Math.round(4 * (1 - fast(p, t))); p.res = { ok: 1, pts: pts }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t }); right++; }
        else p.res = { ok: 0, pts: 0, msg: 'Raté !' };
      });
      if (sp) { var gain = Math.min(12, right * 3); sp.res = { ok: right ? 1 : 0, pts: gain, msg: right ? right + ' joueur' + (right > 1 ? 's te connaissent' : ' te connaît') + ' bien !' : 'Personne ne te connaît !' }; }
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: g.q[2][g.pick], sub: sp ? 'La réponse de ' + sp.name : '', rows: rows, title: 'Ont deviné', none: 'Personne n\'a deviné !' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 40. Stop à 10 secondes : arrête le chrono le plus près possible de 10 secondes (il disparaît au bout de 3 secondes)
  // ====================================================================================================================
  G[40] = {
    num: 40, title: 'Stop à 10 secondes', tag: 'Arrête le chrono à 10 secondes pile', kind: 'tap', col: ['#f2643a', '#a32b0a'], n: 5, unit: 'manches', min: 2, own: true, quiet: true, noTimer: true, hint: 'Le chrono disparaît : compte dans ta tête',
    prep: function () { T().gst = {}; },
    ask: function () {
      var t = T(), g = t.gst = { start: now() }; resetQ(); setQ(17000);
      return { kind: 'tap', big: '⏱️', sub: 'Appuie quand tu penses être à 10 secondes', btn: 'STOP', c: 'red', on: true, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p) { var g = T().gst; if (p.ans || !g.start) return null; p.ans = { ms: now() - g.start, t: now() }; return { locked: 1, msg: 'Enregistré !' }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: function (t) {
      var g = T().gst, e = document.getElementById('t3chr');
      if (e && g) { var s = (t - g.start) / 1000; e.textContent = s < 3 ? fmt1(s.toFixed(1)) : '?,?'; e.className = 't3-chr' + (s < 3 ? '' : ' hide'); }
      liveAnswered()();
    },
    qView: function () { return '<div class="t3-chr" id="t3chr">0,0</div><div class="tv-mid">Appuyez sur votre téléphone à 10 secondes pile</div>' + cntBox; },
    score: function () {
      var t = T(), rows = [], ans = plist().filter(function (p) { return p.ans; });
      plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; });
      ans.sort(function (a, b) { return Math.abs(a.ans.ms - 10000) - Math.abs(b.ans.ms - 10000); });
      ans.forEach(function (p, i) {
        var d = Math.abs(p.ans.ms - 10000), pts = d <= 150 ? 10 : d <= 300 ? 8 : d <= 600 ? 6 : d <= 1000 ? 4 : d <= 2000 ? 2 : 1;
        if (i === 0 && ans.length >= 2) pts += 3;
        p.res = { ok: d <= 600 ? 1 : 0, pts: pts, msg: i === 0 && ans.length >= 2 ? 'Le plus proche ! +3' : d <= 150 ? 'Pile !' : '' };
        rows.push({ pid: p.pid, pts: pts, tag: fmt1((p.ans.ms / 1000).toFixed(2)) + ' s' });
      });
      return { ans: '10,00 s', sub: ans.length ? 'Le plus proche : ' + t.players[ans[0].pid].name + ' (' + fmt1((ans[0].ans.ms / 1000).toFixed(2)) + ' s)' : '', rows: rows, title: 'Les temps', none: 'Personne n\'a appuyé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 41. Mémoire éclair : des mots s'affichent quelques secondes, puis on retrouve celui qui n'y était pas
  // ====================================================================================================================
  G[41] = {
    num: 41, title: 'Mémoire éclair', tag: 'Retiens les mots, trouve celui qui manque', kind: 'qcm', col: ['#7c5ce0', '#3c2a99'], n: 10, unit: 'phases', own: true, quiet: true, hint: 'Regarde bien l\'écran, puis réponds',
    calcN: function (c) { return (+c.n || 5) * 2; },
    prep: function () { T().gst = { lastCat: '' }; },
    cntOf: function (p) { var c = T().cur; return !(c && c.ph === 'show'); },
    ask: function () {
      var t = T(), g = t.gst, cats = D4.cats || [], pl = online(), round = Math.floor(t.qi / 2) + 1, R = t.n / 2; resetQ();
      if (t.qi % 2 === 0) {
        var cat, k = 0; do { cat = cats[rnd(0, cats.length - 1)]; k++; } while (cat.id === g.lastCat && k < 20);
        g.lastCat = cat.id; var nb = +t.cfg.wn || 7, sh = U.shuffle(cat.it), words = sh.slice(0, nb), rest = sh.slice(nb);
        g.words = words; g.miss = rest[0] || 'chose'; g.cat = cat;
        pl.forEach(function (p) { p.priv = { screen: 'secret', title: 'Regarde bien l\'écran !', big: '👀', note: 'Retiens les ' + nb + ' mots' }; });
        setQ((+t.cfg.show || 7) * 1000); t.cur = { ph: 'show', a: '' };
        return { kind: 'qcm', q: 'Retiens les mots', ch: ['', '', '', ''], lab: 'Manche ' + round + ' / ' + R + ' · mémorise' };
      }
      var three = U.shuffle(g.words).slice(0, 3), ch = U.shuffle(three.concat([g.miss]));
      g.ch = ch; g.cor = ch.indexOf(g.miss);
      setQ((+t.cfg.sec || 15) * 1000); t.cur = { ph: 'ask', a: g.miss };
      return { kind: 'qcm', q: 'Quel mot n\'était PAS sur l\'écran ?', ch: ch.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }), lab: 'Manche ' + round + ' / ' + R + ' · retrouve' };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { var t = T(); if (t.cur.ph !== 'ask' || p.ans || typeof v !== 'number' || v < 0 || v > 3) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) {
      var T_ = T();
      if (T_.cur.ph === 'show') { if (t >= T_.qEnd) toNext(); return; }
      endTo(t, function (p) { return !!p.ans; }, toReveal);
    },
    live: function () { var T_ = T(); if (T_.cur && T_.cur.ph === 'ask') liveAnswered()(); },
    qView: function () {
      var t = T(), g = t.gst, c = t.cur;
      if (c.ph === 'show') return '<div class="tv-mid">Retenez ces mots…</div><div class="t3-words">' + g.words.map(function (w) { return '<span>' + esc(w) + '</span>'; }).join('') + '</div>';
      return '<div class="tv-mid">Quel mot n\'était pas sur l\'écran ?</div>' + tiles(g.ch.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })) + cntBox;
    },
    score: function () {
      var t = T(), g = t.gst, c = t.cur, rows = [];
      if (c.ph === 'show') { plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; }); return { ans: '', rows: [], none: '' }; }
      plist().forEach(function (p) { var pts = qcmPts(p, t, p.ans && p.ans.v === g.cor); if (pts != null) rows.push({ pid: p.pid, pts: pts, t: p.ans.t, tag: p.res.st >= 2 ? 'série de ' + p.res.st : '' }); });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: g.miss.charAt(0).toUpperCase() + g.miss.slice(1), sub: 'Les mots étaient : ' + g.words.join(', '), rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 42. Trouve l'intrus : trois mots de la même famille et un intrus
  // ====================================================================================================================
  G[42] = {
    num: 42, title: 'Trouve l\'intrus', tag: 'Trois mots vont ensemble, un seul n\'a rien à y faire', kind: 'qcm', col: ['#e8a41c', '#a35d06'], n: 10, unit: 'questions', sec: 15, own: true, quiet: true, hint: 'Un seul mot n\'a rien à voir avec les trois autres',
    prep: function () { T().gst = { seen: {} }; },
    ask: function () {
      var t = T(), g = t.gst, cats = D4.cats || [], a, b, k = 0; resetQ();
      do { a = cats[rnd(0, cats.length - 1)]; b = cats[rnd(0, cats.length - 1)]; k++; } while ((a.fam === b.fam || g.seen[a.id + '|' + b.id]) && k < 60);
      g.seen[a.id + '|' + b.id] = 1;
      var three = U.shuffle(a.it).slice(0, 3), odd = b.it[rnd(0, b.it.length - 1)], ch = U.shuffle(three.concat([odd]));
      t.cur = { ch: ch, cor: ch.indexOf(odd), a: odd, cat: a.nom, odd: odd }; setQ((+t.cfg.sec || 15) * 1000);
      return { kind: 'qcm', q: 'Quel est l\'intrus ?', ch: ch.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); }), lab: 'Question ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || typeof v !== 'number' || v < 0 || v > 3) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: liveAnswered(),
    qView: function () { var c = T().cur; return '<div class="tv-mid">Quel est l\'intrus ?</div>' + tiles(c.ch.map(function (x) { return x.charAt(0).toUpperCase() + x.slice(1); })) + cntBox; },
    score: function () {
      var t = T(), c = t.cur, rows = [];
      plist().forEach(function (p) { var pts = qcmPts(p, t, p.ans && p.ans.v === c.cor); if (pts != null) rows.push({ pid: p.pid, pts: pts, t: p.ans.t, tag: p.res.st >= 2 ? 'série de ' + p.res.st : '' }); });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: c.odd.charAt(0).toUpperCase() + c.odd.slice(1), sub: 'Les trois autres sont ' + c.cat, rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ---- petit dictionnaire, chargé à la demande par les jeux de mots (43, 44, 45) ------------------------------------------
  var DIC = null, dicBusy = false;
  function loadDico() {
    if (DIC) return;
    if (root.DICO_FR) { DIC = new Set(root.DICO_FR); return; }
    if (dicBusy) return; dicBusy = true;
    var s = document.createElement('script'); s.src = 'dico-fr.js?v=' + (root.GD_VERSION || 0);
    s.onload = function () { dicBusy = false; if (root.DICO_FR) DIC = new Set(root.DICO_FR); };
    s.onerror = function () { dicBusy = false; };
    (document.head || document.documentElement).appendChild(s);
  }
  var isWord = function (w) { return DIC ? DIC.has(w) : w.length >= 3; };   // tant que le dictionnaire n'est pas là, on accepte
  var motsList = function (a, b) { return (U.data().mots || []).filter(function (r) { if (r[0] === 'Anglais' || r[0] === 'Espagnol') return false; var n = letters(r[1]).length; return n >= a && n <= b && /^[A-Za-zÀ-ÿŒœ]+$/.test(r[1]); }); };
  var cap = function (x) { return x.charAt(0).toUpperCase() + x.slice(1); };

  // ====================================================================================================================
  // 43. Le mot le plus long : un maximum de mots avec les mêmes lettres (nouvel écran de saisie sur le téléphone)
  // ====================================================================================================================
  var LP = { 3: 1, 4: 2, 5: 4, 6: 6, 7: 9, 8: 12 };
  function canMake(w, lt) {
    var c = {}; lt.forEach(function (x) { c[x] = (c[x] || 0) + 1; });
    for (var i = 0; i < w.length; i++) { if (!c[w[i]]) return false; c[w[i]]--; }
    return true;
  }
  G[43] = {
    num: 43, title: 'Le mot le plus long', tag: 'Un maximum de mots avec ces lettres', kind: 'multi', col: ['#1fa38a', '#0b5f50'], n: 4, unit: 'manches', own: true, quiet: true, hint: 'Les mots longs rapportent beaucoup plus de points',
    seenId: function (x) { return x[1]; },
    prep: function () { loadDico(); var t = T(), l = motsList(7, 8); t.items = U.drawN(43, l, Math.min(t.n, l.length), function (x) { return x[1]; }); },
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null; resetQ();
      var lt = U.shuffle(letters(it[1]).split('')); plist().forEach(function (p) { p.q = { words: [], pts: 0 }; });
      t.cur = { seed: it[1], lt: lt, a: '' }; setQ((+t.cfg.sec || 45) * 1000);
      return { kind: 'multi', q: 'Fais un maximum de mots avec ces lettres', lt: lt.map(function (x) { return x.toUpperCase(); }), lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    ack: function (p) { var q = p.q || {}; return { locked: p.ans ? 1 : 0, list: (q.words || []).map(function (w) { return w.toUpperCase(); }), n: (q.words || []).length, total: q.pts || 0 }; },
    answer: function (p, v) {
      var t = T(), c = t.cur, q = p.q || (p.q = { words: [], pts: 0 });
      if (p.ans) return null;
      var snap = function (o) { return Object.assign({ list: q.words.map(function (w) { return w.toUpperCase(); }), n: q.words.length, total: q.pts, locked: 0 }, o); };
      if (v === '__fin') { p.ans = { t: now(), fin: 1 }; return snap({ locked: 1 }); }
      if (typeof v !== 'string') return null;
      var w = letters(v);
      if (w.length < 3) return snap({ ok: false, msg: '3 lettres au moins', wait: 1200 });
      if (!canMake(w, c.lt.map(function (x) { return x.toLowerCase(); }))) return snap({ ok: false, msg: 'Pas avec ces lettres', wait: 1200 });
      if (q.words.indexOf(w) >= 0) return snap({ ok: false, msg: 'Déjà trouvé', wait: 1200 });
      if (!isWord(w)) return snap({ ok: false, msg: 'Mot inconnu', wait: 1200 });
      var pts = LP[Math.min(8, w.length)] || 12; q.words.push(w); q.pts += pts;
      return snap({ ok: true, msg: '+' + pts, pts: pts });
    },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: function () {
      var f = document.getElementById('tvFound');
      if (f) f.innerHTML = plist().map(function (p) { var n = p.q && p.q.words ? p.q.words.length : 0; return '<div class="tv-p">' + mask(p.mk, 40) + '<span>' + esc(p.name) + '</span><b>' + n + '</b></div>'; }).join('');
    },
    qView: function () { var c = T().cur; return '<div class="tv-mid">Un maximum de mots avec ces lettres (3 lettres ou plus)</div><div class="t3-lt">' + c.lt.map(function (x) { return '<b>' + esc(x.toUpperCase()) + '</b>'; }).join('') + '</div>' + cntBox; },
    score: function () {
      var t = T(), c = t.cur, rows = [], best = 0, bestW = '', bestWho = '';
      plist().forEach(function (p) { (p.q && p.q.words || []).forEach(function (w) { if (w.length > best) { best = w.length; bestW = w; bestWho = p.name; } }); });
      plist().forEach(function (p) {
        var q = p.q || { words: [], pts: 0 }, longest = q.words.reduce(function (m, w) { return Math.max(m, w.length); }, 0), pts = Math.min(30, q.pts) + (longest >= 5 && longest === best ? 3 : 0);
        p.res = { ok: q.words.length ? 1 : null, pts: pts, msg: q.words.length ? q.words.length + ' mot' + (q.words.length > 1 ? 's' : '') + (longest >= 5 && longest === best ? ' · le plus long ! +3' : '') : 'Aucun mot trouvé' };
        if (q.words.length) rows.push({ pid: p.pid, pts: pts, tag: q.words.length + ' mots · ' + q.words.slice().sort(function (a, b) { return b.length - a.length; })[0].toUpperCase() });
      });
      rows.sort(function (a, b) { return b.pts - a.pts; });
      return { ans: 'Le plus long : ' + c.seed, sub: bestW ? 'Meilleur mot trouvé : ' + bestW.toUpperCase() + ' (' + bestWho + ')' : '', rows: rows, title: 'Les mots trouvés', none: 'Personne n\'a trouvé de mot…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 44. Chaîne de mots : chacun son tour, un mot qui commence par la dernière lettre du précédent. On sort si on sèche.
  // ====================================================================================================================
  var HARD = 'wxyzqk';
  var needOf = function (w) { var i = w.length - 1; while (i > 0 && HARD.indexOf(w.charAt(i)) >= 0) i--; return w.charAt(i); };
  function chainTurn(t, g) {
    g.cur = g.alive[g.idx % g.alive.length]; g.need = needOf(g.last); g.turnNo = (g.turnNo || 0) + 1;
    var ms = Math.max(7000, g.tl - Math.floor(g.chain.length / 2) * 400); g.left = ms; g.lt = now(); t.T = ms; t.qEnd = now() + ms; t.k = g.turnNo;
    var last = g.chain[g.chain.length - 1].w, cp = t.players[g.cur];
    t.qmsg.q = 'Un mot qui commence par ' + g.need.toUpperCase(); t.qmsg.look = last.toUpperCase(); t.qmsg.lab = 'Chaîne ' + (t.qi + 1) + ' / ' + t.n + ' · ' + g.chain.length + ' mot' + (g.chain.length > 1 ? 's' : '');
    plist().forEach(function (p) {
      if (p.pid === g.cur) { p.priv = null; A.send({ t: 'priv', pid: p.pid, v: { qi: t.qi, screen: 'none' } }); A.send({ t: 'ack', pid: p.pid, qi: t.qi, locked: 0 }); }
      else if (g.out.indexOf(p.pid) >= 0) { p.priv = { screen: 'secret', title: 'Tu es éliminé', big: '😅', note: 'Regarde la suite de la chaîne !' }; A.sendPriv(p); }
      else { p.priv = { screen: 'secret', title: (cp ? cp.name : '?') + ' réfléchit…', big: g.need.toUpperCase(), note: 'Mot précédent : ' + last.toUpperCase() }; A.sendPriv(p); }
    });
    A.broadcast(); A.rerender();
  }
  G[44] = {
    num: 44, title: 'Chaîne de mots', tag: 'Un mot qui commence par la dernière lettre', kind: 'word', col: ['#ec6a5e', '#9b2a22'], n: 3, unit: 'chaînes', min: 2, own: true, quiet: true, hint: 'Qui tiendra le plus longtemps ?',
    cntOf: function (p) { var g = T().gst; return !!g && p.pid === g.cur; },
    answered: function () { return false; },
    prep: function () { loadDico(); T().gst = {}; },
    ask: function () {
      var t = T(), pl = online(), seeds = motsList(4, 7), sd = seeds[rnd(0, seeds.length - 1)]; resetQ();
      var g = t.gst = { order: U.shuffle(pl.map(function (p) { return p.pid; })), out: [], used: {}, pts: {}, idx: 0, tl: (+t.cfg.sec || 15) * 1000, turnNo: 0 };
      g.alive = g.order.slice(); g.last = letters(sd[1]); g.used[g.last] = 1; g.chain = [{ w: sd[1], pid: null }];
      t.cur = { a: '' }; t.qmsg = { kind: 'word', q: '', look: '', ph2: 'Ton mot :', max: 24, lab: '' };
      var Mq = { kind: 'word', q: '', look: '', ph2: 'Ton mot :', max: 24, lab: '' };
      g.cur = g.alive[0]; g.need = needOf(g.last); g.turnNo = 1; g.left = g.tl; g.lt = now(); setQ(g.tl); t.k = 1;
      var cp = t.players[g.cur];
      Mq.q = 'Un mot qui commence par ' + g.need.toUpperCase(); Mq.look = sd[1].toUpperCase(); Mq.lab = 'Chaîne ' + (t.qi + 1) + ' / ' + t.n + ' · 1 mot';
      pl.forEach(function (p) { p.priv = p.pid === g.cur ? null : { screen: 'secret', title: (cp ? cp.name : '?') + ' réfléchit…', big: g.need.toUpperCase(), note: 'Mot précédent : ' + sd[1].toUpperCase() }; });
      return Mq;
    },
    answer: function (p, v) {
      var t = T(), g = t.gst;
      if (p.pid !== g.cur || typeof v !== 'string') return null;
      var w = letters(v), no = function (m) { return { ok: false, msg: m, wait: 1100 }; };
      if (w.length < 3) return no('3 lettres au moins');
      if (w.charAt(0) !== g.need) return no('Ça doit commencer par ' + g.need.toUpperCase());
      if (g.used[w]) return no('Déjà dit !');
      if (!isWord(w)) return no('Mot inconnu');
      g.used[w] = 1; var pts = 1 + Math.min(5, w.length - 2); g.pts[p.pid] = (g.pts[p.pid] || 0) + pts;
      g.chain.push({ w: clean(v, 24), pid: p.pid }); g.last = w; g.idx = (g.idx + 1) % g.alive.length; g.tl = Math.max(7000, g.tl);
      if (g.chain.length >= 41) { g.over = 1; return { locked: 1, ok: true, pts: pts }; }
      chainTurn(t, g);
      return { locked: 1, ok: true, pts: pts };
    },
    tick: function (t) {
      var T_ = T(), g = T_.gst; if (!g || !g.cur) return;
      if (g.over) return A.reveal();
      var dt = Math.min(1500, t - (g.lt || t)); g.lt = t; g.left -= dt; T_.qEnd = t + g.left;
      if (g.left > 0) return;
      var i = g.alive.indexOf(g.cur); g.out.push(g.cur); g.alive.splice(i, 1);
      if (g.alive.length <= 1) { g.over = 1; return A.reveal(); }
      g.idx = i % g.alive.length; chainTurn(T_, g);
      A.sfx('boom');
    },
    qView: function () {
      var t = T(), g = t.gst, cp = t.players[g.cur], last = g.chain[g.chain.length - 1].w;
      var recent = g.chain.slice(-6, -1).map(function (x) { return esc(x.w); }).join(' › ');
      return '<div class="t3-chain">' + (recent ? recent + ' ›' : '') + '</div><div class="t3-last">' + esc(last.slice(0, -1).toUpperCase()) + '<em>' + esc(last.slice(-1).toUpperCase()) + '</em></div>' +
        '<div class="tv-mid">Un mot qui commence par <b style="color:#ffd23f">' + esc(g.need.toUpperCase()) + '</b></div>' + (cp ? '<div style="display:flex;align-items:center;gap:2cqw;flex:none">' + mask(cp.mk, 64, 'pense') + '<div class="tv-big" style="font-size:clamp(24px,3.6cqw,64px)">À ' + esc(cp.name) + '</div></div>' : '') +
        '<div class="tv-sus">' + g.alive.map(function (id) { var p = t.players[id]; return p ? '<span style="' + (id === g.cur ? 'outline:3px solid #ffd23f' : '') + '">' + mask(p.mk, 34) + ' ' + esc(p.name) + '</span>' : ''; }).join('') + '</div>';
    },
    score: function () {
      var t = T(), g = t.gst, rows = [], win = g.alive.length === 1 && online().length >= 2 ? g.alive[0] : null;
      plist().forEach(function (p) {
        var pts = (g.pts[p.pid] || 0) + (p.pid === win ? 5 : 0), n = g.chain.filter(function (x) { return x.pid === p.pid; }).length;
        p.res = { ok: pts > 0 ? 1 : null, pts: pts, msg: p.pid === win ? 'Dernier en jeu ! +5' : n ? n + ' mot' + (n > 1 ? 's' : '') : 'Aucun mot' };
        if (pts) rows.push({ pid: p.pid, pts: pts, tag: n + ' mot' + (n > 1 ? 's' : '') });
      });
      rows.sort(function (a, b) { return b.pts - a.pts; });
      var wp = win && t.players[win];
      return { ans: 'Chaîne de ' + (g.chain.length - 1) + ' mots', sub: wp ? 'Dernier en jeu : ' + wp.name : '', rows: rows, title: 'Points de la chaîne', none: 'Personne n\'a joué…', chain: g.chain.slice(1).map(function (x) { return x.w; }).slice(-14) };
    },
    rView: function (r) { return '<div class="t3-col"><div class="tv-ans">' + esc(r.ans) + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div><div class="t3-chain">' + esc((r.chain || []).join(' › ')) + '</div>' + board(r) + '</div>'; }
  };

  // ====================================================================================================================
  // 45. Anagramme : les lettres d'un mot sont mélangées, retrouve-le (tout mot qui utilise exactement ces lettres est accepté)
  // ====================================================================================================================
  var sorted = function (w) { return w.split('').sort().join(''); };
  G[45] = {
    num: 45, title: 'Anagramme', tag: 'Remets les lettres dans l\'ordre', kind: 'word', col: ['#4f7be8', '#1d3a9c'], n: 6, unit: 'mots', own: true, quiet: true, hint: 'Les lettres sont mélangées : retrouve le mot',
    prep: function () { loadDico(); T().gst = { used: {} }; },
    ask: function () {
      var t = T(), g = t.gst, lv = String(t.cfg.diff || 'Progressif'), r = t.qi / Math.max(1, t.n), a, b;
      if (lv === 'Facile') { a = 5; b = 6; } else if (lv === 'Moyen') { a = 6; b = 7; } else if (lv === 'Difficile') { a = 7; b = 9; } else if (r < 0.4) { a = 5; b = 6; } else if (r < 0.8) { a = 6; b = 7; } else { a = 7; b = 9; }
      var pool = motsList(a, b).filter(function (x) { return !g.used[x[1]]; }); if (!pool.length) pool = motsList(5, 9);
      var it = U.drawN(45, pool, 1, function (x) { return x[1]; })[0] || pool[rnd(0, pool.length - 1)]; g.used[it[1]] = 1; try { U.seenMarkN(45, it[1]); } catch (e) { /* ignoré */ } resetQ();
      var w = letters(it[1]), sc, k = 0; do { sc = U.shuffle(w.split('')).join(''); k++; } while (sc === w && k < 20);
      t.cur = { w: it[1], key: sorted(w), norm: w, sc: sc, a: it[1], oks: [it[1]] }; setQ((+t.cfg.sec || 30) * 1000);
      return { kind: 'word', q: 'Retrouve le mot caché', look: sc.toUpperCase().split('').join(' '), ph2: 'Le mot :', max: 20, lab: 'Mot ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!(p.q && p.q.found); },
    answer: function (p, v) {
      var t = T(), c = t.cur, q = p.q || (p.q = {});
      if (typeof v !== 'string' || q.found) return null;
      if (now() < (q.lock || 0)) return { ok: false, msg: 'Un instant…', wait: q.lock - now() + 100 };
      var w = letters(v);
      if (w.length === c.norm.length && sorted(w) === c.key && (w === c.norm || (w !== c.sc && isWord(w)))) {
        var firstOne = !plist().some(function (x) { return x.q && x.q.found; }), pts = Math.max(1, Math.round(10 - 5 * clamp01((now() - t.qStart) / t.T)) - (q.tries || 0)) + (firstOne ? 2 : 0);
        q.found = { pts: pts, t: now() }; p.ans = { v: v, t: now() }; return { ok: true, pts: pts, locked: 1 };
      }
      q.tries = (q.tries || 0) + 1; q.lock = now() + 1200;
      return { ok: false, msg: 'Raté… retente !', wait: 1200 };
    },
    ack: function (p) { var q = p.q || {}; return q.found ? { ok: true, pts: q.found.pts, locked: 1 } : { locked: 0 }; },
    tick: function (t) { endTo(t, function (p) { return p.q && p.q.found; }, toReveal); },
    live: liveAnswered(function (p) { return p.q && p.q.found; }),
    qView: function () { var c = T().cur; return '<div class="tv-mid">Retrouvez le mot caché</div><div class="t3-lt">' + c.sc.toUpperCase().split('').map(function (x) { return '<b>' + esc(x) + '</b>'; }).join('') + '</div>' + cntBox; },
    score: function () {
      var t = T(), c = t.cur, rows = [];
      plist().forEach(function (p) { var q = p.q || {}; if (q.found) { p.res = { ok: 1, pts: q.found.pts }; rows.push({ pid: p.pid, pts: q.found.pts, t: q.found.t }); } else p.res = { ok: q.tries ? 0 : null, pts: 0 }; });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: c.w, sub: 'Les lettres : ' + c.sc.toUpperCase().split('').join(' '), rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 46. Lequel est le plus ? : deux éléments, une seule bonne réponse (les données viennent du jeu « Le bon ordre »)
  // ====================================================================================================================
  function pickDuel(last) {
    var gs = (D3.ordre || []).filter(function (g) { return D4.plus && D4.plus[g.id]; });
    for (var a = 0; a < 80; a++) {
      var g = gs[rnd(0, gs.length - 1)]; if (!g || (g.id === last && gs.length > 1)) continue;
      var it = U.shuffle(g.it).slice(0, 2), x = it[0], y = it[1], ok = g.mode === 'r' ? Math.max(x[1], y[1]) / Math.max(1e-9, Math.min(x[1], y[1])) >= 1.5 : Math.abs(x[1] - y[1]) >= (g.gap || 1);
      if (!ok) continue;
      var d = D4.plus[g.id][rnd(0, 1)]; return { g: g, x: x, y: y, q: d[0], big: d[1] };
    }
    return null;
  }
  G[46] = {
    num: 46, title: 'Lequel est le plus ?', tag: 'Deux choix, une seule bonne réponse', kind: 'qcm', col: ['#9b59d0', '#5a2a8a'], n: 10, unit: 'duels', sec: 12, own: true, quiet: true, hint: 'Fie-toi à ton instinct : tu as peu de temps',
    prep: function () { T().gst = { last: '' }; },
    ask: function () {
      var t = T(), g = t.gst, d = pickDuel(g.last); if (!d) return null; resetQ(); g.last = d.g.id;
      var ch = Math.random() < 0.5 ? [d.x, d.y] : [d.y, d.x], win = (d.big ? (d.x[1] > d.y[1] ? d.x : d.y) : (d.x[1] < d.y[1] ? d.x : d.y));
      t.cur = { ch: ch, cor: ch.indexOf(win), win: win, q: d.q, g: d.g, a: win[0] }; setQ((+t.cfg.sec || 12) * 1000);
      return { kind: 'qcm', q: d.q, ch: ch.map(function (x) { return x[0]; }), lab: 'Duel ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || (v !== 0 && v !== 1)) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    live: liveAnswered(),
    qView: function () { var c = T().cur; return '<div class="t3-prop" style="font-size:clamp(26px,4.6cqw,84px)">' + esc(c.q) + '</div>' + tiles(c.ch.map(function (x) { return x[0]; })) + cntBox; },
    score: function () {
      var t = T(), c = t.cur, rows = [];
      plist().forEach(function (p) { var pts = qcmPts(p, t, p.ans && p.ans.v === c.cor); if (pts != null) rows.push({ pid: p.pid, pts: pts, t: p.ans.t, tag: p.res.st >= 2 ? 'série de ' + p.res.st : '' }); });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: c.win[0], sub: c.ch.map(function (x) { return x[0] + ' : ' + c.g.fmt(x[1]); }).join('  ·  '), rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 47. Complète l'expression : un proverbe ou une expression avec un mot qui manque
  // ====================================================================================================================
  G[47] = {
    num: 47, title: 'Complète l\'expression', tag: 'Trouve le mot qui manque', kind: 'word', col: ['#d9803a', '#8f4410'], n: 8, unit: 'expressions', own: true, quiet: true, hint: 'Proverbes et expressions : trouve le mot qui manque',
    seenId: function (x) { return x[0]; },
    prep: function () { var t = T(), l = D4.expr || []; t.items = U.drawN(47, l, Math.min(t.n, l.length), function (x) { return x[0]; }); },
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null; resetQ();
      t.cur = { it: it, a: it[1], oks: [it[1]].concat(it[2] || []) }; setQ((+t.cfg.sec || 25) * 1000);
      return { kind: 'word', q: it[0], ph2: 'Le mot qui manque :', max: 24, lab: 'Expression ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!(p.q && p.q.found); },
    answer: function (p, v) {
      var t = T(), c = t.cur, q = p.q || (p.q = {});
      if (typeof v !== 'string' || q.found) return null;
      if (now() < (q.lock || 0)) return { ok: false, msg: 'Un instant…', wait: q.lock - now() + 100 };
      if (TB.sameAnswer(v, c.oks)) {
        var pts = Math.max(1, Math.round(10 - 5 * clamp01((now() - t.qStart) / t.T)) - (q.tries || 0));
        q.found = { pts: pts, t: now() }; p.ans = { v: v, t: now() }; return { ok: true, pts: pts, locked: 1 };
      }
      q.tries = (q.tries || 0) + 1; q.lock = now() + 1200;
      return { ok: false, msg: 'Raté… retente !', wait: 1200 };
    },
    ack: function (p) { var q = p.q || {}; return q.found ? { ok: true, pts: q.found.pts, locked: 1 } : { locked: 0 }; },
    tick: function (t) { endTo(t, function (p) { return p.q && p.q.found; }, toReveal); },
    live: liveAnswered(function (p) { return p.q && p.q.found; }),
    qView: function () { var c = T().cur; return '<div class="tv-mid">Complétez l\'expression</div><div class="t3-quote">' + esc(c.it[0]).replace('___', '<span style="color:#ffd23f;white-space:nowrap">_&nbsp;_&nbsp;_</span>') + '</div>' + cntBox; },
    score: function () {
      var t = T(), c = t.cur, rows = [];
      plist().forEach(function (p) { var q = p.q || {}; if (q.found) { p.res = { ok: 1, pts: q.found.pts }; rows.push({ pid: p.pid, pts: q.found.pts, t: q.found.t }); } else p.res = { ok: q.tries ? 0 : null, pts: 0 }; });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: c.it[0].replace('___', c.it[1]), sub: 'Le mot qui manquait : ' + c.it[1], rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // Réglages avant lancement
  // ====================================================================================================================
  K[38] = ['n', 'sec']; O[38] = { n: opt('n', 'Nombre de questions', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps pour voter', sec([15, 20, 30]), '20') };
  K[39] = ['n', 'sec']; O[39] = { n: opt('n', 'Nombre de manches', ['2', '3', '4'], '3'), sec: opt('sec', 'Temps pour deviner', sec([15, 20, 30]), '20') };
  K[40] = ['n']; O[40] = { n: opt('n', 'Nombre de manches', ['3', '5', '8'], '5') };
  K[41] = ['n', 'wn', 'show', 'sec']; O[41] = { n: opt('n', 'Nombre de manches', ['3', '5', '8'], '5'), wn: opt('wn', 'Nombre de mots à retenir', ['5', '7', '9'], '7'), show: opt('show', 'Temps pour mémoriser', sec([5, 7, 10]), '7'), sec: opt('sec', 'Temps pour répondre', sec([10, 15, 25]), '15') };
  K[42] = ['n', 'sec']; O[42] = { n: opt('n', 'Nombre de questions', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps pour répondre', sec([10, 15, 25]), '15') };
  K[43] = ['n', 'sec']; O[43] = { n: opt('n', 'Nombre de manches', ['3', '4', '6'], '4'), sec: opt('sec', 'Durée d\'une manche', sec([30, 45, 60]), '45') };
  K[44] = ['n', 'sec']; O[44] = { n: opt('n', 'Nombre de chaînes', ['2', '3', '4'], '3'), sec: opt('sec', 'Temps pour jouer son tour', sec([10, 15, 20]), '15') };
  K[45] = ['diff', 'n', 'sec']; O[45] = { diff: opt('diff', 'Difficulté', ['Facile', 'Moyen', 'Difficile', 'Progressif'], 'Progressif'), n: opt('n', 'Nombre de mots', ['4', '6', '10'], '6'), sec: opt('sec', 'Temps par mot', sec([20, 30, 45]), '30') };
  K[46] = ['n', 'sec']; O[46] = { n: opt('n', 'Nombre de duels', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps pour répondre', sec([8, 12, 20]), '12') };
  K[47] = ['n', 'sec']; O[47] = { n: opt('n', 'Nombre d\'expressions', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps par expression', sec([15, 25, 40]), '25') };

  var css = [
    '#telRoot .t3-chr{font:900 clamp(110px,34cqh,380px) Montserrat,Inter,sans-serif;line-height:1;color:#ffd23f;text-shadow:0 1cqh 0 rgba(0,0,0,.3);font-variant-numeric:tabular-nums}#telRoot .t3-chr.hide{color:#8ea0e0;letter-spacing:.2em}',
    '#telRoot .t3-words{display:flex;flex-wrap:wrap;gap:2cqh 2cqw;justify-content:center;max-width:92cqw}#telRoot .t3-words span{background:#fff;color:#14204d;border-radius:2cqw;padding:1.6cqh 2.6cqw;font:900 clamp(22px,3.8cqw,70px) Montserrat,Inter,sans-serif;box-shadow:0 .6cqh 0 rgba(0,0,0,.25)}',
    '#telRoot .t3-lt{display:flex;flex-wrap:wrap;gap:1.4cqw;justify-content:center;max-width:94cqw}#telRoot .t3-lt b{width:9cqw;height:9cqw;border-radius:1.8cqw;background:#fff;color:#14204d;display:grid;place-items:center;font:900 clamp(30px,5.8cqw,110px) Montserrat,Inter,sans-serif;box-shadow:0 .6cqh 0 rgba(0,0,0,.25)}',
    '#telRoot .t3-chain{font:700 clamp(14px,2cqw,36px) Inter,sans-serif;color:#c4d0ff;text-align:center;max-width:92cqw;min-height:1.2em}',
    '#telRoot .t3-last{font:900 clamp(44px,9cqw,170px) Montserrat,Inter,sans-serif;line-height:1.05;text-align:center;letter-spacing:.04em}#telRoot .t3-last em{font-style:normal;color:#ffd23f}'
  ].join('');
  var st = document.createElement('style'); st.id = 'tel4css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
})(typeof window !== 'undefined' ? window : this);
