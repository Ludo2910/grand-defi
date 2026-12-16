/* Fin de partie « photo-finish » : les mascottes 3D courent sur la route et s'arrêtent à une distance
   proportionnelle à leur score ; la meilleure franchit la ligne au ralenti, flash, confettis, titre, classement.
   Utilisé par le mode Collège (index.html) et par la Salle de jeux (salle-jeux*.js, salle-scenes.js).
   API : FIN.html(entrées, options) -> HTML ; entrées = [{n, col, m (id mascotte), s (points ou null), tx (texte fixe)}]
   déjà classées du meilleur au dernier. options : key (identifiant de la scène), title, sub, label.
   Tout est animé en CSS (retardé), la scène reprend là où elle en était si l'écran est redessiné. */
(function (w) {
  'use strict';
  var T0 = 0.6, RUN = 3.4, TF = T0 + RUN;   // départ, durée de la course, instant du photo-finish
  var MAXL = 5;                               // couloirs sur la route (les suivants sont dans le classement)
  var t0 = {};                                // clé -> instant où la scène est apparue
  var last = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rk(i) { return (i + 1) + (i ? 'e' : 'er'); }

  var CSS = [
    '@property --pfn{syntax:"<integer>";inherits:false;initial-value:0}',
    '.pf{--n:3;--ms:min(calc(52cqh / var(--n) * 1.45),24cqh);position:relative;width:100%;height:100%;min-height:0;container-type:size;overflow:hidden;background:#17332c;color:#EAF2FF;font-family:Nunito,system-ui,sans-serif;text-align:center}',
    '.pf>*{position:absolute}',
    '.pf-top{left:0;right:0;top:2.2cqh;display:flex;flex-direction:column;align-items:center;gap:.6cqh;z-index:6}',
    '.pf-lab{font-weight:900;font-size:max(12px,2.6cqh);letter-spacing:.24em;text-transform:uppercase;color:#b9d3c8}',
    '.pf-ttl{font-family:Lilita,Nunito,sans-serif;font-size:max(22px,8.6cqh);line-height:1.05;color:#ffd23f;text-shadow:0 .5cqh 0 rgba(0,0,0,.4);opacity:0;animation:pfpop .7s cubic-bezier(.2,1.4,.4,1) both;max-width:94cqw}',
    '.pf-road{left:0;right:0;top:24cqh;height:52cqh;background:#2a3550}',
    '.pf-road i{position:absolute;left:0;right:0;display:block}',
    '.pf-ed{height:.9cqh;background:#e9e4d3;opacity:.85}',
    '.pf-ln{height:0;border-top:.5cqh dashed rgba(255,255,255,.26)}',
    '.pf-road .pf-st{left:10cqw;top:0;bottom:0;right:auto!important;width:.8cqw;background:#fff;opacity:.9}',
    '.pf-road .pf-fn{left:80cqw;top:0;bottom:0;right:auto!important;width:3cqw;background:conic-gradient(#fff 25%,#111 0 50%,#fff 0 75%,#111 0) 0 0/calc(3cqw / 2) calc(3cqw / 2)}',
    '.pf-tg{top:77cqh;font-weight:900;font-size:max(10px,2.3cqh);letter-spacing:.16em;color:#d8e8e0;transform:translateX(-50%);white-space:nowrap}',
    '.pf-m{z-index:3;width:var(--ms);height:var(--ms);left:calc(10cqw - var(--ms) / 2);top:calc(24cqh + (var(--i) + 1) * 52cqh / var(--n) - var(--ms) * .93);--x:calc(70cqw * var(--f));animation:pfrun 3.4s both}',
    '.pf-b{position:absolute;inset:0;animation:pfbob .38s ease-in-out 9 both}',
    '.pf-b canvas.m3{width:var(--ms)!important;height:var(--ms)!important}',
    '.pf-g{position:absolute;left:50%;top:-1.2cqh;transform:translate(-50%,-100%);z-index:2;display:flex;align-items:center;gap:.5em;padding:.3cqh 1.1cqw;border-radius:99px;background:var(--c);color:#10192e;font-weight:900;font-size:max(11px,3cqh);white-space:nowrap}',
    '.pf-g b.pf-n{}'+'.pf-g b{font-family:Lilita,Nunito,sans-serif;font-weight:400;font-size:1.15em;color:#10192e}',
    '.pf-g b.pf-n::after{--pfn:var(--t,0);counter-reset:pfn var(--pfn);content:counter(pfn);animation:pfcount 3.4s cubic-bezier(.3,.1,.2,1) both;animation-delay:var(--d0)}',
    '.pf-cr{font-size:1.2em;opacity:0;animation:pfpop .5s cubic-bezier(.2,1.4,.4,1) both;animation-delay:var(--dw);z-index:3}',
    '.pf-rank{left:0;right:0;top:84cqh;display:flex;flex-wrap:wrap;justify-content:center;gap:.8cqh 1cqw;padding:0 3cqw;z-index:6}',
    '.pf-ch{display:flex;align-items:center;gap:.5em;padding:.5cqh 1.4cqw;border-radius:99px;background:rgba(255,255,255,.1);font-weight:900;font-size:max(11px,3.1cqh);opacity:0;animation:pfup .5s both}',
    '.pf-ch::before{content:"";flex:none;width:1.1em;height:1.1em;border-radius:50%;background:var(--c)}'+'.pf-ch i{font-style:normal;color:#aab9c9;font-size:.85em}.pf-ch b{color:#ffd23f}',
    '.pf-sub{left:0;right:0;bottom:1.6cqh;font-weight:700;font-size:max(11px,2.6cqh);color:#c3d6cd;opacity:0;animation:pfup .6s both;z-index:6;padding:0 3cqw}',
    '.pf-sub b{color:#fff}',
    '.pf-fl{inset:0;z-index:7;pointer-events:none;opacity:0;background:radial-gradient(circle at 80cqw 50cqh,#fff 0,rgba(255,255,255,.55) 22cqw,rgba(255,255,255,0) 60cqw);animation:pffl .9s ease-out both}',
    '.pf-cf{inset:0;z-index:5;pointer-events:none;overflow:hidden}',
    '.pf-cf s{position:absolute;top:-4cqh;width:1.1cqw;height:2.2cqw;border-radius:2px;opacity:0;animation:pffall 3.2s linear both}',
    '@keyframes pfrun{0%{translate:0 0;animation-timing-function:cubic-bezier(.45,0,.7,1)}55%{translate:calc(var(--x) * .72) 0;animation-timing-function:cubic-bezier(.15,.55,.35,1)}100%{translate:var(--x) 0}}',
    '@keyframes pfbob{0%,100%{translate:0 0}50%{translate:0 -1.6cqh}}',
    '@keyframes pfcount{from{--pfn:0}}',
    '@keyframes pfpop{0%{opacity:0;transform:translateX(var(--tx,0)) scale(.4)}100%{opacity:1;transform:translateX(var(--tx,0)) scale(1)}}',
    '@keyframes pfup{from{opacity:0;transform:translateY(2cqh)}to{opacity:1;transform:none}}',
    '@keyframes pffl{0%{opacity:0}12%{opacity:.95}100%{opacity:0}}',
    '@keyframes pffall{0%{opacity:0;transform:translateY(0) rotate(0)}2%{opacity:1}100%{opacity:1;transform:translateY(112cqh) rotate(540deg)}}',
    '.rm .pf *,.rm .pf{animation-duration:.01s!important;animation-delay:0s!important}'
  ].join('\n');
  function css() {
    if (document.getElementById('fin-css')) return;
    var s = document.createElement('style'); s.id = 'fin-css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s);
  }

  // temps écoulé depuis l'apparition de la scène (permet de reprendre après un nouveau rendu)
  var seen = {};
  function elapsed(key, gap) {
    var n = performance.now() / 1000;
    if (!(key in t0) || (gap && n - (seen[key] || 0) > gap)) t0[key] = n;
    seen[key] = n;
    last = key;
    return n - t0[key];
  }

  function html(list, o) {
    o = o || {}; css();
    list = (list || []).filter(Boolean);
    var key = o.key || 'fin', el = elapsed(key, o.gap), n = list.length;
    if (!n) return '';
    var nl = Math.min(MAXL, n), vals = list.map(function (p) { return p.s == null ? null : +p.s; });
    var max = Math.max.apply(null, vals.map(function (v) { return v == null ? -1 : v; }));
    var hasS = max > 0, i;
    var d = function (x) { return (x - el).toFixed(2) + 's'; };      // retard recalé sur le temps écoulé
    var h = '<div class="pf" data-pf="' + esc(key) + '" style="--n:' + nl + '">';
    h += '<div class="pf-top">' + (o.label === false ? '' : '<span class="pf-lab">' + esc(o.label || 'Fin de la partie') + '</span>') +
      (o.title ? '<span class="pf-ttl" style="animation-delay:' + d(TF + 0.15) + '">' + esc(o.title) + '</span>' : '') + '</div>';
    h += '<div class="pf-road"><i class="pf-ed" style="top:0"></i><i class="pf-ed" style="bottom:0"></i>';
    for (i = 1; i < nl; i++) h += '<i class="pf-ln" style="top:' + (100 * i / nl).toFixed(2) + '%"></i>';
    h += '<i class="pf-st"></i><i class="pf-fn"></i></div>';
    h += '<span class="pf-tg" style="left:10.4cqw">DÉPART</span><span class="pf-tg" style="left:81.5cqw">ARRIVÉE</span>';
    var lastI = n - 1, tied = hasS ? vals.filter(function (v) { return v === max; }).length : 1;
    for (i = 0; i < nl; i++) {
      var p = list[i], f = hasS ? (vals[i] == null ? .12 : Math.max(.12, vals[i] / max)) : Math.max(.3, 1 - i * .13);
      var top = (hasS ? vals[i] === max : i === 0), done = el >= TF + 0.05;
      var mood = done ? (top ? 'joie' : (i === lastI && n > 1 && hasS && vals[i] < max ? 'triste' : '')) : '';
      var cv = (w.SALLE_MASC && p.m) ? SALLE_MASC.svg(p.m, 260, mood) : '';
      if (cv && !done) cv = cv.replace('<canvas ', '<canvas data-yaw=".85" ');
      var lab = p.tx ? '<b>' + esc(p.tx) + '</b>' : '';
      if (hasS && p.s != null) lab = '<b class="pf-n" style="--d0:' + d(T0) + ';--t:' + Math.round(p.s) + '"></b>';
      h += '<div class="pf-m' + (done ? ' pf-done' : '') + '" data-mood-win="' + (top ? 1 : 0) + '" data-rank="' + i + '" style="--i:' + i + ';--f:' + f.toFixed(3) + ';animation-delay:' + d(T0) + ';animation-duration:' + RUN + 's">' +
        '<div class="pf-b" style="animation-delay:' + d(T0) + '">' + cv + '</div>' +
        '<div class="pf-g" style="--c:' + esc(p.col || '#fff') + '">' + esc(p.n) + (lab ? ' ' + lab : '') + (top && tied === 1 ? '<span class="pf-cr" style="--dw:' + d(TF + 0.1) + '">👑</span>' : '') + '</div></div>';
    }
    h += '<div class="pf-fl" style="animation-delay:' + d(TF) + '"></div>';
    h += '<div class="pf-cf">';
    var cc = ['#ffd23f', '#ff6b6b', '#5aa0ff', '#45c26a', '#fff', '#ff9f43'];
    for (i = 0; i < 44; i++) h += '<s style="left:' + ((i * 53 + 7) % 98) + 'cqw;background:' + cc[i % cc.length] + ';animation-delay:' + d(TF + 0.1 + (i % 11) * 0.12) + ';animation-duration:' + (2.6 + (i % 5) * 0.35).toFixed(2) + 's"></s>';
    h += '</div>';
    h += '<div class="pf-rank">' + list.map(function (p, j) {
      return '<span class="pf-ch" style="--c:' + esc(p.col || '#fff') + ';animation-delay:' + d(TF + 0.8 + j * 0.12) + '"><i>' + rk(j) + '</i>' + esc(p.n) + (hasS && p.s != null ? ' <b>' + Math.round(p.s) + '</b>' : (p.tx ? ' <b>' + esc(p.tx) + '</b>' : '')) + '</span>';
    }).join('') + '</div>';
    if (o.sub) h += '<div class="pf-sub" style="animation-delay:' + d(TF + 1.6) + '">' + o.sub + '</div>';
    return h + '</div>';
  }

  // humeurs : au photo-finish, les gagnants sautent de joie, le dernier est triste ; ils cessent de regarder à droite
  function arm(root) {
    var el = root.getAttribute('data-pf'); if (!el) return;
    var e = elapsed(el), left = Math.max(0, TF + 0.05 - e);
    if (root.__armed) return; root.__armed = 1;
    var items = root.querySelectorAll('.pf-m'), n = items.length;
    var go = function () {
      for (var i = 0; i < items.length; i++) {
        var c = items[i].querySelector('canvas.m3'); if (!c) continue;
        c.removeAttribute('data-yaw');
        var win = items[i].getAttribute('data-mood-win') === '1', lastOne = i === n - 1 && n > 1;
        if (win) c.setAttribute('data-mood', 'joie'); else if (lastOne && root.querySelectorAll('[data-mood-win="1"]').length < n) c.setAttribute('data-mood', 'triste');
      }
    };
    if (left <= 0) go(); else setTimeout(go, left * 1000);
  }
  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.matches && node.matches('.pf[data-pf]')) arm(node);
    else if (node.querySelectorAll) { var l = node.querySelectorAll('.pf[data-pf]'); for (var i = 0; i < l.length; i++) arm(l[i]); }
  }
  if (typeof MutationObserver !== 'undefined') new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) scan(ms[i].addedNodes[j]);
  }).observe(document.documentElement, { childList: true, subtree: true });

  w.FIN = { html: html, TF: TF, T0: T0, RUN: RUN, reset: function (k) { delete t0[k]; } };
})(window);
