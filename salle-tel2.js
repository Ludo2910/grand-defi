// Le Grand Défi · Mode télécommande, suite : les autres jeux jouables sur téléphone.
// Chaque jeu décrit ce que voit l'écran de l'animateur (qView / rView) et ce que fait le téléphone du joueur
// (saisie de texte, boutons réflexe, mot secret, vote…). Les bonnes réponses ne quittent jamais l'écran avant la révélation.
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api || !root.SALLE) return;
  var A = TEL._api, G = A.GAMES, U = A.U, TB = A.TB, esc = A.esc, now = A.now, mask = A.mask, T = A.T, plist = A.plist, online = A.online;
  var GEN = root.SALLE.gen || {};
  var sec = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var opt = function (k, lab, choices, def) { return { k: k, lab: lab, choices: choices, def: def }; };
  var speed = function (e) { return Math.round(10 - 5 * Math.min(1, Math.max(0, e))); };
  var q0 = function (p) { if (!p.q) p.q = {}; return p.q; };
  var plus = function (n) { return (n > 0 ? '+' : '') + n; };

  // ---- morceaux d'écran communs ------------------------------------------------------------------------------------
  function foundHTML() {
    return plist().filter(function (p) { return p.q && p.q.found && !p.q.found.half; }).sort(function (a, b) { return a.q.found.t - b.q.found.t; }).map(function (p) {
      return '<div class="tv-p">' + mask(p.mk, 40) + '<span>' + esc(p.name) + '</span><b>✓</b></div>';
    }).join('');
  }
  function updFound() { var f = document.getElementById('tvFound'); if (f) f.innerHTML = foundHTML(); }
  function rowsHTML(rows) {
    return (rows || []).map(function (x, i) {
      var p = T().players[x.pid];
      return p ? '<div class="tv-row"><i>' + (i + 1) + '</i>' + mask(p.mk, 44, x.pts > 0 ? 'joie' : x.pts < 0 ? 'triste' : '') + '<span>' + esc(p.name) + '</span>' + (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '<b>' + plus(x.pts) + '</b></div>' : '';
    }).join('');
  }
  function rv(r) {
    return '<div style="display:flex;flex-direction:column;gap:1.6cqh;min-height:0">' + (r.cov && /^https:\/\//.test(r.cov) ? '<div style="text-align:center"><img src="' + r.cov + '" alt="" style="height:30cqh;max-height:300px;aspect-ratio:1;object-fit:cover;border-radius:2cqh;box-shadow:0 1cqh 4cqh rgba(0,0,0,.5)"></div>' : '') + (r.pic && !r.cov ? '<div class="tv-emoji" style="text-align:center;font-size:clamp(60px,16cqh,240px)">' + (root.SALLE_PIC ? root.SALLE_PIC.big(r.pic) : r.pic) + '</div>' : '') +
      '<div class="tv-ans">' + esc(r.ans || '') + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div><div class="tv-board"><h3>' + esc(r.title || 'Résultats') + '</h3>' +
      (rowsHTML(r.rows) || '<div class="tv-info">' + esc(r.none || 'Personne n\'a trouvé…') + '</div>') + '</div></div>';
  }
  function endStd(t, isDone) {
    var Tt = T(), o = online().filter(function (p) { return !Tt.def.cntOf || Tt.def.cntOf(p); });
    var done = o.length > 0 && o.every(isDone);
    if (done) { if (!Tt.allAt) Tt.allAt = t; if (t - Tt.allAt > 900) return A.reveal(); } else Tt.allAt = 0;
    if (t >= Tt.qEnd) A.reveal();
  }
  function setQ(ms) { var t = T(); t.qEnd = now() + ms; t.T = ms; }
  function resetQ() { plist().forEach(function (p) { p.q = {}; }); }

  // ====================================================================================================================
  // Jeux « course à la réponse écrite » : image, blind test, mot mystère, escape, devine le mot, dessin
  // ====================================================================================================================
  function race(o) {
    var halfMsg = function (hp) { return o.halfMsg ? o.halfMsg(hp) : 'Bon artiste ! +' + hp + ' pts · trouve aussi le titre'; };
    var d = {
      num: o.num, title: o.title, tag: o.tag, kind: 'word', col: o.col, n: o.n || 6, unit: o.unit, own: true, quiet: true, noMusic: !!o.noMusic, min: o.min || 0,
      hint: o.hint, calcN: o.calcN, seenId: o.seenId, seenNum: o.seenNum,
      prep: function () { o.prep(); },
      ask: function () {
        var t = T(), it = o.item(); if (!it) return null;
        resetQ();
        var s = o.start(it);
        t.cur = { it: it, a: s.ans, oks: s.oks, half: s.half || null, ms: s.ms, dpid: s.dpid || null, x: s.x || {} };
        setQ(s.total || s.ms); t.gst = {};
        return Object.assign({ kind: 'word' }, s.m);
      },
      answered: function (p) { return !!(p.q && p.q.found && !p.q.found.half); },
      cntOf: o.describer ? function (p) { return p.pid !== (T().cur && T().cur.dpid); } : null,
      answer: function (p, v) {
        var t = T(), q = q0(p);
        if (typeof v !== 'string' || (q.found && !q.found.half) || (t.cur.dpid && p.pid === t.cur.dpid)) return null;
        if (now() < (q.lock || 0)) return { ok: false, msg: 'Un instant…', wait: q.lock - now() + 100 };
        if (TB.sameAnswer(v, t.cur.oks)) {
          var f = Math.min(1, (now() - t.qStart) / t.cur.ms), pts = Math.max(1, o.pts(f, t.cur, q) - (q.tries || 0));
          if (q.found) pts = Math.max(pts, q.found.pts);   // l'artiste était déjà trouvé : le titre complète
          q.found = { pts: pts, t: now() }; p.ans = { v: v, t: now() };
          return { ok: true, pts: pts, locked: 1 };
        }
        // l'artiste seul compte pour moitié des points ; le titre peut ensuite rapporter le reste
        if (t.cur.half && t.cur.half.length && TB.sameAnswer(v, t.cur.half)) {
          if (q.found) return { ok: null, half: 1, pts: q.found.pts, locked: 0, msg: o.halfAgain ? o.halfAgain() : 'Artiste déjà trouvé : cherche le titre !' };
          var f2 = Math.min(1, (now() - t.qStart) / t.cur.ms), hp = Math.max(1, Math.ceil(Math.max(1, o.pts(f2, t.cur, q) - (q.tries || 0)) / 2));
          q.found = { pts: hp, t: now(), half: 1 }; p.ans = { v: v, t: now() };
          return { ok: null, half: 1, pts: hp, locked: 0, msg: halfMsg(hp) };
        }
        q.tries = (q.tries || 0) + 1; q.lock = now() + (o.lockMs || 1200);
        return { ok: false, msg: 'Raté… retente !', wait: o.lockMs || 1200 };
      },
      ack: function (p) { var q = q0(p); return q.found ? (q.found.half ? { ok: null, half: 1, pts: q.found.pts, locked: 0, msg: halfMsg(q.found.pts) } : { ok: true, pts: q.found.pts, locked: 1 }) : { locked: 0 }; },
      tick: function (t) {
        if (o.step && o.step(t) === 'end') return;
        endStd(t, function (p) { return p.q && p.q.found && !p.q.found.half; });
      },
      live: function (t) { if (o.live) o.live(t); updFound(); },
      qView: o.qView,
      rView: function (r) { return rv(r); },
      score: function () {
        var t = T(), rows = [], dp = t.cur.dpid;
        plist().forEach(function (p) {
          var q = q0(p);
          if (dp && p.pid === dp) return;
          if (q.found) { p.res = { ok: 1, pts: q.found.pts }; rows.push({ pid: p.pid, pts: q.found.pts, t: q.found.t, half: q.found.half }); } else p.res = { ok: q.tries ? 0 : null, pts: 0 };
        });
        rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
        if (dp && T().players[dp]) { var dd = T().players[dp], gain = Math.min(10, rows.length * 3); dd.res = { ok: rows.length ? 1 : 0, pts: gain, msg: rows.length ? 'Tes copains ont trouvé !' : 'Personne n\'a trouvé…' }; }
        var info = o.reveal(t.cur.it, t.cur);
        info.rows = rows.map(function (r) { return { pid: r.pid, pts: r.pts, tag: r.half ? (o.halfTag ? o.halfTag() : 'artiste seul') : '' }; });
        info.title = 'Ont trouvé'; return info;
      }
    };
    return d;
  }
  var orderedItems = function (num, list, idOf, n) { var t = T(); t.items = U.drawN(num, list, Math.min(n, list.length), idOf); if (t.n > t.items.length) t.n = t.items.length; };
  var stageFound = '<div class="tv-found" id="tvFound"></div>';

  // ---- 3. Image qui se dévoile -------------------------------------------------------------------------------------
  G[3] = race({
    num: 3, title: 'Image qui se dévoile', tag: 'Floue, puis nette : trouve avant les autres', col: ['#ff8a3d', '#b0420f'], n: 6, unit: 'images', hint: 'Écris ce que tu vois sur ton téléphone',
    seenId: function (x) { return x.id; },
    prep: function () { var t = T(); orderedItems(3, (GEN.imgSrc ? GEN.imgSrc() : GEN.img) || [], function (x) { return x.id; }, +t.cfg.n || 6); if (root.SALLE_PHOTO) root.SALLE_PHOTO.preload(t.items); },
    item: function () { var t = T(); return t.items[t.qi]; },
    start: function (it) { var ms = (+T().cfg.sec || 25) * 1000; return { ans: it.r, oks: [it.r].concat(it.ok || []), ms: ms, total: ms + 6000, m: { q: 'Qu\'est-ce que c\'est ?', hint: '', look: '👀 Regarde l\'écran', cat: it.h, lab: 'Image ' + (T().qi + 1) + ' / ' + T().n } }; },
    pts: function (f) { return f < 0.34 ? 10 : f < 0.67 ? 7 : 4; },
    qView: function (m) { var c = T().cur.it; var P = root.SALLE_PIC; if (!P) return '<div class="tv-emoji" id="tvEm" style="filter:blur(40px)">' + c.e + '</div><div class="tv-mid">Catégorie : ' + esc(c.h) + '</div>' + stageFound; return '<div class="im-pic">' + P.img(c.e, 'filter:' + P.blur(1, P.isPh(c.e) ? 26 : 14)).replace(/<img class="im-img( ph)?"/, function (m0) { return m0 + ' id="tvEm"'; }).replace('<span class="im-e"', '<span class="im-e" id="tvEm"') + P.tiles(c.ms, '') + '</div><div class="tv-mid">Catégorie : ' + esc(c.h) + '</div>' + stageFound; },
    live: function (t) {
      var e = document.getElementById('tvEm'), c = T().cur; if (!c) return;
      var f = Math.max(0, Math.min(1, (t - T().qStart) / c.ms));
      if (e) e.style.filter = root.SALLE_PIC ? root.SALLE_PIC.blur(1 - f, root.SALLE_PIC.isPh(c.it.e) ? 26 : 14) : 'blur(' + ((1 - f) * 40).toFixed(1) + 'px) saturate(' + (0.4 + 0.6 * f).toFixed(2) + ')';
      var tl = document.querySelector('.im-tiles'); if (tl && root.SALLE_PIC) root.SALLE_PIC.cover(tl, f);
    },
    reveal: function (it) { return { ans: it.r, pic: it.e, sub: it.h }; }
  });

  // ---- 4. Blind test -------------------------------------------------------------------------------------------------
  // ---- 4. Blind test : quatre façons de jouer (titre ou artiste, 4 propositions, l'artiste, l'année), indices et morceau bonus ------------------------
  function btMode() { var t = T(), m = t && t.g === 4 && t.cfg ? String(t.cfg.md || 'tit') : 'tit'; return m === 'an' && !root.DZ ? 'tit' : m; }
  function btPrep() {
    var t = T(), dzl = root.DZ && root.DZ.tracks(t.cfg.st, t.cfg.lvl), list = (dzl && dzl.length >= 11 ? dzl : GEN.tunes) || [];
    if (btMode() === 'an') { var wy = list.filter(function (x) { return x.y; }); if (wy.length >= 6) list = wy; }
    t.btPool = list; orderedItems(4, list, function (x) { return x.id; }, +t.cfg.n || 6);
    if (root.DZ) root.DZ.prepare(t.items);
  }
  var btBonus = function () { var t = T(); return t.cfg.x2 !== 'non' && t.n > 2 && t.qi === t.n - 1; };
  var btWho = function (it) { return String(it.who || '').replace(/\s*«[^»]*»/g, '').trim(); };
  var btLab = function () { var t = T(); return (btBonus() ? '★ Morceau bonus · ' : 'Morceau ') + (t.qi + 1) + ' / ' + t.n; };
  var btBonusHTML = function () { return btBonus() ? '<div class="bt-bonus">Morceau bonus · points ×2</div>' : ''; };
  var initials = function (s) { return String(s).split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + '.'; }).join(' '); };
  var skel = function (s) { return String(s).split(/\s+/).filter(Boolean).map(function (w) { return w.split('').map(function (c, i) { return /[a-z0-9à-ÿœæ]/i.test(c) ? (i ? '_' : c.toUpperCase()) : c; }).join(' '); }).join('   '); };
  function btPlay(t) {
    var c = T().cur, M = root.SALLE_MEL; if (!c || !M || !c.it) return;
    if (root.SALLE_MUSIC && root.SALLE_MUSIC.isOn()) root.SALLE_MUSIC.stop();   // jamais de musique de fond par-dessus les extraits
    var vol = (U.musicOpts && U.musicOpts().vol) || 0.4;
    M.sync(c.it.id + ',' + Math.round(T().qStart), t, Math.max(0.2, vol));
  }
  function btStep() { if (root.SALLE_MUSIC && root.SALLE_MUSIC.isOn() && /^(intro|q|rev|end)$/.test(T().ph)) root.SALLE_MUSIC.stop(); if (T().ph !== 'q' && root.SALLE_MEL) root.SALLE_MEL.sync(null); }
  // indices sur l'écran : à 40 % du temps les initiales, à 70 % le squelette du titre (ou la décennie pour l'année)
  function btHint(t) {
    var Tt = T(), h = document.getElementById('btHint'), c = Tt.cur; if (!h || !c || !c.it) return;
    var f = (t - Tt.qStart) / Math.max(1, Tt.T), md = btMode(), it = c.it, txt = '';
    if (Tt.cfg.ind !== 'non') {
      if (md === 'tit') txt = f > 0.7 ? skel(it.t) : f > 0.4 ? 'Artiste : ' + initials(btWho(it)) : '';
      else if (md === 'art') txt = f > 0.7 ? skel(btWho(it)) : f > 0.4 ? 'Initiales : ' + initials(btWho(it)) : '';
      else if (md === 'an' && it.y) txt = f > 0.5 ? 'Indice : les années ' + (Math.floor(it.y / 10) * 10 % 100 === 0 ? Math.floor(it.y / 10) * 10 : String(Math.floor(it.y / 10) * 10).slice(2)) : '';
    }
    if (h.textContent !== txt) h.textContent = txt;
  }
  var btReveal = function (it) { if (root.SALLE_MEL) root.SALLE_MEL.sync(null); var who = btWho(it), al = (/«\s*(.+?)\s*»/.exec(it.who || '') || [])[1]; return { ans: it.t, pic: '🎶', cov: it.img, sub: who + (al ? ' · ' + al : '') + (it.y ? ' · ' + it.y : '') }; };
  var BT_T = race({
    num: 4, title: 'Blind test', tag: 'Reconnais la mélodie, tape le titre', col: ['#e94f9a', '#8a1d5a'], n: 6, unit: 'morceaux', noMusic: true, hint: 'Écoute l\'écran et tape le titre (ou l\'artiste : moitié des points)',
    prep: btPrep, seenId: function (x) { return x.id; },
    item: function () { var t = T(); return t.items[t.qi]; },
    start: function (it) {
      var ms = (+T().cfg.sec || 45) * 1000, al = (/«\s*(.+?)\s*»/.exec(it.who || '') || [])[1], tit = [it.t], arts = [];
      if (al) tit.push(al);
      btWho(it).split(/\s*(?:,|&| feat\.? | ft\.? | x | et | and | avec )\s*/i).forEach(function (a) { a = a.trim(); if (a.length > 1 && arts.indexOf(a) < 0) arts.push(a); });
      var whole = btWho(it); if (whole.length > 1 && arts.indexOf(whole) < 0) arts.push(whole);
      var art = btMode() === 'art';
      return { ans: art ? whole : it.t, oks: art ? arts : tit, half: art ? tit : arts, ms: ms, total: ms, m: { q: art ? 'Qui chante ?' : 'Quel est ce morceau ?', hint: '', look: '🎧 Écoute l\'écran', lab: btLab() } };
    },
    halfMsg: function (hp) { return btMode() === 'art' ? 'Bon titre ! +' + hp + ' pts · trouve aussi l\'artiste' : 'Bon artiste ! +' + hp + ' pts · trouve aussi le titre'; },
    halfAgain: function () { return btMode() === 'art' ? 'Titre déjà trouvé : cherche l\'artiste !' : 'Artiste déjà trouvé : cherche le titre !'; },
    halfTag: function () { return btMode() === 'art' ? 'titre seul' : 'artiste seul'; },
    pts: function (f, c) { return ((f * c.ms) <= 10000 ? 10 : f < 0.6 ? 7 : 5) * (btBonus() ? 2 : 1); },
    qView: function () { return '<div class="tv-emoji" style="animation:tvPop 1s ease-in-out infinite alternate">🎵</div><div class="tv-mid">' + (btMode() === 'art' ? 'Qui chante ?' : 'Quel est ce morceau ?') + '</div>' + btBonusHTML() + '<div class="bt-hint" id="btHint"></div>' + stageFound; },
    live: function (t) { btPlay(t); btHint(t); },
    step: btStep,
    reveal: btReveal
  });
  Object.defineProperty(BT_T, 'hint', { get: function () { return btMode() === 'art' ? 'Écoute l\'écran et tape l\'artiste (ou le titre : moitié des points)' : 'Écoute l\'écran et tape le titre ou le film (ou l\'artiste : moitié des points)'; }, enumerable: true, configurable: true });
  function btAnsweredList() {
    var f = document.getElementById('tvFound'); if (!f) return;
    var h = plist().filter(function (p) { return p.ans; }).map(function (p) { return '<div class="tv-p">' + mask(p.mk, 40) + '<span>' + esc(p.name) + '</span><b>✓</b></div>'; }).join('');
    if (f.innerHTML !== h) f.innerHTML = h;
  }
  var btBase = { num: 4, title: 'Blind test', tag: 'Reconnais la mélodie, tape le titre', col: ['#e94f9a', '#8a1d5a'], n: 6, unit: 'morceaux', own: true, quiet: true, noMusic: true, seenId: function (x) { return x.id; } };
  var BT_Q = Object.assign({}, btBase, {
    kind: 'qcm', hint: 'Choisis le bon morceau parmi les quatre propositions',
    prep: btPrep,
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null; resetQ();
      var pool = U.shuffle((t.btPool || t.items).filter(function (x) { return x.id !== it.id && TB.norm(x.t) !== TB.norm(it.t) && btWho(x) !== btWho(it); }));
      var g0 = String(it.g || '').replace(/[ck]/g, '').charAt(0) || String(it.g || '').charAt(0);
      var sc = function (x) { return (it.y && x.y ? Math.abs(x.y - it.y) : 15) + (g0 && String(x.g || '').indexOf(g0) >= 0 ? 0 : 20) + (/[ck]/.test(String(it.g || '')) === /[ck]/.test(String(x.g || '')) ? 0 : 12); };
      var dec = pool.slice(0, 80).sort(function (a, b) { return sc(a) - sc(b); }).slice(0, 3);
      var ch = U.shuffle(dec.concat([it])), ms = Math.min(30, +t.cfg.sec || 45) * 1000;
      t.cur = { it: it, ch: ch, cor: ch.indexOf(it), a: it.t, x: {} }; setQ(ms);
      return { kind: 'qcm', q: 'Quel est ce morceau ?', ch: ch.map(function (x) { return x.t + ' — ' + btWho(x); }), lab: btLab() };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || typeof v !== 'number' || v < 0 || v > 3) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { btStep(); endStd(t, function (p) { return !!p.ans; }); },
    live: function (t) { btPlay(t); btAnsweredList(); },
    qView: function () { var c = T().cur; return '<div class="tv-mid">Quel est ce morceau ?</div>' + btBonusHTML() + '<div class="t3-tiles bt-ch">' + c.ch.map(function (x, i) { return '<div class="k' + i + '"><b>' + esc(x.t) + '</b><small>' + esc(btWho(x)) + '</small></div>'; }).join('') + '</div>' + stageFound; },
    score: function () {
      var t = T(), c = t.cur, rows = [], mul = btBonus() ? 2 : 1;
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; p.streak = 0; return; }
        if (p.ans.v !== c.cor) { p.res = { ok: 0, pts: 0 }; p.streak = 0; return; }
        p.streak = (p.streak || 0) + 1;
        var pts = (Math.round(10 - 5 * Math.min(1, Math.max(0, (p.ans.t - t.qStart) / t.T))) + (p.streak >= 2 ? Math.min(3, p.streak - 1) : 0)) * mul;
        p.res = { ok: 1, pts: pts, st: p.streak }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t, tag: p.streak >= 2 ? 'série de ' + p.streak : '' });
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      var info = btReveal(c.it); info.rows = rows; info.title = 'Ont trouvé'; return info;
    },
    rView: function (r) { return rv(r); }
  });
  var BT_Y = Object.assign({}, btBase, {
    kind: 'num', hint: 'Devine l\'année de sortie : plus tu es proche, plus tu gagnes',
    prep: btPrep,
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null; resetQ();
      t.cur = { it: it, a: String(it.y || ''), x: {} }; setQ((+t.cfg.sec || 45) * 1000);
      return { kind: 'num', q: 'En quelle année est sorti ce morceau ?', unit: '', noComma: 1, maxLen: 4, lab: btLab() };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { var y = parseInt(String(v).replace(/\D/g, ''), 10); if (p.ans || !(y >= 1900 && y <= 2035)) return null; p.ans = { v: y, t: now() }; return { locked: 1 }; },
    tick: function (t) { btStep(); endStd(t, function (p) { return !!p.ans; }); },
    live: function (t) { btPlay(t); btHint(t); btAnsweredList(); },
    qView: function () { return '<div class="tv-emoji" style="animation:tvPop 1s ease-in-out infinite alternate">🎵</div><div class="tv-mid">En quelle année est sorti ce morceau ?</div>' + btBonusHTML() + '<div class="bt-hint" id="btHint"></div>' + stageFound; },
    score: function () {
      var t = T(), c = t.cur, y = c.it.y, rows = [], mul = btBonus() ? 2 : 1;
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        var d = Math.abs(p.ans.v - y), pts = (d === 0 ? 10 : d === 1 ? 8 : d === 2 ? 6 : d <= 4 ? 4 : d <= 7 ? 2 : 0) * mul;
        p.res = { ok: pts > 0 ? 1 : 0, pts: pts, msg: d === 0 ? 'Pile la bonne année !' : 'Tu as dit ' + p.ans.v };
        if (pts > 0) rows.push({ pid: p.pid, pts: pts, t: p.ans.t, tag: d === 0 ? 'pile !' : p.ans.v + ' (à ' + d + ' an' + (d > 1 ? 's' : '') + ')' });
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      var info = btReveal(c.it); info.ans = String(y); info.sub = c.it.t + ' · ' + btWho(c.it); info.rows = rows; info.title = 'Les plus proches'; info.none = 'Personne n\'était assez proche…'; return info;
    },
    rView: function (r) { return rv(r); }
  });
  var BT_M = { tit: BT_T, art: BT_T, qcm: BT_Q, an: BT_Y };
  var btDef = function () { return BT_M[btMode()] || BT_T; };
  // un seul jeu dans les menus, mais un déroulement différent selon le mode choisi dans les réglages
  G[4] = typeof Proxy === 'function' ? new Proxy({}, {
    get: function (_, k) { return btDef()[k]; },
    set: function (_, k, v) { [BT_T, BT_Q, BT_Y].forEach(function (d) { d[k] = v; }); return true; },
    has: function (_, k) { return k in btDef(); },
    ownKeys: function () { return Reflect.ownKeys(btDef()); },
    getOwnPropertyDescriptor: function (_, k) { var d = btDef(); return k in d ? { value: d[k], enumerable: true, configurable: true, writable: true } : undefined; }
  }) : BT_T;

  // ---- 5. Mot mystère --------------------------------------------------------------------------------------------------
  function hint5() {
    var t = T(), c = t.cur; if (!c) return '';
    return c.letters.map(function (ch, i) { return /[A-Za-zÀ-ÿ0-9]/.test(ch) ? (c.show[i] ? ch : '_') : ch; }).join(' ');
  }
  G[5] = race({
    num: 5, title: 'Mot mystère', tag: 'Les lettres apparaissent, trouve le mot', col: ['#ff6b57', '#b03a2e'], n: 6, unit: 'mots', hint: 'Une lettre de plus apparaît régulièrement', seenId: function (x) { return x[1]; },
    prep: function () {
      var t = T(), list = A.pickL(5, U.data().mots || [], t.cfg, +t.cfg.nb || 6);
      t.items = U.drawN(5, list, Math.min(+t.cfg.nb || 6, list.length), function (x) { return x[1]; });
      if (t.n > t.items.length) t.n = t.items.length;
    },
    item: function () { var t = T(); return t.items[t.qi]; },
    start: function (it) {
      var gap = (+T().cfg.gap || 5) * 1000, w = it[1], letters = w.split(''), idx = [];
      letters.forEach(function (ch, i) { if (/[A-Za-zÀ-ÿ0-9]/.test(ch)) idx.push(i); });
      idx = U.shuffle(idx);
      var show = letters.map(function () { return false; }); show[idx[0]] = true;
      var ms = gap * Math.max(1, idx.length - 1) + 300;
      var m = { q: it[0], hint: '', lab: 'Mot ' + (T().qi + 1) + ' / ' + T().n };
      T().gst5 = { letters: letters, idx: idx, show: show, gap: gap, shown: 1, cnt: idx.length };
      var c = { letters: letters, show: show };
      T().tmpCur = c;
      return { ans: w, oks: [w], ms: ms, total: ms, m: m };
    },
    pts: function (f, c) { var g = T().gst5; return 2 + Math.round(8 * (g.cnt - g.shown) / g.cnt); },
    qView: function (m) {
      var g = T().gst5; if (!g) return null;
      return '<div class="tv-letters">' + g.letters.map(function (ch, i) { return /[A-Za-zÀ-ÿ0-9]/.test(ch) ? '<i class="' + (g.show[i] ? '' : 'h') + '">' + esc(ch) + '</i>' : '<i style="background:none;box-shadow:none;color:#fff">' + esc(ch) + '</i>'; }).join('') + '</div><div class="tv-mid">' + esc(T().cur.it[0]) + ' · ' + g.cnt + ' lettres</div>' + stageFound;
    },
    step: function (t) {
      var g = T().gst5, T_ = T(); if (!g || T_.ph !== 'q') return;
      var want = Math.min(g.cnt, 1 + Math.floor((t - T_.qStart) / g.gap));
      if (want > g.shown) {
        for (var i = g.shown; i < want; i++) g.show[g.idx[i]] = true;
        g.shown = want;
        T_.qmsg.hint = g.letters.map(function (ch, i) { return /[A-Za-zÀ-ÿ0-9]/.test(ch) ? (g.show[i] ? ch : '_') : ch; }).join(' ');
        A.broadcast(); A.rerender(); A.sfx('tick');
        // plus aucune lettre à découvrir : la manche s'arrête tout de suite (personne ne marque s'il n'a pas trouvé)
        if (g.shown >= g.cnt) { A.reveal(); return 'end'; }
      }
    },
    reveal: function (it) { return { ans: it[1], sub: it[0] }; }
  });
  // l'indice (les lettres déjà visibles) part aussi dès la première lettre
  (function () {
    var ask = G[5].ask;
    G[5].ask = function () {
      var m = ask.call(this); if (!m) return m;
      var g = T().gst5; m.hint = g.letters.map(function (ch, i) { return /[A-Za-zÀ-ÿ0-9]/.test(ch) ? (g.show[i] ? ch : '_') : ch; }).join(' ');
      return m;
    };
  })();

  // ---- 20. Escape game ------------------------------------------------------------------------------------------------
  G[20] = race({
    num: 20, title: 'Escape game de salon', tag: 'Trouve le code de la pièce', col: ['#7a5cf0', '#3b2a9a'], n: 4, unit: 'pièces', hint: 'Les 3 indices donnent les 3 chiffres du code',
    lockMs: 3000,
    seenId: function (x) { return x.id || x.t; },
    prep: function () { var t = T(); orderedItems(20, (GEN.rooms || []).concat(GEN.rooms2 || []), function (x) { return x.id || x.t; }, +t.cfg.n || 4); },
    item: function () { var t = T(); return t.items[t.qi]; },
    start: function (it) {
      var ms = (+T().cfg.sec || 60) * 1000, code = it.c.map(function (c) { return c[1]; }).join('');
      return { ans: code.split('').join(' '), oks: [code], ms: ms, total: ms, m: { q: 'Pièce : ' + it.t, clues: it.c.map(function (c) { return c[0]; }), numeric: true, max: 3, hint: '_ _ _', lab: 'Pièce ' + (T().qi + 1) + ' / ' + T().n } };
    },
    pts: function (f) { return speed(f * 1.2); },
    qView: function (m) {
      var it = T().cur.it;
      return '<div class="tv-big" style="font-size:clamp(30px,5cqw,90px)">🔐 ' + esc(it.t) + '</div><div class="tv-cl" style="width:100%;flex:none">' + it.c.map(function (c, i) { return '<div><b>' + (i + 1) + '</b>' + esc(c[0]) + '</div>'; }).join('') + '</div><div class="tv-mid">Chaque indice est un chiffre : le code a 3 chiffres</div>' + stageFound;
    },
    reveal: function (it) { return { ans: 'Le code : ' + it.c.map(function (c) { return c[1]; }).join(' '), pic: '🔓', sub: it.t }; }
  });
  (function () {
    // la saisie du code ignore tout ce qui n'est pas un chiffre
    var an = G[20].answer;
    G[20].answer = function (p, v) { return an.call(this, p, String(v).replace(/\D/g, '')); };
  })();

  // ---- 9. Devine le mot et 10. Dessin ------------------------------------------------------------------------------------
  // Équité : chacun décrit / dessine / joue l'imposteur le même nombre de fois, sur toute la partie (et tout le parcours).
  // Le nombre de manches est ramené à un multiple du nombre de joueurs ; le rôle va toujours à celui qui l'a le moins tenu (tirage au sort à égalité).
  function evenN(base) { var N = online().length; return N < 2 ? base : N * Math.max(1, Math.round(base / N)); }
  function pickRole(key, pool) {
    var t = T(), pl = (pool || online()).slice(); if (!pl.length) pl = plist();
    var c = (t.rc || (t.rc = {}))[key] || (t.rc[key] = {}), lo = Math.min.apply(null, pl.map(function (p) { return c[p.pid] || 0; }));
    var cand = pl.filter(function (p) { return (c[p.pid] || 0) === lo; }), p = cand[Math.floor(Math.random() * cand.length)];
    c[p.pid] = (c[p.pid] || 0) + 1; return p;
  }
  G[9] = race({
    num: 9, title: 'Devine le mot', tag: 'Un joueur fait deviner, les autres tapent', col: ['#e8505b', '#8d2234'], n: 6, unit: 'manches', min: 2, describer: true, hint: 'Celui qui décrit lit son mot sur son téléphone',
    calcN: function (c) { return evenN(+c.n || 6); },
    prep: function () {
      var t = T(), tb = (GEN.tabou || []).slice(); t.items = U.drawN(9, tb, Math.min(Math.max(t.n, 1), tb.length), function (x) { return x.m; });
    },
    item: function () { var t = T(); return t.items[t.qi % t.items.length]; }, seenId: function (x) { return x.m; },
    start: function (it) {
      var dp = pickRole('d'), ms = (+T().cfg.sec || 45) * 1000;
      dp.priv = { screen: 'secret', title: 'Fais deviner :', big: it.m.toUpperCase(), lines: ['Mots interdits : ' + it.i.join(', ')], note: 'Parle ! Sans dire le mot ni les mots interdits.' };
      return { ans: it.m, oks: [it.m], ms: ms, total: ms, dpid: dp.pid, m: { q: dp.name + ' fait deviner un mot !', hint: it.m.length + ' lettres', lab: 'Manche ' + (T().qi + 1) + ' / ' + T().n } };
    },
    pts: function (f) { return speed(f); },
    qView: function () {
      var c = T().cur, dp = T().players[c.dpid]; if (!dp) return null;
      return mask(dp.mk, 150, 'pense') + '<div class="tv-big" style="font-size:clamp(28px,4.4cqw,80px)">' + esc(dp.name) + ' fait deviner !</div><div class="tv-mid">Les autres : tapez le mot sur votre téléphone · ' + c.it.m.length + ' lettres</div>' + stageFound;
    },
    reveal: function (it) { return { ans: it.m, sub: 'Interdits : ' + it.i.join(', '), pic: '💬' }; }
  });
  G[10] = race({
    num: 10, title: 'Dessin', tag: 'Un joueur dessine, les autres devinent', col: ['#19b8a6', '#0e6f66'], n: 6, unit: 'manches', min: 2, describer: true, hint: 'Celui qui dessine lit son mot sur son téléphone',
    calcN: function (c) { return evenN(+c.n || 6); },
    prep: function () {
      var t = T(), D = GEN.dess || {}, lv = t.cfg.diff === 'Facile' ? [1] : t.cfg.diff === 'Moyen' ? [2] : t.cfg.diff === 'Difficile' ? [3] : [1, 2, 3], pool = [];
      lv.forEach(function (l) { pool = pool.concat(D[l] || []); });
      t.items = U.drawN(10, pool, Math.min(Math.max(t.n, 1), pool.length), function (x) { return x; });
    },
    item: function () { var t = T(); return t.items[t.qi % t.items.length]; }, seenId: function (x) { return x; },
    start: function (w) {
      var dp = pickRole('d'), ms = (+T().cfg.sec || 60) * 1000;
      dp.priv = { screen: 'draw', title: 'Dessine :', big: String(w).toUpperCase() };
      return { ans: w, oks: [w], ms: ms, total: ms, dpid: dp.pid, m: { q: dp.name + ' dessine un mot !', hint: String(w).length + ' lettres', lab: 'Manche ' + (T().qi + 1) + ' / ' + T().n } };
    },
    pts: function (f) { return speed(f); },
    qView: function () {
      var c = T().cur, dp = T().players[c.dpid]; if (!dp) return null;
      return '<div style="display:flex;align-items:center;gap:2cqw;flex:none">' + mask(dp.mk, 64) + '<div class="tv-big" style="font-size:clamp(22px,3.2cqw,56px)">' + esc(dp.name) + ' dessine !</div></div><canvas id="tvDraw" width="720" height="720" style="height:min(50cqh,56cqw);aspect-ratio:1;background:#fff;border-radius:2cqw;flex:none;box-shadow:0 .6cqw 0 rgba(0,0,0,.25)"></canvas>' + stageFound;
    },
    reveal: function (w) { return { ans: w, pic: '🎨' }; }
  });

  // ---- 27. Quiz depuis un texte (réponse écrite, au plus rapide) ---------------------------------------------------------
  G[27] = {
    num: 27, title: 'Quiz depuis un texte', tag: 'Complète les phrases de ta leçon', kind: 'word', col: ['#3b82f6', '#1b3f9a'], n: 8, noPar: true, unit: 'phrases',
    prep: function () { var t = T(), l = (GEN.text ? GEN.text(t.cfg.txt) : []); t.items = U.shuffle(l).slice(0, +t.cfg.n || 8); if (t.n > t.items.length) t.n = t.items.length; },
    ask: function () {
      var t = T(), it = t.items[t.qi]; if (!it) return null;
      resetQ(); t.cur = { it: it, a: it.a }; setQ((+t.cfg.sec || 30) * 1000);
      return { kind: 'word', q: it.q, hint: it.h || '', max: 40, retryNo: 1 };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) { if (p.ans || typeof v !== 'string' || !v.trim()) return null; p.ans = { v: v, t: now() }; return { locked: 1 }; },
    tick: function (t) { endStd(t, function (p) { return p.ans; }); },
    qView: function (m) { return '<div class="tv-qbox" style="max-width:86cqw">' + esc(m.q) + '</div><div class="tv-mid">' + esc(m.hint) + '</div>'; },
    rView: function (r) { return rv(r); },
    score: function () {
      var t = T(), rows = [];
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; p.streak = 0; return; }
        if (TB.sameAnswer(p.ans.v, [t.cur.a])) { var pts = speed((p.ans.t - t.qStart) / t.T); p.res = { ok: 1, pts: pts }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t }); } else p.res = { ok: 0, pts: 0 };
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: t.cur.a, sub: t.cur.it.x, rows: rows.map(function (r) { return { pid: r.pid, pts: r.pts }; }), title: 'Bonnes réponses' };
    }
  };

  // ====================================================================================================================
  // Jeux de cartes à choix : famille, révisions (cartes perso) et boss final
  // ====================================================================================================================
  function cardGame(num, title, tag, gen, col, extra) {
    return {
      num: num, title: title, tag: tag, kind: 'qcm', col: col, n: 10, noPar: true, unit: 'cartes',
      prep: function () {
        var t = T(), all = gen(t.cfg.txt); t.cards = all;
        var ans = {}; all.forEach(function (c) { ans[c.a] = 1; });
        this.kind = Object.keys(ans).length >= 3 ? 'qcm' : 'word';
        t.items = U.shuffle(all).slice(0, +t.cfg.n || 10); if (t.n > t.items.length) t.n = t.items.length;
      },
      ask: function () {
        var t = T(), it = t.items[t.qi]; if (!it) return null;
        resetQ(); setQ((+t.cfg.sec || 25) * 1000);
        if (this.kind === 'qcm') {
          var others = U.shuffle(Object.keys(t.cards.reduce(function (o, c) { if (c.a !== it.a) o[c.a] = 1; return o; }, {}))).slice(0, 3), ch = U.shuffle([it.a].concat(others));
          t.cur = { it: it, ch: ch, cor: ch.indexOf(it.a), a: it.a, pm: 1 };
          return { kind: 'qcm', q: it.img ? 'Qui est-ce ?' : it.q, img: it.img ? it.q : null, ch: ch };
        }
        t.cur = { it: it, a: it.a };
        return { kind: 'word', q: it.img ? 'Qui est-ce ?' : it.q, img: it.img ? it.q : null, hint: '', retryNo: 1 };
      },
      answered: function (p) { return !!p.ans; },
      answer: function (p, v) {
        if (this.kind === 'qcm') return G[26].answer.call(this, p, v);
        if (p.ans || typeof v !== 'string' || !v.trim()) return null; p.ans = { v: v, t: now() }; return { locked: 1 };
      },
      tick: function (t) { endStd(t, function (p) { return p.ans; }); },
      score: function () {
        if (this.kind === 'qcm') return G[26].score.call(this);
        var t = T(), rows = [];
        plist().forEach(function (p) {
          if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
          if (TB.sameAnswer(p.ans.v, [t.cur.a])) { var pts = speed((p.ans.t - t.qStart) / t.T); p.res = { ok: 1, pts: pts }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t }); } else p.res = { ok: 0, pts: 0 };
        });
        rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
        return { ans: t.cur.a, rows: rows.map(function (r) { return { pid: r.pid, pts: r.pts }; }), title: 'Bonnes réponses' };
      },
      qView: function (m) {
        if (this.kind === 'qcm') return null;
        return (m.img ? '<img class="tv-img" style="max-height:34cqh" src="' + esc(m.img) + '" alt="">' : '') + '<div class="tv-qbox" style="max-width:86cqw">' + esc(m.q) + '</div><div class="tv-mid">Tape ta réponse sur ton téléphone</div>';
      },
      rView: function (r) { return this.kind === 'qcm' ? null : rv(r); }
    };
  }
  G[13] = cardGame(13, 'Spécial famille', 'Citations et photos : qui a dit ça ?', GEN.fam || function () { return []; }, ['#f5a623', '#b36b00']);
  G[24] = cardGame(24, 'Révisions personnelles', 'Tes propres cartes, à plusieurs', GEN.rev || function () { return []; }, ['#2ec4b6', '#127a70']);
  // 24 : même chose que la famille, mais sans photos
  G[24].tag = 'Tes propres cartes de cours, à plusieurs';

  // ---- 21. Boss final -----------------------------------------------------------------------------------------------------
  var BOSS = ['👹', '🐉', '🧟', '👾', '🦖', '🧛'];
  G[21] = {
    num: 21, title: 'Boss final', tag: 'Tous ensemble contre le boss', kind: 'qcm', col: ['#7a1fa2', '#3d0f5a'], n: 15, unit: 'questions',
    prep: function () {
      var t = T(); t.used = {}; t.gst = { hp0: +t.cfg.hp || 12, hp: +t.cfg.hp || 12, lives: +t.cfg.lives || 5, lives0: +t.cfg.lives || 5, bo: U.pick(BOSS), end: 0 };
    },
    ask: function () {
      var m = G[26].ask.call({ sec: 20 }); if (!m) return null;
      m.lab = 'Question ' + (T().qi + 1) + ' / ' + T().n; return m;
    },
    answer: function (p, v) { return G[26].answer.call(this, p, v); },
    tick: function (t) { endStd(t, function (p) { return p.ans; }); },
    answered: function (p) { return !!p.ans; },
    strip: function () {
      var g = T().gst; if (!g) return '';
      var pct = Math.max(0, g.hp) / g.hp0 * 100, hearts = ''; for (var i = 0; i < g.lives0; i++) hearts += i < g.lives ? '❤️' : '🖤';
      return '<div class="tv-meta" style="justify-content:center;gap:2cqw"><span>' + g.bo + ' Boss : ' + Math.max(0, g.hp) + ' PV</span><span class="tv-bar" style="display:inline-block;width:24cqw;height:2cqh;padding:0;vertical-align:middle"><i style="width:' + pct + '%;background:#ff5d6c"></i></span><span>' + hearts + '</span></div>';
    },
    score: function () {
      var t = T(), g = t.gst, info = G[26].score.call(this), o = online(), ok = o.filter(function (p) { return p.res && p.res.ok === 1; }).length, share = o.length ? ok / o.length : 0;
      var dmg = share >= 0.75 ? 3 : share >= 0.5 ? 2 : share >= 0.25 ? 1 : 0;
      g.hp -= dmg; if (!dmg) g.lives--;
      info.sub = dmg ? 'Le boss perd ' + dmg + ' PV !' : 'Le boss attaque : un cœur de perdu…';
      if (g.hp <= 0) { g.end = 1; t.n = t.qi + 1; t.say = ''; }
      else if (g.lives <= 0) { g.end = 2; t.n = t.qi + 1; }
      return info;
    },
    endSay: function (rk) { var g = T().gst; if (!g) return ''; return g.hp <= 0 ? 'Victoire ! Le boss est vaincu, bravo à toute l\'équipe !' : g.lives <= 0 ? 'Défaite… Le boss a gagné cette fois. Revanche ?' : 'Le boss a survécu avec ' + g.hp + ' PV.'; }
  };

  // ====================================================================================================================
  // 22. Enquête : les indices tombent, chacun vote pour le coupable
  // ====================================================================================================================
  G[22] = {
    num: 22, title: 'Enquête', tag: 'Qui est le coupable ? Vote avec les indices', kind: 'qcm', col: ['#c0304f', '#701a2e'], n: 3, unit: 'affaires', own: true, quiet: true,
    seenId: function (x) { return x.id || x.t; },
    prep: function () { var t = T(), l = (GEN.cases || []).concat(GEN.cases2 || []); t.items = U.drawN(22, l, Math.min(+t.cfg.n || 3, l.length), function (x) { return x.id || x.t; }); if (t.n > t.items.length) t.n = t.items.length; },
    ask: function () {
      var t = T(), cs = t.items[t.qi]; if (!cs) return null;
      resetQ();
      var gap = (+t.cfg.gap || 12) * 1000, C = cs.c.length, total = gap * (C - 1) + 20000;
      setQ(total); t.cur = { it: cs, cor: cs.cul, a: cs.s[cs.cul][1] + ' ' + cs.s[cs.cul][0], ch: cs.s.map(function (x) { return x[1] + ' ' + x[0]; }), gap: gap, C: C, k: 1, pm: 1 };
      t.gst = { nextAt: now() + gap };
      return { kind: 'qcm', q: 'Affaire : ' + cs.t + ' — qui est le coupable ?', ch: t.cur.ch, clues: cs.c.slice(0, 1), lab: 'Affaire ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var t = T();
      if (p.ans || typeof v !== 'number' || v < 0 || v >= t.cur.ch.length) return null;
      p.ans = { v: v, t: now(), k: t.cur.k };
      // mauvais suspect : hors jeu pour cette affaire, 0 point, il le sait tout de suite ; les autres continuent
      return v === t.cur.cor ? { locked: 1 } : { locked: 1, ok: false, msg: 'Raté !' };
    },
    ack: function (p) { var c = T().cur; return p.ans ? (c && p.ans.v !== c.cor ? { locked: 1, ok: false, msg: 'Raté !' } : { locked: 1 }) : { locked: 0 }; },
    tick: function (t) {
      var T_ = T(), c = T_.cur, g = T_.gst;
      if (c.k < c.C && t >= g.nextAt) {
        c.k++; g.nextAt = t + c.gap; T_.qmsg.clues = c.it.c.slice(0, c.k); A.broadcast(); A.rerender(); A.sfx('ding');
      }
      endStd(t, function (p) { return p.ans; });
    },
    qView: function (m) {
      var c = T().cur;
      return '<div class="tv-mid" style="font-size:clamp(18px,2.6cqw,46px)">🔎 ' + esc(c.it.t) + ' — qui est le coupable ?</div><div class="tv-cl tv-cl2" style="width:100%;gap:.7cqh">' +
        c.it.c.map(function (x, i) { return i < c.k ? '<div style="padding:.7cqh 2cqw"><b>' + (i + 1) + '</b>' + esc(x) + '</div>' : '<div class="no" style="padding:.7cqh 2cqw"><b>' + (i + 1) + '</b>Indice à venir…</div>'; }).join('') + '</div><div class="tv-sus">' + c.ch.map(function (x) { return '<span style="padding:.6cqh 1.4cqw;font-size:clamp(13px,1.7cqw,30px)">' + esc(x) + '</span>'; }).join('') + '</div>';
    },
    rView: function (r) { return null; },
    score: function () {
      var t = T(), c = t.cur, cnt = c.ch.map(function () { return 0; });
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        cnt[p.ans.v]++;
        if (p.ans.v === c.cor) p.res = { ok: 1, pts: Math.round(2 + 8 * (c.C - p.ans.k + 1) / c.C) }; else p.res = { ok: 0, pts: 0 };
      });
      return { ans: c.a, cor: c.cor, cnt: cnt, sub: c.it.c[c.C - 1] };
    }
  };

  // ====================================================================================================================
  // 23. L'imposteur : un mot secret sur chaque téléphone, on discute, on vote
  // ====================================================================================================================
  G[23] = {
    num: 23, title: 'L\'imposteur', tag: 'Un seul joueur a un mot différent', kind: 'qcm', col: ['#e5532d', '#8a2410'], n: 6, unit: 'phases', min: 3, own: true, quiet: true,
    calcN: function (c) { return evenN(+c.n || 3) * 2; },
    prep: function () { T().gst = { }; },
    ask: function () {
      var t = T(), g = t.gst, pl = online(), round = Math.floor(t.qi / 2) + 1, R = t.n / 2;
      resetQ();
      if (t.qi % 2 === 0) {
        var pair, pk = 0; do { pair = U.pick(GEN.pairs || [['Plage', 'Piscine']]); pk++; } while (pk < 40 && U.seen && U.seen(23, pair.join('|'))); try { U.seenMarkN(23, pair.join('|')); } catch (e) { /* ignoré */ } if (Math.random() < 0.5) pair = [pair[1], pair[0]];
        g.pair = pair; g.imp = pickRole('i', pl).pid;
        pl.forEach(function (p) { p.priv = { screen: 'secret', title: 'Ton mot secret :', big: (p.pid === g.imp ? pair[1] : pair[0]).toUpperCase(), btn: 'J\'ai lu mon mot', note: 'Ne le montre à personne ! Tu devras le faire deviner sans le dire.' }; });
        setQ(25000); t.cur = { ph: 'deal', a: '' };
        return { kind: 'qcm', q: 'Regardez votre téléphone', ch: ['Lu', 'Lu'], lab: 'Manche ' + round + ' / ' + R + ' · mots secrets' };
      }
      g.map = {}; var names = pl.map(function (p) { return p.name; });
      pl.forEach(function (p) {
        var ids = pl.filter(function (x) { return x.pid !== p.pid; }); g.map[p.pid] = ids.map(function (x) { return x.pid; });
        p.priv = { ch: ids.map(function (x) { return x.name; }), screen: null };
      });
      setQ((+t.cfg.sec || 60) * 1000); t.cur = { ph: 'vote', a: '' };
      return { kind: 'qcm', q: 'Qui est l\'imposteur ?', ch: names, lab: 'Manche ' + round + ' / ' + R + ' · vote' };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      var t = T(), g = t.gst;
      if (p.ans) return null;
      if (t.cur.ph === 'deal') { p.ans = { t: now() }; return { locked: 1 }; }
      var ids = g.map && g.map[p.pid]; if (!ids || typeof v !== 'number' || !ids[v]) return null;
      p.ans = { v: ids[v], t: now() }; return { locked: 1 };
    },
    tick: function (t) {
      var T_ = T();
      if (T_.cur.ph === 'deal') {
        var o = online(), done = o.length && o.every(function (p) { return p.ans; });
        if (done) { if (!T_.allAt) T_.allAt = t; if (t - T_.allAt > 1200) { A.nextQ(); return; } } else T_.allAt = 0;
        if (t >= T_.qEnd) { A.nextQ(); return; }
        return;
      }
      endStd(t, function (p) { return p.ans; });
    },
    qView: function (m) {
      var t = T(), c = t.cur;
      if (c.ph === 'deal') return '<div class="tv-big" style="font-size:clamp(34px,6cqw,110px)">🕵️ Regardez votre téléphone</div><div class="tv-mid">Chacun lit son mot secret, sans le montrer</div>';
      return '<div class="tv-big" style="font-size:clamp(30px,5cqw,90px)">Qui est l\'imposteur ?</div><div class="tv-mid">Parlez-en à voix haute, puis votez sur votre téléphone</div><div class="tv-sus">' + online().map(function (p) { return '<span>' + mask(p.mk, 40) + ' ' + esc(p.name) + '</span>'; }).join('') + '</div>';
    },
    rView: function () { return null; },
    score: function () {
      var t = T(), g = t.gst, tally = {}, pl = plist();
      pl.forEach(function (p) { if (p.ans && p.ans.v) tally[p.ans.v] = (tally[p.ans.v] || 0) + 1; });
      var top = 0, acc = null, tie = false;
      Object.keys(tally).forEach(function (k) { if (tally[k] > top) { top = tally[k]; acc = k; tie = false; } else if (tally[k] === top) tie = true; });
      var caught = !tie && acc === g.imp, imp = T().players[g.imp];
      pl.forEach(function (p) {
        if (p.pid === g.imp) { p.res = caught ? { ok: 0, pts: 0, msg: 'Démasqué !' } : { ok: 1, pts: 12, msg: 'Bien joué, imposteur !' }; return; }
        if (caught && p.ans && p.ans.v === g.imp) p.res = { ok: 1, pts: 8, msg: 'Tu l\'as démasqué !' };
        else p.res = { ok: caught ? 0 : null, pts: 0, msg: caught ? 'Raté, mais il est démasqué' : 'L\'imposteur s\'en sort…' };
      });
      var rows = pl.map(function (p) { return { pid: p.pid, tag: (tally[p.pid] || 0) + ' vote' + ((tally[p.pid] || 0) > 1 ? 's' : ''), pts: (p.res && p.res.pts) || 0, n: tally[p.pid] || 0 }; }).sort(function (a, b) { return b.n - a.n; });
      return { ans: 'L\'imposteur : ' + (imp ? imp.name : '?'), sub: 'Les mots : ' + g.pair[0] + ' / ' + g.pair[1] + (caught ? ' · il est démasqué !' : ' · il s\'en sort !'), rows: rows, title: 'Les votes', none: '' };
    }
  };
  G[23].rView = function (r) { return rv(r); };

  // ====================================================================================================================
  // Jeux de réflexes : Top départ, Chaise musicale, Roi de la montagne, Stop ou encore, Simon
  // ====================================================================================================================
  function reflex(o) {
    return {
      num: o.num, title: o.title, tag: o.tag, kind: 'tap', col: o.col, n: o.n || 6, unit: 'manches', own: true, quiet: true, hint: o.hint, noTimer: !!o.noTimer, noMusic: o.noMusic,
      prep: function () { T().gst = {}; },
      ask: function () {
        resetQ(); var t = T(), g = t.gst = {};
        return o.ask(t, g);
      },
      answered: function (p) { return !!p.ans || !!(p.q && p.q.cnt); },
      answer: function (p, v) { return o.answer(p, v, T(), T().gst); },
      tick: function (t) { o.tick(t, T(), T().gst); },
      live: o.live, qView: o.qView, rView: function (r) { return rv(r); },
      score: function () { return o.score(T(), T().gst); }
    };
  }
  var RANKPTS = function (i) { return Math.max(1, 10 - 2 * i); };
  function reactScore(t, g, unitName) {
    var rows = [];
    plist().forEach(function (p) {
      if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
      if (p.ans.fs) { p.res = { ok: 0, pts: -2, msg: 'Trop tôt ! −2' }; return; }
      rows.push(p);
    });
    rows.sort(function (a, b) { return a.ans.rt - b.ans.rt; });
    rows.forEach(function (p, i) { p.res = { ok: 1, pts: RANKPTS(i), msg: i === 0 ? 'Le plus rapide !' : (i + 1) + 'ᵉ' }; });
    var fs = plist().filter(function (p) { return p.ans && p.ans.fs; });
    return { ans: rows.length ? 'Le plus rapide : ' + rows[0].name + ' (' + rows[0].ans.rt + ' ms)' : (fs.length ? 'Tout le monde est parti trop tôt !' : 'Personne n\'a réagi'), rows: rows.map(function (p) { return { pid: p.pid, pts: p.res.pts, tag: p.ans.rt + ' ms' }; }).concat(fs.map(function (p) { return { pid: p.pid, pts: -2, tag: 'trop tôt' }; })), title: 'Les réflexes', none: '', pic: o_pic(t) };
  }
  var o_pic = function () { return ''; };
  function reaction(num, music) {
    return reflex({
      num: num, title: music ? 'Chaise musicale' : 'Top départ', tag: music ? 'Quand la musique s\'arrête, appuie !' : 'Appuie dès que les feux s\'éteignent', col: music ? ['#e94f9a', '#8a1d5a'] : ['#22a861', '#0f6b3c'], n: 6,
      hint: music ? 'Attends que la musique s\'arrête…' : 'Attends que les feux passent au vert', noTimer: true, noMusic: false,
      ask: function (t, g) {
        var wait = music ? 4000 + U.rnd(1500, 6500) : 3600 + U.rnd(300, 2700);
        g.goAt = now() + wait; g.go = false; g.goReal = 0; setQ(wait + 4500);
        return { kind: 'tap', big: music ? '🎵' : '🚦', sub: music ? 'La musique joue…' : 'Attends le vert…', btn: music ? 'Pas encore…' : 'Attends…', c: 'red', on: false, early: true, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
      },
      answer: function (p, v, t, g) {
        if (p.ans) return null;
        if (!g.go) { p.ans = { fs: true, t: now() }; return { locked: 1, msg: music ? 'Trop tôt ! La musique joue encore' : 'Trop tôt ! 😬' }; }
        p.ans = { rt: now() - g.goReal, t: now() }; return { locked: 1, msg: 'Reçu ! On compare…' };
      },
      tick: function (t, T_, g) {
        if (!g.go && t >= g.goAt) {
          g.go = true; g.goReal = now(); T_.qmsg.on = true; T_.qmsg.btn = 'APPUIE !'; T_.qmsg.c = 'green'; T_.qmsg.big = music ? '⏹️' : '🟢'; T_.qmsg.sub = 'Vite !'; T_.qEnd = g.goReal + 4000; T_.T = T_.qEnd - T_.qStart;
          if (music) { A.musicOff(); A.sfx('boom'); } else A.sfx('go');
          A.broadcast(); A.rerender();
        }
        endStd(t, function (p) { return p.ans; });
        if (!g.go) T_.allAt = 0;
      },
      live: function (t) {
        var g = T().gst, L = document.getElementById('tvLamps'); if (!L || music) return;
        var n = g.go ? 0 : Math.min(5, Math.floor((t - T().qStart) / 600)), a = L.querySelectorAll('i');
        for (var i = 0; i < a.length; i++) a[i].className = i < n ? 'on' : '';
        L.className = 'tv-lamps' + (g.go ? ' go' : '');
        if (g.go) for (var j = 0; j < a.length; j++) a[j].className = 'on';
      },
      qView: function () {
        var g = T().gst || {};
        if (music) return '<div class="tv-emoji" style="animation:tvPop 1s ease-in-out infinite alternate">' + (g.go ? '⏹️' : '🎵') + '</div><div class="tv-big" style="font-size:clamp(30px,5cqw,90px)">' + (g.go ? 'STOP ! Appuyez !' : 'La musique joue…') + '</div><div class="tv-mid">Appuie sur ton téléphone dès qu\'elle s\'arrête</div>';
        return '<div class="tv-lamps' + (g.go ? ' go' : '') + '" id="tvLamps"><i></i><i></i><i></i><i></i><i></i></div><div class="tv-mid">' + (g.go ? 'GO !' : 'Attendez que les feux s\'éteignent…') + '</div>';
      },
      score: function (t, g) { return reactScore(t, g); }
    });
  }
  G[14] = reaction(14, false);
  G[18] = reaction(18, true);

  // ---- 19. Roi de la montagne -----------------------------------------------------------------------------------------------
  G[19] = reflex({
    num: 19, title: 'Roi de la montagne', tag: 'Un maximum d\'appuis avant la fin', col: ['#e5a300', '#8a5a00'], n: 3, hint: 'Appuie le plus vite possible sur ton téléphone', noTimer: false,
    ask: function (t, g) {
      var dur = (+t.cfg.dur || 10) * 1000; g.goAt = now() + 3500; g.go = false; g.dur = dur; setQ(3500 + dur);
      return { kind: 'tap', big: '⛰️', sub: 'Prépare-toi…', btn: 'Prépare-toi…', c: 'gray', on: false, multi: true, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
    },
    answer: function (p, v, t, g) {
      if (!g.go || typeof v !== 'number' || now() > t.qEnd + 500) return null;
      var q = q0(p), maxN = Math.floor(16 * (now() - g.goReal) / 1000) + 8;
      q.cnt = Math.max(q.cnt || 0, Math.min(v, maxN)); return null;
    },
    tick: function (t, T_, g) {
      if (!g.go && t >= g.goAt) {
        g.go = true; g.goReal = now(); T_.qEnd = g.goReal + g.dur; T_.T = T_.qEnd - T_.qStart; T_.qmsg.on = true; T_.qmsg.btn = 'APPUIE !'; T_.qmsg.c = 'gold'; T_.qmsg.sub = 'Vite, vite, vite !';
        A.sfx('go'); A.broadcast(); A.rerender();
      }
      if (g.go && t >= T_.qEnd + 600) A.reveal();
    },
    live: function () {
      var box = document.getElementById('tvLive'); if (!box) return;
      var rows = plist().filter(function (p) { return p.q && p.q.cnt; }).sort(function (a, b) { return b.q.cnt - a.q.cnt; }).slice(0, 6), best = rows.length ? rows[0].q.cnt : 1;
      box.innerHTML = rows.map(function (p) { return '<div class="tv-row"><span style="flex:0 0 14cqw">' + esc(p.name) + '</span><span class="tv-bar" style="width:auto;flex:1;height:2.4cqh"><i style="width:' + Math.round(p.q.cnt / best * 100) + '%"></i></span><b>' + p.q.cnt + '</b></div>'; }).join('');
    },
    qView: function () {
      var g = T().gst || {};
      return '<div class="tv-emoji">⛰️</div><div class="tv-big" style="font-size:clamp(30px,5cqw,90px)">' + (g.go ? 'APPUYEZ !' : 'Préparez-vous…') + '</div><div id="tvLive" style="width:70cqw"></div>';
    },
    score: function (t, g) {
      var rows = plist().filter(function (p) { return p.q && p.q.cnt; }).sort(function (a, b) { return b.q.cnt - a.q.cnt; }), best = rows.length ? rows[0].q.cnt : 0;
      plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; });
      rows.forEach(function (p, i) { var pts = Math.round(10 * p.q.cnt / best); p.res = { ok: i === 0 ? 1 : null, pts: pts, msg: i === 0 ? 'Le roi de la montagne !' : p.q.cnt + ' appuis' }; });
      return { ans: rows.length ? rows[0].name + ' : ' + best + ' appuis' : 'Personne n\'a appuyé', rows: rows.map(function (p) { return { pid: p.pid, pts: p.res.pts, tag: p.q.cnt + ' appuis' }; }), title: 'Les appuis', none: '', pic: '👑' };
    }
  });
  G[19].noPar = false;

  // ---- 17. Stop ou encore -----------------------------------------------------------------------------------------------------
  G[17] = reflex({
    num: 17, title: 'Stop ou encore', tag: 'Garde ta cagnotte avant que ça explose', col: ['#ff5a36', '#a31d0a'], n: 5, hint: 'La cagnotte monte : appuie sur STOP avant l\'explosion', noTimer: true,
    ask: function (t, g) {
      g.step = 0; var lvS = A.lv ? A.lv() : 2; g.boomAt = lvS === 1 ? U.rnd(7, 16) : lvS === 2 ? U.rnd(4, 16) : U.rnd(3, 12); g.nextAt = now() + 1500; g.pot = 0; g.start = now(); setQ(90000);
      return { kind: 'tap', big: '0', sub: 'points dans la cagnotte', btn: 'STOP', c: 'red', on: true, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
    },
    answer: function (p, v, t, g) {
      if (p.ans || g.boom) return null;
      p.ans = { pot: g.pot, t: now() };
      return { locked: 1, msg: 'Banque ! ' + g.pot + ' pts' };
    },
    tick: function (t, T_, g) {
      if (g.boom) return;
      if (t >= g.nextAt) {
        g.step++; g.pot = g.step; g.nextAt = t + 520;
        if (g.step >= g.boomAt) { g.boom = true; A.sfx('boom'); A.reveal(); return; }
        T_.qmsg.big = String(g.pot); A.broadcast(); A.rerender(); A.sfx('tick');
      }
      var o = online(); if (o.length && o.every(function (p) { return p.ans; })) { if (!T_.allAt) T_.allAt = t; if (t - T_.allAt > 900) { g.boom = true; A.reveal(); } } else T_.allAt = 0;
    },
    qView: function () {
      var g = T().gst || {};
      return '<div class="tv-emoji" style="font-size:clamp(70px,16cqh,220px)">💣</div><div class="tv-big">' + (g.pot || 0) + '</div><div class="tv-mid">points dans la cagnotte · STOP pour les garder avant l\'explosion !</div>';
    },
    score: function (t, g) {
      var rows = [];
      plist().forEach(function (p) {
        if (p.ans) { p.res = { ok: 1, pts: p.ans.pot, msg: 'Tu empoches ' + p.ans.pot }; rows.push(p); } else p.res = { ok: 0, pts: 0, msg: 'BOUM ! 💥 Rien du tout' };
      });
      rows.sort(function (a, b) { return b.ans.pot - a.ans.pot; });
      return { ans: 'Explosion à ' + g.boomAt + ' points', rows: rows.map(function (p) { return { pid: p.pid, pts: p.ans.pot, tag: '' }; }), title: 'Ont arrêté à temps', none: 'Tout le monde a sauté…', pic: '💥' };
    }
  });

  // ---- 16. Simon des couleurs -------------------------------------------------------------------------------------------------------
  var PADC = ['#e8505b', '#3b82f6', '#e5a300', '#22a861'];
  G[16] = reflex({
    num: 16, title: 'Simon des couleurs', tag: 'Retiens la suite et rejoue-la', col: ['#3b82f6', '#1b3f9a'], n: 6, hint: 'Regarde l\'écran puis rejoue les couleurs sur ton téléphone', noTimer: false,
    ask: function (t, g) {
      var L = Math.min(10, (A.lv ? A.lv() + 1 : 3) + t.qi); g.len = L; g.seq = []; for (var i = 0; i < L; i++) g.seq.push(U.rnd(0, 3));
      g.showAt = now() + 1200; g.showEnd = g.showAt + 700 * L + 400; g.on = false; setQ(g.showEnd - now() + 6000 + 1500 * L);
      return { kind: 'pads', len: L, on: false, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
    },
    answer: function (p, v, t, g) {
      if (p.ans || !g.on || !Array.isArray(v) || v.length !== g.len) return null;
      var ok = v.every(function (x, i) { return x === g.seq[i]; }); p.ans = { ok: ok, t: now() }; return { locked: 1 };
    },
    tick: function (t, T_, g) {
      if (!g.on && t >= g.showEnd) { g.on = true; g.onAt = now(); T_.qmsg.on = true; T_.qEnd = g.onAt + 6000 + 1500 * g.len; T_.T = T_.qEnd - T_.qStart; A.broadcast(); A.rerender(); A.sfx('go'); }
      if (g.on) endStd(t, function (p) { return p.ans; });
    },
    live: function (t) {
      var g = T().gst, box = document.getElementById('tvPads'); if (!box || !g || g.on) return;
      var i = Math.floor((t - g.showAt) / 700), ph = (t - g.showAt) % 700, a = box.querySelectorAll('i'), act = i >= 0 && i < g.len && ph < 480 ? g.seq[i] : -1;
      for (var k = 0; k < a.length; k++) a[k].className = k === act ? 'on' : '';
      if (act >= 0 && g._last !== i) { g._last = i; A.sfx('tick'); }
    },
    qView: function () {
      var g = T().gst || {};
      return '<div class="tv-pad" id="tvPads">' + PADC.map(function (c) { return '<i style="background:' + c + ';color:' + c + '"></i>'; }).join('') + '</div><div class="tv-mid">' + (g.on ? 'À vous de rejouer les ' + g.len + ' couleurs !' : 'Regardez bien… ' + g.len + ' couleurs') + '</div>';
    },
    score: function (t, g) {
      var rows = [];
      plist().forEach(function (p) {
        if (!p.ans) { p.res = { ok: null, pts: 0 }; return; }
        if (p.ans.ok) { var pts = speed((p.ans.t - g.onAt) / Math.max(1, t.qEnd - g.onAt)); p.res = { ok: 1, pts: pts }; rows.push({ pid: p.pid, pts: pts, t: p.ans.t }); } else p.res = { ok: 0, pts: 0, msg: 'Raté…' };
      });
      rows.sort(function (a, b) { return b.pts - a.pts || a.t - b.t; });
      return { ans: g.seq.map(function (x) { return ['🟥', '🟦', '🟨', '🟩'][x]; }).join(' '), rows: rows.map(function (r) { return { pid: r.pid, pts: r.pts }; }), title: 'Suite parfaite', none: 'Personne n\'a réussi…' };
    }
  });

  // ====================================================================================================================
  // Réglages avant lancement
  // ====================================================================================================================
  var K = A.KEYS, O = A.OWN;
  K[3] = ['n', 'sec']; O[3] = { n: opt('n', 'Nombre d\'images', ['5', '6', '8', '12'], '6'), sec: opt('sec', 'Temps pour qu\'elle devienne nette', sec([15, 25, 40]), '25') };
  K[4] = ['n', 'lvl', 'st', 'md', 'sec', 'ind', 'x2']; O[4] = { lvl: O[4].lvl, st: O[4].st, n: opt('n', 'Nombre de morceaux', ['4', '6', '8', '11', '15'], '8'), sec: opt('sec', 'Temps pour trouver', sec([20, 30, 45, 60]), '45'),
    md: opt('md', 'Mode de jeu', [{ v: 'tit', l: 'Titre ou artiste' }, { v: 'qcm', l: '4 propositions' }, { v: 'art', l: 'Trouve l\'artiste' }, { v: 'an', l: 'Devine l\'année' }], 'tit'),
    ind: opt('ind', 'Indices', [{ v: 'oui', l: 'Avec indices' }, { v: 'non', l: 'Sans indice' }], 'oui'),
    x2: opt('x2', 'Dernier morceau', [{ v: 'oui', l: 'Points doubles' }, { v: 'non', l: 'Normal' }], 'oui') };
  K[5] = ['th', 'diff', 'nb', 'gap']; O[5] = { nb: opt('nb', 'Nombre de mots', ['4', '6', '8'], '6'), gap: opt('gap', 'Une nouvelle lettre toutes les', sec([3, 5, 8]), '5') };
  K[9] = ['n', 'sec']; O[9] = { n: opt('n', 'Nombre de manches', ['4', '6', '10'], '6'), sec: opt('sec', 'Temps par manche', sec([30, 45, 60]), '45') };
  K[10] = ['n', 'diff', 'sec']; O[10] = { n: opt('n', 'Nombre de manches', ['4', '6', '10'], '6'), diff: opt('diff', 'Difficulté des mots', ['Facile', 'Moyen', 'Difficile', 'Mélangé'], 'Mélangé'), sec: opt('sec', 'Temps par manche', sec([45, 60, 90]), '60') };
  K[13] = ['txt', 'n', 'sec']; O[13] = { n: opt('n', 'Nombre de cartes', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps pour répondre', sec([15, 25, 40]), '25') };
  K[14] = ['n']; O[14] = { n: opt('n', 'Nombre de départs', ['4', '6', '10'], '6') };
  K[16] = ['n']; O[16] = { n: opt('n', 'Nombre de manches', ['4', '6', '8'], '6') };
  K[17] = ['n']; O[17] = { n: opt('n', 'Nombre de manches', ['3', '5', '8'], '5') };
  K[18] = ['n']; O[18] = { n: opt('n', 'Nombre de manches', ['4', '6', '10'], '6') };
  K[19] = ['n', 'dur']; O[19] = { n: opt('n', 'Nombre de manches', ['2', '3', '5'], '3'), dur: opt('dur', 'Durée d\'une manche', sec([8, 10, 15]), '10') };
  K[20] = ['n', 'sec']; O[20] = { n: opt('n', 'Nombre de pièces', ['3', '4', '6'], '4'), sec: opt('sec', 'Temps par pièce', sec([45, 60, 90]), '60') };
  K[21] = ['mat', 'niv', 'diff', 'n', 'hp', 'lives', 'sec'];
  O[21] = { n: opt('n', 'Nombre de questions maximum', ['10', '15', '20'], '15'), hp: opt('hp', 'Force du boss', [{ v: '8', l: 'Petit (8 PV)' }, { v: '12', l: 'Costaud (12 PV)' }, { v: '16', l: 'Géant (16 PV)' }], '12'), lives: opt('lives', 'Cœurs de l\'équipe', ['3', '5', '7'], '5'), sec: opt('sec', 'Temps pour répondre', sec([12, 20, 30]), '20') };
  K[22] = ['n', 'gap']; O[22] = { n: opt('n', 'Nombre d\'affaires', ['2', '3'], '3'), gap: opt('gap', 'Un nouvel indice toutes les', sec([8, 12, 18]), '12') };
  K[23] = ['n', 'sec']; O[23] = { n: opt('n', 'Nombre de manches', ['2', '3', '4'], '3'), sec: opt('sec', 'Temps pour discuter et voter', sec([45, 60, 90]), '60') };
  K[24] = ['txt', 'n', 'sec']; O[24] = { n: opt('n', 'Nombre de cartes', ['6', '10', '15'], '10'), sec: opt('sec', 'Temps pour répondre', sec([15, 25, 40]), '25') };
  K[27] = ['txt', 'n', 'sec']; O[27] = { n: opt('n', 'Nombre de phrases', ['5', '8', '12'], '8'), sec: opt('sec', 'Temps pour répondre', sec([20, 30, 45]), '30') };
})(typeof window !== 'undefined' ? window : this);
