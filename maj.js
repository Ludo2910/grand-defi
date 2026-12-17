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
