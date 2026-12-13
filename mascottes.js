// Dix mascottes originales pour les profils des joueurs. Chaque mascotte est un petit dessin SVG (100 × 100).
// API : SALLE_MASC.list (id, nom, couleur), SALLE_MASC.svg(id, taille), SALLE_MASC.badge(id, taille, nom).
(function (root) {
  'use strict';
  var L = '#1f2150', W = 3.2; // trait commun
  var st = 'stroke="' + L + '" stroke-width="' + W + '" stroke-linejoin="round" stroke-linecap="round"';
  function eye(x, y, r, look) {
    r = r || 6.5; var px = x + (look || 0) * r * 0.28;
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" ' + st + '/><circle cx="' + px + '" cy="' + (y + r * 0.1) + '" r="' + r * 0.52 + '" fill="' + L + '"/><circle cx="' + (px - r * 0.18) + '" cy="' + (y - r * 0.2) + '" r="' + r * 0.17 + '" fill="#fff"/>';
  }
  function cheeks(y, c) { return '<ellipse cx="25" cy="' + y + '" rx="5" ry="3.4" fill="' + (c || '#ff8fa3') + '" opacity=".75"/><ellipse cx="75" cy="' + y + '" rx="5" ry="3.4" fill="' + (c || '#ff8fa3') + '" opacity=".75"/>'; }
  var M = [
    { id: 'renard', nom: 'Renard', c: '#f58a2d', svg: function () {
      return '<path d="M50 88C22 88 11 63 13 45L16 11 38 29Q50 25 62 29L84 11 87 45C89 63 78 88 50 88Z" fill="#f58a2d" ' + st + '/>' +
        '<path d="M20 22l12 9-14 8zM80 22l-12 9 14 8z" fill="#7a2f12"/>' +
        '<path d="M26 60Q50 46 74 60Q68 86 50 86Q32 86 26 60Z" fill="#fff6e8" ' + st + '/>' +
        eye(36, 49, 6) + eye(64, 49, 6) + '<ellipse cx="50" cy="65" rx="5" ry="3.8" fill="' + L + '"/><path d="M50 69v5M44 76q6 4 12 0" fill="none" ' + st + '/>';
    } },
    { id: 'hibou', nom: 'Hibou', c: '#8a63e8', svg: function () {
      return '<path d="M22 22L34 34M78 22L66 34" ' + st + ' fill="none"/><path d="M50 90C24 90 15 68 17 48 19 30 32 22 50 22S81 30 83 48C85 68 76 90 50 90Z" fill="#8a63e8" ' + st + '/>' +
        '<path d="M18 22l16 10-4 8zM82 22L66 32l4 8z" fill="#5b3cb8" ' + st + '/>' +
        '<ellipse cx="50" cy="72" rx="19" ry="15" fill="#d9c9ff"/><path d="M42 68q4 4 8 0M50 68q4 4 8 0M46 76q4 4 8 0" fill="none" stroke="#8a63e8" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="36" cy="46" r="13" fill="#fff4cf" ' + st + '/><circle cx="64" cy="46" r="13" fill="#fff4cf" ' + st + '/>' +
        '<circle cx="37" cy="47" r="6.5" fill="' + L + '"/><circle cx="63" cy="47" r="6.5" fill="' + L + '"/><circle cx="35" cy="45" r="2" fill="#fff"/><circle cx="61" cy="45" r="2" fill="#fff"/>' +
        '<path d="M44 55L50 66 56 55Q50 51 44 55Z" fill="#ffb12e" ' + st + '/>';
    } },
    { id: 'poulpe', nom: 'Poulpe', c: '#ff6fa5', svg: function () {
      var t = function (x, rot) { return '<ellipse cx="' + x + '" cy="76" rx="8" ry="16" transform="rotate(' + rot + ' ' + x + ' 64)" fill="#ff6fa5" ' + st + '/>'; };
      return t(18, 18) + t(38, 6) + t(62, -6) + t(82, -18) +
        '<ellipse cx="50" cy="44" rx="35" ry="33" fill="#ff6fa5" ' + st + '/>' +
        '<circle cx="30" cy="26" r="4" fill="#ff9ec3"/><circle cx="68" cy="20" r="3" fill="#ff9ec3"/><circle cx="78" cy="36" r="2.6" fill="#ff9ec3"/>' +
        eye(36, 46, 8.5, 0.4) + eye(64, 46, 8.5, 0.4) + '<path d="M42 62q8 7 16 0" fill="none" ' + st + '/>' + cheeks(58, '#ff3d7a') +
        '<circle cx="14" cy="88" r="2" fill="#ff9ec3"/><circle cx="86" cy="88" r="2" fill="#ff9ec3"/>';
    } },
    { id: 'chat', nom: 'Chat', c: '#6ab0ff', svg: function () {
      return '<path d="M16 46L14 10 40 26Q50 23 60 26L86 10 84 46C88 70 74 88 50 88S12 70 16 46Z" fill="#6ab0ff" ' + st + '/>' +
        '<path d="M20 20l12 8-12 10zM80 20l-12 8 12 10z" fill="#ff9ec3"/>' +
        '<path d="M42 28v10M50 26v12M58 28v10" stroke="#3a78c4" stroke-width="3.2" stroke-linecap="round"/>' +
        eye(35, 51, 6.5) + eye(65, 51, 6.5) + '<path d="M46 62h8l-4 5z" fill="#ff7aa5" ' + st + '/><path d="M50 67q-5 7-10 3M50 67q5 7 10 3" fill="none" ' + st + '/>' +
        '<path d="M8 62l14 2M8 72l14-3M92 62L78 64M92 72L78 69" stroke="' + L + '" stroke-width="2.4" stroke-linecap="round"/>';
    } },
    { id: 'dino', nom: 'Dino', c: '#45c26a', svg: function () {
      return '<path d="M30 26L38 8 46 24 54 6 62 24 70 8 74 28" fill="#ffb347" ' + st + '/>' +
        '<path d="M50 90C24 90 12 70 14 50 16 32 30 22 50 22S84 32 86 50C88 70 76 90 50 90Z" fill="#45c26a" ' + st + '/>' +
        '<ellipse cx="50" cy="72" rx="24" ry="17" fill="#b9f2c4" ' + st + '/><circle cx="43" cy="66" r="2.4" fill="' + L + '"/><circle cx="57" cy="66" r="2.4" fill="' + L + '"/><path d="M40 77q10 7 20 0" fill="none" ' + st + '/>' +
        eye(34, 46, 7) + eye(66, 46, 7) + '<circle cx="24" cy="56" r="3" fill="#2f9a4d"/><circle cx="78" cy="38" r="3.4" fill="#2f9a4d"/><circle cx="68" cy="30" r="2.4" fill="#2f9a4d"/>';
    } },
    { id: 'robot', nom: 'Robot', c: '#8da2b8', svg: function () {
      return '<path d="M50 16V6" ' + st + ' fill="none"/><circle cx="50" cy="6" r="4.6" fill="#ff5a5a" ' + st + '/>' +
        '<rect x="6" y="40" width="9" height="20" rx="3" fill="#6b7f95" ' + st + '/><rect x="85" y="40" width="9" height="20" rx="3" fill="#6b7f95" ' + st + '/>' +
        '<rect x="14" y="16" width="72" height="68" rx="18" fill="#8da2b8" ' + st + '/>' +
        '<rect x="22" y="30" width="56" height="30" rx="12" fill="#1b2a49" ' + st + '/>' +
        '<circle cx="37" cy="45" r="7.5" fill="#6ff0ff"/><circle cx="63" cy="45" r="7.5" fill="#6ff0ff"/><circle cx="35" cy="43" r="2.4" fill="#fff"/><circle cx="61" cy="43" r="2.4" fill="#fff"/>' +
        '<path d="M32 72h36" stroke="' + L + '" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="5 4"/><circle cx="21" cy="78" r="2.2" fill="#56697f"/><circle cx="79" cy="78" r="2.2" fill="#56697f"/>';
    } },
    { id: 'pingouin', nom: 'Pingouin', c: '#3b5bdb', svg: function () {
      return '<path d="M50 8C28 8 16 26 16 52 16 76 28 92 50 92S84 76 84 52C84 26 72 8 50 8Z" fill="#3b5bdb" ' + st + '/>' +
        '<path d="M50 34C32 34 24 48 26 64 28 80 38 88 50 88S72 80 74 64C76 48 68 34 50 34Z" fill="#f4f7ff"/>' +
        '<path d="M26 36q24-12 48 0" fill="none" stroke="#f4f7ff" stroke-width="0"/>' +
        eye(39, 46, 6.5) + eye(61, 46, 6.5) + '<path d="M42 55L50 66 58 55Q50 50 42 55Z" fill="#ffae2e" ' + st + '/>' +
        '<ellipse cx="38" cy="93" rx="10" ry="4" fill="#ffae2e" ' + st + '/><ellipse cx="62" cy="93" rx="10" ry="4" fill="#ffae2e" ' + st + '/>' + cheeks(58, '#ff8fa3');
    } },
    { id: 'grenouille', nom: 'Grenouille', c: '#8ddc3c', svg: function () {
      return '<path d="M12 56C12 36 28 30 50 30S88 36 88 56C88 78 72 88 50 88S12 78 12 56Z" fill="#8ddc3c" ' + st + '/>' +
        '<circle cx="30" cy="30" r="14" fill="#8ddc3c" ' + st + '/><circle cx="70" cy="30" r="14" fill="#8ddc3c" ' + st + '/>' +
        eye(30, 29, 9) + eye(70, 29, 9) + '<path d="M26 62Q50 82 74 62" fill="#d6366b" ' + st + '/><path d="M32 68Q50 76 68 68" fill="#ff8fa3"/>' +
        '<circle cx="44" cy="48" r="1.8" fill="' + L + '"/><circle cx="56" cy="48" r="1.8" fill="' + L + '"/>' + cheeks(60, '#ff8fa3').replace('cx="25"', 'cx="20"').replace('cx="75"', 'cx="80"');
    } },
    { id: 'lapin', nom: 'Lapin', c: '#c8a6ff', svg: function () {
      return '<ellipse cx="34" cy="22" rx="10" ry="22" fill="#c8a6ff" ' + st + '/><ellipse cx="66" cy="22" rx="10" ry="22" fill="#c8a6ff" ' + st + '/>' +
        '<ellipse cx="34" cy="24" rx="4.6" ry="15" fill="#ffb3d1"/><ellipse cx="66" cy="24" rx="4.6" ry="15" fill="#ffb3d1"/>' +
        '<path d="M50 90C24 90 12 72 14 56 16 42 30 38 50 38S84 42 86 56C88 72 76 90 50 90Z" fill="#c8a6ff" ' + st + '/>' +
        eye(36, 58, 6) + eye(64, 58, 6) + '<path d="M46 66h8l-4 4z" fill="#ff7aa5" ' + st + '/><path d="M50 70v3" ' + st + '/>' +
        '<path d="M44 74h12v9a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z" fill="#fff" ' + st + '/><path d="M50 74v11" stroke="' + L + '" stroke-width="2"/>' + cheeks(68, '#ff8fa3');
    } },
    { id: 'abeille', nom: 'Abeille', c: '#ffd23f', svg: function () {
      return '<ellipse cx="22" cy="40" rx="15" ry="20" transform="rotate(-25 22 40)" fill="#d4f1ff" ' + st + ' opacity=".95"/><ellipse cx="78" cy="40" rx="15" ry="20" transform="rotate(25 78 40)" fill="#d4f1ff" ' + st + ' opacity=".95"/>' +
        '<path d="M38 20Q32 8 24 8M62 20Q68 8 76 8" fill="none" ' + st + '/><circle cx="24" cy="8" r="3.4" fill="' + L + '"/><circle cx="76" cy="8" r="3.4" fill="' + L + '"/>' +
        '<path d="M50 90C24 90 12 72 14 54 16 32 30 20 50 20S84 32 86 54C88 72 76 90 50 90Z" fill="#ffd23f" ' + st + '/>' +
        '<path d="M16 64Q50 76 84 64M20 78Q50 88 80 78" fill="none" stroke="' + L + '" stroke-width="7" stroke-linecap="round"/>' +
        eye(37, 46, 7) + eye(63, 46, 7) + '<path d="M43 57q7 6 14 0" fill="none" ' + st + '/>' + cheeks(55, '#ff8f5a');
    } }
  ];
  function svg(id, size, extra) {
    var m = M.filter(function (x) { return x.id === id; })[0] || M[0];
    return '<svg class="mq" viewBox="0 0 100 100" width="' + (size || 48) + '" height="' + (size || 48) + '" role="img" aria-label="' + m.nom + '"' + (extra || '') + '>' + m.svg() + '</svg>';
  }
  var api = {
    list: M.map(function (m) { return { id: m.id, nom: m.nom, c: m.c }; }),
    svg: svg, get: function (id) { return M.filter(function (x) { return x.id === id; })[0] || null; },
    // Mascotte par défaut d'un joueur qui n'en a pas choisi : stable pour un même identifiant.
    auto: function (key) { var h = 0, s = String(key || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return M[h % M.length].id; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SALLE_MASC = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
