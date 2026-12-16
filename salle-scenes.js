/* Salle de jeux : un décor complet par jeu, dessiné sur une toile de 1920 × 1080 (mise à l'échelle par salle.js).
     26 Jeux éclair         : façon Kahoot, violet
      8 Course au podium    : façon Kahoot, bleu (classement entre les manches, podium final)
      2 Indices qui tombent : jeu télé rétro des années 70
      5 Mot mystère         : dessiné au feutre, façon Jackbox
      7 Estimation          : personnages façon Mario Party sur une règle géante
      6 Enchères            : salle des ventes, pancartes et marteau
     15 Patate chaude       : personnages façon Mario Party autour d'un plateau
   Chaque jeu fournit SALLE._games[n].scene(v) qui renvoie le HTML de la toile. */
(function (root) {
  'use strict';
  var SAL = root.SALLE;
  if (!SAL || !SAL._games) return;
  var U = SAL.u, B = U.BZC;

  // ---- outils ---------------------------------------------------------------------------------------------
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function N(x) { var n = +x; return isNaN(n) || x === '' || x == null ? E(x) : n.toLocaleString('fr-FR'); }
  function bar(t0, t1, cls) { return '<div class="sl-timer ' + (cls || '') + '" data-bar="' + Math.round(t0) + ',' + Math.round(t1) + '"><i></i></div>'; }
  function cdn(end) { if (!end || end - U.now() > 600000) return ''; return '<span data-cd="' + Math.round(end) + '">' + Math.max(0, Math.ceil((end - U.now()) / 1000)) + '</span>'; }
  function team(v, bz) { return v.teams.filter(function (t) { return t.bz === bz; })[0] || { n: B[bz] ? B[bz].plur : '', s: 0 }; }
  function col(bz) { return B[bz] ? B[bz].hex : '#888'; }
  function ink(bz) { return B[bz] ? B[bz].ink : '#000'; }
  function dark(hex, k) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (a) { return Math.round(a * k); }).join(',') + ')';
  }
  // Ce qui vient de changer depuis le dessin précédent (pour n'animer que la nouveauté).
  var mem = {};
  function nw(k, val) { var r = mem[k] !== val; mem[k] = val; return r; }
  function sc(t) { return ' class="sc-s" data-bz="' + t.bz + '" data-s="' + (t.l != null ? 'l' + t.l : t.s) + '"'; }

  // Formes Kahoot (une par buzzer)
  var SHP = [
    '<circle cx="50" cy="50" r="42"/>',
    '<path d="M50 8 94 90H6Z"/>',
    '<rect x="10" y="10" width="80" height="80"/>',
    '<path d="M50 4 96 50 50 96 4 50Z"/>',
    '<path d="M50 4l13 30 33 3-25 22 8 33-29-18-29 18 8-33L4 37l33-3z"/>'
  ];
  function shape(bz, fill) { return '<svg viewBox="0 0 100 100" fill="' + fill + '">' + SHP[bz] + '</svg>'; }

  // Petit personnage façon Mario Party ; pied au point (0,0), hauteur ~150.
  function pawn(hex, mood) {
    var o = '#1d2340', out = mood === 'out' || mood === 'ko';
    var c = out ? '#b9bfcc' : hex;
    var h = '<ellipse cx="0" cy="6" rx="70" ry="16" fill="#000" opacity=".2"/>' +
      '<path d="M0-150C48-150 66-100 66-52C66-6 46 4 0 4C-46 4-66-6-66-52C-66-100-48-150 0-150Z" fill="' + c + '" stroke="' + o + '" stroke-width="8"/>' +
      '<path d="M-58-40C-40-4 40-4 58-40C56-8 40 0 0 0C-40 0-56-8-58-40Z" fill="' + dark(out ? '#b9bfcc' : hex, .78) + '"/>' +
      '<ellipse cx="-26" cy="-118" rx="14" ry="20" fill="#fff" opacity=".7"/>';
    if (out) {
      h += '<path d="M-30-92l18 18m0-18l-18 18M12-92l18 18m0-18l-18 18" stroke="' + o + '" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M-14-40Q0-50 14-40" fill="none" stroke="' + o + '" stroke-width="5" stroke-linecap="round"/>';
      return h;
    }
    var up = mood === 'panic' ? -6 : 0;
    h += '<ellipse cx="-20" cy="-82" rx="13" ry="18" fill="#fff" stroke="' + o + '" stroke-width="4"/><ellipse cx="20" cy="-82" rx="13" ry="18" fill="#fff" stroke="' + o + '" stroke-width="4"/>' +
      '<circle cx="-17" cy="' + (-78 + up) + '" r="7" fill="' + o + '"/><circle cx="23" cy="' + (-78 + up) + '" r="7" fill="' + o + '"/>';
    if (mood === 'panic') h += '<ellipse cx="0" cy="-42" rx="14" ry="10" fill="' + o + '"/><path class="pc-drop" d="M48-120c8 12 10 18 4 22s-12-2-10-8z" fill="#bfe6ff" stroke="' + o + '" stroke-width="3"/>';
    else if (mood === 'win') h += '<path d="M-20-50Q0-22 20-50Z" fill="' + o + '" stroke="' + o + '" stroke-width="5" stroke-linejoin="round"/>';
    else if (mood === 'sad') h += '<path d="M-14-38Q0-50 14-38" fill="none" stroke="' + o + '" stroke-width="5" stroke-linecap="round"/>';
    else h += '<path d="M-14-46Q0-34 14-46" fill="none" stroke="' + o + '" stroke-width="5" stroke-linecap="round"/>';
    return h;
  }
  function heart(x, y, on) { return '<path transform="translate(' + x + ' ' + y + ')" d="M0 8C-16-9-32 5-16 21L0 34 16 21C32 5 16-9 0 8Z" fill="' + (on ? '#ff3b5c' : '#c9cfe0') + '" stroke="#1d2340" stroke-width="4"/>'; }
  function star(x, y, s, cls, dl) { return '<path class="' + cls + '" style="animation-delay:calc(var(--lp) - ' + (dl || 0) + 's)" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-30l9 20 22 2-17 14 6 22L0 16-20 28l6-22-17-14 22-2z" fill="#ffd21f" stroke="#1d2340" stroke-width="5"/>'; }

  // ---- fin de partie : podium commun, habillé par chaque jeu ----------------------------------------------
  function confetti(cols) {
    var h = '<div class="sc-cf">';
    for (var i = 0; i < 80; i++) h += '<i style="left:' + ((i * 137) % 1900) + 'px;background:' + cols[i % cols.length] + ';animation-delay:' + ((i % 16) * 0.18).toFixed(2) + 's;animation-duration:' + (2.6 + (i % 5) * 0.4).toFixed(1) + 's"></i>';
    return h + '</div>';
  }
  function endScene(v, order, o) {
    o = o || {};
    if (window.FIN && window.SALLE && SALLE.x && SALLE.x.finEntries) {
      var es = SALLE.x.finEntries(order || [], v.teams);
      if (o.score === false) es.forEach(function (e) { e.s = null; });
      var tie = es.length > 1 && es[0].s != null && es[0].s > 0 && es[1].s === es[0].s;
      return '<div class="sc-end">' + FIN.html(es, { key: 'e' + v.num + '|' + (order || []).join('') + '|' + es.map(function (e) { return e.s; }).join(','), gap: 60, label: o.title || 'Podium', title: es.length ? (tie ? 'Égalité !' : 'Victoire : ' + es[0].n) : '' }) + '</div>';
    }
    var by = {}, h = '<div class="sc-end">';
    v.teams.forEach(function (t) { by[t.bz] = t; });
    h += '<div class="sc-endt">' + E(o.title || 'Podium') + '</div>';
    var pos = [[1, 370, 340], [0, 770, 440], [2, 1170, 230]];
    var anim = nw('end' + v.num, (order || []).join(','));
    pos.forEach(function (p, k) {
      var bz = order[p[0]];
      if (bz == null) return;
      var t = by[bz] || {};
      h += '<div class="sc-col' + (anim ? ' nwc' : '') + '" style="left:' + p[1] + 'px;animation-delay:' + [0.7, 1.3, 0.2][k] + 's">';
      if (o.pawns && !(t.mm && t.mm.length)) h += '<svg class="sc-cpw" viewBox="-90 -170 180 190" width="180" height="190"><g class="pw-idle" style="animation-delay:calc(var(--lp) - ' + k * 0.3 + 's)">' + pawn(col(bz), p[0] === 0 ? 'win' : 'ok') + '</g></svg>';
      if (t.mm && t.mm.length && window.SALLE && SALLE.mascHTML) { var sm = t.mm.slice(0, 3), msz = [0, 190, 150, more > 0 ? 104 : 118][sm.length], more = t.mm.length - sm.length; h += '<div class="sc-mm" style="--mw:' + msz + 'px">' + sm.map(function (m) { return '<span>' + SALLE.mascHTML(m.k, msz, p[0] === 0 ? 'joie' : '') + '<em>' + E(m.n) + '</em></span>'; }).join('') + (more > 0 ? '<b class="sc-more">+' + more + '</b>' : '') + '</div>'; }
      h += '<div class="sc-nm">' + E(t.n) + (o.score === false ? '' : '<small>' + (t.l != null ? (t.l > 0 ? t.l + ' ♥' : '') : t.s + ' pt' + (t.s > 1 ? 's' : '')) + '</small>') + '</div>' +
        '<div class="sc-bk" style="height:' + p[2] + 'px;--tc:' + col(bz) + '"><div class="sc-md m' + p[0] + '">' + (p[0] + 1) + '</div></div></div>';
    });
    if (order.length > 3) h += '<div class="sc-oth">' + order.slice(3).map(function (bz, i) { return '<span>' + (i + 4) + 'ᵉ · ' + E((by[bz] || {}).n) + '</span>'; }).join('') + '</div>';
    h += confetti(o.cf || ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#fff']);
    return h + '</div>';
  }

  // =====================================================================================================
  // 26 · JEUX ÉCLAIR — façon Kahoot violet
  // =====================================================================================================
  function kBg() { return '<div class="k-bg"><i class="a"></i><i class="b"></i><i class="c"></i></div>'; }
  function kTiles(v, s, opt) {
    var n = v.teams.length, cols = n === 5 || n === 3 ? 3 : 2, rows = Math.ceil(n / cols);
    var th = rows > 1 ? 170 : 200;
    var h = '<div class="k-grid" style="grid-template-columns:repeat(' + cols + ',1fr);top:' + (1080 - 40 - rows * th - (rows - 1) * 16) + 'px">';
    v.teams.forEach(function (t, i) {
      var on = v.buzz && v.buzz.bz === t.bz, dim = (v.buzz && !on) || t.k;
      var bg = t.bz === 0 ? '#f2f2f2' : col(t.bz), fg = t.bz === 0 ? '#333' : '#fff';
      h += '<div class="k-t' + (on ? ' on' : '') + (dim ? ' dim' : '') + (opt.enter ? ' in' : '') + '" style="height:' + th + 'px;background:' + bg + ';color:' + fg + ';animation-delay:' + (0.08 * i) + 's">' +
        shape(t.bz, t.bz === 0 ? '#46178f' : '#fff') + '<span>' + E(t.n) + '</span>' + (t.k ? '<svg class="k-x" viewBox="0 0 40 40"><path d="M8 8l24 24M32 8L8 32" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>' : '') + '<em' + sc(t) + '>' + t.s + '</em></div>';
    });
    return h + '</div>';
  }
  SAL._games[26].scene = function (v) {
    var s = v.st, h = kBg();
    if (s.ph === 'end') return h + endScene(v, s.order, { title: 'Podium', cf: ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#fff'] });
    var enter = nw('26q', s.q), m = /(\d+)\s*\/\s*(\d+)/.exec(v.sub || '');
    h += '<div class="k-q' + (enter ? ' in' : '') + '"><div data-fit="60" data-min="30">' + E(s.q) + '</div></div>';
    if (m) h += '<div class="k-no"><b>' + m[1] + '</b><span>/' + m[2] + '</span></div>';
    var tm = s.tm || {};
    if (v.sj || (tm.ans && tm.ans - U.now() > 600000)) tm = {};
    if (s.ph === 'ask' && tm.end) h += '<div class="k-tm">' + cdn(tm.end) + '</div>' + bar(tm.t0, tm.end, 'sc-hid');
    else if (s.ph === 'ans' && tm.ans) h += '<div class="k-tm">' + cdn(tm.ans) + '</div>' + bar(tm.t0, tm.ans, 'sc-hid');
    var ev = nw('26ev', s.ph + (v.buzz ? v.buzz.bz : '') + s.q);
    if (s.ph === 'ask') h += '<div class="k-mid k-wait"><svg viewBox="0 0 200 200"><ellipse cx="100" cy="150" rx="86" ry="26" fill="#2b0d5c"/><rect x="14" y="110" width="172" height="40" fill="#2b0d5c"/><ellipse cx="100" cy="110" rx="86" ry="26" fill="#3d1580"/><path class="k-dome" d="M30 108C30 40 170 40 170 108Z" fill="#fff"/></svg></div>';
    else if (s.ph === 'ans' && v.buzz) {
      var t = team(v, v.buzz.bz);
      h += '<div class="k-mid k-who' + (ev ? ' pop' : '') + '"><div class="k-sh" style="background:' + (t.bz === 0 ? '#f2f2f2' : col(t.bz)) + '">' + shape(t.bz, t.bz === 0 ? '#46178f' : '#fff') + '</div><h2>' + E(t.n) + '</h2></div>';
    } else if (s.ph === 'rev') h += '<div class="k-mid k-ans' + (ev ? ' pop' : '') + '"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#26890c"/><path d="M18 33l10 10 18-20" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><div data-fit="110" data-min="36">' + E(s.a) + '</div></div>';
    return h + kTiles(v, s, { enter: enter });
  };

  // =====================================================================================================
  // 8 · COURSE AU PODIUM — façon Kahoot bleu
  // =====================================================================================================
  SAL._games[8].scene = function (v) {
    var s = v.st, h = kBg();
    if (s.ph === 'end') return h + endScene(v, s.order, { title: 'Podium', score: false, cf: ['#e21b3c', '#1368ce', '#d89e00', '#26890c', '#fff'] });
    var outN = v.teams.filter(function (t) { return t.o; }).length, steps = Math.max(1, v.teams.length - 1);
    var st = '<div class="p-steps">';
    for (var i = 0; i < steps; i++) st += '<i class="' + (i < outN ? 'on' : i === outN ? 'cur' : '') + '"></i>';
    st += '</div>';
    var ok = '<svg class="p-ok" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#26890c"/><path d="M18 33l10 10 18-20" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (s.ph === 'elim') {
      var an = nw('8el', s.elim + '|' + outN);
      h += '<div class="p-hd' + (an ? ' in' : '') + '">Fin de la manche ' + outN + '</div>' + st + '<div class="p-list">';
      v.teams.filter(function (t) { return !t.o || t.bz === s.elim; }).forEach(function (t, i) {
        var k = t.bz === s.elim;
        h += '<div class="p-row' + (k ? ' ko' : '') + (an ? ' in' : '') + '" style="animation-delay:' + (0.12 * i) + 's"><i class="p-d" style="background:' + col(t.bz) + '"></i><span>' + E(t.n) + '</span>' +
          (k ? '<svg class="p-x" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#fff"/><path d="M20 20l24 24M44 20L20 44" stroke="#e21b3c" stroke-width="8" stroke-linecap="round"/></svg>' : ok) + '</div>';
      });
      return h + '</div>';
    }
    var enter = nw('8q', s.q);
    h += '<div class="k-q' + (enter ? ' in' : '') + '"><div data-fit="58" data-min="30">' + E(s.q) + '</div></div>';
    h += '<div class="p-sub">' + E(v.sub) + '</div>' + st;
    var tm = s.tm || {};
    if (v.sj || (tm.ans && tm.ans - U.now() > 600000)) tm = {};
    if (s.ph === 'ask' && tm.end) h += '<div class="k-tm p-tm">' + cdn(tm.end) + '</div>' + bar(tm.t0, tm.end, 'sc-hid');
    else if (s.ph === 'ans' && tm.ans) h += '<div class="k-tm p-tm">' + cdn(tm.ans) + '</div>' + bar(tm.t0, tm.ans, 'sc-hid');
    if (s.ph === 'rev') h += '<div class="p-ans' + (nw('8a', s.q) ? ' pop' : '') + '">' + ok + '<span data-fit="66" data-min="28">' + E(s.a) + '</span></div>';
    var sd = s.sd || null, alive = v.teams.filter(function (t) { return !t.o; });
    h += '<div class="p-list q" style="top:' + (s.ph === 'rev' ? 470 : 360) + 'px">';
    alive.forEach(function (t) {
      var on = v.buzz && v.buzz.bz === t.bz, insd = sd && sd.indexOf(t.bz) >= 0;
      h += '<div class="p-row' + (on ? ' on' : '') + (t.k ? ' dim' : '') + (sd && !insd ? ' dim' : '') + '" style="--tc:' + col(t.bz) + ';--ti:' + ink(t.bz) + '"><i class="p-d" style="background:' + col(t.bz) + '"></i><span>' + E(t.n) + '</span>' +
        (insd ? '<b class="p-sd">Mort subite</b>' : '') + '<em' + sc(t) + '>' + t.s + '</em></div>';
    });
    return h + '</div>';
  };

  // =====================================================================================================
  // 2 · INDICES QUI TOMBENT — jeu télé rétro
  // =====================================================================================================
  SAL._games[2].scene = function (v) {
    var s = v.st, h = '<div class="r-str"><i></i><i></i><i></i><i></i></div><div class="r-logo">Indices</div>';
    if (s.ph === 'end') return h + endScene(v, s.order, { title: 'Le podium', cf: ['#e8743b', '#f2b43a', '#2a8c8c', '#6b3a2a', '#fff8ea'] });
    var item = (s.c && s.c[0]) || '', fresh = nw('2it', item);
    h += '<div class="r-cat">' + E(s.cat) + '</div><div class="r-sub">' + E(v.sub) + '</div>';
    var who = s.ph === 'ans' && v.buzz ? team(v, v.buzz.bz) : null;
    var pts = (6 - s.k) * (s.dm || 1);
    h += '<div class="r-val' + (who ? ' who' : '') + (nw('2k', item + s.k) && !fresh ? ' thump' : '') + '"' + (who ? ' style="--tc:' + col(who.bz) + '"' : '') + '><b>' + pts + '</b><small>point' + (pts > 1 ? 's' : '') + '</small></div>';
    if (who) h += '<div class="r-who' + (nw('2w', item + s.k + who.bz) ? ' pop' : '') + '" style="background:' + col(who.bz) + ';color:' + ink(who.bz) + '">' + E(who.n) + '</div>';
    else if (s.ph === 'run' && s.tm && s.tm.next) h += bar(s.tm.t0, s.tm.next, 'r-bar');
    var newK = nw('2c', item + '|' + s.k);
    h += '<div class="r-stack">';
    for (var i = 0; i < s.k; i++) h += '<div class="r-cd' + (i === s.k - 1 && newK ? ' fall' : '') + '" style="rotate:' + [-1.2, 1, -.6, .8, -1][i] + 'deg"><i>' + (i + 1) + '</i><span data-fit="62" data-min="26">' + E(s.c[i]) + '</span></div>';
    if (s.r) h += '<div class="r-cd r-rep' + (nw('2r', item) ? ' fall' : '') + '"><span data-fit="96" data-min="30">' + E(s.r) + '</span></div>';
    else if (s.k < 5) h += '<div class="r-cd r-gh"><i>' + (s.k + 1) + '</i><span>…</span></div>';
    h += '</div><div class="r-tm">';
    v.teams.forEach(function (t) {
      var on = v.buzz && v.buzz.bz === t.bz;
      h += '<div class="' + (on ? 'on' : '') + (t.k ? ' dim' : '') + (s.win === t.bz ? ' win' : '') + '" style="--tc:' + col(t.bz) + ';--ti:' + ink(t.bz) + '"><u style="background:' + col(t.bz) + '"></u><span>' + E(t.n) + '</span><b' + sc(t) + '>' + t.s + '</b></div>';
    });
    return h + '</div>';
  };

  // =====================================================================================================
  // 5 · MOT MYSTÈRE — dessiné au feutre
  // =====================================================================================================
  var DOOD = '<svg class="d-dood" width="1920" height="1080" fill="none" stroke="#ff8a6e" stroke-width="10" stroke-linecap="round"><path d="M120 300q60-60 120 0t120 0t120 0"/><path d="M1500 300l40 80 80-40-40 80 80 40"/><circle cx="1740" cy="640" r="56"/><path d="M160 700l30 30m0-30l-30 30"/><path d="M1380 940q40-80 80 0t80 0"/><path d="M600 990l20-40 20 40 20-40 20 40"/><path d="M300 900c30 0 30 50 60 50s30-50 60-50"/></svg>' +
    '<svg width="0" height="0" style="position:absolute"><filter id="scw1"><feTurbulence type="fractalNoise" baseFrequency=".015" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter><filter id="scw2"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></svg>';
  function face(hex, mood) {
    var o = '#1a1a1a';
    var h = '<path d="M75 12c40 0 62 26 62 62s-26 64-62 64-62-28-62-64 22-62 62-62z" fill="' + hex + '" stroke="' + o + '" stroke-width="7"/>';
    if (mood === 'x') return h + '<path d="M45 56l18 18m0-18L45 74M88 56l18 18m0-18L88 74" stroke="' + o + '" stroke-width="7" stroke-linecap="round"/><path d="M58 106h36" stroke="' + o + '" stroke-width="7" stroke-linecap="round"/>';
    h += '<circle cx="55" cy="66" r="9" fill="' + o + '"/><circle cx="96" cy="66" r="9" fill="' + o + '"/>';
    if (mood === 'o') return h + '<ellipse cx="76" cy="104" rx="18" ry="14" fill="' + o + '"/>';
    if (mood === 'w') return h + '<path d="M50 92q26 34 52 0z" fill="' + o + '" stroke="' + o + '" stroke-width="5" stroke-linejoin="round"/>';
    return h + '<path d="M54 98q22 18 44 0" stroke="' + o + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
  }
  SAL._games[5].scene = function (v) {
    var s = v.st, h = DOOD + '<div class="d-title">Mot mystère</div>';
    if (s.ph === 'end') return h + endScene(v, s.order, { title: 'Podium', cf: ['#1a1a1a', '#fff', '#ffe14d', '#ff6b4a'] });
    var L = s.letters || [], key = s.th + '|' + L.length + '|' + v.sub, same = mem['5k'] === key, prev = same ? (mem['5L'] || []) : L;
    mem['5k'] = key; mem['5L'] = L.slice();
    h += '<div class="d-theme">' + E(s.th) + '</div>';
    if (s.ph !== 'rev') h += '<div class="d-pts">' + s.hid * (s.dm || 1) + ' pt' + (s.hid * (s.dm || 1) > 1 ? 's' : '') + '</div>';
    var n = L.length || 1, w = Math.min(215, Math.floor((1820 - (n - 1) * 18) / n)), fs = Math.round(w * 0.8);
    h += '<div class="d-row' + (s.ph === 'rev' ? ' rev' : '') + '" style="gap:' + (n > 12 ? 10 : 18) + 'px">';
    L.forEach(function (l, i) {
      var sp = l === ' ' || l === '-' || l === '\'';
      if (sp) { h += '<div class="d-sp" style="width:' + Math.round(w * 0.45) + 'px">' + (l === ' ' ? '' : E(l)) + '</div>'; return; }
      var fresh = !!(l && !prev[i]);
      h += '<div class="d-c' + (l ? '' : ' h') + (fresh ? ' flip' : '') + '" style="width:' + w + 'px;height:' + Math.round(w * 1.3) + 'px;font-size:' + (l ? fs : Math.round(fs * 0.75)) + 'px;animation-delay:' + (fresh ? '0s,' : '') + 'calc(var(--lp) - ' + (i * 0.37).toFixed(2) + 's)">' + (l ? E(l) : '?') + '</div>';
    });
    h += '</div>';
    if (s.ph === 'run' && s.tm && s.tm.next) h += bar(s.tm.t0, s.tm.next, 'd-bar');
    h += '<div class="d-pl">';
    v.teams.forEach(function (t, i) {
      var on = v.buzz && v.buzz.bz === t.bz;
      h += '<div class="d-p' + (on ? ' on' : '') + (t.k ? ' lk' : '') + '"><svg width="150" height="150" viewBox="0 0 150 150" style="animation-delay:calc(var(--lp) - ' + (i * 0.4) + 's)">' + face(col(t.bz), t.k ? 'x' : on ? 'o' : 'n') + '</svg><span>' + E(t.n) + '</span><b' + sc(t) + '>' + t.s + '</b></div>';
    });
    return h + '</div>';
  };

  // =====================================================================================================
  // 7 · ESTIMATION — règle géante, personnages
  // =====================================================================================================
  function nice(x) { var p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  var CLOUDS = '<div class="m-cl" style="left:120px;top:330px;width:180px"></div><div class="m-cl" style="left:1500px;top:280px;width:220px;animation-duration:26s"></div><div class="m-cl" style="left:900px;top:380px;width:140px;animation-duration:32s"></div>';
  SAL._games[7].scene = function (v) {
    var s = v.st, h = '<div class="m-sky"></div>' + CLOUDS + '<svg class="m-hill" width="1920" height="1080"><ellipse cx="960" cy="1180" rx="1300" ry="300" fill="#62d24f" stroke="#1d2340" stroke-width="8"/></svg>';
    if (s.ph === 'end') return h + endScene(v, s.order, { title: 'Podium', pawns: true, cf: ['#ff3b5c', '#ffd21f', '#3b82f6', '#22c55e', '#fff'] });
    var enter = nw('7q', s.q);
    h += '<div class="m-panel' + (enter ? ' in' : '') + '"><div data-fit="56" data-min="28">' + E(s.q) + '</div>' + (s.u ? '<span class="m-u">' + E(s.u) + '</span>' : '') + '</div>';
    if (s.ph === 'ask') {
      if (s.tm && s.tm.end) h += '<div class="m-clock">' + cdn(s.tm.end) + '</div>' + bar(s.tm.t0, s.tm.end, 'sc-hid');
      var n = v.teams.length, gap = Math.min(330, 1500 / n);
      h += '<svg class="m-sc" width="1920" height="1080">';
      v.teams.forEach(function (t, i) {
        var x = 960 + (i - (n - 1) / 2) * gap, y = 900;
        h += '<g transform="translate(' + x + ' ' + y + ')"><g class="pw-in" style="animation-delay:' + (enter ? 0.12 * i : -1) + 's"><g class="pw-idle" style="animation-delay:calc(var(--lp) - ' + (i * 0.3) + 's)">' +
          '<line x1="62" y1="-40" x2="62" y2="-250" stroke="#1d2340" stroke-width="10"/><rect x="0" y="-330" width="124" height="90" rx="14" fill="#fff" stroke="#1d2340" stroke-width="7"/>' +
          (t.r ? '<path d="M34-288l20 20 36-40" fill="none" stroke="#22c55e" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>' : '<text x="62" y="-266" font-size="60" text-anchor="middle" fill="#1d2340">?</text>') +
          pawn(col(t.bz), t.r ? 'win' : 'ok') + '<circle cx="62" cy="-60" r="16" fill="' + col(t.bz) + '" stroke="#1d2340" stroke-width="6"/></g></g>' +
          '<text y="70" font-size="40" text-anchor="middle" fill="#1d2340" class="m-nm">' + E(t.n) + '</text><text y="118" font-size="44" text-anchor="middle" fill="#1d2340"' + sc(t) + '>' + t.s + ' pt' + (t.s > 1 ? 's' : '') + '</text></g>';
      });
      return h + '</svg>';
    }
    // révélation : la règle
    var res = s.res || [], a = +s.a, vals = res.map(function (r) { return +r.g; }).concat([a]);
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), span = hi - lo || Math.max(1, Math.abs(a) * 0.2);
    var step = nice(span / 6), x0 = Math.floor((lo - span * 0.12) / step) * step, x1 = Math.ceil((hi + span * 0.12) / step) * step;
    var X = function (val) { return 200 + (val - x0) / (x1 - x0) * 1520; };
    var an = nw('7r', s.q);
    h += '<svg class="m-sc" width="1920" height="1080"><rect x="140" y="790" width="1640" height="110" rx="18" fill="#ffd166" stroke="#1d2340" stroke-width="8"/><rect x="146" y="868" width="1628" height="26" rx="10" fill="#e0a93c"/><g stroke="#1d2340" stroke-width="5" stroke-linecap="round">';
    var sub = step / 5;
    for (var m = x0; m <= x1 + sub / 2; m += sub) h += '<line x1="' + X(m) + '" x2="' + X(m) + '" y1="800" y2="' + (Math.abs(Math.round(m / step) * step - m) < sub / 3 ? 846 : 820) + '"/>';
    h += '</g><g font-size="34" fill="#1d2340" text-anchor="middle">';
    for (m = x0; m <= x1 + step / 2; m += step) h += '<text x="' + X(m) + '" y="868">' + N(+m.toPrecision(12)) + '</text>';
    h += '</g>';
    // personnages espacés au-dessus de leur valeur
    var items = res.map(function (r, i) { var d = +r.g >= a ? -62 : 62; return { r: r, i: i, d: d, x: X(+r.g) - d }; }).sort(function (p, q) { return p.x - q.x; });
    for (var k = 1; k < items.length; k++) if (items[k].x - items[k - 1].x < 150) items[k].x = items[k - 1].x + 150;
    if (items.length && items[0].x < 120) { var sh = 120 - items[0].x; items.forEach(function (p) { p.x += sh; }); }
    var over = items.length ? items[items.length - 1].x - 1740 : 0;
    if (over > 0) items.forEach(function (p) { p.x -= over; });
    items.forEach(function (p) {
      var c = col(p.r.bz), win = p.i === 0, px = X(+p.r.g);
      h += '<path d="M' + px + ' 802l-16-26h32z" fill="' + c + '" stroke="#1d2340" stroke-width="5" stroke-linejoin="round"/>';
      h += '<g transform="translate(' + p.x + ' 774)"><g class="pw-in" style="animation-delay:' + (an ? 0.12 * p.i : -1) + 's"><g class="' + (win ? 'pw-hop' : 'pw-idle') + '" style="animation-delay:' + (win ? (an ? '3.4s' : 'calc(var(--lp))') : 'calc(var(--lp) - ' + p.i * 0.3 + 's)') + '">' +
        '<line x1="' + p.d + '" y1="-40" x2="' + p.d + '" y2="-250" stroke="#1d2340" stroke-width="10"/><rect x="' + (p.d - 66) + '" y="-330" width="132" height="90" rx="14" fill="#fff" stroke="#1d2340" stroke-width="7"/>' +
        '<text x="' + p.d + '" y="-268" font-size="' + (String(N(p.r.g)).length > 5 ? 34 : 50) + '" text-anchor="middle" fill="#1d2340">' + N(p.r.g) + '</text>' +
        pawn(c, win ? 'win' : 'sad') + '<circle cx="' + p.d + '" cy="-60" r="16" fill="' + c + '" stroke="#1d2340" stroke-width="6"/></g></g>' +
        (p.r.p > 0 ? '<g class="m-gain" style="animation-delay:' + (an ? 3.2 : -1) + 's"><rect x="-70" y="150" width="140" height="70" rx="18" fill="' + c + '" stroke="#1d2340" stroke-width="7"/><text y="200" font-size="48" text-anchor="middle" fill="' + ink(p.r.bz) + '">+' + p.r.p + '</text></g>' : '') +
        (win ? star(-90, -260, 1, 'm-star', 0) + star(150, -300, 0.8, 'm-star', 0.4) : '') + '</g>';
    });
    var ax = X(a);
    h += '<g class="m-arrow" style="animation-delay:' + (an ? 2.4 : -1) + 's"><path d="M' + ax + ' 784 L' + (ax - 40) + ' 704 L' + (ax - 16) + ' 704 L' + (ax - 16) + ' 470 L' + (ax + 16) + ' 470 L' + (ax + 16) + ' 704 L' + (ax + 40) + ' 704 Z" fill="#ff3b5c" stroke="#1d2340" stroke-width="8" stroke-linejoin="round"/>' +
      '<rect x="' + (ax - 120) + '" y="396" width="240" height="84" rx="20" fill="#ff3b5c" stroke="#1d2340" stroke-width="8"/><text x="' + ax + '" y="454" font-size="' + (String(N(a)).length > 6 ? 36 : 48) + '" text-anchor="middle" fill="#fff">' + N(a) + '</text></g>';
    if (an) h += '<circle class="m-boom" cx="' + ax + '" cy="790" r="90" fill="none" stroke="#fff" stroke-width="14"/>';
    return h + '</svg>';
  };

  // =====================================================================================================
  // 6 · ENCHÈRES — salle des ventes
  // =====================================================================================================
  SAL._games[6].scene = function (v) {
    var s = v.st, h = '<div class="a-val"></div><div class="a-floor"></div>';
    if (s.ph === 'end') return h + endScene(v, s.order, { title: 'Podium', cf: ['#d9a441', '#fff7e6', '#2a8c4a', '#8e1b2c'] });
    var enter = nw('6q', s.q);
    h += '<div class="a-lot' + (enter ? ' in' : '') + '"><b>Lot n° ' + s.lot + '</b><div data-fit="48" data-min="26">' + E(s.q) + '</div></div>';
    var up = s.ph === 'set' ? s.cand : s.holder, bigNum = s.ph === 'set' ? s.val : s.ph === 'prove' ? s.got + '<small>/' + s.bid + '</small>' : s.bid;
    var bumpB = nw('6b', s.lot + '|' + s.bid + '|' + s.val + '|' + s.got);
    h += '<div class="a-board' + (bumpB && !enter ? ' thump' : '') + '"><b>' + bigNum + (s.ph === 'set' ? '<small>?</small>' : '') + '</b></div>';
    if (up != null) {
      var tu = team(v, up);
      h += '<div class="a-plate" style="background:' + col(up) + ';color:' + ink(up) + '">' + E(tu.n) + '</div>';
    }
    if (s.ph === 'bid' && s.holder != null && s.tm && s.tm.end) h += bar(s.tm.t0, s.tm.end, 'a-bar');
    if (s.ph === 'prove') {
      h += '<div class="a-slots">';
      for (var i = 0; i < s.bid; i++) h += '<i class="' + (i < s.got ? 'on' : '') + '">' + (i < s.got ? '✓' : i + 1) + '</i>';
      h += '</div>' + (s.tm && s.tm.end ? bar(s.tm.t0, s.tm.end, 'a-bar a-bar2') : '');
    }
    var hit = s.ph === 'rev' && nw('6rev', s.lot + s.res);
    // pupitre et marteau
    h += '<svg class="a-sc" width="1920" height="1080"><path d="M1300 520 L1660 520 L1630 800 L1330 800 Z" fill="#a0612f" stroke="#2b1a12" stroke-width="8" stroke-linejoin="round"/>' +
      '<rect x="1280" y="500" width="400" height="40" rx="10" fill="#c57d3d" stroke="#2b1a12" stroke-width="8"/><rect x="1300" y="482" width="90" height="26" rx="6" fill="#5a3a1a" stroke="#2b1a12" stroke-width="6"/>' +
      '<g transform="translate(1440 440) rotate(-30)"><g class="a-gavel' + (hit ? ' hit' : bumpB && s.ph !== 'rev' && !enter ? ' tap' : '') + '"><rect x="20" y="-11" width="190" height="22" rx="10" fill="#c57d3d" stroke="#2b1a12" stroke-width="6"/>' +
      '<rect x="-34" y="-62" width="68" height="124" rx="16" fill="#7a4a22" stroke="#2b1a12" stroke-width="7"/><rect x="-34" y="-62" width="68" height="20" rx="8" fill="#5a3416"/><rect x="-34" y="42" width="68" height="20" rx="8" fill="#5a3416"/></g></g>' +
      (hit ? '<g class="a-lines" stroke="#fff7e6" stroke-width="8" stroke-linecap="round"><line x1="1420" y1="480" x2="1380" y2="455"/><line x1="1440" y1="470" x2="1430" y2="425"/><line x1="1500" y1="480" x2="1540" y2="455"/></g>' : '');
    // pancartes
    var n = v.teams.length, gap = Math.min(300, 1080 / n), x0 = 650 - (n - 1) * gap / 2;
    v.teams.forEach(function (t, i) {
      var x = x0 + i * gap, isUp = t.bz === up, face = isUp ? (s.ph === 'set' ? s.val : s.bid) : '';
      h += '<g transform="translate(' + x + ' ' + (isUp ? 810 : 880) + ')"><g class="a-pd' + (isUp ? (s.ph === 'set' ? ' shake' : ' up') : '') + (isUp && nw('6up' + t.bz, s.lot + '|' + s.ph + '|' + up) ? ' raise' : '') + '">' +
        '<rect x="-14" y="-40" width="28" height="260" rx="10" fill="#c57d3d" stroke="#2b1a12" stroke-width="7"/><circle cx="0" cy="-110" r="100" fill="' + col(t.bz) + '" stroke="#2b1a12" stroke-width="9"/>' +
        '<circle cx="0" cy="-110" r="72" fill="#fff7e6" stroke="#2b1a12" stroke-width="6"/>' + (face !== '' ? '<text x="0" y="-78" font-size="' + (String(face).length > 2 ? 64 : 96) + '" text-anchor="middle" fill="#2b1a12" class="a-n">' + face + '</text>' : '') + '</g></g>' +
        '<g transform="translate(' + x + ' 1050)"><rect x="-120" y="-44" width="240" height="64" rx="32" fill="#2b1a12"/><text y="0" font-size="30" text-anchor="middle" fill="#fff7e6">' + E(t.n.length > 13 ? t.n.slice(0, 12) + '…' : t.n) + ' · <tspan' + sc(t) + ' fill="#ffd166">' + t.s + '</tspan></text></g>';
    });
    h += '</svg>';
    if (s.ph === 'rev') {
      var lab = s.res === 'ok' ? ['ADJUGÉ', '#2a8c4a'] : s.res === 'fail' ? ['RATÉ', '#c0202e'] : ['PASSÉ', '#6b5a50'];
      h += '<div class="a-stamp' + (hit ? ' in' : '') + '" style="background:' + lab[1] + '">' + lab[0] + '</div>';
      if (s.ex && s.ex.length) h += '<div class="a-ex"><b>On pouvait citer</b><span data-fit="34" data-min="20">' + s.ex.slice(0, 10).map(E).join(' · ') + '</span></div>';
    }
    return h;
  };

  // =====================================================================================================
  // 15 · PATATE CHAUDE — plateau, personnages, bombe
  // =====================================================================================================
  SAL._games[15].scene = function (v) {
    var s = v.st, h = '<div class="pc-sun"></div>';
    h += '<svg class="pc-sc" width="1920" height="1080"><ellipse cx="960" cy="820" rx="820" ry="230" fill="#2f8f2a" stroke="#1d2340" stroke-width="8"/><ellipse cx="960" cy="790" rx="820" ry="230" fill="#62d24f" stroke="#1d2340" stroke-width="8"/><ellipse cx="960" cy="780" rx="700" ry="180" fill="#74de5f"/>';
    if (s.ph === 'end') return h + '</svg>' + endScene(v, s.order, { title: 'Podium', pawns: true, cf: ['#ff3b5c', '#ffd21f', '#3b82f6', '#22c55e', '#fff'] });
    var n = v.teams.length, P = {};
    v.teams.forEach(function (t, i) {
      var ang = Math.PI / 2 + i * 2 * Math.PI / n, x = 960 + 650 * Math.cos(ang), y = 760 + 170 * Math.sin(ang), k = 0.8 + 0.2 * ((y - 590) / 340);
      P[t.bz] = { x: x, y: y, k: k };
    });
    // de l'arrière vers l'avant
    v.teams.slice().sort(function (p, q) { return P[p.bz].y - P[q.bz].y; }).forEach(function (t, i) {
      var p = P[t.bz], hold = t.bz === s.holder, out = t.o || (t.l != null && t.l <= 0);
      var mood = out ? 'out' : (hold && s.ph === 'boom') ? 'ko' : hold && s.ph === 'q' ? 'panic' : hold && s.ph === 'pass' ? 'win' : 'ok';
      h += '<g transform="translate(' + p.x.toFixed(0) + ' ' + p.y.toFixed(0) + ') scale(' + p.k.toFixed(2) + ')"><g class="' + (out ? 'pc-out' : hold && s.ph === 'q' ? 'pc-hold' : '') + '"><g class="pw-idle" style="animation-delay:calc(var(--lp) - ' + (i * 0.3) + 's)">' + pawn(col(t.bz), mood) + '</g></g>';
      var L = t.l == null ? 0 : t.l, mx = Math.max(L, mem['15mx'] || 3);
      mem['15mx'] = mx;
      for (var k = 0; k < mx; k++) h += heart(-((mx - 1) * 46) / 2 + k * 46, -210, k < L);
      h += '<text y="62" font-size="38" text-anchor="middle" fill="#1d2340" class="pc-nm">' + E(t.n) + '</text></g>';
    });
    var hp = P[s.holder] || { x: 960, y: 700, k: 1 }, prev = mem['15h'], moved = prev != null && prev !== s.holder && P[prev];
    mem['15h'] = s.holder;
    var bx = hp.x, by = hp.y - 230 * hp.k;
    if (s.ph === 'boom') {
      var nb = nw('15b', s.holder + '|' + (team(v, s.holder).l));
      h += '<g transform="translate(' + bx + ' ' + (by + 60) + ')"><g class="pc-boom' + (nb ? ' in' : '') + '"><path d="M0-200L40-90 150-150 100-40 210 0 100 40 150 150 40 90 0 200-40 90-150 150-100 40-210 0-100-40-150-150-40-90Z" fill="#ffd21f" stroke="#1d2340" stroke-width="10" stroke-linejoin="round"/>' +
        '<path d="M0-120L24-54 90-90 60-24 126 0 60 24 90 90 24 54 0 120-24 54-90 90-60 24-126 0-60-24-90-90-24-54Z" fill="#ff7a00"/><text y="24" font-size="80" text-anchor="middle" fill="#fff" stroke="#1d2340" stroke-width="6" paint-order="stroke">BOUM</text></g></g>';
    } else {
      var fly = moved ? ' style="--dx:' + (P[prev].x - hp.x).toFixed(0) + 'px;--dy:' + ((P[prev].y - 230 * P[prev].k) - by).toFixed(0) + 'px"' : '';
      h += '<g transform="translate(' + bx.toFixed(0) + ' ' + by.toFixed(0) + ')"><g class="pc-fly' + (moved ? ' go' : '') + '"' + fly + '><g class="pc-bomb" data-pulse="' + Math.round(s.tm && s.tm.boom || 0) + '">' +
        '<circle cx="0" cy="0" r="78" fill="#2a2d3e" stroke="#1d2340" stroke-width="8"/><ellipse cx="-28" cy="-30" rx="22" ry="14" fill="#fff" opacity=".55" transform="rotate(-35 -28 -30)"/>' +
        '<rect x="-22" y="-98" width="44" height="26" rx="6" fill="#585d78" stroke="#1d2340" stroke-width="6"/><path d="M0-98C4-130 40-140 54-126" fill="none" stroke="#c9a56b" stroke-width="9" stroke-linecap="round"/>' +
        '<g transform="translate(58 -130)"><path class="pc-spark" d="M0-30L8-8 30 0 8 8 0 30-8 8-30 0-8-8Z" fill="#ffd21f" stroke="#ff7a00" stroke-width="4"/></g></g></g></g>';
    }
    h += '</svg>';
    var ht = team(v, s.holder);
    if (s.ph === 'q') h += '<div class="pc-who" style="background:' + col(s.holder) + ';color:' + ink(s.holder) + '">' + E(ht.n) + '</div><div class="pc-panel' + (nw('15q', s.q) ? ' in' : '') + '"><div data-fit="58" data-min="28">' + E(s.q) + '</div></div>';
    if (s.ph === 'pass') h += '<div class="pc-panel ok' + (nw('15p', s.holder + '|' + s.tm.boom) ? ' in' : '') + '"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#22c55e" stroke="#1d2340" stroke-width="4"/><path d="M18 33l10 10 18-20" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><div>Juste ! Buzze pour passer la bombe</div></div>';
    if (s.ph === 'boom') h += '<div class="pc-panel bad' + (nw('15bb', s.holder + '|' + ht.l) ? ' in' : '') + '"><div>' + E(ht.n) + ' perd une vie</div></div>';
    return h;
  };

  // ---- styles ----------------------------------------------------------------------------------------------
  var F = function (fam, file, w) { return "@font-face{font-family:'" + fam + "';src:url(fonts/" + file + ".woff2) format('woff2');font-weight:" + w + ";font-display:swap}"; };
  var CSS = [
    F('ScM', 'montserrat-700', 700), F('ScM', 'montserrat-800', 800), F('ScM', 'montserrat-900', 900), F('ScA', 'anton', 400), F('ScL', 'lilita', 400), F('ScK', 'marker', 400), F('ScF', 'fredoka-600', 600),
    // cadre commun
    '.sl-scr.sc{padding:0;gap:0;overflow:hidden;background:#000;box-shadow:none;border-radius:16px}',
    '.sl-scr.sc26{background:#46178f}.sl-scr.sc8{background:#0d4f8b}.sl-scr.sc2{background:#f3e4c8}.sl-scr.sc5{background:#ff6b4a}.sl-scr.sc7{background:#a9e4ff}.sl-scr.sc6{background:#7a1626}.sl-scr.sc15{background:#2a9ff0}',
    '.sl-scr.sc .sc-cv{position:absolute;left:50%;top:50%;width:1920px;height:1080px;transform-origin:50% 50%;overflow:hidden;font-weight:400}',
    '.sc .sc-cv *{box-sizing:border-box}.sc .sc-hid{display:none!important}',
    '.sc .sl-timer{position:absolute;overflow:hidden}.sc .sl-timer i{display:block;width:100%;height:100%;transform-origin:left center}',
    '.sc [data-fit]{overflow:hidden}',
    '.sc .sc-s.bump{animation:scbump .55s ease-out}',
    '@keyframes scbump{35%{transform:scale(1.3)}}',
    // surcouche du mode sans admin
    '.sc .sc-sjw{position:absolute;inset:0;z-index:30;display:flex;align-items:flex-end;justify-content:center;padding-bottom:40px}',
    '.sc .sc-sjw.self{align-items:center;padding:0;background:rgba(0,0,0,.55)}',
    '.sc .sc-sjw.say .sl-sj{width:1100px;padding:24px 50px;gap:10px}',
    '.sc .sc-sjw .sl-sj{position:relative;inset:auto;width:1400px;max-width:1400px;background:var(--sjbg,#fff);color:var(--sjink,#222);border-radius:30px;padding:34px 60px;gap:16px;box-shadow:0 12px 0 rgba(0,0,0,.3);font-family:inherit;text-align:center}',
    '.sc .sc-sjw .sl-sjt{font-size:60px;color:inherit}.sc .sc-sjw .sl-sjs{font-size:34px;color:inherit;opacity:.8}.sc .sc-sjw .sl-sjs b{color:inherit}',
    '.sc .sc-sjw .sl-sjq{font-size:38px;color:inherit;opacity:.7;max-width:none}.sc .sc-sjw .sl-sjl{font-size:30px;color:inherit;opacity:.7}.sc .sc-sjw .sl-sja{font-size:110px;color:var(--sjacc,#26890c)}',
    '.sc .sc-sjw .sl-timer{position:relative;width:100%;height:18px;border-radius:9px;background:rgba(0,0,0,.12)}.sc .sc-sjw .sl-timer i{border-radius:9px;background:var(--sjacc,#26890c)!important}',
    // podium de fin
    '.sc .sc-end{position:absolute;inset:0}',
    '.sc .sc-mm{display:flex;gap:4px;justify-content:center;align-items:flex-end;margin-bottom:12px}.sc .sc-mm span{display:flex;flex-direction:column;align-items:center}.sc .sc-mm em{font:800 36px/1.1 system-ui,sans-serif;font-style:normal;color:#fff;background:rgba(10,14,40,.74);border-radius:22px;padding:2px 14px;margin-top:4px;text-shadow:0 2px 0 rgba(0,0,0,.45);max-width:var(--mw,210px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sc .sc-mm em{font-size:calc(var(--mw,210px)*.2 + 8px)}.sc .sc-more{align-self:center;font:900 34px/1 system-ui,sans-serif;color:#fff;background:rgba(10,14,40,.74);border-radius:20px;padding:6px 12px}',
    '.sc .sc-endt{position:absolute;left:50%;top:34px;translate:-50% 0;padding:10px 56px;white-space:nowrap;font-size:56px;z-index:2}',
    '.sc .sc-col{position:absolute;bottom:0;width:380px;display:flex;flex-direction:column;align-items:center}',
    '.sc .sc-col.nwc{animation:scgrow .9s cubic-bezier(.2,1.3,.4,1) both}',
    '@keyframes scgrow{from{transform:translateY(760px)}}',
    '.sc .sc-nm{display:flex;flex-direction:column;align-items:center;padding:12px 30px;font-size:44px;margin-bottom:22px;white-space:nowrap;max-width:420px;overflow:hidden;text-overflow:ellipsis}.sc .sc-nm small{font-size:28px;opacity:.7}',
    '.sc .sc-bk{width:100%;display:flex;justify-content:center;padding-top:30px}',
    '.sc .sc-md{width:120px;height:120px;border-radius:50%;display:grid;place-items:center;font-size:66px;color:#fff}.sc .sc-md.m0{background:#f2b705}.sc .sc-md.m1{background:#a7b1c2}.sc .sc-md.m2{background:#c27a3a}',
    '.sc .sc-oth{position:absolute;right:50px;bottom:40px;display:flex;flex-direction:column;gap:12px;align-items:flex-end}.sc .sc-oth span{padding:10px 24px;font-size:34px}',
    '.sc .sc-cf{position:absolute;inset:0;pointer-events:none;overflow:hidden}.sc .sc-cf i{position:absolute;top:-40px;width:18px;height:30px;animation:scfall 3s linear infinite}',
    '@keyframes scfall{to{transform:translateY(1200px) rotate(720deg)}}',
    '.sc .sc-cpw{display:block;margin-bottom:-10px}',
    // boucles continues : calées sur l'horloge (--lp) pour ne pas sauter à chaque redessin
    '.sc .pw-idle{transform-box:fill-box;transform-origin:50% 100%;animation:scidle 1.1s ease-in-out infinite alternate;animation-delay:var(--lp)}',
    '@keyframes scidle{to{transform:scaleY(.94) scaleX(1.03)}}',
    '.sc .pw-hop{animation:schop .42s cubic-bezier(.3,0,.6,1) infinite alternate}',
    '@keyframes schop{to{transform:translateY(-60px)}}',
    '.sc .pw-in{animation:scland .6s cubic-bezier(.3,1.6,.5,1) both}',
    '@keyframes scland{from{transform:translateY(-900px)}}',

    // ===== 26 et 8 : Kahoot ====================================================================
    '.sc26 .sc-cv,.sc8 .sc-cv{font-family:ScM,sans-serif;font-weight:800;color:#333;--sjbg:#fff;--sjink:#333;--sjacc:#26890c}',
    '.sc26 .sc-cv{background:#46178f}.sc8 .sc-cv{background:#0d4f8b}',
    '.sc .k-bg i{position:absolute;background:rgba(255,255,255,.07);animation:scspin 50s linear infinite;animation-delay:var(--lp)}',
    '.sc .k-bg .a{left:-180px;top:440px;width:560px;height:560px;border-radius:50%}.sc .k-bg .b{right:-140px;top:-140px;width:480px;height:480px;rotate:22deg}.sc .k-bg .c{left:1160px;top:760px;width:320px;height:320px;rotate:45deg}',
    '@keyframes scspin{to{rotate:360deg}}',
    '.sc .k-q{position:absolute;left:0;right:0;top:0;height:180px;background:#fff;box-shadow:0 6px 0 rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;padding:0 120px}',
    '.sc .k-q>div{max-height:160px;width:100%;text-align:center;line-height:1.15;font-weight:800}',
    '.sc .k-q.in{animation:sckdrop .55s cubic-bezier(.2,1.5,.4,1) both}',
    '@keyframes sckdrop{from{transform:translateY(-200px)}}',
    '.sc .k-tm{position:absolute;left:110px;top:300px;width:190px;height:190px;border-radius:50%;background:#864cbf;color:#fff;display:grid;place-items:center;font-weight:900;font-size:92px}',
    '.sc8 .k-tm{background:#1f6fb5}',
    '.sc .k-no{position:absolute;right:110px;top:320px;color:#fff;text-align:center;font-weight:800;font-size:34px}.sc .k-no b{display:block;font-size:96px;line-height:1;font-weight:900}',
    '.sc .k-mid{position:absolute;left:500px;right:500px;top:240px;height:420px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px}',
    '.sc .k-wait svg{width:300px;height:300px}.sc .k-dome{transform-box:fill-box;transform-origin:50% 100%;animation:sckdome 1s ease-in-out infinite;animation-delay:var(--lp)}',
    '@keyframes sckdome{50%{transform:scaleY(.82)}}',
    '.sc .k-who,.sc .k-ans{background:#fff;box-shadow:0 8px 0 rgba(0,0,0,.2);padding:30px 50px;text-align:center}',
    '.sc .k-who h2{margin:0;font-size:84px;font-weight:900;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc .k-sh{width:160px;height:160px;border-radius:12px;display:grid;place-items:center;box-shadow:inset 0 -10px 0 rgba(0,0,0,.25)}.sc .k-sh svg{width:96px;height:96px}',
    '.sc .k-ans svg{width:110px;height:110px;flex:none}.sc .k-ans>div{width:100%;max-height:240px;font-weight:900;line-height:1.1;color:#26890c}',
    '.sc .pop{animation:sckpop .45s cubic-bezier(.2,1.6,.4,1) both}',
    '@keyframes sckpop{from{transform:scale(.4);opacity:0}}',
    '.sc .k-grid{position:absolute;left:40px;right:40px;display:grid;gap:16px}',
    '.sc .k-t{border-radius:6px;display:flex;align-items:center;gap:30px;padding:0 40px;font-size:50px;font-weight:800;box-shadow:inset 0 -10px 0 rgba(0,0,0,.25);transition:opacity .2s,transform .2s;min-width:0}',
    '.sc .k-t svg{width:84px;height:84px;flex:none}.sc .k-t span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sc .k-t em{font-style:normal;font-weight:900;font-size:62px}',
    '.sc .k-t .k-x{width:54px;height:54px;opacity:.9}',
    '.sc .k-t.in{animation:sckup .5s cubic-bezier(.2,1.4,.4,1) both}',
    '@keyframes sckup{from{transform:translateY(420px)}}',
    '.sc .k-t.dim{opacity:.35}.sc .k-t.on{transform:scale(1.03);outline:8px solid #fff;outline-offset:-8px}',
    // podium (8)
    '.sc .p-sub{position:absolute;left:50%;top:205px;translate:-50% 0;color:#fff;font-size:34px;white-space:nowrap}',
    '.sc .p-steps{position:absolute;left:50%;top:262px;translate:-50% 0;display:flex;gap:14px}.sc .p-steps i{width:120px;height:14px;border-radius:7px;background:rgba(255,255,255,.25)}.sc .p-steps i.on{background:#fff}.sc .p-steps i.cur{background:#ffd23f}',
    '.sc .p-tm{top:380px;width:170px;height:170px;font-size:82px;left:90px}',
    '.sc .p-ans{position:absolute;left:360px;right:360px;top:330px;height:120px;background:#26890c;color:#fff;border-radius:8px;box-shadow:0 6px 0 rgba(0,0,0,.2);display:flex;align-items:center;gap:30px;padding:0 40px}',
    '.sc .p-ans svg{width:72px;height:72px;flex:none}.sc .p-ans circle{fill:#fff}.sc .p-ans path{stroke:#26890c}.sc .p-ans span{flex:1;max-height:110px;line-height:1.1;font-weight:900;display:flex;align-items:center}',
    '.sc .p-list{position:absolute;left:360px;right:360px;top:330px;display:flex;flex-direction:column;gap:16px}',
    '.sc .p-hd{position:absolute;left:50%;top:60px;translate:-50% 0;background:#fff;border-radius:10px;padding:18px 60px;font-weight:900;font-size:58px;box-shadow:0 6px 0 rgba(0,0,0,.2);white-space:nowrap}',
    '.sc .p-hd.in{animation:sckdrop .5s cubic-bezier(.2,1.5,.4,1) both}',
    '.sc .p-row{position:relative;height:116px;background:#fff;border-radius:8px;box-shadow:0 6px 0 rgba(0,0,0,.2);display:flex;align-items:center;gap:30px;padding:0 40px;font-weight:800;font-size:50px;transition:transform .2s}',
    '.sc .p-row span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sc .p-row em{font-style:normal;font-weight:900;font-size:58px;min-width:70px;text-align:right}',
    '.sc .p-d{width:54px;height:54px;border-radius:50%;flex:none;box-shadow:inset 0 -6px 0 rgba(0,0,0,.2),0 0 0 3px rgba(0,0,0,.12)}',
    '.sc .p-ok,.sc .p-x{width:66px;height:66px;flex:none}',
    '.sc .p-row.on{background:var(--tc);color:var(--ti);transform:scale(1.04)}.sc .p-row.dim{opacity:.45}',
    '.sc .p-sd{background:#e21b3c;color:#fff;border-radius:30px;padding:6px 22px;font-size:30px}',
    '.sc .p-row.in{animation:scpin .45s cubic-bezier(.2,1.4,.4,1) both}',
    '@keyframes scpin{from{transform:translateX(1400px)}}',
    '.sc .p-row.ko{background:#e21b3c;color:#fff}.sc .p-row.ko.in{animation:scpin .45s cubic-bezier(.2,1.4,.4,1) both,scshake .3s 1.4s 2,scgone .6s ease-in 2.4s both}',
    '@keyframes scshake{25%{translate:-14px 0}75%{translate:14px 0}}',
    '@keyframes scgone{to{transform:translateY(700px) rotate(8deg);opacity:0}}',
    '.sc26 .sc-endt,.sc8 .sc-endt{background:#fff;border-radius:10px;font-weight:900;box-shadow:0 6px 0 rgba(0,0,0,.2)}',
    '.sc26 .sc-nm,.sc8 .sc-nm{background:#fff;border-radius:8px;font-weight:900;box-shadow:0 6px 0 rgba(0,0,0,.2)}',
    '.sc26 .sc-bk,.sc8 .sc-bk{background:#7b3fc4;border-radius:8px 8px 0 0;box-shadow:inset -18px 0 0 rgba(0,0,0,.15)}',
    '.sc .sc-md{box-shadow:inset 0 -8px 0 rgba(0,0,0,.2)}',
    '.sc26 .sc-oth span,.sc8 .sc-oth span{background:#fff;border-radius:8px}',

    // ===== 2 : rétro ===========================================================================
    '.sc2 .sc-cv{background:#f3e4c8;color:#4a2a1c;font-family:ScF,sans-serif;font-weight:600;--sjbg:#fff8ea;--sjink:#4a2a1c;--sjacc:#e8743b}',
    '.sc .r-str{position:absolute;left:-300px;right:-300px;top:330px;height:360px;rotate:-8deg;display:flex;flex-direction:column}.sc .r-str i{flex:1}',
    '.sc .r-str i:nth-child(1){background:#e8743b}.sc .r-str i:nth-child(2){background:#f2b43a}.sc .r-str i:nth-child(3){background:#2a8c8c}.sc .r-str i:nth-child(4){background:#6b3a2a}',
    '.sc .r-logo{position:absolute;left:70px;top:40px;font-size:96px;color:#e8743b;text-shadow:5px 5px 0 #4a2a1c}',
    '.sc .r-cat{position:absolute;left:80px;top:192px;background:#fff8ea;border:6px solid #4a2a1c;border-radius:40px;padding:6px 30px;font-size:40px;rotate:-3deg;max-width:560px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc .r-sub{position:absolute;left:430px;top:62px;background:#4a2a1c;color:#f3e4c8;border-radius:40px;padding:8px 30px;font-size:36px}',
    '.sc .r-val{position:absolute;left:150px;top:320px;width:400px;height:400px;border-radius:50%;background:#4a2a1c;border:14px solid #f2b43a;box-shadow:0 0 0 12px #4a2a1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f3e4c8;transition:border-color .2s}',
    '.sc .r-val b{font-size:220px;line-height:.9;color:#f2b43a;font-weight:600}.sc .r-val small{font-size:42px}',
    '.sc .r-val.who{border-color:var(--tc)}.sc .r-val.thump{animation:scthump .4s ease}',
    '@keyframes scthump{50%{scale:1.12}}',
    '.sc .r-who{position:absolute;left:110px;top:760px;width:480px;text-align:center;border:7px solid #4a2a1c;border-radius:50px;padding:10px 20px;font-size:52px;box-shadow:8px 8px 0 #4a2a1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc .r-bar{left:150px;top:780px;width:400px;height:30px;border-radius:15px;background:#4a2a1c;border:5px solid #4a2a1c}.sc .r-bar i{background:#f2b43a!important;border-radius:12px}',
    '.sc .r-stack{position:absolute;left:680px;top:110px;width:1180px;display:flex;flex-direction:column;gap:14px}',
    '.sc .r-cd{position:relative;height:138px;background:#fff8ea;border:8px solid #4a2a1c;border-radius:30px;box-shadow:12px 12px 0 #4a2a1c;padding:0 40px 0 150px;display:flex;align-items:center}',
    '.sc .r-cd span{display:block;width:100%;max-height:128px;line-height:1.06}',
    '.sc .r-cd i{position:absolute;left:28px;top:50%;margin-top:-46px;width:92px;height:92px;border-radius:50%;background:#2a8c8c;color:#fff8ea;font-style:normal;display:grid;place-items:center;font-size:54px}',
    '.sc .r-cd.fall{animation:scrfall .8s cubic-bezier(.3,1.5,.5,1) both}',
    '@keyframes scrfall{from{transform:translateY(-1100px) rotate(-12deg)}}',
    '.sc .r-gh{border-style:dashed;background:transparent;box-shadow:none;color:#b89a70}.sc .r-gh i{background:#d9c3a0}',
    '.sc .r-rep{background:#e8743b;color:#fff8ea;padding:0 40px;text-align:center;height:150px}.sc .r-rep span{max-height:130px}',
    '.sc .r-tm{position:absolute;left:0;right:0;bottom:0;height:170px;background:#4a2a1c;display:flex;justify-content:center;gap:18px;align-items:center;padding:0 30px}',
    '.sc .r-tm div{display:flex;align-items:center;gap:14px;background:#f3e4c8;border-radius:60px;padding:12px 14px 12px 24px;font-size:38px;min-width:0;flex:0 1 auto;transition:transform .2s}',
    '.sc .r-tm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:320px;min-width:0}',
    '.sc .r-tm b{width:78px;height:78px;border-radius:50%;display:grid;place-items:center;background:#f2b43a;font-size:44px;font-weight:600;flex:none}',
    '.sc .r-tm u{width:30px;height:30px;border-radius:50%;border:4px solid #4a2a1c;flex:none}',
    '.sc .r-tm .on{background:var(--tc);color:var(--ti);transform:scale(1.08)}.sc .r-tm .dim{opacity:.4}.sc .r-tm .win b{background:#2a8c8c;color:#fff8ea}',
    '.sc2 .sc-endt{background:#4a2a1c;color:#f2b43a;border-radius:50px}',
    '.sc2 .sc-nm{background:#fff8ea;border:6px solid #4a2a1c;border-radius:40px;box-shadow:8px 8px 0 #4a2a1c}',
    '.sc2 .sc-bk{background:#4a2a1c;border:10px solid #f2b43a;border-bottom:0;border-radius:24px 24px 0 0}',
    '.sc2 .sc-oth span{background:#fff8ea;border:5px solid #4a2a1c;border-radius:40px}',

    // ===== 5 : dessiné au feutre ================================================================
    '.sc5 .sc-cv{background:#ff6b4a;color:#1a1a1a;font-family:ScK,sans-serif;--sjbg:#fff;--sjink:#1a1a1a;--sjacc:#1a1a1a}',
    '.sc .d-dood{position:absolute;left:0;top:0;filter:url(#scw1)}',
    '.sc .d-title{position:absolute;left:70px;top:44px;font-size:84px;color:#fff;transform:rotate(-4deg);text-shadow:6px 6px 0 #1a1a1a;filter:url(#scw2)}',
    '.sc .d-theme{position:absolute;right:90px;top:60px;background:#ffe14d;border:6px solid #1a1a1a;padding:10px 34px;font-size:52px;rotate:5deg;box-shadow:10px 10px 0 #1a1a1a;filter:url(#scw2);max-width:760px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc .d-pts{position:absolute;right:120px;top:190px;background:#fff;border:5px solid #1a1a1a;padding:4px 24px;font-size:40px;rotate:-4deg;box-shadow:7px 7px 0 #1a1a1a;filter:url(#scw2)}',
    '.sc .d-row{position:absolute;left:0;right:0;top:300px;height:340px;display:flex;justify-content:center;align-items:center}',
    '.sc .d-c{flex:none;background:#fff;border:7px solid #1a1a1a;border-radius:14px;box-shadow:12px 12px 0 #1a1a1a;display:grid;place-items:center;line-height:1;filter:url(#scw2);animation:scwig 2s ease-in-out infinite alternate}',
    '.sc .d-c:nth-child(odd){rotate:-3deg}.sc .d-c:nth-child(even){rotate:3deg}',
    '.sc .d-c.h{background:#2b2b2b;color:#ff6b4a}',
    '.sc .d-c.flip{animation:scflip .7s cubic-bezier(.2,1.5,.4,1) both,scwig 2s ease-in-out infinite alternate}',
    '.sc .d-row.rev .d-c{background:#ffe14d}',
    '.sc .d-sp{flex:none;display:grid;place-items:center;font-size:90px;color:#fff}',
    '@keyframes scflip{from{transform:rotateY(90deg) scale(1.3)}}',
    '@keyframes scwig{to{transform:rotate(2deg)}}',
    '.sc .d-bar{left:460px;top:690px;width:1000px;height:22px;border-radius:11px;background:rgba(0,0,0,.15);filter:url(#scw2)}.sc .d-bar i{background:#1a1a1a!important;border-radius:11px}',
    '.sc .d-pl{position:absolute;bottom:30px;left:0;right:0;display:flex;justify-content:center;gap:70px}',
    '.sc .d-p{display:flex;flex-direction:column;align-items:center;font-size:42px;color:#fff;text-shadow:4px 4px 0 #1a1a1a;max-width:300px}',
    '.sc .d-p span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px}',
    '.sc .d-p svg{display:block;filter:url(#scw2);animation:scbob 1s ease-in-out infinite alternate}',
    '.sc .d-p b{font-size:64px;font-weight:400}',
    '@keyframes scbob{to{transform:translateY(-12px)}}',
    '.sc .d-p.on svg{animation:scjump .35s ease-in-out infinite alternate}.sc .d-p.on span{background:#ffe14d;color:#1a1a1a;text-shadow:none;padding:0 12px}',
    '.sc .d-p.lk{opacity:.55}',
    '@keyframes scjump{to{transform:translateY(-34px) rotate(6deg)}}',
    '.sc5 .sc-endt{color:#fff;text-shadow:6px 6px 0 #1a1a1a;filter:url(#scw2)}',
    '.sc5 .sc-nm{background:#fff;border:6px solid #1a1a1a;box-shadow:10px 10px 0 #1a1a1a;filter:url(#scw2)}',
    '.sc5 .sc-bk{background:#fff;border:8px solid #1a1a1a;border-bottom:0;filter:url(#scw2)}',
    '.sc5 .sc-md{color:#1a1a1a;border:6px solid #1a1a1a}',
    '.sc5 .sc-oth span{background:#fff;border:5px solid #1a1a1a}',

    // ===== 7 et 15 : univers des personnages =====================================================
    '.sc7 .sc-cv,.sc15 .sc-cv{font-family:ScL,sans-serif;color:#1d2340;--sjbg:#fff;--sjink:#1d2340;--sjacc:#22a83a}',
    '.sc7 .sc-cv{background:#a9e4ff}',
    '.sc .m-sky{position:absolute;inset:0;background:linear-gradient(#5cc8ff 0%,#a9e4ff 55%,#ffe1b8 100%)}',
    '.sc .m-cl{position:absolute;background:#fff;border-radius:100px;height:70px;box-shadow:40px -30px 0 10px #fff,90px 0 0 0 #fff;animation:scdrift 20s linear infinite alternate;animation-delay:var(--lp)}',
    '@keyframes scdrift{to{transform:translateX(300px)}}',
    '.sc .m-hill,.sc .m-sc,.sc .pc-sc,.sc .a-sc{position:absolute;left:0;top:0}',
    '.sc .m-panel,.sc .pc-panel{position:absolute;left:300px;right:300px;top:36px;height:190px;background:#fff;border:8px solid #1d2340;border-radius:34px;box-shadow:0 12px 0 #1d2340;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 60px}',
    '.sc .m-panel>div,.sc .pc-panel>div{width:100%;max-height:170px;line-height:1.1}',
    '.sc .m-u{position:absolute;right:30px;bottom:-34px;background:#ffd21f;border:6px solid #1d2340;border-radius:24px;padding:2px 24px;font-size:38px}',
    '.sc .m-panel.in,.sc .pc-panel.in{animation:scbounce .6s cubic-bezier(.2,1.7,.4,1) both}',
    '@keyframes scbounce{from{transform:scale(.3);opacity:0}}',
    '.sc .m-clock{position:absolute;right:60px;top:280px;width:150px;height:150px;border-radius:50%;background:#fff;border:8px solid #1d2340;box-shadow:0 8px 0 #1d2340;display:grid;place-items:center;font-size:70px}',
    '.sc .pw-in{transform-box:fill-box}',
    '.sc .m-arrow{animation:scadrop .5s cubic-bezier(.6,0,1,1) both}',
    '@keyframes scadrop{from{transform:translateY(-1100px)}}',
    '.sc .m-boom{transform-box:fill-box;transform-origin:50% 50%;animation:scboom .5s ease-out 2.9s both}',
    '@keyframes scboom{from{transform:scale(0);opacity:1}to{transform:scale(1.6);opacity:0}}',
    '.sc .m-star{transform-box:fill-box;transform-origin:50% 50%;animation:scstar 1s linear infinite}',
    '@keyframes scstar{0%{transform:scale(0) rotate(0)}50%{transform:scale(1) rotate(90deg)}100%{transform:scale(0) rotate(180deg)}}',
    '.sc .m-gain{animation:scbounce .4s cubic-bezier(.2,1.7,.4,1) both}',
    '.sc15 .sc-cv{background:#2fa8f5}',
    '.sc .pc-sun{position:absolute;left:50%;top:62%;width:3200px;height:3200px;margin:-1600px;border-radius:50%;background:repeating-conic-gradient(#3db7ff 0 10deg,#2a9ff0 10deg 20deg);animation:scspin 40s linear infinite;animation-delay:var(--lp)}',
    '.sc .pc-panel{left:360px;right:360px;top:74px;height:180px}',
    '.sc .pc-panel.ok,.sc .pc-panel.bad{gap:30px}.sc .pc-panel.ok svg{width:110px;height:110px;flex:none}.sc .pc-panel.ok>div,.sc .pc-panel.bad>div{font-size:56px;width:auto}',
    '.sc .pc-panel.bad{background:#ff3b5c;color:#fff}',
    '.sc .pc-who{position:absolute;left:400px;top:14px;z-index:2;border:6px solid #1d2340;border-radius:24px;padding:4px 26px;font-size:38px;box-shadow:0 6px 0 #1d2340;max-width:700px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc .pc-hold{animation:scpanic .18s ease-in-out infinite alternate}',
    '@keyframes scpanic{from{transform:translateX(-4px) rotate(-2deg)}to{transform:translateX(4px) rotate(2deg)}}',
    '.sc .pc-out{transform:rotate(80deg) translate(-40px,20px);opacity:.75}',
    '.sc .pc-drop{animation:scsweat .8s ease-in infinite}',
    '@keyframes scsweat{from{transform:translate(0,0);opacity:1}to{transform:translate(10px,40px);opacity:0}}',
    '.sc .pc-bomb{transform-box:fill-box;transform-origin:50% 100%;animation:schopb .45s cubic-bezier(.3,0,.6,1) infinite alternate}',
    '@keyframes schopb{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-26px) rotate(6deg)}}',
    '.sc .pc-fly.go{animation:scfly .5s cubic-bezier(.3,0,.4,1) both}',
    '@keyframes scfly{0%{transform:translate(var(--dx),var(--dy))}50%{transform:translate(calc(var(--dx)/2),calc(var(--dy)/2 - 160px))}100%{transform:translate(0,0)}}',
    '.sc .pc-spark{transform-box:fill-box;transform-origin:50% 50%;animation:scflick .12s steps(2) infinite}',
    '@keyframes scflick{50%{transform:scale(.6) rotate(30deg)}}',
    '.sc .pc-boom.in{animation:scexpl .5s cubic-bezier(.2,1.8,.4,1) both}',
    '@keyframes scexpl{from{transform:scale(0) rotate(-30deg)}}',
    '.sc .pc-nm,.sc .m-nm{paint-order:stroke;stroke:#fff;stroke-width:8px}',
    '.sc7 .sc-endt,.sc15 .sc-endt{background:#fff;border:8px solid #1d2340;border-radius:34px;box-shadow:0 10px 0 #1d2340}',
    '.sc7 .sc-nm,.sc15 .sc-nm{background:#fff;border:6px solid #1d2340;border-radius:24px;box-shadow:0 6px 0 #1d2340;margin-bottom:12px}',
    '.sc7 .sc-bk,.sc15 .sc-bk{background:#ffd166;border:8px solid #1d2340;border-bottom:0;border-radius:20px 20px 0 0}',
    '.sc7 .sc-md,.sc15 .sc-md{border:6px solid #1d2340}',
    '.sc7 .sc-oth span,.sc15 .sc-oth span{background:#fff;border:5px solid #1d2340;border-radius:20px}',

    // ===== 6 : salle des ventes ===================================================================
    '.sc6 .sc-cv{background:repeating-linear-gradient(90deg,#8e1b2c 0 80px,#7a1626 80px 160px);color:#2b1a12;font-family:ScF,sans-serif;font-weight:600;--sjbg:#fff7e6;--sjink:#2b1a12;--sjacc:#2a8c4a}',
    '.sc .a-val{position:absolute;left:0;right:0;top:0;height:120px;background:radial-gradient(circle at 60px -20px,#a8243a 70px,transparent 71px) 0 0/120px 120px repeat-x}',
    '.sc .a-floor{position:absolute;left:0;right:0;bottom:0;height:300px;background:#3b2418;border-top:10px solid #2b1a12}',
    '.sc .a-lot{position:absolute;left:360px;right:360px;top:60px;height:170px;background:#fff7e6;border:8px solid #2b1a12;border-radius:22px;box-shadow:0 10px 0 #2b1a12;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 50px}',
    '.sc .a-lot>div{width:100%;max-height:140px;line-height:1.1}',
    '.sc .a-lot b{position:absolute;left:40px;top:-30px;background:#d9a441;border:6px solid #2b1a12;border-radius:20px;padding:0 22px;font-size:32px;font-weight:600}',
    '.sc .a-lot.in{animation:scbounce .5s cubic-bezier(.2,1.6,.4,1) both}',
    '.sc .a-board{position:absolute;left:700px;top:310px;width:520px;height:300px;background:#2b1a12;border-radius:26px;border:14px solid #d9a441;box-shadow:inset 0 0 0 8px #2b1a12,0 10px 0 #5a3a12;display:grid;place-items:center;font-family:ScA,sans-serif;color:#ffd166}',
    '.sc .a-board b{font-size:210px;line-height:1;font-weight:400}.sc .a-board small{font-size:110px;opacity:.75}',
    '.sc .a-board.thump{animation:scthump .35s ease}',
    '.sc .a-plate{position:absolute;z-index:2;left:760px;top:262px;width:400px;text-align:center;border:7px solid #2b1a12;border-radius:16px;padding:6px 10px;font-size:44px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sc .a-bar{left:700px;top:650px;width:520px;height:28px;border-radius:14px;background:#2b1a12;border:5px solid #2b1a12}.sc .a-bar i{background:#d9a441!important;border-radius:10px}',
    '.sc .a-bar2{top:650px}',
    '.sc .a-slots{position:absolute;left:40px;top:280px;width:600px;min-height:200px;background:#fff7e6;border:7px solid #2b1a12;border-radius:20px;padding:24px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:12px}',
    '.sc .a-slots i{width:78px;height:78px;border-radius:50%;background:#fff7e6;border:6px solid #2b1a12;display:grid;place-items:center;font-style:normal;font-size:38px}',
    '.sc .a-slots i.on{background:#2a8c4a;color:#fff}',
    '.sc .a-pd{transform-box:fill-box;transform-origin:50% 100%}',
    '.sc .a-pd.up{animation:scwave .5s ease-in-out infinite alternate;animation-delay:var(--lp)}.sc .a-pd.up.raise{animation:scraise .35s cubic-bezier(.2,1.6,.4,1) both,scwave .5s ease-in-out .35s infinite alternate}',
    '.sc .a-pd.shake{animation:scwig2 .15s ease-in-out infinite alternate}',
    '@keyframes scraise{from{transform:translateY(160px)}}@keyframes scwave{to{transform:rotate(6deg)}}@keyframes scwig2{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}',
    '.sc .a-n{font-family:ScA,sans-serif}',
    '.sc .a-gavel{transform-origin:210px 0}.sc .a-gavel.hit{animation:schit .5s cubic-bezier(.6,0,1,1) both}.sc .a-gavel.tap{animation:schit .3s cubic-bezier(.6,0,1,1) both}',
    '@keyframes schit{0%{transform:rotate(45deg)}100%{transform:rotate(0)}}',
    '.sc .a-lines{transform-box:fill-box;transform-origin:50% 50%;animation:scfl .4s .5s both}@keyframes scfl{0%{opacity:1;transform:scale(.6)}100%{opacity:0;transform:scale(1.3)}}',
    '.sc .a-stamp{position:absolute;left:1000px;top:230px;font-family:ScA,sans-serif;font-size:96px;color:#fff7e6;border:8px solid #2b1a12;padding:0 34px;rotate:-8deg}',
    '.sc .a-stamp.in{animation:scstamp .35s cubic-bezier(.2,1.8,.4,1) .5s both}',
    '@keyframes scstamp{from{transform:scale(2.5);opacity:0}}',
    '.sc .a-ex{position:absolute;left:40px;top:280px;width:600px;height:330px;background:#fff7e6;border:7px solid #2b1a12;border-radius:20px;padding:20px 26px;display:flex;flex-direction:column;gap:8px}.sc .a-ex b{font-size:32px}.sc .a-ex span{flex:1;line-height:1.25}',
    '.sc6 .sc-endt{background:#fff7e6;border:8px solid #2b1a12;border-radius:22px}',
    '.sc6 .sc-nm{background:#fff7e6;border:6px solid #2b1a12;border-radius:16px}',
    '.sc6 .sc-bk{background:#a0612f;border:8px solid #2b1a12;border-bottom:0;border-radius:16px 16px 0 0}',
    '.sc6 .sc-md{border:6px solid #2b1a12}.sc6 .sc-oth span{background:#fff7e6;border:5px solid #2b1a12;border-radius:16px}',

    '@media(prefers-reduced-motion:reduce){.sc .sc-cv *{animation:none!important}}'
  ].join('');
  if (root.document) {
    var st = root.document.createElement('style');
    st.id = 'sc-css';
    st.textContent = CSS;
    root.document.head.appendChild(st);
  }
})(typeof window !== 'undefined' ? window : this);
