// Les jeux de la Salle de jeux. Chacun est enregistré avec SALLE.register(numéro, définition).
// Une définition contient : opts (réglages), init, press (appui d'un buzzer), tick (minuteries), act (boutons de l'admin),
// admin (ce que voit l'admin), view (ce qui part vers l'écran, sans les réponses), screen (dessin de l'écran), rank (classement).
(function (root) {
  'use strict';
  if (!root.SALLE) return;
  var U = SALLE.u, esc = U.esc, btn = U.btn, now = U.now;
  var D = function () { return U.data(); };
  var M = root.SALLE_FILTRE;
  var pickL = function (num, list, cfg, need) { return M ? M.pick(num, list, cfg, need) : (list || []); };
  var metaOpts = function (num) { return M ? M.opts(num) : []; };

  var NIV = ['6e', '5e', '4e', '3e'];
  var optNiv = { k: 'niv', lab: 'Niveau scolaire (matières d\'école)', choices: NIV, def: '5e' };
  // Sujet : mélange tout public (musique, cinéma, sport…), un sujet précis, ou une matière d'école (qui suit le niveau choisi).
  var topics = (root.SALLE_BANK ? root.SALLE_BANK.topics() : []);
  var optMat = {
    k: 'mat', lab: 'Sujet', def: 'pub:*',
    choices: [{ v: 'pub:*', l: 'Mélange tout public' }, { v: 'all:*', l: 'Tout mélanger' }, { v: 'ecole:*', l: 'Matières d\'école' }]
      .concat(topics.map(function (t) { return { v: 'pub:' + t.id, l: t.label }; }))
      .concat(U.MATS.map(function (m) { return { v: m, l: m + ' (école)' }; })),
    help: 'Le niveau (6e à 3e) ne compte que pour les matières d\'école. Les sujets tout public sont gradués de facile (enfants) à difficile (adultes).'
  };
  var optDiff = { k: 'diff', lab: 'Difficulté', choices: ['Facile', 'Moyen', 'Difficile', 'Progressif', 'Mélangé'], def: 'Facile', help: 'Progressif : 40 % de questions faciles, puis 40 % moyennes, puis 20 % difficiles. Les points montent avec la difficulté (×1, ×2, ×3).' };
  SALLE.qopts = { mat: optMat, niv: optNiv, diff: optDiff, setCls: setCls };
  // ---- difficulté progressive : classe de la question en cours (1 facile, 2 moyen, 3 difficile) et multiplicateur de points ----
  function setCls(S, c) { S.pc = c || 0; S.pm = c ? U.pmul(c) : 1; }
  // liste d'éléments : tirage rangé du plus facile au plus difficile en mode progressif, sinon tirage habituel
  function drawItems(S, num, list, n, idOf) {
    if (U.isProg(S.cfg)) { var r = U.drawProg(num, list, n, idOf); S.pcls = r.cls; return r.items; }
    S.pcls = null; return U.drawN(num, list, n, idOf);
  }
  function itemCls(S) { setCls(S, S.pcls ? S.pcls[S.i] : 0); }
  var pl = function (n) { return n + ' point' + (n > 1 ? 's' : ''); };

  // ---- éléments communs --------------------------------------------------------------------------------
  function judge(S, okLab, koLab) {
    return '<div class="sl-judge">' + btn(okLab || '✔ Bonne réponse', 'g:ok', 'ok') + btn(koLab || '✘ Mauvaise réponse', 'g:ko', 'ko') + '</div>';
  }
  function qBlock(q, showAns) {
    return '<div class="sl-q">' + esc(q.q) + '</div>' + (showAns ? '<div class="sl-ans"><b>Réponse :</b> ' + esc(q.a) + (q.h ? '<br><span class="mut small">Indice : ' + esc(q.h) + '</span>' : '') + (q.x ? '<br><span class="mut small">' + esc(q.x) + '</span>' : '') + '</div>' : '');
  }
  function podium(order, teams) {
    if (window.FIN && window.SALLE && SALLE.x && SALLE.x.podium) return SALLE.x.podium(order, teams);
    // order = liste de bz du 1er au dernier ; teams = vue des équipes
    var by = {};
    teams.forEach(function (t) { by[t.bz] = t; });
    var cols = ['#ffd23f', '#cfd6e6', '#d9965b'], h = ['30vh', '22vh', '16vh'], seq = [1, 0, 2];
    var h2 = '<div class="sl-podium">';
    seq.forEach(function (i) {
      var bz = order[i];
      if (bz == null) return;
      var c = U.BZC[bz];
      h2 += '<div class="p" style="--tc:' + c.hex + '"><div class="pn" style="color:' + c.hex + '">' + esc((by[bz] || {}).n || '') + '</div><div class="b" style="height:' + h[i] + ';background:' + cols[i] + ';color:#0b1020">' + (i + 1) + '</div></div>';
    });
    return h2 + '</div>';
  }
  function others(order, teams, from) {
    if (window.FIN) return '';
    var by = {};
    teams.forEach(function (t) { by[t.bz] = t; });
    return order.slice(from).map(function (bz, i) { return '<div class="sl-bs">' + (from + i + 1) + 'ᵉ · ' + esc((by[bz] || {}).n || '') + '</div>'; }).join('');
  }
  function endScreen(v, order) {
    if (window.FIN && window.SALLE && SALLE.x && SALLE.x.endScreen) return SALLE.x.endScreen(v, order);
    return '<div class="sl-ba">Fin de la partie</div>' + podium(order, v.teams) + others(order, v.teams, 3);
  }
  function rankBy(S, order) {
    return order.map(function (bz) { return U.teamBz(bz); }).filter(Boolean);
  }
  function scoreRank(S) {
    return S.teams.slice().sort(function (a, b) { return (b.sc || 0) - (a.sc || 0); });
  }

  // =====================================================================================================
  // 8. COURSE AU PODIUM : manches, élimination, duel final
  // =====================================================================================================
  var QZ = {
    ask: function (S, secs, keepLock) {
      if (!keepLock) S.lock = {};
      S.buzz = null; S.ph = 'ask';
      S.tm = { t0: now(), end: now() + secs * 1000 };
      U.hub.open();
    },
    // combien de questions la partie va durer, à peu près (pour répartir la difficulté)
    est: function (S) { var n = S.teams.length; return (n > 2 ? (n - 2) * (+S.cfg.qm || 4) : 0) + 5; },
    next: function (S) {
      var c = U.isProg(S.cfg) ? U.progCls(S.qtot || 0, QZ.est(S)) : 0;
      S.qtot = (S.qtot || 0) + 1;
      var q = U.drawQ(S.cfg, S.used, c);
      setCls(S, c); if (S.duel) S.pm = 1;
      S.q = q || { q: 'Plus de question disponible avec ces réglages : élargis la matière ou la difficulté.', a: '—', h: '', x: '', mat: '' };
      QZ.ask(S, +S.cfg.sec || 20);
    },
    elig: function (S, t) { return !t.out && !U.locked(t) && (!S.sd || S.sd.indexOf(t.bz) >= 0); },
    anyElig: function (S) { return S.teams.some(function (t) { return QZ.elig(S, t); }); }
  };

  SALLE.register(8, {
    title: 'Course au podium', min: 2, max: 5, noScore: true,
    capacity: function (c) { return SALLE.u.capacityQ(8, c, (+c.sec || 20) + 25); },
    opts: [optNiv, optMat, optDiff,
      { k: 'qm', lab: 'Questions par manche', choices: ['3', '4', '5'], def: '4' },
      { k: 'sec', lab: 'Temps pour buzzer', choices: [{ v: '15', l: '15 s' }, { v: '20', l: '20 s' }, { v: '30', l: '30 s' }], def: '20' }],
    init: function (S) {
      S.used = {}; S.ord = []; S.rd = 1; S.qn = 0; S.sd = null; S.duelTo = +S.cfg.duelTo || 3;
      S.duel = S.teams.length <= 2;
      QZ.next(S);
    },
    sub: function (S) {
      if (S.ph === 'end') return 'Podium';
      if (S.duel) return 'Duel final · premier à ' + S.duelTo;
      if (S.sd) return 'Mort subite';
      return 'Manche ' + S.rd + ' · question ' + Math.min(S.qn + 1, +S.cfg.qm) + '/' + S.cfg.qm;
    },
    press: function (S, t) {
      if (S.ph !== 'ask' || S.buzz || !QZ.elig(S, t)) return false;
      U.grab(t); S.ph = 'ans'; S.tm = { t0: now(), ans: now() + 15000 };
      return true;
    },
    unbuzz: function (S) { QZ.ask(S, +S.cfg.sec || 20, true); },
    tick: function (S, n) {
      if (S.ph === 'ask' && n >= S.tm.end) { S.ph = 'rev'; S.winner = null; U.fx('ding'); return true; }
      return false;
    },
    act: function (S, a) {
      var g = SALLE._games[8], t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) {
        if (S.sd) S.sd = S.sd.filter(function (x) { return x !== t.bz; });
        else U.add(t, S.duel ? 1 : (S.pm || 1));
        S.ph = 'rev'; U.fx('good');
        if (S.duel && t.sc >= S.duelTo) { g.finish(S, t); }
        return true;
      }
      if (a === 'ko' && S.ph === 'ans' && t) {
        S.lock[t.bz] = 1; S.buzz = null; U.fx('bad');
        if (QZ.anyElig(S)) QZ.ask(S, +S.cfg.sec || 20, true); else S.ph = 'rev';
        return true;
      }
      if (a === 'skip' && (S.ph === 'ask' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; return true; }
      if (a === 'next' && S.ph === 'rev') { g.advance(S); return true; }
      if (a === 'cont' && S.ph === 'elim') { QZ.next(S); return true; }
      return false;
    },
    advance: function (S) {
      S.buzz = null;
      if (S.duel) return QZ.next(S);
      if (S.sd) {
        if (S.sd.length === 1) return SALLE._games[8].eliminate(S, S.sd[0]);
        return QZ.next(S);
      }
      S.qn++;
      if (S.qn >= +S.cfg.qm) return SALLE._games[8].endManche(S);
      QZ.next(S);
    },
    endManche: function (S) {
      var al = U.alive(), min = Math.min.apply(null, al.map(function (t) { return t.sc || 0; }));
      var tied = al.filter(function (t) { return (t.sc || 0) === min; });
      if (tied.length > 1) { S.sd = tied.map(function (t) { return t.bz; }); return QZ.next(S); }
      SALLE._games[8].eliminate(S, tied[0].bz);
    },
    eliminate: function (S, bz) {
      var t = U.teamBz(bz);
      t.out = 1; S.ord.push(bz); S.sd = null; S.elim = bz; S.buzz = null; U.fx('boom');
      S.teams.forEach(function (x) { x.sc = 0; });
      if (U.alive().length <= 2) S.duel = true; else { S.rd++; S.qn = 0; }
      S.ph = 'elim'; S.tm = {};
      U.hub.close();
    },
    finish: function (S, w) {
      S.win = w.bz; S.ph = 'end'; U.fx('win'); U.hub.close();
    },
    rank: function (S) {
      var al = U.alive(), win = S.win != null ? U.teamBz(S.win) : null;
      var order = [];
      if (win) order.push(win.bz);
      al.forEach(function (t) { if (order.indexOf(t.bz) < 0) order.push(t.bz); });
      S.ord.slice().reverse().forEach(function (bz) { if (order.indexOf(bz) < 0) order.push(bz); });
      return rankBy(S, order);
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'elim') {
        var e = U.teamBz(S.elim);
        return { now: '<b>' + esc(e.name) + ' est éliminée.</b><br>' + (S.duel ? 'Il reste deux équipes : place au duel final.' : 'Nouvelle manche avec les équipes restantes.'), main: R.main('Continuer', 'lancer la manche suivante', 'g:cont') };
      }
      var q = '« ' + esc(S.q.q) + ' »', ans = R.ans('', '<b>' + esc(S.q.a) + '</b>' + (S.q.h ? '<br><span class="mut small">Indice : ' + esc(S.q.h) + '</span>' : '') + (S.q.x ? '<br><span class="mut small">' + esc(S.q.x) + '</span>' : ''));
      if (S.ph === 'ask') return { now: q + '<br><b>Les buzzers sont ouverts</b> · encore <b data-cd="' + S.tm.end + '"></b> s', tiles: true, ans: ans, second: R.sec('Passer la question', 'g:skip') };
      if (S.ph === 'ans') return { now: q + '<br><b>Une équipe répond</b>', judge: R.judge('✔ Juste', '✘ Faux'), ans: ans, second: R.sec('Passer la question', 'g:skip') };
      return { now: q + '<br><b>La réponse est affichée.</b>', main: R.main('Question suivante', '', 'g:next'), ans: ans };
    },
    view: function (S) {
      return { ph: S.ph, q: S.q && S.q.q, a: (S.ph === 'rev') && S.q ? S.q.a : null, mat: S.q && S.q.mat, tm: S.tm, sd: S.sd, elim: S.elim, order: S.ph === 'end' ? SALLE._games[8].rank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      if (s.ph === 'elim') {
        var c = U.BZC[s.elim];
        return '<div class="sl-bs">Éliminé</div><div class="sl-big" style="color:' + c.hex + '">' + esc(c.name.toUpperCase()) + '</div>';
      }
      var h = (s.mat ? '<div class="sl-bs">' + esc(s.mat) + '</div>' : '') + '<div class="sl-bq">' + esc(s.q) + '</div>';
      if (s.ph === 'ask') h += U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') h += '<div class="sl-bs">Réponse en cours…</div>';
      if (s.ph === 'rev') h += '<div class="sl-ba">' + esc(s.a) + '</div>';
      if (s.sd) h += '<div class="sl-bs">Mort subite : ' + s.sd.map(function (b) { return U.BZC[b].name; }).join(', ') + '</div>';
      return h;
    }
  });

  // =====================================================================================================
  // 26. JEUX ÉCLAIR : une question toutes les quelques secondes
  // =====================================================================================================
  SALLE.register(26, {
    title: 'Jeux éclair', min: 2, max: 5,
    capacity: function (c) { return SALLE.u.capacityQ(26, c, 2 * (+c.sec || 8) + 4); },
    opts: [optMat,
      optNiv, optDiff,
      { k: 'n', lab: 'Nombre de questions', choices: ['8', '12', '16'], def: '12' },
      { k: 'sec', lab: 'Temps pour buzzer et pour répondre', choices: [{ v: '5', l: '5 s' }, { v: '8', l: '8 s' }, { v: '12', l: '12 s' }], def: '8' }],
    init: function (S) { S.used = {}; S.qn = 0; SALLE._games[26].nextQ(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Question ' + Math.min(S.qn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    nextQ: function (S) {
      var c = U.isProg(S.cfg) ? U.progCls(S.qn, +S.cfg.n || 12) : 0;
      S.q = U.drawQ(S.cfg, S.used, c) || { q: 'Plus de question avec ces réglages.', a: '—', h: '', x: '' };
      setCls(S, c);
      QZ.ask(S, +S.cfg.sec || 8);
    },
    press: function (S, t) {
      if (S.ph !== 'ask' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.ph = 'ans'; S.tm = { t0: now(), ans: now() + (+S.cfg.sec || 8) * 1000 };
      return true;
    },
    unbuzz: function (S) { QZ.ask(S, +S.cfg.sec || 8, true); },
    tick: function (S, n) {
      var g = SALLE._games[26];
      if (S.ph === 'ask' && n >= S.tm.end) { S.ph = 'rev'; S.tm = { auto: n + 4000 }; U.fx('ding'); return true; }
      if (S.ph === 'ans' && n >= S.tm.ans) { return g.act(S, 'ko'); }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) { return g.act(S, 'next'); }
      return false;
    },
    act: function (S, a) {
      var t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, S.pm || 1); S.ph = 'rev'; S.tm = { auto: now() + 3500 }; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        U.add(t, -(S.pm || 1)); S.lock[t.bz] = 1; S.buzz = null; U.fx('bad');
        if (S.teams.some(function (x) { return !U.locked(x); })) QZ.ask(S, +S.cfg.sec || 8, true); else { S.ph = 'rev'; S.tm = { auto: now() + 3500 }; }
        return true;
      }
      if (a === 'skip' && (S.ph === 'ask' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 3500 }; return true; }
      if (a === 'next' && S.ph === 'rev') {
        S.buzz = null; S.qn++;
        if (S.qn >= +S.cfg.n) { S.ph = 'end'; U.fx('win'); U.hub.close(); } else SALLE._games[26].nextQ(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      var q = '« ' + esc(S.q.q) + ' »', ans = R.ans('', '<b>' + esc(S.q.a) + '</b>' + (S.q.h ? '<br><span class="mut small">Indice : ' + esc(S.q.h) + '</span>' : ''));
      if (S.ph === 'ask') return { now: q + '<br><b>Les buzzers sont ouverts</b> · encore <b data-cd="' + S.tm.end + '"></b> s', tiles: true, ans: ans, second: R.sec('Passer la question', 'g:skip') };
      if (S.ph === 'ans') return { now: q + '<br><b>Une équipe répond</b>', judge: R.judge('✔ Juste', '✘ Faux (−' + (S.pm || 1) + ')'), ans: ans, second: R.sec('Passer la question', 'g:skip') };
      return { now: q + '<br><b>La réponse est affichée.</b>', main: R.main('Question suivante', 'sinon elle part toute seule dans quelques secondes', 'g:next'), ans: ans };
    },
    view: function (S) {
      return { ph: S.ph, q: S.q.q, a: S.ph === 'rev' ? S.q.a : null, tm: S.tm, order: S.ph === 'end' ? scoreRank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var h = '<div class="sl-bq">' + esc(s.q) + '</div>';
      if (s.ph === 'ask') h += U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') h += U.timerBar(s.tm.t0, s.tm.ans);
      if (s.ph === 'rev') h += '<div class="sl-ba">' + esc(s.a) + '</div>';
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });

  // =====================================================================================================
  // 2. INDICES QUI TOMBENT
  // =====================================================================================================
  SALLE.register(2, {
    title: 'Indices qui tombent', min: 2, max: 5,
    capacity: function (c) { return U.capacityList(2, pickL(2, D().indices, c, 1), function (x) { return x.r; }, (+c.gap || 9) * 4 + 25); },
    opts: metaOpts(2).concat([{ k: 'nb', lab: 'Nombre d\'énigmes', choices: ['6', '8', '10'], def: '8' },
      { k: 'gap', lab: 'Un nouvel indice toutes les', choices: [{ v: '6', l: '6 s' }, { v: '9', l: '9 s' }, { v: '14', l: '14 s' }, { v: '0', l: 'À la main' }], def: '9' }]),
    init: function (S) {
      S.items = drawItems(S, 2, pickL(2, D().indices, S.cfg, +S.cfg.nb || 8), +S.cfg.nb || 8, function (x) { return x.r; }); S.i = 0; SALLE._games[2].start(S);
    },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Énigme ' + (S.i + 1) + '/' + S.items.length; },
    start: function (S) {
      U.seenMark(S.items[S.i].r); itemCls(S);
      S.k = 1; S.lock = {}; S.buzz = null; S.ph = 'run'; S.rem = 0;
      S.tm = { t0: now(), next: +S.cfg.gap ? now() + S.cfg.gap * 1000 : 0 };
      U.hub.open();
    },
    pts: function (S) { return (6 - S.k) * (S.pm || 1); },
    press: function (S, t) {
      if (S.ph !== 'run' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.rem = S.tm.next ? Math.max(0, S.tm.next - now()) : 0; S.ph = 'ans';
      return true;
    },
    clue: function (S) {
      if (S.k < 5) { S.k++; S.lock = {}; S.tm = { t0: now(), next: +S.cfg.gap ? now() + S.cfg.gap * 1000 : 0 }; U.fx('tick'); U.hub.open(); }
      else { S.ph = 'rev'; S.buzz = null; U.fx('bad'); }
    },
    unbuzz: function (S) { S.buzz = null; S.ph = 'run'; if (+S.cfg.gap) S.tm.next = now() + Math.max(S.rem, 3000); U.hub.open(); },
    tick: function (S, n) {
      if (S.ph === 'run' && S.tm.next && n >= S.tm.next) { SALLE._games[2].clue(S); return true; }
      return false;
    },
    act: function (S, a) {
      var g = SALLE._games[2], t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, g.pts(S)); S.ph = 'rev'; S.win = t.bz; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        S.lock[t.bz] = 1; S.buzz = null; S.ph = 'run'; U.fx('bad');
        if (+S.cfg.gap) S.tm.next = now() + Math.max(S.rem, 3000);
        if (S.teams.every(function (x) { return U.locked(x); })) g.clue(S); else U.hub.open();
        return true;
      }
      if (a === 'clue' && S.ph === 'run') { g.clue(S); return true; }
      if (a === 'reveal' && (S.ph === 'run' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; return true; }
      if (a === 'next' && S.ph === 'rev') {
        S.i++; S.win = null;
        if (S.i >= S.items.length) { S.ph = 'end'; U.fx('win'); U.hub.close(); } else g.start(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, it = S.items[S.i], g = SALLE._games[2], p = g.pts(S);
      var ans = R.ans('', '<b>' + esc(it.r) + '</b> <span class="mut small">(' + esc(it.cat) + ')</span>');
      var head = '<b>Indice ' + S.k + ' sur 5</b> affiché · une bonne réponse vaut <b>' + pl(p) + '</b>';
      if (S.ph === 'run') {
        var mn = S.k < 5 ? R.main('Montrer l\'indice suivant', 'l\'indice ' + (S.k + 1) + ' vaudra ' + pl((5 - S.k) * (S.pm || 1)), 'g:clue') : R.main('Donner la réponse', 'c\'était le dernier indice', 'g:reveal');
        return { now: head, main: mn, tiles: true, ans: ans, second: S.k < 5 ? R.sec('Donner la réponse à tous', 'g:reveal') : '' };
      }
      if (S.ph === 'ans') return { now: head + '<br><b>Une équipe répond</b>', judge: R.judge('✔ Juste +' + p, '✘ Faux'), ans: ans, second: R.sec('Donner la réponse à tous', 'g:reveal') };
      return { now: '<b>La réponse est affichée.</b>', main: R.main('Énigme suivante', '', 'g:next'), ans: ans };
    },
    view: function (S) {
      var it = S.items[S.i] || { c: [], r: '', cat: '' };
      return { ph: S.ph, k: S.k, c: it.c.slice(0, S.k), cat: it.cat, r: S.ph === 'rev' ? it.r : null, win: S.win, tm: S.tm, order: S.ph === 'end' ? scoreRank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var dm = s.dm || 1, h = '<div class="sl-bs">' + esc(s.cat) + ' · indice ' + s.k + '/5 · vaut ' + (6 - s.k) * dm + ' pt' + ((6 - s.k) * dm > 1 ? 's' : '') + '</div><div class="sl-clues">';
      for (var i = 0; i < 5; i++) {
        var pl = (5 - i) * dm + ((5 - i) * dm === 1 ? ' pt' : ' pts');
        h += i < s.k ? '<div class="c"><i>' + pl + '</i><span>' + esc(s.c[i]) + '</span></div>' : '<div class="c no"><i>' + pl + '</i><span>Indice ' + (i + 1) + '…</span></div>';
      }
      h += '</div>';
      if (s.r) h += '<div class="sl-ba">' + esc(s.r) + '</div>';
      else if (s.ph === 'run' && s.tm.next) h += U.timerBar(s.tm.t0, s.tm.next);
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });

  // =====================================================================================================
  // 5. MOT MYSTÈRE
  // =====================================================================================================
  SALLE.register(5, {
    title: 'Mot mystère', min: 2, max: 5,
    capacity: function (c) { return U.capacityList(5, pickL(5, D().mots, c, 1), function (x) { return x[1]; }, (+c.gap || 5) * 6 + 12); },
    opts: metaOpts(5).concat([{ k: 'nb', lab: 'Nombre de mots', choices: ['6', '8', '10'], def: '8' },
      { k: 'gap', lab: 'Une nouvelle lettre toutes les', choices: [{ v: '3', l: '3 s' }, { v: '5', l: '5 s' }, { v: '8', l: '8 s' }], def: '5' }]),
    init: function (S) { S.words = drawItems(S, 5, pickL(5, D().mots, S.cfg, +S.cfg.nb || 8), +S.cfg.nb || 8, function (x) { return x[1]; }); S.i = 0; SALLE._games[5].start(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Mot ' + (S.i + 1) + '/' + S.words.length; },
    hidden: function (S) { return S.show.filter(function (x) { return !x; }).length; },
    start: function (S) {
      var w = S.words[S.i][1]; U.seenMark(w); itemCls(S);
      S.letters = w.split(''); S.show = S.letters.map(function () { return false; });
      S.ord = U.shuffle(S.letters.map(function (_, i) { return i; }));
      S.lock = {}; S.buzz = null; S.ph = 'run'; S.rem = 0; S.pts = 0;
      SALLE._games[5].reveal(S);
    },
    reveal: function (S) {
      var i = S.ord.shift();
      if (i != null) S.show[i] = true;
      S.lock = {}; S.tm = { t0: now(), next: now() + S.cfg.gap * 1000 };
      U.fx('tick'); U.hub.open();
    },
    press: function (S, t) {
      if (S.ph !== 'run' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.pts = Math.max(1, SALLE._games[5].hidden(S)) * (S.pm || 1); S.rem = Math.max(0, S.tm.next - now()); S.ph = 'ans';
      return true;
    },
    unbuzz: function (S) { S.buzz = null; S.ph = 'run'; S.tm.next = now() + Math.max(S.rem, 2000); U.hub.open(); },
    tick: function (S, n) {
      if (S.ph === 'run' && n >= S.tm.next) {
        if (S.ord.length) { SALLE._games[5].reveal(S); if (!S.ord.length) { S.ph = 'rev'; U.fx('bad'); } }
        else { S.ph = 'rev'; U.fx('bad'); }
        return true;
      }
      return false;
    },
    act: function (S, a) {
      var g = SALLE._games[5], t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, S.pts); S.show = S.show.map(function () { return true; }); S.ph = 'rev'; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        S.lock[t.bz] = 1; S.buzz = null; S.ph = 'run'; U.fx('bad'); S.tm.next = now() + Math.max(S.rem, 2000);
        if (S.teams.every(function (x) { return U.locked(x); })) { if (S.ord.length) { g.reveal(S); if (!S.ord.length) { S.ph = 'rev'; U.fx('bad'); } } else S.ph = 'rev'; } else U.hub.open();
        return true;
      }
      if (a === 'reveal' && (S.ph === 'run' || S.ph === 'ans')) { S.buzz = null; S.show = S.show.map(function () { return true; }); S.ph = 'rev'; return true; }
      if (a === 'next' && S.ph === 'rev') {
        S.i++;
        if (S.i >= S.words.length) { S.ph = 'end'; U.fx('win'); U.hub.close(); } else g.start(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, w = S.words[S.i], hid = SALLE._games[5].hidden(S);
      var ans = R.ans('', '<b>' + esc(w[1]) + '</b> <span class="mut small">(' + esc(w[0]) + ')</span>');
      if (S.ph === 'run') return { now: '<b>' + hid + ' lettre' + (hid > 1 ? 's' : '') + ' cachée' + (hid > 1 ? 's' : '') + '</b> · une bonne réponse vaut <b>' + pl(Math.max(1, hid) * (S.pm || 1)) + '</b><br>Une nouvelle lettre apparaît toute seule.', tiles: true, ans: ans, second: R.sec('Donner le mot à tous', 'g:reveal') };
      if (S.ph === 'ans') return { now: '<b>Une équipe répond</b> · elle marque <b>' + pl(S.pts) + '</b> si elle a juste', judge: R.judge('✔ Juste +' + S.pts, '✘ Faux'), ans: ans, second: R.sec('Donner le mot à tous', 'g:reveal') };
      return { now: '<b>Le mot est affiché.</b>', main: R.main('Mot suivant', '', 'g:next'), ans: ans };
    },
    view: function (S) {
      return { ph: S.ph, th: S.words[S.i] && S.words[S.i][0], letters: S.letters ? S.letters.map(function (l, i) { return S.show[i] ? l : ''; }) : [], hid: S.show ? SALLE._games[5].hidden(S) : 0, tm: S.tm, order: S.ph === 'end' ? scoreRank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var h = '<div class="sl-bs">Thème : ' + esc(s.th) + ' · ' + s.hid + ' lettre' + (s.hid > 1 ? 's' : '') + ' cachée' + (s.hid > 1 ? 's' : '') + '</div><div class="sl-letters">';
      s.letters.forEach(function (l) { h += '<b class="' + (l ? 'on' : '') + '">' + esc(l || '') + '</b>'; });
      h += '</div>';
      if (s.ph === 'run') h += U.timerBar(s.tm.t0, s.tm.next);
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });

  // =====================================================================================================
  // 7. ESTIMATION
  // =====================================================================================================
  var fmtN = function (n) { return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 3 }); };
  // Règle graduée : un point par équipe, un trait pour la bonne réponse (thème « mètre »)
  function ruler(s) {
    var vals = (s.res || []).map(function (r) { return +r.g; }).concat([+s.a]);
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), sp = hi - lo || Math.abs(hi) || 1;
    lo -= sp * 0.08; hi += sp * 0.08;
    var pos = function (x) { return ((x - lo) / (hi - lo) * 100).toFixed(2); };
    var h = '<div class="sl-rule"><i class="ans" style="left:' + pos(+s.a) + '%"><u>' + esc(fmtN(s.a)) + '</u></i>';
    (s.res || []).forEach(function (r) { h += '<b style="left:' + pos(+r.g) + '%;--tc:' + U.BZC[r.bz].hex + '"></b>'; });
    return h + '</div>';
  }
  SALLE.register(7, {
    title: 'Estimation', min: 2, max: 5,
    capacity: function (c) { return U.capacityList(7, pickL(7, D().estim, c, 1), function (x) { return x.q; }, 75); },
    opts: metaOpts(7).concat([{ k: 'nb', lab: 'Nombre de questions', choices: ['5', '8', '10'], def: '8' }]),
    init: function (S) { S.items = drawItems(S, 7, pickL(7, D().estim, S.cfg, +S.cfg.nb || 8), +S.cfg.nb || 8, function (x) { return x.q; }); S.i = 0; SALLE._games[7].start(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Question ' + (S.i + 1) + '/' + S.items.length; },
    start: function (S) {
      U.seenMark(S.items[S.i].q); itemCls(S);
      S.ph = 'ask'; S.guess = {}; S.ordr = []; S.res = null; S.buzz = null;
      S.tm = S.cfg.anim === 'auto' ? { t0: now(), end: now() + 60000 } : null;
      S.teams.forEach(function (t) { t.rdy = 0; });
      U.hub.open();
    },
    press: function (S, t) {
      if (S.ph !== 'ask' || t.rdy) return false;
      t.rdy = 1; S.ordr.push(t.bz); U.hub.open();
      return true;
    },
    input: function (S, key, val) {
      var bz = +key.split(':')[1];
      S.guess[bz] = val === '' ? null : parseFloat(String(val).replace(',', '.'));
    },
    act: function (S, a) {
      var it = S.items[S.i];
      if (a === 'reveal' && S.ph === 'ask') {
        var rows = S.teams.filter(function (t) { return S.guess[t.bz] != null && !isNaN(S.guess[t.bz]); }).map(function (t) {
          return { bz: t.bz, g: S.guess[t.bz], d: Math.abs(S.guess[t.bz] - it.a), o: S.ordr.indexOf(t.bz) < 0 ? 99 : S.ordr.indexOf(t.bz), p: 0 };
        });
        rows.sort(function (x, y) { return x.d - y.d || x.o - y.o; });
        var pm = S.pm || 1;
        if (rows[0]) rows[0].p = 3 * pm;
        if (rows[1] && rows.length >= 3) rows[1].p = pm;
        rows.forEach(function (r) { if (r.d === 0) r.p += pm; U.add(U.teamBz(r.bz), r.p); });
        S.res = rows; S.ph = 'rev'; S.teams.forEach(function (t) { t.rdy = 0; }); U.fx(rows.length ? 'good' : 'ding'); U.hub.close();
        return true;
      }
      if (a === 'next' && S.ph === 'rev') {
        S.i++;
        if (S.i >= S.items.length) { S.ph = 'end'; U.fx('win'); } else SALLE._games[7].start(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, it = S.items[S.i];
      var ans = R.ans('', '<b>' + esc(fmtN(it.a)) + '</b> ' + esc(it.u) + (it.n ? '<br><span class="mut small">' + esc(it.n) + '</span>' : ''));
      if (S.ph === 'ask') {
        var rows = '<div class="rc-lab">Le chiffre de chaque équipe (écris-le ici)</div>' + S.teams.map(function (t) {
          return '<div class="rc-g" style="--tc:' + U.BZC[t.bz].hex + '"><i></i><span>' + esc(t.name) + '<small>' + (t.rdy ? ' · prête' : ' · pas prête') + '</small></span><input type="text" inputmode="decimal" autocomplete="off" data-g="guess:' + t.bz + '" value="' + (S.guess[t.bz] == null ? '' : S.guess[t.bz]) + '" placeholder="Son chiffre"></div>';
        }).join('');
        return { now: '« ' + esc(it.q) + ' »<br><b>Chaque équipe buzze quand elle a son chiffre.</b>', extra: rows, extraFirst: true, main: R.main('Révéler la réponse', 'quand toutes les équipes ont donné leur chiffre', 'g:reveal'), ans: ans };
      }
      return { now: '<b>Résultats à l\'écran</b><ol class="rc-rk">' + (S.res || []).map(function (r) { return '<li>' + U.dot(r.bz) + esc(U.teamBz(r.bz).name) + ' : ' + esc(fmtN(r.g)) + ' <span class="mut">(écart ' + esc(fmtN(r.d)) + ')</span> <b>+' + r.p + '</b></li>'; }).join('') + '</ol>', main: R.main('Question suivante', '', 'g:next'), ans: ans };
    },
    view: function (S) {
      var it = S.items[S.i] || {};
      return { ph: S.ph, q: it.q, u: it.u, tm: S.ph === 'ask' ? S.tm : null, a: S.ph === 'rev' ? it.a : null, res: S.ph === 'rev' ? S.res : null, order: S.ph === 'end' ? scoreRank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st, nm = {};
      v.teams.forEach(function (t) { nm[t.bz] = t.n; });
      if (s.ph === 'end') return endScreen(v, s.order);
      var h = '<div class="sl-bq">' + esc(s.q) + '</div>';
      if (s.ph === 'ask') h += '<div class="sl-bs">Buzze quand tu as ton chiffre' + (s.u ? ' (' + esc(s.u) + ')' : '') + '</div>' + (s.tm ? U.timerBar(s.tm.t0, s.tm.end) : '');
      if (s.ph === 'rev') {
        h += '<div class="sl-ba">' + esc(fmtN(s.a)) + ' ' + esc(s.u) + '</div><div class="sl-res">';
        (s.res || []).forEach(function (r, i) {
          var c = U.BZC[r.bz];
          h += '<div class="r' + (i === 0 ? ' win' : '') + '" style="--tc:' + c.hex + ';--ink2:' + c.ink + '"><b>' + esc(nm[r.bz]) + '</b><span>' + esc(fmtN(r.g)) + '</span><em>écart ' + esc(fmtN(r.d)) + '</em><span>+' + r.p + '</span></div>';
        });
        h += '</div>' + ruler(s);
      }
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });

  // =====================================================================================================
  // 6. ENCHÈRES
  // =====================================================================================================
  SALLE.register(6, {
    title: 'Enchères', min: 2, max: 5,
    capacity: function (c) { return U.capacityList(6, pickL(6, D().encheres, c, 1), function (x) { return x.q; }, 100); },
    opts: metaOpts(6).concat([{ k: 'nb', lab: 'Nombre de manches', choices: ['4', '6', '8'], def: '6' },
      { k: 'proof', lab: 'Temps pour tout citer', choices: [{ v: '30', l: '30 s' }, { v: '45', l: '45 s' }, { v: '60', l: '60 s' }], def: '45' }]),
    init: function (S) { S.items = drawItems(S, 6, pickL(6, D().encheres, S.cfg, +S.cfg.nb || 6), +S.cfg.nb || 6, function (x) { return x.q; }); S.i = 0; SALLE._games[6].start(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Manche ' + (S.i + 1) + '/' + S.items.length; },
    start: function (S) { U.seenMark(S.items[S.i].q); itemCls(S); S.ph = 'bid'; S.bid = 0; S.holder = null; S.cand = null; S.got = 0; S.buzz = null; S.tm = {}; S.res = null; U.hub.open(); },
    press: function (S, t) {
      if (S.ph !== 'bid' || S.buzz || S.holder === t.bz) return false;
      U.grab(t); S.cand = t.bz; S.val = S.bid + 1; S.ph = 'set';
      return true;
    },
    tick: function (S, n) {
      var g = SALLE._games[6];
      if (S.ph === 'bid' && S.holder != null && S.tm.end && n >= S.tm.end) { g.toProof(S); return true; }
      if (S.ph === 'prove' && n >= S.tm.end) { g.fail(S); return true; }
      return false;
    },
    toProof: function (S) { S.ph = 'prove'; S.buzz = null; S.got = 0; S.tm = { t0: now(), end: now() + (+S.cfg.proof || 45) * 1000 }; U.hub.close(); U.fx('ding'); },
    fail: function (S) {
      S.teams.forEach(function (t) { if (t.bz !== S.holder) U.add(t, S.pm || 1); });
      S.res = 'fail'; S.ph = 'rev'; U.fx('bad');
    },
    act: function (S, a, arg) {
      var g = SALLE._games[6];
      if (S.ph === 'set') {
        if (a === 'plus') { S.val++; return true; }
        if (a === 'minus') { S.val = Math.max(S.bid + 1, S.val - 1); return true; }
        if (a === 'valid') {
          S.bid = S.val; S.holder = S.cand; S.cand = null; S.buzz = null; S.ph = 'bid'; S.tm = { t0: now(), end: now() + 12000 }; U.hub.open(); U.fx('ding');
          return true;
        }
        if (a === 'cancel') { S.cand = null; S.buzz = null; S.ph = 'bid'; U.hub.open(); return true; }
      }
      if (S.ph === 'bid') {
        if (a === 'go' && S.holder != null) { g.toProof(S); return true; }
        if (a === 'skip') { S.res = 'none'; S.ph = 'rev'; U.hub.close(); return true; }
      }
      if (S.ph === 'prove') {
        if (a === 'got') { S.got++; if (S.got >= S.bid) { U.add(U.teamBz(S.holder), S.bid * (S.pm || 1)); S.res = 'ok'; S.ph = 'rev'; U.fx('good'); } return true; }
        if (a === 'lost') { S.got = Math.max(0, S.got - 1); return true; }
        if (a === 'fail') { g.fail(S); return true; }
      }
      if (a === 'next' && S.ph === 'rev') {
        S.i++;
        if (S.i >= S.items.length) { S.ph = 'end'; U.fx('win'); } else g.start(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, it = S.items[S.i];
      var ans = R.ans('Quelques réponses valables (que toi seul vois)', esc(it.ex.join(', ')));
      var q = '« ' + esc(it.q) + ' »';
      var hn = S.holder != null ? U.teamBz(S.holder).name : '';
      if (S.ph === 'bid') return { now: q + '<br>Enchère actuelle : <b>' + S.bid + '</b>' + (hn ? ' · ' + esc(hn) : ' · personne pour l\'instant'), main: S.holder != null ? R.main('Plus de surenchère : prouve-le !', esc(hn) + ' doit citer ' + S.bid, 'g:go') : '', tiles: true, tilesLab: 'Une équipe surenchérit ? Touche sa couleur', ans: ans, second: R.sec('Passer cette manche', 'g:skip'), noRearm: true, nobanner: true };
      if (S.ph === 'set') return { now: '<b>' + esc(U.teamBz(S.cand).name) + '</b> surenchérit.<br>Combien annonce-t-elle ?', extra: '<div class="rc-step">' + btn('−', 'g:minus', '') + '<b>' + S.val + '</b>' + btn('+', 'g:plus', '') + '</div>', extraFirst: true, main: R.main('Valider l\'enchère', 'elle s\'engage à en citer ' + S.val, 'g:valid'), second: R.sec('Annuler', 'g:cancel'), noRearm: true, nobanner: true };
      if (S.ph === 'prove') return { now: '<b>' + esc(hn) + '</b> doit citer <b>' + S.bid + '</b> réponses · déjà citées : <b>' + S.got + '</b> · <b data-cd="' + S.tm.end + '"></b> s', main: R.main('+1 cité', S.got + ' sur ' + S.bid, 'g:got'), ans: ans, second: R.sec('Annuler 1 cité', 'g:lost') + R.sec('Raté', 'g:fail', 'bad'), noRearm: true, nobanner: true };
      return { now: '<b>' + (S.res === 'ok' ? 'Gagné : ' + pl(S.bid * (S.pm || 1)) + '.' : S.res === 'fail' ? 'Raté : les autres équipes marquent ' + pl(S.pm || 1) + '.' : 'Manche passée.') + '</b>', main: R.main('Manche suivante', '', 'g:next'), ans: S.res !== 'ok' ? ans : '', noRearm: true, nobanner: true };
    },
    view: function (S) {
      var it = S.items[S.i] || {};
      return { ph: S.ph, lot: S.i + 1, q: it.q, bid: S.bid, holder: S.holder, got: S.got, cand: S.cand, val: S.val, tm: S.tm, res: S.res, ex: S.ph === 'rev' && S.res !== 'ok' ? it.ex : null, order: S.ph === 'end' ? scoreRank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var h = '<div class="sl-bs sl-lot">Lot n° ' + s.lot + '</div><div class="sl-bq">' + esc(s.q) + '</div>';
      var hc = s.holder != null ? U.BZC[s.holder] : null;
      h += '<div class="sl-big"' + (hc ? ' style="color:' + hc.hex + ';--tc:' + hc.hex + '"' : '') + '>' + (s.ph === 'set' ? s.val + ' ?' : s.bid) + '</div>';
      if (s.ph === 'bid') h += '<div class="sl-bs">' + (s.holder != null ? 'Qui ose surenchérir ?' : 'Buzze pour annoncer combien tu peux en citer') + '</div>' + (s.holder != null && s.tm && s.tm.end ? U.timerBar(s.tm.t0, s.tm.end) : '');
      if (s.ph === 'set') h += '<div class="sl-bs">' + esc((v.teams.filter(function (t) { return t.bz === s.cand; })[0] || {}).n || '') + ' annonce un chiffre…' + (v.auto ? ' <br>Chaque appui sur son buzzer ajoute 1, 5 s sans appui = validé' : '') + '</div>';
      if (s.ph === 'prove') {
        if (v.auto) h += '<div class="sl-bs">À chaque réponse citée, l\'équipe appuie sur son buzzer</div>';
        h += '<div class="sl-slots">';
        for (var i = 0; i < s.bid; i++) h += '<i class="' + (i < s.got ? 'on' : '') + '">' + (i < s.got ? '✓' : i + 1) + '</i>';
        h += '</div>' + U.timerBar(s.tm.t0, s.tm.end);
      }
      if (s.ph === 'rev') {
        h += '<div class="sl-ba">' + (s.res === 'ok' ? 'Défi réussi !' : s.res === 'fail' ? 'Raté !' : 'Manche passée') + '</div>';
        if (s.ex) h += '<div class="sl-bs">Par exemple : ' + s.ex.slice(0, 8).map(esc).join(', ') + '</div>';
      }
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });

  // =====================================================================================================
  // 15. PATATE CHAUDE
  // =====================================================================================================
  SALLE.register(15, {
    title: 'Patate chaude', min: 2, max: 5, noScore: true,
    capacity: function (c) { return SALLE.u.capacityQ(15, c, 14); },
    opts: [optMat, optNiv, optDiff,
      { k: 'lives', lab: 'Vies par équipe', choices: ['2', '3', '4'], def: '3' },
      { k: 'fuse', lab: 'Durée de la mèche', choices: [{ v: 's', l: 'Courte (15 à 30 s)' }, { v: 'm', l: 'Moyenne (25 à 45 s)' }, { v: 'l', l: 'Longue (40 à 70 s)' }], def: 'm' }],
    init: function (S) {
      S.cfg.mat = S.cfg.mat || 'Toutes'; S.used = {}; S.ordOut = [];
      S.teams.forEach(function (t) { t.lives = +S.cfg.lives || 3; t.sc = 0; });
      var al = U.alive(); S.holder = U.pick(al).bz;
      SALLE._games[15].fuse(S);
    },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Mèche allumée'; },
    fuse: function (S) {
      var r = { s: [15, 30], m: [25, 45], l: [40, 70] }[S.cfg.fuse] || [25, 45];
      S.tm = { t0: now(), boom: now() + U.rnd(r[0], r[1]) * 1000 };
      SALLE._games[15].q(S);
    },
    // nombre de questions à peu près attendu dans la partie (une mèche dure ~35 s, une question ~14 s)
    est: function (S) {
      var t = S.teams.length, lv = +S.cfg.lives || 3, fz = { s: 22, m: 35, l: 55 }[S.cfg.fuse] || 35;
      return Math.max(8, Math.round(((t - 1) * lv + 0.4 * lv) * fz / 14));
    },
    q: function (S) {
      var c = U.isProg(S.cfg) ? U.progCls(S.qtot || 0, SALLE._games[15].est(S)) : 0;
      S.qtot = (S.qtot || 0) + 1;
      S.q = U.drawQ(S.cfg, S.used, c) || { q: 'Plus de question avec ces réglages.', a: '—', h: '', x: '' };
      setCls(S, c); S.pm = 1;
      S.ph = 'q'; S.buzz = { bz: S.holder, t: now() }; S.lock = {};
      U.hub.open();
    },
    pass: function (S) {
      var al = U.alive().map(function (t) { return t.bz; }), i = al.indexOf(S.holder);
      S.holder = al[(i + 1) % al.length];
      SALLE._games[15].q(S); U.fx('tick');
    },
    press: function (S, t) {
      if (S.ph !== 'pass' || t.bz !== S.holder) return false;
      SALLE._games[15].pass(S);
      return true;
    },
    noBuzzFx: true,
    tick: function (S, n) {
      if ((S.ph === 'q' || S.ph === 'pass') && n >= S.tm.boom) {
        var t = U.teamBz(S.holder);
        t.lives--; if (t.lives <= 0) { t.out = 1; S.ordOut.push(t.bz); }
        S.ph = 'boom'; U.fx('boom'); U.hub.close();
        return true;
      }
      return false;
    },
    act: function (S, a) {
      var g = SALLE._games[15];
      if (a === 'ok' && S.ph === 'q') { S.ph = 'pass'; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'q') { U.fx('bad'); g.q(S); return true; }
      if (a === 'pass' && S.ph === 'pass') { g.pass(S); return true; }
      if (a === 'cont' && S.ph === 'boom') {
        if (U.alive().length <= 1) { S.ph = 'end'; S.buzz = null; U.fx('win'); return true; }
        var al = U.alive().map(function (t) { return t.bz; });
        var nxt = al.filter(function (b) { return b > S.holder; })[0];
        S.holder = nxt != null ? nxt : al[0];
        g.fuse(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, hn = U.teamBz(S.holder).name;
      if (S.ph === 'q') return { now: '<b>La bombe est chez ' + esc(hn) + '</b><br>« ' + esc(S.q.q) + ' »<br><span class="mut small">Juste : elle peut passer la bombe · Faux : nouvelle question</span>', judge: R.judge('✔ Juste', '✘ Faux'), nobanner: true, ans: R.ans('', '<b>' + esc(S.q.a) + '</b>' + (S.q.h ? '<br><span class="mut small">Indice : ' + esc(S.q.h) + '</span>' : '')), noRearm: true };
      if (S.ph === 'pass') return { now: '<b>Juste !</b> ' + esc(hn) + ' doit buzzer pour passer la bombe.', main: R.main('Passer la bombe', 'ou elle appuie sur son buzzer', 'g:pass'), nobanner: true, noRearm: true };
      return { now: '<b>DRING !</b> −1 vie pour ' + esc(hn) + '.', main: R.main('Continuer', '', 'g:cont'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      return { ph: S.ph, q: S.ph === 'q' ? S.q.q : '', holder: S.holder, tm: S.tm, order: S.ph === 'end' ? SALLE._games[15].rank(S).map(function (t) { return t.bz; }) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var hc = U.BZC[s.holder], nm = (v.teams.filter(function (t) { return t.bz === s.holder; })[0] || {}).n || '';
      if (s.ph === 'boom') return '<div class="sl-big">DRING !</div><div class="sl-ba">−1 vie pour ' + esc(nm) + '</div>';
      var h = '<div class="sl-bomb" data-pulse="' + Math.round(s.tm.boom) + '"></div>';
      if (s.ph === 'q') h += '<div class="sl-bs">La bombe est chez ' + esc(nm) + '</div><div class="sl-bq">' + esc(s.q) + '</div>';
      if (s.ph === 'pass') h += '<div class="sl-ba" style="color:' + hc.hex + '">Juste ! Buzze pour passer la bombe</div>';
      return h;
    },
    rank: function (S) {
      var al = U.alive().sort(function (a, b) { return b.lives - a.lives; }).map(function (t) { return t.bz; });
      var order = al.concat(S.ordOut.slice().reverse());
      return rankBy(S, order);
    }
  });


  // =====================================================================================================
  // MODE SANS ADMIN : ce que le pilote automatique doit savoir de chaque jeu
  // judge = qui est jugé, à quelle phase, quelle est la réponse affichée, et quelles actions disent « juste » / « raté »
  // steps = ce qui avance tout seul (par durée ou par condition)  ·  press = appuis particuliers  ·  pad = ce que montre le pad
  // =====================================================================================================
  var all = function (S) { return U.alive().every(function (t) { return t.rdy; }); };
  SALLE.autoDef(8, {
    judge: { ph: 'ans', ok: 'ok', ko: 'ko', say: 14000, ans: function (S) { return S.q.a; } },
    steps: [{ ph: 'rev', ms: 6500, act: 'next' }, { ph: 'elim', ms: 5000, act: 'cont' }],
    pad: function (S) { return S.ph === 'ask' ? '<div class="sl-card"><b>Question en cours</b><p class="mut" style="margin:4px 0 0">La première équipe qui buzze répond à voix haute.</p><p class="mut" style="margin:6px 0 0"><b data-cd="' + S.tm.end + '"></b> s</p></div>' : ''; }
  });
  SALLE.autoDef(26, {
    judge: { ph: 'ans', ok: 'ok', ko: 'ko', say: 10000, ans: function (S) { return S.q.a; } },
    steps: [],
    pad: function (S) { return S.ph === 'ask' ? '<div class="sl-card"><b>Question en cours</b><p class="mut" style="margin:4px 0 0">Buzze vite : une bonne réponse rapporte ' + pl(S.pm || 1) + ', une mauvaise en retire ' + (S.pm || 1) + '.</p></div>' : ''; }
  });
  SALLE.autoDef(2, {
    fix: function (S) { if (!(+S.cfg.gap > 0)) S.cfg.gap = '9'; },
    judge: { ph: 'ans', ok: 'ok', ko: 'ko', say: 12000, ans: function (S) { return S.items[S.i].r; } },
    steps: [{ ph: 'rev', ms: 7000, act: 'next' }],
    pad: function (S) { return S.ph === 'run' ? '<div class="sl-card"><b>Indice ' + S.k + '/5</b><p class="mut" style="margin:4px 0 0">Buzze dès que tu penses savoir : moins il y a d\'indices, plus tu marques.</p></div>' : ''; }
  });
  SALLE.autoDef(5, {
    judge: { ph: 'ans', ok: 'ok', ko: 'ko', say: 12000, ans: function (S) { return S.words[S.i][1]; } },
    steps: [{ ph: 'rev', ms: 6500, act: 'next' }],
    pad: function (S) { return S.ph === 'run' ? '<div class="sl-card"><b>' + SALLE._games[5].hidden(S) + ' lettre(s) cachée(s)</b><p class="mut" style="margin:4px 0 0">Buzze quand tu devines le mot.</p></div>' : ''; }
  });
  SALLE.autoDef(7, {
    steps: [
      { ph: 'ask', cond: function (S, n, el) { return el > 2500 && all(S); }, act: 'reveal' },
      { ph: 'ask', cond: function (S, n) { return S.tm && n >= S.tm.end; }, act: 'reveal' },
      { ph: 'rev', ms: 11000, act: 'next' }
    ],
    pad: function (S) {
      if (S.ph !== 'ask') return '';
      var h = '<div class="sl-card"><b>Écris ton chiffre, puis buzze</b><p class="mut small" style="margin:4px 0 8px">La réponse s\'affiche quand toutes les équipes sont prêtes, ou à la fin du temps.</p>';
      S.teams.forEach(function (t) {
        if (t.out) return;
        h += '<div class="sl-trow">' + U.dot(t.bz) + '<span style="min-width:90px">' + U.esc(t.name) + '</span><span class="mut small">' + (t.rdy ? 'prête' : '…') + '</span><input type="text" inputmode="decimal" autocomplete="off" data-g="guess:' + t.bz + '" value="' + (S.guess[t.bz] == null ? '' : S.guess[t.bz]) + '" placeholder="Son chiffre"></div>';
      });
      return h + '<p class="mut" style="margin:6px 0 0"><b data-cd="' + S.tm.end + '"></b> s</p></div>';
    }
  });
  SALLE.autoDef(6, {
    press: function (S, t, n) {
      if (S.ph === 'set' && t.bz === S.cand) { S.val = Math.min(S.val + 1, 30); S.lp = n; return true; }
      if (S.ph === 'prove' && t.bz === S.holder) { SALLE._games[6].act(S, 'got'); return true; }
      return false;
    },
    steps: [
      { ph: 'set', cond: function (S, n, el) { return n - (S.lp > S.aw.at ? S.lp : S.aw.at) >= 5000; }, act: 'valid' },
      { ph: 'bid', cond: function (S, n, el) { return S.holder == null && el >= 45000; }, act: 'skip' },
      { ph: 'rev', ms: 7000, act: 'next' }
    ],
    pad: function (S) {
      var h = '';
      if (S.ph === 'set') h += '<div class="sl-card"><b>' + U.esc(U.teamBz(S.cand).name) + ' annonce <span style="font-size:1.4em">' + S.val + '</span></b><div class="sl-bar">' + U.btn('−', 'g:minus', 'big') + U.btn('+', 'g:plus', 'big') + U.btn('Valider', 'g:valid', 'pri big') + U.btn('Annuler', 'g:cancel', '') + '</div></div>';
      if (S.ph === 'bid') h += '<div class="sl-card"><b>Enchère : ' + S.bid + '</b><p class="mut" style="margin:4px 0 0">' + (S.holder != null ? 'Une autre équipe peut surenchérir avant la fin du temps.' : 'Buzze pour annoncer combien tu peux en citer.') + '</p></div>';
      if (S.ph === 'prove') h += '<div class="sl-card"><b>À citer : ' + S.bid + ' · cités : ' + S.got + '</b><p class="mut small" style="margin:4px 0 8px">Appuie sur ton buzzer à chaque réponse citée.</p><div class="sl-bar">' + U.btn('+1 cité', 'g:got', 'pri big') + U.btn('−1', 'g:lost', '') + U.btn('Raté', 'g:fail', 'bad') + '</div></div>';
      return h;
    }
  });
  SALLE.autoDef(15, {
    judge: { ph: 'q', ok: 'ok', ko: 'ko', say: 9000, ans: function (S) { return S.q.a; } },
    steps: [{ ph: 'pass', ms: 7000, act: 'pass' }, { ph: 'boom', ms: 4500, act: 'cont' }],
    pad: function (S) { return S.ph === 'pass' ? '<div class="sl-card"><b>Juste !</b> ' + U.esc(U.teamBz(S.holder).name) + ', buzze pour passer la bombe.</div>' : ''; }
  });

  // =====================================================================================================
  // DURÉE : combien de temps prend chaque jeu, pour choisir le nombre de questions qui tient dans le temps voulu.
  // Les temps sont des moyennes d'une vraie partie (lecture, buzz, réponse, jugement, réponse affichée) ;
  // le logiciel les corrige ensuite d'après tes parties précédentes.
  // =====================================================================================================
  var rg_ = function (a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; };
  var gapOf = function (c) { return +c.gap > 0 ? +c.gap : 12; };
  SALLE.timing(8, {
    keys: ['qm', 'duelTo'],
    grid: function (t) { return { qm: t > 2 ? rg_(2, 40) : [4], duelTo: rg_(3, t > 2 ? 30 : 40) }; },
    pen: function (c, t) { return t > 2 ? 12 * Math.abs((+c.qm || 4) / 1.8 - (+c.duelTo || 3)) : 0; },
    est: function (c, t) {
      var q = 21.5 + 0.38 * (+c.sec || 20), qm = +c.qm || 4, d = +c.duelTo || 3;
      return q * ((t - 2) * (qm + 0.6) + 1.8 * d) + 8 * Math.max(0, t - 2) + 15;
    },
    sum: function (c, t) { return (t > 2 ? c.qm + ' questions par manche · ' : '') + 'duel final à ' + c.duelTo + ' points'; }
  });
  SALLE.timing(26, {
    keys: ['n'], grid: function () { return { n: rg_(4, 200) }; },
    est: function (c) { var sec = +c.sec || 8; return (+c.n || 12) * (14 + 0.5 * sec) + 10; },
    sum: function (c) { return c.n + ' questions'; }
  });
  SALLE.timing(2, {
    keys: ['nb'], grid: function () { return { nb: rg_(3, 60) }; },
    est: function (c) { return (+c.nb || 8) * (3.0 * gapOf(c) + 14) + 10; },
    sum: function (c) { return c.nb + ' énigmes'; }
  });
  SALLE.timing(5, {
    keys: ['nb'], grid: function () { return { nb: rg_(3, 60) }; },
    est: function (c) { return (+c.nb || 8) * (3.6 * (+c.gap || 5) + 15.5) + 10; },
    sum: function (c) { return c.nb + ' mots'; }
  });
  SALLE.timing(7, {
    keys: ['nb'], grid: function () { return { nb: rg_(3, 80) }; },
    est: function (c, t) { return (+c.nb || 8) * (33 + 2.8 * t) + 10; },
    sum: function (c) { return c.nb + ' questions'; }
  });
  SALLE.timing(6, {
    keys: ['nb'], grid: function () { return { nb: rg_(2, 50) }; },
    est: function (c) { return (+c.nb || 6) * (27 + 0.72 * (+c.proof || 45)) + 10; },
    sum: function (c) { return c.nb + ' manches'; }
  });
  SALLE.timing(15, {
    keys: ['lives'], grid: function () { return { lives: rg_(1, 12) }; },
    est: function (c, t) {
      var f = { s: 22.5, m: 35, l: 55 }[c.fuse] || 35, lives = +c.lives || 3;
      return 1.25 * ((t - 1) * lives + 0.4 * lives) * (f + 7) + 10;
    },
    sum: function (c) { return c.lives + ' vie' + (+c.lives > 1 ? 's' : '') + ' par équipe'; }
  });

})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
