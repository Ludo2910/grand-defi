// Le Grand Défi · téléphone : le Plateau (dé, étoile, boutique, carrefour, duel, attente, résultats).
(function () {
  'use strict';
  var J = window.GDJ; if (!J) return;
  var ITIC = { dd: 'game-die', ch: 'mushroom', vo: 'money-bag' }, ITN = { dd: 'Double dé', ch: 'Champignon', vo: 'Sac du voleur' };
  var esc = J.esc, rolled = '', iOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  function pip(n) { var on = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[n] || [4]; var h = ''; for (var i = 0; i < 9; i++) h += '<i' + (on.indexOf(i) >= 0 ? '' : ' class="o"') + '></i>'; return h; }
  function bar(pl, me) { return '<div class="bar"><span>Tour ' + (pl.turn || 1) + ' / ' + (pl.N || '') + '</span><span>★ ' + me[0] + ' · ' + me[1] + ' pièces</span></div>'; }
  function waitScreen(pl, me, line) {
    return '<div class="pw"><div class="me">' + J.me(150, me[2] === 1 ? 'joie' : '') + '</div><div class="prk">' + me[2] + (me[2] === 1 ? '<sup>er</sup>' : '<sup>e</sup>') + '</div><div class="pst"><div>★ ' + me[0] + '<small>étoile' + (me[0] > 1 ? 's' : '') + '</small></div><div>' + me[1] + '<small>pièces</small></div></div>' + (me[3] && me[3].length ? '<div class="pits">' + me[3].map(function (k) { return '<span><img src="jeux/img/' + ITIC[k] + '.webp" alt="">' + ITN[k] + '</span>'; }).join('') + '</div>' : '') + (line ? '<p class="sub">' + line + '</p>' : '') + '</div>';
  }
  function render(st) {
    var pl = st.pl || {}, pid = J.pid(), me = (pl.info && pl.info[pid]) || [0, 10, 1, []], h = '';
    if (pl.pph === 'plat0') return J.shell('', '<div class="c"><h1>Le Plateau</h1><div class="me">' + J.me(150, 'joie') + '</div><p class="sub">' + (pl.N || 15) + ' tours · regarde l\'écran</p></div>');
    if (pl.pph === 'mgsel') return J.shell('', bar(pl, me) + '<div class="pw"><div class="mvh big gold">Mini-jeu !</div><div class="me">' + J.me(150, 'joie') + '</div><p class="sub">Regarde l\'écran</p></div>');
    if (pl.pph === 'mgres') { var r = (pl.res || {})[pid] || [0, 0]; return J.shell(r[1] ? 'good' : '', bar(pl, me) + '<div class="pw"><div class="me">' + J.me(150, r[1] >= 10 ? 'joie' : r[1] ? '' : 'triste') + '</div>' + (r[0] ? '<div class="prk">' + r[0] + (r[0] === 1 ? '<sup>er</sup>' : '<sup>e</sup>') + '</div>' : '') + '<div class="pts">+ ' + r[1] + '</div><p class="sub">pièce' + (r[1] > 1 ? 's' : '') + '</p></div>'); }
    if (pl.pph === 'pend') {
      if (pl.fin) return J.shell(me[2] <= 3 ? 'good' : '', '<div class="pw"><div class="me">' + J.me(170, me[2] <= 3 ? 'joie' : '') + '</div><div class="big">' + (me[2] === 1 ? 'Tu as gagné !' : me[2] <= 3 ? 'Sur le podium !' : 'Partie terminée') + '</div><div class="prk">' + me[2] + (me[2] === 1 ? '<sup>er</sup>' : '<sup>e</sup>') + '</div><div class="pst"><div>★ ' + me[0] + '<small>étoiles</small></div><div>' + me[1] + '<small>pièces</small></div></div></div>');
      var b = pl.bon || {}, mine = b.shown && (b.w || []).indexOf(pid) >= 0;
      return J.shell(mine ? 'good' : '', '<div class="pw"><div class="sk' + (b.shown ? '' : ' spin') + '"></div><p class="sub">Étoile bonus ' + (b.i || 1) + ' / ' + (b.n || 3) + '</p><div class="big">' + esc(b.t || '') + '</div>' + (!b.shown ? '<div class="pts" style="letter-spacing:.2em">? ? ?</div>' : mine ? '<div class="big" style="color:#8affb5">C\'est toi ! +1 ★</div>' : '<div class="big">' + esc(b.wn || '') + '</div>') + (b.shown ? '<p class="sub">' + esc(b.stat || '') + '</p>' : '') + '</div>');
    }
    // ---- le plateau
    var mine2 = pl.cur === pid, ask = pl.ask && pl.ask.pid === pid ? pl.ask : null, d = pl.duel;
    h = bar(pl, me);
    if (d && (d.a === pid || d.b === pid) && pl.sub === 'duel' && !d.done) {
      var other = d.a === pid ? d.bn : d.an;
      h += '<div class="pw"><div class="mvh">Duel contre ' + esc(other) + '</div><p class="sub">Mise : ' + d.stake + ' pièces</p><button class="pduel ' + (d.go ? 'go' : '') + '" data-pl="tap">' + (d.go ? 'TOUCHE !' : 'Attends…') + '</button><p class="sub">' + (d.go ? '' : 'Si tu touches trop tôt, tu perds !') + '</p></div>';
      return J.shell('', h);
    }
    if (ask) {
      if (ask.k === 'path') h += '<div class="pw"><div class="mvh big">Quel chemin ?</div><div class="parr"><button data-pl="path" data-v="s" style="background:#3b82f6">⬅<small>Raccourci</small></button><button data-pl="path" data-v="m" style="background:#ffd23f;color:#14204d">➡<small>Grand tour</small></button></div></div>';
      else if (ask.k === 'star') h += '<div class="pw"><img src="jeux/img/star.webp" alt="" class="pstar"><div class="mvh">L\'étoile pour ' + (ask.price || 20) + ' pièces ?</div><button class="go" data-pl="star" data-v="1" style="background:#3ddc84;color:#0d3b22">Acheter</button><button class="go ghost" data-pl="star" data-v="0">Non merci</button></div>';
      else if (ask.k === 'shop') h += '<div class="pw"><div class="mvh">La boutique</div><div class="pshop">' + (ask.shop || []).map(function (x) { var ok = me[1] >= x[2]; return '<button data-pl="shop" data-v="' + x[0] + '"' + (ok ? '' : ' disabled') + '><img src="jeux/img/' + ITIC[x[0]] + '.webp" alt=""><span><b>' + esc(x[1]) + '</b><small>' + esc(x[3]) + '</small></span><em>' + x[2] + '</em></button>'; }).join('') + '</div><button class="go ghost" data-pl="shop" data-v="">Rien, merci</button></div>';
      else if (ask.k === 'duel') h += '<div class="pw"><div class="mvh">Qui défies-tu ?</div><p class="sub">Mise : ' + (ask.stake || 5) + ' pièces</p><div class="popp">' + (ask.opp || []).map(function (o) { return '<button data-pl="duel" data-v="' + esc(o[0]) + '">' + (window.SALLE_MASC ? SALLE_MASC.svg(o[2], 44, '') : '') + '<span>' + esc(o[1]) + '</span></button>'; }).join('') + '</div></div>';
      return J.shell('', h);
    }
    if (mine2 && pl.sub === 'roll') {
      var its = (me[3] || []).filter(function (k) { return k !== pl.use; });
      h += '<div class="pw"><div class="mvh big">À toi !</div><button class="pdice" data-pl="roll">' + pip(6) + '</button><p class="sub">' + (pl.use ? '<b>' + ITN[pl.use] + '</b> activé · ' : '') + 'Secoue ou touche le dé</p>' + (its.length && !pl.use ? '<div class="pits use">' + its.map(function (k) { return '<button data-pl="use" data-v="' + k + '"><img src="jeux/img/' + ITIC[k] + '.webp" alt="">' + ITN[k] + '</button>'; }).join('') + '</div>' : '') + '</div>';
      return J.shell('', h);
    }
    if (mine2 && (pl.sub === 'dice' || pl.sub === 'move') && pl.dice) {
      h += '<div class="pw"><div class="pdice big">' + pip(pl.dice[0]) + '</div>' + (pl.dice[1] ? '<div class="pdice big">' + pip(pl.dice[1]) + '</div>' : '') + '<div class="mvh">' + (pl.dice.reduce(function (a, b) { return a + b; }, 0) + (pl.bon3 || 0)) + ' cases !</div></div>';
      return J.shell('', h);
    }
    var line = pl.ev ? '<b>' + esc(pl.ev.t) + '</b><br>' + esc(pl.ev.s || '') : (pl.sub === 'duel' && d ? 'Duel : ' + esc(d.an) + ' contre ' + esc(d.bn) : 'C\'est à <b>' + esc(pl.curName || '') + '</b>');
    h += waitScreen(pl, me, line);
    return J.shell('', h);
  }
  // secouer pour lancer le dé
  window.addEventListener('devicemotion', function (e) {
    var st = J.S.st, pl = st && st.pl; if (!pl || st.ph !== 'plat' || pl.sub !== 'roll' || pl.cur !== J.pid()) return;
    var a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    var raw = Math.abs(Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z) - 9.81), key = pl.turn + ':' + pl.cur + ':' + (pl.info && pl.info[J.pid()] ? pl.info[J.pid()][1] : '');
    if (raw > 13 && rolled !== key) { rolled = key; J.vib(60); J.send({ t: 'pl', a: 'roll' }); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pl]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-pl'), v = b.getAttribute('data-v');
    if (a === 'tap') return;
    J.vib(25); J.send({ t: 'pl', a: a, v: a === 'star' ? +v : v });
    if (a !== 'use') { b.disabled = true; b.style.opacity = '.6'; }
  });
  document.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-pl="tap"]'); if (b && !b.disabled) { e.preventDefault(); J.vib(40); J.send({ t: 'pl', a: 'tap' }); b.disabled = true; b.textContent = 'Envoyé !'; } }, { passive: false });
  window.GDJP = { render: render };
})();
