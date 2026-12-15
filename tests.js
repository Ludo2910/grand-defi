// Carte « Tests » des réglages : lance chaque jeu sans joueur, joue à ta place (pilote automatique)
// et contrôle l'affichage (débordements, boutons qui se chevauchent, erreurs). Rien n'est enregistré
// dans l'historique ni dans les statistiques.
(function (root) {
  'use strict';
  var T = { bot: true, view: 'admin', anim: 'admin', dur: 20, cur: null, seq: null, rep: {}, open: true, msg: '', n: 0 };
  try { var sv = JSON.parse(localStorage.getItem('gdefi_gdtest') || 'null'); if (sv) { T.bot = sv.bot !== false; T.view = sv.view === 'ecran' ? 'ecran' : 'admin'; T.anim = sv.anim === 'auto' ? 'auto' : 'admin'; T.dur = sv.dur || 20; } } catch (e) { /* ignoré */ }
  function save() { try { localStorage.setItem('gdefi_gdtest', JSON.stringify({ bot: T.bot, view: T.view, anim: T.anim, dur: T.dur })); } catch (e) { /* ignoré */ } }
  function S() { return root.SALLE; }
  function APP() { return root.GD_TEST || {}; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function vis(el) {
    var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function list() { return [{ num: 'GD', titre: 'Grand Défi' }].concat(S() && S().testList ? S().testList() : []); }

  // ---- erreurs -------------------------------------------------------------------------------
  function onErr(m) {
    var c = T.cur; if (!c) return;
    m = String(m || 'Erreur').slice(0, 170);
    if (c.errs.indexOf(m) < 0 && c.errs.length < 6) c.errs.push(m);
  }
  root.addEventListener('error', function (e) { onErr(e.message); });
  root.addEventListener('unhandledrejection', function (e) { onErr('Promesse : ' + (e.reason && e.reason.message || e.reason)); });

  // ---- contrôle de l'affichage -------------------------------------------------------------------
  function sel(el) {
    var s = el.tagName.toLowerCase(); if (el.id) return s + '#' + el.id;
    var c = (typeof el.className === 'string' ? el.className : '').trim().split(/\s+/)[0];
    return s + (c ? '.' + c : '');
  }
  function clipAnc(el) {
    for (var p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) return p;
    }
    return null;
  }
  function audit() {
    var out = [], W = innerWidth, H = innerHeight, de = document.documentElement;
    var fixedH = getComputedStyle(document.body).overflowY === 'hidden' || document.body.classList.contains('ecran');
    if (de.scrollWidth > W + 2) out.push('La page dépasse en largeur (' + de.scrollWidth + ' px pour ' + W + ')');
    if (fixedH && de.scrollHeight > H + 6) out.push('La page défile en hauteur (' + de.scrollHeight + ' px pour ' + H + ')');
    var roots = [q('#main')]; var ov = q('#ov'); if (ov && ov.classList.contains('on')) roots.push(ov);
    roots.forEach(function (rt) {
      if (!rt) return;
      var els = qa('*', rt).filter(vis).slice(0, 700), btns = [];
      els.forEach(function (el) {
        var r = el.getBoundingClientRect(), tag = el.tagName;
        if (tag === 'BUTTON') btns.push(el);
        if (/^(SCRIPT|STYLE|SVG|PATH|CIRCLE|RECT|LINE|G|CANVAS|IMG)$/i.test(tag)) return;
        var ca = clipAnc(el);
        if (!ca && (r.right > W + 2 || r.left < -2)) out.push('Sort de l\'écran sur le côté : ' + sel(el));
        else if (!ca && fixedH && r.bottom > H + 2 && r.top < H) out.push('Coupé en bas de l\'écran : ' + sel(el));
        var cs = getComputedStyle(el);
        if (el.children.length === 0 && el.textContent.trim() && /(hidden|clip)/.test(cs.overflowX) && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2) out.push('Texte coupé : ' + sel(el) + ' « ' + el.textContent.trim().slice(0, 24) + ' »');
      });
      for (var i = 0; i < btns.length && out.length < 40; i++) for (var j = i + 1; j < btns.length; j++) {
        var a = btns[i], b = btns[j]; if (a.contains(b) || b.contains(a)) continue;
        var A = a.getBoundingClientRect(), B = b.getBoundingClientRect();
        var w = Math.min(A.right, B.right) - Math.max(A.left, B.left), h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
        if (w > 4 && h > 4) out.push('Boutons qui se chevauchent : « ' + a.textContent.trim().slice(0, 18) + ' » et « ' + b.textContent.trim().slice(0, 18) + ' »');
      }
    });
    var seen = {}, res = [];
    out.forEach(function (m) { if (!seen[m]) { seen[m] = 1; res.push(m); } });
    return res.slice(0, 8);
  }
  function addWarns(c) { audit().forEach(function (m) { if (c.warns.indexOf(m) < 0 && c.warns.length < 8) c.warns.push(m); }); }

  // ---- pilote automatique ----------------------------------------------------------------------------
  var DENY = /^(quit|quit2|noquit|back|rg|hsf|open|resume|classic|tel|space|setup|plopen|plm|ptog|parhub|takeover|parnext|resetseen|rgmem|rgmem2|rgreset|rgreset2|rgno|rgexp|rgimp|pdel|pdel2|pno|padd|pimp|sctog|info|par)$/;
  function botSalle() {
    var st = S()._state(); if (!st || st.ph === 'end') return;
    var m = q('#main'); if (!m) return;
    qa('input[data-g],textarea[data-g]', m).filter(vis).forEach(function (i) {
      if (i.value) return;
      i.value = i.type === 'number' ? String(Math.floor(Math.random() * 100)) : 'test';
      i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
    });
    if (Math.random() < 0.5 && st.teams && st.teams.length) { try { S().press(pick(st.teams).bz, 'bot'); } catch (e) { onErr(e.message); } }
    var l = qa('[data-sl]', m).filter(function (b) { return vis(b) && !b.disabled && !DENY.test((b.getAttribute('data-sl') || '').split(':')[0]); });
    if (l.length) pick(l).click();
  }
  function botGD() {
    var ov = q('#ov');
    if (ov && ov.classList.contains('on')) {
      var ts = q('#tStart', ov); if (ts && vis(ts) && /Début/.test(ts.textContent)) { ts.click(); return; }
      var sh = q('#show', ov); if (sh && vis(sh) && !sh.disabled && Math.random() < 0.5) { sh.click(); return; }
      var aw = qa('#awardZone button', ov).filter(function (b) { return vis(b) && !b.disabled; });
      if (aw.length && Math.random() < 0.7) { pick(aw).click(); return; }
      var cl = q('#closeQ', ov); if (cl && Math.random() < 0.15) cl.click();
      return;
    }
    var nx = q('#gNext') || q('#gEndNow'); if (nx && vis(nx) && !nx.disabled) nx.click();
  }

  // ---- déroulement ----------------------------------------------------------------------------------
  function finishRun(why) {
    var c = T.cur; if (!c) return;
    addWarns(c);
    c.secs = Math.round((Date.now() - c.t0) / 1000); c.end = why; T.rep[c.num] = c; T.cur = null;
  }
  function stopAll(goBack) {
    var c = T.cur; if (c) finishRun('arrêté');
    T.seq = null; root.__GDTESTSTAGE = false;
    try { if (S()) S().testStop(); } catch (e) { /* ignoré */ }
    try { APP().stop(); } catch (e) { /* ignoré */ }
    bar();
    if (goBack) { APP().go('reglages'); setTimeout(function () { var el = q('#gdtCard'); if (el && el.scrollIntoView) el.scrollIntoView(); }, 80); }
  }
  function startOne(num) {
    if (T.cur) finishRun('remplacé');
    try { if (S()) S().testStop(); APP().stop(); } catch (e) { /* ignoré */ }
    var m = list().filter(function (x) { return String(x.num) === String(num); })[0] || { titre: String(num) };
    T.cur = { num: num, titre: m.titre, errs: [], warns: [], t0: Date.now(), tick: 0 };
    root.__GDTESTSTAGE = T.view === 'ecran';
    var ok = false;
    try {
      if (num === 'GD') { ok = APP().classic(); }
      else {
        ok = S().testStart(num, { auto: T.anim === 'auto', nb: 3 });
        if (!ok) T.msg = 'Une vraie partie est en cours : termine-la avant de lancer un test.';
        else { APP().go('salle'); }
      }
    } catch (e) { onErr('Au lancement : ' + (e && e.message || e)); ok = !!(S() && S()._state()); }
    if (!ok && !T.cur.errs.length) T.cur.errs.push('Le jeu ne démarre pas');
    if (!ok) { finishRun('échec'); if (T.seq) next(); else bar(); return; }
    T.n = 0; bar();
  }
  function next() {
    var s = T.seq; if (!s) return;
    s.i++;
    if (s.i >= s.list.length) { stopAll(true); T.msg = 'Vérification terminée : ' + Object.keys(T.rep).length + ' jeux testés.'; APP().go('reglages'); return; }
    s.t0 = Date.now(); startOne(s.list[s.i]);
  }
  function runAll() {
    if (S() && S().running() && !S().testIsTest()) { T.msg = 'Une vraie partie est en cours : termine-la avant de lancer un test.'; APP().go('reglages'); return; }
    T.rep = {}; T.seq = { list: list().map(function (x) { return x.num; }), i: -1, t0: Date.now() }; T.msg = ''; next();
  }
  function loop() {
    var c = T.cur; if (!c) return;
    c.tick++;
    var gd = c.num === 'GD', st = gd ? null : S()._state(), ended = false, gone = false;
    if (gd) { ended = !!(APP().resultTest && APP().resultTest()); gone = !ended && !APP().isTest(); }
    else { gone = !st; ended = !!(st && st.ph === 'end'); }
    if (T.bot && !ended && !gone) { try { if (gd) botGD(); else botSalle(); } catch (e) { onErr('Pilote : ' + (e && e.message || e)); } }
    if (c.tick % 3 === 0) addWarns(c);
    if (gone) { finishRun('arrêté'); if (T.seq) { T.seq = null; stopAll(true); } else bar(); return; }
    if (ended) { addWarns(c); finishRun('terminé'); if (T.seq) next(); else bar(); return; }
    if (T.seq && Date.now() - T.seq.t0 > T.dur * 1000) { finishRun('temps écoulé'); next(); return; }
    if (c.tick % 4 === 0) bar();
  }
  root.setInterval(loop, 900);

  // ---- barre flottante pendant un test -------------------------------------------------------------
  function css() {
    if (q('#gdtCss')) return;
    var st = document.createElement('style'); st.id = 'gdtCss';
    st.textContent = '#gdtBar{position:fixed;left:8px;bottom:calc(var(--navh,0px) + 8px);z-index:3000;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 16px);background:#111827;color:#fff;border:2px solid #ffd23f;border-radius:16px;padding:6px 8px;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)}' +
      '#gdtBar button{min-height:34px;padding:0 10px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;font:700 13px Inter,system-ui,sans-serif}' +
      '#gdtBar button.on{background:#ffd23f;color:#111;border-color:#ffd23f}#gdtBar .t{max-width:46vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.gtrow{display:flex;align-items:flex-start;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.gtrow .gts{width:22px;font-weight:800;text-align:center;flex:none}.gtrow .gok{color:var(--ok)}.gtrow .gwa{color:#f0a500}.gtrow .ger{color:var(--bad)}' +
      '.gtrow small{display:block;color:var(--mut);font-weight:400;line-height:1.35}.gtrow>div{flex:1;min-width:0}.gtrow button{min-height:36px;padding:0 12px;flex:none}';
    document.head.appendChild(st);
  }
  function bar() {
    css();
    var b = q('#gdtBar');
    if (!T.cur && !T.seq) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'gdtBar'; document.body.appendChild(b); }
    var c = T.cur, s = T.seq;
    var lab = c ? (s ? (s.i + 1) + '/' + s.list.length + ' · ' : '') + c.titre : 'Test';
    b.innerHTML = '<span class="t">Test · ' + esc(lab) + '</span>' +
      '<button data-gt="bot" class="' + (T.bot ? 'on' : '') + '">Auto</button>' +
      '<button data-gt="view">' + (T.view === 'ecran' ? 'Écran' : 'Admin') + '</button>' +
      (s ? '<button data-gt="skip">Suivant</button>' : '') +
      '<button data-gt="stop">Arrêter</button>';
  }

  // ---- carte dans les réglages ------------------------------------------------------------------------------
  function chips(key, items, cur) {
    return '<div class="sl-chips">' + items.map(function (it) { return '<button type="button" data-gt="opt:' + key + '" data-v="' + esc(it[0]) + '" class="' + (String(cur) === String(it[0]) ? 'on' : '') + '">' + it[1] + '</button>'; }).join('') + '</div>';
  }
  function row(t, body) { return '<div class="sl-opt rg"><label>' + t + '</label>' + body + '</div>'; }
  function cardHTML() {
    css();
    var L = list(), h = '<div class="sl-card" id="gdtCard"><b class="rgt">Tests</b>';
    h += row('Pilote automatique', chips('bot', [['1', 'Oui'], ['0', 'Non']], T.bot ? '1' : '0'));
    h += row('Vue', chips('view', [['admin', 'Admin'], ['ecran', 'Écran projeté']], T.view));
    h += row('Animation des jeux', chips('anim', [['admin', 'L\'admin anime'], ['auto', 'L\'admin joue']], T.anim));
    h += row('Durée par jeu avec « Tout vérifier »', chips('dur', [[10, '10 s'], [20, '20 s'], [40, '40 s'], [90, '90 s']], T.dur));
    var any = Object.keys(T.rep).length;
    h += '<div class="sl-bar"><button type="button" class="pri" data-gt="all">Tout vérifier</button>' + (any ? '<button type="button" data-gt="copy">Copier le rapport</button><button type="button" data-gt="clear">Effacer</button>' : '') + '</div>';
    if (T.msg) h += '<p class="small" role="status" style="margin:6px 0 0">' + esc(T.msg) + '</p>';
    L.forEach(function (g) {
      var r = T.rep[g.num], ic = '·', cl = '', det = '';
      if (r) {
        if (r.errs.length) { ic = '✕'; cl = 'ger'; } else if (r.warns.length) { ic = '⚠'; cl = 'gwa'; } else { ic = '✓'; cl = 'gok'; }
        det = '<small>' + esc(r.end) + ' · ' + r.secs + ' s' + (r.errs.length ? ' · ' + r.errs.length + ' erreur' + (r.errs.length > 1 ? 's' : '') : '') + (r.warns.length ? ' · ' + r.warns.length + ' remarque' + (r.warns.length > 1 ? 's' : '') : '') + '</small>' +
          r.errs.concat(r.warns).slice(0, 4).map(function (m) { return '<small>' + esc(m) + '</small>'; }).join('');
      }
      h += '<div class="gtrow"><span class="gts ' + cl + '">' + ic + '</span><div>' + (g.num === 'GD' ? '' : g.num + ' · ') + esc(g.titre) + det + '</div><button type="button" data-gt="g:' + g.num + '">Tester</button></div>';
    });
    return h + '</div>';
  }
  function report() {
    var o = ['Rapport de test · ' + innerWidth + 'x' + innerHeight + ' · vue ' + T.view + ' · ' + new Date().toLocaleString('fr-FR')];
    list().forEach(function (g) {
      var r = T.rep[g.num]; if (!r) return;
      o.push((r.errs.length ? 'ERREUR' : r.warns.length ? 'REMARQUE' : 'OK') + ' · ' + g.num + ' ' + g.titre + ' (' + r.end + ', ' + r.secs + ' s)');
      r.errs.concat(r.warns).forEach(function (m) { o.push('   - ' + m); });
    });
    return o.join('\n');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-gt]'); if (!b) return;
    e.stopPropagation();
    var p = (b.getAttribute('data-gt') || '').split(':'), a = p[0], v = b.getAttribute('data-v');
    if (a === 'opt') {
      var k = p[1]; if (k === 'bot') T.bot = v === '1'; else if (k === 'view') T.view = v === 'ecran' ? 'ecran' : 'admin'; else if (k === 'anim') T.anim = v === 'auto' ? 'auto' : 'admin'; else if (k === 'dur') T.dur = +v || 20;
      save(); APP().go('reglages'); return;
    }
    if (a === 'bot') { T.bot = !T.bot; save(); bar(); return; }
    if (a === 'view') { T.view = T.view === 'ecran' ? 'admin' : 'ecran'; save(); root.__GDTESTSTAGE = !!T.cur && T.view === 'ecran'; APP().go(T.cur && T.cur.num === 'GD' ? 'jouer' : 'salle'); bar(); return; }
    if (a === 'skip') { if (T.cur) finishRun('passé'); next(); return; }
    if (a === 'stop') { stopAll(true); return; }
    if (a === 'all') { runAll(); return; }
    if (a === 'g') { T.seq = null; T.msg = ''; startOne(p[1] === 'GD' ? 'GD' : +p[1]); return; }
    if (a === 'clear') { T.rep = {}; T.msg = ''; APP().go('reglages'); return; }
    if (a === 'copy') {
      var t = report();
      try { navigator.clipboard.writeText(t).then(function () { T.msg = 'Rapport copié : colle-le dans la conversation.'; APP().go('reglages'); }, function () { T.msg = 'Copie impossible.'; APP().go('reglages'); }); } catch (x) { T.msg = 'Copie impossible.'; APP().go('reglages'); }
      return;
    }
  }, true);

  root.GDTEST = { cardHTML: cardHTML, report: report, _state: T, audit: audit };
})(window);
