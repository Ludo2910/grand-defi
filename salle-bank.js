// Banque de questions « tout public » de la Salle de jeux.
// Les questions écrites à la main sont dans SALLE_Q (un tableau par sujet : [difficulté 1-5, question, réponse, indice, explication]).
// Les questions calculées à partir de listes sont fabriquées par SALLE_GEN (voir salle-gen.js) et ajoutées ici au démarrage.
// Le sujet « Calcul mental » est vivant : une opération neuve à chaque tirage, donc jamais deux fois la même.
(function (root) {
  'use strict';

  var TOPICS = [
    ['musique', 'Musique'], ['cine', 'Cinéma et séries'], ['jeux', 'Jeux vidéo'], ['sport', 'Sport'], ['histoire', 'Histoire'],
    ['geo', 'Géographie'], ['sciences', 'Sciences'], ['nature', 'Nature et animaux'], ['cuisine', 'Cuisine'], ['arts', 'Arts et littérature'],
    ['langue', 'Langue française'], ['langues', 'Langues étrangères'], ['mytho', 'Mythologie'], ['tech', 'Technologie et internet'],
    ['variete', 'Culture générale variée'], ['calcul', 'Calcul mental']
  ];
  var LIVE = { calcul: true };

  function hash(s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }

  var cache = {};
  function rows(id) {
    var a = [];
    var q = root.SALLE_Q && root.SALLE_Q[id];
    if (q) a = a.concat(q);
    var g = root.SALLE_GEN && root.SALLE_GEN[id];
    if (g) { try { a = a.concat(g()); } catch (e) { /* un générateur en panne ne bloque pas le reste */ } }
    return a;
  }
  function items(id) {
    if (cache[id]) return cache[id];
    var seen = {}, out = [];
    rows(id).forEach(function (r) {
      var k = norm(r[1]);
      if (!k || seen[k] || !r[2]) return;
      seen[k] = 1;
      out.push({ id: 'p|' + id + '|' + hash(k), d: r[0] || 2, q: r[1], a: String(r[2]), h: r[3] || '', x: r[4] || '' });
    });
    cache[id] = out;
    return out;
  }

  // ---- calcul mental vivant -----------------------------------------------------------------------
  var T = {
    1: [
      function () { var a = rnd(2, 9), b = rnd(2, 9); return { q: 'Combien font ' + a + ' + ' + b + ' ?', a: a + b }; },
      function () { var a = rnd(10, 20), b = rnd(2, 9); return { q: 'Combien font ' + a + ' − ' + b + ' ?', a: a - b }; },
      function () { var a = rnd(2, 5), b = rnd(2, 5); return { q: 'Combien font ' + a + ' × ' + b + ' ?', a: a * b }; },
      function () { var a = rnd(6, 25); return { q: 'Quel est le double de ' + a + ' ?', a: a * 2 }; }
    ],
    2: [
      function () { var a = rnd(11, 49), b = rnd(11, 49); return { q: 'Combien font ' + a + ' + ' + b + ' ?', a: a + b }; },
      function () { var a = rnd(30, 99), b = rnd(11, 29); return { q: 'Combien font ' + a + ' − ' + b + ' ?', a: a - b }; },
      function () { var a = rnd(2, 10), b = rnd(2, 10); return { q: 'Combien font ' + a + ' × ' + b + ' ?', a: a * b }; },
      function () { var a = rnd(3, 49) * 2; return { q: 'Quelle est la moitié de ' + a + ' ?', a: a / 2 }; },
      function () { var b = rnd(2, 9), c = rnd(2, 9); return { q: 'Combien font ' + (b * c) + ' ÷ ' + b + ' ?', a: c }; }
    ],
    3: [
      function () { var a = rnd(12, 99), b = rnd(3, 9); return { q: 'Combien font ' + a + ' × ' + b + ' ?', a: a * b }; },
      function () { var a = rnd(101, 499), b = rnd(101, 499); return { q: 'Combien font ' + a + ' + ' + b + ' ?', a: a + b }; },
      function () { var b = rnd(3, 12), c = rnd(6, 15); return { q: 'Combien font ' + (b * c) + ' ÷ ' + b + ' ?', a: c }; },
      function () { var a = rnd(2, 19) * 10; return { q: 'Combien font 10 % de ' + a + ' ?', a: a / 10 }; },
      function () { var a = rnd(2, 49) * 4; return { q: 'Quel est le quart de ' + a + ' ?', a: a / 4 }; }
    ],
    4: [
      function () { var a = rnd(2, 9), b = rnd(2, 9), c = rnd(2, 9); return { q: 'Combien font ' + a + ' + ' + b + ' × ' + c + ' ?', a: a + b * c, h: 'La multiplication passe avant l\'addition.' }; },
      function () { var a = rnd(11, 25); return { q: 'Combien font ' + a + ' × ' + a + ' ?', a: a * a }; },
      function () { var a = rnd(12, 99); return { q: 'Combien font ' + a + ' × 11 ?', a: a * 11 }; },
      function () { var a = rnd(2, 19) * 20, p = pick([25, 50, 10, 5]); return { q: 'Combien font ' + p + ' % de ' + a + ' ?', a: a * p / 100 }; },
      function () { var a = rnd(3, 12), b = rnd(3, 12), c = rnd(2, 9); return { q: 'Combien font (' + a + ' + ' + b + ') × ' + c + ' ?', a: (a + b) * c }; }
    ],
    5: [
      function () { var a = rnd(13, 49), b = rnd(12, 19); return { q: 'Combien font ' + a + ' × ' + b + ' ?', a: a * b }; },
      function () { var a = rnd(4, 16); return { q: 'Quelle est la racine carrée de ' + (a * a) + ' ?', a: a }; },
      function () { var a = rnd(2, 5), b = rnd(2, 6); return { q: 'Combien font ' + a + ' puissance ' + b + ' (' + a + '^' + b + ') ?', a: Math.pow(a, b) }; },
      function () { var a = rnd(2, 19) * 20, p = pick([15, 35, 45, 12, 30, 60]); var r = a * p / 100; return { q: 'Combien font ' + p + ' % de ' + a + ' ?', a: Math.round(r * 100) / 100 }; },
      function () { var a = rnd(101, 999), b = rnd(11, 99); return { q: 'Combien font ' + a + ' − ' + b + ' − ' + b + ' ?', a: a - 2 * b }; }
    ]
  };
  function liveItem(id, d) {
    if (id !== 'calcul') return null;
    var g = pick(T[d] || T[2]), o = g();
    return { id: 'c|' + hash(o.q), d: d, q: o.q, a: String(o.a), h: o.h || '', x: '' };
  }

  root.SALLE_BANK = {
    hash: hash, norm: norm,
    // sujets disponibles (ceux qui ont au moins une entrée, ou qui sont vivants)
    topics: function () {
      return TOPICS.filter(function (t) { return LIVE[t[0]] || items(t[0]).length; }).map(function (t) { return { id: t[0], label: t[1], live: !!LIVE[t[0]] }; });
    },
    label: function (id) { for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i][0] === id) return TOPICS[i][1]; return id; },
    items: items,
    live: liveItem,
    isLive: function (id) { return !!LIVE[id]; },
    stats: function () {
      var out = {}, tot = 0;
      TOPICS.forEach(function (t) { var n = items(t[0]).length; out[t[0]] = n; tot += n; });
      out._total = tot;
      return out;
    }
  };
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
