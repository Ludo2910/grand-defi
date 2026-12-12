// Le Grand Défi : la Salle de jeux.
// Le menu où l'on choisit son jeu, la préparation des équipes, et tout ce que les jeux ont en commun :
// équipes liées aux 5 buzzers (blanc, jaune, vert, bleu, rouge), premier appui, minuteries, scores,
// état envoyé à l'écran projeté, sons, reprise après rechargement.
// Les jeux eux-mêmes sont dans salle-jeux.js ; leurs contenus dans salle-data.js.
(function (root) {
  'use strict';

  var hasDom = typeof document !== 'undefined';
  var A = function () { return (root && root.SALLE_APP) || {}; };

  // Les 5 couleurs, dans l'ordre des buzzers.
  var BZC = [
    { name: 'blanc', fem: 'blanche', plur: 'Les Blancs', hex: '#F4F6FF', ink: '#0B1020' },
    { name: 'jaune', fem: 'jaune', plur: 'Les Jaunes', hex: '#FFD23F', ink: '#0B1020' },
    { name: 'vert', fem: 'verte', plur: 'Les Verts', hex: '#3DDC84', ink: '#0B1020' },
    { name: 'bleu', fem: 'bleue', plur: 'Les Bleus', hex: '#3B82F6', ink: '#FFFFFF' },
    { name: 'rouge', fem: 'rouge', plur: 'Les Rouges', hex: '#EF4444', ink: '#FFFFFF' }
  ];
  var FAMS = {
    quiz: ['Quiz de rapidité', '#4f8cff'], soiree: ['Soirée entre amis', '#ff9f43'], reflex: ['Réflexes et lumières', '#2ecc71'],
    coop: ['Coopératif', '#b36bff'], learn: ['Pour apprendre', '#1fc8b0']
  };

  var G = {};          // les jeux prêts : G[numéro] = définition
  var S = null;        // partie en cours (côté admin)
  var UI = { fam: 'all', pick: null, info: null, setup: null, ask: null };
  var tickId = null, lastSaved = 0;

  // ---- petits outils --------------------------------------------------------------------
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var now = function () { return A().now ? A().now() : Date.now(); };
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var norm = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var lsGet = function (k) { try { return JSON.parse(root.localStorage.getItem('gdefi_' + k)); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { root.localStorage.setItem('gdefi_' + k, JSON.stringify(v)); } catch (e) { /* ignoré */ } };
  var META = function () { return root.SALLE_META || []; };
  var meta = function (num) { return META().filter(function (m) { return m.num === num; })[0]; };
  var mmss = function (s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  var isProj = function () { return !!(A().proj && A().proj()); };
  var isSolo = function () { return !!(A().solo && A().solo()); };

  // ---- sons (synthétisés, pas de fichier) ------------------------------------------------
  var ac = null;
  function unlock() {
    if (!hasDom) return;
    try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* ignoré */ }
  }
  function note(f, t0, d, type, vol) {
    try {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
      o.type = type || 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) { /* ignoré */ }
  }
  function snd(kind) {
    if (!hasDom || (A().sound && !A().sound())) return;
    unlock(); if (!ac) return;
    if (kind === 'buzz') { note(880, 0, 0.18); note(1175, 0.14, 0.2); }
    else if (kind === 'good') { note(523, 0, 0.14, 'triangle', 0.3); note(659, 0.12, 0.14, 'triangle', 0.3); note(784, 0.24, 0.3, 'triangle', 0.3); }
    else if (kind === 'bad') { note(196, 0, 0.35, 'sawtooth', 0.22); note(147, 0.2, 0.4, 'sawtooth', 0.22); }
    else if (kind === 'ding') { note(1318, 0, 0.5, 'sine', 0.3); }
    else if (kind === 'tick') { note(1000, 0, 0.04, 'square', 0.12); }
    else if (kind === 'boom') { for (var i = 0; i < 6; i++) note(110 - i * 12, i * 0.05, 0.4, 'sawtooth', 0.3); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.16, 0.3, 'triangle', 0.3); }); }
    else if (kind === 'next') { note(660, 0, 0.1, 'square', 0.12); }
  }
  if (hasDom) {
    ['pointerdown', 'keydown', 'click'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  }

  // ---- liaison avec les buzzers (buzzers.js) -----------------------------------------------
  var hub = {
    open: function () { try { if (root.BZ && BZ.rearm) BZ.rearm(); } catch (e) { /* ignoré */ } },
    close: function () { try { if (root.BZ && BZ.closeAll) BZ.closeAll(); } catch (e) { /* ignoré */ } },
    live: function () { try { return !!(root.BZ && BZ.link && BZ.link() !== 'off'); } catch (e) { return false; } },
    light: function (i) { try { if (root.BZ && BZ.light) BZ.light(i); } catch (e) { /* ignoré */ } },
    hook: function (on) {
      try {
        if (!root.BZ || !BZ.hook) return;
        if (on) BZ.hook({ win: function (i) { press(i, 'hub'); }, exclusive: true });
        else BZ.hook(null);
      } catch (e) { /* ignoré */ }
    }
  };

  // ---- équipes ---------------------------------------------------------------------------------
  function teamBz(bz) { return S ? S.teams.filter(function (t) { return t.bz === bz; })[0] : null; }
  function alive() { return S ? S.teams.filter(function (t) { return !t.out; }) : []; }
  function locked(t) { return !!(S && S.lock && S.lock[t.bz]); }
  function add(t, n) { t.sc = Math.max(t.min == null ? -999 : t.min, (t.sc || 0) + n); }

  // ---- partie : démarrage, sauvegarde, publication -------------------------------------------
  function startGame(num, setup) {
    var g = G[num];
    if (!g) return;
    S = {
      num: num, id: 'p' + Date.now().toString(36), ph: 'setup', cfg: setup.opts || {}, teams: setup.teams.map(function (t) {
        return { bz: t.bz, name: t.name, sc: 0, out: 0 };
      }), lock: {}, buzz: null, tm: {}, fx: null, start: Date.now()
    };
    g.init(S);
    hub.hook(true);
    startTick();
    commit();
  }

  function endGame() {
    var g = S && G[S.num];
    if (g && S.ph !== 'end') S.ph = 'end';
    S = null; stopTick(); hub.hook(false); hub.open();
    lsSet('salle', null);
    if (A().publish) A().publish({ on: 0 });
    refresh();
  }

  function remember() {
    if (!S) return;
    var h = lsGet('salle_hist') || [];
    var rk = ranking();
    var g = G[S.num];
    h.unshift({ at: Date.now(), num: S.num, rk: rk.map(function (t) { return [t.name, g && g.noScore ? null : t.sc]; }) });
    lsSet('salle_hist', h.slice(0, 30));
  }

  function save() { if (S) { S.saved = Date.now(); lsSet('salle', S); } else lsSet('salle', null); }

  function ranking() {
    var g = S && G[S.num];
    if (g && g.rank) return g.rank(S);
    return S.teams.slice().sort(function (a, b) { return (b.sc || 0) - (a.sc || 0); });
  }

  // Les temps d'une partie sont gardés dans S.tm ; après un rechargement on les décale pour reprendre là où on s'est arrêté.
  function resume() {
    var s = lsGet('salle');
    if (!s || !s.num || !G[s.num]) return;
    var dt = Date.now() - (s.saved || Date.now());
    Object.keys(s.tm || {}).forEach(function (k) { if (typeof s.tm[k] === 'number') s.tm[k] += dt; });
    S = s; hub.hook(true); startTick();
  }

  function subOf() { var g = G[S.num]; return g.sub ? g.sub(S) : (S.sub || ''); }

  function view() {
    var g = G[S.num], m = meta(S.num) || {};
    return {
      on: 1, num: S.num, title: m.titre || g.title, sub: subOf(), ph: S.ph,
      teams: S.teams.map(function (t) { return { bz: t.bz, n: t.name, s: t.sc || 0, l: t.lives == null ? null : t.lives, o: t.out ? 1 : 0, k: locked(t) ? 1 : 0, r: t.rdy ? 1 : 0 }; }),
      buzz: S.buzz ? { bz: S.buzz.bz } : null,
      st: g.view(S), fx: S.fx, tm: S.tm, t: Date.now()
    };
  }

  function commit() {
    if (!S) return;
    if (S.ph === 'end') S.buzz = null;
    if (S.ph === 'end' && !S.recd) { S.recd = 1; remember(); }
    save();
    if (A().publish) A().publish(view());
    refresh();
  }

  function refresh() {
    if (!hasDom) return;
    var y = root.scrollY, ae = document.activeElement, key = ae && ae.getAttribute ? ae.getAttribute('data-g') : null, pos = null;
    try { pos = ae && ae.selectionStart; } catch (e) { pos = null; }
    if (A().rerender) A().rerender();
    try { root.scrollTo(0, y); } catch (e) { /* ignoré */ }
    // si l'admin était en train de taper un chiffre, on lui rend le curseur
    if (key) {
      var el = document.querySelector('[data-g="' + key + '"]');
      if (el) { el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (e) { /* ignoré */ } }
    }
  }

  function fx(kind) { S.fx = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), k: kind }; }

  // ---- premier appui ------------------------------------------------------------------------------
  function press(bz, src) {
    if (!S || !G[S.num]) return false;
    var t = teamBz(bz);
    if (!t) return false;
    var g = G[S.num], ok = g.press ? g.press(S, t, now()) : false;
    if (ok) {
      if (!(g.noBuzzFx)) fx('buzz');
      commit();
    } else if (src === 'hub' && S.ph !== 'end') {
      hub.open();   // appui qui ne compte pas (équipe bloquée, mauvais moment) : on réarme pour que les autres puissent buzzer
    }
    return ok;
  }

  // Prend la main : à appeler par les jeux quand l'appui est accepté.
  function grab(t) { S.buzz = { bz: t.bz, t: now() }; return true; }

  function tickGame() {
    if (!S) return;
    var g = G[S.num];
    if (g.tick && g.tick(S, now())) commit();
  }
  function startTick() { if (!tickId && hasDom) tickId = root.setInterval(tickGame, 250); }
  function stopTick() { if (tickId) { root.clearInterval(tickId); tickId = null; } }

  // ---- questions de la banque de l'appli (celle du Grand Défi) ------------------------------------
  var MATS = ['Maths', 'Français', 'Histoire-Géo-EMC', 'SVT', 'Physique-Chimie', 'Technologie', 'Anglais', 'Culture générale'];
  var TIERS = { 'Facile': [1, 2], 'Moyen': [2, 3], 'Difficile': [4, 5], 'Mélangé': [1, 2, 3, 4, 5] };
  var seen = null;
  function seenSet() { if (!seen) seen = lsGet('salle_seen') || []; return seen; }
  function drawQ(cfg, used) {
    var P = A().pool;
    if (!P) return null;
    var tiers = TIERS[cfg.diff] || TIERS['Moyen'], mats = cfg.mat && cfg.mat !== 'Toutes' ? [cfg.mat] : MATS;
    var sn = seenSet();
    for (var pass = 0; pass < 3; pass++) {
      for (var n = 0; n < 24; n++) {
        var mat = pick(mats), tier = pass === 2 ? rnd(1, 5) : pick(tiers), list = [];
        try { list = P(cfg.niv || '5e', mat, tier) || []; } catch (e) { list = []; }
        list = list.filter(function (q) { return !q.img && !(used && used[q.qid]) && (pass > 0 || sn.indexOf(q.qid) < 0); });
        if (list.length) {
          var q = pick(list);
          if (used) used[q.qid] = 1;
          sn.push(q.qid); if (sn.length > 500) sn.splice(0, sn.length - 500);
          lsSet('salle_seen', sn);
          return { qid: q.qid, q: q.q, a: q.a, h: q.h || '', x: q.x || '', mat: mat };
        }
      }
    }
    return null;
  }

  // ---- éléments d'interface communs -----------------------------------------------------------------
  var btn = function (label, act, cls, extra) {
    return '<button type="button" class="' + (cls || '') + '" data-sl="' + act + '"' + (extra || '') + '>' + label + '</button>';
  };
  var dot = function (bz) { return '<i class="sl-dot" style="background:' + BZC[bz].hex + '"></i>'; };

  function css() {
    if (!hasDom || document.getElementById('slCss')) return;
    var s = document.createElement('style');
    s.id = 'slCss';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  var CSS = [
    '.sl h2{margin:0 0 4px}.sl .mut{color:var(--mut)}.sl .small{font-size:14px}',
    '.sl-fams{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.sl-fams button{min-height:42px;padding:0 16px;border-radius:999px;font-weight:700;border:2px solid var(--line);background:var(--surf);color:var(--ink)}',
    '.sl-fams button.on{border-color:var(--acc);color:var(--acc);background:var(--soft)}',
    '.sl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}',
    '.sl-tile{position:relative;display:flex;flex-direction:column;text-align:left;padding:0;border-radius:16px;overflow:hidden;border:2px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;min-height:0}',
    '.sl-tile img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:#0b1020}',
    '.sl-tile .tb{padding:10px 12px 12px;display:flex;flex-direction:column;gap:4px}.sl-tile b{font-size:17px}.sl-tile span{font-size:13px;color:var(--mut)}',
    '.sl-tile .bd{position:absolute;top:8px;right:8px;padding:4px 10px;border-radius:999px;font-weight:800;font-size:12px;background:var(--acc);color:var(--on)}',
    '.sl-tile .bd.soon{background:rgba(11,16,32,.85);color:var(--mut);border:1px solid var(--line)}',
    '.sl-tile.soon img{filter:grayscale(.7) brightness(.7)}.sl-tile:hover,.sl-tile:focus-visible{border-color:var(--acc)}',
    '.sl-tile.classic{border-color:var(--acc)}',
    '.sl-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;margin:14px 0}',
    '.sl-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.sl-chips button{min-height:44px;padding:0 16px;border-radius:12px;border:2px solid var(--line);background:var(--surf);color:var(--ink);font-weight:700}',
    '.sl-chips button.on{border-color:var(--acc);background:var(--soft);color:var(--acc)}',
    '.sl-trow{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.sl-trow:first-child{border-top:0}',
    '.sl-trow input{flex:1;min-height:44px}.sl-dot{display:inline-block;width:22px;height:22px;border-radius:50%;border:2px solid rgba(255,255,255,.35);flex:none}',
    '.sl-opt{margin-top:14px}.sl-opt label{display:block;font-weight:700}',
    '.sl-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:14px 0}.sl-bar .pri,.sl-bar .big{min-height:52px;font-size:17px}',
    '.sl-buzzed{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;font-weight:800;font-size:clamp(17px,4.2vw,24px);margin:12px 0;animation:slpop .25s ease-out}',
    '@keyframes slpop{from{transform:scale(.96);opacity:.5}to{transform:none;opacity:1}}',
    '.sl-q{font-size:clamp(20px,4.6vw,28px);font-weight:700;line-height:1.3}',
    '.sl-ans{margin:10px 0;padding:12px 14px;border-radius:12px;border:2px dashed var(--acc);background:rgba(255,210,63,.08)}.sl-ans b{color:var(--acc)}',
    '.sl-judge{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}.sl-judge button{min-height:68px;font-size:20px;font-weight:800;border-radius:14px;border:0}',
    '.sl-judge .ok{background:var(--ok);color:#052e16}.sl-judge .ko{background:var(--bad);color:#2a0606}',
    '.sl-sc{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.sl-sc .t{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;border:2px solid var(--line);background:var(--surf)}',
    '.sl-sc .t b{min-width:1.6em;text-align:center;font-size:20px}.sl-sc .t button{min-height:34px;min-width:34px;padding:0;border-radius:8px;font-size:18px}',
    '.sl-sc .t.out{opacity:.4}.sl-sc .t.lk{border-style:dashed}',
    '.sl-manual{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.sl-manual button{min-height:40px;padding:0 12px;border-radius:10px;border:2px solid var(--line);background:var(--surf);color:var(--ink);font-weight:700}',
    '.sl-pb{height:10px;border-radius:999px;background:var(--line);overflow:hidden;margin:8px 0}.sl-pb i{display:block;height:100%;background:var(--acc);width:0}',
    '.sl-hist li{margin:4px 0}.sl-hist{padding-left:18px;margin:6px 0}',
    '.sl-info{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;align-items:start}@media(max-width:760px){.sl-info{grid-template-columns:1fr}}',
    '.sl-info img{width:100%;border-radius:14px;display:block}',
    // écran des joueurs
    '.sl-scr{container-type:size;--tc:transparent;flex:1;min-height:0;display:flex;flex-direction:column;gap:1.6cqh;position:relative;border-radius:22px;padding:14px 16px 12px;transition:box-shadow .2s}',
    '.sl-scr.buzzed{box-shadow:inset 0 0 0 1.4cqh var(--tc),0 0 8cqh var(--tc)}',
    '.sl-top{display:flex;align-items:baseline;justify-content:space-between;gap:20px;padding:0 1cqw}',
    '.sl-gname{font-weight:800;font-size:clamp(20px,2.4cqw,38px);letter-spacing:.01em}.sl-gname span{color:var(--acc)}',
    '.sl-ph{color:var(--mut);font-size:clamp(14px,1.6cqw,26px);font-weight:600}',
    '.sl-stage{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:2.4cqh;padding:0 3cqw;position:relative}',
    '.sl-bz{display:inline-flex;align-items:center;gap:1.2cqw;padding:1cqh 2.4cqw;border-radius:999px;font-weight:800;font-size:clamp(22px,3.2cqw,52px);animation:slpop .25s ease-out}',
    '.sl-bq{font-weight:750;line-height:1.22;font-size:clamp(28px,4.4cqw,76px);max-width:92cqw;text-wrap:balance}',
    '.sl-ba{font-weight:800;color:var(--acc);font-size:clamp(30px,4.8cqw,84px);text-wrap:balance}.sl-bs{color:var(--mut);font-size:clamp(16px,2cqw,32px)}',
    '.sl-teams{display:flex;gap:1.1cqw;justify-content:center;padding:0 1cqw 1cqh}',
    '.sl-t{flex:1;max-width:21cqw;min-width:0;padding:1.2cqh .8cqw;border-radius:18px;border:3px solid var(--tc);background:rgba(21,27,51,.85);display:flex;flex-direction:column;align-items:center;gap:.2cqh;position:relative;transition:transform .2s,background .2s}',
    '.sl-t .n{font-weight:700;font-size:clamp(14px,1.6cqw,26px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.sl-t .s{font-weight:800;font-size:clamp(30px,4cqw,68px);line-height:1}',
    '.sl-t.lit{background:var(--tc);color:var(--ink2);transform:scale(1.07);box-shadow:0 0 5cqh var(--tc)}',
    '.sl-t.lk{opacity:.5;border-style:dashed}.sl-t.out{opacity:.22;text-decoration:line-through}',
    '.sl-t .rd{position:absolute;top:-1.2cqh;right:-.5cqw;background:var(--ok);color:#052e16;border-radius:999px;font-weight:800;font-size:clamp(12px,1.3cqw,22px);padding:.3cqh .8cqw}',
    '.sl-t .hp{font-size:clamp(14px,1.8cqw,28px);letter-spacing:.1em}',
    '.sl-timer{width:min(70cqw,900px);height:1.6cqh;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}.sl-timer i{display:block;height:100%;width:100%;background:var(--acc);transform-origin:left}',
    '.sl-big{font-weight:800;font-size:clamp(60px,12cqw,200px);line-height:1}',
    '.sl-podium{display:flex;align-items:flex-end;justify-content:center;gap:2cqw;margin-top:2cqh}.sl-podium .p{display:flex;flex-direction:column;align-items:center;gap:1cqh;font-weight:800}',
    '.sl-podium .b{width:min(18cqw,230px);border-radius:14px 14px 0 0;display:flex;align-items:flex-start;justify-content:center;font-size:clamp(30px,4cqw,64px);padding-top:1cqh}',
    '.sl-podium .pn{font-size:clamp(18px,2.4cqw,40px)}',
    '.sl-letters{display:flex;flex-wrap:wrap;gap:1cqw;justify-content:center}.sl-letters b{width:clamp(34px,5.6cqw,92px);height:clamp(46px,7.6cqw,124px);display:flex;align-items:center;justify-content:center;border-radius:12px;background:var(--card);border:3px solid var(--line);font-size:clamp(28px,4.6cqw,78px)}',
    '.sl-letters b.on{border-color:var(--acc);color:var(--acc)}',
    '.sl-clues{display:flex;flex-direction:column;gap:1.2cqh;width:min(92cqw,1500px);text-align:left}',
    '.sl-clues .c{display:flex;gap:1.4cqw;align-items:center;padding:1.3cqh 1.6cqw;border-radius:16px;background:#1c2a5a;border:2px solid #4f8cff;font-size:clamp(18px,2.6cqw,44px);font-weight:650;animation:slpop .3s ease-out}',
    '.sl-clues .c i{font-style:normal;font-weight:800;color:var(--acc);min-width:3.2em;font-size:.7em}.sl-clues .c.no{background:transparent;border:2px dashed var(--line);color:var(--mut)}',
    '.sl-bomb{width:clamp(120px,22cqw,340px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#555,#111 70%);display:flex;align-items:center;justify-content:center;font-size:clamp(50px,9cqw,140px);box-shadow:0 0 6cqh #ff7a00;animation:slbomb 1s infinite}',
    '@keyframes slbomb{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}',
    '.sl-res{display:flex;flex-direction:column;gap:1cqh;width:min(80cqw,1100px)}.sl-res .r{display:flex;align-items:center;gap:1.4cqw;padding:1.2cqh 1.6cqw;border-radius:14px;background:var(--card);border:3px solid var(--tc);font-size:clamp(18px,2.4cqw,40px);font-weight:700}',
    '.sl-res .r b{flex:1;text-align:left}.sl-res .r em{font-style:normal;color:var(--mut);font-size:.8em}.sl-res .r.win{background:var(--tc);color:var(--ink2)}',
    '.sl-slots{display:flex;flex-wrap:wrap;gap:.8cqw;justify-content:center;max-width:90cqw}.sl-slots i{width:clamp(28px,4cqw,66px);height:clamp(28px,4cqw,66px);border-radius:50%;border:3px solid var(--line);display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:800;font-size:clamp(14px,2cqw,34px)}',
    '.sl-slots i.on{background:var(--ok);border-color:var(--ok);color:#052e16}',
    // mode un seul ordinateur : écran à gauche, commandes à droite
    '.sl-solo{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,380px);gap:16px}',
    '.sl-solo .sl-ctl{overflow:auto;border-radius:16px;background:var(--surf);border:1px solid var(--line);padding:14px;min-height:0}',
    '.sl-solo .sl-scrw{display:flex;flex-direction:column;min-height:0}',
    '@media(max-width:900px){.sl-solo{grid-template-columns:1fr;grid-template-rows:minmax(0,55%) minmax(0,45%)}}',
    '@media(prefers-reduced-motion:reduce){.sl-bomb,.sl-bz,.sl-clues .c,.sl-buzzed{animation:none}}'
  ].join('') + (root.SALLE_THEMES_CSS || '');

  // ---- le menu des jeux ---------------------------------------------------------------------------------------
  function hubHTML() {
    var h = '<div class="sl"><h2>Salle de jeux</h2><p class="mut">Choisis un jeu. Les jeux marqués « Prêt » se jouent tout de suite avec tes buzzers ; les autres arrivent un par un.</p>';
    if (S) {
      var m = meta(S.num) || {};
      h += '<div class="sl-card"><b>Une partie est en cours : ' + esc(m.titre || '') + '</b><div class="sl-bar">' + btn('Reprendre', 'resume', 'pri big') + btn('Abandonner', 'quit', 'big') + '</div></div>';
    }
    h += '<div class="sl-fams">' + btn('Tous', 'fam:all', UI.fam === 'all' ? 'on' : '') + Object.keys(FAMS).map(function (k) { return btn(FAMS[k][0], 'fam:' + k, UI.fam === k ? 'on' : ''); }).join('') + '</div>';
    h += '<div class="sl-grid">';
    if (UI.fam === 'all' || UI.fam === 'quiz') {
      h += '<button type="button" class="sl-tile classic" data-sl="classic"><span class="bd">Prêt</span><img src="jeux/01.jpg" alt="" loading="lazy"><span class="tb"><b>Le Grand Défi : plateau classique</b><span>Le jeu de départ : 8 matières, 5 niveaux de points, par équipes ou en solo.</span></span></button>';
    }
    META().forEach(function (m) {
      if (m.num === 1) return;
      if (UI.fam !== 'all' && m.fam !== UI.fam) return;
      var ready = !!G[m.num];
      h += '<button type="button" class="sl-tile' + (ready ? '' : ' soon') + '" data-sl="open:' + m.num + '"><span class="bd' + (ready ? '' : ' soon') + '">' + (ready ? 'Prêt' : 'Bientôt') + '</span><img src="jeux/' + String(m.num).padStart(2, '0') + '.jpg" alt="" loading="lazy"><span class="tb"><b>' + esc(m.titre) + '</b><span>' + esc(m.accroche) + '</span></span></button>';
    });
    h += '</div>';
    var hist = lsGet('salle_hist') || [];
    if (hist.length) {
      h += '<div class="sl-card"><b>Dernières parties</b><ul class="sl-hist">' + hist.slice(0, 5).map(function (x) {
        var m = meta(x.num) || {};
        return '<li>' + esc(new Date(x.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + ' · ' + esc(m.titre || '') + ' : ' + x.rk.map(function (r, i) { return (i + 1) + '. ' + esc(r[0]) + (r[1] == null ? '' : ' (' + r[1] + ')'); }).join(', ') + '</li>';
      }).join('') + '</ul></div>';
    }
    return h + '</div>';
  }

  function infoHTML(num) {
    var m = meta(num), g = G[num];
    var votes = lsGet('salle_votes') || {};
    return '<div class="sl"><div class="sl-bar">' + btn('← Tous les jeux', 'back', '') + '</div><div class="sl-info"><img src="jeux/' + String(num).padStart(2, '0') + '.jpg" alt="">' +
      '<div><h2>' + esc(m.titre) + '</h2><p class="mut">' + esc(m.accroche) + '</p><p><b>Comment ça se joue.</b> ' + esc(m.regle) + '</p><p><b>Et les buzzers ?</b> ' + esc(m.buzzers) + '</p>' +
      (g ? '<div class="sl-bar">' + btn('Préparer la partie', 'setup:' + num, 'pri big') + '</div>' :
        '<p class="mut">Ce jeu n\'est pas encore prêt.</p><div class="sl-bar">' + btn(votes[num] ? '★ Je le veux en premier' : '☆ Je le veux en premier', 'vote:' + num, votes[num] ? 'on' : '') + '</div>') +
      '</div></div></div>';
  }

  // ---- préparation de la partie -------------------------------------------------------------------------------
  function defaultSetup(num) {
    var g = G[num], last = lsGet('salle_setup') || {};
    var names = last.names || [];
    var teams = [];
    for (var i = 0; i < 5; i++) teams.push({ bz: i, name: names[i] || BZC[i].plur });
    var opts = {};
    (g.opts || []).forEach(function (o) { opts[o.k] = (last.opts && last.opts[num] && last.opts[num][o.k] != null) ? last.opts[num][o.k] : o.def; });
    return { nb: Math.max(g.min || 2, Math.min(g.max || 5, last.nb || 3)), teams: teams, opts: opts };
  }

  function setupHTML(num) {
    var g = G[num], m = meta(num), u = UI.setup;
    var h = '<div class="sl"><div class="sl-bar">' + btn('← Tous les jeux', 'back', '') + '</div><h2>' + esc(m.titre) + '</h2><p class="mut">' + esc(m.regle) + '</p>';
    h += '<div class="sl-card"><b>Équipes</b><p class="mut small">Chaque équipe a la couleur de son buzzer. Les équipes sont prises dans l\'ordre : blanc, jaune, vert, bleu, rouge.</p><div class="sl-chips">';
    for (var n = g.min || 2; n <= (g.max || 5); n++) h += btn(n + ' équipes', 'nb:' + n, n === u.nb ? 'on' : '');
    h += '</div>';
    for (var i = 0; i < u.nb; i++) {
      h += '<div class="sl-trow">' + dot(i) + '<input type="text" maxlength="24" data-name="' + i + '" value="' + esc(u.teams[i].name) + '" aria-label="Nom de l\'équipe ' + BZC[i].fem + '"></div>';
    }
    h += '</div>';
    if ((g.opts || []).length) {
      h += '<div class="sl-card"><b>Réglages</b>';
      g.opts.forEach(function (o) {
        h += '<div class="sl-opt"><label>' + esc(o.lab) + '</label><div class="sl-chips">' + o.choices.map(function (c) {
          var v = typeof c === 'object' ? c.v : c, lab = typeof c === 'object' ? c.l : c;
          return '<button type="button" data-sl="opt:' + o.k + '" data-v="' + esc(v) + '" class="' + (String(u.opts[o.k]) === String(v) ? 'on' : '') + '">' + esc(lab) + '</button>';
        }).join('') + '</div>' + (o.help ? '<p class="mut small" style="margin:6px 0 0">' + esc(o.help) + '</p>' : '') + '</div>';
      });
      h += '</div>';
    }
    h += '<div class="sl-card"><b>Buzzers</b><p class="mut small" style="margin:6px 0 0">' + (hub.live() ? 'La centrale est connectée : appuie sur un buzzer pour jouer.' : 'Pas de centrale connectée. Tu peux jouer avec les touches 1 à 5 du clavier, ou avec les boutons « Buzz » de la page (ou connecte la centrale dans l\'onglet Buzzers).') + '</p></div>';
    h += '<div class="sl-bar">' + btn('Lancer la partie', 'start:' + num, 'pri big') + '</div></div>';
    return h;
  }

  // ---- la partie, côté admin ------------------------------------------------------------------------------
  function adminHTML() {
    var g = G[S.num], m = meta(S.num) || {};
    var h = '<div class="sl" data-th="' + S.num + '"><div class="sl-bar" style="justify-content:space-between"><div><b>' + esc(m.titre || '') + '</b> <span class="mut small">' + esc(subOf()) + '</span></div><div class="row">' +
      (UI.ask === 'quit' ? btn('Confirmer : abandonner', 'quit2', 'bad') + btn('Non', 'noquit', '') : btn('Quitter', 'quit', '')) + '</div></div>';
    if (S.buzz) {
      var t = teamBz(S.buzz.bz), c = BZC[S.buzz.bz];
      h += '<div class="sl-buzzed" style="background:' + c.hex + ';color:' + c.ink + '">' + dot(S.buzz.bz) + '<span>' + esc(c.name.toUpperCase()) + ' a la main · ' + esc(t.name) + '</span></div>';
    }
    h += g.admin(S);
    h += '<div class="sl-sc">' + S.teams.map(function (t) {
      return '<div class="t' + (t.out ? ' out' : '') + (locked(t) ? ' lk' : '') + '">' + dot(t.bz) + '<span>' + esc(t.name) + '</span>' + (t.lives != null ? '<span>' + '♥'.repeat(Math.max(0, t.lives)) + '</span>' : '') +
        btn('−', 'adj:' + t.bz + ':-1', '', ' aria-label="Retirer un point à ' + esc(t.name) + '"') + '<b>' + (t.sc || 0) + '</b>' + btn('+', 'adj:' + t.bz + ':1', '', ' aria-label="Donner un point à ' + esc(t.name) + '"') + '</div>';
    }).join('') + '</div>';
    h += '<div class="sl-manual"><span class="mut small">Buzz à la main :</span>' + S.teams.map(function (t) {
      return '<button type="button" data-sl="buzz:' + t.bz + '">' + dot(t.bz) + ' ' + esc(BZC[t.bz].name) + '</button>';
    }).join('') + btn('Réarmer', 'rearm', '') + '</div>';
    return h + '</div>';
  }

  // ---- l'écran projeté ---------------------------------------------------------------------------------------------
  function screenHTML(v) {
    css();
    var g = G[v.num], c = v.buzz ? BZC[v.buzz.bz] : null;
    if (hasDom) document.body.setAttribute('data-slth', v.num);
    var h = '<div class="sl-scr' + (c ? ' buzzed' : '') + '" data-th="' + v.num + '"' + (c ? ' style="--tc:' + c.hex + '"' : '') + ' data-fx="' + esc(v.fx ? v.fx.id : '') + '" data-fxk="' + esc(v.fx ? v.fx.k : '') + '">';
    h += '<div class="sl-top"><div class="sl-gname">' + esc(v.title) + '</div><div class="sl-ph">' + esc(v.sub) + '</div></div>';
    h += '<div class="sl-stage">';
    if (c) {
      var tn = (v.teams.filter(function (t) { return t.bz === v.buzz.bz; })[0] || {}).n || '';
      h += '<div class="sl-bz" style="background:' + c.hex + ';color:' + c.ink + '">' + dot(v.buzz.bz) + esc(c.name.toUpperCase()) + ' · ' + esc(tn) + '</div>';
    }
    h += g && g.screen ? g.screen(v) : '';
    h += '</div>';
    h += '<div class="sl-teams">' + v.teams.map(function (t) {
      var cc = BZC[t.bz], lit = v.buzz && v.buzz.bz === t.bz;
      return '<div class="sl-t' + (lit ? ' lit' : '') + (t.k ? ' lk' : '') + (t.o ? ' out' : '') + '" style="--tc:' + cc.hex + ';--ink2:' + cc.ink + '">' + (t.r ? '<span class="rd">prêt</span>' : '') +
        '<div class="n">' + esc(t.n) + '</div>' + (t.l != null ? '<div class="s hp">' + (t.l > 0 ? '♥'.repeat(t.l) : '✕') + '</div>' : '<div class="s">' + t.s + '</div>') + '</div>';
    }).join('') + '</div></div>';
    return h;
  }

  var lastFx = null;
  // Appelé après chaque dessin de l'écran : son de l'événement, et minuteries qui avancent toutes seules.
  function screenAfter() {
    if (!hasDom) return;
    var el = document.querySelector('.sl-scr');
    if (!el) return;
    var id = el.getAttribute('data-fx');
    if (id && id !== lastFx) {
      var first = lastFx === null;
      lastFx = id;
      if (!first) snd(el.getAttribute('data-fxk'));
    } else if (lastFx === null) lastFx = id || '';
  }
  function tickers() {
    if (!hasDom) return;
    var t = now();
    document.querySelectorAll('[data-cd]').forEach(function (e) {
      var end = +e.getAttribute('data-cd');
      e.textContent = Math.max(0, Math.ceil((end - t) / 1000));
    });
    document.querySelectorAll('[data-bar]').forEach(function (e) {
      var p = e.getAttribute('data-bar').split(','), a = +p[0], b = +p[1];
      var f = b > a ? Math.max(0, Math.min(1, (b - t) / (b - a))) : 0;
      var i = e.firstElementChild || e;
      i.style.transform = 'scaleX(' + f.toFixed(3) + ')';
      if (e.hasAttribute('data-bar')) i.style.background = f < 0.25 ? 'var(--bad)' : 'var(--acc)';
    });
    document.querySelectorAll('[data-pulse]').forEach(function (e) {
      var end = +e.getAttribute('data-pulse'), left = Math.max(0, end - t) / 1000;
      e.style.animationDuration = Math.max(0.12, Math.min(1, left / 25)).toFixed(2) + 's';
    });
  }
  if (hasDom) root.setInterval(tickers, 100);

  // Barre de temps et compte à rebours prêts à l'emploi pour les jeux.
  function timerBar(t0, t1) { return '<div class="sl-timer" data-bar="' + Math.round(t0) + ',' + Math.round(t1) + '"><i></i></div>'; }
  function cd(end) { return '<span data-cd="' + Math.round(end) + '"></span>'; }

  // ---- actions de l'interface ---------------------------------------------------------------------------------------
  function act(name, el) {
    var p = name.split(':'), a = p[0];
    if (a === 'fam') { UI.fam = p[1]; UI.pick = null; UI.info = null; }
    else if (a === 'open') { UI.info = +p[1]; UI.pick = null; }
    else if (a === 'back') { UI.info = null; UI.pick = null; UI.setup = null; }
    else if (a === 'vote') { var v = lsGet('salle_votes') || {}; v[p[1]] = !v[p[1]]; lsSet('salle_votes', v); }
    else if (a === 'setup') { UI.pick = +p[1]; UI.info = null; UI.setup = defaultSetup(+p[1]); }
    else if (a === 'nb') { UI.setup.nb = +p[1]; }
    else if (a === 'opt') { UI.setup.opts[p[1]] = el.getAttribute('data-v'); }
    else if (a === 'start') {
      var u = UI.setup;
      var last = lsGet('salle_setup') || { opts: {} };
      last.names = u.teams.map(function (t) { return t.name; }); last.nb = u.nb; last.opts = last.opts || {}; last.opts[+p[1]] = u.opts; lsSet('salle_setup', last);
      UI.pick = null; UI.info = null;
      unlock();
      startGame(+p[1], { teams: u.teams.slice(0, u.nb), opts: u.opts });
      return;
    }
    else if (a === 'classic') { if (A().classic) A().classic(); return; }
    else if (a === 'resume') { UI.info = null; UI.pick = null; if (A().show) A().show(); return; }
    else if (a === 'quit') { UI.ask = 'quit'; }
    else if (a === 'noquit') { UI.ask = null; }
    else if (a === 'quit2') { UI.ask = null; endGame(); return; }
    else if (a === 'adj' && S) { var t = teamBz(+p[1]); if (t) { add(t, +p[2]); commit(); } return; }
    else if (a === 'buzz' && S) { unlock(); press(+p[1], 'tap'); return; }
    else if (a === 'rearm' && S) { S.buzz = null; hub.open(); if (G[S.num].rearm) G[S.num].rearm(S); commit(); return; }
    else if (a === 'g' && S) {
      var g = G[S.num];
      if (g.act && g.act(S, p[1], p[2], el)) commit();
      return;
    }
    refresh();
  }

  function mount(el) {
    if (!el) return;
    el.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('[data-sl]') : null;
      if (!b || b.disabled) return;
      act(b.getAttribute('data-sl'), b);
    };
    el.oninput = function (e) {
      var i = e.target && e.target.getAttribute && e.target.getAttribute('data-name');
      if (i != null && UI.setup) UI.setup.teams[+i].name = e.target.value.slice(0, 24);
      var gi = e.target && e.target.getAttribute && e.target.getAttribute('data-g');
      if (gi != null && S && G[S.num].input) { G[S.num].input(S, gi, e.target.value, e.target); save(); }
    };
  }

  // Page « Salle de jeux » de l'onglet (téléphone ou ordinateur de l'admin).
  function html() {
    css();
    if (S) return adminHTML();
    if (UI.pick != null && UI.setup) return setupHTML(UI.pick);
    if (UI.info != null) return infoHTML(UI.info);
    return hubHTML();
  }

  // Mode « un seul ordinateur » : l'écran des joueurs à gauche, les commandes à droite.
  function soloHTML() {
    css();
    return '<div class="sl-solo"><div class="sl-scrw">' + screenHTML(view()) + '</div><div class="sl-ctl" id="slCtl">' + adminHTML() + '</div></div>';
  }

  function register(num, def) { G[num] = def; def.num = num; }
  function running() { return !!S; }

  // Clavier : touches 1 à 5 = buzzers blanc, jaune, vert, bleu, rouge.
  if (hasDom) {
    document.addEventListener('keydown', function (e) {
      if (!S || isProj()) return;
      var tg = e.target && e.target.tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '5') { press(+e.key - 1, 'key'); }
    });
  }

  var api = {
    html: html, soloHTML: soloHTML, screenHTML: screenHTML, screenAfter: screenAfter, mount: mount, running: running,
    register: register, resume: resume, press: press,
    // outils pour les jeux
    u: {
      esc: esc, now: now, rnd: rnd, pick: pick, shuffle: shuffle, norm: norm, btn: btn, dot: dot, mmss: mmss, fx: fx, snd: snd, hub: hub, grab: grab,
      alive: alive, teamBz: teamBz, locked: locked, add: add, drawQ: drawQ, timerBar: timerBar, cd: cd, BZC: BZC, MATS: MATS, commit: function () { commit(); },
      remember: remember, ranking: ranking, data: function () { return root.SALLE_DATA || {}; }
    },
    // pour les tests
    _state: function () { return S; }, _ui: UI, _games: G
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SALLE = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
