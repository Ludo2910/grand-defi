// Le Grand Défi : buzzers lumineux.
// Onglet « Buzzers » de la télécommande : connexion Bluetooth à la centrale (Web Bluetooth, Chrome sur Android),
// écran de la couleur de l'équipe qui a appuyé, réarmement, mode essai sans matériel.
// L'appli (index.html) fournit quelques fonctions dans window.BZ_APP : view, rerender, fx, teams.
(function (root) {
  'use strict';

  var SVC = '7d1f0001-9a4e-4b6f-8f3a-6c1d5e2b9a01';
  var EVT = '7d1f0002-9a4e-4b6f-8f3a-6c1d5e2b9a01';
  var CMD = '7d1f0003-9a4e-4b6f-8f3a-6c1d5e2b9a01';
  function cool() { try { var r = JSON.parse(localStorage.getItem('gdefi_reglages')); if (r && r.cool != null) return r.cool * 1000; } catch (e) { /* ignoré */ } return 10000; }
  var COOL = 10000; // délai de 10 s après avoir gagné la main (mode essai seulement : la centrale gère le vrai)

  // Ordre des buzzers = ordre dans le programme : 0 blanc, 1 jaune, 2 vert, 3 bleu, 4 rouge
  var BUZ = [
    { name: 'blanc', lab: 'Équipe blanche', hex: '#F4F6FF', ink: '#0B1020' },
    { name: 'jaune', lab: 'Équipe jaune', hex: '#FFD23F', ink: '#0B1020' },
    { name: 'vert', lab: 'Équipe verte', hex: '#3DDC84', ink: '#0B1020' },
    { name: 'bleu', lab: 'Équipe bleue', hex: '#3B82F6', ink: '#FFFFFF' },
    { name: 'rouge', lab: 'Équipe rouge', hex: '#EF4444', ink: '#FFFFFF' }
  ];

  // ---- Lecture des messages de la centrale : "S|l|3|11010" -------------------
  function parseLine(t) {
    var m = /^S\|([olc])\|([0-4-])\|([01]{5})$/.exec(String(t == null ? '' : t).trim());
    if (!m) return null;
    return { st: m[1], w: m[2] === '-' ? -1 : +m[2], on: m[3].split('').map(function (c) { return c === '1'; }) };
  }

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var isHex = function (s) { return /^#[0-9a-fA-F]{6}$/.test(String(s)); };

  // Tout ce qui touche au navigateur est protégé : ce fichier se charge aussi sous Node pour les tests.
  var hasDom = typeof document !== 'undefined';
  var A = function () { return (root && root.BZ_APP) || {}; };

  // ---- Réglages mémorisés ------------------------------------------------------
  var P = { map: [-1, -1, -1, -1, -1], son: true, full: true, scr: true };
  try {
    var saved = JSON.parse(root.localStorage.getItem('gd-bz') || 'null');
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.map) && saved.map.length === 5) P.map = saved.map.map(function (x) { return +x >= 0 ? +x : -1; });
      ['son', 'full', 'scr'].forEach(function (k) { if (typeof saved[k] === 'boolean') P[k] = saved[k]; });
    }
  } catch (e) { /* stockage indisponible : on garde les réglages par défaut */ }
  function savePrefs() { try { root.localStorage.setItem('gd-bz', JSON.stringify(P)); } catch (e) { /* ignoré */ } }

  // ---- État ------------------------------------------------------------------------
  var S = { link: 'off', st: 'o', w: -1, on: [false, false, false, false, false], err: '' };
  var dev = null, cmdC = null, want = false, tries = 0, lock = null, ac = null, active = false, lastSig = '';
  var HK = null; // accroche de la Salle de jeux : { win(i), exclusive } ; exclusive = le jeu gère lui-même l'affichage
  var sim = { cd: [0, 0, 0, 0, 0] };

  var supported = function () { return typeof navigator !== 'undefined' && !!navigator.bluetooth; };

  function teamName(i) {
    var idx = P.map[i], teams = (A().teams && A().teams()) || [];
    return idx >= 0 && teams[idx] ? String(teams[idx]) : '';
  }

  // ---- Réaction à un changement d'état --------------------------------------------
  function apply(p) {
    var before = S.st + S.w;
    S.st = p.st; S.w = p.w; S.on = p.on;
    if (S.st + S.w !== before) {
      if (S.st === 'l' && S.w >= 0) win(S.w);
      else clear();
    }
    draw();
  }

  function win(i) {
    var b = BUZ[i], nm = teamName(i);
    if (HK && HK.win) {
      try { HK.win(i); } catch (e) { /* un jeu qui plante ne doit pas bloquer les buzzers */ }
      if (HK.exclusive) return;
    }
    active = true;
    if (P.son) beep();
    try { if (root.navigator && root.navigator.vibrate) root.navigator.vibrate([120, 60, 120]); } catch (e) { /* ignoré */ }
    showOverlay(i, nm);
    if (P.scr && A().fx) A().fx('buzz', { i: i, hex: b.hex, ink: b.ink, lab: b.lab, nom: nm, son: P.son });
  }

  function clear() {
    hideOverlay();
    if (active && P.scr && A().fx) A().fx('buzzoff', {});
    active = false;
  }

  // ---- Son ---------------------------------------------------------------------------
  function unlockAudio() {
    if (!hasDom) return;
    try {
      ac = ac || new (root.AudioContext || root.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { /* ignoré */ }
  }
  function beep() {
    if (!hasDom) return;
    try {
      unlockAudio();
      if (!ac) return;
      var t = ac.currentTime;
      [[880, 0], [1175, 0.14]].forEach(function (n) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'square'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t + n[1]);
        g.gain.exponentialRampToValueAtTime(0.25, t + n[1] + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.2);
        o.connect(g); g.connect(ac.destination);
        o.start(t + n[1]); o.stop(t + n[1] + 0.22);
      });
    } catch (e) { /* ignoré */ }
  }

  // ---- Plein écran sur le téléphone de l'admin ----------------------------------
  function css() {
    if (!hasDom || document.getElementById('bzCss')) return;
    var s = document.createElement('style');
    s.id = 'bzCss';
    s.textContent =
      '#bzOv,#bzScr{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5vh;text-align:center;padding:24px}' +
      '#bzOv{z-index:9000}#bzScr{z-index:9500;pointer-events:none}' +
      '#bzOv .bzk,#bzScr .bzk{margin:0;font-size:clamp(16px,3vw,28px);font-weight:700;letter-spacing:.14em;text-transform:uppercase;opacity:.75}' +
      '#bzOv .bzbig,#bzScr .bzbig{margin:0;font-size:clamp(44px,15vw,150px);line-height:1;font-weight:800;letter-spacing:-.02em}' +
      '#bzScr .bzbig{font-size:clamp(60px,14vw,220px)}' +
      '#bzOv .bzsub,#bzScr .bzsub{margin:0;font-size:clamp(22px,5vw,56px);font-weight:600}' +
      '#bzOv .bzbtns{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:3vh}' +
      '#bzOv button{min-height:64px;font-size:20px;padding:0 30px;border-radius:14px;border:3px solid currentColor;background:rgba(0,0,0,.2);color:inherit}' +
      '#bzOv button.bzre{background:rgba(0,0,0,.78);color:#fff;border-color:transparent}' +
      '#bzScr{animation:bzin .25s ease-out}@keyframes bzin{from{transform:scale(1.06);opacity:0}to{transform:none;opacity:1}}' +
      '@media(prefers-reduced-motion:reduce){#bzScr{animation:none}}' +
      '.bz h2{margin-bottom:6px}.bz .card{margin-top:14px}' +
      '.bzchip{display:inline-flex;align-items:center;gap:8px;font-weight:600}.bzled{width:12px;height:12px;border-radius:50%;background:var(--mut);flex:none}' +
      '.bzled.on{background:var(--ok)}.bzled.mid{background:var(--acc)}' +
      '.bzstate{font-size:clamp(20px,3vw,28px);font-weight:700;margin:12px 0 4px}' +
      '.bzrow{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:12px 0;border-top:1px solid var(--line)}.bzrow:first-of-type{border-top:0}' +
      '.bzdot{width:28px;height:28px;border-radius:8px;flex:none;border:2px solid var(--line)}' +
      '.bzmid{flex:1 1 130px;display:flex;flex-direction:column}.bzrow select{width:auto;flex:1 1 220px;max-width:none}' +
      '.bzrow button{min-height:40px;padding:0 14px;font-size:14px}' +
      '.bzsw{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.bzsw button[aria-pressed=true]{background:var(--soft);color:var(--acc);border-color:var(--acc)}';
    document.head.appendChild(s);
  }

  function hideOverlay() {
    if (!hasDom) return;
    var o = document.getElementById('bzOv');
    if (o) o.remove();
  }

  function showOverlay(i, nm) {
    if (!hasDom || !P.full) return;
    css(); hideOverlay();
    var b = BUZ[i], d = document.createElement('div');
    d.id = 'bzOv';
    d.setAttribute('role', 'alertdialog');
    d.setAttribute('aria-label', b.lab + ' a la main');
    d.style.background = b.hex; d.style.color = b.ink;
    d.innerHTML = '<p class="bzk">Premier appui</p><h1 class="bzbig"></h1><p class="bzsub"></p>' +
      '<div class="bzbtns"><button class="bzre" type="button" id="bzOvRe">Réarmer</button><button type="button" id="bzOvHide">Masquer</button></div>';
    d.querySelector('.bzbig').textContent = b.lab;
    d.querySelector('.bzsub').textContent = nm;
    d.querySelector('#bzOvRe').onclick = function () { rearm(); };
    d.querySelector('#bzOvHide').onclick = function () { hideOverlay(); };
    document.body.appendChild(d);
  }

  // ---- Écran des élèves : appelé par l'appli quand elle reçoit l'effet « buzz » -----
  var scrT = null;
  function screenFx(f) {
    if (!hasDom) return;
    css();
    var old = document.getElementById('bzScr');
    if (old) old.remove();
    root.clearTimeout(scrT);
    if (!f || f.type !== 'buzz') return;
    var d = document.createElement('div');
    d.id = 'bzScr';
    d.setAttribute('role', 'status');
    d.style.background = isHex(f.hex) ? f.hex : '#FFD23F';
    d.style.color = isHex(f.ink) ? f.ink : '#0B1020';
    d.innerHTML = '<p class="bzk">Premier appui</p><h1 class="bzbig"></h1><p class="bzsub"></p>';
    d.querySelector('.bzbig').textContent = String(f.lab || '').slice(0, 40);
    d.querySelector('.bzsub').textContent = String(f.nom || '').slice(0, 60);
    document.body.appendChild(d);
    if (f.son !== false) beep();
    scrT = root.setTimeout(function () { d.remove(); }, 30000); // sécurité : disparaît seul au bout de 30 s
  }

  // ---- Commandes vers la centrale ---------------------------------------------------
  function send(txt) {
    if (S.link === 'sim') return simCmd(txt);
    if (!cmdC) return Promise.resolve();
    var data = new TextEncoder().encode(txt);
    var p = cmdC.writeValueWithoutResponse ? cmdC.writeValueWithoutResponse(data) : cmdC.writeValue(data);
    return Promise.resolve(p).catch(function () {
      return cmdC.writeValue(data);
    }).catch(function (e) { S.err = 'Ordre non envoyé : ' + (e && e.message || e); draw(); });
  }
  function rearm() { return send('R'); }
  function closeAll() { return send('C'); }
  function lightTest(i) { return send('T' + i); }

  // ---- Mode essai : une fausse centrale dans le navigateur ---------------------------
  function simOn() {
    if (S.link === 'on' || S.link === 'connecting') return;
    S.link = 'sim'; S.err = ''; S.on = [true, true, true, true, true];
    simApply('o', -1);
  }
  function simOff() {
    S.link = 'off'; S.on = [false, false, false, false, false];
    apply({ st: 'o', w: -1, on: S.on });
  }
  function simApply(st, w) { apply({ st: st, w: w, on: [true, true, true, true, true] }); }
  function simPress(i, now) {
    now = now == null ? Date.now() : now;
    if (S.link !== 'sim' || S.st !== 'o' || now < sim.cd[i]) return false;
    sim.cd[i] = now + cool();
    simApply('l', i);
    return true;
  }
  function simCmd(txt) {
    if (txt === 'R') simApply('o', -1);
    else if (txt === 'C') simApply('c', -1);
    else if (txt[0] === 'T') simApply('l', +txt[1]);
    return Promise.resolve();
  }

  // ---- Bluetooth -----------------------------------------------------------------------
  function onVal(dv) {
    var p = parseLine(new TextDecoder().decode(dv));
    if (p) apply(p);
  }
  function getLock() {
    try {
      if (navigator.wakeLock && !lock) {
        navigator.wakeLock.request('screen').then(function (l) { lock = l; l.addEventListener('release', function () { lock = null; }); }).catch(function () { /* ignoré */ });
      }
    } catch (e) { /* ignoré */ }
  }
  function dropLock() { try { if (lock) lock.release(); } catch (e) { /* ignoré */ } lock = null; }

  async function open(d) {
    S.link = 'connecting'; S.err = ''; draw();
    var srv = await d.gatt.connect();
    var svc = await srv.getPrimaryService(SVC);
    var evtC = await svc.getCharacteristic(EVT);
    cmdC = await svc.getCharacteristic(CMD);
    evtC.addEventListener('characteristicvaluechanged', function (e) { onVal(e.target.value); });
    await evtC.startNotifications();
    S.link = 'on'; tries = 0; draw(); getLock();
    try { onVal(await evtC.readValue()); } catch (e) { /* la première notification arrive dans 2 s */ }
  }

  function onDrop() {
    cmdC = null; dropLock();
    S.on = [false, false, false, false, false];
    if (want && dev && tries < 6) {
      tries++; S.link = 'connecting'; S.err = 'Liaison perdue, nouvelle tentative…'; draw();
      root.setTimeout(function () {
        if (!want) return;
        open(dev).catch(function () { onDrop(); });
      }, 800 * tries);
    } else {
      S.link = 'off';
      if (want) S.err = 'Liaison perdue avec la centrale. Touche « Connecter la centrale ».';
      want = false;
      clear();
      draw();
    }
  }

  async function connect() {
    if (!supported()) { S.err = 'Le Bluetooth du navigateur n\'est pas disponible ici. Ouvre l\'appli avec Chrome sur le téléphone Android.'; draw(); return; }
    if (S.link === 'sim') simOff();
    unlockAudio();
    var d;
    try {
      d = await navigator.bluetooth.requestDevice({ filters: [{ services: [SVC] }] });
    } catch (e) {
      if (e && e.name !== 'NotFoundError') S.err = 'Bluetooth : ' + (e.message || e);
      draw(); return;
    }
    if (dev && dev !== d) { try { dev.removeEventListener('gattserverdisconnected', onDrop); } catch (e) { /* ignoré */ } }
    dev = d;
    dev.removeEventListener('gattserverdisconnected', onDrop);
    dev.addEventListener('gattserverdisconnected', onDrop);
    want = true; tries = 0;
    try { await open(dev); }
    catch (e) { S.link = 'off'; S.err = 'Connexion impossible : ' + (e && e.message || e); want = false; draw(); }
  }

  function disconnect() {
    want = false;
    try { if (dev && dev.gatt.connected) dev.gatt.disconnect(); } catch (e) { /* ignoré */ }
    S.link = 'off'; S.err = ''; S.on = [false, false, false, false, false];
    dropLock(); clear(); draw();
  }

  // ---- Affichage de l'onglet ----------------------------------------------------------------
  function sig() { return JSON.stringify([S, P, (A().teams && A().teams()) || []]); }
  function draw() {
    var s = sig();
    if (s === lastSig) return;
    if (A().view && A().view() === 'buzzers' && A().rerender) A().rerender();
  }

  function stateText() {
    if (S.link === 'off') return 'Pas de centrale connectée';
    if (S.link === 'connecting') return 'Connexion à la centrale…';
    if (S.st === 'l' && S.w >= 0) { var n = teamName(S.w); return BUZ[S.w].lab + ' a la main' + (n ? ' : ' + n : ''); }
    if (S.st === 'c') return 'Buzzers fermés : personne ne peut appuyer';
    return 'Buzzers ouverts : en attente d\'un appui';
  }

  function html() {
    css(); lastSig = sig();
    var live = S.link === 'on', sm = S.link === 'sim', can = live || sm;
    var teams = (A().teams && A().teams()) || [];
    var chip = live ? '<span class="bzchip"><i class="bzled on"></i>Centrale connectée</span>'
      : sm ? '<span class="bzchip"><i class="bzled mid"></i>Mode essai (sans buzzers)</span>'
      : S.link === 'connecting' ? '<span class="bzchip"><i class="bzled mid"></i>Connexion…</span>'
      : '<span class="bzchip"><i class="bzled"></i>Non connectée</span>';
    var h = '<div class="bz"><h2>Buzzers</h2>' +
      '<p class="mut">Un buzzer par équipe. Le premier qui appuie prend la main : son voyant reste allumé, les autres se bloquent, et l\'écran prend sa couleur.</p>' +
      '<div class="card"><div class="row" style="justify-content:space-between">' + chip +
      '<div class="row">' +
      (live || S.link === 'connecting' ? '<button data-bz="disconnect">Déconnecter</button>'
        : '<button class="pri" data-bz="connect"' + (sm ? ' disabled' : '') + '>Connecter la centrale</button>') +
      '<button data-bz="sim" aria-pressed="' + sm + '"' + (live ? ' disabled' : '') + '>' + (sm ? 'Quitter le mode essai' : 'Mode essai') + '</button>' +
      '</div></div>' +
      (S.err ? '<p class="small" style="color:var(--bad);margin:10px 0 0" role="alert">' + esc(S.err) + '</p>' : '') +
      (!supported() && !sm ? '<p class="mut small" style="margin:10px 0 0">Le Bluetooth du navigateur n\'est pas disponible ici : utilise Chrome sur le téléphone Android. Le mode essai marche partout.</p>' : '') +
      '</div>' +
      '<div class="card"><div class="bzstate" aria-live="polite">' + esc(stateText()) + '</div>' +
      '<div class="row" style="margin-top:10px"><button class="pri" data-bz="rearm"' + (can ? '' : ' disabled') + '>Réarmer</button>' +
      '<button data-bz="close"' + (can ? '' : ' disabled') + '>Fermer les buzzers</button></div>' +
      '<p class="mut small" style="margin:10px 0 0">Réarmer rouvre les buzzers pour la question suivante. Une équipe qui vient de gagner la main doit attendre 10 secondes avant de pouvoir rappuyer.</p></div>' +
      '<div class="card"><h3>Les 5 buzzers</h3>' +
      BUZ.map(function (b, i) {
        var online = !!S.on[i];
        return '<div class="bzrow"><span class="bzdot" style="background:' + b.hex + '"></span>' +
          '<div class="bzmid"><b>Buzzer ' + b.name + '</b><span class="mut small">' + (can ? (online ? 'En ligne' : 'Hors ligne') : 'Centrale non connectée') + '</span></div>' +
          '<select data-map="' + i + '" aria-label="Équipe de la partie pour le buzzer ' + b.name + '"><option value="-1">Couleur seulement</option>' +
          teams.map(function (t, k) { return '<option value="' + k + '"' + (P.map[i] === k ? ' selected' : '') + '>Équipe ' + (k + 1) + ' : ' + esc(t) + '</option>'; }).join('') +
          '</select>' +
          (sm ? '<button data-bz="press" data-i="' + i + '">Appuyer</button>'
            : '<button data-bz="test" data-i="' + i + '"' + (live ? '' : ' disabled') + '>Allumer</button>') +
          '</div>';
      }).join('') +
      '<p class="mut small" style="margin:10px 0 0">Choisis à quelle équipe de la partie correspond chaque buzzer : son nom s\'affiche alors avec la couleur. « Allumer » vérifie qu\'un buzzer répond.</p></div>' +
      '<div class="card"><h3>Affichage</h3><div class="bzsw">' +
      '<button data-bz="opt" data-k="son" aria-pressed="' + P.son + '">Son à l\'appui</button>' +
      '<button data-bz="opt" data-k="full" aria-pressed="' + P.full + '">Plein écran sur ce téléphone</button>' +
      '<button data-bz="opt" data-k="scr" aria-pressed="' + P.scr + '">Montrer sur l\'écran des élèves</button>' +
      '</div></div></div>';
    return h;
  }

  function mount(rootEl) {
    var el = rootEl && rootEl.querySelector ? rootEl.querySelector('.bz') : null;
    if (!el) return;
    el.onclick = function (e) {
      var b = e.target.closest ? e.target.closest('[data-bz]') : null;
      if (!b || b.disabled) return;
      var k = b.getAttribute('data-bz'), i = +b.getAttribute('data-i');
      if (k === 'connect') connect();
      else if (k === 'disconnect') disconnect();
      else if (k === 'sim') { unlockAudio(); if (S.link === 'sim') simOff(); else simOn(); }
      else if (k === 'rearm') { rearm(); if (root.toast) root.toast('Buzzers réarmés'); }
      else if (k === 'close') closeAll();
      else if (k === 'test') lightTest(i);
      else if (k === 'press') { unlockAudio(); if (!simPress(i)) { if (S.link !== 'sim') S.err = 'Le mode essai n\'est pas activé : active-le plus haut.'; else if (S.st !== 'o') S.err = 'Les buzzers sont fermés : appuie d\'abord sur Réarmer.'; lastSig = ''; draw(); } else { if (S.err) { S.err = ''; lastSig = ''; draw(); } if (root.toast) root.toast('Buzzer ' + (BUZ[i] && BUZ[i].name || '') + ' : appui reçu'); } }
      else if (k === 'opt') { var key = b.getAttribute('data-k'); P[key] = !P[key]; savePrefs(); lastSig = ''; draw(); }
    };
    el.onchange = function (e) {
      var s = e.target;
      if (s && s.getAttribute && s.getAttribute('data-map') != null) {
        P.map[+s.getAttribute('data-map')] = +s.value; savePrefs(); lastSig = ''; draw();
      }
    };
  }

  var api = {
    html: html, mount: mount, screenFx: screenFx,
    parseLine: parseLine, BUZ: BUZ,
    // pour la Salle de jeux
    hook: function (h) { HK = h || null; }, rearm: rearm, closeAll: closeAll, light: lightTest, link: function () { return S.link; },
    // pour les tests
    _state: S, _apply: apply, _sim: { on: simOn, off: simOff, press: simPress }, _prefs: P
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BZ = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
