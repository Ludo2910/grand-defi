// Lot 4 de la Salle de jeux : coopération et apprentissage (20 Escape game de salon, 22 Enquête, 23 L'imposteur, 24 Révisions personnelles, 25 Ligue des classes).
// Même contrat que salle-jeux.js. Charger après salle-jeux3.js.
(function (root) {
  'use strict';
  if (!root.SALLE || !root.SALLE.x || !root.SALLE.qopts) return;
  var U = SALLE.u, X = SALLE.x, Q = SALLE.qopts, esc = U.esc, btn = U.btn, now = U.now, rg_ = X.rg;
  var scoreRank = X.scoreRank, endScreen = X.endScreen, orderOf = X.orderOf, finish = X.finish;
  function who(bz, name) { return '<span style="color:' + U.BZC[bz].hex + '">' + esc(name) + '</span>'; }
  function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  // =====================================================================================================
  // 20. ESCAPE GAME DE SALON : toutes les équipes cherchent ensemble le code de chaque salle
  // =====================================================================================================
  var ROOMS = [
    { t: 'Le zoo', c: [['Nombre de pattes d\'une araignée, divisé par 2', 4], ['Nombre de bosses d\'un dromadaire', 1], ['Nombre de cœurs d\'une pieuvre', 3]] },
    { t: 'La cuisine', c: [['Les jours d\'une semaine, moins 2', 5], ['Nombre de côtés d\'un carré', 4], ['Les œufs d\'une demi-douzaine, divisé par 2', 3]] },
    { t: 'L\'espace', c: [['Nombre de planètes entre la Terre et le Soleil', 2], ['Nombre de lunes de la Terre', 1], ['Mercure et Mars : combien de planètes commencent par M ?', 2]] },
    { t: 'L\'école', c: [['Nombre de lettres du mot ÉCOLE', 5], ['Nombre de voyelles du mot CAHIER', 3], ['Les doigts d\'une main, moins 1', 4]] },
    { t: 'Le jeu de dés', c: [['Face opposée au 2 sur un dé', 5], ['Somme des faces 1 et 2', 3], ['Face opposée au 6', 1]] },
    { t: 'L\'horloge', c: [['Heures entre 3 h et 5 h', 2], ['Quarts d\'heure dans une heure', 4], ['Heures entre midi et 17 h', 5]] },
    { t: 'Les drapeaux', c: [['Couleurs du drapeau français', 3], ['Côtés d\'un triangle', 3], ['Pattes d\'un chat, divisé par 2', 2]] },
    { t: 'Le corps', c: [['Doigts d\'une main', 5], ['Nombre d\'yeux', 2], ['Nombre de cœurs chez un humain', 1]] }
  ];
  function ent20(S, d, by) {
    var r = S.rooms[S.ri];
    S.ent.push({ d: d, bz: by == null ? null : by });
    U.fx('beep');
    if (S.ent.length < r.c.length) return;
    var ok = r.c.every(function (x, i) { return S.ent[i].d === x[1]; });
    if (ok) {
      var last = S.ent[S.ent.length - 1];
      if (last.bz != null && U.teamBz(last.bz)) U.add(U.teamBz(last.bz), 1);
      S.ph = 'ok'; S.tm = { auto: now() + 3200 }; U.fx('good');
    } else { S.wrong++; S.end -= 15000; S.bad = now(); S.ent = []; U.fx('bad'); }
  }
  SALLE.register(20, {
    title: 'Escape game de salon', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de salles', choices: ['3', '4', '5'], def: '4' },
      { k: 'min', lab: 'Temps pour s\'échapper', choices: [{ v: '8', l: '8 min' }, { v: '12', l: '12 min' }, { v: '18', l: '18 min' }], def: '12' }],
    init: function (S) {
      S.rooms = U.shuffle(ROOMS.slice()).slice(0, +S.cfg.n || 4); S.ri = 0; S.ent = []; S.wrong = 0; S.rh = 0; S.win = 0; S.bad = 0;
      S.ph = 'room'; S.t0 = now(); S.end = now() + (+S.cfg.min || 12) * 60000; U.hub.open();
    },
    sub: function (S) { return S.ph === 'end' ? (S.win ? 'Évadés' : 'Temps écoulé') : 'Salle ' + Math.min(S.ri + 1, S.rooms.length) + '/' + S.rooms.length; },
    press: function (S, t) {
      if (S.ph !== 'room') return false;
      var d = S.teams.indexOf(t) + 1;
      if (d < 1) return false;
      ent20(S, d, t.bz); U.hub.open(); return true;
    },
    tick: function (S, n) {
      if (S.ph !== 'end' && n >= S.end) { S.win = 0; finish(S); return true; }
      if (S.ph === 'ok' && n >= S.tm.auto) return SALLE._games[20].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var m = /^d([1-5])$/.exec(a);
      if (m && S.ph === 'room') { ent20(S, +m[1], null); return true; }
      if (a === 'clear' && S.ph === 'room') { S.ent = []; return true; }
      if (a === 'hint' && S.ph === 'room' && S.rh < S.rooms[S.ri].c.length) { S.rh++; S.end -= 30000; return true; }
      if (a === 'next' && S.ph === 'ok') {
        S.ri++; S.ent = []; S.rh = 0;
        if (S.ri >= S.rooms.length) { S.win = 1; finish(S); } else { S.ph = 'room'; U.hub.open(); }
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, r = S.rooms[S.ri] || { c: [] };
      if (S.ph === 'ok') return { now: '<b>Code bon ! La porte s\'ouvre…</b>', nobanner: true, noRearm: true };
      var pad = '<div class="sl-bar">' + [1, 2, 3, 4, 5].map(function (d) { return btn(String(d), 'g:d' + d, 'pri'); }).join('') + '</div>';
      return {
        now: '<b>Salle ' + (S.ri + 1) + '/' + S.rooms.length + ' : ' + esc(r.t) + '</b> · reste <b>' + mmss(S.end - now()) + '</b><br>Code tapé : ' + S.ent.map(function (e) { return e.d; }).join(' ') + (S.ent.length ? '' : '—') + '<br><span class="mut small">Les buzzers tapent leur numéro de place (équipe 1 = 1…). Ce clavier tape les autres chiffres.</span>',
        ans: R.ans('Code de la salle (que toi seul vois)', '<b style="font-size:1.6em">' + r.c.map(function (x) { return x[1]; }).join(' ') + '</b>') + pad,
        second: R.sec('Effacer ce qui est tapé', 'g:clear') + R.sec('Indice : montre un chiffre (−30 s)', 'g:hint'), nobanner: true, noRearm: true
      };
    },
    view: function (S) {
      var r = S.rooms[S.ri] || { t: '', c: [] };
      return { ph: S.ph, t0: S.t0, end: S.end, rt: r.t, clues: r.c.map(function (x) { return x[0]; }), len: r.c.length, ent: S.ent.map(function (e) { return { d: e.d, bz: e.bz }; }), hint: r.c.slice(0, S.rh).map(function (x) { return x[1]; }),
        ri: S.ri, n: S.rooms.length, win: S.win, wrong: S.wrong, bad: S.bad, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return '<div class="sl-ba">' + (s.win ? 'Évadés !' : 'Temps écoulé…') + '</div><div class="sl-bs">' + (s.win ? s.n + ' salles ouvertes' : s.ri + ' salle' + (s.ri > 1 ? 's' : '') + ' sur ' + s.n) + '</div>' + X.podium(s.order, v.teams) + X.others(s.order, v.teams, 3);
      var legend = '<div class="es-leg">' + [1, 2, 3, 4, 5].map(function (d) { var t = v.teams[d - 1]; return '<i style="' + (t ? 'background:' + U.BZC[t.bz].hex + ';color:' + U.BZC[t.bz].ink : '') + '">' + d + '</i>'; }).join('') + '</div>';
      var rows = s.clues.map(function (c, i) {
        var e = s.ent[i], h = s.hint[i];
        return '<div class="es-row"><span class="es-c">' + esc(c) + '</span><b class="es-slot' + (e ? ' f' : h != null ? ' h' : '') + (s.ph === 'ok' ? ' ok' : '') + '">' + (e ? e.d : h != null ? h : '') + '</b></div>';
      }).join('');
      return '<div class="es-room"><span>Salle ' + (s.ri + 1) + ' sur ' + s.n + '</span><b>' + esc(s.rt) + '</b></div>' + rows + legend + U.timerBar(s.t0, s.end);
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(20, {
    keys: ['n'], grid: function () { return { n: rg_(3, 5) }; },
    est: function (c) { return (+c.n || 4) * 150 + 10; },
    sum: function (c) { return c.n + ' salles'; }
  });

  // =====================================================================================================
  // 22. ENQUÊTE : des indices tombent, chaque équipe accuse un suspect
  // =====================================================================================================
  var CASES = [
    { t: 'Le gâteau a disparu', cul: 2, s: [['Le Colonel', '🎖️'], ['La Comtesse', '👒'], ['Le Jardinier', '🌱'], ['La Cuisinière', '🍳'], ['Le Docteur', '🩺']],
      c: ['Le gâteau a disparu entre 15 h et 16 h.', 'La Cuisinière était en cuisine devant tout le monde de 14 h à 17 h.', 'Le Docteur faisait une visite en ville : un témoin l\'a vu à 15 h 30.', 'Le Colonel dormait dans son fauteuil : tout le monde l\'a entendu ronfler.', 'On a retrouvé de la terre sur le tapis du salon.', 'La Comtesse est allergique à la terre et n\'a pas quitté sa chambre.'] },
    { t: 'Le tableau décroché', cul: 2, s: [['Le Peintre', '🎨'], ['La Directrice', '🏛️'], ['Le Gardien', '🔦'], ['Le Critique', '🧐'], ['La Stagiaire', '🎒']],
      c: ['Le tableau a disparu pendant la coupure d\'électricité de 21 h.', 'La Directrice faisait un discours devant 50 personnes à 21 h.', 'Le Peintre apparaît sur la photo de presse prise à 21 h 02.', 'Le Critique est arrivé après 22 h : un taxi l\'atteste.', 'Seules deux personnes ont la clé de la salle : la Directrice et le Gardien.', 'La porte n\'a pas été forcée, et la Stagiaire n\'a pas de clé.'] },
    { t: 'Le chien disparu', cul: 1, s: [['Le Voisin', '🧔'], ['La Boulangère', '🥖'], ['Le Facteur', '✉️'], ['L\'Enfant', '🧒'], ['La Vétérinaire', '🐾']],
      c: ['Max, le chien, a disparu pendant la tournée du matin.', 'Le Facteur a distribué le courrier dans toute la rue : ses horaires sont notés.', 'L\'Enfant était à l\'école : la cantine le confirme.', 'La Vétérinaire avait un cabinet plein de patients ce matin-là.', 'On a retrouvé des miettes de pain près de la niche.', 'Le Voisin était chez le médecin avec sa femme.'] }
  ];
  function open22(S) {
    var c = S.cases[S.ci];
    S.ph = 'clues'; S.shown = 1; S.vi = 0; S.votes = {}; S.tm = { next: now() + (+S.cfg.gap || 0) * 1000 };
    S.cur = c; U.fx('ding');
  }
  SALLE.register(22, {
    title: 'Enquête', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre d\'enquêtes', choices: ['1', '2', '3'], def: '2' },
      { k: 'gap', lab: 'Un nouvel indice toutes les', choices: [{ v: '15', l: '15 s' }, { v: '25', l: '25 s' }, { v: '40', l: '40 s' }, { v: '0', l: 'À la main' }], def: '25' }],
    init: function (S) { S.cases = U.shuffle(CASES.slice()).slice(0, +S.cfg.n || 2); S.ci = 0; open22(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Enquête ' + Math.min(S.ci + 1, S.cases.length) + '/' + S.cases.length; },
    tick: function (S, n) {
      if (S.ph === 'clues' && +S.cfg.gap > 0 && S.shown < S.cur.c.length && n >= S.tm.next) { S.shown++; S.tm = { next: n + (+S.cfg.gap) * 1000 }; U.fx('ding'); return true; }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return SALLE._games[22].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var m = /^v([0-4])$/.exec(a);
      if (a === 'clue' && S.ph === 'clues' && S.shown < S.cur.c.length) { S.shown++; S.tm = { next: now() + (+S.cfg.gap || 0) * 1000 }; U.fx('ding'); return true; }
      if (a === 'vote' && S.ph === 'clues') { S.ph = 'vote'; S.vi = 0; return true; }
      if (m && S.ph === 'vote') {
        var t = S.teams[S.vi]; S.votes[t.bz] = +m[1]; S.vi++; U.fx('beep');
        if (S.vi >= S.teams.length) {
          S.teams.forEach(function (x) { if (S.votes[x.bz] === S.cur.cul) U.add(x, 3); });
          S.ph = 'rev'; S.tm = { auto: now() + 20000 }; U.fx('win');
        }
        return true;
      }
      if (a === 'next' && S.ph === 'rev') { S.ci++; if (S.ci >= S.cases.length) finish(S); else open22(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, c = S.cur;
      if (S.ph === 'clues') return { now: '<b>' + esc(c.t) + '</b> · indice ' + S.shown + '/' + c.c.length + '<br>Laisse chercher, puis ouvre les accusations.', main: S.shown < c.c.length ? R.main('Indice suivant', 'ou attends : ils tombent tout seuls', 'g:clue') : R.main('Ouvrir les accusations', 'chaque équipe désigne un suspect', 'g:vote'), second: S.shown < c.c.length ? R.sec('Passer aux accusations', 'g:vote') : '', ans: R.ans('Le coupable (que toi seul vois)', '<b>' + c.s[c.cul][1] + ' ' + esc(c.s[c.cul][0]) + '</b>'), nobanner: true, noRearm: true };
      if (S.ph === 'vote') {
        var t = S.teams[S.vi];
        return { now: '<b>Accusation de ' + esc(t.name) + '</b><br>Passe le téléphone à cette équipe : elle touche son suspect.', ans: '<div class="rc-lab">Suspects</div><div class="sl-bar" style="flex-wrap:wrap">' + c.s.map(function (x, i) { return btn(x[1] + ' ' + x[0], 'g:v' + i, 'pri'); }).join('') + '</div>', nobanner: true, noRearm: true };
      }
      return { now: '<b>Le coupable était ' + esc(c.s[c.cul][0]) + ' !</b>', main: R.main('Enquête suivante', 'sinon elle part toute seule', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      var c = S.cur || { t: '', s: [], c: [] };
      return { ph: S.ph, t: c.t, s: c.s, clues: c.c.slice(0, S.shown), vi: S.vi, votes: S.ph === 'rev' ? S.votes : null, done: S.ph === 'vote' ? S.teams.slice(0, S.vi).map(function (x) { return x.bz; }) : [], cul: S.ph === 'rev' ? c.cul : null, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var sus = '<div class="en-sus">' + s.s.map(function (x, i) { return '<div class="' + (s.cul === i ? 'cul' : s.cul != null ? 'out' : '') + '"><span>' + x[1] + '</span><b>' + esc(x[0]) + '</b></div>'; }).join('') + '</div>';
      var clues = '<div class="en-clues">' + s.clues.map(function (c, i) { return '<p class="' + (i === s.clues.length - 1 && s.ph === 'clues' ? 'new' : '') + '"><b>' + (i + 1) + '</b>' + esc(c) + '</p>'; }).join('') + '</div>';
      if (s.ph === 'vote') return '<div class="en-title">Qui est le coupable ?</div>' + sus + '<div class="en-dots">' + v.teams.map(function (t) { return '<span class="' + (s.done.indexOf(t.bz) >= 0 ? 'on' : '') + '" style="--pc:' + U.BZC[t.bz].hex + '">' + esc(t.n) + '</span>'; }).join('') + '</div>';
      if (s.ph === 'rev') return '<div class="en-title">' + esc(s.t) + '</div>' + sus + '<div class="en-dots">' + v.teams.map(function (t) { var ok = s.votes[t.bz] === s.cul; return '<span class="' + (ok ? 'on' : 'ko') + '" style="--pc:' + U.BZC[t.bz].hex + '">' + esc(t.n) + ' ' + (ok ? '✔' : '✘') + '</span>'; }).join('') + '</div>';
      return '<div class="en-title">' + esc(s.t) + '</div>' + sus + clues;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(22, {
    keys: ['n'], grid: function () { return { n: rg_(1, 3) }; },
    est: function (c, nb) { return (+c.n || 2) * ((+c.gap || 25) * 6 + 30 + (nb || 3) * 8) + 10; },
    sum: function (c) { return c.n + ' enquête' + (+c.n > 1 ? 's' : ''); }
  });

  // =====================================================================================================
  // 23. L'IMPOSTEUR : un joueur n'a pas le même mot que les autres
  // =====================================================================================================
  var PAIRS = [['Plage', 'Piscine'], ['Chat', 'Chien'], ['Pizza', 'Tarte'], ['Vélo', 'Moto'], ['Avion', 'Hélicoptère'], ['Pomme', 'Poire'], ['Football', 'Rugby'], ['Guitare', 'Violon'], ['Café', 'Thé'], ['Lune', 'Soleil'],
    ['Cinéma', 'Théâtre'], ['Maison', 'Appartement'], ['Train', 'Métro'], ['Fraise', 'Cerise'], ['Neige', 'Glace'], ['Océan', 'Lac'], ['Livre', 'Magazine'], ['Montre', 'Réveil'], ['Loup', 'Renard'], ['Tennis', 'Badminton'], ['Lion', 'Tigre'], ['Biscuit', 'Gâteau']];
  function deal23(S) {
    var p = U.pick(PAIRS); if (Math.random() < 0.5) p = [p[1], p[0]];
    S.pair = p; S.imp = U.rnd(0, S.teams.length - 1); S.ph = 'deal'; S.vi = 0; S.seen = {}; S.peek = null; S.votes = {}; S.tm = null;
  }
  function wordOf(S, i) { return i === S.imp ? S.pair[1] : S.pair[0]; }
  SALLE.register(23, {
    title: 'L\'imposteur', min: 3, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de manches', choices: ['2', '3', '4'], def: '3' },
      { k: 'sec', lab: 'Temps de discussion', choices: [{ v: '60', l: '1 min' }, { v: '90', l: '1 min 30' }, { v: '150', l: '2 min 30' }], def: '90' }],
    init: function (S) { S.rn = 0; deal23(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Manche ' + Math.min(S.rn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    tick: function (S, n) {
      if (S.ph === 'deal' && S.peek && n >= S.peek.until) { S.peek = null; return true; }
      if (S.ph === 'talk' && n >= S.tm.end) { S.ph = 'vote'; S.vi = 0; S.tm = null; U.fx('ding'); return true; }
      if (S.ph === 'rev' && S.tm && S.tm.auto && n >= S.tm.auto) return SALLE._games[23].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var m;
      if ((m = /^see(\d)$/.exec(a)) && S.ph === 'deal') { var i = +m[1]; S.peek = { i: i, until: now() + 5000 }; S.seen[i] = 1; return true; }
      if (a === 'hide' && S.peek) { S.peek = null; return true; }
      if (a === 'talk' && S.ph === 'deal') { S.peek = null; S.ph = 'talk'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 90) * 1000 }; U.fx('go'); return true; }
      if (a === 'vote' && S.ph === 'talk') { S.ph = 'vote'; S.vi = 0; S.tm = null; return true; }
      if ((m = /^v(\d)$/.exec(a)) && S.ph === 'vote') {
        var t = S.teams[S.vi]; S.votes[t.bz] = +m[1]; S.vi++; U.fx('beep');
        if (S.vi >= S.teams.length) {
          var cnt = S.teams.map(function () { return 0; });
          S.teams.forEach(function (x) { cnt[S.votes[x.bz]]++; });
          var mx = Math.max.apply(null, cnt), top = cnt.filter(function (c) { return c === mx; }).length === 1 ? cnt.indexOf(mx) : -1;
          S.cnt = cnt; S.caught = top === S.imp;
          if (S.caught) S.teams.forEach(function (x, i) { if (i !== S.imp && S.votes[x.bz] === S.imp) U.add(x, 2); });
          else U.add(S.teams[S.imp], 3);
          S.ph = 'rev'; S.tm = { auto: now() + 20000 }; U.fx(S.caught ? 'win' : 'boom');
        }
        return true;
      }
      if (a === 'next' && S.ph === 'rev') { S.rn++; if (S.rn >= +S.cfg.n) finish(S); else deal23(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'deal') {
        if (S.peek) return { now: '<b>' + esc(S.teams[S.peek.i].name) + ', ton mot :</b><br><span style="font-size:2em"><b>' + esc(wordOf(S, S.peek.i)) + '</b></span>', main: R.main('Cacher le mot', 'se cache aussi tout seul après 5 s', 'g:hide'), nobanner: true, noRearm: true };
        var all = S.teams.every(function (t, i) { return S.seen[i]; });
        return {
          now: '<b>Distribution des mots</b><br>Chaque joueur touche son nom, lit son mot en secret, puis passe le téléphone.',
          ans: '<div class="sl-bar" style="flex-wrap:wrap">' + S.teams.map(function (t, i) { return btn((S.seen[i] ? '✔ ' : '') + esc(t.name), 'g:see' + i, S.seen[i] ? '' : 'pri'); }).join('') + '</div>',
          main: all ? R.main('Lancer la discussion', 'chacun dit un mot, à tour de rôle', 'g:talk') : '', second: all ? '' : R.sec('Lancer la discussion quand même', 'g:talk'), nobanner: true, noRearm: true
        };
      }
      if (S.ph === 'talk') return { now: '<b>Discussion</b> · <b data-cd="' + S.tm.end + '"></b> s<br>Chacun décrit son mot en une phrase, sans le dire. L\'imposteur est ' + esc(S.teams[S.imp].name) + '.', main: R.main('Passer au vote', 'sans attendre la fin du temps', 'g:vote'), nobanner: true, noRearm: true };
      if (S.ph === 'vote') {
        var t = S.teams[S.vi];
        return { now: '<b>Vote de ' + esc(t.name) + '</b><br>Qui est l\'imposteur ?', ans: '<div class="sl-bar" style="flex-wrap:wrap">' + S.teams.map(function (x, i) { return i === S.vi ? '' : btn(esc(x.name), 'g:v' + i, 'pri'); }).join('') + '</div>', nobanner: true, noRearm: true };
      }
      return { now: '<b>' + (S.caught ? 'Imposteur démasqué !' : 'L\'imposteur s\'en tire !') + '</b><br>' + esc(S.teams[S.imp].name) + ' avait « ' + esc(S.pair[1]) + ' » au lieu de « ' + esc(S.pair[0]) + ' ».', main: R.main('Manche suivante', 'sinon elle part toute seule', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      var imp = S.teams[S.imp];
      return { ph: S.ph, tm: S.tm, vi: S.vi, seen: S.teams.map(function (t, i) { return S.seen[i] ? 1 : 0; }), done: S.ph === 'vote' ? S.teams.slice(0, S.vi).map(function (x) { return x.bz; }) : [], cnt: S.ph === 'rev' ? S.cnt : null, caught: S.caught,
        imp: S.ph === 'rev' ? { bz: imp.bz, n: imp.name } : null, w: S.ph === 'rev' ? S.pair : null, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var dots = function (arr) { return '<div class="en-dots">' + v.teams.map(function (t, i) { return '<span class="' + (arr(t, i) ? 'on' : '') + '" style="--pc:' + U.BZC[t.bz].hex + '">' + esc(t.n) + '</span>'; }).join('') + '</div>'; };
      if (s.ph === 'deal') return '<div class="im-big">🕵️</div><div class="sl-bs">Chacun regarde son mot sur le téléphone</div>' + dots(function (t, i) { return s.seen[i]; });
      if (s.ph === 'talk') return '<div class="im-big">🗣️</div>' + U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'vote') return '<div class="en-title">Qui est l\'imposteur ?</div>' + dots(function (t) { return s.done.indexOf(t.bz) >= 0; });
      return '<div class="en-title">' + (s.caught ? 'Démasqué !' : 'Il s\'en tire !') + '</div><div class="im-who">' + who(s.imp.bz, s.imp.n) + '</div><div class="sl-bs">« ' + esc(s.w[1]) + ' » au lieu de « ' + esc(s.w[0]) + ' »</div>' +
        '<div class="en-dots">' + v.teams.map(function (t, i) { return '<span class="' + (i === v.teams.findIndex(function (x) { return x.bz === s.imp.bz; }) ? 'ko' : 'on') + '" style="--pc:' + U.BZC[t.bz].hex + '">' + esc(t.n) + ' · ' + s.cnt[i] + ' vote' + (s.cnt[i] > 1 ? 's' : '') + '</span>'; }).join('') + '</div>';
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(23, {
    keys: ['n'], grid: function () { return { n: rg_(1, 8) }; },
    est: function (c, nb) { return (+c.n || 3) * ((+c.sec || 90) + (nb || 4) * 14 + 40) + 10; },
    sum: function (c) { return c.n + ' manche' + (+c.n > 1 ? 's' : ''); }
  });

  // =====================================================================================================
  // 24. RÉVISIONS PERSONNELLES : ses propres cartes, les ratées reviennent plus souvent (boîtes de Leitner)
  // =====================================================================================================
  function cards24(txt) {
    var out = [];
    String(txt || '').split(/\n+/).forEach(function (l, i) {
      var p = l.split('|'), q = (p[0] || '').trim(), a = p.slice(1).join('|').trim();
      if (q && a) out.push({ id: 'c' + i, q: q, a: a, box: 1 });
    });
    return out;
  }
  function draw24(S) {
    var w = S.cards.map(function (c) { return c.id === S.lastId ? 0 : c.box === 1 ? 5 : c.box === 2 ? 2.5 : 1; }), tot = w.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * tot, i = 0;
    for (; i < w.length - 1; i++) { r -= w[i]; if (r < 0) break; }
    S.k = i; S.lastId = S.cards[i].id; S.ph = 'ask'; S.shown = 0; S.tm = { t0: now() };
    S.turn = S.qn % S.teams.length; U.hub.open();
  }
  SALLE.register(24, {
    title: 'Révisions personnelles', min: 1, max: 5,
    opts: [
      { k: 'txt', lab: 'Tes cartes de révision', area: true, def: '', ph: 'Une carte par ligne : la question, une barre |, puis la réponse.\nExemple :\nCapitale de l\'Espagne | Madrid\nFormule de l\'aire d\'un cercle | π × r²',
        info: function (o) { var n = cards24(o.txt).length; return n ? n + ' carte' + (n > 1 ? 's' : '') + ' prête' + (n > 1 ? 's' : '') + '.' : 'Aucune carte pour l\'instant.'; },
        help: 'Chaque ligne : la question, une barre |, puis la réponse. Tes cartes sont gardées pour la prochaine fois.' },
      { k: 'n', lab: 'Nombre de cartes à réviser', choices: ['10', '15', '25', '40'], def: '15' }],
    optCheck: function (o, k) {
      if (k !== 'txt') return null;
      var n = cards24(o.txt).length;
      return n < 3 ? 'Écris au moins 3 cartes, une par ligne : la question, une barre | puis la réponse. Pour l\'instant : ' + n + '.' : null;
    },
    init: function (S) { S.cards = cards24(S.cfg.txt); S.qn = 0; S.lastId = null; S.ok = 0; draw24(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Carte ' + Math.min(S.qn + 1, +S.cfg.n || 15) + '/' + (+S.cfg.n || 15); },
    press: function (S, t) {
      if (S.ph !== 'ask' || t.bz !== S.teams[S.turn].bz) return false;
      S.ph = 'rev'; S.shown = 1; return true;
    },
    act: function (S, a) {
      if (a === 'show' && S.ph === 'ask') { S.ph = 'rev'; S.shown = 1; return true; }
      var c = S.cards[S.k], t = S.teams[S.turn];
      if ((a === 'ok' || a === 'ko') && S.ph === 'rev') {
        if (a === 'ok') { c.box = Math.min(3, c.box + 1); U.add(t, 1); S.ok++; U.fx('good'); } else { c.box = 1; U.fx('bad'); }
        S.qn++;
        if (S.qn >= (+S.cfg.n || 15)) finish(S); else draw24(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, c = S.cards[S.k], t = S.teams[S.turn], who2 = S.teams.length > 1 ? '<b>' + esc(t.name) + '</b> · ' : '';
      if (S.ph === 'ask') return { now: who2 + '« ' + esc(c.q) + ' »<br>On réfléchit… puis on regarde la réponse.', main: R.main('Voir la réponse', S.teams.length > 1 ? 'ou le buzzer de l\'équipe qui joue' : '', 'g:show'), ans: R.ans('', '<b>' + esc(c.a) + '</b>'), nobanner: true, noRearm: true };
      return { now: who2 + '« ' + esc(c.q) + ' »<br><b>' + esc(c.a) + '</b><br><span class="mut small">Boîte ' + c.box + ' sur 3</span>', judge: R.judge('✔ Je savais', '✘ Raté'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      var c = S.cards[S.k] || { q: '', a: '', box: 1 }, t = S.teams[S.turn || 0];
      return { ph: S.ph, q: c.q, a: S.ph === 'rev' ? c.a : null, box: c.box, bz: t.bz, nm: t.name, multi: S.teams.length > 1, ok: S.ok, total: S.qn, mast: S.cards ? S.cards.filter(function (x) { return x.box === 3; }).length : 0, n: S.cards ? S.cards.length : 0, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return '<div class="sl-ba">Révision terminée</div><div class="rv-sum"><b>' + s.ok + '</b> / ' + s.total + ' sues</div><div class="sl-bs">' + s.mast + ' carte' + (s.mast > 1 ? 's' : '') + ' bien maîtrisée' + (s.mast > 1 ? 's' : '') + ' sur ' + s.n + '</div>' + (s.multi ? X.podium(s.order, v.teams) + X.others(s.order, v.teams, 3) : '');
      var boxes = '<div class="rv-box">' + [1, 2, 3].map(function (b) { return '<i class="' + (b === s.box ? 'on' : '') + '">' + b + '</i>'; }).join('') + '</div>';
      return (s.multi ? '<div class="td-who">' + who(s.bz, s.nm) + '</div>' : '') + '<div class="sl-bq">' + esc(s.q) + '</div>' + (s.ph === 'rev' ? '<div class="sl-ba">' + esc(s.a) + '</div>' : '') + boxes;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(24, {
    keys: ['n'], grid: function () { return { n: [10, 15, 25, 40] }; },
    est: function (c) { return (+c.n || 15) * 18 + 10; },
    sum: function (c) { return c.n + ' cartes'; }
  });

  // =====================================================================================================
  // 25. LIGUE DES CLASSES : un match de quiz dont les points s'ajoutent au classement de la saison
  // =====================================================================================================
  var LP = [5, 3, 2, 1, 1];
  function ligue() { var l = U.ls.get('salle_ligue'); return l && l.t ? l : { t: [], at: Date.now() }; }
  function ligueSave(l) { U.ls.set('salle_ligue', l); }
  function nk(n) { return String(n || '').trim().toLowerCase(); }
  function table(l) { return l.t.slice().sort(function (a, b) { return b.pts - a.pts || b.w - a.w || a.n.localeCompare(b.n, 'fr'); }); }
  function addLigue(S) {
    var l = ligue(), rk = scoreRank(S);
    rk.forEach(function (t, i) {
      var e = l.t.filter(function (x) { return nk(x.n) === nk(t.name); })[0];
      if (!e) { e = { n: t.name, pts: 0, p: 0, w: 0 }; l.t.push(e); }
      e.pts += LP[i] || 1; e.p++; if (i === 0) e.w++; S.gain[t.bz] = LP[i] || 1;
    });
    ligueSave(l); S.after = table(l).slice(0, 8);
  }
  function ask25(S, keepLock) {
    if (!keepLock) S.lock = {};
    S.buzz = null; S.ph = 'ask'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 12) * 1000 }; U.hub.open();
  }
  function next25(S) {
    var c = U.isProg(S.cfg) ? U.progCls(S.qn, +S.cfg.n || 10) : 0;
    S.q = U.drawQ(S.cfg, S.used, c) || { q: 'Plus de question avec ces réglages.', a: '—', h: '', x: '' };
    Q.setCls(S, c); ask25(S);
  }
  SALLE.register(25, {
    title: 'Ligue des classes', min: 2, max: 5,
    capacity: function (c) { return U.capacityQ(25, c, 2 * (+c.sec || 12) + 4); },
    opts: [Q.mat, Q.niv, Q.diff, { k: 'n', lab: 'Questions du match', choices: ['8', '12', '16'], def: '12' },
      { k: 'sec', lab: 'Temps pour buzzer et répondre', choices: [{ v: '8', l: '8 s' }, { v: '12', l: '12 s' }, { v: '20', l: '20 s' }], def: '12' }],
    init: function (S) { S.used = {}; S.qn = 0; S.gain = {}; S.before = table(ligue()).slice(0, 8); S.ph = 'table'; S.conf = 0; U.hub.close(); },
    sub: function (S) { return S.ph === 'end' ? 'Saison' : S.ph === 'table' ? 'Classement de la saison' : 'Question ' + Math.min(S.qn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    press: function (S, t) {
      if (S.ph !== 'ask' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.ph = 'ans'; S.tm = { t0: now(), ans: now() + (+S.cfg.sec || 12) * 1000 };
      return true;
    },
    unbuzz: function (S) { ask25(S, true); },
    tick: function (S, n) {
      var g = SALLE._games[25];
      if (S.ph === 'ask' && n >= S.tm.end) { S.ph = 'rev'; S.tm = { auto: n + 4000 }; U.fx('ding'); return true; }
      if (S.ph === 'ans' && n >= S.tm.ans) return g.act(S, 'ko');
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'go' && S.ph === 'table') { next25(S); return true; }
      if (a === 'reset' && S.ph === 'table') { if (!S.conf) { S.conf = 1; return true; } ligueSave({ t: [], at: Date.now() }); S.conf = 0; S.before = []; return true; }
      if (a === 'noreset' && S.ph === 'table') { S.conf = 0; return true; }
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, S.pm || 1); S.ph = 'rev'; S.tm = { auto: now() + 3500 }; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        U.add(t, -(S.pm || 1)); S.lock[t.bz] = 1; S.buzz = null; U.fx('bad');
        if (S.teams.some(function (x) { return !U.locked(x); })) ask25(S, true); else { S.ph = 'rev'; S.tm = { auto: now() + 3500 }; }
        return true;
      }
      if (a === 'skip' && (S.ph === 'ask' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 3500 }; return true; }
      if (a === 'next' && S.ph === 'rev') {
        S.buzz = null; S.qn++;
        if (S.qn >= +S.cfg.n) { addLigue(S); finish(S); } else next25(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc;
      if (S.ph === 'table') return {
        now: '<b>Classement de la saison</b><br>' + (S.before.length ? S.before.slice(0, 5).map(function (e, i) { return (i + 1) + '. ' + esc(e.n) + ' · ' + e.pts + ' pts'; }).join('<br>') : 'Aucun match joué : la saison commence.'),
        main: R.main('Lancer le match', 'les points du match s\'ajoutent à la saison', 'g:go'),
        second: S.conf ? R.sec('Confirmer : effacer toute la saison', 'g:reset', 'bad') + R.sec('Non, garder la saison', 'g:noreset') : (S.before.length ? R.sec('Nouvelle saison (tout remettre à zéro)', 'g:reset') : ''), nobanner: true, noRearm: true
      };
      var q = '« ' + esc(S.q.q) + ' »', ans = R.ans('', '<b>' + esc(S.q.a) + '</b>' + (S.q.h ? '<br><span class="mut small">Indice : ' + esc(S.q.h) + '</span>' : ''));
      if (S.ph === 'ask') return { now: q + '<br><b>Les buzzers sont ouverts</b> · encore <b data-cd="' + S.tm.end + '"></b> s', tiles: true, ans: ans, second: R.sec('Passer la question', 'g:skip') };
      if (S.ph === 'ans') return { now: q + '<br><b>Une équipe répond</b>', judge: R.judge('✔ Juste', '✘ Faux (−' + (S.pm || 1) + ')'), ans: ans, second: R.sec('Passer la question', 'g:skip') };
      return { now: q + '<br><b>La réponse est affichée.</b>', main: R.main('Question suivante', 'sinon elle part toute seule', 'g:next'), ans: ans };
    },
    view: function (S) {
      return { ph: S.ph, q: S.q && S.q.q, a: S.ph === 'rev' ? S.q.a : null, tm: S.tm, before: S.before, after: S.after || null, gainN: S.ph === 'end' ? S.teams.reduce(function (o, t) { o[nk(t.name)] = S.gain[t.bz]; return o; }, {}) : null, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      var tab = function (L, gain) {
        if (!L || !L.length) return '<div class="sl-bs">La saison commence</div>';
        return '<div class="lg-tab">' + L.map(function (e, i) { return '<div class="lg-r' + (i === 0 ? ' top' : '') + '"><i>' + (i === 0 ? '🏆' : i + 1) + '</i><b>' + esc(e.n) + '</b><span>' + e.pts + ' <small>pts</small>' + (gain && gain[nk(e.n)] ? ' <em>+' + gain[nk(e.n)] + '</em>' : '') + '</span></div>'; }).join('') + '</div>';
      };
      if (s.ph === 'table') return '<div class="lg-title">Classement de la saison</div>' + tab(s.before);
      if (s.ph === 'end') return '<div class="lg-title">Fin du match · saison</div>' + tab(s.after, s.gainN);
      var h = '<div class="sl-bq">' + esc(s.q) + '</div>';
      if (s.ph === 'ask') h += U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') h += U.timerBar(s.tm.t0, s.tm.ans);
      if (s.ph === 'rev') h += '<div class="sl-ba">' + esc(s.a) + '</div>';
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(25, {
    keys: ['n'], grid: function () { return { n: rg_(4, 200) }; },
    est: function (c) { return (+c.n || 12) * (14 + 0.5 * (+c.sec || 12)) + 30; },
    sum: function (c) { return c.n + ' questions'; }
  });
  SALLE.gen = SALLE.gen || {}; SALLE.gen.rev = cards24; SALLE.gen.rooms = ROOMS; SALLE.gen.cases = CASES; SALLE.gen.pairs = PAIRS;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
