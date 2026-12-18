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
  // Les catégories de jeux (un jeu = une catégorie). L'ordre ici est l'ordre d'affichage.
  var FAMS = {
    reflexion: ['Réflexion', '#7a5cf0'], quiz: ['Culture et quiz', '#4f8cff'], reflex: ['Réflexes', '#2ecc71'], mouv: ['Mouvement', '#ff7a1a'],
    soiree: ['Créativité et soirée', '#ff9f43'], coop: ['En équipe', '#d6489a'], learn: ['Apprendre', '#1fc8b0']
  };
  var CATOF = { 3: 'reflexion', 5: 'reflexion', 6: 'reflexion', 7: 'reflexion', 20: 'reflexion', 22: 'reflexion',
    1: 'quiz', 2: 'quiz', 4: 'quiz', 8: 'quiz', 26: 'quiz',
    14: 'reflex', 15: 'reflex', 16: 'reflex', 17: 'reflex', 18: 'reflex', 19: 'reflex',
    9: 'soiree', 10: 'soiree', 11: 'soiree', 12: 'soiree', 13: 'soiree',
    21: 'coop', 23: 'coop', 24: 'learn', 25: 'learn', 27: 'learn' };
  (root.SALLE_META || []).forEach(function (m) { if (CATOF[m.num]) m.fam = CATOF[m.num]; });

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
  // Deux espaces séparés : « col » (collégiens) et « fam » (famille et amis). Joueurs, historiques et réglages ne se mélangent jamais.
  var space = function () { return S ? (S.space || 'fam') : (lsGet('espace') === 'col' || !lsGet('espace') ? 'col' : 'fam'); };
  var K = function (k) { return (space() === 'col' ? 'col_' : '') + k; };
  var lsSet = function (k, v) { try { root.localStorage.setItem('gdefi_' + k, JSON.stringify(v)); } catch (e) { /* ignoré */ } cloudDirty(k); };
  // ---- mémoire partagée entre les appareils (table defi_salle) : profils, ce que chacun a déjà eu, historique -----------
  // Chaque clé est envoyée quelques secondes après un changement ; à l'envoi comme à la connexion, on fusionne avec ce qui est en ligne
  // (on additionne les souvenirs, on n'efface jamais ceux d'un autre appareil).
  var CLOUD_RE = /^(col_)?salle_(players|log|hist|ps_.+|seen_.+)$/, cloudQ = {}, cloudT = 0, cloudBusy = false;
  function cloudSb() { try { return root.GD_SB ? root.GD_SB() : null; } catch (e) { return null; } }
  function cloudDirty(k) { if (!CLOUD_RE.test(k) || !cloudSb()) return; cloudQ[k] = 1; clearTimeout(cloudT); cloudT = setTimeout(cloudPush, 5000); }
  function cloudMerge(k, a, b) {   // a = ici, b = en ligne
    if (!Array.isArray(a)) return b; if (!Array.isArray(b)) return a;
    var base = k.replace(/^col_/, ''), seen = {}, out = [];
    var key = /^salle_(ps_|seen_)/.test(base) ? function (x) { return String(x); } : base === 'salle_players' ? function (x) { return x && x.id; } :
      base === 'salle_log' ? function (x) { return x && [x.at, x.pid, x.num].join('|'); } : function (x) { return x && [x.at, x.num].join('|'); };
    b.concat(a).forEach(function (x) { var q = key(x); if (q == null || seen[q]) return; seen[q] = 1; out.push(x); });
    if (base === 'salle_log') { out.sort(function (x, y) { return x.at - y.at; }); out = out.slice(-3000); }
    else if (base === 'salle_hist') { out.sort(function (x, y) { return y.at - x.at; }); out = out.slice(0, 300); }
    else if (/^salle_ps_/.test(base)) out = out.slice(-PCAP);
    else if (/^salle_seen_/.test(base)) out = out.slice(-40000);
    return out;
  }
  function cloudLocal(k, v) { try { root.localStorage.setItem('gdefi_' + k, JSON.stringify(v)); } catch (e) { /* ignoré */ } }
  function cloudForget() { seenC = {}; psC = {}; }
  function cloudPush() {
    var sb = cloudSb(), ks = Object.keys(cloudQ); if (!sb || !ks.length) return;
    if (cloudBusy) { cloudT = setTimeout(cloudPush, 3000); return; }
    cloudBusy = true; cloudQ = {};
    sb.from('defi_salle').select('k,data').in('k', ks).then(function (r) {
      var on = {}; ((r && r.data) || []).forEach(function (x) { on[x.k] = x.data; });
      var rows = ks.map(function (k) { var v = cloudMerge(k, lsGet(k), on[k]); if (on[k] !== undefined) cloudLocal(k, v); return { k: k, data: v == null ? [] : v, updated_at: new Date().toISOString() }; });
      if (ks.some(function (k) { return on[k] !== undefined; })) cloudForget();
      return sb.from('defi_salle').upsert(rows);
    }).then(function (r) { cloudBusy = false; if (r && r.error) ks.forEach(function (k) { cloudQ[k] = 1; }); }, function () { cloudBusy = false; ks.forEach(function (k) { cloudQ[k] = 1; }); cloudT = setTimeout(cloudPush, 15000); });
  }
  // à la connexion : on récupère ce qui est en ligne, on le fusionne avec cet appareil, et on renvoie ce que cet appareil avait en plus
  function cloudPull() {
    var sb = cloudSb(); if (!sb) return Promise.resolve();
    return sb.from('defi_salle').select('k,data').then(function (r) {
      if (!r || r.error) return;
      var on = {}; (r.data || []).forEach(function (x) { on[x.k] = x.data; });
      var local = []; try { for (var i = 0; i < root.localStorage.length; i++) { var lk = root.localStorage.key(i); if (lk && lk.indexOf('gdefi_') === 0 && CLOUD_RE.test(lk.slice(6))) local.push(lk.slice(6)); } } catch (e) { /* ignoré */ }
      Object.keys(on).concat(local).forEach(function (k) {
        if (cloudQ[k] === 2) return; cloudQ[k] = 2;
        var here = lsGet(k), v = cloudMerge(k, here, on[k]);
        cloudLocal(k, v);
        if (JSON.stringify(v) !== JSON.stringify(on[k])) cloudQ[k] = 1; else delete cloudQ[k];
      });
      Object.keys(cloudQ).forEach(function (k) { if (cloudQ[k] === 2) delete cloudQ[k]; });
      cloudForget();
      if (Object.keys(cloudQ).length) { clearTimeout(cloudT); cloudT = setTimeout(cloudPush, 1500); }
    }, function () { /* hors ligne : on garde la mémoire de cet appareil */ });
  }
  root.SALLE_CLOUD = { pull: cloudPull, push: cloudPush };
  UI.space = lsGet('espace') === 'fam' ? 'fam' : 'col';
  // ---- réglages de l'utilisateur (page « Réglages ») ------------------------------------------------
  var RGD = { skin: 'auto', ts: 100, calm: 0, vib: 1, vol: 100, say: 0, self: 9, rev: 0, pace: 1, cool: 10, nb: 3, names: ['', '', '', '', ''], anim: 'admin', diff: 'Moyen', quit: 1, dur: 30 };
  var RGNUM = { dur: 1, ts: 1, calm: 1, vib: 1, vol: 1, say: 1, self: 1, rev: 1, pace: 1, cool: 1, nb: 1, quit: 1 };
  function rg(k) { var r = lsGet('reglages') || {}; return r[k] != null ? r[k] : RGD[k]; }
  function rgSet(k, v) { var r = lsGet('reglages') || {}; r[k] = v; lsSet('reglages', r); }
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
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, (vol || 0.2) * rg('vol') / 100), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) { /* ignoré */ }
  }
  // Retour tactile sur le téléphone (pas sur l'écran projeté).
  function vib(kind) {
    try {
      if (!navigator.vibrate || isProj() || !rg('vib')) return;
      var p = { buzz: 60, good: [40, 40, 90], bad: [160], boom: [200, 60, 200], win: [60, 40, 60, 40, 160], ding: 30 }[kind];
      if (p) navigator.vibrate(p);
    } catch (e) { /* ignoré */ }
  }
  function snd(kind) {
    if (!hasDom) return;
    vib(kind);
    if (A().sound && !A().sound()) return;
    unlock(); if (!ac) return;
    if (kind === 'buzz') { note(880, 0, 0.18); note(1175, 0.14, 0.2); }
    else if (kind === 'good') { note(523, 0, 0.14, 'triangle', 0.3); note(659, 0.12, 0.14, 'triangle', 0.3); note(784, 0.24, 0.3, 'triangle', 0.3); }
    else if (kind === 'bad') { note(196, 0, 0.35, 'sawtooth', 0.22); note(147, 0.2, 0.4, 'sawtooth', 0.22); }
    else if (kind === 'ding') { note(1318, 0, 0.5, 'sine', 0.3); }
    else if (kind === 'tick') { note(1000, 0, 0.05, 'square', 0.1); }
    else if (kind === 'boom') { for (var i = 0; i < 6; i++) note(110 - i * 12, i * 0.05, 0.4, 'sawtooth', 0.3); }
    else if (kind === 'win') { [523, 659, 784, 1047].forEach(function (f, i) { note(f, i * 0.16, 0.3, 'triangle', 0.3); }); }
    else if (kind === 'beep') { note(698, 0, 0.14, 'square', 0.16); }
    else if (kind === 'beep2') { note(1568, 0, 0.08, 'square', 0.13); }
    else if (kind === 'go') { note(1047, 0, 0.12, 'square', 0.2); note(1568, 0.1, 0.4, 'square', 0.2); }
    else if (kind === 'next') { note(587, 0, 0.09, 'sine', 0.16); note(784, 0.08, 0.12, 'sine', 0.16); }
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
        return { bz: t.bz, name: t.name, sc: 0, out: 0, m: (t.m || []).slice(), mm: (t.mm || []).slice() };
      }), space: space(), roster: (setup.roster || []).slice(), lock: {}, buzz: null, tm: {}, fx: null, start: Date.now(), est: setup.est || null, par: setup.par ? 1 : 0, test: setup.test ? 1 : 0
    };
    if (S.cfg.anim === 'auto' && g.auto && g.auto.fix) g.auto.fix(S);
    g.init(S);
    hub.hook(true);
    startTick();
    commit();
  }

  function endGame() {
    var g = S && G[S.num];
    if (g && S.ph !== 'end') S.ph = 'end';
    if (S && S.par) { PAR = null; lsSet('salle_par', null); }
    if (S && S.test) seenC = {};
    S = null; stopTick(); hub.hook(false); hub.open();
    lsSet('salle', null);
    if (A().publish) A().publish({ on: 0 });
    refresh();
  }

  function remember() {
    if (!S || S.test) return;
    var h = lsGet(K('salle_hist')) || [];
    var rk = ranking();
    var g = G[S.num];
    var pn = []; players().forEach(function (p) { if ((S.roster || []).indexOf(p.id) >= 0) pn.push(p.nom); });
    h.unshift({ at: Date.now(), num: S.num, rk: rk.map(function (t) { return [t.name, g && g.noScore ? null : t.sc]; }), pl: pn });
    lsSet(K('salle_hist'), h.slice(0, 300));
    // Journal des joueurs : une ligne par joueur et par partie (pour les statistiques).
    var lg = logGet(), nT = rk.length, dur = S.start ? Math.round((Date.now() - S.start) / 1000) : 0, seenP = {};
    var rkn = [];
    rk.forEach(function (t, i) { rkn[i] = i > 0 && t.sc != null && t.sc === rk[i - 1].sc && !(g && g.noScore) ? rkn[i - 1] : i + 1; });
    rk.forEach(function (t, i) {
      var tm = S.teams.filter(function (x) { return x.bz === t.bz; })[0] || t;
      (tm.mm || []).forEach(function (m) { seenP[m.id] = 1; lg.push({ at: Date.now(), num: S.num, dur: dur, pid: m.id, nom: m.n, team: t.name, rk: rkn[i], n: nT, sc: g && g.noScore ? null : t.sc }); });
    });
    (S.roster || []).forEach(function (id) { if (!seenP[id]) { var pp = pById(id); if (pp) lg.push({ at: Date.now(), num: S.num, dur: dur, pid: id, nom: pp.nom, team: null, rk: null, n: nT, sc: null }); } });
    lsSet(K('salle_log'), lg.slice(-3000));
    if (S.est && S.est.raw && S.start) {
      var real = (Date.now() - S.start) / 1000, r = Math.max(0.4, Math.min(2.5, real / S.est.raw));
      var cl = lsGet(K('salle_cal')) || {}, o = cl[S.num] && cl[S.num].r ? cl[S.num] : null;
      cl[S.num] = { r: o ? Math.round((o.r * 0.6 + r * 0.4) * 1000) / 1000 : Math.round(r * 1000) / 1000, n: (o ? o.n : 0) + 1 };
      lsSet(K('salle_cal'), cl);
    }
  }

  function save() { if (S) { S.saved = Date.now(); lsSet('salle', S); } else lsSet('salle', null); }

  function ranking() {
    var g = S && G[S.num];
    if (g && g.rank) return g.rank(S);
    return S.teams.slice().sort(function (a, b) { return (b.sc || 0) - (a.sc || 0); });
  }

  // Les temps d'une partie sont gardés dans S.tm ; après un rechargement on les décale pour reprendre là où on s'est arrêté.
  function idleOk() { var a = lsGet('act'); return typeof a === 'number' && Date.now() - a < 600000; }
  function resume() {
    var s = lsGet('salle');
    if (!s || !s.num || !G[s.num]) return;
    // personne n'a touché à l'appareil depuis plus de 10 minutes (la partie, elle, se sauvegarde toute seule) : on repart de zéro
    if (!idleOk()) { lsSet('salle', null); lsSet('salle_par', null); PAR = null; return; }
    var dt = Date.now() - (s.saved || Date.now());
    Object.keys(s.tm || {}).forEach(function (k) { if (typeof s.tm[k] === 'number') s.tm[k] += dt; });
    if (s.sj) { s.sj.t0 += dt; s.sj.end += dt; }
    if (s.aw) s.aw.at += dt;
    if (s.lp) s.lp += dt;
    S = s; hub.hook(true); startTick();
  }

  function subOf() { var g = G[S.num], b = g.sub ? g.sub(S) : (S.sub || ''); return S.par && S.num !== 'P' && PAR ? 'Manche ' + (PAR.m + 1) + '/' + PAR.N + ' · ' + b : b; }

  // Avancement de la partie (0 → 1) pour la musique : elle monte en intensité jusqu'à la fin.
  function musOf() {
    if (S.num === 'P') return { m: S.ph === 'end' ? 'end' : 'lobby', l: S.ph === 'end' ? 0.7 : 0.3, h: 0 };
    if (S.ph === 'end') return { m: 'end', l: 0.7, h: 0 };
    if (S.ph === 'setup') return { m: 'lobby', l: 0.1, h: 0 };
    if (S.num === 4 && S.ph !== 'end') return { m: 'off', l: 0, h: 0 };
    if (S.num === 18) return S.ph === 'play' ? { m: 'play', l: 0.55, h: 1 } : { m: 'off', l: 0, h: 0 };
    var n = 0, i = 0, hot = 0, nt = S.teams.length;
    if (S.num === 26) { n = +S.cfg.n || 12; i = S.qn || 0; }
    else if (S.num === 8) { n = (nt > 2 ? (nt - 2) * (+S.cfg.qm || 4) : 0) + 5; i = S.qtot || 0; if (S.duel) { i = n; hot = 1; } }
    else if (S.num === 15) { var lv = +S.cfg.lives || 3, left = 0; S.teams.forEach(function (t) { left += t.lives == null ? lv : Math.max(0, t.lives); }); n = nt * lv; i = n - left; if (S.teams.filter(function (t) { return !t.out; }).length <= 2) hot = 1; }
    else { var L = S.items || S.words || []; n = L.length; i = (S.i || 0) + (S.ph === 'rev' ? 1 : 0); }
    var l = n > 0 ? Math.max(0.04, Math.min(1, i / n)) : 0.3;
    return { m: 'play', l: Math.round(l * 100) / 100, h: hot || l >= 0.8 ? 1 : 0 };
  }
  function view() {
    var g = G[S.num], m = meta(S.num) || {};
    return {
      on: 1, num: S.num, title: m.titre || g.title, sub: subOf(), ph: S.ph,
      teams: S.teams.map(function (t) { return { bz: t.bz, n: t.name, s: t.sc || 0, l: t.lives == null ? null : t.lives, o: t.out ? 1 : 0, k: locked(t) ? 1 : 0, r: t.rdy ? 1 : 0, mm: (t.mm || []).map(function (m) { return { n: m.n, k: m.k }; }) }; }),
      buzz: S.buzz ? { bz: S.buzz.bz, who: S.buzz.who != null ? S.buzz.who : (function () { var tb = teamBz(S.buzz.bz); return tb && tb.mm && tb.mm.length === 1 ? tb.mm[0].n : null; })() } : null,
      st: (function () { var o = g.view(S); if (S.pc) { o.dc = S.pc; o.dm = S.pm || 1; } return o; })(), mus: musOf(), fx: S.fx, tm: S.tm, t: Date.now(),
      note: S.note && Date.now() - S.note.t < NOTE_SHOW ? { id: S.note.id, txt: S.note.txt, bz: S.note.bz, age: Date.now() - S.note.t } : null,
      wh: S.wh || null, il: S.il || null, sj: S.sj ? { bz: S.sj.bz, st: S.sj.st, t0: S.sj.t0, end: S.sj.end, a: S.sj.st === 'self' ? String(g.auto.judge.ans(S)) : null } : null, auto: isAuto() ? 1 : 0
    };
  }


  // ---- petits commentaires à l'écran : une phrase de temps en temps (prise de tête, égalité, éliminations…), jamais plus d'une toutes les ~22 s
  var NOTE_GAP = 8000, NOTE_SHOW = 6500;
  var NP = {
    lead: ['{A} [prend|prennent] la tête !', '{A} [passe|passent] devant {B} !', '{A} [double|doublent] {B} et [prend|prennent] la tête.'],
    leadClose: ['{A} [passe|passent] devant {B} de justesse !', 'Ça se joue à un point : {A} devant {B}.'],
    tie: ['{A} et {B} sont à égalité en tête !', 'Égalité en tête entre {A} et {B}.'],
    first: ['{A} [ouvre|ouvrent] le score !', 'Premiers points pour {A} !'],
    streak: ['{A} [enchaîne|enchaînent] : trois bonnes réponses de suite !', '{A} [est|sont] en feu : trois d\'affilée !'],
    streak5: ['{A} [continue|continuent] : cinq de suite !'],
    catchup: ['{A} [revient|reviennent] à un point de {B} !', '{A} [recolle|recollent] à {B} !'],
    gap: ['{A} [creuse|creusent] l\'écart sur {B}.', '{A} [prend|prennent] le large.'],
    late: ['Dernière ligne droite : {A} devant {B} d\'un seul point !', 'Tout se joue sur la fin : {A} devant {B} de peu.'],
    zero: ['{A} [n\'a|n\'ont] pas encore marqué : ça peut vite changer !'],
    last: ['{A} [joue|jouent] [sa|leur] dernière vie !'],
    out: ['{A} [quitte|quittent] la course.', 'Fin de l\'aventure pour {A}.'],
    two: ['Plus que deux équipes : {A} et {B} !'],
    duel: ['Duel final : {A} contre {B} !'],
    point: ['{A} [marque|marquent] !', 'Bien joué, {A} !', '{A} [fait|font] mouche !', 'Point pour {A} !', '{A} [ne se trompe|ne se trompent] pas !', 'Joli coup de {A} !'],
    point2: ['{A} [enchaîne|enchaînent] : deux de suite !', 'Et de deux pour {A} !'],
    chase: ['{A} [reste|restent] dans la course !', '{A} [garde|gardent] le contact avec {B}.', 'Ça se resserre derrière {B} !'],
    lead2: ['{A} [garde|gardent] la tête.', '{A} [reste|restent] devant {B}.', '{A} [tient|tiennent] bon en tête !']
  };
  function nPlural(n) { n = String(n || '').trim(); return /^(les|des|ses|nos|vos)\s/i.test(n) || /[sx]$/i.test(n); }
  function nFmt(tpl, A, B) {
    var pa = nPlural(A);
    var low = function (n) { return String(n || '').replace(/^(Les|Des)\s/, function (m) { return m.toLowerCase(); }); };
    return tpl.replace(/\[([^|\]]*)\|([^\]]*)\]/g, function (_, a, b) { return pa ? b : a; }).replace(/\{A\}/g, function (m, off) { return off === 0 ? A : low(A); }).replace(/\{B\}/g, low(B));
  }
  function nPick(kind, A, B) {
    var l = NP[kind], used = (S.nused = S.nused || {}), i = (used[kind] = ((used[kind] == null ? Math.floor(Math.random() * l.length) : used[kind] + 1) % l.length));
    return nFmt(l[i], A, B);
  }
  function noteCheck() {
    if (!S) return;
    var g = G[S.num], old = S.nsn, cur = {};
    S.teams.forEach(function (t) { cur[t.bz] = { sc: t.sc || 0, lv: t.lives == null ? null : t.lives, out: t.out ? 1 : 0 }; });
    S.nsn = cur;
    var skip = S.nskip; S.nskip = 0;
    if (!old || skip || S.ph === 'end' || lsGet('notes') === false) return;
    var nm = function (bz) { return teamBz(bz).name; }, ev = null, changed = [], n = now();
    S.teams.forEach(function (t) { if (cur[t.bz].sc !== old[t.bz].sc || cur[t.bz].lv !== old[t.bz].lv || cur[t.bz].out !== old[t.bz].out) changed.push(t); });
    if (!changed.length) return;
    var gp = function (arr) { // classement : {bz, sc} triés
      return arr.slice().sort(function (a, b) { return b.sc - a.sc; });
    };
    var live = function (c) { return S.teams.filter(function (t) { return !c[t.bz].out; }).map(function (t) { return { bz: t.bz, sc: c[t.bz].sc }; }); };
    var progress = (musOf().l || 0);
    var seq = [];   // événements par ordre d'importance
    S.nf = S.nf || {};
    // éliminations, vies, duel (jeux à élimination)
    changed.forEach(function (t) {
      if (cur[t.bz].out && !old[t.bz].out) seq.push({ k: 'out', a: t.bz, hi: 1 });
      else if (cur[t.bz].lv === 1 && old[t.bz].lv > 1) seq.push({ k: 'last', a: t.bz, hi: 1 });
    });
    var alive = S.teams.filter(function (t) { return !cur[t.bz].out; });
    var was = S.teams.filter(function (t) { return !old[t.bz].out; });
    if (S.teams.length > 2 && alive.length === 2 && was.length > 2) seq.unshift({ k: S.num === 8 ? 'duel' : 'two', a: alive[0].bz, b: alive[1].bz, hi: 1 });
    // points : seulement pour les jeux à score
    if (!g.noScore) {
      var po = gp(live(old)), pc = gp(live(cur)), lo = po[0], lc = pc[0], l2 = pc[1];
      var upTeams = changed.filter(function (t) { return cur[t.bz].sc > old[t.bz].sc; });
      var anyOld = po.some(function (x) { return x.sc > 0; });
      var uniq = function (arr) { return arr.length < 2 || arr[0].sc > arr[1].sc; };
      if (upTeams.length === 1) {
        var u = upTeams[0].bz, st = S.nstk && S.nstk.bz === u ? S.nstk.n + 1 : 1;
        S.nstk = { bz: u, n: st };
        if (st === 3) seq.push({ k: 'streak', a: u });
        if (st === 5) seq.push({ k: 'streak5', a: u });
      } else if (changed.length > 1) S.nstk = null;
      if (!anyOld && lc.sc > 0 && upTeams.length === 1) seq.push({ k: 'first', a: upTeams[0].bz });
      if (anyOld && lc.sc > 0 && uniq(pc)) {
        if (lo.sc > 0 && lc.bz !== lo.bz && (uniq(po) || po[0].bz !== lc.bz)) {
          seq.push({ k: l2 && lc.sc - l2.sc <= 1 && l2.bz === lo.bz ? 'leadClose' : 'lead', a: lc.bz, b: lo.bz, hi: 1 });
        }
        if (lc.bz === lo.bz && l2 && lc.sc - l2.sc >= 5 && !S.nf.gap) { S.nf.gap = 1; seq.push({ k: 'gap', a: lc.bz, b: l2.bz }); }
        if (progress >= .75 && l2 && lc.sc - l2.sc === 1 && !S.nf.late) { S.nf.late = 1; seq.push({ k: 'late', a: lc.bz, b: l2.bz }); }
      } else if (!uniq(pc) && lc.sc > 0 && uniq(po)) seq.push({ k: 'tie', a: pc[0].bz, b: pc[1].bz, hi: 1 });
      // rattrapage : une équipe qui était à 3 points ou plus du leader et qui revient à 1
      changed.forEach(function (t) {
        var bz = t.bz, ob = lo ? lo.sc - old[bz].sc : 0, nb = lc.sc - cur[bz].sc;
        if (bz !== lc.bz && cur[bz].sc > old[bz].sc && ob >= 3 && nb <= 1 && nb > 0) seq.push({ k: 'catchup', a: bz, b: lc.bz });
      });
      if (progress >= .5 && lc.sc >= 3) {
        S.teams.forEach(function (t) { if (!cur[t.bz].out && cur[t.bz].sc === 0 && !(S.nf['z' + t.bz])) { S.nf['z' + t.bz] = 1; seq.push({ k: 'zero', a: t.bz, lo: 1 }); } });
      }
    }
    var last = S.nT || 0, ready = n - last >= NOTE_GAP;
    if (!seq.length && !g.noScore) { // pas d'événement fort : une petite phrase quand même
      var sc1 = changed.filter(function (t) { return cur[t.bz].sc > old[t.bz].sc; });
      if (sc1.length === 1) {
        var wb = sc1[0].bz, pl = live(cur).sort(function (a, b) { return b.sc - a.sc; });
        if (S.nstk && S.nstk.bz === wb && S.nstk.n === 2) seq.push({ k: 'point2', a: wb });
        else if (pl[0] && pl[0].bz === wb && pl[1] && S.teams.length > 1) seq.push({ k: 'lead2', a: wb, b: pl[1].bz });
        else if (pl[0] && pl[0].bz !== wb) seq.push({ k: 'chase', a: wb, b: pl[0].bz });
        else seq.push({ k: 'point', a: wb });
      }
    }
    if (!seq.length) return;
    var last = S.nT || 0, ready = n - last >= NOTE_GAP;
    var cand = seq.filter(function (e) { return e.hi ? n - last >= 4000 : ready; })[0];
    if (!cand) return;
    S.nT = n;
    S.note = { id: n.toString(36), t: n, k: cand.k, bz: cand.a, txt: nPick(cand.k, nm(cand.a), cand.b != null ? nm(cand.b) : '') };
  }

  function commit() {
    if (!S) return;
    try { noteCheck(); } catch (e) { /* ignoré */ }
    try { if (root.SALLE_FX) root.SALLE_FX.onCommit(S, G[S.num], BZC, (function () { var L = lk(); return L.mode !== 'regie' || !!L.screen; })()); } catch (e) { /* ignoré */ }
    if (S.ph === 'end') S.buzz = null;
    if (S.ph === 'end' && !S.recd) { S.recd = 1; if (!S.par) remember(); }
    save();
    if (A().publish) A().publish(view());
    refresh();
  }

  function refresh() {
    if (!hasDom) return;
    var y = root.scrollY, ae = document.activeElement, key = ae && ae.getAttribute ? ae.getAttribute('data-g') : null, pos = null;
    try { pos = ae && ae.selectionStart; } catch (e) { pos = null; }
    if (A().rerender) A().rerender();
    musicSync(document.querySelector('.sl-scr'));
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
    if (S.hold && Date.now() < S.hold) return false;
    var t = teamBz(bz);
    if (!t) return false;
    if (isAuto() && S.ph !== 'end' && autoPress(bz)) { commit(); return true; }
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

  // ---- mode sans admin : le pilote automatique fait ce que ferait l'animateur --------------------------------
  // Chaque jeu décrit dans « auto » : qui répond et où est la réponse (judge), ce qui avance tout seul (steps), les appuis spéciaux (press).
  var AUTO_SAY = 12000, AUTO_SELF = 9000;
  function isAuto() { return !!(S && S.cfg && S.cfg.anim === 'auto' && G[S.num] && G[S.num].auto); }
  function sjSelf(n) {
    S.sj.st = 'self'; S.sj.t0 = n; S.sj.end = n + rg('self') * 1000;
    if (S.tm && S.tm.ans != null) S.tm.ans = n + 1e9;
    fx('ding');
  }
  function sjVerdict(ok) {
    var j = G[S.num].auto.judge, g = G[S.num];
    S.sj = null;
    var r = g.act(S, ok ? j.ok : j.ko);
    return r;
  }
  function stepMs(st) {
    var m = st.ms; if (m == null) return null;
    if (st.ph === 'rev' && rg('rev') > 0) m = rg('rev') * 1000;
    return m * rg('pace');
  }
  function autoStep() {
    var g = G[S.num], a = g.auto, n = now(), ch = false, j = a.judge;
    var key = (j && S.ph === j.ph && S.buzz) ? S.buzz.bz + ':' + S.buzz.t : null;
    if (key) {
      if (!S.sj || S.sj.key !== key) {
        S.sj = { key: key, bz: S.buzz.bz, st: 'say', t0: n, end: n + (rg('say') > 0 ? rg('say') * 1000 : (j.say || AUTO_SAY)) };
        if (S.tm && S.tm.ans != null) S.tm.ans = n + 1e9;
        ch = true;
      } else if (S.sj.st === 'say' && n >= S.sj.end) { sjSelf(n); ch = true; }
      else if (S.sj.st === 'self' && n >= S.sj.end) { sjVerdict(false); ch = true; }
    } else if (S.sj) { S.sj = null; ch = true; }
    if (!S.aw || S.aw.ph !== S.ph) S.aw = { ph: S.ph, at: n };
    (a.steps || []).forEach(function (st) {
      if (ch || st.ph !== S.ph) return;
      var el = n - S.aw.at;
      if ((st.ms != null && el >= stepMs(st)) || (st.cond && st.cond(S, n, el))) {
        if (g.act(S, st.act)) { S.aw = null; ch = true; } else S.aw.at = n - (stepMs(st) || 0) + 1500;
      }
    });
    return ch;
  }
  // Appui d'un buzzer en mode sans admin. Renvoie true si l'appui a été traité ici.
  function autoPress(bz) {
    var g = G[S.num], a = g.auto, t = teamBz(bz), n = now();
    if (S.sj) {
      if (bz === S.sj.bz) { if (S.sj.st === 'say') sjSelf(n); else sjVerdict(true); return true; }
      return true;   // les autres équipes attendent
    }
    if (a.press && t && a.press(S, t, n)) return true;
    return false;
  }
  function autoSj(w) {
    if (!S || !S.sj) return;
    if (w === 'say' && S.sj.st === 'say') sjSelf(now());
    else if (S.sj.st === 'self' && (w === 'ok' || w === 'ko')) sjVerdict(w === 'ok');
  }

  function tickGame() {
    if (!S) return;
    var g = G[S.num], ch = false;
    if (isAuto() && S.ph !== 'end' && S.ph !== 'setup') ch = autoStep();
    if (g.tick && g.tick(S, now())) ch = true;
    if (ch) commit();
  }
  function startTick() { if (!tickId && hasDom) tickId = root.setInterval(tickGame, 250); }
  function stopTick() { if (tickId) { root.clearInterval(tickId); tickId = null; } }

  // ---- questions : banque de l'école (Grand Défi) + banque tout public (salle-bank.js) -----------------------
  var MATS = ['Maths', 'Français', 'Histoire-Géo-EMC', 'SVT', 'Physique-Chimie', 'Technologie', 'Anglais', 'Culture générale'];
  var TIERS = { 'Facile': [1, 2], 'Moyen': [2, 3], 'Difficile': [4, 5], 'Mélangé': [1, 2, 3, 4, 5], 'Progressif': [1, 2, 3, 4, 5] };
  var ALL5 = [1, 2, 3, 4, 5];
  function B() { return root.SALLE_BANK || null; }
  var sid = function (id) { return B() ? B().hash(id) : String(id); };

  // Mémoire de ce qui a déjà été posé : une liste par jeu, qui ne s'efface jamais toute seule (40 000 repères au maximum).
  var seenC = {};
  function seenOf(num) { var c = space() + num; if (!seenC[c]) seenC[c] = new Set(lsGet(K('salle_seen_') + num) || []); return seenC[c]; }
  function seenSave(num) {
    if (S && S.test) return;
    var c = space() + num, a = Array.from(seenC[c] || []);
    if (a.length > 40000) { a = a.slice(a.length - 40000); seenC[c] = new Set(a); }
    lsSet(K('salle_seen_') + num, a);
  }
  // Registre des joueurs : chacun a sa propre mémoire de ce qu'il a déjà entendu, commune à tous les jeux.
  var PCAP = 25000, psC = {};
  function players() { var l = lsGet(K('salle_players')); return Array.isArray(l) ? l : []; }
  function playersSave(l) { lsSet(K('salle_players'), l); }
  var MQ = function () { return root.SALLE_MASC || null; };
  function pmasc(p) { var m = MQ(); return p ? (p.masc || (m ? m.auto(p.id) : '')) : ''; }
  function mq(id, size, mood) { var m = MQ(); return m ? m.svg(id, size, mood) : ''; }
  function pById(id) { return players().filter(function (p) { return p.id === id; })[0] || null; }
  function logGet() { var l = lsGet(K('salle_log')); return Array.isArray(l) ? l : []; }
  function statsOf(pid) {
    var L = logGet().filter(function (e) { return e.pid === pid; }).sort(function (a, b) { return b.at - a.at; });
    var st = { n: L.length, win: 0, pod: 0, sec: 0, games: {}, list: L, last: L[0] || null };
    L.forEach(function (e) {
      var g = st.games[e.num] = st.games[e.num] || { n: 0, win: 0, best: null, last: 0 };
      g.n++; g.last = Math.max(g.last, e.at);
      st.sec += e.dur || 0;
      if (e.rk) {
        if (e.rk === 1) { st.win++; g.win++; }
        if (e.rk <= 3 && e.n >= 3) st.pod++;
        g.best = g.best == null ? e.rk : Math.min(g.best, e.rk);
      }
    });
    return st;
  }
  function pset(id) { var c = space() + id; if (!psC[c]) psC[c] = new Set(lsGet(K('salle_ps_') + id) || []); return psC[c]; }
  function psave(id) {
    var c = space() + id, a = Array.from(psC[c] || []);
    if (a.length > PCAP) { a = a.slice(a.length - PCAP); psC[c] = new Set(a); }
    lsSet(K('salle_ps_') + id, a);
  }
  // mode télécommande : les joueurs connectés (leurs profils) servent de liste des présents
  var extRoster = null;
  function rosterIds() {
    if (!S && extRoster) {
      var nm = {}; try { (extRoster() || []).forEach(function (n) { nm[nrm(n)] = 1; }); } catch (e) { /* ignoré */ }
      return players().filter(function (p) { return nm[nrm(p.nom)]; }).map(function (p) { return p.id; });
    }
    var ids = S ? (S.roster || []) : ((UI.setup && UI.setup.roster) || []);
    var ok = {}; players().forEach(function (p) { ok[p.id] = 1; });
    return ids.filter(function (i) { return ok[i]; });
  }
  // Combien des joueurs présents ont déjà vu cet élément (sans joueur choisi : la mémoire du jeu sur cet appareil).
  function cnt(num, h) {
    var r = rosterIds();
    if (!r.length) return seenOf(num).has(h) ? 1 : 0;
    var n = 0; r.forEach(function (i) { if (pset(i).has(h)) n++; });
    return n;
  }
  function seenMark(num, id) {
    var h = sid(id), sn = seenOf(num); sn.add(h); seenSave(num);
    rosterIds().forEach(function (i) { pset(i).add(h); psave(i); });
  }
  // Seuil le plus bas de « déjà vu par N joueurs » qui laisse au moins `need` éléments à choisir.
  function minLevel(list, idOf, num, need) {
    var r = rosterIds(), mx = Math.max(1, r.length), counts = list.map(function (x) { return cnt(num, sid(idOf(x))); });
    for (var m = 0; m <= mx; m++) {
      var k = 0; counts.forEach(function (c) { if (c <= m) k++; });
      if (k >= need) return m;
    }
    return mx;
  }
  function seenReset(num) { seenC[space() + num] = new Set(); lsSet(K('salle_seen_') + num, []); }

  // Le choix « Sujet » : pub:* (mélange tout public), pub:musique…, ecole:* (toutes les matières d'école), all:* (tout), ou une matière d'école.
  function groupsOf(cfg) {
    var m = cfg.mat || 'pub:*', g = [], b = B();
    var pubs = function () { return b ? b.topics().map(function (t) { return { kind: 'pub', id: t.id, label: t.label }; }) : []; };
    var school = function () { return MATS.map(function (x) { return { kind: 'school', id: x, label: x }; }); };
    if (m === 'pub:*' || m === 'Famille') g = pubs();
    else if (m === 'ecole:*' || m === 'Toutes') g = school();
    else if (m === 'all:*') g = pubs().concat(school());
    else if (m.indexOf('pub:') === 0) g = [{ kind: 'pub', id: m.slice(4), label: b ? b.label(m.slice(4)) : m.slice(4) }];
    else g = [{ kind: 'school', id: m, label: m }];
    return g;
  }
  function candOf(g, cfg, tiers) {
    var out = [], b = B();
    if (g.kind === 'pub') {
      if (b && b.isLive(g.id)) { var d = pick(tiers), it = b.live(g.id, d); if (it) out.push(it); return out; }
      if (b) b.items(g.id).forEach(function (x) { if (tiers.indexOf(x.d) >= 0) out.push(x); });
      return out;
    }
    var P = A().pool;
    if (!P) return out;
    tiers.forEach(function (t) {
      var l = [];
      try { l = P(cfg.niv || '5e', g.id, t) || []; } catch (e) { l = []; }
      l.forEach(function (q) { if (!q.img) out.push({ id: q.qid, q: q.q, a: q.a, h: q.h || '', x: q.x || '', d: t }); });
    });
    return out;
  }
  function drawQ(cfg, used, cls) {
    var num = S ? S.num : 0, groups = groupsOf(cfg);
    var tiers = cls ? PQ[cls] : (TIERS[cfg.diff] || TIERS['Moyen']), mx = Math.max(1, rosterIds().length);
    var attempt = function (ts, lvl) {
      var gs = groups.map(function (g) {
        return { g: g, l: candOf(g, cfg, ts).filter(function (x) { return !(used && used[x.id]) && cnt(num, sid(x.id)) <= lvl; }) };
      }).filter(function (x) { return x.l.length; });
      if (!gs.length) return null;
      var c = pick(gs);
      return { it: pick(c.l), g: c.g };
    };
    var wide = cls ? PQW[cls] : ALL5;
    var r = attempt(tiers, 0) || attempt(wide, 0) || attempt(ALL5, 0);
    for (var lvl = 1; !r && lvl <= mx; lvl++) {
      // tout a été vu par quelqu'un de présent : on prend ce que le moins de joueurs ont vu, et l'admin en est informé
      r = attempt(tiers, lvl) || attempt(wide, lvl) || attempt(ALL5, lvl);
      if (r && S) S.cycled = (S.cycled || 0) + 1;
    }
    if (!r) return null;
    var q = r.it;
    if (used) used[q.id] = 1;
    seenMark(num, q.id);
    return { qid: q.id, q: q.q, a: q.a, h: q.h || '', x: q.x || '', mat: r.g.label, cls: cls || 0 };
  }
  // Combien de questions jamais vues pour ce choix de sujets, et pour combien de temps de jeu.
  function capacityQ(num, cfg, secPer) {
    var groups = groupsOf(cfg), tiers = TIERS[cfg.diff] || TIERS['Moyen'];
    var total = 0, left = 0, live = false, b = B();
    groups.forEach(function (g) {
      if (g.kind === 'pub' && b && b.isLive(g.id)) { live = true; return; }
      candOf(g, cfg, tiers).forEach(function (x) {
        if (x.id.indexOf('gm|') === 0) { live = true; return; }
        total++; if (!cnt(num, sid(x.id))) left++;
      });
    });
    return { total: total, left: left, live: live, sec: secPer };
  }

  // ---- mode téléphones : fausses réponses plausibles pour les questions à 4 choix ------------------------------------
  function distract(dq, cfg, n) {
    n = n || 3;
    var a = String(dq.a == null ? '' : dq.a).trim();
    if (!a || a.length > 44) return null;
    var na = norm(a), qn = norm(dq.q || '');
    if (/^(oui|non)$/.test(na)) return [na === 'oui' ? 'Non' : 'Oui'];
    if (/^(vrai|faux)$/.test(na)) return [na === 'vrai' ? 'Faux' : 'Vrai'];
    var out = [], seen = {}; seen[na] = 1;
    var push = function (x) { var k = norm(String(x)); if (!k || seen[k] || k === na) return false; seen[k] = 1; out.push(String(x)); return true; };
    // réponses numériques : des valeurs voisines, écrites de la même façon
    var m = a.match(/^(-?)(\d[\d\s.,]*\d|\d)(.*)$/);
    if (m && !/[a-zA-Zéèêàùç]{4,}/.test(m[3] || '')) {
      var raw = m[2], suf = m[3] || '', sign = m[1] ? -1 : 1, hasDec = /[.,]\d{1,2}$/.test(raw), sep = /\d[  ]\d{3}/.test(raw) ? ' ' : '';
      var val = parseFloat(raw.replace(/[\s ]/g, '').replace(',', '.')) * sign;
      var isYear = !suf.trim() && val >= 1000 && val <= 2100 && !hasDec;
      var fmt = function (v) {
        var d = hasDec ? (/\d,\d/.test(raw) ? 1 : 1) : 0, t = hasDec ? v.toFixed(raw.split(/[.,]/).pop().length).replace('.', /,/.test(raw) ? ',' : '.') : String(Math.round(Math.abs(v)));
        if (!hasDec && sep) t = t.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
        return (v < 0 ? '-' : '') + t.replace(/^-/, '') + suf;
      };
      var cand = [];
      if (isYear) { var st = [-3, 4, -10, 8, -20, 15, 25, -35, 50, -6, 12, 2, -2, 30]; st.forEach(function (d) { cand.push(val + d); }); }
      else {
        var mul = [0.5, 2, 0.75, 1.25, 1.5, 3, 0.25, 10, 0.1, 4, 0.9, 1.1, 5];
        mul.forEach(function (f) { cand.push(val * f); });
        [-2, -1, 1, 2, 3, -3, 5, -5, 10, -10].forEach(function (d) { cand.push(val + d); });
      }
      cand = shuffle(cand.filter(function (v) { return isFinite(v) && (val >= 0 ? v > 0 : true) && v !== val; }));
      // les plus proches d'abord, pour que ça reste plausible
      cand.sort(function (x, y) { return Math.abs(Math.log(Math.abs(x) + 1) - Math.log(Math.abs(val) + 1)) - Math.abs(Math.log(Math.abs(y) + 1) - Math.log(Math.abs(val) + 1)); });
      for (var i = 0; i < cand.length && out.length < n; i++) {
        var v = cand[i]; if (!hasDec) v = Math.round(v); if (v === val) continue;
        if (!isYear && Math.abs(val) >= 20) { var mag = Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - 1); v = Math.round(v / mag) * mag; }
        push(fmt(v));
      }
      return out.length >= Math.min(n, 3) ? out.slice(0, n) : null;
    }
    // réponses en mots : on pioche les réponses d'autres questions du même sujet qui lui ressemblent
    var groups = groupsOf(cfg), g = groups.filter(function (x) { return x.label === dq.mat; })[0] || groups[0], pool = [];
    var add = function (gr) { try { candOf(gr, cfg, ALL5).forEach(function (x) { if (x.a != null) pool.push({ a: String(x.a).trim(), q: String(x.q || '') }); }); } catch (e) { /* ignoré */ } };
    if (g) add(g);
    if (pool.length < 60) groups.forEach(function (x) { if (x !== g) add(x); });
    var words = function (t) { return norm(t).replace(/[«»?!.,:;()"“”]/g, ' ').replace(/['’]/g, ' ').split(/\s+/).filter(Boolean); };
    var qw = words(dq.q || '');
    var sim = function (q2) {   // ressemblance des deux énoncés : mêmes premiers mots, mêmes derniers mots
      var w = words(q2), lead = 0, trail = 0;
      while (lead < 4 && lead < qw.length && lead < w.length && qw[lead] === w[lead]) lead++;
      while (trail < 2 && trail < qw.length && trail < w.length && qw[qw.length - 1 - trail] === w[w.length - 1 - trail]) trail++;
      return lead + trail;
    };
    var wc = function (t) { return t.split(/\s+/).length; };
    var cap = /^[A-ZÀ-ÖÉÈ]/.test(a), art = (norm(a).match(/^(le|la|les|l|un|une) /) || [''])[0], isNum = function (t) { return /^-?\d/.test(t); };
    var okShape = function (t) { return Math.abs(wc(t) - wc(a)) <= 2 && Math.abs(t.length - a.length) <= Math.max(12, a.length) && /^[A-ZÀ-ÖÉÈ]/.test(t) === cap && !isNum(t); };
    var uniq = {};
    pool = pool.filter(function (x) { var k = norm(x.a); if (!x.a || uniq[k] || x.a.length > 44) return false; uniq[k] = 1; var kn = k; return qn.indexOf(kn) < 0 && kn.indexOf(na) < 0 && na.indexOf(kn) < 0; });
    pool.forEach(function (x) { x.s = sim(x.q); x.r = Math.random(); });
    // 1) énoncés qui se ressemblent (« Qui a peint… », « Sur quel continent… ») et réponses de même forme ; 2) même forme seulement ; 3) n'importe quoi de court
    var steps = [
      function (x) { return x.s >= 3 && okShape(x.a); },
      function (x) { return x.s >= 2 && okShape(x.a); },
      function (x) { return x.s >= 3 && !isNum(x.a); },
      function (x) { return okShape(x.a) && (norm(x.a).match(/^(le|la|les|l|un|une) /) || [''])[0] === art; },
      function (x) { return okShape(x.a); }
    ];
    for (var ti = 0; ti < steps.length && out.length < n; ti++) {
      var cands = pool.filter(function (x) { return !seen[norm(x.a)] && steps[ti](x); }).sort(function (p1, p2) { return (p2.s - p1.s) || (p1.r - p2.r); });
      for (var j = 0; j < cands.length && out.length < n; j++) push(cands[j].a);
    }
    return out.length >= n ? out.slice(0, n) : null;
  }
  // Tirage de n éléments d'une liste (énigmes, mots, estimations…) en privilégiant ceux jamais joués.
  function drawN(num, list, n, idOf) {
    var lvl = minLevel(list, idOf, num, n);
    var pool = list.filter(function (x) { return cnt(num, sid(idOf(x))) <= lvl; });
    if (lvl > 0 && S) S.cycled = (S.cycled || 0) + 1;
    return shuffle(pool).slice(0, n);
  }
  // ---- difficulté progressive : 40 % de faciles, puis 40 % de moyennes, puis 20 % de difficiles ; les points suivent (×1, ×2, ×3) ----
  var PMUL = { 1: 1, 2: 2, 3: 3 }, PQ = { 1: [1, 2], 2: [2, 3], 3: [4, 5] }, PQW = { 1: [1, 2, 3], 2: [1, 2, 3, 4], 3: [3, 4, 5] };
  function isProg(cfg) { return !!cfg && cfg.diff === 'Progressif'; }
  // Répartition de n éléments en facile / moyen / difficile (plus fort reste : 8 → 3 / 3 / 2, 10 → 4 / 4 / 2, 16 → 7 / 6 / 3).
  function progPlan(n) {
    n = Math.max(0, n | 0);
    if (n === 0) return [];
    if (n === 1) return [1];
    if (n === 2) return [1, 2];
    var q = [n * 0.4, n * 0.4, n * 0.2], k = q.map(Math.floor), left = n - k[0] - k[1] - k[2];
    var ord = [0, 1, 2].sort(function (a, b) { return (q[b] - k[b]) - (q[a] - k[a]) || a - b; });
    for (var i = 0; left > 0; i++, left--) k[ord[i % 3]]++;
    if (!k[2]) { k[2] = 1; k[k[0] >= k[1] ? 0 : 1]--; }
    var out = [];
    for (var c = 0; c < 3; c++) for (var j = 0; j < k[c]; j++) out.push(c + 1);
    return out;
  }
  function progCls(i, N) { var p = progPlan(N); return i < p.length ? p[i] : 3; }
  function pmul(c) { return PMUL[c] || 1; }
  // Tirage d'une liste (énigmes, mots, estimations, enchères) rangée du plus facile au plus difficile ; renvoie les éléments et leur classe.
  function drawProg(num, list, n, idOf) {
    var plan = progPlan(n), need = { 1: 0, 2: 0, 3: 0 }, take = { 1: [], 2: [], 3: [] }, got = {};
    plan.forEach(function (c) { need[c]++; });
    [1, 2, 3].forEach(function (c) {
      var l = list.filter(function (x) { return x._d === c; });
      if (!need[c] || !l.length) return;
      var lvl = minLevel(l, idOf, num, Math.min(need[c], l.length));
      var pool = l.filter(function (x) { return cnt(num, sid(idOf(x))) <= lvl; });
      if (lvl > 0 && S) S.cycled = (S.cycled || 0) + 1;
      take[c] = shuffle(pool).slice(0, need[c]);
      take[c].forEach(function (x) { got[sid(idOf(x))] = 1; });
    });
    [1, 2, 3].forEach(function (c) {
      var miss = need[c] - take[c].length;
      (c === 1 ? [2, 3] : c === 2 ? [1, 3] : [2, 1]).forEach(function (o) {
        if (miss <= 0) return;
        var l = shuffle(list.filter(function (x) { return x._d === o && !got[sid(idOf(x))]; })).slice(0, miss);
        l.forEach(function (x) { got[sid(idOf(x))] = 1; take[c].push(x); }); miss -= l.length;
      });
    });
    var items = [], cls = [];
    plan.forEach(function (c) { var x = take[c].shift(); if (x) { items.push(x); cls.push(c); } });
    return { items: items, cls: cls };
  }
  function capacityList(num, list, idOf, secPer) {
    var left = 0;
    list.forEach(function (x) { if (!cnt(num, sid(idOf(x)))) left++; });
    return { total: list.length, left: left, live: false, sec: secPer };
  }

  // ---- éléments d'interface communs -----------------------------------------------------------------
  var ACC = { 8: ['#2f6fe4', '#1b3f9a'], 26: ['#8a4ff0', '#4b1fa8'], 2: ['#f0883a', '#a8501a'], 5: ['#ff6b57', '#b03a2e'], 7: ['#33b5e5', '#17789c'], 6: ['#c0304f', '#701a2e'], 15: ['#19b8a6', '#0e6f66'] };
  var accOf = function (num) { return ACC[num] || ['#6b7bd6', '#3a4694']; };
  var accStyle = function (num) { var a = accOf(num); return 'style="--gc:' + a[0] + ';--gc2:' + a[1] + '"'; };
  var thumb = function (num) { var n = String(num).padStart(2, '0'); return ACC[num] ? 'jeux/s' + n + '.jpg' : 'jeux/' + n + '.jpg'; };
  var famLab = function (m) { return (FAMS[m.fam] || [''])[0]; };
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
    ':root[data-skin=ciel] .sl-dot{border-color:#8f9bc8}',
    '.sl-wiz .sl-hero{padding:8px 12px;gap:12px}.sl-wiz .sl-hero img{width:min(18%,150px)}.sl-wiz .sl-hero h2{font-size:20px}.sl-wiz .sl-hero .tags{margin:0 0 6px;font-size:13px}.sl-wiz .sl-hero button{min-height:32px;font-size:13px}',
    '.sl-warn{margin:12px 0 0;padding:12px 14px;border-radius:14px;background:rgba(255,107,107,.18);border:2px solid #ff8a8a;color:var(--ink)}:root[data-skin=ciel] .sl-warn{background:#fdecec;border-color:#d93b3b}',
    '.sl-wnav button:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}',
    '.sl-conn{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:8px 0}@media(max-width:760px){.sl-conn{grid-template-columns:1fr}}',
    '.sl-cc{display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:18px;background:var(--surf);border:2px solid var(--line)}.sl-cc.ok{border-color:var(--ok)}.sl-cc.ko{border-color:#ff8a8a}',
    '.sl-cc svg{flex:none;color:var(--ink)}.sl-cc b{display:block;font-size:17px}.sl-cc p{margin:4px 0 0;font-size:14px;color:var(--mut)}',
    '.sl-cc .pill{display:inline-block;margin-top:4px;padding:2px 10px;border-radius:99px;font-size:13px;font-weight:800;background:rgba(255,255,255,.12)}.sl-cc.ok .pill{color:var(--ok)}.sl-cc.ko .pill{color:#ff8a8a}',
    '.sl-okk{color:var(--ok);font-size:17px}',
    '.sl-plan{margin:14px 0 0;padding:14px;border-radius:14px;background:var(--soft);display:flex;flex-direction:column;gap:2px}.sl-plan b{font-size:20px}.sl-plan span{color:var(--mut)}',
    '.pl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px;margin-top:6px}',
    '.pl-card{display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 10px;border-radius:18px;border:2px solid var(--line);background:var(--card);color:var(--ink);text-align:center}.pl-card:hover{border-color:var(--acc)}.pl-card b{font-size:18px}',
    '.pl-head{display:flex;gap:16px;align-items:center}.pl-head input{width:100%;min-height:46px}',
    '.pl-mp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.pl-mp button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:16px;border:3px solid var(--line);background:var(--surf);color:var(--ink);font-weight:700;min-height:0}.pl-mp button.on{border-color:var(--acc);background:var(--soft);box-shadow:0 0 0 3px var(--acc)}.pl-mp span{font-size:13px}',
    '.pl-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin:12px 0}.pl-tiles div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;text-align:center}.pl-tiles b{display:block;font-size:26px}.pl-tiles span{color:var(--mut);font-size:13px}',
    '.pl-tab .r{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,.8fr);gap:8px;padding:9px 0;border-top:1px solid var(--line);align-items:center}.pl-tab .r:first-child{border-top:0}.pl-tab .g{font-weight:800}.pl-tab i{color:var(--acc);font-style:normal}',
    '.sl-parbn{background:linear-gradient(135deg,#ff7a45,#d12f7a 55%,#5b3cc4)!important;color:#fff!important;margin-top:0!important}.sl-parbn span{color:rgba(255,255,255,.88)!important}.sl-par .sl-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.sl-parlist{margin:6px 0 0;padding-left:20px}.sl-parban{border-left:5px solid #d12f7a}',
    '.hs-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.hs-chip{border:1px solid var(--line);background:var(--surf);border-radius:99px;padding:8px 16px;font-weight:700;cursor:pointer;min-height:0;height:auto}.hs-chip.on{background:var(--acc);border-color:var(--acc);color:#fff}',
    '.hs-st{margin-top:8px;overflow:auto}.hs-h,.hs-r{display:grid;grid-template-columns:44px minmax(90px,1.4fr) .7fr 1fr .7fr minmax(100px,1.3fr);gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.hs-h{font-size:12px;color:var(--mut);font-weight:700;border-top:0}.hs-m svg{width:34px;height:34px}.hs-m i{font-style:normal;color:var(--mut);font-weight:800}.hs-r small{color:var(--mut)}.hs-f{color:var(--mut);font-size:14px}',
    '.hs-g{border-top:1px solid var(--line);padding:12px 0}.hs-top{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}.hs-badge{font-size:12px;font-weight:800;padding:3px 10px;border-radius:99px;background:var(--line);color:var(--ink)}.hs-badge.tel{background:#d9e8ff;color:#12408f}.hs-badge.par{background:#ffe6b8;color:#7a4b00}',
    '.hs-rk{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-weight:600}.hs-rk .w{color:var(--acc);font-weight:800}.hs-rk small{color:var(--mut);font-weight:600}',
    '@media(max-width:700px){.hs-h{display:none}.hs-r{grid-template-columns:40px 1fr 1fr;row-gap:2px}.hs-f{grid-column:2/4}.pl-tab .r{grid-template-columns:1fr;gap:2px}.pl-tiles{grid-template-columns:repeat(3,minmax(0,1fr))}.pl-mp{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '.pl-rk{padding:2px 8px;border-radius:99px;background:var(--soft)}.pl-rk.w{background:var(--acc);color:var(--on)}',
    '.sl-mrow{display:inline-flex;align-items:center;gap:4px;margin-left:6px;vertical-align:middle;flex-wrap:wrap}.sl-mrow svg{flex:none}',
    '.sl-who{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.sl-who button{min-height:40px;padding:0 12px;border-radius:12px;border:2px solid var(--line);background:var(--surf);color:var(--ink);font-weight:700;display:inline-flex;align-items:center;gap:6px}.sl-who button.on{border-color:var(--acc);background:var(--soft);color:var(--acc)}',
    '.sl-dif{display:inline-flex;align-items:center;gap:8px;margin:0 0 8px;padding:4px 12px;border-radius:99px;font-weight:800;background:var(--soft);color:var(--ink)}.sl-dif span{letter-spacing:2px}.sl-dif u{text-decoration:none;opacity:.28}.sl-dif.d1 span{color:#1fa760}.sl-dif.d2 span{color:#e08a00}.sl-dif.d3 span{color:#e0314b}',
    '.sc .sc-dif{position:absolute;right:46px;top:26px;z-index:30;display:flex;align-items:center;gap:14px;padding:8px 26px;border-radius:99px;background:rgba(8,12,38,.82);border:4px solid #fff;box-shadow:0 6px 0 rgba(0,0,0,.3);font-family:inherit;color:#fff}.sc .sc-dif span{font-size:46px;letter-spacing:5px;line-height:1}.sc .sc-dif u{text-decoration:none;opacity:.25}.sc .sc-dif b{font-size:52px;font-weight:900;line-height:1}.sc .sc-dif.d1 span{color:#38e08c}.sc .sc-dif.d2 span{color:#ffb020}.sc .sc-dif.d3 span{color:#ff4d5e}.sc .sc-dif.d3{animation:scdifp 1s ease-in-out infinite}@keyframes scdifp{50%{transform:scale(1.07)}}',
    '.sc .sc-dif.sc-dif-m{top:206px}',
    '.sc .sc-dif.sc-dif-b{top:auto;bottom:34px}',
    '.sc-band{position:absolute;left:0;right:0;bottom:0;height:0;overflow:hidden;background:linear-gradient(180deg,#0e1540,#070b26);border-top:3px solid rgba(255,255,255,.2);z-index:5}.sc-bin{position:absolute;left:50%;top:0;width:1920px;height:170px;transform-origin:50% 0}',
    '.sc-ros{position:absolute;inset:0;display:flex;justify-content:space-evenly;align-items:center;gap:14px;padding:0 20px;pointer-events:none}',
    '.sc-ros .rp{display:flex;flex-direction:column;align-items:center;gap:0;padding:5px 18px 3px;border-radius:22px;border:4px solid transparent;border-bottom-color:var(--tc);min-width:0;transition:transform .25s,background .25s}',
    '.sc-ros .rp.lit{transform:scale(1.1);background:rgba(255,255,255,.14);border-color:var(--tc)}.sc-ros.has .rp:not(.lit){opacity:.78}.sc-ros .rp.out{opacity:.35;filter:grayscale(1)}',
    '.sc-ros .rm{display:flex;gap:2px;align-items:flex-end}.sc-ros .rmm{display:inline-flex;transition:transform .3s}.sc-ros .rmm.who{transform:translateY(-6px) scale(1.15)}.sc-ros .rmore{color:#fff;font:800 40px/1 system-ui;align-self:center;margin-left:6px}',
    '.sc-ros .rn{color:#fff;font:800 34px/1.1 system-ui,sans-serif;text-shadow:0 2px 0 rgba(0,0,0,.4);max-width:420px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sl-prog{display:flex;gap:6px;margin:14px 0 6px}.sl-prog i{flex:1;height:8px;border-radius:99px;background:rgba(255,255,255,.22)}.sl-prog i.done{background:var(--gc)}.sl-prog i.cur{background:#fff;box-shadow:0 0 0 2px var(--gc)}',
    ':root[data-skin=ciel] .sl-prog i{background:#d3daf0}:root[data-skin=ciel] .sl-prog i.cur{background:var(--acc)}',
    '.sl-st{margin:14px 0 4px;font-size:24px}',
    '.sl-step.f{animation:slF .3s ease-out}.sl-step.b{animation:slB .3s ease-out}',
    '@keyframes slF{from{transform:translateX(60px);opacity:0}to{transform:none;opacity:1}}@keyframes slB{from{transform:translateX(-60px);opacity:0}to{transform:none;opacity:1}}',
    '.sl-wnav{display:flex;gap:12px;justify-content:space-between;align-items:center;margin:18px 0 30px}@media(max-width:700px){.sl-wnav{position:sticky;bottom:60px;padding:10px 0;background:linear-gradient(transparent,var(--bg) 30%);z-index:5}.sl-wiz .sl-hero img,.sl-wiz .sl-hero .tags,.sl-wiz .sl-hero button{display:none}.sl-wiz .sl-hero{padding:8px 12px}.sl-wnav button{padding:0 16px;white-space:nowrap;font-size:17px}}',
    '.sl-wnav button{min-height:58px;padding:0 24px;border-radius:999px;font-size:19px;font-weight:800;border:2px solid var(--line);background:var(--surf);color:var(--ink)}',
    '.sl-wiz .sl-wnav button.go{min-width:200px;background:#fff;color:#0a2468;border:0;box-shadow:0 5px 0 rgba(0,0,0,.28)}',
    ':root[data-skin=ciel] .sl-wiz .sl-wnav button.go{background:var(--acc);color:#fff}',
    '.sl-recap .sl-trow{padding:10px 0}',
    '.sl-grid-k{grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}',
    '.sl-tile.k{border:0;background:var(--gc,#3a4694);border-radius:18px;box-shadow:0 6px 0 var(--gc2,#222),0 10px 22px rgba(0,0,0,.25);transition:transform .12s}',
    '.sl-tile.k:hover,.sl-tile.k:focus-visible{transform:translateY(-3px)}',
    '.sl-tile.k img{aspect-ratio:16/9;background:#0b1020}',
    '.sl-tile.k .tb{padding:12px 14px 14px;color:#fff;background:linear-gradient(var(--gc),var(--gc2))}.sl-tile.k .tb b{font-size:19px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.3)}.sl-tile.k .tb span{color:rgba(255,255,255,.85);font-weight:600}',
    '.sl-tile.classic .tb b,.sl-tile.classic .tb span{color:#2a1e00;text-shadow:none}',
    '.sl-cat{margin:24px 0 10px;font-size:20px;font-weight:900;display:flex;align-items:center;gap:10px}.sl-cat:before{content:"";width:14px;height:14px;border-radius:50%;background:var(--c)}',
    '.sl-sub{margin:26px 0 10px;color:var(--mut);font-size:15px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}',
    '.sl-grid-s{grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}.sl-grid-s .sl-tile{border-radius:12px}.sl-grid-s .tb{padding:8px 10px}.sl-grid-s .tb b{font-size:14px}.sl-grid-s .tb span{font-size:11px}.sl-grid-s .sl-tile img{aspect-ratio:16/9;opacity:.75;filter:grayscale(.5)}',
    '.sl-hero{display:flex;gap:16px;align-items:center;margin:6px 0 4px;padding:12px;border-radius:20px;background:linear-gradient(135deg,var(--gc),var(--gc2));box-shadow:0 6px 0 rgba(0,0,0,.25);color:#fff}',
    '.sl-hero img{width:min(34%,260px);aspect-ratio:16/9;object-fit:cover;border-radius:12px;flex:none;background:#0b1020}',
    '.sl-hero h2{color:#fff;font-size:26px;margin:0}.sl-hero .tags{margin:2px 0 10px;color:rgba(255,255,255,.9);font-weight:700;font-size:14px}',
    '.sl-hero button{min-height:38px;padding:0 14px;border-radius:999px;border:2px solid rgba(255,255,255,.7);background:rgba(255,255,255,.15);color:#fff;font-weight:700}',
    '.sl-prep .sl-card{background:rgba(5,22,84,.35);border-color:rgba(255,255,255,.18);border-radius:20px}',
    ':root[data-skin=ciel] .sl-prep .sl-card{background:#fff;border-color:var(--line)}',
    '.sl-team{background:var(--surf);border:1px solid var(--line);border-left:8px solid var(--tc);border-radius:14px;padding:8px 12px;margin:8px 0}',
    '.sl-sws{display:inline-flex;gap:8px;flex:none}.sl-sw{width:36px;height:36px;min-height:36px;min-width:36px;padding:0;border-radius:50%;border:3px solid rgba(255,255,255,.35)!important;opacity:1!important;filter:none!important;box-shadow:0 2px 0 rgba(0,0,0,.25);position:relative}.sl-sw.on{border-color:#fff!important;box-shadow:0 0 0 3px rgba(255,255,255,.35),0 2px 0 rgba(0,0,0,.25);transform:scale(1.14)}.sl-sw.on::after{content:"✓";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 18px/1 system-ui;color:#0b1020}',
    '.sl-team input{border:0;background:transparent;font-weight:800;font-size:18px;color:var(--ink)}',
    '.sl-prep .sl-bar .pri.big{min-height:60px;min-width:220px;border-radius:999px;font-size:21px;font-weight:900;background:#fff;color:#0a2468;border:0;box-shadow:0 5px 0 rgba(0,0,0,.28)}',
    ':root[data-skin=ciel] .sl-prep .sl-bar .pri.big{background:var(--acc);color:#fff}',
    '@media(max-width:600px){.sl-hero{flex-direction:column;align-items:flex-start}.sl-hero img{width:100%}.sl-grid-k{grid-template-columns:1fr 1fr;gap:10px}.sl-tile.k .tb b{font-size:15px}.sl-tile.k .tb span{font-size:11px}}',
    '.sl-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.sl-chips button{min-height:44px;padding:0 16px;border-radius:12px;border:2px solid var(--line);background:var(--surf);color:var(--ink);font-weight:700}',
    '.sl-chips button.on{border-color:var(--acc);background:var(--soft);color:var(--acc)}',
    '.sl-trow{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.sl-trow:first-child{border-top:0}',
    '.sl-area{width:100%;box-sizing:border-box;min-height:180px;border-radius:12px;border:1px solid var(--line,#33405f);background:var(--card,#101a30);color:inherit;font:inherit;padding:12px;resize:vertical}',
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
    '.sl-sc .t b{min-width:1.6em;text-align:center;font-size:20px}.sl-sc .t button{min-height:44px;min-width:44px;padding:0;border-radius:10px;font-size:20px}',
    '.sl-sc .t.out{opacity:.4}.sl-sc .t.lk{border-style:dashed}',
    '.sl-manual{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px}.sl-manual button{min-height:40px;padding:0 12px;border-radius:10px;border:2px solid var(--line);background:var(--surf);color:var(--ink);font-weight:700}',
    '.sl-note{position:absolute;left:50%;top:2.2cqh;z-index:40;max-width:82cqw;display:flex;align-items:center;gap:1.2cqw;padding:1.1cqh 2.4cqw 1.1cqh 1.6cqw;border-radius:999px;background:rgba(8,12,38,.88);color:#fff;font-weight:800;font-size:clamp(18px,2.8cqw,54px);line-height:1.2;box-shadow:0 .6cqh 0 rgba(0,0,0,.28);pointer-events:none;opacity:0;transform:translate(-50%,-1.5cqh);animation:slNote 5.5s ease-out both}',
    '.sl-note i{flex:none;width:1.1cqw;height:3.4cqh;min-width:8px;border-radius:99px;background:var(--tc);box-shadow:0 0 0 2px rgba(255,255,255,.55)}',
    '@keyframes slNote{0%{opacity:0;transform:translate(-50%,-1.5cqh)}7%{opacity:1;transform:translate(-50%,0)}88%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-.6cqh)}}',
    '.sl-telbn{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;margin:10px 0 4px;padding:16px 18px;border-radius:20px;border:0;background:linear-gradient(135deg,#ffd23f,#ff9f1c);color:#2a1e00;text-align:left;box-shadow:0 6px 0 rgba(0,0,0,.28)}.sl-telbn b{font-size:21px;font-weight:900}.sl-telbn span{font-weight:700;opacity:.8}',
    '.rc{display:flex;flex-direction:column;gap:14px}',
    '.rc-top{display:flex;justify-content:space-between;align-items:center;gap:10px}.rc-top b{font-size:19px}',
    '.rc-pill{display:inline-block;margin-left:10px;padding:5px 12px;border-radius:99px;background:var(--soft);color:var(--ink);font-weight:800;font-size:14px;vertical-align:middle}',
    '.rc .rc-q{min-height:40px;padding:0 14px;border-radius:12px;border:2px solid var(--line);background:transparent;color:var(--mut);font-weight:700}',
    '.rc-now{position:relative;padding:16px 16px 14px;border-radius:20px;background:var(--card);border:2px solid var(--line);font-size:clamp(17px,4.4vw,21px);line-height:1.4}',
    '.rc-now b{color:var(--acc)}.rc-now .sl-dif{float:right;margin:0 0 6px 8px}',
    '.rc-tag{display:inline-block;margin:0 10px 6px 0;padding:3px 10px;border-radius:99px;background:#ff3d71;color:#fff;font-weight:900;font-size:12px;letter-spacing:.08em;vertical-align:middle}',
    '.rc-rk{margin:8px 0 0;padding-left:22px}.rc-rk li{margin:4px 0}.rc-rk li .sl-dot{margin-right:8px;vertical-align:middle}',
    '.rc-main{width:100%;min-height:96px;border:0;border-radius:26px;background:var(--acc);color:var(--on);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:12px 18px;box-shadow:0 8px 0 rgba(0,0,0,.38);transition:transform .08s,box-shadow .08s}',
    '.rc-main b{font-size:clamp(22px,6vw,30px);font-weight:900;line-height:1.15;color:var(--on)}.rc-main small{font-size:15px;font-weight:700;opacity:.78}',
    '.rc-main:active{transform:translateY(5px);box-shadow:0 3px 0 rgba(0,0,0,.38)}',
    '.rc-lab{margin:4px 0 -6px;font-size:13px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}',
    '.rc-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:10px}',
    '.rc-tile{min-height:92px;border:0;border-radius:22px;background:var(--tc);color:var(--ink2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px;box-shadow:0 6px 0 rgba(0,0,0,.38);transition:transform .08s,box-shadow .08s}',
    '.rc-tile b{font-size:19px;font-weight:900;line-height:1.1;color:var(--ink2);word-break:break-word}.rc-tile small{font-size:15px;font-weight:800;opacity:.75}',
    '.rc-tile:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.38)}.rc-tile.off{opacity:.42}.rc-tile.on{outline:5px solid #fff;outline-offset:2px}',
    '.rc-ans{margin:0;padding:14px 16px;font-size:clamp(20px,5vw,26px);border-radius:18px}.rc-ans b{color:var(--ink)}',
    '.rc-secs{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}',
    '.rc-sec{min-height:58px;padding:8px 12px;border-radius:18px;border:2px solid var(--line);background:transparent;color:var(--ink);font-weight:800;font-size:16px;line-height:1.2}.rc-sec.bad{border-color:var(--bad);color:var(--bad)}',
    '.rc-tog{align-self:flex-start;min-height:44px;padding:0 14px;border-radius:12px;border:0;background:transparent;color:var(--mut);font-weight:700;text-decoration:underline}',
    '.rc .sl-judge{margin:0;gap:12px}.rc .sl-judge button{min-height:104px;font-size:clamp(22px,6vw,28px);font-weight:900;border-radius:26px;box-shadow:0 8px 0 rgba(0,0,0,.38)}.rc .sl-judge button:active{transform:translateY(5px);box-shadow:0 3px 0 rgba(0,0,0,.38)}',
    '.rc .sl-buzzed{margin:0;border-radius:20px;font-size:clamp(20px,5.4vw,28px);line-height:1.15}.rc .sl-buzzed small{font-size:12px;letter-spacing:.1em;opacity:.8}',
    '.rc-step{display:flex;align-items:center;justify-content:center;gap:18px}.rc-step b{min-width:2.4em;text-align:center;font-size:52px;color:var(--ink)}.rc-step button{min-width:84px;min-height:84px;border-radius:24px;font-size:38px;font-weight:900}',
    '.rc-g{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;border:2px solid var(--line);border-left:10px solid var(--tc);background:var(--surf)}.rc-g i{display:none}.rc-g span{flex:1;font-weight:800}.rc-g small{font-weight:600;color:var(--mut)}.rc-g input{width:42%;min-height:48px;font-size:20px;font-weight:800}',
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
    '.sl-stage{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:safe center;text-align:center;gap:2cqh;padding:0 3cqw;position:relative}',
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
    '.sl-clues .c{display:flex;gap:1.4cqw;align-items:center;padding:1.3cqh 1.6cqw;border-radius:16px;background:#1c2a5a;border:2px solid #4f8cff;font-size:clamp(18px,2.6cqw,44px);font-weight:650}',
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
    '@media(max-width:900px) and (orientation:landscape){.sl-solo{grid-template-columns:minmax(0,1fr) minmax(220px,40%);grid-template-rows:minmax(0,1fr)}}',
    // mode sans admin : l'équipe répond, puis dit elle-même si elle avait juste
    '.sl-sj{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;width:min(80cqw,1100px);animation:slpop .25s ease-out}',
    '.sl-sj .sl-sjt{font-weight:800;font-size:clamp(22px,3cqw,50px);color:var(--tc)}.sl-sj .sl-sjs{color:var(--mut);font-size:clamp(15px,1.9cqw,30px)}.sl-sj .sl-sjs b{color:var(--tc)}',
    '.sl-sj.self{position:absolute;inset:0;z-index:3;width:auto;justify-content:center;background:var(--card);border-radius:inherit;gap:2cqh;padding:0 4cqw}',
    '.sl-sj .sl-sjq{color:var(--mut);font-weight:600;font-size:clamp(16px,2.1cqw,34px);max-width:80cqw;text-wrap:balance;margin-bottom:1cqh}',
    '.sl-sj .sl-sjl{color:var(--mut);font-weight:700;text-transform:uppercase;letter-spacing:.14em;font-size:clamp(14px,1.7cqw,28px)}',
    '.sl-sj .sl-sja{font-weight:800;color:var(--acc);font-size:clamp(34px,6cqw,110px);line-height:1.1;text-wrap:balance}',
    // animations sobres : on n'anime que ce qui change
    '@keyframes slin{from{opacity:0;transform:translateY(1.8cqh)}to{opacity:1;transform:none}}',
    '@keyframes slpop2{0%{opacity:0;transform:translateY(1.4cqh) scale(.97)}60%{opacity:1}100%{transform:none}}',
    '@keyframes slbump{0%{transform:scale(1)}35%{transform:scale(1.22)}100%{transform:scale(1)}}',
    '@keyframes slflash{0%{box-shadow:0 0 0 0 var(--tc)}100%{box-shadow:0 0 0 1.6cqh transparent}}',
    '.sl-stage.sl-in>*{animation:slin .38s cubic-bezier(.2,.7,.2,1) both}.sl-stage.sl-in>*:nth-child(2){animation-delay:.07s}.sl-stage.sl-in>*:nth-child(3){animation-delay:.14s}.sl-stage.sl-in>*:nth-child(4){animation-delay:.2s}',
    '.sl-pop{animation:slpop2 .45s cubic-bezier(.2,.7,.2,1) both}',
    '.sl-t.bump .s{display:inline-block;animation:slbump .55s ease-out}',
    '.sl-t.ld .s{text-decoration:underline;text-decoration-thickness:.5cqh;text-underline-offset:.7cqh;text-decoration-color:var(--acc)}',
    '.sl-t.lit{animation:slflash .6s ease-out}',
    '@media(prefers-reduced-motion:reduce){.sl-note{animation-duration:5.5s}.sl-bomb,.sl-bz,.sl-buzzed,.sl-sj,.sl-pop,.sl-t.lit,.sl-t.bump .s,.sl-stage.sl-in>*{animation:none!important}}'
  ].join('') + (root.SALLE_THEMES_CSS || '');

  // ---- le menu des jeux ---------------------------------------------------------------------------------------
  function hubHTML() {
    var h = '<div class="sl"><h2>Salle de jeux</h2>';
    if (S) {
      var m = meta(S.num) || {};
      h += '<div class="sl-card"><b>Une partie est en cours : ' + esc(m.titre || '') + '</b><div class="sl-bar">' + btn('Reprendre', 'resume', 'pri big') + btn('Abandonner', 'quit', 'big') + '</div></div>';
    }
    h += '<button type="button" class="sl-telbn" data-sl="tel"><b>Mode télécommande</b><span>Chaque téléphone devient une télécommande, scan du QR code</span></button>';
    h += '<button type="button" class="sl-telbn sl-parbn" data-sl="parhub"><b>Parcours · des jeux au hasard</b><span>Plusieurs jeux à la suite, les points s\'additionnent, grand classement final</span></button>';
    h += '<div class="sl-fams">' + btn('Tous', 'fam:all', UI.fam === 'all' ? 'on' : '') + Object.keys(FAMS).map(function (k) { return btn(FAMS[k][0], 'fam:' + k, UI.fam === k ? 'on' : ''); }).join('') + '</div>';
    var shown = META().filter(function (m) { return m.num !== 1 && !m.tel && (UI.fam === 'all' || m.fam === UI.fam); });
    var rdy = shown.filter(function (m) { return !!G[m.num]; }), soon = shown.filter(function (m) { return !G[m.num]; });
    var classicT = '<button type="button" class="sl-tile k classic" data-sl="classic" style="--gc:#ffd23f;--gc2:#b8860b"><img src="jeux/01.jpg" alt="" loading="lazy"><span class="tb"><b>Le Grand Défi</b><span>Plateau classique · 8 matières</span></span></button>';
    var tileH = function (m) {
      return '<button type="button" class="sl-tile k" data-sl="open:' + m.num + '" ' + accStyle(m.num) + '><img src="' + thumb(m.num) + '" alt="" loading="lazy"><span class="tb"><b>' + esc(m.titre) + '</b><span>' + esc(famLab(m)) + '</span></span></button>';
    };
    if (UI.fam === 'all') {
      Object.keys(FAMS).forEach(function (k) {
        var its = rdy.filter(function (m) { return m.fam === k; }), cl = space() === 'col' && k === 'quiz';
        if (!its.length && !cl) return;
        h += '<h3 class="sl-cat" style="--c:' + FAMS[k][1] + '">' + esc(FAMS[k][0]) + '</h3><div class="sl-grid sl-grid-k">' + (cl ? classicT : '') + its.map(tileH).join('') + '</div>';
      });
    } else {
      h += '<div class="sl-grid sl-grid-k">' + (space() === 'col' && UI.fam === 'quiz' ? classicT : '') + rdy.map(tileH).join('') + '</div>';
    }
    // un jeu qui n'est pas jouable dans ce mode n'est pas affiché
    var hist = lsGet(K('salle_hist')) || [];
    if (hist.length) {
      h += '<div class="sl-card"><b>Dernières parties</b><ul class="sl-hist">' + hist.slice(0, 5).map(function (x) {
        return '<li>' + esc(new Date(x.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + ' · ' + esc(gameName(x.num)) + ' : ' + x.rk.map(function (r, i) { return (i + 1) + '. ' + esc(r[0]) + (r[1] == null ? '' : ' (' + r[1] + ')'); }).join(', ') + '</li>';
      }).join('') + '</ul></div>';
    }
    return h + '</div>';
  }

  function infoHTML(num) {
    var m = meta(num), g = G[num];
    var votes = lsGet('salle_votes') || {};
    return '<div class="sl" ' + accStyle(num) + '><div class="sl-bar">' + btn('← Tous les jeux', 'back', '') + '</div><div class="sl-info"><img src="' + thumb(num) + '" alt="">' +
      '<div><h2>' + esc(m.titre) + '</h2><p class="mut">' + esc(m.accroche) + '</p><p><b>Comment ça se joue.</b> ' + esc(m.regle) + '</p><p><b>Et les buzzers ?</b> ' + esc(m.buzzers) + '</p>' +
      (g ? '<div class="sl-bar">' + btn('Préparer la partie', 'setup:' + num, 'pri big') + '</div>' :
        '<p class="mut">Ce jeu n\'est pas encore prêt.</p><div class="sl-bar">' + btn(votes[num] ? '★ Je le veux en premier' : '☆ Je le veux en premier', 'vote:' + num, votes[num] ? 'on' : '') + '</div>') +
      '</div></div></div>';
  }

  // ---- préparation de la partie -------------------------------------------------------------------------------
  // Dans l'espace famille, pas de matières d'école ; dans l'espace collège, tout est permis.
  function matOk(v) { return space() === 'col' || /^pub:/.test(String(v)); }
  function defaultSetup(num) {
    var g = G[num], last = lsGet(K('salle_setup')) || {};
    var dur0 = root.__NOWIZ ? 0 : (last.dur != null ? last.dur : rg('dur'));
    var names = [];   // chaque partie repart du nom de la couleur ; les noms fixes se règlent dans Réglages
    var teams = [];
    var rn = rg('names') || [], cols = last.cols && last.cols.length === 5 && last.cols.slice().sort().join() === '0,1,2,3,4' ? last.cols : [0, 1, 2, 3, 4];
    for (var i = 0; i < 5; i++) teams.push({ bz: cols[i], name: names[i] || rn[i] || BZC[cols[i]].plur });
    var opts = {};
    (g.opts || []).forEach(function (o) {
      var saved = last.opts && last.opts[num] && last.opts[num][o.k] != null, v = saved ? last.opts[num][o.k] : (o.k === 'anim' ? rg('anim') : (o.k === 'diff' && o.choices && o.choices.indexOf(rg('diff')) >= 0 ? rg('diff') : o.def));
      if (o.k === 'mat') {
        var okv = o.choices.some(function (c) { return String(typeof c === 'object' ? c.v : c) === String(v); }) && matOk(v);
        if (!okv || !saved) v = space() === 'col' ? 'ecole:*' : 'pub:*';
      }
      opts[o.k] = v;
    });
    return { nb: Math.max(g.min || 2, Math.min(g.max || 5, last.nb || rg('nb'))), teams: teams, opts: opts, roster: (last.roster || []).slice(), assign: JSON.parse(JSON.stringify(last.assign || {})), dur: dur0 };
  }


  // Carte « Joueurs » : qui joue, ajout, import des élèves. Chacun a sa mémoire de questions.
  function playersCard(num) {
    var u = UI.setup, list = players(), sel = u.roster || [];
    var h = '<div class="sl-card"><b>Joueurs · ' + (space() === 'col' ? 'collège' : 'famille et amis') + '</b>';
    if (list.length) {
      h += '<div class="sl-chips">' + list.map(function (p) {
        return '<button type="button" data-sl="ptog:' + esc(p.id) + '" class="' + (sel.indexOf(p.id) >= 0 ? 'on' : '') + '">' + mq(pmasc(p), 26) + ' ' + esc(p.nom) + (p.cl ? ' <span class="mut small">' + esc(p.cl) + '</span>' : '') + '</button>';
      }).join('') + '</div>';
      h += '<div class="sl-bar" style="margin:8px 0 0">' + btn('Tout sélectionner', 'pall', '') + btn('Tout désélectionner', 'pnone', '') + '</div>';
      var cl = {}; list.forEach(function (p) { if (p.cl) cl[p.cl] = (cl[p.cl] || 0) + 1; });
      var ck = Object.keys(cl);
      if (ck.length) h += '<p class="mut small" style="margin:8px 0 0">Sélectionner toute une classe :</p><div class="sl-chips">' + ck.sort().map(function (c) { return btn(esc(c) + ' (' + cl[c] + ')', 'pcls:' + esc(c), ''); }).join('') + '</div>';
    } else h += '<p class="mut small">Aucun joueur enregistré dans cet espace pour l\'instant. Ajoute les prénoms ci-dessous.</p>';
    h += '<div class="sl-trow"><input type="text" maxlength="30" data-newp="1" placeholder="Prénom du joueur" value="' + esc(UI.newp || '') + '" aria-label="Prénom du nouveau joueur">' + btn('Ajouter', 'padd', 'pri') + '</div>';
    var ap = space() === 'col' && root.SALLE_APP && root.SALLE_APP.eleves ? root.SALLE_APP.eleves() : [];
    var known = {}; list.forEach(function (p) { known[p.id] = 1; });
    var nw = ap.filter(function (e) { return !known[e.id]; });
    if (nw.length) h += '<div class="sl-bar" style="margin:8px 0 0">' + btn('Importer mes ' + nw.length + ' élèves du Grand Défi', 'pimp', '') + '</div>';
    if (list.length) {
      h += '<details style="margin-top:10px"><summary class="mut small">Historique et suppression</summary>';
      list.forEach(function (p) {
        var n = pset(p.id).size;
        h += '<div class="sl-trow"><span style="flex:1">' + esc(p.nom) + ' <span class="mut small">· ' + n.toLocaleString('fr-FR') + ' élément' + (n > 1 ? 's' : '') + ' déjà vu' + (n > 1 ? 's' : '') + '</span></span>' +
          (UI.pask === p.id ? btn('Confirmer : supprimer ' + esc(p.nom) + ' et son historique', 'pdel2:' + esc(p.id), 'bad') + btn('Non', 'pno', '') : btn('Supprimer', 'pdel:' + esc(p.id), '')) + '</div>';
      });
      h += '</details>';
    }
    return h + '</div>';
  }

  function membersOf(u, i) {
    var L = players(), a = u.assign || {};
    return (u.roster || []).filter(function (id) { return a[id] === i; }).map(function (id) { return L.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean);
  }
  // ---- durée de la partie : le logiciel choisit le nombre de questions / manches pour tenir dans le temps voulu ------------------
  var DURS = [[0, 'Libre'], [15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h']];
  function fmtDur(sec) {
    var m = Math.max(1, Math.round(sec / 60));
    if (m < 60) return m + ' min';
    var h = Math.floor(m / 60), r = m % 60;
    return h + ' h' + (r ? ' ' + ('0' + r).slice(-2) : '');
  }
  function timing(num, tm) { if (G[num]) G[num].tm = tm; }
  function calOf(num) { var c = lsGet(K('salle_cal')) || {}; return c[num] && c[num].r ? c[num].r : 1; }
  function planFor(num, u) {
    var g = G[num];
    if (!u || !u.dur || !g || !g.tm) return null;
    var grid = g.tm.grid(u.nb), keys = Object.keys(grid), cal = calOf(num), target = u.dur * 60, best = null;
    var base = JSON.parse(JSON.stringify(u.opts || {}));
    (function rec(i, cur) {
      if (i === keys.length) {
        var c = Object.assign({}, base, cur), raw = g.tm.est(c, u.nb), est = raw * cal, d = Math.abs(est - target) + (g.tm.pen ? g.tm.pen(c, u.nb) : 0);
        if (!best || d < best.d - 1) best = { d: d, over: Object.assign({}, cur), raw: raw, est: est };
        return;
      }
      grid[keys[i]].forEach(function (v) { var n = Object.assign({}, cur); n[keys[i]] = String(v); rec(i + 1, n); });
    })(0, {});
    if (!best) return null;
    var c2 = Object.assign({}, base, best.over);
    return { over: best.over, est: best.est, raw: best.raw, target: target, ratio: best.est / target, sum: g.tm.sum(c2, u.nb), cal: cal };
  }
  function applyPlan(num, u) { var p = planFor(num, u); if (p) Object.keys(p.over).forEach(function (k) { u.opts[k] = p.over[k]; }); return p; }
  function planNote(p) {
    if (!p) return '';
    var off = p.ratio;
    if (off < 0.8) return 'Avec ces réglages, ce jeu ne peut pas durer plus de ' + fmtDur(p.est) + ' environ (c\'est le maximum). Pour jouer plus longtemps : ajoute des équipes ou choisis un autre jeu.';
    if (off > 1.25) return 'Avec ces réglages, ce jeu dure au moins ' + fmtDur(p.est) + ' (c\'est le minimum).';
    return '';
  }

  // Choix de la couleur (= du buzzer) de chaque équipe : on touche une pastille ; si une autre équipe l'avait, elles échangent.
  function swatches(i) {
    var u = UI.setup, cur = u.teams[i].bz, h = '<span class="sl-sws" role="group" aria-label="Couleur du buzzer">';
    for (var c = 0; c < 5; c++) h += '<button type="button" class="sl-sw' + (c === cur ? ' on' : '') + '" data-sl="tcol:' + i + ':' + c + '" style="background:' + BZC[c].hex + '" aria-label="Buzzer ' + BZC[c].name + '" title="Buzzer ' + BZC[c].name + '"></button>';
    return h + '</span>';
  }
  function setTeamColor(i, c) {
    var u = UI.setup, a = u.teams[i], j = -1, old = a.bz;
    if (old === c) return;
    for (var k = 0; k < u.teams.length; k++) if (u.teams[k].bz === c) j = k;
    var follow = function (t, from, to) { if (t.name === BZC[from].plur) t.name = BZC[to].plur; };
    a.bz = c; follow(a, old, c);
    if (j >= 0) { u.teams[j].bz = old; follow(u.teams[j], c, old); }
    UI.bzt = {};
  }
  // Les morceaux de la préparation (utilisés par l'assistant pas à pas, et par la page complète des tests).
  function secEquipes(num) {
    var g = G[num], u = UI.setup;
    var h = '<div class="sl-card"><b>Équipes</b><div class="sl-chips">';
    for (var n = g.min || 2; n <= (g.max || 5); n++) h += btn(n + ' équipes', 'nb:' + n, n === u.nb ? 'on' : '');
    h += '</div><p class="mut small" style="margin:10px 0 0">Choisis la couleur de chaque équipe : c\'est la couleur de son buzzer. Le nom est celui de la couleur : change-le si tu veux.</p>';
    for (var i = 0; i < u.nb; i++) {
      var tb = u.teams[i].bz;
      h += '<div class="sl-trow sl-team" style="--tc:' + BZC[tb].hex + '">' + swatches(i) + '<input type="text" maxlength="24" data-name="' + i + '" value="' + esc(u.teams[i].name) + '" placeholder="' + esc(BZC[tb].plur) + '" aria-label="Nom de l\'équipe ' + BZC[tb].fem + '"><span class="mut small" data-mem="' + i + '">' + esc(membersOf(u, i).map(function (x) { return x.nom; }).join(', ')) + '</span></div>';
    }
    return h + '</div>';
  }
  function rosterSel(u) { return (u.roster || []).map(function (id) { return players().filter(function (p) { return p.id === id; })[0]; }).filter(Boolean); }
  function secRepart(num) {
    var u = UI.setup, sel2 = rosterSel(u), h = '<div class="sl-card"><b>Qui joue dans quelle équipe ?</b>';
    if (sel2.length) {
      h += '<div class="sl-bar" style="margin:8px 0">' + btn('Répartir au hasard', 'rand', '') + btn('Tout enlever', 'asgclr', '') + '</div>';
      sel2.forEach(function (p) {
        var cur = (u.assign || {})[p.id];
        h += '<div class="sl-trow"><span style="min-width:110px;font-weight:700;display:inline-flex;align-items:center;gap:8px">' + mq(pmasc(p), 34) + esc(p.nom) + '</span><span class="sl-chips">';
        for (var k = 0; k < u.nb; k++) h += btn(dot(u.teams[k].bz) + ' ' + esc(BZC[u.teams[k].bz].name), 'asg:' + esc(p.id) + ':' + k, cur === k ? 'on' : '');
        h += '</span></div>';
      });
    } else h += '<p class="mut small" style="margin:10px 0 0">Choisis des joueurs plus haut pour les répartir dans les équipes.</p>';
    return h + '</div>';
  }
  function optChoices(o) { return (o.choices || []).filter(function (c) { return o.k !== 'mat' || matOk(typeof c === 'object' ? c.v : c); }); }
  function secOpt(o, alone) {
    var u = UI.setup;
    if (o.area) {
      return '<div class="' + (alone ? 'sl-card ' : '') + 'sl-opt"><label>' + esc(o.lab) + '</label><textarea class="sl-area" data-oarea="' + o.k + '" rows="9" placeholder="' + esc(o.ph || '') + '" aria-label="' + esc(o.lab) + '">' + esc(u.opts[o.k] || '') + '</textarea>' +
        (o.info ? '<p class="mut small" id="slAreaInfo" style="margin:6px 0 0">' + esc(o.info(u.opts)) + '</p>' : '') + (o.help ? '<p class="mut small" style="margin:6px 0 0">' + esc(o.help) + '</p>' : '') + '</div>';
    }
    return '<div class="' + (alone ? 'sl-card ' : '') + 'sl-opt"><label>' + esc(o.lab) + '</label><div class="sl-chips">' + optChoices(o).map(function (c) {
      var v = typeof c === 'object' ? c.v : c, lab = typeof c === 'object' ? c.l : c;
      return '<button type="button" data-sl="opt:' + o.k + '" data-v="' + esc(v) + '" class="' + (String(u.opts[o.k]) === String(v) ? 'on' : '') + '">' + esc(lab) + '</button>';
    }).join('') + '</div>' + (o.help ? '<p class="mut small" style="margin:6px 0 0">' + esc(o.help) + '</p>' : '') + '</div>';
  }
  function optsOf(g) { return (g.opts || []).filter(function (o) { return !(o.k === 'niv' && space() === 'fam'); }); }
  function secCap(num) {
    var g = G[num], u = UI.setup;
    if (!g.capacity) return '';
    var cp = g.capacity(u.opts), hrs = cp.left * (cp.sec || 30) / 3600;
    var dur = hrs >= 1 ? (Math.floor(hrs) + ' h ' + ('0' + Math.round((hrs % 1) * 60)).slice(-2)) : (Math.max(1, Math.round(hrs * 60)) + ' min');
    return '<div class="sl-card"><b>Réserve de contenu</b><p style="margin:6px 0 0">' + (cp.left ? '<b>' + cp.left.toLocaleString('fr-FR') + '</b> sur ' + cp.total.toLocaleString('fr-FR') + ' jamais vus' + (rosterIds().length ? ' par ' + (rosterIds().length > 1 ? 'les ' + rosterIds().length + ' joueurs choisis' : 'ce joueur') : '') + ' avec ces réglages, soit environ <b>' + dur + '</b> de jeu avant de revoir quelque chose.' : 'Tout a déjà été vu avec ces réglages : le logiciel reprendra ce que le moins de joueurs ont vu.') + '</p>' +
      (cp.live ? '<p class="mut small" style="margin:6px 0 0">Les calculs sont fabriqués à chaque fois : ils ne s\'épuisent pas.</p>' : '') +
      '<div class="sl-bar" style="margin:8px 0 0">' + btn('Remettre la mémoire de ce jeu à zéro', 'resetseen:' + num, '') + '</div></div>';
  }
  function secDuree(num) {
    var u = UI.setup, p = planFor(num, u);
    var h = '<div class="sl-card"><div class="sl-chips">' + DURS.map(function (d) { return btn(d[1], 'dur:' + d[0], u.dur === d[0] ? 'on' : ''); }).join('') + '</div>';
    if (p) {
      h += '<div class="sl-plan"><b>' + esc(p.sum) + '</b><span>≈ ' + fmtDur(p.est) + ' pour ' + u.nb + ' équipes</span></div>';
      var nt = planNote(p); if (nt) h += '<p class="sl-warn" style="margin-top:10px">' + esc(nt) + '</p>';
      h += '<p class="mut small" style="margin:10px 0 0">Le calcul tient compte du temps de chaque question et se refait avec tes autres réglages.' + (p.cal !== 1 ? ' Il s\'est ajusté d\'après tes parties précédentes.' : '') + '</p>';
    } else h += '<p class="mut small" style="margin:10px 0 0">Libre : tu règles toi-même le nombre de questions ou de manches.</p>';
    return h + '</div>';
  }
  function secBuz() {
    return '<div class="sl-card"><b>Buzzers</b><p class="mut small" style="margin:6px 0 0">' + (hub.live() ? 'La centrale est connectée : appuie sur un buzzer pour jouer.' : 'Pas de centrale connectée. Tu peux jouer avec les touches 1 à 5 du clavier, ou avec les boutons « Buzz » de la page (ou connecte la centrale dans l\'onglet Buzzers).') + '</p></div>';
  }
  function heroHTML(num) {
    var g = G[num], m = meta(num);
    if (num === 4 && root.DZ) { try { root.DZ.load((UI.setup && UI.setup.opts && UI.setup.opts.st) || 'all'); } catch (e) { /* ignoré */ } }
    return '<div class="sl-hero"><img src="' + thumb(num) + '" alt=""><div><h2>' + esc(m.titre) + '</h2><p class="tags">' + (g.min || 2) + ' à ' + (g.max || 5) + ' équipes · ' + esc(famLab(m)) + '</p>' + btn('Voir la règle', 'open:' + num, 'ghost') + '</div></div>';
  }

  // Le logiciel vérifie ce que tu choisis : il bloque « Suivant » et explique quoi corriger.
  // ---- étape « Écran, téléphone et buzzers » --------------------------------------------------------------------
  function lk() { var f = A().link; try { return f ? f() : { mode: 'solo' }; } catch (e) { return { mode: 'solo' }; } }
  function connState(u) {
    var L = lk(), solo = L.mode !== 'regie', live = hub.live(), tested = UI.bzt || {};
    var scr = solo ? { ok: true, txt: 'Sur cet ordinateur : l\'écran des joueurs est à gauche.' }
      : L.screen ? { ok: true, txt: 'Écran connecté' + (L.sess ? ' · session ' + String(L.sess).replace(/(\d{3})(\d{3})/, '$1 $2') : '') + '.' }
      : L.screens > 0 ? { ok: false, txt: 'Écran trouvé : appuie sur « Autoriser » sur l\'écran des joueurs.' }
      : L.sess ? { ok: false, txt: 'En attente de l\'écran (session ' + String(L.sess).replace(/(\d{3})(\d{3})/, '$1 $2') + ').' }
      : { ok: false, txt: 'Aucun écran relié.' };
    var tel = solo ? { ok: true, txt: 'Les commandes sont à droite, sur ce même ordinateur.' } : { ok: true, txt: 'Ce téléphone pilote la partie' + (u.opts && u.opts.anim === 'auto' ? ' sans voir les réponses.' : ' et voit les réponses.') };
    var miss = []; for (var i = 0; i < u.nb; i++) if (!tested[u.teams[i].bz]) miss.push(i);
    var bz = { live: live, miss: miss, ok: !live || !miss.length, txt: live ? 'Centrale connectée.' : 'Pas de centrale : tu joues avec les touches 1 à 5 ou les boutons de la page.' };
    return { L: L, solo: solo, scr: scr, tel: tel, bz: bz, ok: scr.ok && tel.ok && bz.ok };
  }
  function ico(kind) {
    var a = 'viewBox="0 0 48 48" width="46" height="46" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    if (kind === 'scr') return '<svg ' + a + '><rect x="4" y="7" width="40" height="27" rx="3"/><path d="M18 41h12M24 34v7"/></svg>';
    if (kind === 'tel') return '<svg ' + a + '><rect x="14" y="4" width="20" height="40" rx="4"/><path d="M21 38h6"/></svg>';
    return '<svg ' + a + '><path d="M8 38h32"/><path d="M11 38a13 13 0 0 1 26 0"/><path d="M24 8v6M10 14l4 4M38 14l-4 4"/></svg>';
  }
  function connCard(kind, title, st) {
    return '<div class="sl-cc ' + (st.ok ? 'ok' : 'ko') + '">' + ico(kind) + '<div><b>' + title + '</b><span class="pill">' + (st.ok ? '✓ Prêt' : '✗ À régler') + '</span><p>' + esc(st.txt) + '</p></div></div>';
  }
  function secConn(num) {
    var u = UI.setup, c = connState(u), h = '<div class="sl-conn">' + connCard('scr', 'Écran des joueurs', c.scr) + connCard('tel', 'Téléphone admin', c.tel);
    h += '<div class="sl-cc ' + (c.bz.ok ? 'ok' : 'ko') + '">' + ico('bz') + '<div><b>Buzzers</b><span class="pill">' + (c.bz.ok ? (c.bz.live ? '✓ Prêt' : '✓ Mode clavier') : '✗ À tester') + '</span><p>' + esc(c.bz.txt) + '</p></div></div></div>';
    if (!c.solo && !c.scr.ok) h += '<div class="sl-bar">' + btn('Relier l\'écran', 'openscr', 'pri') + btn('Jouer sur un seul appareil', 'gosolo', '') + '</div>';
    if (c.solo && c.L.canLive) h += '<div class="sl-bar">' + btn('Utiliser un écran séparé et mon téléphone', 'gohome', 'ghost') + '</div>';
    if (c.solo && !c.L.canLive) h += '<p class="mut small" style="margin:8px 0 0">Pour un écran séparé et ton téléphone, il faut le logiciel en ligne avec ta connexion.</p>';
    h += '<div class="sl-card"><b>Test des buzzers</b><p class="mut small" style="margin:4px 0 8px">' + (c.bz.live ? 'Chaque équipe appuie sur son buzzer.' : 'Touche la touche de l\'équipe (1 à 5) ou son bouton.') + '</p>';
    for (var i = 0; i < u.nb; i++) {
      var tz = u.teams[i].bz, okk = (UI.bzt || {})[tz];
      h += '<div class="sl-trow sl-team" style="--tc:' + BZC[tz].hex + '">' + dot(tz) + '<span style="flex:1;font-weight:800">' + esc(u.teams[i].name) + ' <span class="mut small">touche ' + (tz + 1) + '</span></span>' + (okk ? '<b class="sl-okk">✓ Reçu</b>' : btn('Buzz', 'bzt:' + tz, 'ghost')) + '</div>';
    }
    return h + '</div>';
  }
  function connHook(on) {
    if (UI.hooked === on) return;
    UI.hooked = on;
    try {
      if (!root.BZ || !BZ.hook) return;
      if (on) { hub.open(); BZ.hook({ win: function (i) { UI.bzt = UI.bzt || {}; UI.bzt[i] = true; setTimeout(function () { hub.open(); refresh(); }, 250); }, exclusive: true }); }
      else BZ.hook(null);
    } catch (e) { /* ignoré */ }
  }
  function plur(n, a, b) { return n + ' ' + (n > 1 ? b : a); }
  function wizCheck(num, id) {
    var g = G[num], u = UI.setup, roster = rosterSel(u), nbp = roster.length, mn = g.min || 2, mx = g.max || 5;
    if (id === 'joueurs') {
      if (!nbp) return { msg: 'Choisis au moins ' + plur(mn, 'joueur', 'joueurs') + ' : touche leur prénom, ou ajoute-les avec le champ ci-dessus.' };
      if (nbp < mn) return { msg: 'Ce jeu se joue à ' + mn + ' équipes au minimum : il faut au moins ' + plur(mn, 'joueur', 'joueurs') + '. Il en manque ' + (mn - nbp) + '.' };
      return null;
    }
    if (id === 'equipes') {
      if (u.nb < mn || u.nb > mx) return { msg: 'Ce jeu se joue de ' + mn + ' à ' + mx + ' équipes.', fix: [btn('Mettre ' + Math.min(mx, Math.max(mn, nbp)) + ' équipes', 'nb:' + Math.min(mx, Math.max(mn, nbp)), 'ghost')] };
      if (nbp && u.nb > nbp) return { msg: 'Il y a plus d\'équipes (' + u.nb + ') que de joueurs (' + nbp + ') : une équipe resterait vide.', fix: nbp >= mn ? [btn('Mettre ' + nbp + ' équipes', 'nb:' + nbp, 'ghost')] : null };
      var seen = {};
      for (var i = 0; i < u.nb; i++) {
        var nm = norm(u.teams[i].name).trim();
        if (!nm) nm = norm(BZC[u.teams[i].bz].plur).trim();
        if (seen[nm]) return { msg: 'Deux équipes s\'appellent « ' + u.teams[i].name.trim() + ' » : donne-leur des noms différents.' };
        seen[nm] = 1;
      }
      return null;
    }
    if (id === 'conn') {
      var cs = connState(u);
      if (!cs.scr.ok) return { msg: cs.scr.txt + ' Relie l\'écran, ou joue sur un seul appareil.', fix: [btn('Relier l\'écran', 'openscr', 'ghost'), btn('Jouer sur un seul appareil', 'gosolo', 'ghost')] };
      if (!cs.bz.ok) return { msg: 'Buzzer non testé : ' + cs.bz.miss.map(function (i) { return u.teams[i].name; }).join(', ') + '. Appuie dessus (ou touche « Buzz » pour passer le test).' };
      return null;
    }
    if (id.indexOf('opt:') === 0 && g.optCheck) {
      var mm = g.optCheck(u.opts, id.slice(4)); if (mm) return { msg: mm };
      return null;
    }
    if (id === 'repart') {
      var a = u.assign || {}, un = roster.filter(function (p) { return a[p.id] == null || a[p.id] >= u.nb; });
      if (un.length) return { msg: un.length === nbp ? 'Personne n\'est encore placé dans une équipe.' : plur(un.length, 'joueur n\'est pas placé', 'joueurs ne sont pas placés') + ' : ' + un.map(function (p) { return p.nom; }).join(', ') + '.', fix: [btn('Répartir au hasard', 'rand', 'ghost')] };
      for (var k = 0; k < u.nb; k++) if (!membersOf(u, k).length) return { msg: 'L\'équipe ' + u.teams[k].name + ' n\'a aucun joueur.', fix: [btn('Répartir au hasard', 'rand', 'ghost')] };
      return null;
    }
    return null;
  }
  function wizLive() {
    if (!hasDom || UI.pick == null || !UI.setup || root.__NOWIZ) return;
    var st = wizSteps(UI.pick), cur = st[UI.step || 0]; if (!cur || cur.id === 'recap') return;
    var c = wizCheck(UI.pick, cur.id), w = document.getElementById('slWarn'), n = document.querySelector('[data-sl=wnext]');
    if (w) w.outerHTML = warnHTML(c);
    if (n) n.disabled = !!c;
  }
  function wizFirstBad(num, st) {
    for (var i = 0; i < st.length; i++) { var c = wizCheck(num, st[i].id); if (c) return { i: i, c: c }; }
    return null;
  }
  function warnHTML(c) { return c ? '<div id="slWarn" class="sl-warn" role="alert"><b>' + esc(c.msg) + '</b>' + (c.fix ? '<div class="sl-bar" style="margin:8px 0 0">' + c.fix.join('') + '</div>' : '') + '</div>' : '<div id="slWarn"></div>'; }

  // Étapes de la préparation : une fenêtre par choix, dans l'ordre, jusqu'au récapitulatif.
  function wizSteps(num) {
    var g = G[num], u = UI.setup, st = [];
    st.push({ id: 'joueurs', t: 'Qui joue ?', html: function () { return playersCard(num); }, sum: function () { var n = rosterSel(u).length; return n ? n + ' joueur' + (n > 1 ? 's' : '') : 'Personne de choisi'; } });
    st.push({ id: 'equipes', t: 'Les équipes', html: function () { return secEquipes(num); }, sum: function () { return u.nb + ' équipes : ' + u.teams.slice(0, u.nb).map(function (t) { return esc(t.name); }).join(', '); } });
    if (rosterSel(u).length) st.push({ id: 'repart', t: 'Qui dans quelle équipe ?', html: function () { return secRepart(num); }, sum: function () { var k = 0; rosterSel(u).forEach(function (p) { if ((u.assign || {})[p.id] != null) k++; }); return k + ' joueur' + (k > 1 ? 's' : '') + ' placé' + (k > 1 ? 's' : ''); } });
    if (g.tm && !UI.parRun) st.push({ id: 'duree', t: 'Combien de temps veux-tu jouer ?', html: function () { return secDuree(num); }, lab: 'Durée', sum: function () {
      if (!u.dur) return 'Libre : tu choisis toi-même le nombre de questions';
      var p = planFor(num, u); return p ? fmtDur(u.dur * 60) + ' · ' + esc(p.sum) + ' (environ ' + fmtDur(p.est) + ')' + (planNote(p) ? '<br><span class="mut small">' + esc(planNote(p)) + '</span>' : '') : fmtDur(u.dur * 60);
    } });
    optsOf(g).forEach(function (o) {
      if (u.dur && g.tm && g.tm.keys.indexOf(o.k) >= 0) return;
      st.push({ id: 'opt:' + o.k, t: o.lab, html: function () { return secOpt(o, true); }, sum: function () {
        if (o.area) return o.info ? esc(o.info(u.opts)) : '—';
        var cur = optChoices(o).filter(function (c) { return String(typeof c === 'object' ? c.v : c) === String(u.opts[o.k]); })[0];
        return cur == null ? '—' : esc(typeof cur === 'object' ? cur.l : cur);
      }, lab: o.lab });
    });
    if (num === 4 && root.SPOT && root.SPOT.pickerHost) st.push({ id: 'musique', t: 'Quelle musique ?', html: function () { return '<div class="sl-card">' + root.SPOT.pickerHost() + '</div>'; }, sum: function () { return root.SPOT.pickerSum(); }, lab: 'Musique' });
    st.push({ id: 'conn', t: 'Écran, téléphone et buzzers', html: function () { return secConn(num); }, sum: function () { var c = connState(u); return (c.solo ? 'Un seul ordinateur' : 'Écran + téléphone') + ' · ' + (c.bz.live ? 'centrale connectée' : 'buzzers au clavier'); } });
    st.push({ id: 'recap', t: 'Tout est prêt ?', html: function () {
      var h = '<div class="sl-card sl-recap">';
      st.slice(0, -1).forEach(function (x, i) {
        h += '<div class="sl-trow"><span style="flex:1"><span class="mut small">' + esc(x.lab || x.t) + '</span><br><b>' + x.sum() + '</b></span>' + btn('Modifier', 'wgo:' + i, 'ghost') + '</div>';
      });
      return h + '</div>' + secCap(num) + secBuz();
    } });
    return st;
  }
  function setupHTML(num) {
    var h0 = setupHTML0(num);
    if (!UI.parRun) return h0;
    var pr = UI.parRun, i0 = h0.indexOf('>') + 1;
    return h0.slice(0, i0) + '<div class="sl-card sl-parban"><b>Parcours · ' + pr.N + ' manches de ' + pr.dur + ' min environ</b><p class="mut small" style="margin:4px 0 0">' + pr.seq.map(function (n) { return esc(gameName(n)); }).join(' → ') + '<br>Tu prépares ici les équipes et le premier jeu ; les autres jeux reprennent leurs derniers réglages.</p></div>' + h0.slice(i0);
  }
  function setupHTML0(num) {
    var g = G[num], u = UI.setup;
    if (root.__NOWIZ) {
      var f = '<div class="sl sl-prep" ' + accStyle(num) + '><div class="sl-bar">' + btn('← Tous les jeux', 'back', '') + '</div>' + heroHTML(num) + playersCard(num) + secEquipes(num) + secRepart(num);
      var oo = optsOf(g);
      if (oo.length) f += '<div class="sl-card"><b>Réglages</b>' + oo.map(function (o) { return secOpt(o, false); }).join('') + '</div>';
      if (num === 4 && root.SPOT && root.SPOT.pickerHost) f += '<div class="sl-card"><b>Musique</b>' + root.SPOT.pickerHost() + '</div>';
      return f + secCap(num) + secBuz() + '<div class="sl-bar">' + btn('Lancer la partie', 'start:' + num, 'pri big') + '</div></div>';
    }
    var st = wizSteps(num), i = Math.max(0, Math.min(UI.step || 0, st.length - 1)), cur = st[i], last = i === st.length - 1;
    UI.step = i;
    connHook(cur.id === 'conn');
    var an = UI.anim; UI.anim = null;
    var bad = last ? wizFirstBad(num, st.slice(0, -1)) : null, chk = last ? (bad && { msg: 'Il reste un point à régler : ' + bad.c.msg.charAt(0).toLowerCase() + bad.c.msg.slice(1), fix: [btn('Corriger : ' + esc(st[bad.i].t), 'wgo:' + bad.i, 'ghost')] }) : wizCheck(num, cur.id);
    var h = '<div class="sl sl-prep sl-wiz" ' + accStyle(num) + '>' + heroHTML(num);
    h += '<div class="sl-prog" role="img" aria-label="Étape ' + (i + 1) + ' sur ' + st.length + '">' + st.map(function (x, k) { return '<i class="' + (k < i ? 'done' : k === i ? 'cur' : '') + '"></i>'; }).join('') + '</div>';
    h += '<div class="sl-step' + (an ? ' ' + an : '') + '"><h3 class="sl-st">' + esc(cur.t) + '</h3>' + cur.html() + '</div>' + warnHTML(chk);
    h += '<div class="sl-wnav">' + (i > 0 ? btn('← Précédent', 'wprev', 'big') : btn('← Tous les jeux', 'back', 'big')) +
      (last ? btn('Lancer la partie', 'start:' + num, 'pri big go', chk ? ' disabled' : '') : btn('Suivant →', 'wnext', 'pri big go', chk ? ' disabled' : '')) + '</div></div>';
    return h;
  }

  // ---- la partie, côté admin ------------------------------------------------------------------------------
  // Ce que voit le téléphone ou l'ordinateur posé sur la table en mode sans admin : jamais la réponse avant l'heure.
  function autoPad(g) {
    var h = '<div class="sl-card"><b>L\'admin joue</b><p class="mut small" style="margin:4px 0 0">Tu pilotes sans voir les réponses. Chaque équipe appuie sur son buzzer (ou sa touche 1 à 5, ou son bouton plus bas).</p></div>';
    if (S.ph === 'end') return h + '<div class="sl-card"><b>Partie terminée.</b></div>' + (S.par && S.num !== 'P' ? '<div class="sl-bar">' + btn(PAR && PAR.m + 1 >= PAR.N ? 'Voir le classement final' : 'Manche suivante', 'parnext', 'pri big') + '</div>' : '');
    if (S.sj) {
      var c = BZC[S.sj.bz];
      if (S.sj.st === 'say') h += '<div class="sl-card"><b>' + esc(teamBz(S.sj.bz).name) + ' répond…</b><div class="sl-bar">' + btn('J\'ai répondu : voir la réponse', 'sj:say', 'pri big') + '</div></div>';
      else h += '<div class="sl-card"><b>' + esc(teamBz(S.sj.bz).name) + ' : avais-tu juste ?</b><div class="sl-ans"><b>Réponse :</b> ' + esc(String(g.auto.judge.ans(S))) + '</div><div class="sl-judge">' + btn('✔ J\'avais juste', 'sj:ok', 'ok') + btn('✘ Raté', 'sj:ko', 'ko') + '</div></div>';
    } else if (g.auto.pad) h += g.auto.pad(S);
    var stp2 = (g.auto.steps || []).filter(function (x) { return x.ph === S.ph; })[0];
    if (stp2 && !S.sj) h += '<div class="sl-bar">' + btn('Passer à la suite', 'skipstep', 'pri') + '</div>';
    h += '<div class="sl-bar">' + btn('Voir les réponses (je redeviens animateur)', 'takeover', '') + '</div>';
    return h;
  }
  // Pastille de difficulté (étoiles et multiplicateur de points), pour l'admin et pour la toile de l'écran.
  function difBadge(c, m, cls) {
    if (!c) return '';
    return '<div class="' + (cls || 'sl-dif') + ' d' + c + '"><span>' + '★'.repeat(c) + '<u>' + '★'.repeat(3 - c) + '</u></span>' + (m > 1 ? '<b>×' + m + '</b>' : '') + '</div>';
  }
  // ---- commandes de l'admin : une « télécommande » (gros bouton d'étape, couleurs d'équipes à toucher) -------------
  // Chaque jeu décrit sa phase avec un objet : now (ce qui est à l'écran), main (le gros bouton jaune), judge (juste / faux),
  // tiles (les couleurs à toucher quand une équipe buzze), extra (réglages propres au jeu), ans (la réponse, que l'admin seul voit), second (boutons discrets).
  var rc = {
    main: function (label, sub, act) { return '<button type="button" class="rc-main" data-sl="' + act + '"><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>'; },
    sec: function (label, act, cls) { return '<button type="button" class="rc-sec ' + (cls || '') + '" data-sl="' + act + '">' + label + '</button>'; },
    ans: function (lab, html) { return '<div class="rc-lab">' + (lab || 'Réponse (que toi seul vois)') + '</div><div class="sl-ans rc-ans">' + html + '</div>'; },
    judge: function (okLab, koLab, okAct, koAct) { return '<div class="sl-judge">' + btn(okLab || '✔ Juste', okAct || 'g:ok', 'ok') + btn(koLab || '✘ Faux', koAct || 'g:ko', 'ko') + '</div>'; },
    now: function (html) { return '<div class="rc-now"><span class="rc-tag">SUR L\'ÉCRAN</span>' + html + '</div>'; },
    tiles: function (lab) {
      return '<div class="rc-lab">' + (lab || 'Une équipe a buzzé ? Touche sa couleur') + '</div><div class="rc-tiles">' + S.teams.map(function (t) {
        var c = BZC[t.bz], off = t.out || locked(t), on = S.buzz && S.buzz.bz === t.bz;
        return '<button type="button" class="rc-tile' + (on ? ' on' : '') + (off ? ' off' : '') + '" style="--tc:' + c.hex + ';--ink2:' + c.ink + '" data-sl="buzz:' + t.bz + '"' + (t.out ? ' disabled' : '') + '><b>' + esc(t.name) + '</b><small>' +
          (t.out ? 'éliminée' : locked(t) ? 'bloquée' : t.lives != null ? '♥'.repeat(Math.max(0, t.lives)) : (G[S.num].noScore && !S.duel) ? '' : (t.sc || 0) + ' pt' + (Math.abs(t.sc || 0) > 1 ? 's' : '')) + '</small></button>';
      }).join('') + '</div>';
    }
  };
  function scoresRC() {
    var h = '<button type="button" class="rc-tog" data-sl="sctog">' + (UI.scOpen ? 'Cacher les scores ▴' : 'Corriger un score ▾') + '</button>';
    if (!UI.scOpen) return h;
    return h + '<div class="sl-sc">' + S.teams.map(function (t) {
      return '<div class="t' + (t.out ? ' out' : '') + (locked(t) ? ' lk' : '') + '">' + dot(t.bz) + '<span>' + esc(t.name) + ((t.mm && t.mm.length) ? ' <span class="sl-mrow">' + t.mm.map(function (m) { return mq(m.k, 22) + '<span class="mut small">' + esc(m.n) + '</span>'; }).join(' ') + '</span>' : (t.m && t.m.length ? ' <span class="mut small">' + esc(t.m.join(', ')) + '</span>' : '')) + '</span>' + (t.lives != null ? '<span>' + '♥'.repeat(Math.max(0, t.lives)) + '</span>' : '') +
        btn('−', 'adj:' + t.bz + ':-1', '', ' aria-label="Retirer un point à ' + esc(t.name) + '"') + '<b>' + (t.sc || 0) + '</b>' + btn('+', 'adj:' + t.bz + ':1', '', ' aria-label="Donner un point à ' + esc(t.name) + '"') + '</div>';
    }).join('') + '</div>';
  }
  function adminHTML() {
    var g = G[S.num], m = meta(S.num) || {}, auto = isAuto(), o = null;
    var h = '<div class="sl rc" data-th="' + S.num + '"><div class="rc-top"><div><b>' + esc(m.titre || '') + '</b><span class="rc-pill">' + esc(subOf()) + '</span></div>' +
      (UI.ask === 'quit' ? '<div class="row">' + btn('Oui, abandonner', 'quit2', 'bad') + btn('Non', 'noquit', '') + '</div>' : btn('Quitter', 'quit', 'rc-q')) + '</div>';
    if (S.ph === 'end') {
      var rk = g.rank ? g.rank(S) : [];
      h += rc.now('<b>Partie terminée</b>' + (rk.length ? '<ol class="rc-rk">' + rk.map(function (t) { return '<li>' + dot(t.bz) + esc(t.name) + ' <b>' + (t.sc || 0) + '</b></li>'; }).join('') + '</ol>' : ''));
      if (S.par && S.num !== 'P') return h + rc.main(PAR && PAR.m + 1 >= PAR.N ? 'Voir le classement final' : 'Manche suivante', 'les points de la manche s\'ajoutent au parcours', 'parnext') + '</div>';
      return h + rc.main('Retour aux jeux', '', 'quit2') + '</div>';
    }
    if (auto) return h + autoPad(g) + scoresRC() + '</div>';
    o = g.admin(S) || {};
    if (typeof o === 'string') o = { extra: o };
    if (o.now) h += rc.now((S.pc ? difBadge(S.pc, S.pm) : '') + o.now);
    if (S.buzz && !o.nobanner) {
      var t = teamBz(S.buzz.bz), c = BZC[S.buzz.bz];
      h += '<div class="sl-buzzed rc-bz" style="background:' + c.hex + ';color:' + c.ink + '"><span><small>A BUZZÉ</small><br>' + esc(t.name) + '</span></div>';
      if (t && t.mm && t.mm.length > 1) h += '<div class="sl-who"><span class="mut small">Qui répond ?</span>' + t.mm.map(function (mm) { return btn(mq(mm.k, 26) + ' ' + esc(mm.n), 'who:' + esc(mm.n), S.buzz.who === mm.n ? 'on' : ''); }).join('') + '</div>';
    }
    if (o.extraFirst && o.extra) h += o.extra;
    h += o.judge || o.main || '';
    if (o.tiles) h += rc.tiles(o.tilesLab);
    if (!o.extraFirst && o.extra) h += o.extra;
    if (o.ans) h += o.ans;
    if (o.second || (S.buzz && !o.noRearm)) h += '<div class="rc-secs">' + (o.second || '') + (S.buzz && !o.noRearm ? rc.sec('Annuler ce buzz', 'rearm') : '') + '</div>';
    if (S.num !== 'P') h += scoresRC();
    if (S.est && S.est.est) { var el = (Date.now() - S.start) / 1000; h += '<p class="mut small sl-clock" style="margin:10px 0 0">⏱ ' + fmtDur(Math.max(60, el)) + ' écoulées sur environ ' + fmtDur(S.est.est) + ' prévues</p>'; }
    if (S.cycled) h += '<p class="mut small" style="margin:8px 0 0">Tout le contenu de ce choix a déjà été joué : la mémoire a été remise à zéro, des éléments peuvent revenir.</p>';
    return h + '</div>';
  }

  // ---- l'écran projeté ---------------------------------------------------------------------------------------------
  function fx2Attr(v) { return (v.wh || v.il) ? ' data-fx2="' + esc(JSON.stringify({ wh: v.wh, il: v.il, t: v.t, num: v.num, sub: v.sub, title: v.title, teams: v.teams.map(function (t) { return { bz: t.bz, n: t.n, s: t.s, k: t.mm && t.mm[0] ? t.mm[0].k : '' }; }) })) + '"' : ''; }
  function screenHTML(v) {
    css();
    var g = G[v.num], c = v.buzz ? BZC[v.buzz.bz] : null;
    if (hasDom) document.body.setAttribute('data-slth', v.num);
    var st0 = v.st || {}, sig = v.num + '|' + (st0.ph || '') + '|' + (st0.q || st0.cat || st0.th || st0.lot || '') + '|' + (st0.k || '') + '|' + (v.sj ? v.sj.st : '');
    if (g && g.scene) return sceneHTML(v, g, sig, c);
    var best = -1, bestN = 0;
    v.teams.forEach(function (t) { if (t.l == null && !t.o) { if (t.s > best) { best = t.s; bestN = 1; } else if (t.s === best) bestN++; } });
    var h = '<div class="sl-scr' + (c ? ' buzzed' : '') + '" data-th="' + v.num + '" data-mus="' + musAttr(v) + '" data-sig="' + esc(sig) + '"' + (c ? ' style="--tc:' + c.hex + '"' : '') + ' data-fx="' + esc(v.fx ? v.fx.id : '') + '" data-fxk="' + esc(v.fx ? v.fx.k : '') + '"' + fx2Attr(v) + '>';
    h += '<div class="sl-top"><div class="sl-gname">' + esc(v.title) + '</div><div class="sl-ph">' + esc(v.sub) + '</div></div>';
    h += '<div class="sl-stage">';
    if (c && !v.sj) {
      var tn = (v.teams.filter(function (t) { return t.bz === v.buzz.bz; })[0] || {}).n || '';
      h += '<div class="sl-bz" style="background:' + c.hex + ';color:' + c.ink + '">' + dot(v.buzz.bz) + esc(c.name.toUpperCase()) + ' · ' + esc(tn) + '</div>';
    }
    h += g && g.screen ? g.screen(v) : '';
    if (v.sj) h += sjHTML(v);
    h += '</div>';
    h += '<div class="sl-teams">' + v.teams.map(function (t) {
      var cc = BZC[t.bz], lit = v.buzz && v.buzz.bz === t.bz;
      return '<div class="sl-t' + (lit ? ' lit' : '') + (t.k ? ' lk' : '') + (t.o ? ' out' : '') + (bestN === 1 && best > 0 && t.s === best && t.l == null ? ' ld' : '') + '" data-bz="' + t.bz + '" data-s="' + (t.l != null ? 'l' + t.l : t.s) + '" style="--tc:' + cc.hex + ';--ink2:' + cc.ink + '">' + (t.r ? '<span class="rd">prêt</span>' : '') +
        '<div class="n">' + esc(t.n) + '</div>' + (t.l != null ? '<div class="s hp">' + (t.l > 0 ? '♥'.repeat(t.l) : '✕') + '</div>' : '<div class="s">' + t.s + '</div>') + '</div>';
    }).join('') + '</div>' + noteHTML(v) + '</div>';
    return h;
  }

  // Écran « scène » : chaque jeu dessine tout son décor sur une toile fixe de 1920 × 1080, mise à l'échelle de l'écran.
  var scK = 0.5;
  function sceneHTML(v, g, sig, c) {
    var h = '<div class="sl-scr sc sc' + v.num + (c ? ' bzd' : '') + '" data-sc="' + v.num + '" data-mus="' + musAttr(v) + '" data-sig="' + esc(sig) + '" data-fx="' + esc(v.fx ? v.fx.id : '') + '" data-fxk="' + esc(v.fx ? v.fx.k : '') + '"' + fx2Attr(v) + ' style="--lp:-' + (Date.now() % 600000) + 'ms' + (c ? ';--tc:' + c.hex : '') + '">';
    var hasBand = v.teams.some(function (t) { return t.mm && t.mm.length; });
    h += '<div class="sc-cv" style="transform:translate(-50%,-50%) translateY(' + (hasBand ? -85 * scK : 0) + 'px) scale(' + scK + ')">' + g.scene(v) + (v.st && v.st.dc && v.ph !== 'end' ? difBadge(v.st.dc, v.st.dm, 'sc-dif' + ({ 8: ' sc-dif-m', 26: ' sc-dif-m', 5: ' sc-dif-b', 2: ' sc-dif-b' }[v.num] || '')) : '');
    if (v.sj) h += '<div class="sc-sjw ' + v.sj.st + '">' + sjHTML(v) + '</div>';
    var band = rosterHTML(v);
    return h + '</div>' + band + noteHTML(v) + '</div>';
  }
  function noteHTML(v) {
    if (!v.note) return '';
    var c = BZC[v.note.bz] || BZC[0];
    return '<div class="sl-note" style="--tc:' + c.hex + ';animation-delay:-' + Math.max(0, Math.round(v.note.age || 0)) + 'ms" data-note="' + esc(v.note.id) + '"><i></i><span>' + esc(v.note.txt) + '</span></div>';
  }
  // Bandeau des équipes : les joueurs de chaque équipe avec leur mascotte, sur tous les jeux.
  function rosterHTML(v) {
    if (!v.teams.some(function (t) { return t.mm && t.mm.length; })) return '';
    var hand = v.buzz ? v.buzz.bz : null, n = v.teams.length, tot = 0;
    v.teams.forEach(function (t) { tot += Math.min(4, (t.mm || []).length) || 1; });
    var sz = Math.max(44, Math.min(108, Math.floor((1840 - n * 70) / tot) - 6));
    return '<div class="sc-band"><div class="sc-bin"><div class="sc-ros n' + n + (hand != null ? ' has' : '') + '">' + v.teams.map(function (t) {
      var lit = hand === t.bz && v.ph !== 'end', who = lit ? v.buzz.who : null, mm = t.mm || [];
      var shown = mm.slice(0, 4), more = mm.length - shown.length;
      return '<div class="rp' + (lit ? ' lit' : '') + (t.o ? ' out' : '') + '" data-bz="' + t.bz + '" style="--tc:' + BZC[t.bz].hex + '"><span class="rm">' + shown.map(function (m) {
        return '<span class="rmm' + (who != null && who === m.n ? ' who' : '') + '">' + mq(m.k, sz + (lit ? 14 : 0), t.o ? 'triste' : lit ? 'joie' : '') + '</span>';
      }).join('') + (more > 0 ? '<b class="rmore">+' + more + '</b>' : '') + '</span><span class="rn">' + esc(who != null ? who : mm.slice(0, 3).map(function (m) { return m.n; }).join(' · ')) + '</span></div>';
    }).join('') + '</div></div></div>';
  }
  function fitScene(el, cv) {
    var w = el.clientWidth, hh = el.clientHeight;
    if (!w || !hh) return;
    var band = el.querySelector('.sc-band'), H = band ? 1250 : 1080;
    scK = Math.min(w / 1920, hh / H);
    cv.style.transform = 'translate(-50%,-50%) translateY(' + (band ? -85 * scK : 0) + 'px) scale(' + scK + ')';
    if (band) {
      band.style.height = Math.round(170 * scK) + 'px'; band.style.bottom = Math.max(0, Math.round((hh - 1250 * scK) / 2)) + 'px';
      var bin = band.firstChild; bin.style.transform = 'translateX(-50%) scale(' + scK + ')';
    }
  }
  // Les textes marqués data-fit rétrécissent jusqu'à tenir dans leur boîte.
  function fitText(cv) {
    cv.querySelectorAll('[data-fit]').forEach(function (e) {
      var px = +e.getAttribute('data-fit'), min = +(e.getAttribute('data-min') || 22);
      e.style.fontSize = px + 'px';
      while (px > min && (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 2)) { px -= 3; e.style.fontSize = px + 'px'; }
    });
  }
  if (hasDom) root.addEventListener('resize', function () {
    var el = document.querySelector('.sl-scr.sc'), cv = el && el.querySelector('.sc-cv');
    if (cv) fitScene(el, cv);
  });

  // Surcouche de l'écran en mode sans admin : l'équipe répond, puis la réponse s'affiche et elle dit si elle avait juste.
  function sjHTML(v) {
    var c = BZC[v.sj.bz], tn = (v.teams.filter(function (t) { return t.bz === v.sj.bz; })[0] || {}).n || c.plur;
    if (v.sj.st === 'say') {
      return '<div class="sl-sj"><div class="sl-sjt" style="--tc:' + c.hex + '">' + esc(tn) + ' répond à voix haute</div><div class="sl-sjs">Appuie sur ton buzzer quand tu as fini</div>' + timerBar(v.sj.t0, v.sj.end) + '</div>';
    }
    var qq = (v.st && v.st.q) ? '<div class="sl-sjq">' + esc(v.st.q) + '</div>' : '';
    return '<div class="sl-sj self">' + qq + '<div class="sl-sjl">Réponse</div><div class="sl-sja">' + esc(v.sj.a) + '</div><div class="sl-sjs" style="--tc:' + c.hex + '"><b>' + esc(tn) + '</b>, tu avais juste ? Appuie sur ton buzzer pour dire oui</div>' + timerBar(v.sj.t0, v.sj.end) + '</div>';
  }

  var lastFx = null, lastSig = null, lastScore = {}, lastLet = null, lastClues = 0, lastSec = null;
  function musAttr(v) { var m = v.mus || {}; return v.num + '|' + (m.m || 'play') + '|' + (m.l == null ? 0.3 : m.l) + '|' + (m.h ? 1 : 0); }
  // La musique ne joue que sur l'écran des joueurs (écran séparé, ou cet appareil en mode solo).
  function musicSync(el) {
    var M = root.SALLE_MUSIC; if (!M) return;
    if (root.SALLE_TEL && root.SALLE_TEL._state && root.SALLE_TEL._state()) return;   // mode télécommande ouvert : c'est lui qui gère la musique
    var on = !!el && (isProj() || isSolo()) && lsGet('music') !== false && !(A().sound && !A().sound()) && rg('vol') > 0;
    var p = el ? (el.getAttribute('data-mus') || '').split('|') : [];
    if (!on || p[1] === 'off') { M.apply({ on: false }); return; }
    M.apply({ on: true, game: +p[0] || 0, mode: p[1], level: +p[2], hot: p[3] === '1', vol: 0.55 * rg('vol') / 100 });
  }
  // Appelé après chaque dessin de l'écran : son de l'événement, animations (seulement ce qui change), minuteries.
  function screenAfter() {
    if (!hasDom) return;
    var el = document.querySelector('.sl-scr');
    musicSync(el);
    if (root.SALLE_FX) { try { root.SALLE_FX.screen(el, BZC); } catch (e) { /* ignoré */ } }
    if (!el) return;
    var cv = el.querySelector('.sc-cv');
    if (cv) { fitScene(el, cv); fitText(cv); }
    var id = el.getAttribute('data-fx'), sig = el.getAttribute('data-sig'), played = false;
    if (id && id !== lastFx) {
      var first = lastFx === null;
      lastFx = id;
      if (!first) { snd(el.getAttribute('data-fxk')); played = true; }
    } else if (lastFx === null) lastFx = id || '';
    // la scène entre en douceur seulement quand la question, la phase ou l'étape change (pas à chaque redessin)
    if (lastSig !== null && sig !== lastSig) {
      var stg = el.querySelector('.sl-stage');
      if (stg) stg.classList.add('sl-in');
      if (!played && /\|(ask|run|bid|q)\|/.test(sig)) snd('next');
    }
    lastSig = sig;
    // les points qui changent
    el.querySelectorAll('.sl-t[data-bz],.sc-s[data-bz]').forEach(function (t) {
      var bz = t.getAttribute('data-bz'), v = t.getAttribute('data-s');
      if (lastScore[bz] != null && lastScore[bz] !== v) t.classList.add('bump');
      lastScore[bz] = v;
    });
    // la lettre qui vient d'apparaître, l'indice qui vient de tomber
    var L = el.querySelectorAll('.sl-letters b');
    if (L.length) {
      var fl = [].map.call(L, function (b) { return b.classList.contains('on') ? 1 : 0; });
      if (lastLet && lastLet.length === fl.length) fl.forEach(function (f, i) { if (f && !lastLet[i]) L[i].classList.add('sl-pop'); });
      lastLet = fl;
    } else lastLet = null;
    var C = el.querySelectorAll('.sl-clues .c:not(.no)');
    if (C.length > lastClues && lastClues > 0) C[C.length - 1].classList.add('sl-pop');
    lastClues = C.length;
  }
  // filet de sécurité : si l'écran de jeu a disparu (changement de page), la musique s'arrête
  if (hasDom) setInterval(function () { if (root.SALLE_MUSIC && root.SALLE_MUSIC.isOn() && !document.querySelector('.sl-scr')) musicSync(null); }, 1200);
  var melDom = false;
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
    var tb = document.querySelector('.sl-scr .sl-timer[data-bar]');
    if (tb) {
      var pp = tb.getAttribute('data-bar').split(','), left = Math.ceil((+pp[1] - t) / 1000);
      if (left <= 5 && left >= 1 && left !== lastSec) snd(left <= 3 ? 'beep2' : 'tick');
      lastSec = left;
    } else lastSec = null;
    document.querySelectorAll('[data-up]').forEach(function (e) {
      var p = e.getAttribute('data-up').split(','), v = Math.max(0, Math.floor((t - +p[0]) / +p[1])), sv = String(v);
      if (e.textContent !== sv) e.textContent = sv;
    });
    document.querySelectorAll('[data-blur]').forEach(function (e) {
      var p = e.getAttribute('data-blur').split(','), el = p[3] !== undefined && p[3] !== '' ? +p[3] : t - +p[0];
      var f = Math.max(0, Math.min(1, 1 - el / +p[1])), v = 'blur(' + (f * +p[2]).toFixed(1) + 'px) saturate(' + (0.5 + 0.5 * (1 - f)).toFixed(2) + ')';
      if (e._bl !== v) { e._bl = v; e.style.filter = v; }
    });
    document.querySelectorAll('[data-tiles]').forEach(function (e) {
      var p = e.getAttribute('data-tiles').split(','), el = p[2] !== undefined && p[2] !== '' ? +p[2] : t - +p[0];
      if (root.SALLE_PIC) root.SALLE_PIC.cover(e, Math.max(0, Math.min(1, el / +p[1])));
    });
    if (root.SALLE_MEL) {
      // On ne pilote la musique d'ici que pour les écrans qui la portent (data-mel). Quand il n'y en a pas (mode télécommande), c'est le jeu lui-même
      // qui la pilote : lui envoyer « stop » 10 fois par seconde coupait Spotify (et hachait les mélodies) juste après le départ.
      var me = document.querySelector('[data-mel]'), mk = me && (isProj() || isSolo()) && !(A().sound && !A().sound()) && rg('vol') > 0 ? me.getAttribute('data-mel') : null;
      if (mk) { melDom = true; root.SALLE_MEL.sync(mk, t, 0.5 * rg('vol') / 100); }
      else if (melDom) { melDom = false; root.SALLE_MEL.sync(null, t, 0); }
    }
    document.querySelectorAll('[data-lit]').forEach(function (e) {
      var p = e.getAttribute('data-lit').split(','), k = Math.max(0, Math.floor((t - +p[0]) / +p[1]));
      Array.prototype.forEach.call(e.children, function (c, i) { c.classList.toggle('on', i < k); });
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
    if (/^rg/.test(a) && rgActions(a, p, el)) { refresh(); return; }
    if (/^pl/.test(a) && a !== 'plus' && plActions(a, p, el)) { refresh(); return; }
    if (/^hs/.test(a)) { if (a === 'hsf') { UI.hf = p[1]; UI.hmore = false; } else if (a === 'hsmore') UI.hmore = !UI.hmore; refresh(); return; }
    if (/^par/.test(a) && parActions(a, p)) { refresh(); return; }
    if (a === 'fam') { UI.fam = p[1]; UI.pick = null; UI.info = null; }
    else if (a === 'space') { if (!S) { UI.space = p[1] === 'fam' ? 'fam' : 'col'; lsSet('salle_space', UI.space); UI.pick = null; UI.info = null; UI.setup = null; } }
    else if (a === 'open') { UI.info = +p[1]; UI.pick = null; }
    else if (a === 'back') { UI.info = null; UI.pick = null; UI.setup = null; UI.parRun = null; UI.par = null; }
    else if (a === 'vote') { var v = lsGet('salle_votes') || {}; v[p[1]] = !v[p[1]]; lsSet('salle_votes', v); }
    else if (a === 'setup') { UI.pick = +p[1]; UI.info = null; UI.setup = defaultSetup(+p[1]); UI.step = 0; UI.anim = 'f'; UI.bzt = {}; }
    else if (a === 'wnext') { var wst = wizSteps(UI.pick); if (wizCheck(UI.pick, wst[UI.step || 0].id)) { if (root.toast) root.toast('Corrige d\'abord ce qui est indiqué en rouge.'); return; } UI.step = (UI.step || 0) + 1; UI.anim = 'f'; }
    else if (a === 'wprev') { UI.step = Math.max(0, (UI.step || 0) - 1); UI.anim = 'b'; }
    else if (a === 'wgo') { UI.anim = (+p[1] < (UI.step || 0)) ? 'b' : 'f'; UI.step = +p[1]; }
    else if (a === 'openscr') { if (A().openScreen) A().openScreen(); return; }
    else if (a === 'gosolo') { if (A().goSolo) A().goSolo(); return; }
    else if (a === 'gohome') { if (A().goHome) A().goHome(); return; }
    else if (a === 'bzt') { UI.bzt = UI.bzt || {}; UI.bzt[+p[1]] = true; }
    else if (a === 'who' && S && S.buzz) { S.buzz.who = p[1]; commit(); return; }
    else if (a === 'dur') { UI.setup.dur = +p[1]; var lsx = lsGet(K('salle_setup')) || {}; lsx.dur = UI.setup.dur; lsSet(K('salle_setup'), lsx); }
    else if (a === 'nb') { UI.setup.nb = +p[1]; UI.bzt = {}; }
    else if (a === 'tcol') { setTeamColor(+p[1], +p[2]); }
    else if (a === 'opt') { UI.setup.opts[p[1]] = el.getAttribute('data-v'); }
    else if (a === 'start') {
      var u = UI.setup, pr = UI.parRun;
      if (!root.__NOWIZ) { var wb = wizFirstBad(+p[1], wizSteps(+p[1]).slice(0, -1)); if (wb) { UI.step = wb.i; UI.anim = 'b'; refresh(); return; } }
      var plan = (!root.__NOWIZ && u.dur) ? applyPlan(+p[1], u) : null;
      var last = lsGet(K('salle_setup')) || { opts: {} }; if (!pr) last.dur = u.dur || 0;
      last.cols = u.teams.map(function (t) { return t.bz; }); last.nb = u.nb; last.roster = (u.roster || []).slice(); last.assign = JSON.parse(JSON.stringify(u.assign || {})); last.opts = last.opts || {}; last.opts[+p[1]] = u.opts; lsSet(K('salle_setup'), last);
      UI.pick = null; UI.info = null; UI.parRun = null;
      unlock();
      startGame(+p[1], { par: !!pr, teams: u.teams.slice(0, u.nb).map(function (t, ix) { return { bz: t.bz, name: (t.name || '').trim() || BZC[t.bz].plur, m: membersOf(u, ix).map(function (x) { return x.nom; }), mm: membersOf(u, ix).map(function (x) { return { id: x.id, n: x.nom, k: pmasc(x) }; }) }; }), opts: u.opts, roster: rosterIds(), est: plan ? { raw: plan.raw, est: plan.est, dur: u.dur, sum: plan.sum } : null });
      if (pr) parBegin(pr);
      return;
    }
    else if (a === 'sj' && S) { autoSj(p[1]); commit(); return; }
    else if (a === 'skipstep' && S && isAuto()) { var stp = (G[S.num].auto.steps || []).filter(function (x) { return x.ph === S.ph; })[0]; if (stp) { S.sj = null; G[S.num].act(S, stp.act); S.aw = null; } commit(); return; }
    else if (a === 'takeover' && S) { S.cfg.anim = 'admin'; S.sj = null; S.aw = null; commit(); return; }
    else if (a === 'resetseen') { seenReset(+p[1]); }
    else if (a === 'ptog') { var rs = UI.setup.roster, k = rs.indexOf(p[1]); if (k >= 0) { rs.splice(k, 1); if (UI.setup.assign) delete UI.setup.assign[p[1]]; } else rs.push(p[1]); }
    else if (a === 'asg') { var as = UI.setup.assign = UI.setup.assign || {}, tk = +p[2]; if (as[p[1]] === tk) delete as[p[1]]; else as[p[1]] = tk; }
    else if (a === 'asgclr') { UI.setup.assign = {}; }
    else if (a === 'rand') {
      var ro = (UI.setup.roster || []).slice(), as2 = UI.setup.assign = {};
      for (var q = ro.length - 1; q > 0; q--) { var z = Math.floor(Math.random() * (q + 1)), tmp = ro[q]; ro[q] = ro[z]; ro[z] = tmp; }
      ro.forEach(function (id, ix) { as2[id] = ix % UI.setup.nb; });
    }
    else if (a === 'pall') { UI.setup.roster = players().map(function (x) { return x.id; }); }
    else if (a === 'pnone') { UI.setup.roster = []; UI.setup.assign = {}; }
    else if (a === 'pcls') { players().forEach(function (x) { if (x.cl === p[1] && UI.setup.roster.indexOf(x.id) < 0) UI.setup.roster.push(x.id); }); }
    else if (a === 'padd') {
      var nm = String(UI.newp || '').trim().slice(0, 30);
      if (nm && players().some(function (x) { return nrm(x.nom) === nrm(nm); })) { if (root.toast) root.toast('Un joueur « ' + nm + ' » existe déjà', 'bad'); return true; }
      if (nm) { var L = players(), id = 'j' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); L.push({ id: id, nom: nm, masc: MQ() ? MQ().auto(id) : '' }); playersSave(L); UI.setup.roster.push(id); UI.newp = ''; }
    }
    else if (a === 'pimp') {
      var L2 = players(), have = {}; L2.forEach(function (x) { have[x.id] = 1; });
      (root.SALLE_APP.eleves() || []).forEach(function (e) { if (!have[e.id]) { L2.push({ id: e.id, nom: e.nom, cl: e.classe || '' }); } });
      playersSave(L2);
    }
    else if (a === 'pdel') { UI.pask = p[1]; }
    else if (a === 'pno') { UI.pask = null; }
    else if (a === 'pdel2') {
      var id2 = p[1]; playersSave(players().filter(function (x) { return x.id !== id2; }));
      delete psC[space() + id2]; try { root.localStorage.removeItem('gdefi_' + K('salle_ps_') + id2); } catch (e) { /* ignoré */ }
      UI.setup.roster = UI.setup.roster.filter(function (x) { return x !== id2; }); UI.pask = null;
    }
    else if (a === 'tel') { if (root.SALLE_TEL) root.SALLE_TEL.open(); return; }
    else if (a === 'classic') { if (A().classic) A().classic(); return; }
    else if (a === 'resume') { UI.info = null; UI.pick = null; if (A().show) A().show(); return; }
    else if (a === 'quit') { if (rg('quit')) UI.ask = 'quit'; else { var inG = !!(S && S.ph !== 'end' && document.querySelector('.rc')); endGame(); if (inG && A().goHome) A().goHome(); return; } }
    else if (a === 'noquit') { UI.ask = null; }
    else if (a === 'sctog') { UI.scOpen = !UI.scOpen; }
    else if (a === 'quit2') { var inG2 = !!(S && S.ph !== 'end'); UI.ask = null; endGame(); if (inG2 && A().goHome) A().goHome(); return; }
    else if (a === 'adj' && S) { var t = teamBz(+p[1]); if (t) { add(t, +p[2]); S.nskip = 1; commit(); } return; }
    else if (a === 'buzz' && S) { unlock(); press(+p[1], 'tap'); return; }
    else if (a === 'rearm' && S) { if (S.ph === 'ans' && G[S.num].unbuzz) G[S.num].unbuzz(S); else S.buzz = null; hub.open(); commit(); return; }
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
      if (i != null && UI.setup) { UI.setup.teams[+i].name = e.target.value.slice(0, 24); wizLive(); }
      var oa = e.target && e.target.getAttribute && e.target.getAttribute('data-oarea');
      if (oa && UI.setup) {
        UI.setup.opts[oa] = e.target.value.slice(0, 6000);
        var og = G[UI.pick], oo = og && (og.opts || []).filter(function (x) { return x.k === oa; })[0], inf = document.getElementById('slAreaInfo');
        if (inf && oo && oo.info) inf.textContent = oo.info(UI.setup.opts);
        wizLive();
      }
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-newp') != null) UI.newp = e.target.value.slice(0, 30);
      var rn = e.target && e.target.getAttribute && e.target.getAttribute('data-rgname');
      if (rn != null) { var arr = (rg('names') || []).slice(); while (arr.length < 5) arr.push(''); arr[+rn] = e.target.value.slice(0, 24); rgSet('names', arr); }
      if (e.target && e.target.getAttribute && e.target.getAttribute('data-rgtxt') != null) UI.rgtxt = e.target.value;
      var pf = e.target && e.target.getAttribute && e.target.getAttribute('data-plf');
      if (pf && UI.pf) UI.pf[pf] = e.target.value.slice(0, pf === 'nom' ? 30 : 20);
      var gi = e.target && e.target.getAttribute && e.target.getAttribute('data-g');
      if (gi != null && S && G[S.num].input) { G[S.num].input(S, gi, e.target.value, e.target); save(); }
    };
  }



  // ---- onglet « Joueurs » : profils, mascottes et statistiques -----------------------------------------------------
  var DJ = { 8: 'Course au podium', 26: 'Jeux éclair', 2: 'Indices qui tombent', 5: 'Mot mystère', 7: 'Estimation', 6: 'Enchères', 15: 'Patate chaude' };
  function gameName(n) { if (n === 'P') return 'Parcours'; if (n === 'B') return 'Plateau'; if (n === 'S') return 'Bilan de séance'; var m = meta(+n); return m ? m.titre : (DJ[n] || 'Jeu ' + n); }
  function fmtWhen(at) { var d = new Date(at); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h '); }
  function ordn(r) { return r === 1 ? '1er' : r + 'e'; }

  // ---- historique et statistiques de toutes les parties (équipes, téléphones, parcours) --------------------------
  var nrm = function (t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  // Enregistre une partie jouée hors du moteur d'équipes (téléphones, parcours). rows : [{ nom, sc, rk, mk }]
  function recordExt(o) {
    if (S && S.test) return;
    var h = lsGet(K('salle_hist')) || [], now = Date.now(), n = o.rows.length;
    h.unshift({ at: now, num: o.num, mode: o.mode, sub: o.sub || null, dur: o.dur || 0, rk: o.rows.map(function (r) { return [r.nom, r.sc]; }), pl: [] });
    lsSet(K('salle_hist'), h.slice(0, 300));
    if (o.bilan) return;   // le bilan de séance reste dans l'historique mais ne change pas les statistiques des joueurs
    var lg = logGet(), reg = players();
    o.rows.forEach(function (r) {
      var rp = reg.filter(function (p) { return nrm(p.nom) === nrm(r.nom); })[0];
      lg.push({ at: now, num: o.num, dur: o.dur || 0, pid: rp ? rp.id : 't:' + nrm(r.nom), nom: r.nom, team: null, rk: r.rk, n: n, sc: r.sc, mode: o.mode, mk: r.mk || null });
    });
    lsSet(K('salle_log'), lg.slice(-3000));
  }
  // Profils enregistrés (pour le choix du profil sur téléphone) + ajout automatique d'un nouveau joueur
  function profilesList() {
    var st = {}; logGet().forEach(function (e) { var o = st[e.pid] = st[e.pid] || { n: 0, win: 0, last: 0 }; o.n++; if (e.at > o.last) o.last = e.at; if (e.rk === 1 && e.n >= 2) o.win++; });
    return players().map(function (p) { var o = st[p.id] || { n: 0, win: 0, last: 0 }; return { id: p.id, nom: p.nom, mk: pmasc(p), n: o.n, win: o.win, last: o.last }; })
      .sort(function (a, b) { return b.last - a.last || b.n - a.n || String(a.nom).localeCompare(String(b.nom), 'fr'); }).slice(0, 300);
  }
  function profileHas(nom) { var k = nrm(nom); return !!k && players().some(function (p) { return nrm(p.nom) === k; }); }
  function profileAdd(nom, mk) {
    nom = String(nom || '').trim(); if (!nom) return null;
    var L = players(), ex = L.filter(function (p) { return nrm(p.nom) === nrm(nom); })[0];
    if (ex) return ex.id;
    var id = 'j' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    L.push({ id: id, nom: nom.slice(0, 30), masc: mk || (MQ() ? MQ().auto(id) : '') }); playersSave(L);
    return id;
  }
  var MODES = { eq: 'Équipes', tel: 'Télécommande', par: 'Parcours' };
  function histHTML() {
    css();
    var f = UI.hf || 'all', H = (lsGet(K('salle_hist')) || []).filter(function (x) { return f === 'all' || (x.mode || 'eq') === f; });
    var L = logGet().filter(function (e) { return f === 'all' || (e.mode || 'eq') === f; });
    var h = '<div class="sl pl"><h2>Historique des jeux</h2><p class="mut" style="margin:0 0 8px">Toutes les parties de la salle de jeux : en équipes avec les buzzers, en mode télécommande, en parcours.</p>';
    h += '<div class="hs-chips">' + [['all', 'Toutes']].concat(Object.keys(MODES).map(function (k) { return [k, MODES[k]]; })).map(function (c) { return '<button type="button" class="hs-chip' + (f === c[0] ? ' on' : '') + '" data-sl="hsf:' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>';
    if (!H.length && !L.length) return h + '<div class="sl-card"><b>Aucune partie pour l\'instant.</b><p class="mut small" style="margin:6px 0 0">Joue une partie : elle apparaîtra ici avec le classement, et les statistiques de chaque joueur se rempliront toutes seules.</p></div></div>';
    var sec = 0; L.forEach(function (e) { sec += e.dur || 0; });
    var pk = {}; L.forEach(function (e) { pk[e.pid] = 1; });
    h += '<div class="pl-tiles"><div><b>' + H.filter(function (x) { return x.num !== 'S'; }).length + '</b><span>Parties</span></div><div><b>' + Object.keys(pk).length + '</b><span>Joueurs</span></div><div><b>' + (sec >= 3600 ? Math.floor(sec / 3600) + ' h ' + String(Math.round(sec % 3600 / 60)).padStart(2, '0') : Math.round(sec / 60) + ' min') + '</b><span>De jeu</span></div></div>';
    // statistiques par joueur
    var by = {};
    L.forEach(function (e) {
      var s0 = by[e.pid] = by[e.pid] || { nom: e.nom, mk: e.mk, n: 0, win: 0, pod: 0, pts: 0, g: {}, at: 0 };
      if (e.at >= s0.at) { s0.at = e.at; s0.nom = e.nom; if (e.mk) s0.mk = e.mk; }
      s0.n++; if (e.rk === 1 && e.n >= 2) s0.win++; if (e.rk && e.rk <= 3 && e.n >= 3) s0.pod++; if (e.sc != null) s0.pts += e.sc;
      s0.g[e.num] = (s0.g[e.num] || 0) + 1;
    });
    var P = Object.keys(by).map(function (k) { by[k].pid = k; return by[k]; }).sort(function (a, b) { return b.win - a.win || b.n - a.n || a.nom.localeCompare(b.nom, 'fr'); });
    if (P.length) {
      h += '<div class="sl-card"><b>Statistiques des joueurs</b><div class="hs-st"><div class="hs-h"><span></span><span>Joueur</span><span>Parties</span><span>Victoires</span><span>Podiums</span><span>Jeu préféré</span></div>' + P.slice(0, 40).map(function (p, i) {
        var rp = pById(p.pid), mk = rp ? pmasc(rp) : p.mk, fav = Object.keys(p.g).sort(function (a, b) { return p.g[b] - p.g[a]; })[0];
        return '<div class="hs-r"><span class="hs-m">' + (mk ? mq(mk, 34) : '<i>' + (i + 1) + '</i>') + '</span><span class="hs-n"><b>' + esc(p.nom) + '</b></span><span>' + p.n + '</span><span>' + p.win + (p.n ? ' <small>(' + Math.round(p.win * 100 / p.n) + ' %)</small>' : '') + '</span><span>' + p.pod + '</span><span class="hs-f">' + esc(gameName(fav)) + '</span></div>';
      }).join('') + '</div></div>';
    }
    // liste des parties
    var shown = UI.hmore ? H : H.slice(0, 15);
    h += '<div class="sl-card"><b>Parties jouées</b>' + shown.map(function (x) {
      var md = x.mode || 'eq', rk = x.rk || [], top = rk.slice(0, 6);
      return '<div class="hs-g"><div class="hs-top"><b>' + esc(gameName(x.num)) + '</b><span class="hs-badge ' + md + '">' + MODES[md] + '</span><span class="mut small">' + esc(fmtWhen(x.at)) + (x.dur ? ' · ' + Math.max(1, Math.round(x.dur / 60)) + ' min' : '') + '</span></div>' +
        (x.sub && x.sub.length ? '<div class="mut small">Manches : ' + x.sub.map(function (n) { return esc(gameName(n)); }).join(' · ') + '</div>' : '') +
        '<div class="hs-rk">' + top.map(function (r, i) { return '<span class="' + (i === 0 ? 'w' : '') + '">' + (i + 1) + '. ' + esc(r[0]) + (r[1] == null ? '' : ' <small>' + r[1] + '</small>') + '</span>'; }).join('') + (rk.length > 6 ? '<span class="mut">+ ' + (rk.length - 6) + '</span>' : '') + '</div></div>';
    }).join('') + (H.length > 15 ? '<div class="sl-bar">' + btn(UI.hmore ? 'Voir moins' : 'Voir les ' + H.length + ' parties', 'hsmore', '') + '</div>' : '') + '</div>';
    return h + '</div>';
  }

  // ---- Parcours (équipes, buzzers ou écran seul) : plusieurs jeux tirés au hasard, les points s'additionnent -----------------------
  // Chaque manche donne des points selon le rang (10, 7, 5, 3, 2, 1) : les jeux n'ont pas tous la même échelle de score.
  var PAR = lsGet('salle_par') || null;
  if (PAR && !idleOk()) { PAR = null; lsSet('salle_par', null); }
  var PAR_PTS = [10, 7, 5, 3, 2, 1];
  function parGames() { return Object.keys(G).filter(function (k) { return k !== 'P' && G[k]; }).map(Number).sort(function (a, b) { return a - b; }); }
  function parCfgGet() {
    var sv = lsGet(K('salle_parcfg')) || {}, all = parGames(), sel = (sv.sel || all).filter(function (n) { return G[n]; });
    return { sel: sel.length ? sel : all, N: [3, 5, 7].indexOf(+sv.N) >= 0 ? +sv.N : 5, dur: [3, 5, 8].indexOf(+sv.dur) >= 0 ? +sv.dur : 5 };
  }
  function parSeq(sel, N) {
    var seq = [], bag = [];
    while (seq.length < N) {
      if (!bag.length) { bag = shuffle(sel.slice()); if (seq.length && bag.length > 1 && bag[0] === seq[seq.length - 1]) bag.push(bag.shift()); }
      seq.push(bag.shift());
    }
    return seq;
  }
  function parPageHTML() {
    var c = UI.par, all = parGames();
    var h = '<div class="sl sl-par"><div class="sl-bar">' + btn('← Tous les jeux', 'back', '') + '</div><h2>Parcours</h2><p class="mut" style="margin:0 0 10px">Des jeux tirés au hasard, l\'un après l\'autre. Chaque manche rapporte des points selon le rang, et un grand classement final désigne le vainqueur du parcours.</p>';
    h += '<div class="sl-card"><b>Les jeux dans le tirage</b><div class="sl-chips">' + all.map(function (n) { return btn(gameName(n), 'parg:' + n, c.sel.indexOf(n) >= 0 ? 'on' : ''); }).join('') + '</div></div>';
    h += '<div class="sl-card"><b>Nombre de manches</b><div class="sl-chips">' + [3, 5, 7].map(function (n) { return btn(n + ' manches', 'parn:' + n, c.N === n ? 'on' : ''); }).join('') + '</div></div>';
    h += '<div class="sl-card"><b>Durée d\'une manche</b><div class="sl-chips">' + [3, 5, 8].map(function (n) { return btn(n + ' min', 'pard:' + n, c.dur === n ? 'on' : ''); }).join('') + '</div><p class="mut small" style="margin:8px 0 0">Le logiciel règle le nombre de questions de chaque jeu pour tenir dans ce temps.</p></div>';
    return h + '<div class="sl-bar">' + btn('Choisir les équipes et lancer ▶', 'pargo', 'pri big') + '</div></div>';
  }
  function parActions(a, p) {
    if (a === 'parhub') { UI.par = parCfgGet(); UI.info = null; UI.pick = null; return true; }
    if (!S && UI.par && /^par[gnd]$/.test(a)) {
      var c = UI.par;
      if (a === 'parg') { var n = +p[1], i = c.sel.indexOf(n); if (i >= 0) { if (c.sel.length > 1) c.sel.splice(i, 1); } else c.sel.push(n); }
      else if (a === 'parn') c.N = +p[1];
      else c.dur = +p[1];
      lsSet(K('salle_parcfg'), c);
      return true;
    }
    if (a === 'pargo' && UI.par) {
      var c2 = UI.par, seq = parSeq(c2.sel, c2.N);
      UI.parRun = { sel: c2.sel.slice(), N: c2.N, dur: c2.dur, seq: seq };
      UI.par = null; UI.pick = seq[0]; UI.info = null; UI.setup = defaultSetup(seq[0]); UI.setup.dur = c2.dur; UI.step = 0; UI.anim = 'f'; UI.bzt = {};
      return true;
    }
    if (a === 'parnext' && S && S.par && S.ph === 'end' && S.num !== 'P') { parNext(); return true; }
    return false;
  }
  // La partie du premier jeu vient de démarrer avec les équipes choisies : on mémorise ce qu'il faut pour les manches suivantes.
  function parBegin(pr) {
    PAR = { sel: pr.sel, N: pr.N, dur: pr.dur, seq: pr.seq, m: 0, tot: {}, rows: [], t0: Date.now(), anim: S.cfg.anim || null,
      teams: S.teams.map(function (t) { return { bz: t.bz, name: t.name, m: (t.m || []).slice(), mm: (t.mm || []).slice() }; }), roster: (S.roster || []).slice() };
    PAR.teams.forEach(function (t) { PAR.tot[t.bz] = 0; });
    PAR.at = Date.now(); lsSet('salle_par', PAR);
    refresh();
  }
  function parLaunch() {
    var num = PAR.seq[PAR.m], d = defaultSetup(num);
    d.nb = PAR.teams.length; d.dur = PAR.dur;
    if (PAR.anim && d.opts.anim != null) d.opts.anim = PAR.anim;
    var plan = applyPlan(num, d);
    startGame(num, { par: true, teams: PAR.teams.map(function (t) { return { bz: t.bz, name: t.name, m: t.m.slice(), mm: t.mm.slice() }; }), opts: d.opts, roster: PAR.roster.slice(), est: plan ? { raw: plan.raw, est: plan.est, dur: d.dur, sum: plan.sum } : null });
  }
  // La manche est finie : points selon le rang, puis écran de classement (ou classement final).
  function parNext() {
    var g = G[S.num], rk = ranking(), gain = {}, rkn = [];
    rk.forEach(function (t, i) { rkn[i] = i > 0 && !g.noScore && (t.sc || 0) === (rk[i - 1].sc || 0) ? rkn[i - 1] : i + 1; });
    rk.forEach(function (t, i) { var pts = PAR_PTS[rkn[i] - 1] || 1; gain[t.bz] = pts; PAR.tot[t.bz] = (PAR.tot[t.bz] || 0) + pts; });
    PAR.rows.push({ num: S.num, gain: gain });
    PAR.m++;
    PAR.at = Date.now(); lsSet('salle_par', PAR);
    var fin = PAR.m >= PAR.N;
    S = { num: 'P', id: 'p' + Date.now().toString(36), ph: fin ? 'end' : 'inter', cfg: {}, par: 1, nskip: 1, space: space(), roster: PAR.roster.slice(), lock: {}, buzz: null, tm: {}, fx: null, start: Date.now(), est: null,
      teams: PAR.teams.map(function (t) { return { bz: t.bz, name: t.name, sc: PAR.tot[t.bz] || 0, out: 0, m: t.m.slice(), mm: t.mm.slice() }; }) };
    if (fin) { S.recd = 1; S.fx = { id: Date.now().toString(36), k: 'win' }; parRecord(); }
    hub.hook(true);
    commit();
  }
  function parRecord() {
    var nowT = Date.now(), dur = Math.round((nowT - PAR.t0) / 1000), rows = PAR.teams.slice().sort(function (a, b) { return (PAR.tot[b.bz] || 0) - (PAR.tot[a.bz] || 0); });
    var h = lsGet(K('salle_hist')) || [];
    h.unshift({ at: nowT, num: 'P', mode: 'par', sub: PAR.seq.slice(), dur: dur, rk: rows.map(function (t) { return [t.name, PAR.tot[t.bz] || 0]; }), pl: [] });
    lsSet(K('salle_hist'), h.slice(0, 300));
    var lg = logGet(), rkn = [];
    rows.forEach(function (t, i) { rkn[i] = i > 0 && (PAR.tot[t.bz] || 0) === (PAR.tot[rows[i - 1].bz] || 0) ? rkn[i - 1] : i + 1; });
    rows.forEach(function (t, i) { (t.mm || []).forEach(function (m) { lg.push({ at: nowT, num: 'P', dur: dur, pid: m.id, nom: m.n, team: t.name, rk: rkn[i], n: rows.length, sc: PAR.tot[t.bz] || 0, mode: 'par' }); }); });
    lsSet(K('salle_log'), lg.slice(-3000));
  }
  function parRows() {
    var last = PAR && PAR.rows.length ? PAR.rows[PAR.rows.length - 1] : { gain: {} };
    return PAR ? PAR.teams.slice().sort(function (a, b) { return (PAR.tot[b.bz] || 0) - (PAR.tot[a.bz] || 0); }).map(function (t) { return { bz: t.bz, n: t.name, tot: PAR.tot[t.bz] || 0, gain: last.gain[t.bz] || 0 }; }) : [];
  }
  register('P', {
    title: 'Parcours', min: 2, max: 5, opts: [],
    init: function () { /* l'état est fabriqué par parNext() */ },
    sub: function (S2) { return S2.ph === 'end' ? 'Classement final' : (PAR ? 'Manche ' + PAR.m + ' / ' + PAR.N + ' terminée' : ''); },
    act: function (S2, a) { if (a === 'next' && S2.ph === 'inter' && PAR) { parLaunch(); return false; } return false; },
    admin: function (S2) {
      var nx = PAR ? gameName(PAR.seq[PAR.m]) : '';
      return { now: '<b>Classement du parcours à l\'écran</b><br>Prochain jeu : ' + esc(nx), main: rc.main('Manche suivante', esc(nx), 'g:next') };
    },
    view: function (S2) { var nx = PAR && PAR.seq[PAR.m]; return { ph: S2.ph, m: PAR ? PAR.m : 0, N: PAR ? PAR.N : 0, next: nx != null ? gameName(nx) : '', last: PAR && PAR.rows.length ? gameName(PAR.rows[PAR.rows.length - 1].num) : '', rows: parRows(), order: parRows().map(function (r) { return r.bz; }) }; },
    screen: function (v) {
      var s = v.st, h;
      if (s.ph === 'end') {
        var cols = ['#ffd23f', '#cfd6e6', '#d9965b'], hs = ['30vh', '22vh', '16vh'], by = {};
        s.rows.forEach(function (r) { by[r.bz] = r; });
        var w0 = s.rows[0], pl0 = /^(Les|Des) /.test(w0.n);
        h = '<div class="sl-ba">Parcours terminé</div><div class="sl-bs">' + esc(w0.n) + (pl0 ? ' remportent' : ' remporte') + ' le parcours avec ' + w0.tot + ' points !</div><div class="sl-podium">';
        [1, 0, 2].forEach(function (i) {
          var r = s.rows[i]; if (!r) return;
          var c = BZC[r.bz];
          h += '<div class="p" style="--tc:' + c.hex + '"><div class="pn" style="color:' + c.hex + '">' + esc(r.n) + '</div><div class="b" style="height:' + hs[i] + ';background:' + cols[i] + ';color:#0b1020">' + (i + 1) + '</div></div>';
        });
        h += '</div>' + s.rows.slice(3).map(function (r, i) { return '<div class="sl-bs">' + (i + 4) + 'ᵉ · ' + esc(r.n) + ' (' + r.tot + ')</div>'; }).join('');
        return h;
      }
      h = '<div class="sl-ba">Classement du parcours</div><div class="sl-bs">Après ' + esc(s.last) + ' · ' + esc(s.rows[0].n) + (/^(Les|Des) /.test(s.rows[0].n) ? ' mènent' : ' mène') + ' avec ' + s.rows[0].tot + ' points</div><div class="sl-res">';
      s.rows.forEach(function (r, i) {
        var c = BZC[r.bz];
        h += '<div class="r' + (i === 0 ? ' win' : '') + '" style="--tc:' + c.hex + ';--ink2:' + c.ink + '"><b>' + (i + 1) + '. ' + esc(r.n) + '</b><span>' + r.tot + ' pts</span><em>+' + r.gain + '</em></div>';
      });
      return h + '</div><div class="sl-bs">Prochain jeu : <b>' + esc(s.next) + '</b></div>';
    },
    rank: function (S2) { return S2.teams.slice().sort(function (a, b) { return (b.sc || 0) - (a.sc || 0); }); }
  });
  function playersHTML() {
    css();
    var f = UI.pf, sel = UI.pl;
    if (f) return playerForm(f);
    if (sel && pById(sel)) return playerProfile(pById(sel));
    UI.pl = null;
    var L = players().map(function (p) { return { p: p, st: statsOf(p.id) }; }).sort(function (a, b) { return b.st.n - a.st.n || a.p.nom.localeCompare(b.p.nom, 'fr'); });
    var h = '<div class="sl pl"><h2>Joueurs</h2><p class="mut" style="margin:0 0 6px">' + (space() === 'col' ? 'Espace collège' : 'Espace famille et amis') + '</p><div class="sl-bar">' + btn('+ Nouveau joueur', 'plnew', 'pri big');
    var ap = space() === 'col' && A().eleves ? A().eleves() : [], known = {}; players().forEach(function (p) { known[p.id] = 1; });
    var nw = ap.filter(function (e) { return !known[e.id]; });
    if (nw.length) h += btn('Importer mes ' + nw.length + ' élèves du Grand Défi', 'pimp', '');
    h += '</div>';
    if (!L.length) return h + '<div class="sl-card"><b>Aucun joueur pour l\'instant.</b><p class="mut small" style="margin:6px 0 0">Crée un joueur, choisis sa mascotte, et ses parties s\'enregistreront toutes seules.</p></div></div>';
    h += '<div class="pl-grid">' + L.map(function (x) {
      var p = x.p, st = x.st;
      return '<button type="button" class="pl-card" data-sl="plopen:' + esc(p.id) + '">' + mq(pmasc(p), 72) + '<b>' + esc(p.nom) + '</b><span class="mut small">' + (p.cl ? esc(p.cl) + ' · ' : '') + (st.n ? st.n + ' partie' + (st.n > 1 ? 's' : '') + ' · ' + st.win + ' victoire' + (st.win > 1 ? 's' : '') : 'Pas encore joué') + '</span></button>';
    }).join('') + '</div></div>';
    return h;
  }
  function mascPicker(cur) {
    var m = MQ(); if (!m) return '';
    return '<div class="pl-mp">' + m.list.map(function (x) { return '<button type="button" data-sl="plm:' + x.id + '" class="' + (cur === x.id ? 'on' : '') + '" aria-label="' + esc(x.nom) + '" style="--mc:' + x.c + '">' + m.svg(x.id, 84) + '<span>' + esc(x.nom) + '</span></button>'; }).join('') + '</div>';
  }
  function playerForm(f) {
    var h = '<div class="sl pl"><div class="sl-bar">' + btn('← Annuler', 'plback', '') + '</div><h2>' + (f.id ? 'Modifier le joueur' : 'Nouveau joueur') + '</h2>';
    h += '<div class="sl-card"><div class="pl-head">' + mq(f.masc, 96) + '<div style="flex:1"><label class="mut small">Prénom</label><input type="text" maxlength="30" data-plf="nom" value="' + esc(f.nom) + '" placeholder="Prénom du joueur" aria-label="Prénom du joueur">' +
      '<label class="mut small" style="margin-top:8px;display:block">Classe ou groupe (facultatif)</label><input type="text" maxlength="20" data-plf="cl" value="' + esc(f.cl) + '" placeholder="Ex. 5e A, famille…" aria-label="Classe ou groupe"></div></div>' +
      '<p style="margin:14px 0 6px"><b>Sa mascotte</b></p>' + mascPicker(f.masc) + '</div>';
    if (UI.pferr) h += '<p class="sl-warn" role="alert"><b>' + esc(UI.pferr) + '</b></p>';
    return h + '<div class="sl-bar">' + btn('Enregistrer', 'plsave', 'pri big') + '</div></div>';
  }
  function playerProfile(p) {
    var st = statsOf(p.id), pct = st.n ? Math.round(st.win * 100 / st.n) : 0, seen = pset(p.id).size;
    var h = '<div class="sl pl"><div class="sl-bar">' + btn('← Tous les joueurs', 'plback', '') + '</div>';
    h += '<div class="sl-card pl-hero"><div class="pl-head">' + mq(pmasc(p), 110) + '<div style="flex:1"><h2 style="margin:0">' + esc(p.nom) + '</h2><p class="mut" style="margin:2px 0 8px">' + (p.cl ? esc(p.cl) : 'Pas de classe ni de groupe') + '</p>' +
      '<div class="sl-bar" style="margin:0">' + btn('Modifier', 'pledit:' + esc(p.id), '') + (UI.pask === 'pl:' + p.id ? btn('Confirmer : supprimer ' + esc(p.nom) + ' et ses statistiques', 'pldel2:' + esc(p.id), 'bad') + btn('Non', 'plno', '') : btn('Supprimer', 'pldel:' + esc(p.id), '')) + '</div></div></div></div>';
    h += '<div class="pl-tiles"><div><b>' + st.n + '</b><span>Parties</span></div><div><b>' + st.win + '</b><span>Victoires</span></div><div><b>' + st.pod + '</b><span>Podiums</span></div><div><b>' + pct + ' %</b><span>de victoires</span></div><div><b>' + (st.sec ? fmtDur(st.sec) : '0 min') + '</b><span>de jeu</span></div></div>';
    var gk = Object.keys(st.games).sort(function (a, b) { return st.games[b].n - st.games[a].n; });
    if (!gk.length) return h + '<div class="sl-card"><b>Pas encore de partie.</b><p class="mut small" style="margin:6px 0 0">Les parties jouées avec ' + esc(p.nom) + ' dans la Salle de jeux s\'afficheront ici, avec la date, le jeu et la place obtenue.</p></div></div>';
    h += '<div class="sl-card"><b>Par jeu</b><div class="pl-tab">' + gk.map(function (k) {
      var g = st.games[k]; return '<div class="r"><span class="g">' + esc(gameName(+k)) + (+k === +gk[0] ? ' <i title="Jeu préféré">★</i>' : '') + '</span><span>' + g.n + ' partie' + (g.n > 1 ? 's' : '') + '</span><span>' + g.win + ' victoire' + (g.win > 1 ? 's' : '') + '</span><span class="mut">' + (g.best ? 'meilleure place : ' + ordn(g.best) : '') + '</span></div>';
    }).join('') + '</div></div>';
    var shown = UI.plall ? st.list : st.list.slice(0, 12);
    h += '<div class="sl-card"><b>Dernières parties</b><div class="pl-tab">' + shown.map(function (e) {
      return '<div class="r"><span class="g">' + esc(gameName(e.num)) + '</span><span>' + esc(fmtWhen(e.at)) + '</span><span>' + (e.rk ? '<b class="pl-rk' + (e.rk === 1 ? ' w' : '') + '">' + ordn(e.rk) + '</b> sur ' + e.n + (e.team ? ' · ' + esc(e.team) : '') : 'a participé') + '</span><span class="mut">' + (e.dur ? fmtDur(e.dur) : '') + '</span></div>';
    }).join('') + '</div>' + (st.list.length > 12 ? '<div class="sl-bar">' + btn(UI.plall ? 'Voir moins' : 'Voir les ' + st.list.length + ' parties', 'plall', '') + '</div>' : '') + '</div>';
    h += '<div class="sl-card"><b>Questions déjà vues</b><p class="mut small" style="margin:6px 0 8px">' + seen.toLocaleString('fr-FR') + ' élément' + (seen > 1 ? 's' : '') + ' déjà vu' + (seen > 1 ? 's' : '') + ' par ' + esc(p.nom) + ' : le logiciel ne les lui repose pas.</p>' +
      (UI.pask === 'plm:' + p.id ? btn('Confirmer : tout remettre à zéro', 'plmem2:' + esc(p.id), 'bad') + btn('Non', 'plno', '') : btn('Remettre sa mémoire à zéro', 'plmem:' + esc(p.id), '')) + '</div>';
    return h + '</div>';
  }
  function plActions(a, p, el) {
    if (a === 'plnew') { UI.pf = { id: null, nom: '', cl: '', masc: MQ() ? MQ().list[Math.floor(Math.random() * MQ().list.length)].id : '' }; UI.pferr = ''; return true; }
    if (a === 'plopen') { UI.pl = p[1]; UI.plall = false; UI.pask = null; return true; }
    if (a === 'plback') { if (UI.pf) { UI.pf = null; UI.pferr = ''; } else { UI.pl = null; UI.pask = null; } return true; }
    if (a === 'pledit') { var q = pById(p[1]); if (q) { UI.pf = { id: q.id, nom: q.nom, cl: q.cl || '', masc: pmasc(q) }; UI.pferr = ''; } return true; }
    if (a === 'plm') { if (UI.pf) UI.pf.masc = p[1]; return true; }
    if (a === 'plsave') {
      var f = UI.pf; if (!f) return true;
      var nm = String(f.nom || '').trim();
      if (!nm) { UI.pferr = 'Écris le prénom du joueur.'; return true; }
      var dup = players().some(function (x) { return x.id !== f.id && norm(x.nom).trim() === norm(nm).trim() && (space() !== 'col' || norm(x.cl || '') === norm(f.cl || '').trim()); });
      if (dup) { UI.pferr = 'Un joueur « ' + nm + ' » existe déjà' + (space() === 'col' ? (f.cl ? ' dans ' + f.cl : '') + '. Ajoute la classe ou un détail pour les distinguer.' : '. Choisis un autre prénom ou ajoute un détail (ex. Paul B).'); return true; }
      var L = players();
      if (f.id) { L.forEach(function (x) { if (x.id === f.id) { x.nom = nm; x.cl = String(f.cl || '').trim(); x.masc = f.masc; } }); UI.pl = f.id; }
      else { var id = 'j' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); L.push({ id: id, nom: nm, cl: String(f.cl || '').trim(), masc: f.masc }); UI.pl = id; }
      playersSave(L); UI.pf = null; UI.pferr = ''; if (root.toast) root.toast('Joueur enregistré', 'good'); return true;
    }
    if (a === 'pldel') { UI.pask = 'pl:' + p[1]; return true; }
    if (a === 'plno') { UI.pask = null; return true; }
    if (a === 'pldel2') {
      var id2 = p[1]; playersSave(players().filter(function (x) { return x.id !== id2; }));
      delete psC[space() + id2]; try { root.localStorage.removeItem('gdefi_' + K('salle_ps_') + id2); } catch (e) { /* ignoré */ }
      lsSet(K('salle_log'), logGet().filter(function (e) { return e.pid !== id2; }));
      UI.pl = null; UI.pask = null; return true;
    }
    if (a === 'plall') { UI.plall = !UI.plall; return true; }
    if (a === 'plmem') { UI.pask = 'plm:' + p[1]; return true; }
    if (a === 'plmem2') { delete psC[space() + p[1]]; try { root.localStorage.removeItem('gdefi_' + K('salle_ps_') + p[1]); } catch (e) { /* ignoré */ } UI.pask = null; return true; }
    return false;
  }

  // ---- page « Réglages » ---------------------------------------------------------------------------------
  function rgChips(key, items, cur) {
    return '<div class="sl-chips">' + items.map(function (it) {
      return '<button type="button" data-sl="rg:' + key + '" data-v="' + esc(it[0]) + '" class="' + (String(cur) === String(it[0]) ? 'on' : '') + '">' + it[1] + '</button>';
    }).join('') + '</div>';
  }
  function rgRow(title, body, help) {
    return '<div class="sl-opt rg"><label>' + title + '</label>' + body + (help ? '<p class="mut small" style="margin:6px 0 0">' + help + '</p>' : '') + '</div>';
  }
  var YN = [['1', 'Oui'], ['0', 'Non']];
  function settingsHTML() {
    css();
    var h = '<div class="sl rgpage"><h2>Réglages</h2>';
    var sonv = lsGet('son') !== false ? '1' : '0', musv = lsGet('music') !== false ? '1' : '0';
    h += '<div class="sl-card"><b class="rgt">Apparence</b>' +
      rgRow('Thème', rgChips('skin', [['auto', 'Auto'], ['ciel', 'Ciel'], ['cielsombre', 'Ciel sombre']], rg('skin'))) +
      rgRow('Taille de l\'interface', rgChips('ts', [[90, '90 %'], [100, '100 %'], [115, '115 %'], [130, '130 %']], rg('ts'))) +
      rgRow('Animations', rgChips('calm', [[0, 'Complètes'], [1, 'Réduites']], rg('calm')), 'Réduites : moins de mouvement à l\'écran, plus confortable pour certains yeux.') + '</div>';
    h += '<div class="sl-card"><b class="rgt">Sons et vibrations</b>' +
      rgRow('Sons', rgChips('son', YN, sonv)) +
      rgRow('Volume', rgChips('vol', [[25, '25 %'], [50, '50 %'], [75, '75 %'], [100, '100 %']], rg('vol'))) +
      rgRow('Musique d\'ambiance', rgChips('music', YN, musv)) +
      rgRow('Petits commentaires à l\'écran', rgChips('notes', YN, lsGet('notes') !== false ? '1' : '0'), 'Une courte phrase de temps en temps : « les Bleus prennent la tête », une égalité, une élimination…') +
      rgRow('Vibration du téléphone', rgChips('vib', [[1, 'Oui'], [0, 'Non']], rg('vib'))) + '</div>';
    if (root.SPOT && root.SPOT.boxHTML) h += root.SPOT.boxHTML();
    h += '<div class="sl-card"><b class="rgt">Buzzers et temps de réponse</b>' +
      rgRow('Blocage après avoir gagné la main', rgChips('cool', [[0, 'Aucun'], [5, '5 s'], [10, '10 s'], [15, '15 s'], [30, '30 s']], rg('cool')), 'Dans le mode essai : le temps avant qu\'une équipe puisse rebuzzer.') +
      rgRow('Temps pour répondre à voix haute', rgChips('say', [[0, 'Selon le jeu'], [5, '5 s'], [10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s']], rg('say')), 'Quand l\'admin joue : le temps laissé à l\'équipe qui a buzzé.') +
      rgRow('Temps pour dire « j\'avais juste »', rgChips('self', [[5, '5 s'], [9, '9 s'], [12, '12 s'], [15, '15 s'], [20, '20 s'], [30, '30 s']], rg('self')), 'Passé ce temps, la réponse est comptée fausse.') +
      rgRow('Durée d\'affichage de la réponse', rgChips('rev', [[0, 'Selon le jeu'], [3, '3 s'], [5, '5 s'], [8, '8 s'], [12, '12 s'], [20, '20 s']], rg('rev'))) +
      rgRow('Vitesse des enchaînements', rgChips('pace', [[0.6, 'Rapide'], [1, 'Normal'], [1.5, 'Lent'], [2, 'Très lent']], rg('pace')), 'Délais entre deux étapes quand la partie avance toute seule.') + '</div>';
    var nm = rg('names') || [];
    h += '<div class="sl-card"><b class="rgt">Valeurs de départ d\'une partie</b>' +
      rgRow('Durée de partie proposée', rgChips('dur', DURS, rg('dur')), 'Le logiciel calcule le nombre de questions pour tenir dans ce temps. Tu peux le changer à chaque partie.') +
      rgRow('Nombre d\'équipes', rgChips('nb', [[2, '2'], [3, '3'], [4, '4'], [5, '5']], rg('nb'))) +
      rgRow('Niveau', rgChips('diff', [['Facile', 'Facile'], ['Moyen', 'Moyen'], ['Difficile', 'Difficile'], ['Progressif', 'Progressif'], ['Mélangé', 'Mélangé']], rg('diff'))) +
      rgRow('Qui anime la partie ?', rgChips('anim', [['admin', 'L\'admin anime'], ['auto', 'L\'admin joue']], rg('anim'))) +
      rgRow('Confirmer avant d\'abandonner une partie', rgChips('quit', YN, rg('quit') ? '1' : '0')) +
      '<div class="sl-opt rg"><label>Noms des équipes</label>' + [0, 1, 2, 3, 4].map(function (i) {
        return '<div class="sl-trow">' + dot(i) + '<input type="text" maxlength="24" data-rgname="' + i + '" placeholder="' + esc(BZC[i].plur) + '" value="' + esc(nm[i] || '') + '" aria-label="Nom de l\'équipe ' + BZC[i].fem + '"></div>';
      }).join('') + '</div></div>';
    h += '<div class="sl-card"><b class="rgt">Données</b><div class="sl-bar">' +
      (UI.ask === 'mem' ? btn('Confirmer : tout remettre à zéro', 'rgmem2', 'bad') + btn('Non', 'rgno', '') : btn('Remettre à zéro la mémoire des questions', 'rgmem', '')) + '</div>' +
      '<p class="mut small" style="margin:0 0 10px">Efface ce que chaque joueur a déjà entendu (espace ' + (space() === 'col' ? 'collège' : 'famille et amis') + '). Les questions pourront revenir.</p>' +
      '<div class="sl-bar">' + btn('Copier mes réglages', 'rgexp', '') + btn('Importer des réglages', 'rgimp', '') + '</div>' +
      (UI.rgtxt != null ? '<textarea data-rgtxt="1" rows="4" style="width:100%" aria-label="Réglages en texte">' + esc(UI.rgtxt) + '</textarea>' : '') +
      (UI.rgmsg ? '<p class="small" role="status" style="margin:6px 0 0">' + esc(UI.rgmsg) + '</p>' : '') +
      '<div class="sl-bar">' + (UI.ask === 'rgreset' ? btn('Confirmer : tout remettre par défaut', 'rgreset2', 'bad') + btn('Non', 'rgno', '') : btn('Remettre tous les réglages par défaut', 'rgreset', '')) + '</div></div>';
    return h + '</div>';
  }
  function rgActions(a, p, el) {
    if (a === 'rg') {
      var k = p[1], v = el.getAttribute('data-v');
      if (k === 'son' || k === 'music' || k === 'notes') { lsSet(k, v === '1'); }
      else rgSet(k, RGNUM[k] ? Number(v) : v);
      if (A().applySkin) A().applySkin();
      return true;
    }
    if (a === 'rgmem') { UI.ask = 'mem'; return true; }
    if (a === 'rgno') { UI.ask = null; return true; }
    if (a === 'rgmem2') {
      UI.ask = null; var pre = 'gdefi_' + K('salle_ps_'), pre2 = 'gdefi_' + K('salle_seen_'), del = [];
      try { for (var i = 0; i < root.localStorage.length; i++) { var kk = root.localStorage.key(i); if (kk.indexOf(pre) === 0 || kk.indexOf(pre2) === 0) del.push(kk); } del.forEach(function (x) { root.localStorage.removeItem(x); }); } catch (e) { /* ignoré */ }
      psC = {}; seenC = {}; UI.rgmsg = 'Mémoire des questions remise à zéro (' + del.length + ' fiche' + (del.length > 1 ? 's' : '') + ').'; return true;
    }
    if (a === 'rgreset') { UI.ask = 'rgreset'; return true; }
    if (a === 'rgreset2') { UI.ask = null; try { root.localStorage.removeItem('gdefi_reglages'); } catch (e) { /* ignoré */ } if (A().applySkin) A().applySkin(); UI.rgmsg = 'Réglages remis par défaut.'; return true; }
    if (a === 'rgexp') { UI.rgtxt = JSON.stringify(lsGet('reglages') || {}, null, 1); UI.rgmsg = 'Copie ce texte pour le garder ou le coller sur un autre appareil.'; return true; }
    if (a === 'rgimp') {
      if (UI.rgtxt == null) { UI.rgtxt = ''; UI.rgmsg = 'Colle ici les réglages copiés, puis appuie de nouveau sur « Importer des réglages ».'; return true; }
      try {
        var o = JSON.parse(UI.rgtxt), r = lsGet('reglages') || {}, n = 0;
        Object.keys(RGD).forEach(function (kx) { if (o[kx] != null && typeof o[kx] === typeof RGD[kx]) { r[kx] = o[kx]; n++; } });
        lsSet('reglages', r); UI.rgmsg = n + ' réglage' + (n > 1 ? 's' : '') + ' importé' + (n > 1 ? 's' : '') + '.'; UI.rgtxt = null; if (A().applySkin) A().applySkin();
      } catch (e) { UI.rgmsg = 'Ce texte n\'est pas valide : colle exactement ce qui a été copié.'; }
      return true;
    }
    return false;
  }

  // Page « Salle de jeux » de l'onglet (téléphone ou ordinateur de l'admin).
  function html() {
    css();
    if (S || !(UI.pick != null && UI.setup)) connHook(false);
    if (S) return adminHTML();
    if (UI.par && !(UI.pick != null && UI.setup)) return parPageHTML();
    if (UI.pick != null && UI.setup) return setupHTML(UI.pick);
    if (UI.info != null) return infoHTML(UI.info);
    return hubHTML();
  }

  // Mode « un seul ordinateur » : l'écran des joueurs à gauche, les commandes à droite.
  function soloHTML() {
    css();
    return '<div class="sl-solo"><div class="sl-scrw">' + screenHTML(view()) + '</div><div class="sl-ctl" id="slCtl">' + adminHTML() + '</div></div>';
  }

  // Réglage commun à tous les jeux : avec un animateur (admin) ou sans (tout le monde joue).
  var ANIM = {
    k: 'anim', lab: 'Qui anime la partie ?', def: 'admin',
    choices: [{ v: 'admin', l: 'L\'admin anime (il voit les réponses)' }, { v: 'auto', l: 'L\'admin joue (il pilote sans voir les réponses)' }],
    help: 'L\'admin joue : il lance et pilote la partie depuis son téléphone sans voir les réponses. La réponse s\'affiche à tout le monde au bon moment, et chaque équipe dit, avec son buzzer, si elle avait juste.'
  };
  function register(num, def) { G[num] = def; def.num = num; }
  // Branche le mode « sans admin » sur un jeu déjà enregistré.
  function autoDef(num, a) { var g = G[num]; if (!g) return; g.auto = a; g.opts = [ANIM].concat(g.opts || []); }
  function running() { return !!S; }

  // Clavier : touches 1 à 5 = buzzers blanc, jaune, vert, bleu, rouge.
  if (hasDom) {
    document.addEventListener('keydown', function (e) {
      if (!S && UI.hooked && UI.setup && !isProj()) { var tg0 = e.target && e.target.tagName; if (tg0 !== 'INPUT' && tg0 !== 'TEXTAREA' && e.key >= '1' && e.key <= '5' && UI.setup.teams.slice(0, UI.setup.nb).some(function (t) { return t.bz === +e.key - 1; })) { UI.bzt = UI.bzt || {}; UI.bzt[+e.key - 1] = true; refresh(); } return; }
      if (!S || isProj()) return;
      var tg = e.target && e.target.tagName;
      if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '5') { press(+e.key - 1, 'key'); }
    });
  }

  var api = {
    bzc: BZC, fams: FAMS, html: html, soloHTML: soloHTML, screenHTML: screenHTML, screenAfter: screenAfter, mount: mount, running: running,
    register: register, autoDef: autoDef, timing: timing, resume: resume, press: press,
    // outils pour les jeux
    u: {
      esc: esc, now: now, rnd: rnd, pick: pick, shuffle: shuffle, norm: norm, btn: btn, dot: dot, rc: rc, mmss: mmss, fx: fx, snd: snd, hub: hub, grab: grab,
      record: recordExt, profiles: profilesList, profileAdd: profileAdd, profileHas: profileHas, alive: alive, teamBz: teamBz, locked: locked, add: add, drawQ: drawQ, distract: distract, defOpts: function (num) { return defaultSetup(num).opts; }, musicOpts: function () { var ok = lsGet('music') !== false && !(A().sound && !A().sound()) && rg('vol') > 0; return { ok: ok, vol: ok ? 0.55 * rg('vol') / 100 : 0 }; }, space: space, capacityQ: capacityQ, drawN: drawN, drawProg: drawProg, isProg: isProg, progCls: progCls, pmul: pmul, progPlan: progPlan, capacityList: capacityList, seenMark: function (id) { if (S) seenMark(S.num, id); }, seenMarkN: function (num, id) { seenMark(num, id); }, seen: function (num, id) { return cnt(num, sid(id)) > 0; }, setRoster: function (fn) { extRoster = fn || null; }, timerBar: timerBar, cd: cd, ls: { get: function (k) { return lsGet(K(k)); }, set: function (k, v) { lsSet(K(k), v); } }, BZC: BZC, MATS: MATS, commit: function () { commit(); },
      remember: remember, ranking: ranking, data: function () { return root.SALLE_DATA || {}; }
    },
    // pour les tests
    // outils de test (carte « Tests » des réglages) : parties sans joueur, hors historique et statistiques
    testList: function () {
      return Object.keys(G).filter(function (k) { return !isNaN(+k); }).sort(function (a, b) { return a - b; }).map(function (k) {
        var m = meta(+k) || {}; return { num: +k, titre: m.titre || ('Jeu ' + k), auto: !!G[k].auto, min: G[k].min || 2, max: G[k].max || 5 };
      });
    },
    testStart: function (num, o) {
      o = o || {}; var g = G[num]; if (!g || !hasDom) return false;
      if (S && !S.test) return false;
      if (S) endGame();
      var u = defaultSetup(num), nb = Math.max(g.min || 2, Math.min(g.max || 5, o.nb || 3));
      u.nb = nb;
      (g.opts || []).forEach(function (op) { if (op.area && !u.opts[op.k]) u.opts[op.k] = [1, 2, 3, 4, 5, 6].map(function (i) { return 'Question ' + i + ' | Réponse ' + i; }).join('\n'); });
      if (u.opts.anim) u.opts.anim = (o.auto && g.auto) ? 'auto' : 'admin';
      unlock(); UI.pick = null; UI.info = null; UI.setup = null; UI.parRun = null; UI.ask = null;
      startGame(num, { test: 1, teams: u.teams.slice(0, nb).map(function (t) { return { bz: t.bz, name: (t.name || '').trim() || BZC[t.bz].plur, m: [], mm: [] }; }), opts: u.opts, roster: [] });
      return true;
    },
    testStop: function () { if (S && S.test) endGame(); },
    testIsTest: function () { return !!(S && S.test); },
    histHTML: histHTML, record: recordExt, settingsHTML: settingsHTML, playersHTML: playersHTML, mascHTML: mq, rg: rg, _state: function () { return S; }, _ui: UI, _games: G
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.SALLE = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
