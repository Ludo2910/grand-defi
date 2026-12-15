// Effets communs de la Salle de jeux : roue des catégories avant chaque manche, classement animé entre deux manches
// (course / escalade / circuit), et animations de points sur toutes les cartes de score (+N, couronne, confettis, mascottes).
(function (root) {
  'use strict';
  var WHEEL_T = 4200, WHEEL_MS = WHEEL_T + 2150, IL_MS = 5400;
  var TH = {
    2: ['Animaux', 'Pays et villes', 'Sciences et nature', 'Culture et loisirs', 'Objets et nourriture', 'Sport'],
    5: ['Animaux', 'Nourriture', 'Métiers et maison', 'Sport', 'Nature', 'Géographie', 'Sciences et corps', 'Culture et loisirs', 'Langues'],
    7: ['Histoire et dates', 'Animaux', 'Corps humain', 'Géographie et monuments', 'Sciences et technique', 'Culture générale'],
    6: ['Animaux', 'Nourriture', 'Nature et géographie', 'Culture et loisirs', 'Sport', 'Maison et école', 'Sciences et divers'],
    3: ['Animaux', 'Nourriture', 'Sciences et technique', 'Géographie et monuments', 'Musique', 'Nature', 'Objets et nourriture', 'Sport']
  };
  var IMGC = { animal: 'Animaux', aliment: 'Nourriture', espace: 'Sciences et technique', monument: 'Géographie et monuments', musique: 'Musique', nature: 'Nature', objet: 'Objets et nourriture', sport: 'Sport', transport: 'Sciences et technique' };
  var itemKey = function (S) { return S.items && S.i != null ? 'i' + S.i : null; };
  var CFG = {
    2: { key: itemKey, cat: function (S) { var it = S.items[S.i]; return it && it._th; }, list: TH[2] },
    3: { key: itemKey, cat: function (S) { var it = S.items[S.i]; return it && IMGC[it.h]; }, list: TH[3] },
    4: { key: itemKey },
    5: { key: function (S) { return S.words && S.i != null ? 'i' + S.i : null; }, cat: function (S) { var w = S.words[S.i]; return w && w._th; }, list: TH[5] },
    6: { key: itemKey, cat: function (S) { var it = S.items[S.i]; return it && it._th; }, list: TH[6] },
    7: { key: itemKey, cat: function (S) { var it = S.items[S.i]; return it && it._th; }, list: TH[7] },
    8: { key: function (S) { return S.qtot != null ? 'q' + S.qtot : null; }, cat: function (S) { return S.q && S.q.mat; } },
    26: { key: function (S) { return S.q ? 'q' + S.q.q : null; }, cat: function (S) { return S.q && S.q.mat; } },
    27: { key: itemKey }
  };
  function shift(tm, dt) { if (!tm) return; Object.keys(tm).forEach(function (k) { if (typeof tm[k] === 'number' && tm[k] > 1e12) tm[k] += dt; }); }
  function changed(a, b) { return Object.keys(b).some(function (k) { return (a[k] || 0) !== b[k]; }); }

  // ---- côté moteur : une nouvelle manche démarre (le chrono est figé pendant le classement et la roue) ----
  function onCommit(S, g, BZC, screenOk) {
    var c = CFG[S.num];
    if (!c || S.test || S.ph === 'end' || S.ph === 'setup' || !screenOk) return;
    var k = c.key(S);
    if (k == null || k === S.wk) return;
    var first = S.wk === undefined, now = Date.now(), hold = 0, sc = {};
    S.wk = k;
    S.teams.forEach(function (t) { sc[t.bz] = t.sc || 0; });
    var prev = S.lastSc || {};
    S.lastSc = sc;
    if (!first && changed(prev, sc)) { S.il = { id: k, t0: now, dur: IL_MS, from: prev }; hold += IL_MS; } else S.il = null;
    var cat = c.cat && c.cat(S);
    if (cat && root.ROUE && root.ROUE.subjects[cat]) { S.wh = { id: k, cat: cat, list: c.list || [], t0: now + hold, dur: WHEEL_MS }; hold += WHEEL_MS; } else S.wh = null;
    if (hold) { shift(S.tm, hold); S.hold = now + hold; }
  }

  // ---- côté écran ----
  var seen = {}, seed = {}, last = {}, game = null, crown = null, lead = null, moodUn = {}, moodSet = {}, box = null, loop = 0, cur = null, B = null;
  function css() {
    if (document.getElementById('slfx-css')) return;
    var st = document.createElement('style'); st.id = 'slfx-css';
    st.textContent = '#slfx{position:fixed;inset:0;pointer-events:none;z-index:70;overflow:hidden}' +
      '#slfx .pl{position:fixed;font-weight:900;white-space:nowrap;transform:translate(-50%,0);-webkit-text-stroke:7px rgba(10,16,40,.78);paint-order:stroke fill;text-shadow:0 4px 10px rgba(10,16,40,.4);animation:slfxup 1.9s ease-out forwards}' +
      '@keyframes slfxup{0%{opacity:0;transform:translate(-50%,10px) scale(.7)}12%{opacity:1;transform:translate(-50%,0) scale(1.15)}22%{transform:translate(-50%,-6px) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-70px) scale(1)}}' +
      '#slfx .cr{position:fixed;width:50px;height:35px;display:none;z-index:2}' +
      '#slfx .cf{position:fixed;width:11px;height:7px;border-radius:2px}';
    document.head.appendChild(st);
  }
  function ensure() {
    if (box && box.isConnected) return;
    css(); box = document.createElement('div'); box.id = 'slfx';
    crown = document.createElement('div'); crown.className = 'cr';
    crown.innerHTML = '<svg viewBox="0 0 60 40" width="50" height="35"><defs><linearGradient id="slcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#e0a92c"/></linearGradient></defs><polygon points="4,36 8,10 20,24 30,4 40,24 52,10 56,36" fill="url(#slcg)" stroke="#a87a18" stroke-width="2.5" stroke-linejoin="round"/><rect x="4" y="32" width="52" height="6" rx="2" fill="#c9922a"/><circle cx="8" cy="10" r="3.4" fill="#ffe9a6"/><circle cx="30" cy="4" r="3.4" fill="#ffe9a6"/><circle cx="52" cy="10" r="3.4" fill="#ffe9a6"/></svg>';
    box.appendChild(crown); document.body.appendChild(box);
  }
  function elOf(bz) {
    var l = document.querySelectorAll('.sl-t[data-bz="' + bz + '"],.sc-s[data-bz="' + bz + '"]');
    for (var i = 0; i < l.length; i++) { var r = l[i].getBoundingClientRect(); if (r.width > 4 && r.height > 4) return l[i]; }
    return null;
  }
  function hex(bz) { return B && B[bz] ? B[bz].hex : '#fff'; }
  function plus(bz, d) {
    var e = elOf(bz); if (!e) return;
    var r = e.getBoundingClientRect(), p = document.createElement('div');
    p.className = 'pl'; p.textContent = (d > 0 ? '+' : '−') + Math.abs(d);
    p.style.color = d > 0 ? hex(bz) : '#ff8a8a'; p.style.fontSize = Math.max(30, Math.min(90, r.height * .8)) + 'px';
    p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = Math.max(4, r.top - Math.min(60, r.height * .6) - 56) + 'px';
    box.appendChild(p); setTimeout(function () { p.remove(); }, 1950);
  }
  function confetti(bz) {
    var e = elOf(bz); if (!e) return;
    var r = e.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top;
    var cols = [hex(bz), '#f5c542', '#f4ecd8', '#e07a8c'];
    for (var i = 0; i < 22; i++) {
      var d = document.createElement('div'); d.className = 'cf'; d.style.background = cols[i % 4]; d.style.left = x0 + 'px'; d.style.top = y0 + 'px';
      box.appendChild(d);
      var vx = (Math.random() - .5) * 420, vy = -120 - Math.random() * 200;
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + vx + 'px,' + (vy + 300) + 'px) rotate(' + (Math.random() * 720 - 360) + 'deg)', opacity: 0 }], { duration: 1500 + Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = (function (n) { return function () { n.remove(); }; })(d);
    }
  }
  function moods() {
    var t = Date.now(), any = false;
    Object.keys(moodUn).forEach(function (bz) {
      var m = moodUn[bz], on = m && t < m.t;
      document.querySelectorAll('.rp[data-bz="' + bz + '"] canvas').forEach(function (cv) {
        if (on) { if (cv.getAttribute('data-mood') !== m.m) cv.setAttribute('data-mood', m.m); }
        else if (moodSet[bz]) cv.removeAttribute('data-mood');
      });
      if (on) { moodSet[bz] = 1; any = true; } else { if (moodSet[bz]) delete moodSet[bz]; delete moodUn[bz]; }
    });
    return any;
  }
  function frame() {
    loop = 0;
    if (!document.querySelector('.sl-scr') || !lead) { if (crown) crown.style.display = 'none'; return; }
    var e = elOf(lead.bz);
    if (!e) { crown.style.display = 'none'; }
    else {
      var r = e.getBoundingClientRect(), t = performance.now(), cx = r.left + r.width / 2, cy = Math.max(2, r.top - 34);
      if (lead.fl) {
        var f = (t - lead.fl.t) / 850;
        if (f < 1) { var a = lead.fl.a, e2 = 1 - Math.pow(1 - Math.max(0, f), 3); cx = a.x + (cx - a.x) * e2; cy = a.y + (cy - a.y) * e2 - Math.sin(Math.max(0, f) * Math.PI) * 90; }
        else lead.fl = null;
      }
      crown.style.display = 'block'; crown.style.left = (cx - 25) + 'px'; crown.style.top = (cy + Math.sin(t / 260) * 2) + 'px';
    }
    moods();
    loop = requestAnimationFrame(frame);
  }
  function auto(bz) { var L = root.SALLE_MASC && root.SALLE_MASC.list; return L && L.length ? L[(bz * 3 + 1) % L.length].id : ''; }
  function scores(el) {
    var m = {}, ok = false;
    el.querySelectorAll('.sl-t[data-bz],.sc-s[data-bz]').forEach(function (e) {
      var bz = e.getAttribute('data-bz'), v = e.getAttribute('data-s');
      if (v == null || /^l/.test(v) || m[bz] != null) return;
      m[bz] = parseFloat(v); ok = true;
    });
    return ok ? m : null;
  }
  function points(el) {
    var gid = el.getAttribute('data-th') || el.getAttribute('data-sc'), m = scores(el);
    if (gid !== game) { game = gid; last = {}; lead = null; moodUn = {}; }
    if (!m) return;
    var gainers = [];
    Object.keys(m).forEach(function (bz) {
      if (last[bz] != null && m[bz] !== last[bz]) { var d = m[bz] - last[bz]; plus(bz, d); gainers.push({ bz: bz, d: d }); }
    });
    gainers.forEach(function (g) {
      if (g.d > 0) {
        moodUn[g.bz] = { m: 'joie', t: Date.now() + 2800 };
        Object.keys(m).forEach(function (o) { if (o !== g.bz && last[o] != null && last[g.bz] <= last[o] && m[g.bz] > m[o]) moodUn[o] = { m: 'triste', t: Date.now() + 5200 }; });
      } else moodUn[g.bz] = { m: 'triste', t: Date.now() + 2600 };
    });
    var mx = -1e9, n = 0, L = null;
    Object.keys(m).forEach(function (bz) { if (m[bz] > mx) { mx = m[bz]; n = 1; L = bz; } else if (m[bz] === mx) n++; });
    var nl = (n === 1 && mx > 0) ? L : null;
    if (nl !== (lead && lead.bz)) {
      var from = lead && lead.bz, fl = null;
      if (from && nl && crown && crown.style.display === 'block') { var rr = crown.getBoundingClientRect(); fl = { t: performance.now() + 100, a: { x: rr.left + 25, y: rr.top } }; }
      lead = nl ? { bz: nl, fl: fl } : null;
      if (nl && from) setTimeout(function () { confetti(nl); }, 700);
    }
    last = m;
    moods();
    if (!loop) loop = requestAnimationFrame(frame);
  }
  // classement animé + roue, planifiés quand la manche démarre
  function sequence(d) {
    var base = Date.now(), tm = d.t, k;
    if (d.il && !seen['il' + d.il.id + d.num + d.il.t0]) {
      seen['il' + d.il.id + d.num + d.il.t0] = 1;
      var wait = d.il.t0 - tm, rem = d.il.dur + Math.min(0, wait);
      if (wait > -1500 && root.COURSE && root.SALLE_MASC) {
        var mk = function (useFrom) { return d.teams.map(function (t) { return { key: 'b' + t.bz, nom: t.n, s: useFrom ? ((d.il.from || {})[t.bz] || 0) : t.s, m: t.k || auto(+t.bz), c: hex(t.bz) }; }); };
        setTimeout(function () { if (!seed[d.num]) seed[d.num] = 'g' + Math.random().toString(36).slice(2, 6); root.COURSE.show(mk(true), mk(false), { id: seed[d.num], ms: Math.max(1800, rem), title: 'Classement' }); }, Math.max(0, wait));
      }
    }
    if (d.wh && !seen['wh' + d.wh.id + d.num + d.wh.t0]) {
      seen['wh' + d.wh.id + d.num + d.wh.t0] = 1;
      var w2 = d.wh.t0 - tm;
      if (w2 > -1500 && root.ROUE) {
        var snd = root.SALLE && root.SALLE.u && root.SALLE.u.snd;
        setTimeout(function () {
          root.ROUE.play(d.wh.cat, d.wh.list, { T: WHEEL_T, solo: document.body.classList.contains('solomode'), left: d.sub, right: d.title, tick: function () { try { snd('tick'); } catch (e) { /* */ } }, ding: function () { try { snd('ding'); } catch (e) { /* */ } } });
        }, Math.max(0, w2));
      }
    }
  }
  function screen(el, bzc) {
    B = bzc || B;
    if (!el) { if (crown) crown.style.display = 'none'; return; }
    ensure();
    var raw = el.getAttribute('data-fx2');
    if (raw) { try { sequence(JSON.parse(raw)); } catch (e) { /* ignoré */ } }
    points(el);
  }
  root.SALLE_FX = { onCommit: onCommit, screen: screen, cfg: CFG };
})(typeof window !== 'undefined' ? window : this);
