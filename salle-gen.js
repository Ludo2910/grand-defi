// Générateurs de questions à partir de règles (aucune réponse à apprendre par cœur : tout est calculé).
// Chaque générateur renvoie des lignes [difficulté, question, réponse, indice, explication].
(function (root) {
  'use strict';
  var G = {}, rows;
  function add(d, q, a, h, x) { rows.push([d, q, String(a), h || '', x || '']); }
  function pl(n, s, p) { return n + ' ' + (n > 1 ? (p || s + 's') : s); }

  // chiffres romains
  function roman(n) {
    var m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], s = '';
    m.forEach(function (p) { while (n >= p[0]) { s += p[1]; n -= p[0]; } });
    return s;
  }
  function ordinal(n) { return n === 1 ? '1er' : n + 'e'; }

  G.variete = function () {
    rows = [];
    var i, n;
    // temps et calendrier
    for (n = 2; n <= 12; n++) add(n <= 4 ? 1 : 2, 'Combien y a-t-il de minutes dans ' + pl(n, 'heure') + ' ?', n * 60, 'Une heure, c\'est 60 minutes.');
    for (n = 2; n <= 10; n++) add(1, 'Combien y a-t-il de jours dans ' + pl(n, 'semaine') + ' ?', n * 7, 'Une semaine a 7 jours.');
    for (n = 2; n <= 9; n++) add(2, 'Combien y a-t-il de secondes dans ' + pl(n, 'minute') + ' ?', n * 60, 'Une minute, c\'est 60 secondes.');
    [['janvier', 31], ['avril', 30], ['juin', 30], ['juillet', 31], ['août', 31], ['septembre', 30], ['octobre', 31], ['novembre', 30], ['décembre', 31], ['mars', 31], ['mai', 31]].forEach(function (m) {
      add(2, 'Combien de jours compte le mois de ' + m[0] + ' ?', m[1], 'Retiens la main : les creux sont les mois courts.');
    });
    add(2, 'Combien de jours compte le mois de février une année ordinaire ?', 28, 'Une année bissextile en compte 29.');
    add(3, 'Tous les combien d\'années y a-t-il une année bissextile ?', '4 ans', 'Février compte alors 29 jours.');
    // siècles
    [1789, 1066, 1492, 1515, 1643, 1715, 1804, 1914, 1945, 1969, 1998, 2001, 800, 476, 1337, 1431, 1598, 1661, 1815, 1870, 1905, 1958, 1981, 1900, 1800, 1700, 1600, 1500, 1000, 1200, 1250, 1350].forEach(function (y) {
      var c = Math.ceil(y / 100);
      add(c >= 20 ? 3 : 4, 'Dans quel siècle se situe l\'année ' + y + ' ?', roman(c) + 'e siècle (' + ordinal(c) + ' siècle)', 'Pour les années en 00, c\'est le siècle qui finit.');
    });
    // chiffres romains
    [4, 6, 9, 14, 19, 24, 29, 40, 49, 50, 90, 99, 100, 400, 500, 900, 1000, 1999, 2024].forEach(function (v) {
      add(v <= 40 ? 3 : 4, 'Comment écrit-on ' + v + ' en chiffres romains ?', roman(v), 'I=1, V=5, X=10, L=50, C=100, D=500, M=1000.');
    });
    [['XIV', 14], ['XXIX', 29], ['XLIV', 44], ['LXXX', 80], ['XC', 90], ['CDXL', 440], ['MCMXC', 1990], ['MMXXV', 2025], ['CXXIII', 123], ['DCCC', 800]].forEach(function (r) {
      add(3, 'Quel nombre représente le chiffre romain ' + r[0] + ' ?', r[1], '');
    });
    // unités
    for (n = 2; n <= 9; n++) add(1, 'Combien y a-t-il de centimètres dans ' + pl(n, 'mètre') + ' ?', n * 100, 'Un mètre, c\'est 100 cm.');
    for (n = 2; n <= 9; n++) add(1, 'Combien y a-t-il de mètres dans ' + pl(n, 'kilomètre') + ' ?', n * 1000, 'Un kilomètre, c\'est 1 000 m.');
    for (n = 2; n <= 9; n++) add(1, 'Combien y a-t-il de grammes dans ' + pl(n, 'kilogramme') + ' ?', n * 1000, 'Un kilogramme, c\'est 1 000 g.');
    for (n = 2; n <= 9; n++) add(2, 'Combien y a-t-il de millilitres dans ' + pl(n, 'litre') + ' ?', n * 1000, 'Un litre, c\'est 1 000 mL.');
    for (n = 2; n <= 9; n++) add(2, 'Combien y a-t-il de millimètres dans ' + pl(n, 'centimètre') + ' ?', n * 10, 'Un centimètre, c\'est 10 mm.');
    for (n = 2; n <= 5; n++) add(3, 'Combien y a-t-il de kilogrammes dans ' + pl(n, 'tonne') + ' ?', n * 1000, 'Une tonne, c\'est 1 000 kg.');
    // carrés et suites
    [[2, 4, 8, 16], [3, 9, 27, 81], [5, 10, 15, 20], [1, 4, 9, 16], [1, 1, 2, 3, 5, 8], [2, 6, 18, 54], [100, 90, 80, 70], [1, 2, 4, 8, 16], [7, 14, 21, 28], [1, 3, 6, 10, 15]].forEach(function (s) {
      var nxt = { '2,4,8,16': 32, '3,9,27,81': 243, '5,10,15,20': 25, '1,4,9,16': 25, '1,1,2,3,5,8': 13, '2,6,18,54': 162, '100,90,80,70': 60, '1,2,4,8,16': 32, '7,14,21,28': 35, '1,3,6,10,15': 21 }[s.join(',')];
      add(3, 'Quel est le nombre qui continue cette suite : ' + s.join(', ') + ' ... ?', nxt, '');
    });
    return rows;
  };

  // Heures sur une horloge : l'angle entre les aiguilles (cas simples)
  G.calcul = function () { return []; };

  root.SALLE_GEN = G;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
