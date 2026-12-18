// Le Grand Défi · Mode télécommande, jeux de mouvement (cinquième lot) :
// 63 Ne bouge plus ! · 64 Le pilote · 65 La pêche · 66 Tir à l'arc · 67 Le labyrinthe · 68 Gonfle le ballon · 69 Jacques a dit · 70 La pagaie
// Chaque jeu tourne sur le téléphone (jouer-mouv.js) ; l'écran reçoit la progression et fait le spectacle.
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api || !root.SALLE) return;
  var A = TEL._api, G = A.GAMES, U = A.U, esc = A.esc, now = A.now, mask = A.mask, T = A.T, plist = A.plist, online = A.online, K = A.KEYS, O = A.OWN;
  var opt = function (k, lab, choices, def) { return { k: k, lab: lab, choices: choices, def: def }; };
  var sec = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var plus = function (n) { return (n > 0 ? '+' : '') + n; };
  var fr1 = function (ms) { return String((ms / 1000).toFixed(1)).replace('.', ','); };
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var PAL = ['#6ab0ff', '#f58a2d', '#8a63e8', '#ff6fa5', '#45c26a', '#ffd23f', '#14b8a6', '#e8505b', '#3b5bdb', '#8ddc3c'];
  function colOf(p, i) { var m = root.SALLE_MASC && root.SALLE_MASC.get && root.SALLE_MASC.get(p.mk); return (m && m.c) || PAL[i % PAL.length]; }
  function setQ(ms) { var t = T(); t.qEnd = now() + ms; t.T = ms; }
  function resetQ() { plist().forEach(function (p) { p.q = {}; p.ans = null; }); }
  var V = function (p) { return p.q && p.q.v; };
  function rowsHTML(rows) {
    return (rows || []).map(function (x, i) {
      var p = T().players[x.pid];
      return p ? '<div class="tv-row"><i>' + (i + 1) + '</i>' + mask(p.mk, 44, x.pts > 0 ? 'joie' : '') + '<span>' + esc(p.name) + '</span>' + (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '<b>' + plus(x.pts) + '</b></div>' : '';
    }).join('');
  }
  function rv(r) { return '<div class="t3-col"><div class="tv-ans">' + esc(r.ans || '') + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div><div class="tv-board"><h3>' + esc(r.title || '') + '</h3>' + (rowsHTML(r.rows) || '<div class="tv-info">' + esc(r.none || 'Personne n\'a joué…') + '</div>') + '</div></div>'; }
  // points : proportionnels au meilleur (10 pour le premier)
  function ratio(val, tag, win, board) {
    var rows = plist().filter(function (p) { return val(p) > 0; }).sort(function (a, b) { return val(b) - val(a); }), best = rows.length ? val(rows[0]) : 0;
    plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; });
    rows.forEach(function (p, i) { var pts = Math.max(1, Math.round(10 * val(p) / best)); p.res = { ok: i === 0 ? 1 : null, pts: pts, msg: i === 0 ? win : tag(p) }; });
    return { ans: rows.length ? rows[0].name + ' : ' + tag(rows[0]) : 'Personne n\'a joué…', rows: rows.map(function (p) { return { pid: p.pid, pts: p.res.pts, tag: tag(p) }; }), title: board };
  }
  var RANKP = [10, 8, 6, 5, 4, 3, 2, 1];
  var PREP = 4500;

  function mg(o) {
    return {
      num: o.num, title: o.title, tag: o.tag, kind: 'motion', motion: 1, col: o.col, n: o.n || 3, unit: o.unit || 'manches', own: true, quiet: !o.music, hint: o.hint,
      prep: function () { T().gst = {}; },
      ask: function () {
        resetQ(); var t = T(), g = t.gst = {}, dur = (o.durOf ? o.durOf(t) : (+t.cfg.dur || o.dur)) * 1000;
        g.goAt = now() + PREP; g.go = false; g.dur = dur; setQ(PREP + dur);
        t.cur = { key: null };
        var m = { kind: 'motion', mode: o.mode, on: false, dur: dur, seed: rnd(1, 999999), lab: (o.lab || 'Manche') + ' ' + (t.qi + 1) + ' / ' + t.n };
        m.lv = A.lv ? A.lv() : 2;
        if (o.extra) o.extra(m, t, g);
        return m;
      },
      answered: function (p) { return !!V(p); },
      answer: function (p, v) {
        var t = T(), g = t.gst; if (!g.go || now() > t.qEnd + 900 || !Array.isArray(v)) return null;
        var q = p.q = p.q || {}, r = o.accept(v, now() - g.goReal, q, g);
        if (r) { q.v = r; p.ans = p.ans || { t: now() }; }
        return null;
      },
      tick: function (t) {
        var Tt = T(), g = Tt.gst;
        if (!g.go && t >= g.goAt) {
          g.go = true; g.goReal = now(); Tt.qEnd = g.goReal + g.dur; Tt.T = Tt.qEnd - Tt.qStart; Tt.qmsg.on = true;
          if (o.onGo) o.onGo(Tt, g); A.sfx('go'); A.broadcast(); A.rerender();
        }
        if (!g.go) return;
        if (o.tick) o.tick(t, Tt, g);
        var on = online();
        if (o.done && on.length && on.every(function (p) { return o.done(V(p), p); })) { if (!Tt.allAt) Tt.allAt = t; if (t - Tt.allAt > 1300) return A.reveal(); } else Tt.allAt = 0;
        if (t >= Tt.qEnd + 700) A.reveal();
      },
      live: o.live, qView: o.qView, rView: o.rView || function (r) { return rv(r); },
      score: function () { return o.score(T().gst); }
    };
  }
  // ---- vues de l'écran ---------------------------------------------------------------------------------------------------
  function head(txt) { return '<div class="t6-hd" id="t7H">' + esc(txt) + '</div>'; }
  function setHead(txt) { var H = document.getElementById('t7H'); if (H && H.textContent !== txt) H.textContent = txt; }
  // course en couloirs (pilote, pagaie) : la mascotte avance avec la distance
  function lanes(img) {
    return '<div class="t6-lanes t7-lanes" id="t7L">' + online().slice(0, 10).map(function (p) {
      return '<div class="t6-ln"><span>' + esc(p.name) + '</span><div class="t6-tr t7-' + img + '"><i class="t6-fin"></i><div class="t6-mk t7-rider" data-pid="' + esc(p.pid) + '" style="left:0%"><img src="jeux/img/' + img + '.webp" alt="">' + mask(p.mk, 66, '') + '</div></div><b data-n="' + esc(p.pid) + '">0 m</b></div>';
    }).join('') + '</div>';
  }
  function lanesLive(goal) {
    var L = document.getElementById('t7L'); if (!L) return;
    var best = goal; online().forEach(function (p) { best = Math.max(best, (V(p) || [0])[0]); });
    online().forEach(function (p) {
      var d = (V(p) || [0])[0], m = L.querySelector('[data-pid="' + p.pid + '"]'), n = L.querySelector('[data-n="' + p.pid + '"]');
      if (m) m.style.left = Math.min(100, d / best * 100).toFixed(1) + '%';
      if (n && n.textContent !== d + ' m') n.textContent = d + ' m';
    });
  }
  function cards(fn) {   // une carte par joueur (mascotte + état), mise à jour sans tout redessiner
    return '<div class="t7-cards" id="t7C">' + online().slice(0, 12).map(function (p) { return '<div class="t7-cd" data-c="' + esc(p.pid) + '"><div class="t7-m">' + mask(p.mk, 96, '') + '</div><b>' + esc(p.name) + '</b><em data-s="' + esc(p.pid) + '"></em></div>'; }).join('') + '</div>';
  }
  function cardsLive(fn) {
    var C = document.getElementById('t7C'); if (!C) return;
    online().forEach(function (p) {
      var r = fn(p), c = C.querySelector('[data-c="' + p.pid + '"]'), s = C.querySelector('[data-s="' + p.pid + '"]'); if (!c) return;
      var cls = 't7-cd' + (r.c ? ' ' + r.c : ''); if (c.className !== cls) c.className = cls;
      if (s && s.innerHTML !== r.s) s.innerHTML = r.s;
    });
  }

  // ---- 63. Ne bouge plus ! ------------------------------------------------------------------------------------------------
  G[63] = mg({
    num: 63, title: 'Ne bouge plus !', tag: 'Quand la musique s\'arrête : statue !', mode: 'freeze', n: 5, col: ['#8b5cf6', '#4c1d95'], music: 1,
    hint: 'Danse avec ton téléphone… et quand la musique s\'arrête, plus un geste !',
    durOf: function () { return 30; },
    extra: function (m, t) { var k = (A.prog ? A.prog(t) : (t.n <= 1 ? 1 : t.qi / (t.n - 1))); m.thr = +(1.8 - 0.8 * k).toFixed(2); m.frz = false; },
    onGo: function (Tt, g) { g.frzAt = g.goReal + rnd(4000, 8500); try { A.music('play', 0.9, 0); } catch (e) { /* ignoré */ } },
    tick: function (t, Tt, g) {
      if (!g.frz && now() >= g.frzAt) {
        g.frz = now(); Tt.qmsg.frz = true; Tt.qEnd = g.frz + 12000; Tt.T = Tt.qEnd - Tt.qStart;
        try { A.musicOff(); } catch (e) { /* ignoré */ } A.sfx('boom'); A.broadcast();
      }
    },
    accept: function (v, el, q, g) { if (!g.frz || typeof v[0] !== 'number') return null; return [Math.max(0, Math.min(v[0], now() - g.frz + 500)), v[1] ? 1 : 0]; },
    done: function (v) { return v && v[1]; },
    qView: function () { var g = T().gst || {}; return head(g.frz ? 'STATUE !' : g.go ? 'Dansez !' : 'Prêts ?') + cards(); },
    live: function () {
      var g = T().gst || {}; setHead(g.frz ? 'STATUE !' : g.go ? 'Dansez !' : 'Prêts ?');
      cardsLive(function (p) { var v = V(p); if (!g.frz) return { c: g.go ? 'dance' : '', s: '' }; return v && v[1] ? { c: 'out', s: 'Bougé · ' + fr1(v[0]) + ' s' } : { c: 'still', s: '' }; });
    },
    score: function () { return ratio(function (p) { var v = V(p); return v ? v[0] + (v[1] ? 0 : 600) : 0; }, function (p) { var v = V(p); return v && !v[1] ? 'immobile jusqu\'au bout' : fr1(v ? v[0] : 0) + ' s sans bouger'; }, 'Une vraie statue !', 'Le temps sans bouger'); }
  });

  // ---- 64. Le pilote ------------------------------------------------------------------------------------------------------
  G[64] = mg({
    num: 64, title: 'Le pilote', tag: 'Ton téléphone est un volant', mode: 'drive', dur: 30, col: ['#e8505b', '#8f1d2a'],
    hint: 'Tiens ton téléphone comme un volant et évite les cônes',
    accept: function (v, el) { return [Math.max(0, Math.min(Math.round(v[0]), Math.round(el / 1000 * 36) + 20)), v[1] || 0]; },
    qView: function () { var g = T().gst || {}; return head(g.go ? 'Roulez !' : 'Prêts ?') + lanes('racing-car'); },
    live: function () { var g = T().gst || {}; setHead(g.go ? 'Roulez !' : 'Prêts ?'); lanesLive(Math.max(200, 26 * (g.dur || 30000) / 1000)); },
    score: function () { return ratio(function (p) { return (V(p) || [0])[0]; }, function (p) { var v = V(p) || [0, 0]; return v[0] + ' m' + (v[1] ? ' · ' + v[1] + ' choc' + (v[1] > 1 ? 's' : '') : ''); }, 'Champion du volant !', 'La distance'); }
  });

  // ---- 65. La pêche -------------------------------------------------------------------------------------------------------
  var cm = function (rt) { return Math.max(12, Math.round(72 - rt / 22)); };
  G[65] = mg({
    num: 65, title: 'La pêche', tag: 'Ferre le poisson avant les autres', mode: 'fish', n: 5, lab: 'Prise', unit: 'prises', col: ['#2f7fd6', '#123d7a'],
    hint: 'Lance ta ligne d\'un geste… et quand ça mord, tire vers toi d\'un coup sec',
    durOf: function () { return 20; },
    onGo: function (Tt, g) { g.biteAt = g.goReal + rnd(3500, 8000); },
    tick: function (t, Tt, g) {
      if (!g.bite && now() >= g.biteAt) { g.bite = now(); Tt.qmsg.bite = true; Tt.qEnd = Math.min(Tt.qEnd, g.bite + 6000); A.sfx('ding'); A.broadcast(); }
    },
    accept: function (v) { var s = v[0]; if (s !== 1 && s !== 2 && s !== 3) return null; return [s, s === 2 ? Math.max(80, Math.round(v[1] || 0)) : 0]; },
    done: function (v) { return v && v[0] >= 2; },
    qView: function () { var g = T().gst || {}; return head(g.bite ? 'ÇA MORD !' : g.go ? 'Lancez vos lignes…' : 'Prêts ?') + cards(); },
    live: function () {
      var g = T().gst || {}; setHead(g.bite ? 'ÇA MORD !' : g.go ? 'Lancez vos lignes…' : 'Prêts ?');
      cardsLive(function (p) { var v = V(p); if (!v) return { c: '', s: g.go ? '…' : '' }; return v[0] === 2 ? { c: 'win', s: '🐟 ' + fr1(v[1]) + ' s' } : v[0] === 3 ? { c: 'out', s: 'Trop tôt !' } : { c: '', s: '🎣 ligne lancée' }; });
    },
    score: function () {
      var ok = plist().filter(function (p) { var v = V(p); return v && v[0] === 2; }).sort(function (a, b) { return V(a)[1] - V(b)[1]; });
      plist().forEach(function (p) { var v = V(p); p.res = v && v[0] === 3 ? { ok: 0, pts: 0, msg: 'Trop tôt, il a filé' } : { ok: null, pts: 0, msg: 'Pas de poisson' }; });
      ok.forEach(function (p, i) { var pts = RANKP[Math.min(i, 7)]; p.res = { ok: 1, pts: pts, msg: 'Poisson de ' + cm(V(p)[1]) + ' cm' }; });
      return { ans: ok.length ? ok[0].name + ' : poisson de ' + cm(V(ok[0])[1]) + ' cm' : 'Rien n\'a mordu…', rows: ok.map(function (p) { return { pid: p.pid, pts: p.res.pts, tag: fr1(V(p)[1]) + ' s · ' + cm(V(p)[1]) + ' cm' }; }), title: 'Les prises', none: 'Rien n\'a mordu…' };
    }
  });

  // ---- 66. Tir à l'arc ----------------------------------------------------------------------------------------------------
  G[66] = mg({
    num: 66, title: 'Tir à l\'arc', tag: 'Vise en bougeant le téléphone', mode: 'aim', n: 3, dur: 25, col: ['#22a861', '#0f6b3c'],
    hint: 'Le viseur suit ton téléphone : vise le centre et touche TIRER (3 flèches)',
    extra: function (m, t) { var k = (A.prog ? A.prog(t) : (t.n <= 1 ? 1 : t.qi / (t.n - 1))); m.arrows = 3; m.sway = +(0.07 + 0.09 * k).toFixed(2); m.wind = k > 0.4 ? (Math.random() < 0.5 ? -1 : 1) * +(0.3 + Math.random() * 0.5).toFixed(2) : 0; },
    accept: function (v) {
      var h = Array.isArray(v[1]) ? v[1].slice(0, 3).filter(function (x) { return Array.isArray(x) && typeof x[0] === 'number'; }) : [];
      var tot = 0; h.forEach(function (x) { var d = Math.sqrt(x[0] * x[0] + x[1] * x[1]); tot += Math.max(0, 10 - Math.floor(d * 10)); });
      return [tot, h];
    },
    done: function (v) { return v && v[1].length >= 3; },
    qView: function () { var g = T().gst || {}; return '<div class="t7-arc"><div class="t7-tgt" id="t7T"></div><div class="t7-side" id="t7S"></div></div>'; },
    live: function () {
      var Tg = document.getElementById('t7T'), S = document.getElementById('t7S'); if (!Tg) return;
      var dots = '', side = '';
      online().forEach(function (p, i) {
        var v = V(p) || [0, []], c = colOf(p, i);
        v[1].forEach(function (h) { dots += '<i style="left:' + (50 + h[0] * 50).toFixed(1) + '%;top:' + (50 + h[1] * 50).toFixed(1) + '%;background:' + c + '"></i>'; });
        side += '<div class="t7-sr"><u style="background:' + c + '"></u><span>' + esc(p.name) + '</span><small>' + v[1].length + '/3</small><b>' + v[0] + '</b></div>';
      });
      if (Tg.getAttribute('data-h') !== dots) { Tg.setAttribute('data-h', dots); Tg.innerHTML = dots; }
      if (S.innerHTML !== side) S.innerHTML = side;
    },
    score: function () { return ratio(function (p) { return (V(p) || [0])[0]; }, function (p) { return (V(p) || [0])[0] + ' points'; }, 'Dans le mille !', 'Les points des flèches'); }
  });

  // ---- 67. Le labyrinthe --------------------------------------------------------------------------------------------------
  G[67] = mg({
    num: 67, title: 'Le labyrinthe', tag: 'Guide la bille jusqu\'au trou', mode: 'maze', n: 3, lab: 'Niveau', unit: 'niveaux', dur: 60, col: ['#b7791f', '#6b4410'],
    hint: 'Penche le téléphone pour guider la bille, évite les trous rouges',
    extra: function (m, t) { m.lv = Math.min(3, 1 + Math.round((A.prog ? A.prog(t) : 0.5) * 2)); },
    accept: function (v, el) { var f = Math.round(v[0] || 0); if (f && f < 2500) f = 0; return [Math.min(f, el + 500), Math.max(0, Math.min(100, Math.round(v[1] || 0))), v[2] || 0]; },
    done: function (v) { return v && v[0] > 0; },
    qView: function () { var g = T().gst || {}; return head(g.go ? 'Au trou !' : 'Prêts ?') + '<div class="t6-lanes t6-lv" id="t7M">' + online().slice(0, 10).map(function (p) { return '<div class="t6-ln" data-row="' + esc(p.pid) + '">' + mask(p.mk, 56, '') + '<span>' + esc(p.name) + '</span><div class="t6-bar"><i data-pid="' + esc(p.pid) + '"></i></div><b data-n="' + esc(p.pid) + '"></b></div>'; }).join('') + '</div>'; },
    live: function () {
      var g = T().gst || {}, L = document.getElementById('t7M'); setHead(g.go ? 'Au trou !' : 'Prêts ?'); if (!L) return;
      online().forEach(function (p) {
        var v = V(p) || [0, 0, 0], b = L.querySelector('[data-pid="' + p.pid + '"]'), n = L.querySelector('[data-n="' + p.pid + '"]'), r = L.querySelector('[data-row="' + p.pid + '"]');
        if (b) b.style.width = (v[0] ? 100 : v[1]) + '%';
        var s = v[0] ? fr1(v[0]) + ' s' : v[1] + ' %'; if (n && n.textContent !== s) n.textContent = s;
        if (r) r.className = 't6-ln' + (v[0] ? ' in' : '');
      });
    },
    score: function () {
      var fin = plist().filter(function (p) { var v = V(p); return v && v[0] > 0; }).sort(function (a, b) { return V(a)[0] - V(b)[0]; }), best = fin.length ? V(fin[0])[0] : 1;
      plist().forEach(function (p) { var v = V(p); var pr = v ? v[1] : 0; p.res = { ok: null, pts: Math.round(4 * pr / 100), msg: pr + ' % du chemin' }; });
      fin.forEach(function (p, i) { p.res = { ok: i === 0 ? 1 : null, pts: Math.max(5, Math.round(10 * best / V(p)[0])), msg: i === 0 ? 'Le plus rapide !' : 'Arrivé en ' + fr1(V(p)[0]) + ' s' }; });
      var rows = plist().filter(function (p) { return p.res.pts > 0; }).sort(function (a, b) { return b.res.pts - a.res.pts; });
      return { ans: fin.length ? fin[0].name + ' : ' + fr1(best) + ' s' : 'Personne n\'est arrivé au bout…', rows: rows.map(function (p) { var v = V(p); return { pid: p.pid, pts: p.res.pts, tag: v && v[0] ? fr1(v[0]) + ' s' : (v ? v[1] : 0) + ' %' }; }), title: 'L\'arrivée' };
    }
  });

  // ---- 68. Gonfle le ballon -----------------------------------------------------------------------------------------------
  G[68] = mg({
    num: 68, title: 'Gonfle le ballon', tag: 'Tourne le téléphone comme une manivelle', mode: 'crank', n: 3, dur: 30, col: ['#e8505b', '#a31d2a'],
    hint: 'Fais des cercles avec ton téléphone (tiens-le bien !) : ton ballon gonfle',
    extra: function (m) { m.need = [9, 12, 16][(m.lv || 2) - 1] || 12; },
    accept: function (v, el) { var tr = Math.max(0, Math.min(v[0] || 0, Math.round(el / 1000 * 450))); var pop = tr >= 1200 ? Math.max(2600, Math.min(Math.round(v[1] || el), el + 500)) : 0; return [tr, pop]; },
    done: function (v) { return v && v[1] > 0; },
    qView: function () { var g = T().gst || {}; return head(g.go ? 'Tournez !' : 'Prêts ?') + '<div class="t7-balls" id="t7B">' + online().slice(0, 10).map(function (p) { return '<div class="t7-bl"><div class="t7-bb" data-pid="' + esc(p.pid) + '"><img src="jeux/img/balloon.webp" alt=""></div>' + mask(p.mk, 64, '') + '<b>' + esc(p.name) + '</b><em data-n="' + esc(p.pid) + '"></em></div>'; }).join('') + '</div>'; },
    live: function () {
      var g = T().gst || {}, B = document.getElementById('t7B'); setHead(g.go ? 'Tournez !' : 'Prêts ?'); if (!B) return;
      online().forEach(function (p) {
        var v = V(p) || [0, 0], b = B.querySelector('[data-pid="' + p.pid + '"]'), n = B.querySelector('[data-n="' + p.pid + '"]');
        if (b) { var f = Math.min(1, v[0] / 1200), sc = 'scale(' + (0.35 + f * 0.75).toFixed(2) + ')'; if (b.style.transform !== sc) b.style.transform = sc; var cl = 't7-bb' + (v[1] ? ' pop' : ''); if (b.className !== cl) b.className = cl; }
        var s = v[1] ? 'BOUM ! ' + fr1(v[1]) + ' s' : Math.round(Math.min(1, v[0] / 1200) * 100) + ' %'; if (n && n.textContent !== s) n.textContent = s;
      });
    },
    score: function () {
      var pop = plist().filter(function (p) { var v = V(p); return v && v[1] > 0; }).sort(function (a, b) { return V(a)[1] - V(b)[1]; });
      plist().forEach(function (p) { var v = V(p), f = v ? Math.min(1, v[0] / 1200) : 0; p.res = { ok: null, pts: Math.round(4 * f), msg: Math.round(f * 100) + ' % gonflé' }; });
      pop.forEach(function (p, i) { p.res = { ok: i === 0 ? 1 : null, pts: RANKP[Math.min(i, 7)], msg: i === 0 ? 'Premier ballon éclaté !' : 'Éclaté en ' + fr1(V(p)[1]) + ' s' }; });
      var rows = plist().filter(function (p) { return p.res.pts > 0; }).sort(function (a, b) { return b.res.pts - a.res.pts; });
      return { ans: pop.length ? pop[0].name + ' : ' + fr1(V(pop[0])[1]) + ' s' : 'Aucun ballon n\'a éclaté…', rows: rows.map(function (p) { return { pid: p.pid, pts: p.res.pts, tag: p.res.msg }; }), title: 'Les ballons' };
    }
  });

  // ---- 69. Jacques a dit --------------------------------------------------------------------------------------------------
  var ACTS = ['plat', 'debout', 'retourne', 'cote', 'secoue', 'touche'];
  var ORDT = { plat: 'POSEZ-LE À PLAT', retourne: 'RETOURNEZ VOTRE TÉLÉPHONE', debout: 'TENEZ-LE DEBOUT', cote: 'METTEZ-LE SUR LE CÔTÉ', secoue: 'SECOUEZ-LE', touche: 'TOUCHEZ L\'ÉCRAN' };
  G[69] = mg({
    num: 69, title: 'Jacques a dit', tag: 'Obéis… seulement si Jacques l\'a dit', mode: 'simon', n: 2, col: ['#f2b01e', '#8a5a00'],
    hint: 'Fais le geste demandé, mais seulement quand l\'ordre commence par « Jacques a dit »',
    durOf: function (t) { return 10 * 3.3 + 2; },
    onGo: function (Tt, g) { g.k = -1; g.next = now(); g.N = 10; g.prev = null; },
    tick: function (t, Tt, g) {
      if (g.k >= g.N || now() < g.next) return;
      g.k++;
      if (g.k === g.N) { Tt.qmsg.ord = { k: g.k, a: 'fin', j: false }; Tt.qEnd = now() + 1500; Tt.T = Tt.qEnd - Tt.qStart; A.broadcast(); return; }
      var a; do { a = ACTS[Math.floor(Math.random() * ACTS.length)]; } while (a === g.prev);
      var j = g.k < 2 ? true : Math.random() < 0.68; if (!j) g.traps = (g.traps || 0) + 1;
      g.prev = j ? a : g.prev; Tt.qmsg.ord = { k: g.k, a: a, j: j }; g.next = now() + Math.max(2500, 3300 - g.k * 70);
      A.sfx(j ? 'tick' : 'next'); A.broadcast();
    },
    accept: function (v, el, q, g) { if (typeof v[0] !== 'number') return null; return [Math.max(0, Math.min(v[0], 10 * (g.k + 1))), v[1], v[2] ? 1 : 0]; },
    qView: function () { return '<div class="t7-jq" id="t7J"></div>' + cards(); },
    live: function () {
      var Tt = T(), g = Tt.gst || {}, o = Tt.qmsg.ord, J = document.getElementById('t7J'); if (!J) return;
      var h = !g.go || !o ? '<b>Prêts ?</b>' : o.a === 'fin' ? '<b>Terminé !</b>' : (o.j ? '<small>Jacques a dit :</small>' : '<small>&nbsp;</small>') + '<b>' + ORDT[o.a] + '</b>';
      if (J.innerHTML !== h) J.innerHTML = h;
      cardsLive(function (p) { var v = V(p); if (!v || !o) return { c: '', s: '' }; return { c: v[1] === o.k && v[2] ? 'out' : '', s: v[0] + ' pts' + (v[1] === o.k && v[2] ? ' · piégé !' : '') }; });
    },
    score: function () { return ratio(function (p) { return (V(p) || [0])[0]; }, function (p) { return (V(p) || [0])[0] + ' points'; }, 'Jamais piégé !', 'Les ordres réussis'); }
  });

  // ---- 70. La pagaie ------------------------------------------------------------------------------------------------------
  G[70] = mg({
    num: 70, title: 'La pagaie', tag: 'Rame en rythme : gauche, droite, gauche…', mode: 'paddle', dur: 25, col: ['#2f7fd6', '#0b3f80'],
    hint: 'Penche le téléphone à gauche puis à droite, en rythme : pas trop vite !',
    accept: function (v, el) { return [Math.max(0, Math.min(Math.round(v[0] || 0), Math.round(el / 1000 * 12) + 6)), v[1] || 0]; },
    qView: function () { var g = T().gst || {}; return head(g.go ? 'Ramez !' : 'Prêts ?') + lanes('canoe'); },
    live: function () { var g = T().gst || {}; setHead(g.go ? 'Ramez !' : 'Prêts ?'); lanesLive(Math.max(60, 4.2 * (g.dur || 25000) / 1000)); },
    score: function () { return ratio(function (p) { return (V(p) || [0])[0]; }, function (p) { return (V(p) || [0])[0] + ' m'; }, 'Le roi de la pagaie !', 'La distance'); }
  });

  // ---- réglages ----------------------------------------------------------------------------------------------------------
  var NM = function (lab, a, d) { return opt('n', lab, a, d); };
  K[63] = ['n']; O[63] = { n: NM('Nombre de manches', ['3', '5', '7'], '5') };
  K[64] = ['n', 'dur']; O[64] = { n: NM('Nombre de courses', ['2', '3', '4'], '3'), dur: opt('dur', 'Durée d\'une course', sec([20, 30, 45]), '30') };
  K[65] = ['n']; O[65] = { n: NM('Nombre de prises', ['3', '5', '8'], '5') };
  K[66] = ['n', 'dur']; O[66] = { n: NM('Nombre de manches', ['2', '3', '5'], '3'), dur: opt('dur', 'Temps pour 3 flèches', sec([15, 25, 35]), '25') };
  K[67] = ['n', 'dur']; O[67] = { n: NM('Nombre de niveaux', ['2', '3'], '3'), dur: opt('dur', 'Temps par niveau', sec([45, 60, 90]), '60') };
  K[68] = ['n', 'dur']; O[68] = { n: NM('Nombre de ballons', ['2', '3', '5'], '3'), dur: opt('dur', 'Temps maximum', sec([20, 30, 45]), '30') };
  K[69] = ['n']; O[69] = { n: NM('Nombre de manches (10 ordres)', ['1', '2', '3'], '2') };
  K[70] = ['n', 'dur']; O[70] = { n: NM('Nombre de courses', ['2', '3', '4'], '3'), dur: opt('dur', 'Durée d\'une course', sec([15, 25, 35]), '25') };

  var Mf = 'Montserrat,Inter,sans-serif';
  var css = [
    '#telRoot .t7-rider{display:flex;align-items:flex-end}#telRoot .t7-rider img{position:absolute;left:-1.6cqw;bottom:-1.4cqh;width:min(13cqh,8cqw);z-index:0}#telRoot .t7-rider>svg,#telRoot .t7-rider>*:not(img){position:relative;z-index:1}#telRoot .t7-racing-car .t7-rider img{bottom:-2.2cqh;left:-3.4cqw;transform:scaleX(-1)}#telRoot .t7-cd .t7-m>*{width:min(11cqh,7cqw)!important;height:min(11cqh,7cqw)!important}#telRoot .t7-canoe{background:linear-gradient(90deg,#2f7fd6,#3fa0e8)!important}',
    '#telRoot .t7-cards{display:flex;flex-wrap:wrap;gap:1.6cqw;justify-content:center;align-content:center;flex:1;min-height:0;width:min(94cqw,1700px)}#telRoot .t7-cd{width:min(17cqw,26cqh);background:rgba(255,255,255,.12);border-radius:2cqw;padding:1.4cqh 1cqw;display:flex;flex-direction:column;align-items:center;gap:.6cqh;transition:all .25s}#telRoot .t7-cd b{font:900 clamp(16px,2.2cqw,40px) ' + Mf + '}#telRoot .t7-cd em{font:800 clamp(13px,1.7cqw,30px) ' + Mf + ';font-style:normal;color:#ffd23f;min-height:1.3em}',
    '#telRoot .t7-cd.dance .t7-m{animation:t7d .45s ease-in-out infinite alternate}@keyframes t7d{from{transform:rotate(-12deg)}to{transform:rotate(12deg) translateY(-1cqh)}}#telRoot .t7-cd.still{background:rgba(255,255,255,.22);box-shadow:0 0 0 .4cqh #fff inset}#telRoot .t7-cd.out{opacity:.45;filter:grayscale(1)}#telRoot .t7-cd.win{background:rgba(61,220,132,.3);box-shadow:0 0 0 .4cqh #3ddc84 inset}',
    '#telRoot .t7-arc{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:4cqw;width:100%}#telRoot .t7-tgt{position:relative;height:min(64cqh,46cqw);aspect-ratio:1;border-radius:50%;background:radial-gradient(#ffd23f 0 10%,#fff 10% 10.5%,#ffd23f 10.5% 30%,#e8505b 30% 50%,#fff 50% 52%,#3b82f6 52% 70%,#fff 70% 72%,#14204d 72% 100%);box-shadow:0 1.4cqh 0 rgba(0,0,0,.3)}#telRoot .t7-tgt i{position:absolute;width:4.6%;aspect-ratio:1;border-radius:50%;border:.4cqh solid #fff;transform:translate(-50%,-50%);box-shadow:0 .4cqh 0 rgba(0,0,0,.35);animation:tvPop .3s ease-out}',
    '#telRoot .t7-side{display:flex;flex-direction:column;gap:1cqh;width:min(34cqw,560px)}#telRoot .t7-sr{display:flex;align-items:center;gap:1cqw;background:rgba(255,255,255,.12);border-radius:99px;padding:.8cqh 1.6cqw;font:900 clamp(16px,2.1cqw,38px) ' + Mf + '}#telRoot .t7-sr u{width:2.2cqw;height:2.2cqw;border-radius:50%;border:.3cqh solid #fff}#telRoot .t7-sr span{flex:1}#telRoot .t7-sr small{color:#c4d0ff;font-size:.75em}#telRoot .t7-sr b{color:#ffd23f;min-width:3.4cqw;text-align:right}',
    '#telRoot .t7-balls{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;gap:2.4cqw;width:min(94cqw,1700px);padding-bottom:2cqh}#telRoot .t7-bl{display:flex;flex-direction:column;align-items:center;gap:.6cqh;flex:1;max-width:16cqw}#telRoot .t7-bl b{font:900 clamp(15px,2cqw,36px) ' + Mf + '}#telRoot .t7-bl em{font:800 clamp(13px,1.7cqw,30px) ' + Mf + ';font-style:normal;color:#ffd23f}#telRoot .t7-bb{height:30cqh;display:flex;align-items:flex-end;justify-content:center;transform-origin:50% 100%;transition:transform .25s}#telRoot .t7-bb img{height:100%}#telRoot .t7-bb.pop{animation:t7pop .5s forwards}@keyframes t7pop{to{transform:scale(1.6);opacity:0}}',
    '#telRoot .t7-jq{display:flex;flex-direction:column;align-items:center;flex:none;text-align:center;margin-bottom:1cqh}#telRoot .t7-jq small{font:900 clamp(22px,3.4cqw,62px) ' + Mf + ';color:#c4d0ff;min-height:1.2em}#telRoot .t7-jq b{font:900 clamp(34px,5.6cqw,104px) ' + Mf + ';color:#ffd23f;line-height:1.05;text-shadow:0 .8cqh 0 rgba(0,0,0,.3)}#telRoot .t7-jq+.t7-cards .t7-cd{width:min(13cqw,20cqh)}#telRoot .t7-jq+.t7-cards .t7-m>*{width:min(9cqh,6cqw)!important;height:min(9cqh,6cqw)!important}'
  ].join('');
  var st = document.createElement('style'); st.id = 'tel7css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
})(typeof window !== 'undefined' ? window : this);
