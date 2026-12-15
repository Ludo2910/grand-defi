// Lot 2 de la Salle de jeux : jeux de quiz (3 Image qui se dévoile, 4 Blind test, 21 Boss final, 27 Quiz depuis un texte).
// Même contrat que salle-jeux.js. Charger après salle-jeux.js et salle-jeux2.js.
(function (root) {
  'use strict';
  if (!root.SALLE || !root.SALLE.x || !root.SALLE.qopts) return;
  var U = SALLE.u, X = SALLE.x, esc = U.esc, now = U.now, rg_ = X.rg;
  var scoreRank = X.scoreRank, endScreen = X.endScreen, orderOf = X.orderOf, finish = X.finish;
  var Q = SALLE.qopts;

  // ---- lecteur de mélodies (Web Audio, notes de chansons du domaine public) ---------------------------------
  var SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(nm) {
    var m = /^([A-G])([#b]?)(\d)$/.exec(nm); if (!m) return 0;
    var n = SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12;
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  function parse(str) {
    return str.split(/\s+/).filter(Boolean).map(function (x) { var p = x.split(':'); return { f: p[0] === 'R' ? 0 : freq(p[0]), b: +p[1] || 1 }; });
  }
  var MEL = {
    ac: null, key: null, g: null, cs: 0, dur: 0, tune: null, vol: 0.4,
    ctx: function () {
      if (!this.ac) { try { this.ac = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { this.ac = null; } }
      if (this.ac && this.ac.state === 'suspended') { try { this.ac.resume(); } catch (e) { /* ignoré */ } }
      return this.ac;
    },
    stop: function () {
      if (this.g) { try { this.g.gain.cancelScheduledValues(0); this.g.gain.setValueAtTime(0, this.ac.currentTime); this.g.disconnect(); } catch (e) { /* ignoré */ } }
      this.g = null; this.key = null; this.tune = null;
    },
    start: function (t) {
      var ac = this.ctx(); if (!ac || !this.tune) return;
      var g = ac.createGain(); g.gain.value = this.vol; g.connect(ac.destination); this.g = g;
      var at = ac.currentTime + 0.08, spb = 60 / this.tune.bpm;
      this.tune.notes.forEach(function (n) {
        var d = n.b * spb;
        if (n.f) {
          var o = ac.createOscillator(), e = ac.createGain(), o2 = ac.createOscillator(), e2 = ac.createGain();
          o.type = 'triangle'; o.frequency.value = n.f; o2.type = 'sine'; o2.frequency.value = n.f * 2;
          e.gain.setValueAtTime(0.0001, at); e.gain.linearRampToValueAtTime(0.55, at + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.1, d * 0.96));
          e2.gain.value = 0.12;
          o.connect(e); e.connect(g); o2.connect(e2); e2.connect(e);
          o.start(at); o2.start(at); o.stop(at + d); o2.stop(at + d);
        }
        at += d;
      });
      this.cs = t; this.dur = (at - ac.currentTime) * 1000;
    },
    sync: function (key, t, vol) {
      if (!key) { if (this.key) this.stop(); return; }
      this.vol = Math.max(0.05, Math.min(0.8, vol * 1.2));
      if (key !== this.key) {
        this.stop(); this.key = key;
        var tn = TUNES.filter(function (x) { return x.id === key.split(',')[0]; })[0];
        if (!tn) return;
        this.tune = { bpm: tn.bpm, notes: tn.p };
        this.start(t);
      } else if (this.ac && this.tune && t >= this.cs + this.dur + 1500) {
        this.start(t);
      }
    }
  };
  root.SALLE_MEL = MEL;
  if (typeof document !== 'undefined') document.addEventListener('pointerdown', function () { if (MEL.ac && MEL.ac.state === 'suspended') MEL.ac.resume(); }, true);

  var TUNES = [
    { id: 'fj', t: 'Frère Jacques', who: 'Chanson traditionnelle', bpm: 132, n: 'C4:1 D4:1 E4:1 C4:1 C4:1 D4:1 E4:1 C4:1 E4:1 F4:1 G4:2 E4:1 F4:1 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 G4:.5 A4:.5 G4:.5 F4:.5 E4:1 C4:1 C4:1 G3:1 C4:2 C4:1 G3:1 C4:2' },
    { id: 'ode', t: 'L\'Ode à la joie', who: 'Beethoven', bpm: 124, n: 'E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 E4:1.5 D4:.5 D4:2 E4:1 E4:1 F4:1 G4:1 G4:1 F4:1 E4:1 D4:1 C4:1 C4:1 D4:1 E4:1 D4:1.5 C4:.5 C4:2' },
    { id: 'acl', t: 'Au clair de la lune', who: 'Chanson traditionnelle', bpm: 108, n: 'C4:1 C4:1 C4:1 D4:1 E4:2 D4:2 C4:1 E4:1 D4:1 D4:1 C4:4' },
    { id: 'twk', t: 'Ah ! vous dirai-je, maman', who: 'Mozart · aussi « Brille, brille, petite étoile »', bpm: 126, n: 'C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 G4:1 G4:1 F4:1 F4:1 E4:1 E4:1 D4:2 C4:1 C4:1 G4:1 G4:1 A4:1 A4:1 G4:2 F4:1 F4:1 E4:1 E4:1 D4:1 D4:1 C4:2' },
    { id: 'hb', t: 'Joyeux anniversaire', who: 'Chanson traditionnelle', bpm: 112, n: 'G4:.75 G4:.25 A4:1 G4:1 C5:1 B4:2 G4:.75 G4:.25 A4:1 G4:1 D5:1 C5:2 G4:.75 G4:.25 G5:1 E5:1 C5:1 B4:1 A4:1 F5:.75 F5:.25 E5:1 C5:1 D5:1 C5:2' },
    { id: 'jb', t: 'Jingle Bells', who: 'Chanson de Noël', bpm: 150, n: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2' },
    { id: 'fe', t: 'Pour Élise', who: 'Beethoven', bpm: 150, n: 'E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 C4:.5 E4:.5 A4:.5 B4:1.5 E4:.5 G#4:.5 B4:.5 C5:1.5 E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5' },
    { id: 'tet', t: 'Tetris', who: 'Chanson russe « Korobeiniki »', bpm: 150, n: 'E5:1 B4:.5 C5:.5 D5:1 C5:.5 B4:.5 A4:1 A4:.5 C5:.5 E5:1 D5:.5 C5:.5 B4:1.5 C5:.5 D5:1 E5:1 C5:1 A4:1 A4:2' },
    { id: 'b5', t: 'La Cinquième Symphonie', who: 'Beethoven', bpm: 120, n: 'G4:.5 G4:.5 G4:.5 D#4:3 R:.5 F4:.5 F4:.5 F4:.5 D4:3' },
    { id: 'sts', t: 'When the saints go marching in', who: 'Chant gospel traditionnel', bpm: 132, n: 'C4:1 E4:1 F4:1 G4:3 R:1 C4:1 E4:1 F4:1 G4:3 R:1 C4:1 E4:1 F4:1 G4:2 E4:2 C4:2 E4:2 D4:4' },
    { id: 'epn', t: 'Une petite musique de nuit', who: 'Mozart', bpm: 144, n: 'G4:1 R:.5 D4:.5 G4:1 R:.5 D4:.5 G4:.5 D4:.5 G4:.5 B4:.5 D5:2' }
  ];
  TUNES.forEach(function (x) { x.p = parse(x.n); });

  // =====================================================================================================
  // Mécanique commune à « Image qui se dévoile » et « Blind test » : un indice qui se précise, le premier qui
  // buzze le fige, l'animateur juge. Faux : l'équipe est bloquée et l'indice reprend là où il en était.
  // =====================================================================================================
  function ident(num, sp) {
    function go(S) {
      S.ph = 'show'; S.lock = {}; S.buzz = null; S.fz = 0;
      S.tm = { t0: now(), end: now() + sp.showMs(S) };
      U.hub.open();
    }
    function resume(S) {
      S.buzz = null; S.ph = 'show'; S.tm = { t0: now() - S.fz, end: now() - S.fz + sp.showMs(S) }; U.hub.open();
    }
    function toRev(S) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 4500 }; }
    SALLE.register(num, {
      title: sp.title, min: 2, max: 5,
      opts: sp.opts,
      init: function (S) { S.items = sp.items(S); S.i = 0; go(S); },
      sub: function (S) { return S.ph === 'end' ? 'Résultats' : sp.unit + ' ' + Math.min(S.i + 1, S.items.length) + '/' + S.items.length; },
      press: function (S, t, n) {
        if (S.ph !== 'show' || S.buzz || U.locked(t)) return false;
        U.grab(t); S.fz = Math.max(0, n - S.tm.t0); S.ph = 'ans'; S.tm = { t0: S.tm.t0, end: S.tm.end, ans: n + 12000, from: n };
        return true;
      },
      unbuzz: function (S) { resume(S); },
      tick: function (S, n) {
        var g = SALLE._games[num];
        if (S.ph === 'show' && n >= S.tm.end) { toRev(S); U.fx('ding'); return true; }
        if (S.ph === 'ans' && n >= S.tm.ans) return g.act(S, 'ko');
        if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
        return false;
      },
      act: function (S, a) {
        var t = S.buzz && U.teamBz(S.buzz.bz);
        if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, sp.pts(S)); toRev(S); U.fx('good'); return true; }
        if (a === 'ko' && S.ph === 'ans' && t) {
          U.add(t, -1); S.lock[t.bz] = 1; U.fx('bad');
          if (S.teams.some(function (x) { return !U.locked(x); })) resume(S); else toRev(S);
          return true;
        }
        if (a === 'skip' && (S.ph === 'show' || S.ph === 'ans')) { toRev(S); return true; }
        if (a === 'next' && S.ph === 'rev') {
          S.i++;
          if (S.i >= S.items.length) finish(S); else go(S);
          return true;
        }
        return false;
      },
      admin: function (S) {
        var R = U.rc, it = S.items[S.i] || {};
        var ans = R.ans('', '<b>' + esc(sp.ansOf(it)) + '</b>' + (sp.sub ? '<br><span class="mut small">' + esc(sp.sub(it)) + '</span>' : ''));
        if (S.ph === 'show') return { now: sp.say + '<br><b>Les buzzers sont ouverts.</b>', tiles: true, ans: ans, second: R.sec('Passer', 'g:skip') };
        if (S.ph === 'ans') return { now: '<b>Une équipe répond.</b><br>Vaut ' + sp.pts(S) + ' point' + (sp.pts(S) > 1 ? 's' : '') + ' si c\'est juste.', judge: R.judge('✔ Juste', '✘ Faux (−1)'), ans: ans, second: R.sec('Passer', 'g:skip') };
        return { now: '<b>La réponse est affichée.</b>', main: R.main('Suivant', 'sinon ça part tout seul dans quelques secondes', 'g:next'), ans: ans };
      },
      view: function (S) {
        var it = S.items[S.i] || {};
        return { ph: S.ph, tm: S.tm, fz: S.fz, ms: sp.showMs(S), it: S.ph === 'end' ? null : sp.pub(it, S.ph), id: it.id || it.r, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
      },
      screen: function (v) {
        var s = v.st;
        if (s.ph === 'end') return endScreen(v, s.order);
        return sp.screen(s);
      },
      rank: function (S) { return scoreRank(S); }
    });
    SALLE.timing(num, {
      keys: ['n'], grid: function () { return { n: rg_(3, 40) }; },
      est: function (c) { return (+c.n || 8) * (sp.avg(c)) + 10; },
      sum: function (c) { return c.n + ' ' + sp.units; }
    });
  }

  // =====================================================================================================
  // 3. IMAGE QUI SE DÉVOILE
  // =====================================================================================================
  // ---- images (Fluent Emoji 3D, Microsoft, licence MIT) : vraies images au lieu des emoji, cachées par des tuiles ----
  var PICS = {"🐘":"elephant","🦒":"giraffe","🦁":"lion","🐧":"penguin","🦉":"owl","🐙":"octopus","🦈":"shark","🐢":"turtle","🦋":"butterfly","🐝":"honeybee","🦊":"fox","🐼":"panda","🦘":"kangaroo","🐊":"crocodile","🦔":"hedgehog","🍕":"pizza","🍔":"hamburger","🥐":"croissant","🍓":"strawberry","🍍":"pineapple","🥕":"carrot","🧀":"cheese-wedge","🍩":"doughnut","🌽":"ear-of-corn","🍄":"mushroom","🚲":"bicycle","🚂":"locomotive","✈️":"airplane","🚁":"helicopter","⛵":"sailboat","🚀":"rocket","🚜":"tractor","🛵":"motor-scooter","⚽":"soccer-ball","🏀":"basketball","🎾":"tennis","🏸":"badminton","🏓":"ping-pong","🎸":"guitar","🎹":"musical-keyboard","🥁":"drum","🎺":"trumpet","🎻":"violin","🗼":"tokyo-tower","🗽":"statue-of-liberty","🏰":"castle","🗿":"moai","⌚":"watch","🔑":"key","💡":"light-bulb","☂️":"umbrella","🎒":"backpack","📚":"books","✂️":"scissors","🔭":"telescope","🧲":"magnet","🔋":"battery","🌋":"volcano","🌈":"rainbow","🌵":"cactus","🌻":"sunflower","⛄":"snowman","🌍":"globe-showing-europe-africa","🌙":"crescent-moon","🪐":"ringed-planet","☀️":"sun","🧊":"ice","🕯️":"candle","🎂":"birthday-cake","🎄":"christmas-tree","🎃":"jack-o-lantern"};
  var PIC = root.SALLE_PIC = {
    url: function (e) { return PICS[e] ? 'jeux/img/' + PICS[e] + '.png' : null; },
    img: function (e, st) { var u = PIC.url(e); return u ? '<img class="im-img" src="' + u + '" alt="" draggable="false"' + (st ? ' style="' + st + '"' : '') + '>' : '<span class="im-e"' + (st ? ' style="' + st + '"' : '') + '>' + e + '</span>'; },
    big: function (e) { var u = PIC.url(e); return u ? '<img class="im-big" src="' + u + '" alt="" draggable="false">' : e; },
    // tuiles décoratives qui tombent une à une (ordre mélangé, fixé par la graine)
    tiles: function (seed, attr) {
      var N = 6, n = N * N, ord = [], i, k = (seed || 1) % 997 + 7, pal = ['#E8505B', '#F2B01E', '#3B82F6', '#22A861', '#8E6BD1'], h = '';
      for (i = 0; i < n; i++) ord.push(i);
      for (i = n - 1; i > 0; i--) { k = (k * 48271) % 2147483647; var j = k % (i + 1), x = ord[i]; ord[i] = ord[j]; ord[j] = x; }
      for (i = 0; i < n; i++) {
        var r = Math.floor(i / N), c = i % N, th = 0.1 + 0.68 * ord[i] / (n - 1);
        h += '<i data-th="' + th.toFixed(3) + '" style="--c:' + pal[(r + c * 2) % 5] + '"></i>';
      }
      return '<div class="im-tiles"' + (attr ? ' data-tiles="' + attr + '"' : '') + '>' + h + '</div>';
    },
    cover: function (el, f) {
      var ch = el.children, i, off;
      for (i = 0; i < ch.length; i++) { off = f >= +ch[i].getAttribute('data-th'); if (off !== ch[i]._off) { ch[i]._off = off; ch[i].classList.toggle('off', off); } }
    },
    blur: function (f) { return 'blur(' + (f * 14).toFixed(1) + 'px) saturate(' + (0.5 + 0.5 * (1 - f)).toFixed(2) + ')'; }
  };
  if (typeof document !== 'undefined' && !document.getElementById('imCss')) {
    var ist = document.createElement('style'); ist.id = 'imCss';
    ist.textContent = '.im-pic{position:relative;width:min(58cqh,72cqw);aspect-ratio:1;border-radius:5cqh;background:#fff;display:grid;place-items:center;overflow:hidden;box-shadow:0 0 0 1.1cqh #fff,0 2cqh 0 1.1cqh rgba(0,0,0,.2)}' +
      '.im-pic .im-img{width:82%;height:82%;object-fit:contain;will-change:filter}.im-pic .im-e{font-size:clamp(110px,36cqh,520px);line-height:1}' +
      '.im-pic.rev .im-img,.im-pic.rev .im-e{animation:imPop .7s cubic-bezier(.3,1.6,.5,1)}@keyframes imPop{from{transform:scale(.6) rotate(-8deg)}to{transform:none}}' +
      '.im-tiles{position:absolute;inset:0;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(6,1fr)}' +
      '.im-tiles i{position:relative;background:var(--c);box-shadow:inset 0 0 0 .3cqh rgba(255,255,255,.55);transition:transform .5s cubic-bezier(.5,-.5,.6,1.4),opacity .4s}' +
      '.im-tiles i::after{content:"";position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:rgba(255,255,255,.28)}' +
      '.im-tiles i.off{transform:scale(.15) rotate(50deg);opacity:0}' +
      '.im-big{height:clamp(60px,18cqh,260px);width:auto;display:block;margin:0 auto}';
    document.head.appendChild(ist);
  }

  var IMG = [
    ['🐘', 'Un éléphant', 'animal'], ['🦒', 'Une girafe', 'animal'], ['🦁', 'Un lion', 'animal'], ['🐧', 'Un manchot', 'animal'], ['🦉', 'Une chouette', 'animal'],
    ['🐙', 'Une pieuvre', 'animal'], ['🦈', 'Un requin', 'animal'], ['🐢', 'Une tortue', 'animal'], ['🦋', 'Un papillon', 'animal'], ['🐝', 'Une abeille', 'animal'],
    ['🦊', 'Un renard', 'animal'], ['🐼', 'Un panda', 'animal'], ['🦘', 'Un kangourou', 'animal'], ['🐊', 'Un crocodile', 'animal'], ['🦔', 'Un hérisson', 'animal'],
    ['🍕', 'Une pizza', 'aliment'], ['🍔', 'Un hamburger', 'aliment'], ['🥐', 'Un croissant', 'aliment'], ['🍓', 'Une fraise', 'aliment'], ['🍍', 'Un ananas', 'aliment'],
    ['🥕', 'Une carotte', 'aliment'], ['🧀', 'Du fromage', 'aliment'], ['🍩', 'Un donut', 'aliment'], ['🌽', 'Du maïs', 'aliment'], ['🍄', 'Un champignon', 'aliment'],
    ['🚲', 'Un vélo', 'transport'], ['🚂', 'Un train', 'transport'], ['✈️', 'Un avion', 'transport'], ['🚁', 'Un hélicoptère', 'transport'], ['⛵', 'Un voilier', 'transport'],
    ['🚀', 'Une fusée', 'transport'], ['🚜', 'Un tracteur', 'transport'], ['🛵', 'Un scooter', 'transport'],
    ['⚽', 'Un ballon de foot', 'sport'], ['🏀', 'Un ballon de basket', 'sport'], ['🎾', 'Une balle de tennis', 'sport'], ['🏸', 'Un volant de badminton', 'sport'], ['🏓', 'Une raquette de ping-pong', 'sport'],
    ['🎸', 'Une guitare', 'musique'], ['🎹', 'Un piano', 'musique'], ['🥁', 'Une batterie', 'musique'], ['🎺', 'Une trompette', 'musique'], ['🎻', 'Un violon', 'musique'],
    ['🗼', 'La tour Eiffel', 'monument'], ['🗽', 'La statue de la Liberté', 'monument'], ['🏰', 'Un château', 'monument'], ['🗿', 'Une statue de l\'île de Pâques', 'monument'],
    ['⌚', 'Une montre', 'objet'], ['🔑', 'Une clé', 'objet'], ['💡', 'Une ampoule', 'objet'], ['☂️', 'Un parapluie', 'objet'], ['🎒', 'Un cartable', 'objet'],
    ['📚', 'Des livres', 'objet'], ['✂️', 'Des ciseaux', 'objet'], ['🔭', 'Un télescope', 'objet'], ['🧲', 'Un aimant', 'objet'], ['🔋', 'Une pile', 'objet'],
    ['🌋', 'Un volcan', 'nature'], ['🌈', 'Un arc-en-ciel', 'nature'], ['🌵', 'Un cactus', 'nature'], ['🌻', 'Un tournesol', 'nature'], ['⛄', 'Un bonhomme de neige', 'nature'],
    ['🌍', 'La Terre', 'espace'], ['🌙', 'La Lune', 'espace'], ['🪐', 'Saturne', 'espace'], ['☀️', 'Le Soleil', 'espace'],
    ['🧊', 'Un glaçon', 'objet'], ['🕯️', 'Une bougie', 'objet'], ['🎂', 'Un gâteau d\'anniversaire', 'fête'], ['🎄', 'Un sapin de Noël', 'fête'], ['🎃', 'Une citrouille', 'fête']
  ].map(function (a) { return { r: a[1], e: a[0], h: a[2], id: a[0] }; });
  function pts3(S) { var f = S.fz / ((+S.cfg.sec || 25) * 1000); return f < 0.34 ? 5 : f < 0.67 ? 3 : 1; }
  ident(3, {
    title: 'Image qui se dévoile', unit: 'Image', units: 'images', say: '<b>L\'image se précise toute seule.</b>',
    opts: [{ k: 'n', lab: 'Nombre d\'images', choices: ['6', '8', '12'], def: '8' },
      { k: 'sec', lab: 'Temps pour qu\'elle devienne nette', choices: [{ v: '15', l: '15 s' }, { v: '25', l: '25 s' }, { v: '40', l: '40 s' }], def: '25' }],
    items: function (S) { return U.drawN(3, IMG, Math.min(+S.cfg.n || 8, IMG.length), function (x) { return x.id; }); },
    showMs: function (S) { return (+S.cfg.sec || 25) * 1000 + 5000; },
    pts: pts3, ansOf: function (it) { return it.r; }, sub: function (it) { return 'Catégorie : ' + it.h; },
    avg: function (c) { return (+c.sec || 25) * 0.7 + 20; },
    pub: function (it, ph) { return { e: it.e, h: it.h, r: ph === 'rev' ? it.r : null }; },
    screen: function (s) {
      if (s.ph === 'rev') return '<div class="im-pic rev">' + PIC.img(s.it.e) + '</div><div class="sl-ba">' + esc(s.it.r) + '</div>';
      var el = s.ph === 'ans' ? s.fz : Math.max(0, now() - s.tm.t0), f = Math.max(0, Math.min(1, el / s.ms)), t0 = Math.round(s.tm.t0), at = t0 + ',' + s.ms + (s.ph === 'ans' ? ',' + Math.round(s.fz) : '');
      return '<div class="im-pic">' + PIC.img(s.it.e, 'filter:' + PIC.blur(1 - f)).replace('<img class="im-img"', '<img class="im-img" data-blur="' + t0 + ',' + s.ms + ',14' + (s.ph === 'ans' ? ',' + Math.round(s.fz) : '') + '"').replace('<span class="im-e"', '<span class="im-e" data-blur="' + t0 + ',' + s.ms + ',14"') + PIC.tiles(t0, at) + '</div><div class="im-tag">' + esc(s.it.h) + '</div>';
    }
  });

  // =====================================================================================================
  // 4. BLIND TEST : une mélodie, le premier qui reconnaît le titre gagne
  // =====================================================================================================
  (function () {
    if (typeof document === 'undefined' || document.getElementById('btCovCss')) return;
    var st = document.createElement('style'); st.id = 'btCovCss';
    st.textContent = '.bt-cov{position:absolute;inset:-3%;z-index:0;background-size:cover;background-position:center;filter:blur(.7cqh) brightness(.62);pointer-events:none}' +
      '.bt-cov~*{position:relative;z-index:1}.bt-cov~.sl-ba{background:rgba(0,0,0,.5)!important;color:#fff!important;border:0!important;border-radius:2cqh;padding:1.4cqh 2.4cqw!important;text-shadow:0 .3cqh 1.2cqh rgba(0,0,0,.6)}' +
      '.bt-cov~.sl-ba::before{color:#d6d6d6!important}.bt-cov~.sl-bs{background:rgba(0,0,0,.5)!important;color:#fff!important;border-radius:1cqh;padding:.5cqh 1.8cqw!important}.bt-cov~.bt-disc{display:none}';
    document.head.appendChild(st);
  })();
  ident(4, {
    title: 'Blind test', unit: 'Morceau', units: 'morceaux', say: '<b>La mélodie tourne en boucle sur l\'écran.</b>',
    opts: [{ k: 'n', lab: 'Nombre de morceaux', choices: ['5', '8', '11'], def: '8' },
      { k: 'sec', lab: 'Temps pour trouver', choices: [{ v: '30', l: '30 s' }, { v: '45', l: '45 s' }, { v: '60', l: '60 s' }], def: '45' }],
    items: function (S) { var src = (root.SPOT && root.SPOT.tunes && root.SPOT.tunes()) || TUNES; return U.drawN(4, src, Math.min(+S.cfg.n || 8, src.length), function (x) { return x.id; }); },
    showMs: function (S) { return (+S.cfg.sec || 45) * 1000; },
    pts: function (S) { return S.fz <= 10000 ? 3 : 2; }, ansOf: function (it) { return it.t; }, sub: function (it) { return it.who; },
    avg: function (c) { return (+c.sec || 45) * 0.5 + 20; },
    pub: function (it, ph) { return { id: it.id, t: ph === 'rev' ? it.t : null, who: ph === 'rev' ? it.who : null }; },
    screen: function (s) {
      var eq = '<div class="bt-eq">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return '<i style="animation-delay:-' + (i * 0.17).toFixed(2) + 's"></i>'; }).join('') + '</div>';
      if (s.ph === 'rev') {
        var cov = s.it.img && /^https:\/\//.test(s.it.img) ? '<div class="bt-cov" style="background-image:url(' + esc(s.it.img) + ')"></div>' : '';
        return cov + '<div class="bt-disc stop"></div><div class="sl-ba">' + esc(s.it.t) + '</div><div class="sl-bs">' + esc(s.it.who) + '</div>';
      }
      if (s.ph === 'ans') return '<div class="bt-disc stop"></div><div class="sl-big">?</div>';
      return '<span data-mel="' + esc(s.it.id) + ',' + Math.round(s.tm.t0) + '" hidden></span><div class="bt-disc"></div>' + eq + U.timerBar(s.tm.t0, s.tm.end);
    }
  });

  // =====================================================================================================
  // 21. BOSS FINAL : toutes les équipes contre un boss
  // =====================================================================================================
  var BOSS = ['👹', '🐉', '🧟', '👾', '🦖', '🧛'];
  function ask21(S, keepLock) {
    if (!keepLock) S.lock = {};
    S.buzz = null; S.ph = 'ask'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 20) * 1000 };
    U.hub.open();
  }
  function next21(S) {
    var c = U.isProg(S.cfg) ? U.progCls(S.qn, Math.max(8, S.hp0)) : 0;
    S.qn++;
    var q = U.drawQ(S.cfg, S.used, c);
    if (!q) { S.win = 0; finish(S); return; }
    Q.setCls(S, c); S.q = q; ask21(S);
  }
  function strike(S) { S.lives--; S.hit = (S.hit || 0) + 1; U.fx('boom'); }
  SALLE.register(21, {
    title: 'Boss final', min: 2, max: 5,
    capacity: function (c) { return U.capacityQ(21, c, (+c.sec || 20) + 12); },
    opts: [Q.mat, Q.niv, Q.diff,
      { k: 'hp', lab: 'Force du boss', choices: [{ v: '8', l: 'Petit (8 points de vie)' }, { v: '12', l: 'Costaud (12)' }, { v: '16', l: 'Géant (16)' }], def: '12' },
      { k: 'lives', lab: 'Cœurs de l\'équipe', choices: ['3', '5', '7'], def: '5' },
      { k: 'sec', lab: 'Temps pour buzzer et répondre', choices: [{ v: '12', l: '12 s' }, { v: '20', l: '20 s' }, { v: '30', l: '30 s' }], def: '20' }],
    init: function (S) {
      S.used = {}; S.qn = 0; S.hp0 = +S.cfg.hp || 12; S.hp = S.hp0; S.lives = +S.cfg.lives || 5; S.lives0 = S.lives;
      S.bo = U.pick(BOSS); S.win = 0; S.hit = 0; next21(S);
    },
    sub: function (S) { return S.ph === 'end' ? (S.win ? 'Victoire' : 'Défaite') : 'Boss : ' + Math.max(0, S.hp) + ' PV · ' + Math.max(0, S.lives) + ' cœur' + (S.lives > 1 ? 's' : ''); },
    press: function (S, t) {
      if (S.ph !== 'ask' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.ph = 'ans'; S.tm = { t0: now(), ans: now() + (+S.cfg.sec || 20) * 1000 };
      return true;
    },
    unbuzz: function (S) { ask21(S, true); },
    tick: function (S, n) {
      var g = SALLE._games[21];
      if (S.ph === 'ask' && n >= S.tm.end) { strike(S); S.ph = 'rev'; S.tm = { auto: n + 4500 }; return true; }
      if (S.ph === 'ans' && n >= S.tm.ans) return g.act(S, 'ko');
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, S.pm || 1); S.hp -= (S.pm || 1); S.ph = 'rev'; S.tm = { auto: now() + 3500 }; U.fx(S.hp <= 0 ? 'win' : 'good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        S.lock[t.bz] = 1; S.buzz = null; strike(S);
        if (S.lives > 0 && S.teams.some(function (x) { return !U.locked(x); })) ask21(S, true); else { S.ph = 'rev'; S.tm = { auto: now() + 3500 }; }
        return true;
      }
      if (a === 'skip' && (S.ph === 'ask' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 3500 }; return true; }
      if (a === 'next' && S.ph === 'rev') {
        S.buzz = null;
        if (S.hp <= 0) { S.win = 1; finish(S); } else if (S.lives <= 0) { S.win = 0; finish(S); } else next21(S);
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, q = '« ' + esc(S.q.q) + ' »', ans = R.ans('', '<b>' + esc(S.q.a) + '</b>' + (S.q.h ? '<br><span class="mut small">Indice : ' + esc(S.q.h) + '</span>' : ''));
      var bs = '<br><span class="mut small">Boss : ' + Math.max(0, S.hp) + ' PV · cœurs : ' + Math.max(0, S.lives) + '</span>';
      if (S.ph === 'ask') return { now: q + bs + '<br><b>Les buzzers sont ouverts</b> · encore <b data-cd="' + S.tm.end + '"></b> s', tiles: true, ans: ans, second: R.sec('Passer la question', 'g:skip') };
      if (S.ph === 'ans') return { now: q + bs + '<br><b>Une équipe répond.</b> Juste : −' + (S.pm || 1) + ' PV au boss. Faux : un cœur en moins.', judge: R.judge('✔ Juste', '✘ Faux (−1 cœur)'), ans: ans, second: R.sec('Passer la question', 'g:skip') };
      return { now: q + bs + '<br><b>' + (S.hp <= 0 ? 'Le boss est à terre !' : S.lives <= 0 ? 'Plus de cœurs…' : 'La réponse est affichée.') + '</b>', main: R.main(S.hp <= 0 || S.lives <= 0 ? 'Terminer' : 'Question suivante', 'sinon ça part tout seul', 'g:next'), ans: ans };
    },
    view: function (S) {
      return { ph: S.ph, q: S.q.q, a: S.ph === 'rev' ? S.q.a : null, tm: S.tm, hp: Math.max(0, S.hp), hp0: S.hp0, lives: Math.max(0, S.lives), lives0: S.lives0, bo: S.bo, win: S.win, hit: S.hit, pm: S.pm || 1,
        order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      var hearts = '<div class="bs-hearts">' + rg_(1, s.lives0).map(function (i) { return '<span class="' + (i <= s.lives ? 'on' : 'off') + '">♥</span>'; }).join('') + '</div>';
      var bar = '<div class="bs-hp"><i style="width:' + Math.round(100 * s.hp / s.hp0) + '%"></i><b>' + s.hp + ' / ' + s.hp0 + '</b></div>';
      if (s.ph === 'end') {
        return '<div class="bs-boss ' + (s.win ? 'dead' : 'win') + '">' + s.bo + '</div><div class="sl-ba">' + (s.win ? 'Boss vaincu !' : 'Le boss a gagné…') + '</div>' + hearts + X.podium(s.order, v.teams) + X.others(s.order, v.teams, 3);
      }
      var h = '<div class="bs-top"><div class="bs-boss' + (s.hit ? ' h' + (s.hit % 2) : '') + (s.hp <= 0 ? ' dead' : '') + '">' + s.bo + '</div><div class="bs-side">' + bar + hearts + '</div></div>';
      h += '<div class="sl-bq">' + esc(s.q) + '</div>';
      if (s.ph === 'ask') h += U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') h += U.timerBar(s.tm.t0, s.tm.ans);
      if (s.ph === 'rev') h += '<div class="sl-ba">' + esc(s.a) + '</div>';
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(21, {
    keys: ['hp'], grid: function () { return { hp: rg_(4, 40) }; },
    est: function (c) { return (+c.hp || 12) * (14 + 0.5 * (+c.sec || 20)) * 1.25 + 10; },
    sum: function (c) { return 'Boss à ' + c.hp + ' points de vie'; }
  });

  // =====================================================================================================
  // 27. QUIZ DEPUIS UN TEXTE : on colle un texte, le jeu cache un mot important de chaque phrase
  // =====================================================================================================
  var STOP = ('le la les un une des de du et en est que qui dans pour par sur avec son sa ses ce cette ces au aux ou où mais donc car ne pas plus se sont été être ont avoir fait faire il elle ils elles nous vous je tu on leur leurs comme aussi très tout tous toute toutes entre sous chez vers sans cela ceci celui celle ainsi alors après avant depuis pendant lorsque quand parce encore déjà peut peuvent doit doivent été était étaient fut sera seront dont même autre autres quelques chaque plusieurs selon contre leur mon ton notre votre mes tes nos vos lui eux y').split(' ');
  var STOPSET = {}; STOP.forEach(function (w) { STOPSET[w] = 1; });
  function clean(w) { return w.replace(/^[«"“'‘(\[]+|[.,;:!?»"”'’)\]…]+$/g, ''); }
  function sentences(txt) {
    var t = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!t) return [];
    return (t.match(/[^.!?…]+[.!?…]+(?=\s|$)|[^.!?…]+$/g) || []).map(function (x) { return x.trim(); });
  }
  function gen(txt) {
    var out = [];
    sentences(txt).forEach(function (s, k) {
      var w = s.split(' ');
      if (w.length < 6 || s.length < 30 || s.length > 240) return;
      var best = -1, bs = -1;
      w.forEach(function (x, i) {
        var c = clean(x), low = c.toLowerCase(), sc = 0;
        if (!c || STOPSET[low]) return;
        if (/\d/.test(c)) sc = 5;
        else if (i > 0 && /^[A-ZÀ-ÖØ-Þ]/.test(c) && c.length > 2) sc = 4;
        else if (c.length >= 8) sc = 2 + Math.min(1, (c.length - 8) / 8);
        else if (c.length >= 5) sc = 1;
        if (c.length < 3 && !/\d/.test(c)) return;
        sc += Math.random() * 0.9;
        if (sc > bs) { bs = sc; best = i; }
      });
      if (best < 0 || bs < 1) return;
      var ans = clean(w[best]), re = new RegExp('(^|[^A-Za-zÀ-ÿ0-9])' + ans.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-zÀ-ÿ0-9])', 'gi');
      var q = s.replace(re, function (m, p) { return p + '_____'; });
      if (q.indexOf('_____') < 0) return;
      out.push({ id: 't' + k, q: q, a: ans, h: 'Commence par « ' + ans.charAt(0) + ' » · ' + ans.length + ' lettre' + (ans.length > 1 ? 's' : ''), x: s });
    });
    return out;
  }
  function ask27(S, keepLock) {
    if (!keepLock) S.lock = {};
    S.buzz = null; S.ph = 'ask'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 15) * 1000 }; U.hub.open();
  }
  SALLE.register(27, {
    title: 'Quiz depuis un texte', min: 2, max: 5,
    opts: [
      { k: 'txt', lab: 'Colle ton texte ici', area: true, def: '', ph: 'Colle ici une leçon, un article, un résumé… Le jeu cache un mot important dans chaque phrase.',
        info: function (o) { var n = gen(o.txt).length; return n ? n + ' question' + (n > 1 ? 's' : '') + ' possible' + (n > 1 ? 's' : '') + ' avec ce texte.' : 'Aucune question possible pour l\'instant.'; },
        help: 'Chaque phrase d\'au moins 6 mots devient une question à trou. Plus le texte est long, plus il y a de questions.' },
      { k: 'n', lab: 'Nombre de questions', choices: ['6', '10', '15', '20'], def: '10' },
      { k: 'sec', lab: 'Temps pour buzzer et répondre', choices: [{ v: '10', l: '10 s' }, { v: '15', l: '15 s' }, { v: '25', l: '25 s' }], def: '15' }],
    optCheck: function (o, k) {
      if (k !== 'txt') return null;
      var n = gen(o.txt).length;
      return n < 3 ? 'Colle un texte plus long : il faut au moins 3 phrases d\'au moins 6 mots. Pour l\'instant : ' + n + '.' : null;
    },
    init: function (S) {
      var all = U.shuffle(gen(S.cfg.txt)), n = Math.min(+S.cfg.n || 10, all.length);
      S.items = all.slice(0, n); S.i = 0; ask27(S);
    },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Question ' + Math.min(S.i + 1, S.items.length) + '/' + S.items.length; },
    press: function (S, t) {
      if (S.ph !== 'ask' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.ph = 'ans'; S.tm = { t0: now(), ans: now() + (+S.cfg.sec || 15) * 1000 };
      return true;
    },
    unbuzz: function (S) { ask27(S, true); },
    tick: function (S, n) {
      var g = SALLE._games[27];
      if (S.ph === 'ask' && n >= S.tm.end) { S.ph = 'rev'; S.tm = { auto: n + 5000 }; U.fx('ding'); return true; }
      if (S.ph === 'ans' && n >= S.tm.ans) return g.act(S, 'ko');
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, 1); S.ph = 'rev'; S.tm = { auto: now() + 4500 }; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        U.add(t, -1); S.lock[t.bz] = 1; S.buzz = null; U.fx('bad');
        if (S.teams.some(function (x) { return !U.locked(x); })) ask27(S, true); else { S.ph = 'rev'; S.tm = { auto: now() + 5000 }; }
        return true;
      }
      if (a === 'skip' && (S.ph === 'ask' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 5000 }; return true; }
      if (a === 'next' && S.ph === 'rev') { S.buzz = null; S.i++; if (S.i >= S.items.length) finish(S); else ask27(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, it = S.items[S.i] || { q: '', a: '' }, q = '« ' + esc(it.q) + ' »', ans = R.ans('', '<b>' + esc(it.a) + '</b><br><span class="mut small">' + esc(it.h) + '</span>');
      if (S.ph === 'ask') return { now: q + '<br><b>Les buzzers sont ouverts</b> · encore <b data-cd="' + S.tm.end + '"></b> s', tiles: true, ans: ans, second: R.sec('Passer la question', 'g:skip') };
      if (S.ph === 'ans') return { now: q + '<br><b>Une équipe répond.</b>', judge: R.judge('✔ Juste', '✘ Faux (−1)'), ans: ans, second: R.sec('Passer la question', 'g:skip') };
      return { now: q + '<br><b>La réponse est affichée.</b>', main: R.main('Question suivante', 'sinon elle part toute seule', 'g:next'), ans: ans };
    },
    view: function (S) {
      var it = S.items[S.i] || { q: '', a: '' };
      return { ph: S.ph, q: it.q, a: S.ph === 'rev' ? it.a : null, full: S.ph === 'rev' ? it.x : null, tm: S.tm, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var h = '<div class="sl-bq tx-q">' + esc(s.q).replace(/_____/g, '<span class="tx-gap">' + (s.ph === 'rev' ? esc(s.a) : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;') + '</span>') + '</div>';
      if (s.ph === 'ask') h += U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') h += U.timerBar(s.tm.t0, s.tm.ans);
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE._gen27 = gen;
  SALLE.gen = SALLE.gen || {}; SALLE.gen.img = IMG; SALLE.gen.tunes = TUNES; SALLE.gen.text = gen;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
