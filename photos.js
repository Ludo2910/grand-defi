// Photos en direct pour « Image qui se dévoile » : l'application demande à Wikipédia (images libres de Wikimedia Commons)
// la photo principale de chaque sujet, garde en mémoire celles qui conviennent et ne propose que celles-là.
// Sans connexion ou tant que la mémoire est vide, le jeu utilise les images locales.
(function (root) {
  'use strict';
  var KEY = 'gd_photos_v1', API = 'https://fr.wikipedia.org/w/api.php', MAXAGE = 45 * 864e5;
  var BADTOK = {}; 'map maps carte cartes logo logos diagram diagramme schema schéma locator flag drapeau blason symbol icon distribution silhouette skeleton squelette cladogram phylogeny taxobox signature stamp timbre range location localisation emplacement plan svg chart graph graphique'.split(' ').forEach(function (k) { BADTOK[k] = 1; });
  var subj = {}, order = [], st = { u: {}, b: {}, ts: Date.now() }, started = false, ready = 0;

  (root.SALLE_PHOTO_DATA || '').split('\n').forEach(function (l) {
    var a = l.split('|'); if (!a[0]) return;
    subj[a[0]] = { t: a[0], r: a[1] || a[0], h: a[2] || 'objet' }; order.push(a[0]);
  });
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && raw.u && Date.now() - (raw.ts || 0) < MAXAGE) st = raw;
  } catch (e) { }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }

  function goodUrl(src, w, h) {
    if (!src || !/^https:\/\/upload\.wikimedia\.org\//.test(src) || /\.svg/i.test(src)) return false;
    if (w && h && (w / h > 2.2 || h / w > 2.2)) return false;
    var file = decodeURIComponent(src.split('/').pop() || ''), toks = file.toLowerCase().split(/[^a-zà-ÿ]+/);
    for (var i = 0; i < toks.length; i++) if (BADTOK[toks[i]]) return false;
    return true;
  }
  function chain(map, t) { var n = 0; while (map[t] && n++ < 5) t = map[t]; return t; }
  function resolve(titles) {
    var url = API + '?action=query&format=json&redirects=1&prop=pageimages%7Cpageprops&piprop=thumbnail&pithumbsize=720&ppprop=disambiguation&origin=*&titles=' + encodeURIComponent(titles.join('|'));
    return fetch(url).then(function (r) { return r.json(); }).then(function (d) {
      var q = d && d.query; if (!q || !q.pages) return false;
      var norm = {}, red = {}, byTitle = {};
      (q.normalized || []).forEach(function (x) { norm[x.from] = x.to; });
      (q.redirects || []).forEach(function (x) { red[x.from] = x.to; });
      Object.keys(q.pages).forEach(function (k) { byTitle[q.pages[k].title] = q.pages[k]; });
      titles.forEach(function (t) {
        var p = byTitle[chain(red, chain(norm, t))], th = p && p.thumbnail;
        if (p && !p.missing && th && !(p.pageprops && 'disambiguation' in p.pageprops) && goodUrl(th.source, th.width, th.height)) st.u[t] = th.source; else st.b[t] = 1;
      });
      return true;
    });
  }
  function warm() {
    if (started || !root.fetch || (typeof navigator !== 'undefined' && navigator.onLine === false)) return; started = true;
    var todo = order.filter(function (t) { return !st.u[t] && !st.b[t]; }), fails = 0;
    (function next() {
      if (!todo.length || fails > 2) { save(); return; }
      var b = todo.splice(0, 40);
      resolve(b).then(function (ok) { if (!ok) fails++; save(); setTimeout(next, 300); }, function () { fails++; save(); setTimeout(next, 1500); });
    })();
  }
  if (typeof document !== 'undefined') setTimeout(warm, 2500);

  var PH = root.SALLE_PHOTO = {
    url: function (t) { return st.u[t] || null; },
    // sujets dont la photo est connue et jugée correcte
    pool: function () {
      var out = [], i, t, s;
      for (i = 0; i < order.length; i++) { t = order[i]; if (st.u[t]) { s = subj[t]; out.push({ id: 'wp:' + t, e: 'wp:' + t, r: s.r, h: s.h, ok: s.r !== t ? [t] : [] }); } }
      return out;
    },
    preload: function (items) { (items || []).forEach(function (x) { var u = x && x.e && x.e.indexOf('wp:') === 0 ? st.u[x.e.slice(3)] : null; if (u) { var im = new Image(); im.src = u; } }); },
    warm: warm,
    stats: function () { return { sujets: order.length, ok: Object.keys(st.u).length, ecartes: Object.keys(st.b).length }; }
  };
})(typeof window !== 'undefined' ? window : this);
