// Le Grand Défi · Mode télécommande, jeux à capteurs (quatrième lot) :
// 60 Secoue ! (accéléromètre) · 61 Équilibre (inclinaison) · 62 Chasse aux objets (appareil photo)
// Les photos ne sont jamais gardées : elles vivent le temps d'une manche, sur l'écran seulement.
(function (root) {
  'use strict';
  var TEL = root.SALLE_TEL;
  if (!TEL || !TEL._api || !root.SALLE) return;
  var A = TEL._api, G = A.GAMES, U = A.U, esc = A.esc, now = A.now, mask = A.mask, T = A.T, plist = A.plist, online = A.online, K = A.KEYS, O = A.OWN;
  var opt = function (k, lab, choices, def) { return { k: k, lab: lab, choices: choices, def: def }; };
  var sec = function (a) { return a.map(function (x) { return { v: String(x), l: x + ' s' }; }); };
  var plus = function (n) { return (n > 0 ? '+' : '') + n; };
  var fr1 = function (ms) { return String((ms / 1000).toFixed(1)).replace('.', ','); };
  var seenP = function (k) { try { return k != null && U.seen ? U.seen(T().g, String(k)) : false; } catch (e) { return false; } };
  function setQ(ms) { var t = T(); t.qEnd = now() + ms; t.T = ms; }
  function resetQ() { plist().forEach(function (p) { p.q = {}; p.ans = null; }); }
  function rowsHTML(rows) {
    return (rows || []).map(function (x, i) {
      var p = T().players[x.pid];
      return p ? '<div class="tv-row"><i>' + (i + 1) + '</i>' + mask(p.mk, 44, x.pts > 0 ? 'joie' : '') + '<span>' + esc(p.name) + '</span>' + (x.tag ? '<small>' + esc(x.tag) + '</small>' : '') + '<b>' + plus(x.pts) + '</b></div>' : '';
    }).join('');
  }
  function rv(r) {
    return '<div class="t3-col"><div class="tv-ans">' + esc(r.ans || '') + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</div><div class="tv-board"><h3>' + esc(r.title || '') + '</h3>' + (rowsHTML(r.rows) || '<div class="tv-info">' + esc(r.none || '') + '</div>') + '</div></div>';
  }
  // départ commun aux jeux de mouvement : « Préparez-vous » quelques secondes, puis c'est parti
  var PREP = 4500;
  function motionGame(o) {
    var def = {
      num: o.num, title: o.title, tag: o.tag, kind: 'motion', motion: 1, col: o.col, n: 3, unit: 'manches', own: true, quiet: true, hint: o.hint,
      prep: function () { T().gst = {}; },
      ask: function () {
        resetQ(); var t = T(), g = t.gst = {}, dur = (+t.cfg.dur || o.dur) * 1000;
        g.goAt = now() + PREP; g.go = false; g.dur = dur; setQ(PREP + dur);
        t.cur = { key: null };
        var m = { kind: 'motion', mode: o.mode, on: false, dur: dur, lab: 'Manche ' + (t.qi + 1) + ' / ' + t.n };
        if (o.extra) o.extra(m, t, g);
        return m;
      },
      answered: function (p) { return !!(p.q && p.q.v); },
      answer: function (p, v) {
        var t = T(), g = t.gst; if (!g.go || now() > t.qEnd + 800) return null;
        var q = p.q = p.q || {}, el = now() - g.goReal;
        if (o.mode === 'shake') {
          if (typeof v !== 'number') return null;
          q.v = Math.max(q.v || 0, Math.min(Math.floor(v), Math.floor(12 * el / 1000) + 6));   // pas plus de 12 secousses par seconde
        } else {
          if (!v || typeof v[0] !== 'number') return null;
          q.v = Math.max(q.v || 0, Math.min(Math.round(v[0]), el + 400)); q.c = v[1] ? 1 : 0;
        }
        p.ans = p.ans || { t: now() };
        return null;
      },
      tick: function (t) {
        var Tt = T(), g = Tt.gst;
        if (!g.go && t >= g.goAt) {
          g.go = true; g.goReal = now(); Tt.qEnd = g.goReal + g.dur; Tt.T = Tt.qEnd - Tt.qStart; Tt.qmsg.on = true;
          A.sfx('go'); A.broadcast(); A.rerender();
        }
        if (g.go && t >= Tt.qEnd + 700) A.reveal();
      },
      live: o.live, qView: o.qView, rView: function (r) { return rv(r); },
      score: function () {
        var rows = plist().filter(function (p) { return p.q && p.q.v; }).sort(function (a, b) { return b.q.v - a.q.v; }), best = rows.length ? rows[0].q.v : 0;
        plist().forEach(function (p) { p.res = { ok: null, pts: 0 }; });
        rows.forEach(function (p, i) { var pts = Math.max(1, Math.round(10 * p.q.v / best)); p.res = { ok: i === 0 ? 1 : null, pts: pts, msg: i === 0 ? o.winMsg : o.tag2(p.q.v) }; });
        return { ans: rows.length ? rows[0].name + ' : ' + o.tag2(best) : 'Personne n\'a bougé…', rows: rows.map(function (p) { return { pid: p.pid, pts: p.res.pts, tag: o.tag2(p.q.v) }; }), title: o.board, none: '' };
      }
    };
    return def;
  }

  // ---- 60. Secoue ! : la mascotte avance à chaque secousse -------------------------------------------------------------
  G[60] = motionGame({
    num: 60, title: 'Secoue !', tag: 'Secoue ton téléphone le plus vite possible', mode: 'shake', dur: 10, col: ['#ff7a1a', '#a33d00'],
    hint: 'Tiens bien ton téléphone et secoue-le de toutes tes forces', winMsg: 'Le roi de la secousse !', board: 'La course',
    tag2: function (v) { return v + ' secousse' + (v > 1 ? 's' : ''); },
    qView: function () {
      var g = T().gst || {};
      return '<div class="t6-hd" id="t6H">' + (g.go ? 'SECOUEZ !' : 'Prêts ?') + '</div><div class="t6-lanes" id="t6L">' + online().slice(0, 10).map(function (p) {
        return '<div class="t6-ln"><span>' + esc(p.name) + '</span><div class="t6-tr"><i class="t6-fin"></i><div class="t6-mk" data-pid="' + esc(p.pid) + '" style="left:0%">' + mask(p.mk, 78, '') + '</div></div><b data-n="' + esc(p.pid) + '">0</b></div>';
      }).join('') + '</div>';
    },
    live: function () {
      var g = T().gst || {}, L = document.getElementById('t6L'); if (!L) return;
      var H = document.getElementById('t6H'); if (H) H.textContent = g.go ? 'SECOUEZ !' : 'Prêts ?';
      var goal = Math.max(8 * (g.dur || 10000) / 1000, 1), best = 0;
      online().forEach(function (o) { best = Math.max(best, (o.q && o.q.v) || 0); });
      online().forEach(function (p) {
        var v = (p.q && p.q.v) || 0, m = L.querySelector('[data-pid="' + p.pid + '"]'), n = L.querySelector('[data-n="' + p.pid + '"]');
        var x = Math.min(1, v / Math.max(goal, best));
        if (m) m.style.left = (x * 100).toFixed(1) + '%';
        if (n && n.textContent !== String(v)) n.textContent = v;
      });
    }
  });

  // ---- 61. Équilibre : la bille doit rester dans le cercle qui se déplace ------------------------------------------------
  var LV = [[1.5, 1.4, 0.55], [1.15, 2, 0.75], [0.85, 2.5, 0.95]];   // rayon du cercle, amplitude du mouvement, vitesse
  G[61] = motionGame({
    num: 61, title: 'Équilibre', tag: 'Garde la bille dans le cercle', mode: 'level', dur: 15, col: ['#14b8a6', '#0b6b62'],
    hint: 'Tiens ton téléphone à plat dans ta main et incline-le doucement', winMsg: 'Main de chirurgien !', board: 'Temps dans le cercle',
    tag2: function (v) { return fr1(v) + ' s'; },
    extra: function (m, t) {
      var k = Math.min(2, Math.round((A.prog ? A.prog(t) : 0.5) * 2)), L = LV[k];
      m.rad = L[0]; m.amp = L[1]; m.spd = L[2]; m.seed = Math.floor(Math.random() * 1000);
    },
    qView: function () {
      var g = T().gst || {};
      return '<div class="t6-hd" id="t6H">' + (g.go ? 'Dans le cercle !' : 'Prêts ?') + '</div><div class="t6-lanes t6-lv" id="t6L">' + online().slice(0, 10).map(function (p) {
        return '<div class="t6-ln" data-row="' + esc(p.pid) + '">' + mask(p.mk, 56, '') + '<span>' + esc(p.name) + '</span><div class="t6-bar"><i data-pid="' + esc(p.pid) + '"></i></div><b data-n="' + esc(p.pid) + '">0,0 s</b></div>';
      }).join('') + '</div>';
    },
    live: function () {
      var g = T().gst || {}, L = document.getElementById('t6L'); if (!L) return;
      var H = document.getElementById('t6H'); if (H) H.textContent = g.go ? 'Dans le cercle !' : 'Prêts ?';
      var dur = g.dur || 15000;
      online().forEach(function (p) {
        var v = (p.q && p.q.v) || 0, b = L.querySelector('[data-pid="' + p.pid + '"]'), n = L.querySelector('[data-n="' + p.pid + '"]'), r = L.querySelector('[data-row="' + p.pid + '"]');
        if (b) b.style.width = Math.min(100, v / dur * 100).toFixed(1) + '%';
        if (n) { var s = fr1(v) + ' s'; if (n.textContent !== s) n.textContent = s; }
        if (r) r.className = 't6-ln' + (g.go && p.q && p.q.c ? ' in' : '');
      });
    }
  });

  // ---- 62. Chasse aux objets : trouver l'objet et le photographier -------------------------------------------------------
  var COL = ['ROUGE', 'BLEU', 'VERT', 'JAUNE', 'ORANGE', 'VIOLET', 'ROSE', 'NOIR', 'BLANC', 'MARRON', 'GRIS', 'DORÉ ou ARGENTÉ'];
  var HUNT = COL.map(function (c) { return 'Un objet *' + c + '*'; }).concat([
    'Un objet *ROND*', 'Un objet *CARRÉ*', 'Un objet en forme de *TRIANGLE*', 'Un objet en forme de *CŒUR*', 'Un objet *RAYÉ*', 'Un objet *À POIS*', 'Un objet *À CARREAUX*', 'Un objet en forme d\'*ÉTOILE*',
    'Un objet en *BOIS*', 'Un objet en *MÉTAL*', 'Un objet en *PLASTIQUE*', 'Un objet en *VERRE*', 'Un objet en *TISSU*', 'Un objet en *PAPIER*', 'Un objet en *CARTON*', 'Un objet en *LAINE*', 'Un objet en *CAOUTCHOUC*',
    'Un *FRUIT*', 'Un *LÉGUME*', 'Une *CUILLÈRE*', 'Un *LIVRE*', 'Une *CHAUSSETTE*', 'Un *JOUET*', 'Une *CHAUSSURE*', 'Un *CRAYON*', 'Une *CLÉ*', 'Un *BOUCHON*', 'Une *TASSE*', 'Un *COUSSIN*', 'Une *BROSSE*', 'Un *PEIGNE*', 'Une *PIÈCE DE MONNAIE*',
    'Une *PELUCHE*', 'Une *BOÎTE*', 'Un *GANT* ou une *MOUFLE*', 'Un *BONNET* ou une *CASQUETTE*', 'Une *TÉLÉCOMMANDE*', 'Un *TORCHON*', 'Une *ÉPONGE*', 'Une *BOUGIE*', 'Un *RUBAN* ou une *FICELLE*', 'Une *PINCE À LINGE*', 'Un *TROMBONE*', 'Une *GOMME*', 'Une *RÈGLE*',
    'Un *CADRE PHOTO*', 'Un *VERRE*', 'Une *PLANTE*', 'Un *DÉ*', 'Une *CARTE À JOUER*', 'Une *BALLE* ou un *BALLON*', 'Une *ÉCHARPE*', 'Une *BOUTEILLE*', 'Un *SAC*', 'Un *CINTRE*', 'Une *LAMPE*', 'Un *OREILLER*', 'Une *SERVIETTE*', 'Un *PARAPLUIE*', 'Une *BOUSSOLE* ou une *MONTRE*', 'Un *CALENDRIER*', 'Une *PILE*', 'Un *TAPIS*', 'Un *MAGNET* de frigo',
    'Un objet *QUI ROULE*', 'Un objet *QUI FAIT DU BRUIT*', 'Un objet *QUI SENT BON*', 'Un objet *PLUS PETIT QU\'UNE PIÈCE*', 'Un objet *PLUS LONG QUE TON BRAS*', 'Un objet *AVEC DES ROUES*', 'Un objet *AVEC UN BOUTON*', 'Un objet *AVEC DES LETTRES*', 'Un objet *AVEC LE CHIFFRE 2*', 'Un objet *AVEC UN ANIMAL DESSINÉ*',
    'Un objet *TOUT DOUX*', 'Un objet *QUI BRILLE*', 'Un objet *QUI SE PLIE*', 'Un objet *QUI S\'OUVRE*', 'Un objet *QUI VA DANS LA CUISINE*', 'Un objet *QUI VA DANS LA SALLE DE BAIN*', 'Un objet *QUI SE MANGE*', 'Un objet *QUI SE PORTE*', 'Un objet *QUI SERT À ÉCRIRE*', 'Un objet *QUI FAIT DE LA LUMIÈRE*',
    'Un objet *TRANSPARENT*', 'Un objet *LÉGER COMME UNE PLUME*', 'Un objet *DE TA COULEUR PRÉFÉRÉE*', 'Un objet *QUI COMMENCE PAR B*', 'Un objet *QUI COMMENCE PAR C*', 'Un objet *QUI COMMENCE PAR P*', 'Un objet *QUI COMMENCE PAR S*', 'Un objet *QUI COMMENCE PAR M*', 'Un objet *QUI COMMENCE PAR T*',
    'Un objet *AVEC UN TROU*', 'Un objet *AVEC UN VISAGE*', 'Un objet *AVEC UNE ÉTIQUETTE*', 'Un objet *QUI A DEUX COULEURS*', 'Un objet *QUI VIENT DE LA MER*', 'Un objet *QUI SE RANGE DANS UNE TROUSSE*', 'Un objet *QUI SERT À JOUER*', 'Un objet *QUI SERT QUAND IL PLEUT*', 'Un objet *QUI SERT EN HIVER*', 'Un objet *QUI SERT À LA PLAGE*',
    'Un objet *QUI FAIT PENSER À NOËL*', 'Un objet *PLUS VIEUX QUE TOI*', 'Un objet *QUI SE BRANCHE*', 'Un objet *QUI A UNE POIGNÉE*', 'Un objet *ÉLASTIQUE*', 'Un objet *QUI REBONDIT*', 'Un objet *AVEC UN NŒUD*', 'Un objet *QUI SE VISSE*', 'Un objet *QUI COLLE*'
  ]);
  // niveau d'un objet : 1 = couleur, forme, objet courant · 2 = matière, catégorie · 3 = lettre, idée abstraite
  function huntLv(x) {
    if (/COMMENCE PAR|PLUS VIEUX|DE TA COULEUR|AVEC UN TROU|AVEC UN VISAGE|DEUX COULEURS|SE VISSE|ÉLASTIQUE|AVEC UN NŒUD|LE CHIFFRE|LÉGER COMME|TRANSPARENT|VIENT DE LA MER|DORÉ|CŒUR|ÉTOILE|À CARREAUX|LAINE|CAOUTCHOUC|BOUSSOLE|MAGNET|PILE\*|CINTRE|TROMBONE|RUBAN|PINCE/.test(x)) return 3;
    if (/ en \*|\*QUI |\*AVEC |\*PLUS |\*TOUT DOUX|RAYÉ|À POIS/.test(x)) return 2;
    return 1;
  }
  var RANKP = [10, 8, 6, 5, 4, 3, 2, 1];
  var huntHTML = function (s) { return esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>'); };
  var huntTxt = function (s) { return String(s).replace(/\*/g, ''); };
  function cards(rev) {
    var t = T(), ps = (rev ? plist() : online()).filter(function (p) { return rev ? p.q && p.q.img : true; }).slice(0, 12);
    if (rev) ps.sort(function (a, b) { return (a.q.bad ? 1 : 0) - (b.q.bad ? 1 : 0) || a.ans.t - b.ans.t; });
    return '<div class="t6-grid' + (rev ? (ps.length > 6 ? ' r12' : ps.length > 4 ? ' r6' : ' r4') : ps.length > 8 ? ' n12' : ps.length > 4 ? ' n8' : '') + '">' + ps.map(function (p) {
      var q = p.q || {}, img = q.img, s = img && p.ans ? Math.max(1, Math.round((p.ans.t - t.qStart) / 1000)) + ' s' : 'cherche…';
      var badge = rev ? (q.bad ? '<em class="no">✕</em>' : '<em>' + plus((p.res && p.res.pts) || 0) + '</em>') : '';
      var btn = rev ? '<button class="t6-x' + (q.bad ? ' on' : '') + '" data-t="gclick" data-v="' + esc(p.pid) + '">' + (q.bad ? '↺' : '✕') + '</button>' : '';
      return '<div class="t6-card' + (img ? '' : ' wait') + (q.bad ? ' bad' : '') + '"><div class="t6-ph">' + (img ? '<img src="' + img + '" alt="">' : '<i>?</i>') + badge + btn + '</div><div class="t6-nm">' + esc(p.name) + ' · ' + s + '</div></div>';
    }).join('') + '</div>';
  }
  G[62] = {
    num: 62, title: 'Chasse aux objets', tag: 'Trouve l\'objet et prends-le en photo', kind: 'photo', col: ['#e94f9a', '#8a1d5a'], n: 6, unit: 'chasses', own: true, quiet: true, sec: 90,
    hint: 'Cours chercher l\'objet dans la maison et prends-le en photo',
    prep: function () { T().gst = { used: {} }; },
    ask: function () {
      var t = T(), g = t.gst, c, k = 0; resetQ();
      var hl = A.lv ? A.lv() : 2, src = HUNT.filter(function (x) { return huntLv(x) <= hl && (hl === 1 || huntLv(x) >= hl - 1); }); if (src.length < 8) src = HUNT;
      do { c = src[Math.floor(Math.random() * src.length)]; k++; } while ((g.used[c] || seenP('h:' + c)) && k < 60);
      g.used[c] = 1; t.cur = { key: 'h:' + c, h: c }; setQ((+t.cfg.sec || 90) * 1000);
      return { kind: 'photo', q: huntTxt(c), lab: 'Chasse ' + (t.qi + 1) + ' / ' + t.n };
    },
    answered: function (p) { return !!p.ans; },
    answer: function (p, v) {
      if (p.ans) return { locked: 1, msg: 'Photo envoyée !' };
      if (typeof v !== 'string' || !/^data:image\/jpeg;base64,/.test(v) || v.length > 160000) return { locked: 0, msg: 'Photo illisible, recommence' };
      p.q = p.q || {}; p.q.img = v; p.ans = { t: now() }; A.sfx('ding');
      return { locked: 1, msg: 'Photo envoyée !' };
    },
    tick: function (t) {
      var Tt = T(), o = online(), done = o.length > 0 && o.every(function (p) { return !!p.ans; });
      if (done) { if (!Tt.allAt) Tt.allAt = t; if (t - Tt.allAt > 1500) return A.reveal(); } else Tt.allAt = 0;
      if (t >= Tt.qEnd) A.reveal();
    },
    qView: function () { return '<div class="t6-hunt">Trouvez ' + huntHTML(T().cur.h).replace(/^Un /, 'un ').replace(/^Une /, 'une ') + '</div><div id="t6G">' + cards(false) + '</div>'; },
    live: function () {
      var G_ = document.getElementById('t6G'); if (!G_) return;
      var sig = online().map(function (p) { return p.pid + (p.ans ? 1 : 0); }).join();
      if (G_.getAttribute('data-s') !== sig) { G_.setAttribute('data-s', sig); G_.innerHTML = cards(false); }
    },
    score: function () {
      var t = T(), ok = plist().filter(function (p) { return p.q && p.q.img && !p.q.bad; }).sort(function (a, b) { return a.ans.t - b.ans.t; });
      plist().forEach(function (p) { p.res = p.q && p.q.img && p.q.bad ? { ok: 0, pts: 0, msg: 'Photo refusée' } : { ok: null, pts: 0, msg: 'Pas de photo' }; });
      ok.forEach(function (p, i) { var pts = RANKP[Math.min(i, RANKP.length - 1)]; p.res = { ok: 1, pts: pts, msg: i === 0 ? 'Le premier à trouver !' : (i + 1) + 'ᵉ à trouver' }; });
      return { ans: huntTxt(t.cur.h), rows: ok.map(function (p) { return { pid: p.pid, pts: p.res.pts }; }) };
    },
    rView: function (r) { return '<div class="t3-col" style="flex:1;min-width:0"><div class="t6-hunt sm">' + huntHTML(T().cur.h) + '</div>' + (plist().some(function (p) { return p.q && p.q.img; }) ? cards(true) : '<div class="tv-info">Personne n\'a trouvé…</div>') + '</div>'; },
    click: function (pid, ph) {
      var p = T().players[pid]; if (ph !== 'rev' || !p || !p.q || !p.q.img) return;
      p.q.bad = !p.q.bad; A.sfx(p.q.bad ? 'bad' : 'ok'); A.rescore();
    }
  };

  // ---- réglages ----------------------------------------------------------------------------------------------------------
  K[60] = ['n', 'dur']; O[60] = { n: opt('n', 'Nombre de courses', ['2', '3', '5'], '3'), dur: opt('dur', 'Durée d\'une course', sec([8, 10, 15]), '10') };
  K[61] = ['n', 'dur']; O[61] = { n: opt('n', 'Nombre de manches', ['3', '4', '5'], '3'), dur: opt('dur', 'Durée d\'une manche', sec([10, 15, 20]), '15') };
  K[62] = ['n', 'sec']; O[62] = { n: opt('n', 'Nombre de chasses', ['4', '6', '8'], '6'), sec: opt('sec', 'Temps pour trouver', sec([60, 90, 120]), '90') };

  var Mf = 'Montserrat,Inter,sans-serif';
  var css = [
    '#telRoot .t6-hd{font:900 clamp(40px,7cqw,130px) ' + Mf + ';color:#ffd23f;text-shadow:0 .8cqh 0 rgba(0,0,0,.3);flex:none;line-height:1}',
    '#telRoot .t6-lanes{width:min(92cqw,1700px);display:flex;flex-direction:column;gap:1.4cqh;flex:1;min-height:0;justify-content:center}#telRoot .t6-ln{display:flex;align-items:center;gap:1.6cqw;flex:1 1 0;max-height:9cqh;min-height:0}#telRoot .t6-ln>span{flex:0 0 13cqw;text-align:left;font:900 clamp(16px,2.2cqw,40px) ' + Mf + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#telRoot .t6-ln>b{flex:0 0 9cqw;text-align:right;font:900 clamp(18px,2.6cqw,46px) ' + Mf + ';color:#ffd23f}',
    '#telRoot .t6-tr{flex:1;position:relative;height:72%;background:rgba(255,255,255,.12);border-radius:99px}#telRoot .t6-fin{position:absolute;right:1.4cqw;top:10%;bottom:10%;width:1cqw;background:repeating-linear-gradient(0deg,#fff 0 25%,#14204d 25% 50%);border-radius:4px;opacity:.85}#telRoot .t6-mk{position:absolute;top:50%;transform:translate(-30%,-50%);transition:left .25s linear;line-height:0}',
    '#telRoot .t6-lv .t6-ln{background:rgba(255,255,255,.1);border-radius:99px;padding:0 1.6cqw 0 .6cqw;transition:background .2s,box-shadow .2s}#telRoot .t6-lv .t6-ln.in{background:rgba(61,220,132,.28);box-shadow:0 0 0 .4cqh #3ddc84 inset}#telRoot .t6-lv .t6-ln>*:first-child{flex:none}#telRoot .t6-bar{flex:1;height:34%;background:rgba(255,255,255,.14);border-radius:99px;overflow:hidden}#telRoot .t6-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#3ddc84,#ffd23f);border-radius:99px;transition:width .25s linear}',
    '#telRoot .t6-hunt{font:900 clamp(30px,5cqw,92px) ' + Mf + ';flex:none;text-align:center;line-height:1.1}#telRoot .t6-hunt b{color:#ffd23f}#telRoot .t6-hunt.sm{font-size:clamp(22px,3.2cqw,58px);margin-bottom:1.4cqh}#telRoot #t6G{flex:1;min-height:0;display:flex;width:100%;justify-content:center}',
    '#telRoot .t6-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1.6cqw;align-content:center;width:min(92cqw,1600px);min-height:0}#telRoot .t3-col .t6-grid{width:100%}#telRoot .t6-grid.n8{grid-template-columns:repeat(4,1fr)}#telRoot .t6-grid.n12{grid-template-columns:repeat(6,1fr)}#telRoot .t6-grid.r4{grid-template-columns:repeat(2,1fr);width:min(100%,64cqh)}#telRoot .t6-grid.r6{grid-template-columns:repeat(3,1fr)}#telRoot .t6-grid.r12{grid-template-columns:repeat(4,1fr)}#telRoot .t6-grid.r4 .t6-ph,#telRoot .t6-grid.r6 .t6-ph{max-height:18cqh}#telRoot .t6-grid.r12 .t6-ph{max-height:12cqh}',
    '#telRoot .t6-card{background:#fff;border-radius:1.6cqw;padding:.6cqw;box-shadow:0 .7cqh 0 rgba(0,0,0,.25);animation:tvPop .35s ease-out;min-width:0}#telRoot .t6-ph{position:relative;aspect-ratio:1;max-height:32cqh;margin:0 auto;background:#f3efe6;border-radius:1.1cqw;overflow:hidden;display:grid;place-items:center}#telRoot .t6-grid.n8 .t6-ph{max-height:24cqh}#telRoot .t6-grid.n12 .t6-ph{max-height:20cqh}#telRoot .t6-ph img{width:100%;height:100%;object-fit:cover}#telRoot .t6-ph>i{font:900 clamp(40px,7cqw,120px) ' + Mf + ';font-style:normal;color:#c9c4ba}#telRoot .t6-card.wait .t6-ph{background:#e4e7f3}',
    '#telRoot .t6-nm{font:900 clamp(13px,1.7cqw,30px) ' + Mf + ';color:#14204d;text-align:center;padding:.8cqh .4cqw .3cqh;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#telRoot .t6-ph em{position:absolute;left:.6cqw;top:.6cqw;background:#22a861;color:#fff;font:900 clamp(16px,2.2cqw,40px) ' + Mf + ';font-style:normal;border-radius:99px;padding:.3cqh 1cqw}#telRoot .t6-ph em.no{background:#e8505b}#telRoot .t6-card.bad img{filter:grayscale(1) brightness(.6)}',
    '#telRoot .t6-x{position:absolute;right:.6cqw;top:.6cqw;width:min(6cqh,3.6cqw);height:min(6cqh,3.6cqw);border-radius:50%;border:0;background:rgba(20,32,77,.75);color:#fff;font:900 clamp(14px,1.8cqw,32px) ' + Mf + ';cursor:pointer;display:grid;place-items:center}#telRoot .t6-x.on{background:#ffd23f;color:#14204d}'
  ].join('');
  var st = document.createElement('style'); st.id = 'tel6css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
})(typeof window !== 'undefined' ? window : this);
