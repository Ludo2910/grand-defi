// Le Grand Défi · Mode télécommande, jeux de soirée en plus :
// 28 Vrai ou faux · 29 Qui a dit ça ? · 30 Le plus probable · 31 Le menteur · 32 Tous au crayon · 33 Pyramide des mots · 34 Le bon ordre · 35 Plus proche du milieu · 36 Duel de calcul · 37 Qui suis-je ?
// Ils utilisent les mêmes écrans que les autres jeux (votes, saisie de texte, chiffres, dessin) ; seul « Le bon ordre » ajoute un écran de rangement sur le téléphone.
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api || !root.SALLE) return;
  var A = TEL._api, G = A.GAMES, U = A.U, TB = A.TB, esc = A.esc, now = A.now, mask = A.mask, T = A.T, plist = A.plist, online = A.online, K = A.KEYS, O = A.OWN;
  var GEN = root.SALLE.gen || {}, D = root.TEL3_DATA || {};
  var sec = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var opt = function (k, lab, choices, def) { return { k: k, lab: lab, choices: choices, def: def }; };
  var plus = function (n) { return (n > 0 ? '+' : '') + n; };
  var clamp01 = function (x) { return Math.min(1, Math.max(0, x)); };
  var fast = function (p, t) { return clamp01((p.ans.t - t.qStart) / Math.max(1, t.T)); };
  var q0 = function (p) { if (!p.q) p.q = {}; return p.q; };
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var ordF = function (n) { return n + (n === 1 ? 'er' : 'ᵉ'); };

  // ---- morceaux communs ---------------------------------------------------------------------------------------------
  function setQ(ms) { var t = T(); t.qEnd = now() + ms; t.T = ms; }
  function resetQ() { plist().forEach(function (p) { p.q = {}; }); }
  // fin de question : tout le monde a répondu (ou le temps est écoulé) → on appelle fn (la révélation par défaut)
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

  // ---- dessins : les traits arrivent en coordonnées 0..1 ; on les rejoue en image vectorielle (rien n'est envoyé tel quel à la page) ----
  function svgOf(strokes) {
    var h = '';
    Object.keys(strokes || {}).forEach(function (k) {
      var s = strokes[k], c = /^#[0-9a-f]{3,8}$/i.test(s.c) ? s.c : '#111111', w = Math.min(0.1, Math.max(0.002, +s.w || 0.012)), pts = (s.p || []).filter(function (q) { return q && isFinite(q[0]) && isFinite(q[1]); });
      if (!pts.length) return;
      if (pts.length === 1) h += '<circle cx="' + (+pts[0][0]).toFixed(4) + '" cy="' + (+pts[0][1]).toFixed(4) + '" r="' + (w / 2).toFixed(4) + '" fill="' + c + '"/>';
      else h += '<polyline points="' + pts.map(function (q) { return (+q[0]).toFixed(4) + ',' + (+q[1]).toFixed(4); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="' + w.toFixed(4) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    return '<svg class="t3-draw" viewBox="0 0 1 1"><rect width="1" height="1" fill="#fff"/>' + h + '</svg>';
  }
  var hasInk = function (s) { return Object.keys(s || {}).some(function (k) { return s[k].p && s[k].p.length; }); };

  // ====================================================================================================================
  // 28. Vrai ou faux : une affirmation faite avec les questions du Collège ou de la culture générale
  // ====================================================================================================================
  G[28] = {
    num: 28, title: 'Vrai ou faux', tag: 'Une affirmation : vrai ou faux ?', kind: 'qcm', col: ['#15b392', '#0a6b5a'], n: 10, unit: 'affirmations', sec: 12, hint: 'Réponds sur ton téléphone',
    prep: function () { T().used = {}; },
    ask: function () {
      var t = T(), it = A.qcmItem(); if (!it) return null;
      var truth = Math.random() < 0.5, wrong = it.ch.filter(function (c, i) { return i !== it.cor; }), prop = truth ? it.a : wrong[Math.floor(Math.random() * wrong.length)];
      var sc = (+t.cfg.sec || this.sec) * 1000;
      t.cur = { it: it, truth: truth, prop: prop, a: it.a, cor: truth ? 0 : 1, pm: it.pm, x: '' };
      t.qEnd = now() + sc; t.T = sc;
      return { kind: 'qcm', q: it.q + ' Réponse proposée : ' + prop, ch: ['Vrai', 'Faux'], cc: [3, 0], cat: it.cat };
    },
    answer: function (p, v) {
      if (p.ans || (v !== 0 && v !== 1)) return null;
      p.ans = { v: v, t: now() }; return { locked: 1 };
    },
    qView: function () {
      var c = T().cur;
      return '<div class="t3-q">' + esc(c.it.q) + '</div><div class="t3-prop">« ' + esc(c.prop) + ' »</div><div class="t3-vf"><span class="v">VRAI</span><span class="f">FAUX</span></div>';
    },
    score: function () {
      var t = T(), C = t.cur, rows = [], right = [], cnt = [0, 0];
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; p.streak = 0; return; }
        cnt[p.ans.v]++;
        if (p.ans.v === C.cor) {
          p.streak++;
          var base = Math.round(10 - 5 * fast(p, t)) * C.pm, bonus = p.streak >= 2 ? Math.min(3, p.streak - 1) : 0;
          p.res = { ok: 1, pts: base + bonus, st: p.streak }; right.push(p);
        } else { p.streak = 0; p.res = { ok: 0, pts: 0 }; }
      });
      if (right.length === 1 && online().length >= 3) { right[0].res.pts += 3; right[0].res.msg = 'Le seul à avoir trouvé ! +3'; }
      right.forEach(function (p) { rows.push({ pid: p.pid, pts: p.res.pts, t: p.ans.t, tag: right.length === 1 && online().length >= 3 ? 'Seul contre tous' : '' }); });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: C.truth ? 'VRAI' : 'FAUX', sub: C.truth ? '' : 'La bonne réponse : ' + C.a, cnt: cnt, rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…', q: C.it.q, prop: C.prop, truth: C.truth };
    },
    rView: function (r) {
      return '<div class="t3-col"><div class="t3-q">' + esc(r.q) + '</div><div class="t3-prop">« ' + esc(r.prop) + ' »</div><div class="t3-vf res"><span class="v ' + (r.truth ? 'cor' : 'dim') + '">VRAI<em>' + r.cnt[0] + '</em></span><span class="f ' + (r.truth ? 'dim' : 'cor') + '">FAUX<em>' + r.cnt[1] + '</em></span></div>' +
        (r.sub ? '<div class="tv-info" style="text-align:center">' + esc(r.sub) + '</div>' : '') + board(r) + '</div>';
    }
  };

  // ====================================================================================================================
  // 29. Qui a dit ça ? : chacun écrit une phrase sur lui, puis on devine qui a écrit quoi
  // ====================================================================================================================
  var clean = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n); };
  G[29] = {
    num: 29, title: 'Qui a dit ça ?', tag: 'Devine qui a écrit chaque phrase', kind: 'qcm', col: ['#8b5cf6', '#4a2a9e'], n: 5, unit: 'phrases', min: 3, own: true, quiet: true, hint: 'D\'abord on écrit, ensuite on devine',
    calcN: function (c) { return Math.min(+c.n || 5, online().length) + 1; },
    prep: function () { T().gst = { txt: {}, order: null }; },
    cntOf: function (p) { var c = T().cur; return !(c && c.ph === 'vote' && p.pid === c.au); },
    ask: function () {
      var t = T(), g = t.gst; resetQ();
      if (t.qi === 0) {
        g.txt = {}; g.order = null; setQ((+t.cfg.sec || 60) * 1000); t.cur = { ph: 'write', step: 1, a: '' };
        return { kind: 'word', q: 'Écris une phrase sur toi', ph2: 'Une anecdote ou un secret rigolo :', max: 90, lab: 'Étape 1 · Écriture' };
      }
      if (!g.order) {
        var ids = Object.keys(g.txt).filter(function (k) { return t.players[k]; });
        g.order = U.shuffle(ids).slice(0, t.n - 1);
      }
      var au = g.order[t.qi - 1]; if (!au) return null;
      var pl = online().slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; });
      g.ids = pl.map(function (p) { return p.pid; }); t.cur = { ph: 'vote', au: au, phrase: g.txt[au], a: '' };
      pl.forEach(function (p) { p.priv = p.pid === au ? { screen: 'secret', title: 'C\'est ta phrase !', big: '🤫', note: 'Ne dis rien : les autres cherchent qui l\'a écrite.' } : null; });
      setQ((+t.cfg.sec || 60) * 500 + 6000);
      return { kind: 'qcm', q: '« ' + g.txt[au] + ' »', ch: pl.map(function (p) { return p.name; }), lab: 'Qui a dit ça ? ' + t.qi + ' / ' + (t.n - 1) };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var t = T(), g = t.gst;
      if (p.ans) return null;
      if (t.cur.ph === 'write') {
        var s = clean(v, 90);
        if (s.length < 3) return { ok: false, msg: 'Un peu plus long…', wait: 800 };
        g.txt[p.pid] = s; p.ans = { v: s, t: now() }; return { locked: 1 };
      }
      if (p.pid === t.cur.au || typeof v !== 'number' || !g.ids || !g.ids[v]) return null;
      p.ans = { v: g.ids[v], t: now() }; return { locked: 1 };
    },
    tick: function (t) {
      var T_ = T();
      endTo(t, function (p) { return !!p.ans; }, T_.cur.ph === 'write' ? toNext : toReveal);
    },
    qView: function () {
      var c = T().cur;
      if (c.ph === 'write') return '<div class="tv-big" style="font-size:clamp(34px,6cqw,110px)">✍️ Écrivez une phrase sur vous</div><div class="tv-mid">Sur votre téléphone : une anecdote ou un secret rigolo</div>';
      return '<div class="t3-quote">« ' + esc(c.phrase) + ' »</div><div class="tv-mid">Qui a écrit ça ?</div>' + names(online());
    },
    score: function () {
      var t = T(), g = t.gst, c = t.cur, rows = [], fooled = 0;
      if (c.ph === 'write') { plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; }); return { ans: '', rows: [], none: '' }; }
      var au = t.players[c.au];
      plist().forEach(function (p) {
        if (p.pid === c.au) return;
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        if (p.ans.v === c.au) { var pts = 6 + Math.round(4 * (1 - fast(p, t))); p.res = { ok: 1, pts: pts }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t }); }
        else { p.res = { ok: 0, pts: 0, msg: 'Raté !' }; fooled++; }
      });
      if (au) { var gain = Math.min(9, fooled * 3); au.res = { ok: fooled ? 1 : 0, pts: gain, msg: fooled ? 'Tu as trompé ' + fooled + ' joueur' + (fooled > 1 ? 's' : '') + ' !' : 'Tout le monde t\'a démasqué !' }; }
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: 'C\'était ' + (au ? au.name : '?'), sub: '« ' + c.phrase + ' »', rows: rows, title: 'Ont deviné', none: 'Personne ne l\'a deviné !' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 30. Le plus probable : on vote pour le joueur « le plus susceptible de… »
  // ====================================================================================================================
  G[30] = {
    num: 30, title: 'Le plus probable', tag: 'Qui est le plus susceptible de… ? Vote !', kind: 'qcm', col: ['#ff7a45', '#a8340f'], n: 8, unit: 'questions', min: 3, own: true, quiet: true, hint: 'Vote pour la personne qui te semble la plus probable',
    seenId: function (x) { return x; },
    prep: function () { var t = T(); t.items = U.drawN(30, D.probable || [], Math.min(Math.max(t.n, 1), (D.probable || []).length), function (x) { return x; }); },
    ask: function () {
      var t = T(), s = t.items[t.qi]; if (!s) return null;
      var pl = online().slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }); resetQ();
      t.cur = { ph: 'vote', stm: s, ids: pl.map(function (p) { return p.pid; }), a: '' };
      setQ((+t.cfg.sec || 25) * 1000);
      return { kind: 'qcm', q: 'Qui est le plus susceptible de ' + s + ' ?', ch: pl.map(function (p) { return p.name; }), lab: 'Question ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var c = T().cur;
      if (p.ans || typeof v !== 'number' || !c.ids[v]) return null;
      p.ans = { v: c.ids[v], t: now() }; return { locked: 1 };
    },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    qView: function () {
      var c = T().cur;
      return '<div class="tv-mid">Qui est le plus susceptible de…</div><div class="t3-quote">' + esc(c.stm) + ' ?</div>' + names(online());
    },
    score: function () {
      var t = T(), c = t.cur, tally = {}, top = 0, win = [];
      plist().forEach(function (p) { if (p.ans) tally[p.ans.v] = (tally[p.ans.v] || 0) + 1; });
      Object.keys(tally).forEach(function (k) { top = Math.max(top, tally[k]); });
      if (top > 0) win = Object.keys(tally).filter(function (k) { return tally[k] === top; });
      plist().forEach(function (p) {
        var pts = 0, msg = '';
        if (p.ans && win.indexOf(p.ans.v) >= 0) { pts += 5; msg = 'Le groupe pense comme toi !'; }
        if (win.indexOf(p.pid) >= 0) { pts += 4; msg = 'Le plus probable, c\'est toi !'; }
        p.res = { ok: pts > 0 ? 1 : null, pts: pts, msg: msg };
      });
      var rows = plist().filter(function (p) { return tally[p.pid]; }).sort(function (a, b) { return tally[b.pid] - tally[a.pid]; }).map(function (p) { return { pid: p.pid, tag: tally[p.pid] + ' vote' + (tally[p.pid] > 1 ? 's' : ''), pts: p.res.pts }; });
      var wn = win.map(function (k) { return t.players[k] ? t.players[k].name : ''; }).join(' et ');
      return { ans: wn ? wn : 'Personne n\'a voté', sub: wn ? 'Le plus susceptible de ' + c.stm : '', rows: rows, title: 'Les votes', none: '' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 31. Le menteur : un joueur dit 3 affirmations sur lui (2 vraies, 1 fausse), les autres trouvent la fausse
  // ====================================================================================================================
  var ROMAN = ['1ʳᵉ', '2ᵉ', '3ᵉ'];
  G[31] = {
    num: 31, title: 'Le menteur', tag: '2 vérités, 1 mensonge : trouve le faux', kind: 'qcm', col: ['#3a6ee0', '#1b2f7a'], n: 6, unit: 'phases', min: 3, own: true, quiet: true, hint: 'Écoute bien : une seule affirmation est fausse',
    calcN: function (c) { return (+c.n || 3) * 2; },
    prep: function () { T().gst = {}; },
    cntOf: function (p) { var t = T(), c = t.cur, g = t.gst; if (!c || !g) return true; return c.ph === 'prep' ? p.pid === g.sp : p.pid !== g.sp; },
    ask: function () {
      var t = T(), g = t.gst, pl = online(), round = Math.floor(t.qi / 2) + 1, R = t.n / 2; resetQ();
      if (t.qi % 2 === 0) {
        var sp = pickRole('m', pl); g.sp = sp.pid; g.lie = null;
        pl.forEach(function (p) {
          p.priv = p.pid === sp.pid ? { ch: ROMAN.map(function (x) { return 'La ' + x + ' est fausse'; }), screen: null }
            : { screen: 'secret', title: sp.name + ' prépare 3 affirmations…', big: '🤥', note: 'Écoute bien : une seule sera fausse !' };
        });
        setQ(75000); t.cur = { ph: 'prep', step: 1, a: '' };
        return { kind: 'qcm', q: 'Dis 3 affirmations sur toi à voix haute : 2 vraies et 1 fausse. Laquelle est fausse ?', ch: ROMAN.map(function (x) { return 'La ' + x; }), lab: 'Manche ' + round + ' / ' + R + ' · à toi de parler' };
      }
      var spp = t.players[g.sp]; if (g.lie == null) g.lie = Math.floor(Math.random() * 3);
      pl.forEach(function (p) { p.priv = p.pid === g.sp ? { screen: 'secret', title: 'Pas un mot !', big: '🤐', note: 'Les autres votent… ne les aide pas.' } : null; });
      setQ((+t.cfg.sec || 25) * 1000); t.cur = { ph: 'vote', a: '' };
      return { kind: 'qcm', q: 'Quelle affirmation de ' + (spp ? spp.name : '?') + ' est fausse ?', ch: ROMAN.map(function (x) { return 'La ' + x; }), lab: 'Manche ' + round + ' / ' + R + ' · vote' };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var t = T(), g = t.gst;
      if (p.ans || typeof v !== 'number' || v < 0 || v > 2) return null;
      if (t.cur.ph === 'prep') { if (p.pid !== g.sp) return null; g.lie = v; p.ans = { v: v, t: now() }; return { locked: 1 }; }
      if (p.pid === g.sp) return null;
      p.ans = { v: v, t: now() }; return { locked: 1 };
    },
    tick: function (t) {
      var T_ = T(), g = T_.gst;
      if (T_.cur.ph === 'prep') {
        if (g.lie != null) { if (!T_.allAt) T_.allAt = t; if (t - T_.allAt > 900) toNext(); return; }
        if (t >= T_.qEnd) { g.lie = Math.floor(Math.random() * 3); toNext(); }
        return;
      }
      endTo(t, function (p) { return !!p.ans; }, toReveal);
    },
    qView: function () {
      var t = T(), c = t.cur, sp = t.players[t.gst.sp]; if (!sp) return null;
      if (c.ph === 'prep') return mask(sp.mk, 150, 'pense') + '<div class="tv-big" style="font-size:clamp(28px,4.6cqw,84px)">' + esc(sp.name) + ' dit 3 affirmations</div><div class="tv-mid">2 vraies, 1 fausse · écoutez bien !</div>';
      return mask(sp.mk, 110, 'pense') + '<div class="tv-big" style="font-size:clamp(28px,4.6cqw,84px)">Laquelle est fausse ?</div><div class="t3-three"><span>1</span><span>2</span><span>3</span></div>';
    },
    score: function () {
      var t = T(), g = t.gst, c = t.cur, rows = [], fooled = 0, sp = t.players[g.sp];
      if (c.ph === 'prep') { plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; }); return { ans: '', rows: [], none: '' }; }
      plist().forEach(function (p) {
        if (p.pid === g.sp) return;
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        if (p.ans.v === g.lie) { var pts = 6 + Math.round(4 * (1 - fast(p, t))); p.res = { ok: 1, pts: pts }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t }); }
        else { p.res = { ok: 0, pts: 0, msg: 'Tu t\'es fait avoir !' }; fooled++; }
      });
      if (sp) { var gain = Math.min(12, fooled * 4); sp.res = { ok: fooled ? 1 : 0, pts: gain, msg: fooled ? 'Tu as trompé ' + fooled + ' joueur' + (fooled > 1 ? 's' : '') + ' !' : 'Personne ne s\'est fait avoir…' }; }
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: 'La ' + ROMAN[g.lie] + ' était fausse', sub: sp ? 'Menteur du jour : ' + sp.name : '', rows: rows, title: 'Ont trouvé le mensonge', none: 'Personne ne l\'a trouvé !' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 32. Tous au crayon : tout le monde dessine un mot secret en même temps, puis les autres devinent chaque dessin
  // ====================================================================================================================
  var wordsOk = function (w) { var n = norm(w); return [String(w)].concat(n !== String(w).toLowerCase() ? [n] : []); };
  G[32] = {
    num: 32, title: 'Tous au crayon', tag: 'Tout le monde dessine, puis on devine', kind: 'word', col: ['#f0a41e', '#a85f06'], n: 5, unit: 'dessins', min: 3, own: true, quiet: true, hint: 'Dessine ton mot secret, puis devine ceux des autres',
    calcN: function (c) { return Math.min(+c.n || 4, online().length) + 1; },
    cntOf: function (p) { var c = T().cur; return !(c && c.ph === 'guess' && p.pid === c.dpid); },
    prep: function () {
      var t = T(), Dw = GEN.dess || {}, lv = t.cfg.diff === 'Facile' ? [1] : t.cfg.diff === 'Moyen' ? [2] : t.cfg.diff === 'Difficile' ? [3] : [1, 2], pool = [];
      lv.forEach(function (l) { pool = pool.concat(Dw[l] || []); });
      if (!pool.length) pool = ['Chat', 'Maison', 'Soleil', 'Arbre', 'Voiture', 'Poisson'];
      // les mots déjà dessinés par les profils présents passent en dernier (même mémoire que le jeu « Dessin »)
      var fresh = U.drawN(10, pool, Math.min(pool.length, Math.max(8, online().length * 2)), function (x) { return x; });
      t.gst = { pool: U.shuffle(pool.filter(function (x) { return fresh.indexOf(x) < 0; })).concat(fresh.reverse()), words: {}, order: null }; t.dall = {};
    },
    drawIn: function (p, m) {
      var t = T(); if (!t.cur || t.cur.ph !== 'draw') return;
      if (m.clr) { t.dall[p.pid] = {}; return; }
      if (!m.p || !m.p.length) return;
      var s = t.dall[p.pid] = t.dall[p.pid] || {}, st = s[m.i] || (s[m.i] = { c: m.c || '#111', w: m.w || 0.012, p: [] });
      if (st.p.length > 3000) return;
      m.p.forEach(function (q) { if (q && isFinite(q[0]) && isFinite(q[1])) st.p.push([clamp01(+q[0]), clamp01(+q[1])]); });
    },
    ask: function () {
      var t = T(), g = t.gst, pl = online(); resetQ();
      if (t.qi === 0) {
        t.dall = {};
        pl.forEach(function (p) {
          var w = g.pool.pop() || 'Chat'; g.words[p.pid] = w; try { U.seenMarkN(10, w); } catch (e) { /* ignoré */ }
          p.priv = { screen: 'draw', title: 'Dessine :', big: String(w).toUpperCase(), btn: 'J\'ai fini' };
        });
        setQ((+t.cfg.sec || 75) * 1000); t.cur = { ph: 'draw', step: 1, a: '' };
        return { kind: 'word', q: 'Tout le monde dessine', lab: 'Étape 1 · Dessinez' };
      }
      if (!g.order) g.order = U.shuffle(Object.keys(t.dall).filter(function (k) { return t.players[k] && g.words[k] && hasInk(t.dall[k]); })).slice(0, t.n - 1);
      var ap = g.order[t.qi - 1]; if (!ap) return null;
      var w = g.words[ap], ms = 40000, au = t.players[ap];
      pl.forEach(function (p) { p.priv = p.pid === ap ? { screen: 'secret', title: 'On devine ton dessin !', big: '🎨', note: 'Chut… ne dis rien.' } : null; });
      t.cur = { ph: 'guess', dpid: ap, a: w, oks: wordsOk(w), ms: ms, draw: t.dall[ap] };
      setQ(ms);
      return { kind: 'word', q: (au ? au.name : '?') + ' a dessiné…', hint: String(w).length + ' lettres', lab: 'Dessin ' + t.qi + ' / ' + (t.n - 1) };
    },
    answered: function (p) { var c = T().cur; return c && c.ph === 'draw' ? !!p.ans : !!(p.q && p.q.found); },
    answer: function (p, v) {
      var t = T(), c = t.cur;
      if (c.ph === 'draw') { if (p.ans) return null; p.ans = { t: now() }; return { locked: 1 }; }
      var q = q0(p);
      if (typeof v !== 'string' || q.found || p.pid === c.dpid) return null;
      if (now() < (q.lock || 0)) return { ok: false, msg: 'Un instant…', wait: q.lock - now() + 100 };
      if (TB.sameAnswer(v, c.oks)) {
        var pts = Math.max(1, Math.round(10 - 5 * clamp01((now() - t.qStart) / c.ms)) - (q.tries || 0));
        q.found = { pts: pts, t: now() }; p.ans = { v: v, t: now() }; return { ok: true, pts: pts, locked: 1 };
      }
      q.tries = (q.tries || 0) + 1; q.lock = now() + 1200;
      return { ok: false, msg: 'Raté… retente !', wait: 1200 };
    },
    ack: function (p) { var c = T().cur; if (c && c.ph === 'draw') return { locked: p.ans ? 1 : 0 }; var q = q0(p); return q.found ? { ok: true, pts: q.found.pts, locked: 1 } : { locked: 0 }; },
    tick: function (t) {
      var T_ = T(), c = T_.cur;
      if (c.ph === 'draw') return endTo(t, function (p) { return !!p.ans; }, toNext);
      endTo(t, function (p) { return p.q && p.q.found; }, toReveal);
    },
    live: function () {
      var c = T().cur;
      if (c && c.ph === 'draw') {
        var d = T().dall || {};
        plist().forEach(function (p) { var e = document.getElementById('t3d-' + p.pid); if (e) e.className = (p.ans ? 'ok' : hasInk(d[p.pid]) ? 'on' : ''); });
      } else {
        var f = document.getElementById('tvFound');
        if (f) f.innerHTML = plist().filter(function (p) { return p.q && p.q.found; }).sort(function (a, b) { return a.q.found.t - b.q.found.t; }).map(function (p) { return '<div class="tv-p">' + mask(p.mk, 40) + '<span>' + esc(p.name) + '</span><b>✓</b></div>'; }).join('');
      }
    },
    qView: function () {
      var t = T(), c = t.cur;
      if (c.ph === 'draw') return '<div class="tv-big" style="font-size:clamp(34px,6cqw,110px)">🎨 Dessinez votre mot !</div><div class="t3-ink">' + online().map(function (p) { return '<span id="t3d-' + p.pid + '">' + mask(p.mk, 54) + '<b>' + esc(p.name) + '</b></span>'; }).join('') + '</div>';
      var au = t.players[c.dpid]; if (!au) return null;
      return '<div style="display:flex;align-items:center;gap:2cqw;flex:none">' + mask(au.mk, 70) + '<div class="tv-big" style="font-size:clamp(22px,3.4cqw,60px)">Dessin de ' + esc(au.name) + '</div></div>' + svgOf(c.draw) + cntBox;
    },
    score: function () {
      var t = T(), c = t.cur, rows = [];
      if (c.ph === 'draw') { plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; }); return { ans: '', rows: [], none: '' }; }
      plist().forEach(function (p) {
        if (p.pid === c.dpid) return;
        var q = q0(p);
        if (q.found) { p.res = { ok: 1, pts: q.found.pts }; rows.push({ pid: p.pid, pts: q.found.pts, t: q.found.t }); } else p.res = { ok: q.tries ? 0 : null, pts: 0 };
      });
      var au = t.players[c.dpid];
      if (au) { var gain = Math.min(10, rows.length * 3); au.res = { ok: rows.length ? 1 : 0, pts: gain, msg: rows.length ? 'Tes copains ont trouvé !' : 'Personne n\'a trouvé…' }; }
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: c.a, sub: au ? 'Dessiné par ' + au.name : '', rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { var c = T().cur; return '<div class="t3-col">' + (c && c.draw ? svgOf(c.draw) : '') + rv(r) + '</div>'; }
  };

  // ====================================================================================================================
  // 33. Pyramide des mots : une catégorie et une lettre, seuls les mots que personne d'autre n'a trouvés rapportent gros
  // ====================================================================================================================
  var keyOf = function (w) { var k = norm(w).replace(/[^a-z]/g, ''); return k.length > 3 ? k.replace(/[sx]$/, '') : k; };
  G[33] = {
    num: 33, title: 'Pyramide des mots', tag: 'Un mot que personne d\'autre n\'a trouvé', kind: 'word', col: ['#2a8ad6', '#14407a'], n: 6, unit: 'manches', min: 2, own: true, quiet: true, hint: 'Un mot par joueur : les mots en double ne rapportent presque rien',
    seenId: function (x) { return x.c + '|' + x.l; },
    prep: function () {
      var t = T(), pairs = [];
      (D.pyra || []).forEach(function (c) { (D.pyraLettres || []).forEach(function (l) { pairs.push({ c: c, l: l }); }); });
      t.items = U.drawN(33, pairs, Math.min(Math.max(t.n, 1), pairs.length), function (x) { return x.c + '|' + x.l; });
    },
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null; resetQ();
      t.cur = { it: it, words: {}, a: '' }; setQ((+t.cfg.sec || 30) * 1000);
      return { kind: 'word', q: it.c + ' qui commence par ' + it.l, ph2: 'Ton mot (un seul) :', max: 24, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var t = T(), L = t.cur.it.l.toLowerCase();
      if (p.ans || typeof v !== 'string') return null;
      var s = clean(v, 24), n = norm(s).replace(/[^a-z]/g, '');
      if (n.length < 3 || n.charAt(0) !== L) return { ok: false, msg: 'Un mot de 3 lettres ou plus qui commence par ' + t.cur.it.l, wait: 1400 };
      t.cur.words[p.pid] = s; p.ans = { v: s, t: now() }; return { locked: 1 };
    },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    qView: function () {
      var c = T().cur;
      return '<div class="tv-mid">' + esc(c.it.c) + ' qui commence par</div><div class="t3-letter">' + esc(c.it.l) + '</div>' + cntBox;
    },
    live: function () {
      var f = document.getElementById('tvFound');
      if (f) f.innerHTML = plist().filter(function (p) { return p.ans; }).map(function (p) { return '<div class="tv-p">' + mask(p.mk, 40) + '<span>' + esc(p.name) + '</span><b>✓</b></div>'; }).join('');
    },
    score: function () {
      var t = T(), c = t.cur, grp = {}, rows = [];
      plist().forEach(function (p) { var w = c.words[p.pid]; if (w) { var k = keyOf(w); (grp[k] = grp[k] || []).push(p.pid); } });
      plist().forEach(function (p) {
        var w = c.words[p.pid];
        if (!w) { p.res = { ok: null, pts: 0 }; return; }
        var n = grp[keyOf(w)].length, pts = n === 1 ? 10 : 2;
        p.res = { ok: n === 1 ? 1 : 0, pts: pts, msg: n === 1 ? 'Un mot que personne d\'autre n\'a !' : 'Le même mot que ' + (n - 1) + ' autre' + (n > 2 ? 's' : '') };
        rows.push({ pid: p.pid, pts: pts, tag: w, t: p.ans.t });
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: c.it.c + ' en ' + c.it.l, sub: 'Seuls les mots uniques rapportent 10 points', rows: rows, title: 'Les mots', none: 'Personne n\'a répondu…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // 34. Le bon ordre : 4 éléments à ranger (le plus vite possible)
  // ====================================================================================================================
  var lastGroup = '';
  function pickOrder() {
    var groups = (D.ordre || []).slice();
    for (var g = 0; g < groups.length * 3; g++) {
      var gr = groups[Math.floor(Math.random() * groups.length)];
      if (gr.id === lastGroup && groups.length > 1) continue;
      for (var tr = 0; tr < 80; tr++) {
        var it = U.shuffle(gr.it).slice(0, 4).sort(function (a, b) { return a[1] - b[1]; }), ok = true;
        for (var i = 1; i < 4 && ok; i++) {
          if (gr.mode === 'r') ok = it[i][1] / it[i - 1][1] >= gr.gap;
          else if (gr.mode === 'd') ok = it[i][1] - it[i - 1][1] >= gr.gap;
          else ok = it[i][1] !== it[i - 1][1];
        }
        if (ok && U.seen && U.seen(34, gr.id + ':' + it.map(function (x) { return x[0]; }).join('|')) && tr < 60) continue;
        if (ok) { lastGroup = gr.id; try { U.seenMarkN(34, gr.id + ':' + it.map(function (x) { return x[0]; }).join('|')); } catch (e) { /* ignoré */ } return { gr: gr, asc: Math.random() < 0.6, sorted: it }; }
      }
    }
    return null;
  }
  G[34] = {
    num: 34, title: 'Le bon ordre', tag: 'Range 4 éléments dans le bon ordre', kind: 'order', col: ['#8b5cf6', '#4a2a9e'], n: 8, unit: 'classements', own: true, quiet: true, hint: 'Touche les éléments dans le bon ordre, du premier au dernier',
    prep: function () { lastGroup = ''; },
    ask: function () {
      var t = T(), o = pickOrder(); if (!o) return null; resetQ();
      var good = o.asc ? o.sorted.slice() : o.sorted.slice().reverse(), show;
      do { show = U.shuffle(good); } while (show.every(function (x, i) { return x === good[i]; }));
      var correct = good.map(function (x) { return show.indexOf(x); });
      t.cur = { gid: o.gr.id, good: good, show: show, correct: correct, a: '' }; setQ((+t.cfg.sec || 30) * 1000);
      return { kind: 'order', q: o.asc ? o.gr.asc : o.gr.desc, items: show.map(function (x) { return x[0]; }), lab: 'Classement ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      if (p.ans || !Array.isArray(v) || v.length !== 4) return null;
      var seen = {}; for (var i = 0; i < 4; i++) { if (typeof v[i] !== 'number' || v[i] < 0 || v[i] > 3 || seen[v[i]]) return null; seen[v[i]] = 1; }
      p.ans = { v: v.slice(), t: now() }; return { locked: 1 };
    },
    tick: function (t) { endTo(t, function (p) { return !!p.ans; }, toReveal); },
    qView: function () {
      var t = T(), c = t.cur, m = t.qmsg;
      return '<div class="tv-big" style="font-size:clamp(24px,4cqw,72px)">' + esc(m.q) + '</div><div class="t3-tiles">' + c.show.map(function (x, i) { return '<div class="k' + i + '">' + esc(x[0]) + '</div>'; }).join('') + '</div>';
    },
    score: function () {
      var t = T(), c = t.cur, rows = [], grp = (D.ordre || []).filter(function (g) { return g.id === c.gid; })[0];
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        var pos = 0; p.ans.v.forEach(function (x, i) { if (x === c.correct[i]) pos++; });
        var pts = pos === 4 ? 10 + Math.round(3 * (1 - fast(p, t))) : pos * 2;
        p.res = { ok: pos === 4 ? 1 : 0, pts: pts, msg: pos === 4 ? 'Dans le bon ordre !' : pos ? pos + ' bien placé' + (pos > 1 ? 's' : '') : 'Pas dans le bon ordre' };
        rows.push({ pid: p.pid, pts: pts, tag: pos === 4 ? 'Parfait' : pos + ' / 4', t: p.ans.t });
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: '', rows: rows, title: 'Les classements', none: 'Personne n\'a répondu…', list: c.good.map(function (x) { return [x[0], grp.fmt(x[1])]; }), q: t.qmsg.q };
    },
    rView: function (r) {
      return '<div class="t3-col"><div class="t3-list">' + r.list.map(function (x, i) { return '<div><i>' + (i + 1) + '</i><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></div>'; }).join('') + '</div>' + board(r) + '</div>';
    }
  };

  // ====================================================================================================================
  // 35. Plus proche du milieu : on gagne en étant au milieu du groupe, pas en trouvant la bonne réponse
  // ====================================================================================================================
  G[35] = {
    num: 35, title: 'Plus proche du milieu', tag: 'Sois au milieu du groupe', kind: 'num', col: ['#2fa4d6', '#0f4f7a'], n: 6, unit: 'questions', sec: 30, min: 3, hint: 'Ne cherche pas la bonne réponse : vise le milieu des réponses du groupe',
    seenId: function (x) { return x.q; }, seenNum: 7,
    prep: function () {
      var t = T(), list = A.pickL(7, U.data().estim, t.cfg, t.n);
      t.items = U.drawN(7, list, t.n, function (x) { return x.q; });
    },
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null;
      var sc = (+t.cfg.sec || this.sec) * 1000; t.cur = { it: it, a: it.a }; t.qEnd = now() + sc; t.T = sc;
      return { kind: 'num', q: it.q, unit: it.u || '' };
    },
    answer: function (p, v) {
      var g = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
      if (p.ans || isNaN(g)) return null;
      p.ans = { v: g, t: now() }; return { locked: 1 };
    },
    score: function () {
      var t = T(), C = t.cur, ans = plist().filter(function (p) { return p.ans; }), vals = ans.map(function (p) { return p.ans.v; }).sort(function (a, b) { return a - b; }), med = 0, rows = [];
      plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; });
      if (vals.length) { var m = vals.length >> 1; med = vals.length % 2 ? vals[m] : (vals[m - 1] + vals[m]) / 2; }
      var rk = ans.map(function (p) { return { p: p, d: Math.abs(p.ans.v - med) }; }).sort(function (a, b) { return a.d - b.d || a.p.ans.t - b.p.ans.t; }), PT = [10, 6, 4], place = 0, prev = null;
      rk.forEach(function (r, i) {
        if (prev === null || r.d !== prev) { place = i; prev = r.d; }
        var pts = place < 3 ? PT[place] : 2;
        r.p.res = { ok: place === 0 ? 1 : null, pts: pts, msg: place === 0 ? 'Pile au milieu du groupe !' : ordF(place + 1) + ' place' };
        rows.push({ pid: r.p.pid, pts: pts, tag: String(r.p.ans.v).replace('.', ',') });
      });
      var fm = function (x) { return String(Math.round(x * 100) / 100).replace('.', ',') + (C.it.u ? ' ' + C.it.u : ''); };
      return { ans: vals.length ? 'Le milieu du groupe : ' + fm(med) : 'Personne n\'a répondu', sub: 'La vraie réponse : ' + fm(C.a), rows: rows, title: 'Les plus proches du milieu', none: '' };
    },
    rView: function (r) { return rv(r); }
  };

  // ====================================================================================================================
  // Réglages avant lancement
  // ====================================================================================================================
  // les sujets, niveaux et difficultés sont ceux des jeux dont ces questions viennent (26 et 7) ; la difficulté « Progressive » est proposée en premier

  // ---- 36 Duel de calcul : un calcul de tête, le plus rapide à trouver gagne le plus de points --------------------------------
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function calc(lv) {
    var a, b, c, k = rnd(0, 2);
    if (lv === 1) {
      if (k === 0) { a = rnd(12, 59); b = rnd(11, 39); return { q: a + ' + ' + b, a: a + b }; }
      if (k === 1) { a = rnd(40, 99); b = rnd(11, a - 12); return { q: a + ' − ' + b, a: a - b }; }
      a = rnd(3, 9); b = rnd(3, 9); return { q: a + ' × ' + b, a: a * b };
    }
    if (lv === 2) {
      if (k === 0) { a = rnd(12, 25); b = rnd(3, 9); return { q: a + ' × ' + b, a: a * b }; }
      if (k === 1) { b = rnd(3, 9); c = rnd(6, 15); return { q: (b * c) + ' ÷ ' + b, a: c }; }
      a = rnd(6, 9); b = rnd(6, 9); c = rnd(5, 20); return { q: a + ' × ' + b + ' + ' + c, a: a * b + c };
    }
    if (k === 0) { var pc = [10, 15, 20, 25, 50, 75][rnd(0, 5)], n = rnd(2, 16) * 20; return { q: pc + ' % de ' + n, a: pc * n / 100 }; }
    if (k === 1) { a = rnd(12, 20); return { q: a + ' au carré', a: a * a }; }
    a = rnd(13, 19); b = rnd(12, 19); return { q: a + ' × ' + b, a: a * b };
  }
  G[36] = {
    num: 36, title: 'Duel de calcul', tag: 'Le plus rapide trouve le résultat', kind: 'num', col: ['#e7943a', '#a14d0c'], n: 10, unit: 'calculs', sec: 20, min: 2, hint: 'Calcule de tête, sans calculatrice',
    prep: function () { T().used = {}; },
    ask: function () {
      var t = T(), lv = String(t.cfg.diff || 'Progressif'), L, r = t.qi / Math.max(1, t.n);
      if (lv === 'Facile') L = 1; else if (lv === 'Moyen') L = 2; else if (lv === 'Difficile') L = 3; else L = r < 0.4 ? 1 : r < 0.8 ? 2 : 3;
      var c, g = 0; do { c = calc(L); g++; } while ((t.used[c.q] || (U.seen && U.seen(36, c.q))) && g < 40); t.used[c.q] = 1; try { U.seenMarkN(36, c.q); } catch (e) { /* ignoré */ }
      var sc = (+t.cfg.sec || this.sec) * 1000; t.cur = { q: c.q, a: c.a, lv: L }; t.qEnd = now() + sc; t.T = sc;
      return { kind: 'num', q: 'Calcule : ' + c.q, unit: '' };
    },
    answer: function (p, v) {
      var g = parseFloat(String(v).replace(',', '.').replace(/\s/g, ''));
      if (p.ans || isNaN(g)) return null;
      p.ans = { v: g, t: now() }; return { locked: 1 };
    },
    score: function () {
      var t = T(), C = t.cur, rows = [], ok = [];
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        if (Math.abs(p.ans.v - C.a) < 1e-9) { p.res = { ok: 1, pts: Math.round(10 - 5 * fast(p, t)) }; ok.push(p); }
        else p.res = { ok: 0, pts: 0 };
      });
      ok.sort(function (a, b) { return a.ans.t - b.ans.t; });
      if (ok.length) { ok[0].res.pts += 3; ok[0].res.msg = 'Le plus rapide ! +3'; }
      ok.forEach(function (p) { rows.push({ pid: p.pid, pts: p.res.pts, tag: (Math.round((p.ans.t - t.qStart) / 100) / 10 + ' s').replace('.', ',') }); });
      return { ans: String(C.a).replace('.', ','), sub: C.q + ' = ' + String(C.a).replace('.', ','), rows: rows, title: 'Ont trouvé', none: 'Personne n\'a trouvé…' };
    },
    rView: function (r) { return rv(r); }
  };

  // ---- 37 Qui suis-je ? : les indices de « Indices qui tombent », mais seulement des personnages, des héros et des créatures ------
  if (G[2]) {
    G[37] = Object.assign({}, G[2], {
      num: 37, title: 'Qui suis-je ?', tag: 'Devine le personnage avec les indices', col: ['#7b4cd6', '#3d1f86'], acc: '#8b5cf6', n: 6, unit: 'personnages',
      prep: function () {
        var t = T(), okc = { 'Personnages': 1, 'Histoire': 1, 'Mythologie': 1, 'Créatures': 1, 'Héros': 1, 'Œuvres': 1 };
        var all = (U.data().indices || []).filter(function (x) { return okc[x.cat]; }), list = A.pickL(37, all, t.cfg, t.n);
        if (!list || list.length < t.n) list = all;
        t.items = U.drawN(37, list, t.n, function (x) { return x.r; }); t.cls = null;
      }
    });
  }

  function borrow(num, from, keys) {
    keys.forEach(function (k) {
      Object.defineProperty(O[num], k, {
        enumerable: true, configurable: true,
        get: function () {
          var g = root.SALLE._games && root.SALLE._games[from], o = g && g.opts && g.opts.filter(function (x) { return x.k === k; })[0];
          if (!o) return null;
          var first = o.choices[0], fv = typeof first === 'object' ? first.v : first, def = o.def != null ? o.def : fv;
          if (k === 'diff') { var pr = o.choices.filter(function (c) { return (typeof c === 'object' ? c.v : c) === 'Progressif'; })[0]; if (pr) def = 'Progressif'; }
          return Object.assign({}, o, { def: def });
        }
      });
    });
  }
  K[28] = ['mat', 'niv', 'diff', 'n', 'sec']; O[28] = { n: opt('n', 'Nombre d\'affirmations', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps pour répondre', sec([8, 12, 20]), '12') }; borrow(28, 26, ['mat', 'niv', 'diff']);
  K[29] = ['n', 'sec']; O[29] = { n: opt('n', 'Nombre de phrases à deviner', ['3', '5', '8'], '5'), sec: opt('sec', 'Temps pour écrire', sec([45, 60, 90]), '60') };
  K[30] = ['n', 'sec']; O[30] = { n: opt('n', 'Nombre de questions', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps pour voter', sec([15, 25, 40]), '25') };
  K[31] = ['n', 'sec']; O[31] = { n: opt('n', 'Nombre de manches', ['2', '3', '4'], '3'), sec: opt('sec', 'Temps pour voter', sec([15, 25, 40]), '25') };
  K[32] = ['diff', 'n', 'sec']; O[32] = { diff: opt('diff', 'Difficulté des mots', ['Facile', 'Moyen', 'Mélangé'], 'Mélangé'), n: opt('n', 'Nombre de dessins à deviner', ['3', '5', '8'], '5'), sec: opt('sec', 'Temps pour dessiner', sec([60, 75, 100]), '75') };
  K[33] = ['n', 'sec']; O[33] = { n: opt('n', 'Nombre de manches', ['4', '6', '10'], '6'), sec: opt('sec', 'Temps par manche', sec([20, 30, 45]), '30') };
  K[34] = ['n', 'sec']; O[34] = { n: opt('n', 'Nombre de classements', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps pour ranger', sec([20, 30, 45]), '30') };
  K[35] = ['th', 'diff', 'n', 'sec']; O[35] = { n: opt('n', 'Nombre de questions', ['4', '6', '8'], '6'), sec: opt('sec', 'Temps pour répondre', sec([20, 30, 45]), '30') }; borrow(35, 7, ['th', 'diff']);
  K[36] = ['diff', 'n', 'sec']; O[36] = { diff: opt('diff', 'Difficulté des calculs', ['Facile', 'Moyen', 'Difficile', 'Progressif'], 'Progressif'), n: opt('n', 'Nombre de calculs', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps pour répondre', sec([12, 20, 30]), '20') };
  if (G[37]) { K[37] = ['nb', 'gap']; O[37] = { nb: opt('nb', 'Nombre de personnages', ['4', '6', '8'], '6'), gap: opt('gap', 'Un nouvel indice toutes les', sec([6, 9, 14]), '9') }; }

  // ---- habillage de l'écran de l'animateur : mêmes cartes, mêmes couleurs, mêmes polices que les autres jeux ----
  var css = [
    '#telRoot .t3-col{display:flex;flex-direction:column;gap:1.6cqh;min-height:0;align-items:center;width:100%}',
    '#telRoot .t3-q{font:800 clamp(20px,3cqw,54px) Montserrat,Inter,sans-serif;text-align:center;max-width:88cqw;line-height:1.2;color:#c4d0ff}',
    '#telRoot .t3-prop{font:900 clamp(30px,5.6cqw,100px) Montserrat,Inter,sans-serif;text-align:center;max-width:90cqw;line-height:1.1}',
    '#telRoot .t3-vf{display:flex;gap:3cqw;justify-content:center}#telRoot .t3-vf span{font:900 clamp(26px,4.6cqw,84px) Montserrat,Inter,sans-serif;padding:1.6cqh 4cqw;border-radius:2cqw;color:#fff;box-shadow:0 .8cqh 0 rgba(0,0,0,.3);display:flex;align-items:center;gap:1.4cqw}',
    '#telRoot .t3-vf .v{background:#22a861}#telRoot .t3-vf .f{background:#e8505b}#telRoot .t3-vf.res .dim{opacity:.35;box-shadow:none}#telRoot .t3-vf em{font-style:normal;background:rgba(0,0,0,.28);border-radius:99px;padding:0 1.2cqw;font-size:.6em}',
    '#telRoot .t3-quote{font:800 italic clamp(26px,4.6cqw,84px) Montserrat,Inter,sans-serif;text-align:center;max-width:88cqw;line-height:1.25;background:rgba(255,255,255,.12);border-radius:2.4cqw;padding:2.4cqh 3cqw}',
    '#telRoot .t3-three{display:flex;gap:3cqw}#telRoot .t3-three span{width:11cqw;height:11cqw;border-radius:2.4cqw;display:grid;place-items:center;font:900 clamp(40px,7cqw,130px) Montserrat,Inter,sans-serif;color:#fff;box-shadow:0 .8cqh 0 rgba(0,0,0,.3)}',
    '#telRoot .t3-three span:nth-child(1){background:#e8505b}#telRoot .t3-three span:nth-child(2){background:#3b82f6}#telRoot .t3-three span:nth-child(3){background:#e5a300}',
    '#telRoot .t3-draw{height:min(55cqh,58cqw);aspect-ratio:1;background:#fff;border-radius:2cqw;box-shadow:0 .6cqw 0 rgba(0,0,0,.25);flex:none}',
    '#telRoot .t3-ink{display:flex;flex-wrap:wrap;gap:1.6cqw;justify-content:center;max-width:92cqw}#telRoot .t3-ink span{display:flex;flex-direction:column;align-items:center;gap:.4cqh;opacity:.45;transition:opacity .3s}#telRoot .t3-ink span.on{opacity:1}#telRoot .t3-ink span.ok{opacity:1;filter:drop-shadow(0 0 1.2cqh #3ddc84)}#telRoot .t3-ink b{font:800 clamp(13px,1.8cqw,30px) Montserrat,Inter,sans-serif}',
    '#telRoot .t3-letter{font:900 clamp(120px,34cqh,420px) Montserrat,Inter,sans-serif;line-height:1;color:#ffd23f;text-shadow:0 1cqh 0 rgba(0,0,0,.3)}',
    '#telRoot .t3-tiles{display:grid;grid-template-columns:1fr 1fr;gap:2cqw;width:min(92%,86cqw)}#telRoot .t3-tiles div{border-radius:2.4cqw;padding:3cqh 2cqw;font:900 clamp(20px,3.2cqw,58px) Montserrat,Inter,sans-serif;text-align:center;color:#fff;box-shadow:0 .8cqh 0 rgba(0,0,0,.3);word-break:break-word}',
    '#telRoot .t3-tiles .k0{background:#e8505b}#telRoot .t3-tiles .k1{background:#3b82f6}#telRoot .t3-tiles .k2{background:#e5a300}#telRoot .t3-tiles .k3{background:#22a861}',
    '#telRoot .t3-list{display:flex;flex-direction:column;gap:1cqh;width:min(92%,80cqw)}#telRoot .t3-list div{display:flex;align-items:center;gap:1.8cqw;background:rgba(255,255,255,.14);border-radius:1.6cqw;padding:1cqh 2cqw}',
    '#telRoot .t3-list i{font:900 clamp(18px,2.6cqw,46px) Montserrat,Inter,sans-serif;font-style:normal;width:4cqw;height:4cqw;border-radius:50%;background:#ffd23f;color:#14204d;display:grid;place-items:center;flex:none}',
    '#telRoot .t3-list b{flex:1;font:800 clamp(18px,2.8cqw,50px) Montserrat,Inter,sans-serif}#telRoot .t3-list small{font:700 clamp(13px,1.9cqw,34px) Inter,sans-serif;color:#c4d0ff}'
  ].join('');
  var st = document.createElement('style'); st.id = 'tel3css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
})(typeof window !== 'undefined' ? window : this);
