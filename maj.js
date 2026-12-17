/* Mises à jour automatiques : chaque écran ouvert (PC, téléphone, écran de projection) vérifie version.json ;
   dès qu'une version plus récente existe, une petite fenêtre « Nouvelle mise à jour » décrit les changements,
   puis l'écran se déconnecte (si besoin) et redémarre sur la nouvelle version. */
(function () {
  'use strict';
  var V = +window.GD_VERSION || 0;
  if (!V) return;
  var $ = function (i) { return document.getElementById(i); };
  var lsG = function (k) { try { return JSON.parse(localStorage.getItem('gdefi_' + k)); } catch (e) { return null; } };
  var lsS = function (k, v) { try { localStorage.setItem('gdefi_' + k, JSON.stringify(v)); } catch (e) { /* ignoré */ } };
  // journal d'erreurs : les 30 dernières erreurs de cet appareil (rien à l'écran). Pour le lire : toucher 3 fois le numéro de version.
  var EK = 'gdefi_errlog';
  function errAdd(m) {
    try {
      var a = JSON.parse(localStorage.getItem(EK) || '[]');
      a.push({ t: new Date().toISOString().slice(0, 19).replace('T', ' '), v: V, p: (location.pathname.split('/').pop() || 'index'), m: String(m).slice(0, 300) });
      localStorage.setItem(EK, JSON.stringify(a.slice(-30)));
    } catch (e) { /* ignoré */ }
  }
  window.addEventListener('error', function (e) { if (e && e.message) errAdd(e.message + ' @' + String(e.filename || '').split('/').pop().split('?')[0] + ':' + (e.lineno || '')); });
  window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; errAdd('promesse : ' + ((r && r.message) || r)); });
  window.GD_LOG = errAdd;
  window.GD_ERRS = function () { try { return JSON.parse(localStorage.getItem(EK) || '[]'); } catch (e) { return []; } };
  function errView() {
    if ($('errBox')) return;
    var l = window.GD_ERRS(), b = document.createElement('div'); b.id = 'errBox';
    b.style.cssText = 'position:fixed;inset:0;z-index:9800;background:rgba(8,12,30,.92);color:#fff;font:12px/1.4 monospace;padding:14px;overflow:auto;white-space:pre-wrap';
    b.textContent = 'Journal des erreurs (' + l.length + ')\n\n' + (l.length ? l.map(function (x) { return x.t + ' v' + x.v + ' ' + x.p + ' : ' + x.m; }).join('\n') : 'Aucune erreur enregistrée.');
    var c = document.createElement('button'); c.textContent = 'Fermer'; c.style.cssText = 'display:block;margin:12px 0;padding:10px 18px;font:700 14px sans-serif';
    c.onclick = function () { b.remove(); };
    var v = document.createElement('button'); v.textContent = 'Vider'; v.style.cssText = c.style.cssText;
    v.onclick = function () { try { localStorage.removeItem(EK); } catch (e) { /* ignoré */ } b.remove(); };
    b.insertBefore(v, b.firstChild); b.insertBefore(c, b.firstChild); document.body.appendChild(b);
  }
  (function () {
    var n = 0, t = 0;
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest || !e.target.closest('.vtag')) return;
      var now = Date.now(); n = now - t < 1200 ? n + 1 : 1; t = now;
      if (n >= 3) { n = 0; errView(); }
    }, true);
  })();
  if (/[?&]log=1/.test(location.search)) setTimeout(function () { errView(); }, 800);
  var isIdx = !!$('home');
  var shown = false, cssOn = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // petit numéro de version (écran titre et écran de connexion)
  [].forEach.call(document.querySelectorAll('.vtag'), function (e) { e.textContent = 'v' + V; });

  function style() {
    if (cssOn) return; cssOn = true;
    var s = document.createElement('style');
    s.textContent = '#majBox{position:fixed;inset:0;z-index:9700;background:rgba(8,12,30,.72);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Nunito,Inter,system-ui,sans-serif}' +
      '#majBox .mc{width:100%;max-width:380px;max-height:90vh;overflow:auto;background:var(--surf,#fff);color:var(--ink,#1F3A5F);border-radius:22px;padding:22px 22px 20px;box-shadow:0 12px 40px rgba(0,0,0,.4)}' +
      '#majBox .mt{margin:0;font-size:22px;font-weight:900;line-height:1.15}' +
      '#majBox .mv{margin:4px 0 12px;font-size:14px;font-weight:800;color:var(--mut,#5B7BA3)}' +
      '#majBox ul{list-style:none;margin:0 0 14px;padding:0;display:flex;flex-direction:column;gap:8px}' +
      '#majBox li{position:relative;padding-left:20px;font-size:15px;line-height:1.3;font-weight:700}' +
      '#majBox li::before{content:"";position:absolute;left:2px;top:.45em;width:8px;height:8px;border-radius:50%;background:var(--acc,#2F6FE0)}' +
      '#majBox .mn{margin:0 0 12px;font-size:13px;font-weight:800;color:var(--mut,#5B7BA3)}' +
      '#majBox button{width:100%;min-height:52px;border:0;border-radius:16px;background:var(--acc,#2F6FE0);color:var(--on,#fff);font:inherit;font-size:17px;font-weight:900;cursor:pointer}';
    document.head.appendChild(s);
  }

  function build(j, auto) {
    style();
    var box = document.createElement('div'); box.id = 'majBox';
    var notes = (j.notes || []).slice(0, 8);
    box.innerHTML = '<div class="mc" role="dialog" aria-label="Nouvelle mise à jour"><h2 class="mt">Nouvelle mise à jour</h2><p class="mv">Version ' + esc(j.v) + '</p>' +
      (notes.length ? '<ul>' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      (auto ? '<p class="mn" id="majN"></p><button id="majGo">Redémarrer maintenant</button>' : '<button id="majGo">OK</button>') + '</div>';
    document.body.appendChild(box);
    return box;
  }

  function getJ(cb) {
    try {
      fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(cb, function () { cb(null); });
    } catch (e) { cb(null); }
  }

  // une version plus récente est en ligne : on prévient, puis on redémarre
  function offer(j) {
    var r = lsG('rst');
    if (shown || (r && r.v === j.v && Date.now() - r.t < 300000)) return; // évite de tourner en boucle si le site met du temps à se mettre à jour
    shown = true;
    var box = build(j, true), n = 20, t;
    function go() {
      clearInterval(t);
      lsS('rst', { v: j.v, t: Date.now() }); lsS('vu', j.v);
      var done = false, fin = function () { if (done) return; done = true; location.reload(); };
      try { Promise.resolve(window.GD_BYE ? window.GD_BYE() : null).then(fin, fin); } catch (e) { fin(); }
      setTimeout(fin, 4000);
    }
    function tick() { var e = $('majN'); if (e) e.textContent = 'Redémarrage automatique dans ' + n + ' s'; if (n-- <= 0) go(); }
    tick(); t = setInterval(tick, 1000);
    $('majGo').addEventListener('click', go);
  }

  // pas de redémarrage en pleine partie : on attend le retour au menu (la vérification repasse toutes les minutes)
  function busy() { try { return !!(window.GD_BUSY && window.GD_BUSY()); } catch (e) { return false; } }
  function check() { if (busy() && !shown) return; getJ(function (j) { if (j && +j.v > V && !(busy() && !shown)) offer(j); }); }

  setTimeout(check, 4000);
  setInterval(check, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('focus', check);
  window.addEventListener('online', check);

  // première ouverture d'une nouvelle version : on montre ce qu'elle apporte, une seule fois (après la connexion)
  if (isIdx && lsG('vu') !== V) {
    var tries = 0, w = setInterval(function () {
      var lg = $('login');
      if (++tries > 400) return clearInterval(w);
      if (lg && !lg.hidden) return;
      clearInterval(w);
      getJ(function (j) {
        lsS('vu', V);
        if (j && +j.v === V && j.notes && j.notes.length && !shown) {
          shown = true;
          var box = build(j, false);
          $('majGo').addEventListener('click', function () { box.remove(); shown = false; });
        }
      });
    }, 1500);
  }
})();
