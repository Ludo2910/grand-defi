// Le Grand Défi · Mode télécommande : le PLATEAU (jeu de plateau façon soirée Mario Party).
// Chaque joueur lance le dé sur son téléphone, sa mascotte avance sur l'île ; cases bleues, rouges, surprises, duels,
// boutique, carrefour et étoile à 20 pièces. Après chaque tour, un mini-jeu tiré au sort parmi les jeux Famille et amis
// (version courte) rapporte des pièces. À la fin : étoiles bonus, puis classement aux étoiles, puis aux pièces.
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api) return;
  var A = TEL._api, U = A.U, esc = A.esc, mask = A.mask, now = A.now, T = A.T, plist = A.plist, online = A.online, GAMES = A.GAMES;
  var PHASES = { plat0: 1, board: 1, mgsel: 1, mgres: 1, pend: 1 };
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var P = function () { var t = T(); return t && t.plat; };
  var pl = function (pid) { var t = T(); return t && t.players[pid]; };
  var nm = function (pid) { var p = pl(pid); return p ? p.name : '?'; };

  // ---- le plateau : une boucle de 30 cases + un raccourci de 4 cases (carrefour à la case 7, retour à la case 23) -----------
  var MAIN = 'bbq$bbrbbqbdbrbbqbrbdbbqbrbqbd'.split('');   // $ = boutique
  MAIN[6] = 'b'; MAIN[5] = 'r';
  var SHORT = ['r', 'q', 'r', 'b'], JUNC = 7, BACK = 23, SHOP = 3;
  var STARS = [10, 14, 17, 19, 24, 28, 1, 4];
  var PTS = (function () {
    var out = [], N = MAIN.length;
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), e = 0.6;
      var x = Math.sign(c) * Math.pow(Math.abs(c), e), y = Math.sign(s) * Math.pow(Math.abs(s), e);
      out.push([50 + x * 44, 50 + y * 40]);
    }
    return out;
  })();
  var SPTS = (function () {   // raccourci : courbe qui traverse l'île
    var a = PTS[JUNC], b = PTS[BACK], cx = 50, cy = 64, out = [];
    for (var k = 1; k <= SHORT.length; k++) { var t = k / (SHORT.length + 1), u = 1 - t; out.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]); }
    return out;
  })();
  var xy = function (q) { return q.s >= 0 ? SPTS[q.s] : PTS[q.i]; };
  var typeAt = function (q) { var P_ = P(); if (q.s >= 0) return SHORT[q.s]; if (P_ && q.i === P_.starAt) return '*'; return MAIN[q.i]; };
  function nextPos(q, choice) {
    if (q.s >= 0) return q.s + 1 < SHORT.length ? { i: -1, s: q.s + 1 } : { i: BACK, s: -1 };
    if (q.i === JUNC && choice === 's') return { i: -1, s: 0 };
    return { i: (q.i + 1) % MAIN.length, s: -1 };
  }
  var ITEMS = { dd: { t: 'Double dé', p: 6, d: 'Lance deux dés', ic: 'game-die' }, ch: { t: 'Champignon', p: 4, d: '+3 cases', ic: 'mushroom' }, vo: { t: 'Sac du voleur', p: 8, d: 'Vole 5 pièces au plus riche', ic: 'money-bag' } };
  var STAR_P = 20;

  // ---- état ---------------------------------------------------------------------------------------------------------------
  function ranking() {
    var p = P(); if (!p) return [];
    var rows = p.order.filter(function (id) { return pl(id); }).map(function (id) { return { pid: id, st: p.stars[id] || 0, co: p.coins[id] || 0 }; });
    rows.sort(function (a, b) { return b.st - a.st || b.co - a.co; });
    rows.forEach(function (r, i) { r.rk = i && rows[i - 1].st === r.st && rows[i - 1].co === r.co ? rows[i - 1].rk : i + 1; });
    return rows;
  }
  function addC(pid, n) { var p = P(); var c = p.coins[pid] || 0, v = Math.max(0, c + n); p.coins[pid] = v; if (v > c) p.stat[pid].earn += v - c; return v - c; }
  function curPid() { var p = P(); return p && p.order[p.ci]; }
  function ev(t, s, ms) { var p = P(); p.ev = { t: t, s: s || '' }; p.evUntil = now() + (ms || 2400); }
  function setSub(s, ms) { var p = P(); p.sub = s; p.at = now(); p.wait = ms || 0; }

  function start(N) {
    var t = T(), ids = online().map(function (p) { return p.pid; });
    if (!ids.length) { A.toast('Il faut au moins un joueur connecté'); return; }
    var p = t.plat = { N: N, turn: 1, order: U.shuffle(ids.slice()), ci: 0, pos: {}, coins: {}, stars: {}, items: {}, stat: {}, starAt: pick(STARS.slice(0, 4)), sub: 'tour', at: now(), wait: 2600, mgLast: [], ev: null, crazy: 0, t0: now() };
    ids.forEach(function (id) { p.pos[id] = { i: 0, s: -1 }; p.coins[id] = 10; p.stars[id] = 0; p.items[id] = []; p.stat[id] = { mg: 0, earn: 0, q: 0 }; });
    t.ph = 'board'; t.g = null; t.par = null; beginTurn();
    A.music('lobby', 0.3, 0); A.sfx('go');
    A.broadcast(); A.render();
  }
  function ensure(pid) {   // joueur arrivé en cours de partie
    var p = P(); if (!p || p.pos[pid]) return;
    p.order.push(pid); p.pos[pid] = { i: 0, s: -1 }; p.coins[pid] = 10; p.stars[pid] = 0; p.items[pid] = []; p.stat[pid] = { mg: 0, earn: 0, q: 0 };
  }

  // ---- un tour de joueur --------------------------------------------------------------------------------------------------
  function beginTurn() {
    var p = P(); p.ci = 0; p.crazyNow = p.turn > p.N - 3 ? 1 : 0;
    if (p.crazyNow && !p.crazy) {
      p.crazy = 1; var rk = ranking(), last = rk[rk.length - 1];
      if (rk.length > 1 && last) { addC(last.pid, 10); ev('Derniers tours en folie !', 'Cases bleues et rouges doublées · coup de pouce de 10 pièces pour ' + nm(last.pid), 4200); }
      else ev('Derniers tours en folie !', 'Cases bleues et rouges doublées', 3600);
      A.sfx('win');
    } else ev('Tour ' + p.turn + ' / ' + p.N, '', 2000);
    setSub('tour', p.crazyNow && p.ev.t.indexOf('folie') >= 0 ? 4200 : 2000);
  }
  function toRoll() {
    var p = P(); skipGone();
    if (p.ci >= p.order.length) return toMgSel();
    p.use = null; p.choice = null; p.passed = {}; setSub('roll', 0); p.rollAt = now() + 25000; p.ev = null;
    A.sfx('next'); A.broadcast(); upd();
  }
  function skipGone() { var p = P(); while (p.ci < p.order.length && !(pl(p.order[p.ci]) && pl(p.order[p.ci]).on)) p.ci++; }
  function roll(pid) {
    var p = P(); if (p.sub !== 'roll' || pid !== curPid()) return;
    var d = [rnd(1, 6)]; if (p.use === 'dd') d.push(rnd(1, 6));
    p.dice = d; p.bon3 = p.use === 'ch' ? 3 : 0; p.rem = d.reduce(function (a, b) { return a + b; }, 0) + p.bon3;
    setSub('dice', 1500); A.sfx('tick'); A.broadcast(); upd();
  }
  function useItem(pid, k) {
    var p = P(); if (p.sub !== 'roll' || pid !== curPid() || p.use) return;
    var it = p.items[pid], i = it.indexOf(k); if (i < 0) return;
    it.splice(i, 1);
    if (k === 'vo') {
      var rich = p.order.filter(function (id) { return id !== pid && pl(id); }).sort(function (a, b) { return (p.coins[b] || 0) - (p.coins[a] || 0); })[0];
      if (rich) { var got = Math.min(5, p.coins[rich] || 0); addC(rich, -got); addC(pid, got); ev('Sac du voleur !', nm(pid) + ' vole ' + got + ' pièce' + (got > 1 ? 's' : '') + ' à ' + nm(rich), 2600); A.sfx('boom'); }
    } else { p.use = k; ev(ITEMS[k].t + ' !', nm(pid) + ' : ' + ITEMS[k].d.toLowerCase(), 1800); A.sfx('ding'); }
    A.broadcast(); upd();
  }
  function step() {
    var p = P(), id = curPid(), q = p.pos[id];
    if (q.s < 0 && q.i === JUNC && p.rem > 0 && !p.choice) return ask('path', {});
    p.pos[id] = nextPos(q, p.choice); p.rem--; if (q.s < 0 && q.i === JUNC) p.choice = null;
    A.sfx('tick');
    var nq = p.pos[id], ty = typeAt(nq), key = nq.s >= 0 ? 's' + nq.s : 'm' + nq.i;
    if (ty === '*' && !p.passed[key] && (p.coins[id] || 0) >= STAR_P) { p.passed[key] = 1; upd(); return ask('star', {}); }
    if (nq.s < 0 && nq.i === SHOP && !p.passed[key] && (p.coins[id] || 0) >= 4 && p.items[id].length < 2) { p.passed[key] = 1; upd(); return ask('shop', {}); }
    if (p.rem <= 0) return land();
    setSub('move', 320); upd();
  }
  function ask(k, o) {
    var p = P(); p.ask = Object.assign({ k: k, pid: curPid(), until: now() + 22000 }, o);
    setSub('ask', 0); A.sfx('ding'); A.broadcast(); upd();
  }
  function answer(pid, a, v) {
    var p = P(), k = p.ask; if (!k || p.sub !== 'ask' || k.pid !== pid) return;
    if (k.k === 'path' && a === 'path') { p.choice = v === 's' ? 's' : 'm'; p.ask = null; setSub('move', 150); }
    else if (k.k === 'star' && a === 'star') {
      p.ask = null;
      if (v === 1 && (p.coins[pid] || 0) >= STAR_P) {
        addC(pid, -STAR_P); p.stars[pid]++; var old = p.starAt; p.starAt = pick(STARS.filter(function (s) { return s !== old; }));
        ev('Étoile !', nm(pid) + ' gagne une étoile ! Elle s\'envole ailleurs…', 2800); A.sfx('win');
      }
      setSub(p.rem > 0 ? 'move' : 'land0', p.ev && p.evUntil > now() ? 2800 : 200);
    } else if (k.k === 'shop' && a === 'shop') {
      p.ask = null;
      var it = ITEMS[v];
      if (it && (p.coins[pid] || 0) >= it.p && p.items[pid].length < 2) { addC(pid, -it.p); p.items[pid].push(v); ev(it.t, nm(pid) + ' l\'achète pour ' + it.p + ' pièces', 2000); A.sfx('ding'); }
      setSub(p.rem > 0 ? 'move' : 'land0', p.ev && p.evUntil > now() ? 2000 : 200);
    } else if (k.k === 'duel' && a === 'duel') {
      var opp = pl(v) && v !== pid ? v : null; if (!opp) return;
      p.ask = null; startDuel(pid, opp);
    } else return;
    A.broadcast(); upd();
  }
  function autoAnswer() {
    var p = P(), k = p.ask; if (!k) return;
    if (k.k === 'path') answer(k.pid, 'path', 'm');
    else if (k.k === 'star') answer(k.pid, 'star', 1);
    else if (k.k === 'shop') answer(k.pid, 'shop', '');
    else if (k.k === 'duel') answer(k.pid, 'duel', pick(p.order.filter(function (id) { return id !== k.pid && pl(id) && pl(id).on; })) || '');
  }
  function land() {
    var p = P(), id = curPid(), q = p.pos[id], ty = typeAt(q), x2 = p.crazyNow ? 2 : 1;
    if (ty === 'b') { var g = addC(id, 3 * x2); ev('+' + g + ' pièces', nm(id) + ' tombe sur une case bleue', 1900); A.sfx('ding'); }
    else if (ty === 'r') { var l = -addC(id, -3 * x2); ev('−' + l + ' pièce' + (l > 1 ? 's' : ''), nm(id) + ' tombe sur une case rouge', 1900); A.sfx('bad'); }
    else if (ty === 'q') { p.stat[id].q++; surprise(id); }
    else if (ty === 'd') {
      var others = p.order.filter(function (o) { return o !== id && pl(o) && pl(o).on; });
      if (others.length) { ev('Duel !', nm(id) + ' choisit son adversaire', 1800); A.sfx('boom'); p.duelStake = Math.min(10, Math.max(3, p.coins[id] || 0)); setSub('end', 1); A.broadcast(); upd(); return ask('duel', { stake: p.duelStake }); }
      ev('Duel !', 'Personne à défier…', 1600);
    } else ev('Ouf…', 'Une case tranquille', 1200);
    setSub('end', (p.evUntil || now()) - now() + 300); A.broadcast(); upd();
  }
  var SURP = [
    ['pluie', 5], ['pirate', 4], ['echange', 3], ['tele', 3], ['cadeau', 3], ['partage', 3], ['recule', 3], ['filante', 1]
  ];
  function surprise(id) {
    var p = P(), tot = 0; SURP.forEach(function (s) { tot += s[1]; }); var r = Math.random() * tot, k = SURP[0][0];
    for (var i = 0; i < SURP.length; i++) { r -= SURP[i][1]; if (r < 0) { k = SURP[i][0]; break; } }
    var others = p.order.filter(function (o) { return o !== id && pl(o); });
    if ((k === 'echange' || k === 'partage') && !others.length) k = 'pluie';
    if (k === 'cadeau' && p.items[id].length >= 2) k = 'pluie';
    if (k === 'pluie') { addC(id, 6); ev('Pluie de pièces !', nm(id) + ' ramasse 6 pièces', 2400); A.sfx('win'); }
    else if (k === 'pirate') { var lo = -addC(id, -5); ev('Le Pirate passe par là !', 'Il vole ' + lo + ' pièce' + (lo > 1 ? 's' : '') + ' à ' + nm(id), 2600); A.sfx('boom'); }
    else if (k === 'echange') { var o = pick(others), a = p.pos[id]; p.pos[id] = p.pos[o]; p.pos[o] = a; ev('Échange de places !', nm(id) + ' et ' + nm(o) + ' échangent leurs places', 2800); A.sfx('next'); }
    else if (k === 'tele') { var si = (p.starAt - 2 + MAIN.length) % MAIN.length; p.pos[id] = { i: si, s: -1 }; ev('Téléportation !', nm(id) + ' atterrit juste avant l\'étoile', 2600); A.sfx('go'); }
    else if (k === 'cadeau') { var it = pick(Object.keys(ITEMS)); p.items[id].push(it); ev('Cadeau !', nm(id) + ' reçoit : ' + ITEMS[it].t, 2600); A.sfx('ding'); }
    else if (k === 'partage') { var sum = 0; others.forEach(function (o2) { var g = -addC(o2, -2); sum += g; }); addC(id, sum); ev('Chacun paie !', 'Tout le monde donne 2 pièces à ' + nm(id) + ' (+' + sum + ')', 2800); A.sfx('win'); }
    else if (k === 'recule') { var q = p.pos[id]; if (q.s >= 0) p.pos[id] = { i: JUNC, s: -1 }; else p.pos[id] = { i: (q.i - 3 + MAIN.length) % MAIN.length, s: -1 }; ev('Oups !', nm(id) + ' recule de 3 cases', 2200); A.sfx('bad'); }
    else if (k === 'filante') { p.stars[id]++; ev('Étoile filante !', 'Incroyable : ' + nm(id) + ' gagne une étoile !', 3200); A.sfx('win'); }
  }
  // ---- le duel : réflexes, le premier qui touche après le signal gagne la mise -------------------------------------------
  function startDuel(a, b) {
    var p = P(); p.duel = { a: a, b: b, stake: p.duelStake || 5, goAt: now() + rnd(2500, 5000), go: 0, win: null, why: '' };
    setSub('duel', 0); A.broadcast(); upd();
  }
  function duelTap(pid) {
    var p = P(), d = p.duel; if (!d || d.win || (pid !== d.a && pid !== d.b)) return;
    var other = pid === d.a ? d.b : d.a;
    if (!d.go) { d.win = other; d.why = nm(pid) + ' est parti trop tôt !'; }
    else { d.win = pid; d.why = nm(pid) + ' est le plus rapide !'; }
    endDuel();
  }
  function endDuel() {
    var p = P(), d = p.duel, lose = d.win ? (d.win === d.a ? d.b : d.a) : null;
    if (d.win) { var g = -addC(lose, -d.stake); addC(d.win, g); ev(nm(d.win) + ' gagne le duel !', d.why + ' +' + g + ' pièces', 3000); A.sfx('win'); }
    else ev('Match nul', 'Personne n\'a touché…', 2200);
    d.done = 1; setSub('end', 3200); A.broadcast(); upd();
  }
  function nextPlayer() {
    var p = P(); p.ci++; p.dice = null; p.duel = null; p.ask = null;
    skipGone();
    if (p.ci >= p.order.length) return toMgSel();
    toRoll();
  }

  // ---- mini-jeux --------------------------------------------------------------------------------------------------------
  var NO_MG = {};
  function pool() {
    var all = [];
    var sel = (T().platCats || []), allC = A.cxCats(A.fits).filter(function (c) { return c.k !== 'learn'; }), use = allC.filter(function (c) { return !sel.length || sel.indexOf(c.k) >= 0; });
    if (!use.length) use = allC;
    use.forEach(function (c) { c.g.forEach(function (g) { if (NO_MG[g.id] == null || NO_MG[g.id]) all.push(g.id); }); });
    if (root.DZ && root.DZ.ready && !root.DZ.ready('all')) all = all.filter(function (n) { return n !== 4; });
    return all;
  }
  function toMgSel() {
    var p = P(), t = T(), all = pool(), fresh = all.filter(function (n) { return p.mgLast.indexOf(n) < 0; });
    if (!fresh.length) fresh = all;
    var opts = U.shuffle(fresh.slice()).slice(0, 5); while (opts.length < 5 && all.length) opts.push(pick(all));
    p.mgOpts = opts; p.mg = opts[2]; p.mgAt = now(); p.ev = null;
    t.ph = 'mgsel'; A.music('lobby', 0.5, 0); A.sfx('next'); A.broadcast(); A.render();
  }
  function playMg() {
    var p = P(), t = T(); if (t.ph !== 'mgsel') return;
    p.mgLast.push(p.mg); if (p.mgLast.length > 12) p.mgLast.shift();
    A.startGame(p.mg);
    if (t.ph === 'mgsel') {   // lancement refusé : on essaie un autre jeu
      var o = pool().filter(function (n) { return n !== p.mg; }); if (!o.length) return afterMg([]);
      p.mg = pick(o); A.startGame(p.mg);
      if (t.ph === 'mgsel') afterMg([]);
    }
  }
  // version courte d'un jeu : le plus petit nombre de questions / manches proposé, et la durée la plus courte
  function shortCfg(num, cfg, defs) {
    (defs || []).forEach(function (o) {
      if (!o || !o.choices || (o.k !== 'n' && o.k !== 'nb' && o.k !== 'dur')) return;
      var vals = o.choices.map(function (c) { return +(typeof c === 'object' ? c.v : c); }).filter(function (x) { return x > 0; });
      if (vals.length) cfg[o.k] = String(Math.min.apply(null, vals));
    });
    var t = T(), pd = t.platDiff || 'Progressif', pp = P();
    if (pd === 'Progressif') { var f = pp ? (pp.turn - 1) / Math.max(1, pp.N - 1) : 0; pd = f < 0.34 ? 'Facile' : f < 0.75 ? 'Moyen' : 'Difficile'; }
    if ('diff' in cfg) { var ok = (defs || []).filter(function (o) { return o.k === 'diff'; })[0], vals = ok ? ok.choices.map(function (c) { return typeof c === 'object' ? c.v : c; }) : []; cfg.diff = vals.indexOf(pd) >= 0 ? pd : vals.indexOf('Moyen') >= 0 ? 'Moyen' : cfg.diff; }
    if ('lvl' in cfg) cfg.lvl = { Facile: 'f', Moyen: 'm', Difficile: 'd' }[pd] || 'm';
    return cfg;
  }
  var COINS = [10, 6, 3, 1];
  function gameEnd(rk) {
    var t = T(), p = P(); if (!p) return;
    afterMg(rk);
  }
  function afterMg(rk) {
    var t = T(), p = P(), res = [];
    (rk || []).forEach(function (q) { ensure(q.pid); var c = q.score > 0 ? (COINS[q.rk - 1] || 0) : 0; if (c) { addC(q.pid, c); p.stat[q.pid].mg += c; } res.push({ pid: q.pid, sc: q.score, rk: q.rk, c: c }); });
    p.res = res; p.resAt = now();
    t.ph = 'mgres'; t.g = null; A.music('end', 0.4, 0); A.sfx('win'); A.broadcast(); A.render();
  }
  function afterRes() {
    var t = T(), p = P();
    p.turn++;
    if (p.turn > p.N) return toEnd();
    t.ph = 'board'; beginTurn(); A.music('lobby', 0.3 + 0.5 * p.turn / p.N, 0); A.broadcast(); A.render();
  }
  // ---- fin : étoiles bonus puis classement --------------------------------------------------------------------------------
  function toEnd() {
    var t = T(), p = P(), ids = p.order.filter(function (id) { return pl(id); }), bonus = [];
    var best = function (f, lab, stat) { var m = 0; ids.forEach(function (id) { m = Math.max(m, f(id)); }); if (m <= 0) return; var w = ids.filter(function (id) { return f(id) === m; }); bonus.push({ t: lab, w: w, stat: stat(m) }); };
    best(function (id) { return p.stat[id].mg; }, 'Le roi des mini-jeux', function (m) { return m + ' pièces gagnées aux mini-jeux'; });
    best(function (id) { return p.stat[id].earn; }, 'Le plus riche', function (m) { return m + ' pièces ramassées en tout'; });
    best(function (id) { return p.stat[id].q; }, 'Le roi des surprises', function (m) { return m + ' cases surprises'; });
    p.bonus = bonus; p.bi = 0; p.bstep = 'drum'; p.bAt = now(); p.final = 0;
    t.ph = 'pend'; A.music('play', 0.95, 1); A.sfx('next'); A.broadcast(); A.render();
  }
  function bonusNext() {
    var p = P();
    if (p.final) return;
    if (p.bstep === 'drum') { var b = p.bonus[p.bi]; if (b) b.w.forEach(function (id) { p.stars[id]++; }); p.bstep = 'show'; p.bAt = now(); A.sfx('win'); }
    else if (p.bi + 1 < p.bonus.length) { p.bi++; p.bstep = 'drum'; p.bAt = now(); A.sfx('next'); }
    else return finalRank();
    A.broadcast(); A.render();
  }
  function finalRank() {
    var t = T(), p = P(); p.final = 1; var rk = ranking();
    if (!p.rec && U.record) { p.rec = 1; try { U.record({ num: 'B', mode: 'plat', rows: rk.map(function (r) { var q = pl(r.pid); return { nom: q.name, sc: r.st * 100 + r.co, rk: r.rk, mk: q.mk }; }), dur: Math.round((now() - p.t0) / 1000) }); } catch (e) { /* ignoré */ } }
    try { if (t.sess) t.sess.games.push({ num: 'B', title: 'Plateau', win: rk[0] ? nm(rk[0].pid) : '' }); } catch (e) { /* ignoré */ }
    A.music('end', 0.7, 0); A.sfx('win'); A.broadcast(); A.render();
  }

  // ---- horloge ------------------------------------------------------------------------------------------------------------
  function tick(t) {
    var tt = T(), p = P(); if (!p) return;
    if (tt.ph === 'board') {
      if (p.ev && p.evUntil && t > p.evUntil && p.sub !== 'tour' && p.sub !== 'end') { p.ev = null; upd(); }
      if (p.sub === 'tour' && t - p.at > p.wait) toRoll();
      else if (p.sub === 'roll' && (t > p.rollAt || !(pl(curPid()) && pl(curPid()).on))) roll(curPid());
      else if (p.sub === 'dice' && t - p.at > p.wait) { setSub('move', 200); upd(); }
      else if (p.sub === 'move' && t - p.at > p.wait) step();
      else if (p.sub === 'land0' && t - p.at > p.wait) land();
      else if (p.sub === 'ask' && p.ask && (t > p.ask.until || !(pl(p.ask.pid) && pl(p.ask.pid).on))) autoAnswer();
      else if (p.sub === 'duel') {
        var d = p.duel;
        if (!d.go && t >= d.goAt) { d.go = now(); A.sfx('go'); A.broadcast(); upd(); }
        else if (d.go && !d.win && t - d.go > 5000) { d.win = null; endDuel(); }
      } else if (p.sub === 'end' && t - p.at > p.wait && !p.ask) { p.ev = null; nextPlayer(); }
    } else if (tt.ph === 'mgsel') {
      var e = t - p.mgAt, R = document.getElementById('plR');
      if (R) { var k = e < 3200 ? Math.floor(Math.pow(e / 3200, 0.55) * 17) % 5 : 2; if (R.getAttribute('data-k') !== String(k)) { R.setAttribute('data-k', k); [].forEach.call(R.children, function (c, i) { c.className = 'pl-gc' + (i === k ? ' on' : ''); }); if (e < 3200) A.sfx('tick'); } }
      if (e > 6500) playMg();
    } else if (tt.ph === 'mgres') { if (t - p.resAt > 7000) afterRes(); }
    else if (tt.ph === 'pend' && !p.final) { if ((p.bstep === 'drum' && t - p.bAt > 2600) || (p.bstep === 'show' && t - p.bAt > 4200)) bonusNext(); if (!p.bonus.length) finalRank(); }
  }
  function primary() {
    var t = T(), p = P();
    if (t.ph === 'plat0') return start(+(t.platN || 15));
    if (!p) return;
    if (t.ph === 'board') {
      if (p.sub === 'roll') roll(curPid());
      else if (p.sub === 'ask') autoAnswer();
      else if (p.sub === 'tour') toRoll();
    } else if (t.ph === 'mgsel') playMg();
    else if (t.ph === 'mgres') afterRes();
    else if (t.ph === 'pend') { if (!p.final) bonusNext(); else { t.plat = null; A.toMenu(); } }
  }
  function click(a, v) {
    var t = T();
    if (a === 'plat') { if (!online().length) { A.toast('Il faut au moins un joueur connecté'); return true; } t.ph = 'plat0'; t.platN = t.platN || 15; A.broadcast(); A.render(); return true; }
    if (a === 'pl-n') { t.platN = +v; A.render(); return true; }
    if (a === 'pl-diff') { t.platDiff = v; A.render(); return true; }
    if (a === 'pl-cat') { var cs = t.platCats = t.platCats || []; if (!v) t.platCats = []; else { var i = cs.indexOf(v); if (i >= 0) cs.splice(i, 1); else cs.push(v); } A.render(); return true; }
    if (a === 'pl-go') { start(+(t.platN || 15)); return true; }
    if (a === 'pl-next') { primary(); return true; }
    if (a === 'pl-again') { start(P() ? P().N : 15); return true; }
    if (a === 'pl-menu') { t.plat = null; A.toMenu(); return true; }
    return false;
  }
  function onMsg(p0, m) {
    var t = T(), p = P(); if (!p || !p0) return;
    ensure(p0.pid);
    if (t.ph === 'board') {
      if (m.a === 'roll') roll(p0.pid);
      else if (m.a === 'use') useItem(p0.pid, m.v);
      else if (m.a === 'tap' && p.sub === 'duel') duelTap(p0.pid);
      else answer(p0.pid, m.a, m.v);
    }
  }
  // ---- message pour les téléphones ----------------------------------------------------------------------------------------
  function msg() {
    var t = T(), p = P(), o = { pph: t.ph };
    if (t.ph === 'plat0') { o.N = t.platN || 15; return { pl: o }; }
    if (!p) return { pl: o };
    var rk = ranking(), info = {};
    rk.forEach(function (r) { info[r.pid] = [r.st, r.co, r.rk, (p.items[r.pid] || []).slice()]; });
    o.turn = Math.min(p.turn, p.N); o.N = p.N; o.info = info; o.nP = rk.length;
    if (t.ph === 'board') {
      o.sub = p.sub; o.cur = curPid(); o.curName = nm(o.cur); o.dice = p.dice; o.bon3 = p.bon3; o.use = p.use;
      if (p.ask) o.ask = { k: p.ask.k, pid: p.ask.pid, stake: p.ask.stake, price: STAR_P, opp: p.ask.k === 'duel' ? p.order.filter(function (id) { return id !== p.ask.pid && pl(id) && pl(id).on; }).map(function (id) { return [id, nm(id), pl(id).mk]; }) : null, shop: p.ask.k === 'shop' ? Object.keys(ITEMS).map(function (k) { return [k, ITEMS[k].t, ITEMS[k].p, ITEMS[k].d]; }) : null };
      if (p.duel) o.duel = { a: p.duel.a, b: p.duel.b, an: nm(p.duel.a), bn: nm(p.duel.b), stake: p.duel.stake, go: p.duel.go ? 1 : 0, win: p.duel.win, done: p.duel.done ? 1 : 0 };
      if (p.ev) o.ev = p.ev;
      o.crazy = p.crazyNow ? 1 : 0;
    }
    if (t.ph === 'mgsel') o.mg = (GAMES[p.mg] || {}).title || '';
    if (t.ph === 'mgres') { o.res = {}; (p.res || []).forEach(function (r) { o.res[r.pid] = [r.rk, r.c]; }); }
    if (t.ph === 'pend') { var b = p.bonus[p.bi]; o.fin = p.final ? 1 : 0; if (b && !p.final) o.bon = { t: b.t, shown: p.bstep === 'show' ? 1 : 0, w: b.w, wn: b.w.map(nm).join(' et '), stat: b.stat, i: p.bi + 1, n: p.bonus.length }; }
    return { pl: o };
  }
  function mini() { var p = P(); return p ? { turn: Math.min(p.turn, p.N), N: p.N } : null; }

  // ---- affichage télé ------------------------------------------------------------------------------------------------------
  var IMG = function (n, cls) { return '<img class="' + (cls || '') + '" src="jeux/img/' + n + '.webp" alt="">'; };
  function caseHTML(q, ty, idx) {
    var x = xy(q);
    var lab = ty === 'b' ? '+3' : ty === 'r' ? '−3' : ty === 'q' ? '?' : ty === 'd' ? '⚔' : ty === '$' ? IMG('shopping-cart') : ty === '*' ? IMG('star') : '';
    return '<div class="pl-c pl-' + (ty === '$' ? 'shop' : ty === '*' ? 'star' : ty) + '" style="left:' + x[0].toFixed(2) + '%;top:' + x[1].toFixed(2) + '%">' + lab + '</div>';
  }
  function boardHTML() {
    var p = P(), h = '<svg class="pl-path" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M' + PTS.map(function (a) { return a[0].toFixed(2) + ' ' + a[1].toFixed(2); }).join('L') + 'Z" vector-effect="non-scaling-stroke"/><path class="sc" d="M' + PTS[JUNC].join(' ') + 'L' + SPTS.map(function (a) { return a[0].toFixed(2) + ' ' + a[1].toFixed(2); }).join('L') + 'L' + PTS[BACK].join(' ') + '" vector-effect="non-scaling-stroke"/></svg>';
    h += '<div class="pl-deco">' + [['castle', 50, 30, 13], ['deciduous-tree', 15, 34, 7], ['evergreen-tree', 84, 30, 7], ['ferris-wheel', 76, 46, 9], ['palm-tree', 22, 52, 7], ['mushroom', 60, 44, 5]].map(function (d) { return '<img src="jeux/img/' + d[0] + '.webp" style="left:' + d[1] + '%;top:' + d[2] + '%;height:' + d[3] * 2 + '%" alt="">'; }).join('') + '</div>';
    h += '<div id="plCases">' + casesHTML() + '</div><div id="plPawns"></div><div id="plOv"></div>';
    return '<div class="pl-board" id="plB"><div class="pl-isle"></div>' + h + '</div>';
  }
  function casesHTML() { var h = ''; MAIN.forEach(function (ty, i) { h += caseHTML({ i: i, s: -1 }, typeAt({ i: i, s: -1 })); }); SHORT.forEach(function (ty, i) { h += caseHTML({ i: -1, s: i }, ty); }); return h; }
  function hudHTML() {
    var p = P(), cur = curPid();
    return ranking().map(function (r) {
      var q = pl(r.pid), it = (p.items[r.pid] || []).map(function (k) { return IMG(ITEMS[k].ic, 'pl-it'); }).join('');
      return '<div class="pl-pc' + (r.pid === cur && T().ph === 'board' ? ' on' : '') + (q.on ? '' : ' off') + '"><span class="pl-rk">' + r.rk + '</span>' + mask(q.mk, 46, '') + '<span class="pl-nm">' + esc(q.name) + it + '</span><span class="pl-v"><b>' + IMG('star', 'pl-ic') + r.st + '</b><b>' + IMG('coin', 'pl-ic') + r.co + '</b></span></div>';
    }).join('');
  }
  function pawnsHTML() {
    var p = P(), cur = curPid(), by = {}, h = '';
    p.order.forEach(function (id) { if (!pl(id)) return; var q = p.pos[id], k = q.s >= 0 ? 's' + q.s : 'm' + q.i; (by[k] = by[k] || []).push(id); });
    Object.keys(by).forEach(function (k) {
      var ids = by[k]; ids.forEach(function (id, j) {
        var x = xy(p.pos[id]), off = (j - (ids.length - 1) / 2) * 2.6, me = id === cur;
        h += '<div class="pl-pawn' + (me ? ' me' : '') + '" data-p="' + esc(id) + '" style="left:' + (x[0] + off).toFixed(2) + '%;top:' + x[1].toFixed(2) + '%">' + mask(pl(id).mk, me ? 84 : 62, me && p.sub === 'move' ? 'joie' : '') + '</div>';
      });
    });
    return h;
  }
  function pawnsUpd() {
    var p = P(), box = document.getElementById('plPawns'); if (!box) return;
    var cur = curPid(), by = {};
    p.order.forEach(function (id) { if (!pl(id)) return; var q = p.pos[id], k = q.s >= 0 ? 's' + q.s : 'm' + q.i; (by[k] = by[k] || []).push(id); });
    var want = {};
    Object.keys(by).forEach(function (k) { by[k].forEach(function (id, j) { var x = xy(p.pos[id]), off = (j - (by[k].length - 1) / 2) * 2.6; want[id] = [(x[0] + off).toFixed(2), x[1].toFixed(2)]; }); });
    var sig = p.order.map(function (id) { return id + (id === cur ? '*' : ''); }).join();
    if (box.getAttribute('data-s') !== sig) { box.setAttribute('data-s', sig); box.innerHTML = pawnsHTML(); return; }
    Object.keys(want).forEach(function (id) { var e = box.querySelector('[data-p="' + id + '"]'); if (e) { e.style.left = want[id][0] + '%'; e.style.top = want[id][1] + '%'; } });
  }
  function ovHTML() {
    var p = P(), h = '', cur = curPid();
    if ((p.sub === 'dice' || p.sub === 'move' || p.sub === 'ask') && p.dice && pl(cur)) {
      var x = xy(p.pos[cur]);
      h += '<div class="pl-dice' + (p.sub === 'dice' ? ' roll' : '') + '" style="left:' + x[0].toFixed(1) + '%;top:' + x[1].toFixed(1) + '%">' + (p.sub === 'dice' ? p.dice.join(' + ') : p.rem) + '</div>';
    }
    var ban = null;
    if (p.ev) ban = p.ev;
    else if (p.sub === 'roll') ban = { t: 'À ' + nm(cur) + ' !', s: 'Secoue ton téléphone pour lancer le dé' + (p.use ? ' · ' + ITEMS[p.use].t : ''), sm: 1 };
    else if (p.sub === 'ask' && p.ask) ban = { t: { path: 'Quel chemin ?', star: 'L\'étoile pour ' + STAR_P + ' pièces ?', shop: 'La boutique', duel: 'Duel !' }[p.ask.k], s: nm(p.ask.pid) + ' choisit sur son téléphone…', sm: 1 };
    else if (p.sub === 'duel' && p.duel) { var d = p.duel; ban = { t: d.go ? 'TOUCHEZ !' : nm(d.a) + ' contre ' + nm(d.b), s: d.go ? '' : 'Attendez le signal… mise : ' + d.stake + ' pièces', duel: 1 }; }
    if (ban) h += '<div class="pl-ban' + (ban.sm ? ' sm' : '') + (ban.duel ? ' duel' : '') + '"><b>' + esc(ban.t) + '</b>' + (ban.s ? '<span>' + esc(ban.s) + '</span>' : '') + '</div>';
    return h;
  }
  function botBar() {
    var p = P(), t = T(), cur = curPid();
    var info = 'Tour ' + Math.min(p.turn, p.N) + ' / ' + p.N + (p.crazyNow ? ' · en folie !' : '');
    var btn = p.sub === 'roll' ? 'Lancer pour ' + esc(nm(cur)) + ' ▶' : p.sub === 'ask' ? 'Choisir pour ' + esc(nm(p.ask && p.ask.pid)) + ' ▶' : '';
    return '<div class="tv-info" id="plInfo">' + esc(info) + '</div>' + (btn ? '<button class="tv-btn" data-t="pl-next">' + btn + '</button>' : '<span></span>');
  }
  function upd() {
    var t = T(); if (!t || t.ph !== 'board') return;
    var e = A.el(); if (!e || !e.querySelector('#plB')) return A.render();
    pawnsUpd();
    var c = document.getElementById('plCases'), cs = casesHTML(); if (c && c.getAttribute('data-s') !== String(P().starAt)) { c.setAttribute('data-s', P().starAt); c.innerHTML = cs; }
    var o = document.getElementById('plOv'), oh = ovHTML(); if (o && o.innerHTML !== oh) o.innerHTML = oh;
    var hd = document.getElementById('plHud'), hh = hudHTML(); if (hd && hd.innerHTML !== hh) hd.innerHTML = hh;
    var bb = e.querySelector('.tv-bot'), bh = botBar(); if (bb && bb.getAttribute('data-h') !== bh) { bb.setAttribute('data-h', bh); bb.innerHTML = bh; }
  }
  // choix des mini-jeux : tout, ou seulement certaines familles (réflexion, réflexes, soirée…)
  function diffHTML() {
    var d = T().platDiff || 'Progressif';
    return '<div class="pl-cats pl-diffs">' + [['Facile', '#22a861'], ['Moyen', '#f2a516'], ['Difficile', '#e8505b'], ['Progressif', '#8b5cf6']].map(function (x) {
      return '<button class="pl-cat' + (x[0] === d ? ' on' : '') + '" data-t="pl-diff" data-v="' + x[0] + '" style="--c:' + x[1] + '">' + x[0] + '</button>';
    }).join('') + '</div>';
  }
  function catsHTML() {
    var sel = T().platCats || [], cs = A.cxCats(A.fits).filter(function (c) { return c.k !== 'learn'; });
    return '<div class="pl-cats"><button class="pl-cat' + (!sel.length ? ' on' : '') + '" data-t="pl-cat" data-v="">Tous les jeux</button>' + cs.map(function (c) {
      var on = sel.indexOf(c.k) >= 0;
      return '<button class="pl-cat' + (on ? ' on' : '') + '" data-t="pl-cat" data-v="' + esc(c.k) + '" style="--c:' + esc(c.c || '#4f8cff') + '">' + esc(c.n) + ' <i>' + c.g.length + '</i></button>';
    }).join('') + '</div>';
  }
  function render() {
    var t = T(), p = P();
    if (t.ph === 'plat0') {
      var N = +(t.platN || 15), ps = online();
      var tiles = [[10, '≈ 45 min'], [15, '≈ 1 h'], [20, '≈ 1 h 30']].map(function (x) { return '<button class="pl-nt' + (x[0] === N ? ' on' : '') + '" data-t="pl-n" data-v="' + x[0] + '"><b>' + x[0] + '</b><span>tours</span><small>' + x[1] + '</small></button>'; }).join('');
      A.chrome('<div class="pl-setup"><h1>' + IMG('star', 'pl-hs') + 'Le Plateau</h1><div class="pl-nts">' + tiles + '</div><div class="pl-who">' + ps.map(function (q) { return '<div>' + mask(q.mk, 64, 'joie') + '<span>' + esc(q.name) + '</span></div>'; }).join('') + '</div>' + diffHTML() + catsHTML() + '</div>',
        '<button class="tv-btn ghost" data-t="pl-menu">← Autre jeu</button><button class="tv-btn" data-t="pl-go">Lancer ▶</button>');
      return;
    }
    if (!p) { t.ph = 'menu'; return A.render(); }
    if (t.ph === 'board') {
      A.chrome('<div class="pl-wrap">' + boardHTML() + '<div class="pl-hud" id="plHud">' + hudHTML() + '</div></div>', botBar(), '<b>Tour ' + Math.min(p.turn, p.N) + ' / ' + p.N + '</b>');
      var e = A.el(), bb = e && e.querySelector('.tv-bot'); if (bb) bb.setAttribute('data-h', botBar());
      document.getElementById('plCases').setAttribute('data-s', p.starAt);
      pawnsUpd(); var o = document.getElementById('plOv'); if (o) o.innerHTML = ovHTML();
      return;
    }
    if (t.ph === 'mgsel') {
      var cards = p.mgOpts.map(function (n, i) { var g = GAMES[n] || {}, th = root.GD_CHOIX && root.GD_CHOIX.mini ? root.GD_CHOIX.mini(n) : ''; return '<div class="pl-gc"><div class="pl-th">' + th + '</div><b>' + esc(g.title || '') + '</b></div>'; }).join('');
      A.chrome('<div class="pl-mg"><h1>Mini-jeu !</h1><div class="pl-roul" id="plR" data-k="-1">' + cards + '</div></div>', '<div class="tv-info">Tour ' + Math.min(p.turn, p.N) + ' / ' + p.N + '</div><button class="tv-btn" data-t="pl-next">Jouer ▶</button>');
      return;
    }
    if (t.ph === 'mgres') {
      var res = (p.res || []).slice().sort(function (a, b) { return a.rk - b.rk; }).slice(0, 8), mx = 1;
      res.forEach(function (r) { mx = Math.max(mx, r.c); });
      var cols = res.length ? res.map(function (r) { var q = pl(r.pid); return q ? '<div class="pl-col">' + mask(q.mk, 96, r.c >= 10 ? 'joie' : r.c ? '' : 'triste') + '<b>' + esc(q.name) + '</b><div class="pl-pod" style="height:' + Math.round(8 + 30 * r.c / mx) + 'cqh"><span>' + IMG('coin', 'pl-ic') + '+' + r.c + '</span></div></div>' : ''; }).join('') : '<div class="tv-info">Mini-jeu passé</div>';
      A.chrome('<div class="pl-res"><h2>' + esc((GAMES[p.mg] || {}).title || 'Mini-jeu') + '</h2><div class="pl-cols">' + cols + '</div></div>', '<div class="tv-info">Les pièces du mini-jeu</div><button class="tv-btn" data-t="pl-next">' + (p.turn >= p.N ? 'Vers la fin ▶' : 'Tour suivant ▶') + '</button>');
      return;
    }
    if (t.ph === 'pend') {
      if (!p.final) {
        var b = p.bonus[p.bi], shown = p.bstep === 'show';
        var who = shown ? '<div class="st-who">' + b.w.map(function (id) { var q = pl(id); return q ? mask(q.mk, 96, 'joie') + '<b>' + esc(q.name) + '</b>' : ''; }).join('') + '</div><div class="st-stat">' + esc(b.stat) + '</div><div class="st-pts">+1 ' + IMG('star', 'pl-ic') + '</div>' : '<div class="st-drum">? ? ?</div>';
        A.chrome('<div class="st-wrap"><div class="st-card' + (shown ? ' on' : '') + '"><div class="st-star"></div><div class="st-cat">ÉTOILE BONUS</div><div class="st-what">' + esc(b.t) + '</div>' + who + '</div><div class="st-side">' + ranking().slice(0, 6).map(function (r) { var q = pl(r.pid); return '<div class="st-row' + (shown && b.w.indexOf(r.pid) >= 0 ? ' up' : '') + '"><i>' + r.rk + '</i>' + mask(q.mk, 34) + '<span>' + esc(q.name) + '</span><b>' + r.st + ' ★</b></div>'; }).join('') + '</div></div>',
          '<div class="tv-info">Étoile bonus ' + (p.bi + 1) + ' / ' + p.bonus.length + '</div><button class="tv-btn" data-t="pl-next">Suivant ▶</button>');
        return;
      }
      var rk = ranking(), pod = rk.slice(0, 3), rest = rk.slice(3, 8), H = [34, 24, 16];
      var order = pod.length === 3 ? [1, 0, 2] : pod.length === 2 ? [1, 0] : [0];
      var podium = order.map(function (i) { var r = pod[i], q = pl(r.pid); return '<div class="pl-col">' + (i === 0 ? IMG('crown', 'pl-crown') : '') + mask(q.mk, i === 0 ? 140 : 100, i === 0 ? 'joie' : '') + '<b>' + esc(q.name) + '</b><div class="pl-pod p' + i + '" style="height:' + H[r.rk - 1 > 2 ? 2 : r.rk - 1] + 'cqh"><span>' + r.st + ' ' + IMG('star', 'pl-ic') + '</span><small>' + r.co + ' pièces</small></div></div>'; }).join('');
      var others = rest.map(function (r) { var q = pl(r.pid); return '<div class="st-row"><i>' + r.rk + '</i>' + mask(q.mk, 34) + '<span>' + esc(q.name) + '</span><b>' + r.st + ' ★ · ' + r.co + '</b></div>'; }).join('');
      A.chrome('<div class="pl-res"><h2>' + esc(rk[0] ? nm(rk[0].pid) : '') + ' remporte le Plateau !</h2><div class="pl-cols">' + podium + '</div>' + (others ? '<div class="pl-rest">' + others + '</div>' : '') + '</div>', '<button class="tv-btn ghost" data-t="pl-menu">Autre jeu</button><button class="tv-btn" data-t="pl-again">Rejouer ▶</button>');
    }
  }

  var Mf = 'Montserrat,Inter,sans-serif';
  var css = [
    '#telRoot .pl-setup{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.4cqh;min-height:0}#telRoot .pl-setup h1{margin:0;font:900 clamp(34px,5cqw,90px) ' + Mf + ';display:flex;align-items:center;gap:1.4cqw}#telRoot .pl-hs{height:1.1em}',
    '#telRoot .pl-nts{display:flex;gap:2.4cqw}#telRoot .pl-nt{width:18cqw;border:0;border-radius:2.4cqw;padding:1.4cqh 1cqw;background:rgba(255,255,255,.12);color:#fff;display:flex;flex-direction:column;align-items:center;cursor:pointer;box-shadow:0 1cqh 0 rgba(0,0,0,.25)}#telRoot .pl-nt b{font:900 clamp(40px,7cqw,130px) ' + Mf + ';line-height:1}#telRoot .pl-nt span{font:900 clamp(16px,2.2cqw,40px) ' + Mf + '}#telRoot .pl-nt small{font:700 clamp(13px,1.6cqw,28px) Inter,sans-serif;color:#c4d0ff;margin-top:.6cqh}#telRoot .pl-nt.on{background:#ffd23f;color:#14204d}#telRoot .pl-nt.on small{color:#5a4a00}',
    '#telRoot .pl-who{display:flex;flex-wrap:wrap;gap:1.4cqw;justify-content:center;max-width:90cqw}#telRoot .pl-who div{display:flex;flex-direction:column;align-items:center;font:800 clamp(14px,1.8cqw,32px) ' + Mf + '}',
    '#telRoot .pl-wrap{flex:1;min-height:0;display:flex;flex-direction:column;gap:1.4cqh}#telRoot .pl-board{position:relative;flex:1;min-height:0}#telRoot .pl-isle{position:absolute;inset:0;border-radius:5cqh;background:radial-gradient(ellipse at 50% 40%,#5cc46d,#2f9a4c 72%);box-shadow:0 1.6cqh 0 #1f6b35}',
    '#telRoot .pl-path{position:absolute;inset:0;width:100%;height:100%;overflow:visible}#telRoot .pl-path path{fill:none;stroke:#f4e7c5;stroke-width:2.2cqh;stroke-linejoin:round;opacity:.9}#telRoot .pl-path path.sc{stroke-width:1.4cqh;stroke-dasharray:.2cqh 2.4cqh;stroke-linecap:round}',
    '#telRoot .pl-deco img{position:absolute;transform:translate(-50%,-50%);pointer-events:none}',
    '#telRoot .pl-c{position:absolute;width:5.6cqh;height:5.6cqh;margin:-2.8cqh;border-radius:1.6cqh;display:grid;place-items:center;font:900 clamp(12px,2.2cqh,34px) ' + Mf + ';color:#fff;box-shadow:0 .6cqh 0 rgba(0,0,0,.28)}#telRoot .pl-c img{width:80%;height:80%}#telRoot .pl-b{background:#3b82f6}#telRoot .pl-r{background:#e8505b}#telRoot .pl-q{background:#16a34a;outline:.4cqh solid #fff}#telRoot .pl-d{background:#8b5cf6}#telRoot .pl-shop{background:#fff}#telRoot .pl-star{background:#ffd23f;width:7.6cqh;height:7.6cqh;margin:-3.8cqh;animation:tvPop 1.2s ease-in-out infinite alternate}',
    '#telRoot .pl-pawn{position:absolute;transform:translate(-50%,-88%);transition:left .3s ease-out,top .3s ease-out;line-height:0;z-index:2}#telRoot .pl-pawn>*{width:min(8.6cqh,5.4cqw)!important;height:min(8.6cqh,5.4cqw)!important}#telRoot .pl-pawn.me{z-index:3}#telRoot .pl-pawn.me>*{width:min(12.6cqh,7.8cqw)!important;height:min(12.6cqh,7.8cqw)!important;filter:drop-shadow(0 0 1.2cqh #fff)}',
    '#telRoot .pl-dice{position:absolute;transform:translate(-50%,-190%) rotate(-6deg);background:#fff;color:#14204d;border-radius:2cqh;min-width:10cqh;padding:1cqh 1.6cqh;text-align:center;font:900 clamp(26px,6.4cqh,96px) ' + Mf + ';box-shadow:0 1cqh 0 #c9cfe6,0 2cqh 4cqh rgba(0,0,0,.35);z-index:5}#telRoot .pl-dice.roll{animation:pldice .16s linear infinite alternate}@keyframes pldice{from{transform:translate(-50%,-190%) rotate(-14deg)}to{transform:translate(-50%,-196%) rotate(12deg)}}',
    '#telRoot .pl-ban{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#fff;color:#14204d;border-radius:3cqh;padding:2.4cqh 4cqw;text-align:center;box-shadow:0 1.4cqh 0 rgba(0,0,0,.3);z-index:6;animation:tvPop .35s ease-out;max-width:70cqw}#telRoot .pl-ban b{display:block;font:900 clamp(28px,4.6cqw,84px) ' + Mf + ';line-height:1.05}#telRoot .pl-ban span{display:block;font:800 clamp(14px,2cqw,36px) ' + Mf + ';color:#5a6591;margin-top:.8cqh}#telRoot .pl-ban.sm{top:auto;bottom:2cqh;transform:translateX(-50%);padding:1.4cqh 3cqw}#telRoot .pl-ban.sm b{font-size:clamp(22px,3.2cqw,58px)}#telRoot .pl-ban.duel{background:#8b5cf6;color:#fff}#telRoot .pl-ban.duel span{color:#e5dbff}',
    '#telRoot .pl-hud{display:flex;gap:1cqw;flex:none}#telRoot .pl-pc{flex:1;min-width:0;display:flex;align-items:center;gap:.6cqw;background:rgba(255,255,255,.13);border-radius:99px;padding:.4cqh 1.2cqw .4cqh .4cqw}#telRoot .pl-pc>svg,#telRoot .pl-pc>img,#telRoot .pl-pc>canvas{width:min(5.4cqh,3.2cqw)!important;height:min(5.4cqh,3.2cqw)!important;flex:none}#telRoot .pl-pc.on{background:#fff;color:#14204d}#telRoot .pl-pc.off{opacity:.45}#telRoot .pl-rk{font:900 clamp(16px,2.2cqw,38px) ' + Mf + ';color:#ffd23f;width:1.8cqw;text-align:center}#telRoot .pl-pc.on .pl-rk{color:#e8a400}',
    '#telRoot .pl-nm{flex:1;min-width:0;font:900 clamp(13px,1.7cqw,30px) ' + Mf + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:.3cqw}#telRoot .pl-it{height:1.1em}#telRoot .pl-v{display:flex;flex-direction:column;font:900 clamp(12px,1.6cqw,28px) ' + Mf + ';text-align:right}#telRoot .pl-v b{display:flex;align-items:center;justify-content:flex-end;gap:.2cqw}#telRoot .pl-ic{height:1.05em;vertical-align:-.15em}',
    '#telRoot .pl-mg{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5cqh}#telRoot .pl-mg h1{font:900 clamp(40px,6.4cqw,120px) ' + Mf + ';color:#ffd23f;text-shadow:0 .8cqh 0 rgba(0,0,0,.3)}#telRoot .pl-roul{display:flex;gap:1.8cqw;align-items:center}#telRoot .pl-gc{width:16cqw;background:#fff;color:#14204d;border-radius:2cqw;padding:.8cqw;display:flex;flex-direction:column;align-items:center;gap:1cqh;opacity:.45;transform:scale(.88);transition:transform .12s,opacity .12s;box-shadow:0 1cqh 0 rgba(0,0,0,.3)}#telRoot .pl-gc.on{opacity:1;transform:scale(1.14);outline:.8cqh solid #ffd23f}#telRoot .pl-th{width:100%;aspect-ratio:1.6;border-radius:1.2cqw;overflow:hidden;line-height:0}#telRoot .pl-th svg{width:100%;height:100%}#telRoot .pl-gc b{font:900 clamp(14px,1.8cqw,32px) ' + Mf + ';text-align:center;padding-bottom:.6cqh}',
    '#telRoot .pl-res{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:2cqh}#telRoot .pl-res h2{font:900 clamp(26px,3.8cqw,70px) ' + Mf + ';text-align:center;position:relative;z-index:3;flex:none;margin:0}#telRoot .pl-cols{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:center;gap:2.6cqw;padding-top:4cqh}#telRoot .pl-col{display:flex;flex-direction:column;align-items:center;gap:.6cqh}#telRoot .pl-col b{font:900 clamp(16px,2.2cqw,40px) ' + Mf + '}#telRoot .pl-pod{width:13cqw;border-radius:2cqw 2cqw .6cqw .6cqw;background:rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;justify-content:center;font:900 clamp(20px,3.4cqw,60px) ' + Mf + ';color:#ffd23f;animation:plUp .6s ease-out}#telRoot .pl-pod small{font:800 clamp(12px,1.6cqw,28px) ' + Mf + ';color:#c4d0ff}#telRoot .pl-pod.p0{background:#ffd23f;color:#14204d}#telRoot .pl-pod.p0 small{color:#5a4a00}@keyframes plUp{from{transform:scaleY(.2);transform-origin:bottom}to{transform:scaleY(1)}}',
    '#telRoot .pl-cats{display:flex;flex-wrap:wrap;gap:1cqw;justify-content:center;max-width:90cqw;flex:none}#telRoot .pl-cat{border:0;border-radius:99px;padding:1.2cqh 2cqw;font:900 clamp(15px,1.9cqw,34px) Montserrat,Inter,sans-serif;background:rgba(255,255,255,.14);color:#fff;cursor:pointer;box-shadow:0 .5cqh 0 rgba(0,0,0,.25)}#telRoot .pl-cat i{font-style:normal;opacity:.7;font-size:.8em}#telRoot .pl-cat.on{background:var(--c,#ffd23f);color:#fff}#telRoot .pl-cats>.pl-cat.on:first-child[data-t=pl-cat]{background:#ffd23f;color:#14204d}#telRoot .pl-diffs .pl-cat{padding:1.2cqh 2.6cqw}#telRoot .pl-crown{height:7cqh;margin-bottom:-1.6cqh}#telRoot .pl-rest{display:flex;gap:1cqw;flex-wrap:wrap;justify-content:center;flex:none}#telRoot .pl-rest .st-row{width:auto}'
  ].join('');
  var st = document.createElement('style'); st.id = 'platCss'; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  root.SALLE_PLAT = { owns: function (ph) { return !!PHASES[ph]; }, render: render, tick: tick, primary: primary, click: click, onMsg: onMsg, msg: msg, mini: mini, gameEnd: gameEnd, cfg: shortCfg, _start: start };
})(typeof window !== 'undefined' ? window : this);
