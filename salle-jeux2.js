// Les jeux ajoutés à la Salle de jeux après les sept premiers. Même contrat que salle-jeux.js :
// SALLE.register(numéro, { opts, init, press, tick, act, admin, view, screen, rank }).
// Lot 1 : jeux de réflexes (14 Top départ, 16 Simon des couleurs, 17 Stop ou encore, 18 Chaise musicale, 19 Roi de la montagne).
(function (root) {
  'use strict';
  if (!root.SALLE) return;
  var U = SALLE.u, esc = U.esc, btn = U.btn, now = U.now;
  var rg_ = function (a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; };

  // ---- éléments communs (podium de fin, classement) --------------------------------------------------
  function scoreRank(S) { return S.teams.slice().sort(function (a, b) { return (b.sc || 0) - (a.sc || 0) || (b.tb || 0) - (a.tb || 0); }); }
  function nameOf(v, bz) { return (v.teams.filter(function (t) { return t.bz === bz; })[0] || {}).n || ''; }
  // fin de partie : photo-finish des mascottes 3D (fin.js) ; l'ancien podium reste en secours
  function finEntries(order, teams) {
    var by = {};
    teams.forEach(function (t) { by[t.bz] = t; });
    var lives = teams.some(function (t) { return t.l != null; });
    return order.map(function (bz) {
      var t = by[bz] || {}, c = U.BZC[bz], mm = t.mm && t.mm[0] && t.mm[0].k;
      return { n: t.n || c.plur, col: c.hex, m: mm || (window.SALLE_MASC ? SALLE_MASC.auto('t' + bz + (t.n || '')) : ''), s: lives ? null : (t.s || 0), tx: lives && t.l != null ? (t.l > 0 ? t.l + ' ♥' : '✕') : '' };
    });
  }
  function finHTML(order, teams, o) {
    var es = finEntries(order, teams);
    if (!es.length) return '';
    var tie = es.length > 1 && es[0].s != null && es[0].s > 0 && es[1].s === es[0].s;
    return '<div class="sl-fin" style="flex:1;min-height:0;width:100%;align-self:stretch">' + FIN.html(es, { key: 'e' + order.join('') + '|' + es.map(function (e) { return e.s; }).join(','), gap: 60, label: o && o.label ? o.label : false, title: tie ? 'Égalité !' : 'Victoire : ' + es[0].n }) + '</div>';
  }
  function podium(order, teams) {
    if (window.FIN) return finHTML(order, teams);
    var by = {};
    teams.forEach(function (t) { by[t.bz] = t; });
    var cols = ['#ffd23f', '#cfd6e6', '#d9965b'], h = ['30vh', '22vh', '16vh'], seq = [1, 0, 2], h2 = '<div class="sl-podium">';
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
  function endScreen(v, order) { if (window.FIN) return finHTML(order, v.teams, { label: 'Fin de la partie' }); return '<div class="sl-ba">Fin de la partie</div>' + podium(order, v.teams) + others(order, v.teams, 3); }
  function orderOf(S, list) { return list.map(function (t) { return t.bz; }); }
  function dot(bz) { return '<span style="color:' + U.BZC[bz].hex + '">●</span> '; }
  function finish(S) { S.ph = 'end'; S.buzz = null; U.fx('win'); U.hub.close(); }
  // classement « dernier éliminé = meilleur » : ceux encore en jeu d'abord, puis les éliminés du plus tardif au plus précoce
  function survivalRank(S) {
    return S.teams.slice().sort(function (a, b) {
      var ra = a.gone ? (a.er || 0) : 1e9, rb = b.gone ? (b.er || 0) : 1e9;
      return rb - ra || (b.sc || 0) - (a.sc || 0);
    });
  }
  function liveTeams(S) { return S.teams.filter(function (t) { return !t.gone; }); }

  // =====================================================================================================
  // 14. TOP DÉPART : portique de feux, le premier qui buzze à l'extinction gagne
  // =====================================================================================================
  var P14 = [3, 2, 1, 0, 0];
  function arm14(S) {
    S.ph = 'wait'; S.lock = {}; S.res = {}; S.fs = []; S.pts = null; S.ord = null; S.buzz = null;
    S.tm = { t0: now(), go: now() + 4300 + U.rnd(300, 2600) };
    U.hub.open();
  }
  function done14(S, n) {
    var ord = S.teams.filter(function (t) { return S.res[t.bz] != null; }).sort(function (a, b) { return S.res[a.bz] - S.res[b.bz]; });
    S.pts = {};
    ord.forEach(function (t, i) { var p = P14[i] || 0; S.pts[t.bz] = p; U.add(t, p); t.tb = (t.tb || 0) + Math.max(0, 3000 - S.res[t.bz]); });
    S.ord = orderOf(S, ord); S.ph = 'rev'; S.tm = { t0: S.tm.t0, go: S.tm.go, auto: n + 7000 }; U.hub.close();
  }
  SALLE.register(14, {
    title: 'Top départ', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de départs', choices: ['5', '8', '10'], def: '8' }],
    init: function (S) { S.rn = 0; arm14(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Départ ' + Math.min(S.rn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    press: function (S, t, n) {
      if (S.ph === 'wait') {
        if (!S.lock[t.bz]) { S.lock[t.bz] = 1; S.fs.push(t.bz); U.add(t, -1); U.fx('bad'); }
        U.hub.open(); return true;
      }
      if (S.ph === 'go') {
        if (!S.lock[t.bz] && S.res[t.bz] == null) S.res[t.bz] = Math.max(1, Math.round(n - S.tm.go));
        U.hub.open(); return true;
      }
      return false;
    },
    tick: function (S, n) {
      if (S.ph === 'wait' && n >= S.tm.go) { S.ph = 'go'; U.fx('go'); return true; }
      if (S.ph === 'go') {
        var pend = S.teams.filter(function (t) { return !S.lock[t.bz] && S.res[t.bz] == null; });
        if (!pend.length || n >= S.tm.go + 3500) { done14(S, n); return true; }
      }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return SALLE._games[14].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (a === 'skip' && S.ph === 'go') { done14(S, now()); return true; }
      if (a === 'next' && S.ph === 'rev') {
        S.rn++;
        if (S.rn >= +S.cfg.n) finish(S); else arm14(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'wait') return { now: '<b>Les feux s\'allument.</b><br>Personne ne buzze avant l\'extinction : sinon faux départ (−1 point).', tiles: true, tilesLab: 'Un faux départ ? Touche sa couleur', nobanner: true, noRearm: true };
      if (S.ph === 'go') return { now: '<b>Feux éteints !</b><br>Touche la couleur de chaque équipe qui buzze.', tiles: true, tilesLab: 'Touche les équipes qui buzzent', nobanner: true, noRearm: true, second: R.sec('Terminer ce départ', 'g:skip') };
      return { now: '<b>Résultats du départ</b>', main: R.main('Départ suivant', 'sinon il part tout seul', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      return { ph: S.ph, tm: { t0: S.tm.t0, go: S.tm.go }, res: S.res, fs: S.fs, pts: S.pts, ord: S.ord, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var lights = '<div class="tp-gantry' + (s.ph === 'wait' ? '' : ' go') + '"' + (s.ph === 'wait' ? ' data-lit="' + Math.round(s.tm.t0) + ',800,5"' : '') + '>' + '<i class="tp-l"></i>'.repeat(5) + '</div>';
      var fs = (s.fs || []).length ? '<div class="sl-ba">Faux départ : ' + s.fs.map(function (b) { return esc(nameOf(v, b)); }).join(', ') + '</div>' : '';
      if (s.ph === 'wait') return lights + '<div class="sl-bs">Ne buzzez pas avant l\'extinction des feux</div>' + fs;
      var rows = function (list) {
        return '<div class="tp-rows">' + list.map(function (b) {
          return '<div class="tp-row">' + dot(b) + '<b>' + esc(nameOf(v, b)) + '</b><i>' + s.res[b] + ' ms</i>' + (s.pts ? '<span class="pt">+' + (s.pts[b] || 0) + '</span>' : '') + '</div>';
        }).join('') + '</div>';
      };
      if (s.ph === 'go') {
        var got = Object.keys(s.res).map(Number).sort(function (a, b) { return s.res[a] - s.res[b]; });
        return lights + '<div class="sl-big">GO !</div>' + rows(got) + fs;
      }
      var none = v.teams.filter(function (t) { return s.res[t.bz] == null; }).map(function (t) { return esc(t.n); });
      return lights + rows(s.ord || []) + (none.length ? '<div class="sl-bs">Pas de buzz : ' + none.join(', ') + '</div>' : '') + fs;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(14, {
    keys: ['n'], grid: function () { return { n: rg_(3, 80) }; },
    est: function (c) { return (+c.n || 8) * 17 + 15; },
    sum: function (c) { return c.n + ' départs'; }
  });

  // =====================================================================================================
  // 16. SIMON DES COULEURS : on reproduit la séquence, qui s'allonge à chaque tour
  // =====================================================================================================
  function round16(S) {
    S.rnd = (S.rnd || 0) + 1;
    S.seq.push(U.pick(S.pads));
    S.turn = liveTeams(S).map(function (t) { return t.bz; }); S.ti = 0;
    show16(S);
  }
  function show16(S) {
    S.cur = S.turn[S.ti]; S.ph = 'show'; S.k = -1; S.lit = false; S.pos = 0; S.buzz = null;
    S.tm = { next: now() + 1400 };
  }
  function after16(S) {
    S.ti++;
    if (S.ti < S.turn.length) { show16(S); return; }
    var left = liveTeams(S);
    if (left.length <= 1 || S.seq.length >= 12) { finish(S); return; }
    round16(S);
  }
  function fail16(S) {
    var t = U.teamBz(S.cur);
    t.gone = 1; t.er = S.rnd; U.fx('bad');
    after16(S);
  }
  SALLE.register(16, {
    title: 'Simon des couleurs', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'len', lab: 'Longueur de départ', choices: [{ v: '2', l: '2 couleurs' }, { v: '3', l: '3 couleurs' }, { v: '4', l: '4 couleurs' }], def: '3' }],
    init: function (S) {
      S.pads = S.teams.map(function (t) { return t.bz; }); S.seq = []; S.rnd = 0;
      for (var i = 0; i < (+S.cfg.len || 3) - 1; i++) S.seq.push(U.pick(S.pads));
      S.teams.forEach(function (t) { t.gone = 0; });
      round16(S);
    },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Séquence de ' + S.seq.length; },
    press: function (S, t) {
      if (S.ph !== 'in') return false;
      if (t.bz === S.seq[S.pos]) {
        S.pos++; U.fx('tick');
        if (S.pos >= S.seq.length) { U.add(U.teamBz(S.cur), S.seq.length); U.fx('good'); after16(S); }
      } else fail16(S);
      U.hub.open();
      return true;
    },
    tick: function (S, n) {
      if (S.ph === 'show' && n >= S.tm.next) {
        if (S.lit) { S.lit = false; S.tm.next = n + 280; if (S.k >= S.seq.length - 1) { S.ph = 'in'; S.pos = 0; S.tm = { t0: n, end: n + 6000 + 1300 * S.seq.length }; U.hub.open(); } }
        else { S.k++; S.lit = true; S.tm.next = n + 620; }
        return true;
      }
      if (S.ph === 'in' && n >= S.tm.end) { fail16(S); return true; }
      return false;
    },
    act: function (S, a) {
      if (a === 'fail' && S.ph === 'in') { fail16(S); return true; }
      if (a === 'replay' && S.ph === 'in') { show16(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, cur = U.teamBz(S.cur);
      if (S.ph === 'show') return { now: '<b>Regardez la séquence</b> (' + S.seq.length + ' couleurs)<br>C\'est à ' + esc(cur.name) + ' de la reproduire.', nobanner: true, noRearm: true };
      return { now: '<b>' + esc(cur.name) + ' reproduit la séquence</b><br>Avec les buzzers, dans l\'ordre : ' + S.pos + '/' + S.seq.length + '.', tiles: true, tilesLab: 'Touche les couleurs dans l\'ordre', nobanner: true, noRearm: true, second: R.sec('Revoir la séquence', 'g:replay') + R.sec('Équipe éliminée', 'g:fail') };
    },
    view: function (S) {
      return { ph: S.ph, cur: S.cur, L: S.seq.length, litbz: S.ph === 'show' && S.lit && S.k >= 0 ? S.seq[S.k] : null, pos: S.pos, tm: S.tm, pads: S.pads, gone: S.teams.filter(function (t) { return t.gone; }).map(function (t) { return t.bz; }), order: S.ph === 'end' ? orderOf(S, survivalRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var pads = '<div class="sm-pads">' + s.pads.map(function (b) { return '<i class="sm-pad' + (s.litbz === b ? ' lit' : '') + '" style="--pc:' + U.BZC[b].hex + '"></i>'; }).join('') + '</div>';
      var dots = '<div class="sm-dots">' + rg_(0, s.L - 1).map(function (i) { return '<i class="' + (s.ph === 'in' && i < s.pos ? 'f' : '') + '"></i>'; }).join('') + '</div>';
      if (s.ph === 'show') return '<div class="sl-bs">À ' + esc(nameOf(v, s.cur)) + ' de jouer · regardez bien</div>' + pads + dots;
      return '<div class="sl-bs">' + esc(nameOf(v, s.cur)) + ' reproduit la séquence</div>' + pads + dots + U.timerBar(s.tm.t0, s.tm.end);
    },
    rank: function (S) { return survivalRank(S); }
  });
  SALLE.timing(16, {
    keys: ['len'], grid: function () { return { len: [2, 3, 4] }; },
    est: function (c, t) { var s = +c.len || 3, tot = 0; for (var L = s; L < s + 5; L++) tot += t * (L * 1.5 + 5); return tot; },
    sum: function (c) { return 'départ à ' + c.len + ' couleurs'; }
  });

  // =====================================================================================================
  // 17. STOP OU ENCORE : la cagnotte monte, on encaisse avant qu'elle n'explose
  // =====================================================================================================
  var RATE17 = 350;
  function ready17(S) {
    S.ph = 'ready'; S.bank = {}; S.exp = 0; S.buzz = null;
    S.tm = { start: now() + 2600 };
  }
  function potAt(S, n) { return Math.max(0, Math.floor((n - S.tm.t0) / RATE17)); }
  function done17(S, n) {
    var boom = n >= S.tm.boom, last = boom ? potAt(S, S.tm.boom) : potAt(S, n);
    Object.keys(S.bank).forEach(function (b) { var t = U.teamBz(+b); U.add(t, S.bank[b]); });
    S.exp = boom ? 1 : 0; S.potEnd = last; S.ph = 'rev'; S.tm = { t0: S.tm.t0, boom: S.tm.boom, auto: n + 6500 };
    U.fx(boom ? 'boom' : 'good'); U.hub.close();
  }
  SALLE.register(17, {
    title: 'Stop ou encore', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de cagnottes', choices: ['4', '6', '8'], def: '6' }],
    init: function (S) { S.rn = 0; ready17(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Cagnotte ' + Math.min(S.rn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    press: function (S, t, n) {
      if (S.ph !== 'run') return false;
      if (S.bank[t.bz] == null && n < S.tm.boom) S.bank[t.bz] = potAt(S, n);
      U.hub.open(); return true;
    },
    tick: function (S, n) {
      if (S.ph === 'ready' && n >= S.tm.start) {
        S.ph = 'run'; S.tm = { t0: n, boom: n + U.rnd(3500, 15000) }; U.fx('go'); U.hub.open(); return true;
      }
      if (S.ph === 'run') {
        var pend = S.teams.filter(function (t) { return S.bank[t.bz] == null; });
        if (n >= S.tm.boom || !pend.length) { done17(S, n); return true; }
      }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return SALLE._games[17].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (a === 'next' && S.ph === 'rev') { S.rn++; if (S.rn >= +S.cfg.n) finish(S); else ready17(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'ready') return { now: '<b>Prêts ?</b><br>La cagnotte va monter. Appuyez sur votre buzzer pour encaisser avant qu\'elle explose.', nobanner: true, noRearm: true };
      if (S.ph === 'run') return { now: '<b>La cagnotte monte…</b> <span data-up="' + Math.round(S.tm.t0) + ',' + RATE17 + '"></span><br>Touche la couleur de chaque équipe qui encaisse.', tiles: true, tilesLab: 'Touche les équipes qui encaissent', nobanner: true, noRearm: true };
      return { now: S.exp ? '<b>BOOM !</b> Tout ce qui n\'était pas encaissé est perdu.' : '<b>Tout le monde a encaissé.</b>', main: R.main('Cagnotte suivante', 'sinon elle part toute seule', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      return { ph: S.ph, tm: S.tm, rate: RATE17, bank: S.bank, exp: S.exp, potEnd: S.potEnd, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var chips = function () {
        return '<div class="st-list">' + v.teams.map(function (t) {
          var b = s.bank[t.bz];
          return '<span class="st-chip' + (b != null ? ' ok' : (s.ph === 'rev' && s.exp ? ' ko' : '')) + '">' + dot(t.bz) + esc(t.n) + ' · ' + (b != null ? '+' + b : (s.ph === 'rev' && s.exp ? '0' : '…')) + '</span>';
        }).join('') + '</div>';
      };
      if (s.ph === 'ready') return '<div class="sl-big">Prêts ?</div><div class="sl-bs">Buzzez pour encaisser avant l\'explosion</div>';
      if (s.ph === 'run') return '<div class="st-pot" data-up="' + Math.round(s.tm.t0) + ',' + s.rate + '">0</div>' + chips();
      return '<div class="st-pot' + (s.exp ? ' boom' : '') + '">' + (s.exp ? 'BOOM' : s.potEnd) + '</div>' + (s.exp ? '<div class="sl-bs">La cagnotte explosait à ' + s.potEnd + '</div>' : '') + chips();
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(17, {
    keys: ['n'], grid: function () { return { n: rg_(2, 40) }; },
    est: function (c) { return (+c.n || 6) * 20 + 10; },
    sum: function (c) { return c.n + ' cagnottes'; }
  });

  // =====================================================================================================
  // 18. CHAISE MUSICALE : la musique s'arrête au hasard, le dernier à buzzer est éliminé
  // =====================================================================================================
  function play18(S) {
    S.ph = 'play'; S.pr = []; S.early = []; S.lastOut = [];
    S.tm = { t0: now(), stop: now() + U.rnd(5000, 14000) };
    S.buzz = null; U.hub.open();
  }
  function out18(S, t) { t.gone = 1; t.er = S.rnd; }
  function resolve18(S, n) {
    var al = liveTeams(S), pressed = S.pr.filter(function (b) { var t = U.teamBz(b); return t && !t.gone; });
    var miss = al.filter(function (t) { return pressed.indexOf(t.bz) < 0; }), kill = [];
    if (miss.length && miss.length < al.length) kill = miss; else if (!miss.length && pressed.length) kill = [U.teamBz(pressed[pressed.length - 1])];
    S.lastOut = kill.map(function (t) { return t.bz; });
    kill.forEach(function (t) { out18(S, t); });
    al.forEach(function (t) { if (!t.gone) U.add(t, 1); });
    S.ph = 'rev'; S.tm = { auto: n + 5500 }; U.fx(kill.length ? 'boom' : 'good'); U.hub.close();
  }
  SALLE.register(18, {
    title: 'Chaise musicale', min: 2, max: 5, noBuzzFx: true,
    opts: [],
    init: function (S) { S.rnd = 1; S.teams.forEach(function (t) { t.gone = 0; }); play18(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Tour ' + S.rnd; },
    press: function (S, t, n) {
      if (t.gone) return false;
      if (S.ph === 'play') {
        // buzzer avant l'arrêt de la musique : éliminé tout de suite
        if (n >= S.tm.stop) return false;
        S.early.push(t.bz); out18(S, t); U.fx('bad');
        if (liveTeams(S).length <= 1) finish(S);
        return true;
      }
      if (S.ph === 'stop') {
        if (S.pr.indexOf(t.bz) < 0) S.pr.push(t.bz);
        U.hub.open(); return true;
      }
      return false;
    },
    tick: function (S, n) {
      if (S.ph === 'play' && n >= S.tm.stop) { S.ph = 'stop'; S.tm = { t0: n, end: n + 4500 }; U.fx('beep2'); U.hub.open(); return true; }
      if (S.ph === 'stop') {
        var al = liveTeams(S), got = al.filter(function (t) { return S.pr.indexOf(t.bz) >= 0; });
        if (got.length >= al.length || n >= S.tm.end) { resolve18(S, n); return true; }
      }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return SALLE._games[18].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (a === 'stopnow' && S.ph === 'play') { S.tm.stop = now(); return true; }
      if (a === 'next' && S.ph === 'rev') {
        if (liveTeams(S).length <= 1) { finish(S); return true; }
        S.rnd++; play18(S); return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'play') return { now: '<b>La musique joue.</b><br>Quelqu\'un buzze avant l\'arrêt ? Il est éliminé : touche sa couleur.', tiles: true, tilesLab: 'Buzz trop tôt : touche la couleur', nobanner: true, noRearm: true, second: R.sec('Arrêter la musique maintenant', 'g:stopnow') };
      if (S.ph === 'stop') return { now: '<b>STOP !</b> Tout le monde buzze.<br>Le dernier arrivé est éliminé.', tiles: true, tilesLab: 'Touche les équipes dans l\'ordre d\'arrivée', nobanner: true, noRearm: true };
      return { now: S.lastOut.length ? '<b>Éliminé : ' + S.lastOut.map(function (b) { return esc(U.teamBz(b).name); }).join(', ') + '</b>' : '<b>Personne n\'est éliminé ce tour.</b>', main: R.main(liveTeams(S).length <= 1 ? 'Voir le classement' : 'Tour suivant', 'sinon il démarre tout seul', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      return { ph: S.ph, tm: S.tm, pr: S.pr, early: S.early, lastOut: S.lastOut, gone: S.teams.filter(function (t) { return t.gone; }).map(function (t) { return t.bz; }), order: S.ph === 'end' ? orderOf(S, survivalRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var early = s.early.length ? '<div class="sl-ba">Trop tôt : ' + s.early.map(function (b) { return esc(nameOf(v, b)); }).join(', ') + '</div>' : '';
      if (s.ph === 'play') return '<div class="cm-notes">♪ ♫</div><div class="sl-bs">Quand la musique s\'arrête, buzzez !</div>' + early;
      if (s.ph === 'stop') return '<div class="cm-stop">STOP !</div><div class="cm-order">' + s.pr.map(function (b, i) { return '<span>' + (i + 1) + ' · ' + esc(nameOf(v, b)) + '</span>'; }).join('') + '</div>' + U.timerBar(s.tm.t0, s.tm.end);
      return '<div class="cm-order">' + s.pr.map(function (b, i) { return '<span class="' + (s.lastOut.indexOf(b) >= 0 ? 'last' : '') + '">' + (i + 1) + ' · ' + esc(nameOf(v, b)) + '</span>'; }).join('') + '</div>' +
        (s.lastOut.length ? '<div class="sl-ba">Éliminé : ' + s.lastOut.map(function (b) { return esc(nameOf(v, b)); }).join(', ') + '</div>' : '<div class="sl-ba">Personne n\'est éliminé</div>') + early;
    },
    rank: function (S) { return survivalRank(S); }
  });
  SALLE.timing(18, {
    keys: [], grid: function () { return {}; },
    est: function (c, t) { return Math.max(1, t - 1) * 24 + 10; },
    sum: function () { return 'jusqu\'au dernier en jeu'; }
  });

  // =====================================================================================================
  // 19. ROI DE LA MONTAGNE : on appuie le plus vite possible pendant 10 secondes
  // =====================================================================================================
  var P19 = [5, 3, 2, 1, 0];
  function ready19(S) { S.ph = 'ready'; S.cnt = {}; S.buzz = null; S.tm = { go: now() + 3200 }; S.dirty = 0; }
  SALLE.register(19, {
    title: 'Roi de la montagne', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de manches', choices: ['1', '2', '3'], def: '2' }, { k: 'sec', lab: 'Durée d\'une manche', choices: [{ v: '10', l: '10 s' }, { v: '15', l: '15 s' }], def: '10' }],
    init: function (S) { S.rn = 0; ready19(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Manche ' + Math.min(S.rn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    press: function (S, t) {
      if (S.ph !== 'run') return false;
      S.cnt[t.bz] = (S.cnt[t.bz] || 0) + 1; S.dirty = 1;
      return false;   // pas de redessin à chaque appui : le tick met l'écran à jour 4 fois par seconde
    },
    tick: function (S, n) {
      if (S.ph === 'ready' && n >= S.tm.go) { S.ph = 'run'; S.tm = { t0: n, end: n + (+S.cfg.sec || 10) * 1000 }; U.fx('go'); U.hub.open(); return true; }
      if (S.ph === 'run') {
        if (n >= S.tm.end) {
          var ord = S.teams.slice().sort(function (a, b) { return (S.cnt[b.bz] || 0) - (S.cnt[a.bz] || 0); });
          S.pts = {}; ord.forEach(function (t, i) { var p = P19[i] || 0; S.pts[t.bz] = p; U.add(t, p); t.tb = (t.tb || 0) + (S.cnt[t.bz] || 0); });
          S.ord = orderOf(S, ord); S.ph = 'rev'; S.tm = { auto: n + 7000 }; S.dirty = 0; U.fx('win'); U.hub.close();
          return true;
        }
        if (S.dirty) { S.dirty = 0; return true; }
      }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return SALLE._games[19].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (a === 'tap' && S.ph === 'run') return false;
      if (a === 'next' && S.ph === 'rev') { S.rn++; if (S.rn >= +S.cfg.n) finish(S); else ready19(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'ready') return { now: '<b>Préparez-vous…</b><br>Au top, tout le monde appuie sur son buzzer le plus vite possible.', nobanner: true, noRearm: true };
      if (S.ph === 'run') return { now: '<b>Appuyez, appuyez !</b> <b data-cd="' + S.tm.end + '"></b> s', tiles: true, tilesLab: 'Touche une couleur pour compter un appui', nobanner: true, noRearm: true };
      return { now: '<b>Manche terminée</b>', main: R.main('Manche suivante', 'sinon elle part toute seule', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      return { ph: S.ph, tm: S.tm, cnt: S.cnt, pts: S.pts, ord: S.ord, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      if (s.ph === 'ready') return '<div class="sl-big">Prêts ?</div><div class="sl-bs">Appuyez sur votre buzzer le plus vite possible</div>';
      var max = Math.max(24, Math.max.apply(null, [0].concat(v.teams.map(function (t) { return s.cnt[t.bz] || 0; })))), top = Math.max.apply(null, [0].concat(v.teams.map(function (t) { return s.cnt[t.bz] || 0; })));
      var cols = '<div class="rm-cols">' + v.teams.map(function (t) {
        var c = s.cnt[t.bz] || 0;
        return '<div class="rm-col' + (c && c === top && s.ph === 'rev' ? ' king' : '') + '" style="--pc:' + U.BZC[t.bz].hex + '"><b>' + c + (s.pts && s.ph === 'rev' ? ' <small>+' + (s.pts[t.bz] || 0) + '</small>' : '') + '</b><div class="rm-bar" style="height:' + Math.round(100 * c / max * 0.82) + '%"></div><small>' + esc(t.n) + '</small></div>';
      }).join('') + '</div>';
      return cols + (s.ph === 'run' ? U.timerBar(s.tm.t0, s.tm.end) : '');
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(19, {
    keys: ['n'], grid: function () { return { n: rg_(1, 12) }; },
    est: function (c) { return (+c.n || 2) * ((+c.sec || 10) + 20) + 10; },
    sum: function (c) { return c.n + ' manche' + (+c.n > 1 ? 's' : ''); }
  });
  SALLE.x = { scoreRank: scoreRank, endScreen: endScreen, orderOf: orderOf, dot: dot, finish: finish, podium: podium, others: others, rg: rg_, finEntries: finEntries };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
