// Le Grand Défi · téléphone : jeux de mouvement (63 à 70). Chaque jeu tourne sur le téléphone (capteurs, dessin),
// le téléphone envoie sa progression à l'écran toutes les 200 ms. Sans capteur, des boutons tactiles remplacent les gestes.
(function () {
  'use strict';
  var J = window.GDJ; if (!J) return;
  var iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var INV = iOS ? -1 : 1;   // l'iPhone donne la gravité à l'envers d'Android
  // ---- capteurs ---------------------------------------------------------------------------------------------------------
  var SN = { got: 0, gx: 0, gy: 0, gz: 9.8, lx: 0, ly: 0, lz: 0, lm: 0, t: 0 };
  function onMotion(e) {
    var a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
    var x = a.x * INV, y = a.y * INV, z = a.z * INV;
    if (!SN.got) { SN.gx = x; SN.gy = y; SN.gz = z; }
    SN.got = 1;
    SN.gx = SN.gx * 0.8 + x * 0.2; SN.gy = SN.gy * 0.8 + y * 0.2; SN.gz = SN.gz * 0.8 + z * 0.2;
    SN.lx = x - SN.gx; SN.ly = y - SN.gy; SN.lz = z - SN.gz;
    SN.lm = Math.sqrt(SN.lx * SN.lx + SN.ly * SN.ly + SN.lz * SN.lz);
    SN.raw = Math.abs(Math.sqrt(x * x + y * y + z * z) - 9.81);
    SN.t = Date.now();
    var g = cur(); if (g && g.def.motion) g.def.motion(g, Date.now());
  }
  window.addEventListener('devicemotion', onMotion);
  var D = 180 / Math.PI;
  function roll() { return Math.atan2(SN.gx, Math.sqrt(SN.gy * SN.gy + SN.gz * SN.gz)) * D; }
  function pitch() { return Math.atan2(SN.gy, SN.gz) * D; }
  function noSensor() { return !SN.got && J.MO.none; }
  // ---- outils -----------------------------------------------------------------------------------------------------------
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var fr1 = function (ms) { return String((ms / 1000).toFixed(1)).replace('.', ','); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function canvasIn(box) {
    var c = el('canvas', 'mvc'); box.appendChild(c);
    var fit = function () { var r = box.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); c.width = Math.max(10, Math.round(r.width * d)); c.height = Math.max(10, Math.round(r.height * d)); c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; };
    c._fit = fit; return c;
  }
  // ---- les jeux ---------------------------------------------------------------------------------------------------------
  var M = {};

  // 63 · Ne bouge plus !
  M.freeze = {
    build: function (g) { g.root.innerHTML = '<div class="mvh" id="mvT"></div><div class="mvme" id="mvM"></div><div class="mvs" id="mvS"></div>'; },
    update: function (g, st) {
      if (st.frz && !g.frz) { g.frz = Date.now(); g.grace = g.frz + 700; g.moved = 0; g.held = 0; J.vib(120); }
      if (!st.frz && g.frz && !st.on) g.frz = 0;
    },
    motion: function (g, t) {
      if (!g.frz || g.moved || t < g.grace) return;
      if (SN.lm > (g.st.thr || 1.6)) { g.moved = t; g.held = t - g.frz; J.vib([80, 60, 80]); paint(g); }
    },
    frame: function (g, t) { if (g.frz && !g.moved) g.held = t - g.frz; },
    paint: function (g) {
      var st = g.st, T = g.$('#mvT'), S = g.$('#mvS'), Me = g.$('#mvM');
      var k = !st.on ? 'p' : !g.frz ? 'd' : g.moved ? 'x' : 's';
      if (g.k !== k) {
        g.k = k;
        T.textContent = k === 'p' ? 'Prépare-toi…' : k === 'd' ? 'Danse !' : k === 'x' ? 'Bougé !' : 'Statue !';
        T.className = 'mvh' + (k === 's' ? ' big' : k === 'x' ? ' red' : '');
        Me.innerHTML = J.me(k === 's' ? 190 : 150, k === 'd' ? 'joie' : k === 'x' ? 'triste' : '');
        Me.className = 'mvme' + (k === 'd' ? ' dance' : '');
      }
      S.innerHTML = g.frz ? '<b>' + fr1(g.held) + ' s</b> sans bouger' : (noSensor() ? 'Ce téléphone n\'a pas de capteur' : 'Bouge comme tu veux… jusqu\'à l\'arrêt de la musique');
    },
    value: function (g) { return g.frz ? [Math.round(g.held), g.moved ? 1 : 0] : null; }
  };

  // 64 · Le pilote
  M.drive = {
    build: function (g) {
      g.root.innerHTML = '<div class="mvroad" id="mvR"></div>';
      g.cv = canvasIn(g.$('#mvR')); g.cv._fit();
      var r = rng(g.st.seed || 7), obs = [], d = 40;
      var lvD = g.st.lv || 2, gap = [25, 18, 13][lvD - 1] || 18, dbl = [0.2, 0.35, 0.5][lvD - 1] || 0.35;
      while (d < 2000) { obs.push({ d: d, x: [-0.66, 0, 0.66][Math.floor(r() * 3)] + (r() - 0.5) * 0.2 }); if (r() < dbl) obs.push({ d: d, x: obs[obs.length - 1].x > 0 ? -0.66 : 0.66 }); d += gap + r() * 16; }
      g.obs = obs; g.dist = 0; g.x = 0; g.slow = 0; g.hits = 0; g.lt = 0; g.touch = 0;
      g.cv.addEventListener('pointerdown', function (e) { var b = g.cv.getBoundingClientRect(); g.touch = e.clientX < b.left + b.width / 2 ? -1 : 1; });
      g.cv.addEventListener('pointerup', function () { g.touch = 0; }); g.cv.addEventListener('pointerleave', function () { g.touch = 0; });
    },
    update: function (g, st) { if (st.on && !g.go) { g.go = Date.now(); g.r0 = 0; } },
    frame: function (g, t, dt) {
      var st = g.st, c = g.cv, x = c.getContext('2d'), W = c.width, H = c.height;
      if (g.go && st.on && t - g.go < (st.dur || 30000)) {
        var steer = SN.got ? clamp((roll() - g.r0) / 22, -1, 1) : clamp(g.x + g.touch * dt * 2.2, -1, 1);
        g.x = SN.got ? g.x * 0.75 + steer * 0.25 : steer;
        var sp = Math.min(34, 20 + (t - g.go) / 2500); if (t < g.slow) sp *= 0.35;
        var nd = g.dist + sp * dt;
        g.obs.forEach(function (o) { if (!o.hit && o.d > g.dist + 3 && o.d <= nd + 3 && Math.abs(o.x - g.x) < 0.3) { o.hit = 1; g.slow = t + 1300; g.hits++; J.vib(160); } });
        g.dist = nd;
      }
      // dessin : route vue du dessus, 60 m visibles
      x.fillStyle = '#3a3f55'; x.fillRect(0, 0, W, H);
      var px = function (v) { return W / 2 + v * W * 0.42; }, py = function (d) { return H * 0.84 - (d - g.dist) / 60 * H; };
      x.fillStyle = '#ffffff'; for (var k = -1; k <= 1; k += 2) { var lx = W / 2 + k * W * 0.14; for (var m = Math.floor(g.dist / 6) * 6 - 6; m < g.dist + 70; m += 6) x.fillRect(lx - W * 0.008, py(m + 3), W * 0.016, H * 0.04); }
      g.obs.forEach(function (o) { if (o.hit || o.d < g.dist - 8 || o.d > g.dist + 64) return; var cx = px(o.x), cy = py(o.d), s = W * 0.075; x.fillStyle = '#ff7a1a'; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * 0.7, cy + s * 0.5); x.lineTo(cx - s * 0.7, cy + s * 0.5); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx - s * 0.42, cy - s * 0.05, s * 0.84, s * 0.18); });
      var cx = px(g.x), cy = H * 0.84, cw = W * 0.13, ch = cw * 1.7;
      x.fillStyle = t < g.slow && Math.floor(t / 120) % 2 ? '#ffd23f' : '#e8505b'; rr(x, cx - cw / 2, cy - ch / 2, cw, ch, cw * 0.3); x.fill();
      x.fillStyle = '#14204d'; rr(x, cx - cw * 0.34, cy - ch * 0.22, cw * 0.68, ch * 0.3, cw * 0.12); x.fill();
      x.fillStyle = '#fff'; x.font = '900 ' + Math.round(W * 0.08) + 'px Montserrat,sans-serif'; x.textAlign = 'center'; x.fillText(Math.round(g.dist) + ' m', W / 2, H * 0.08);
      if (!g.go || !st.on) { x.font = '900 ' + Math.round(W * 0.09) + 'px Montserrat,sans-serif'; x.fillText(SN.got ? 'Tiens-le comme un volant' : 'Touche à gauche / à droite', W / 2, H * 0.4); }
    },
    value: function (g) { return g.go ? [Math.round(g.dist), g.hits] : null; }
  };

  // 65 · La pêche
  M.fish = {
    build: function (g) {
      g.root.innerHTML = '<div class="mvh" id="mvT"></div><div class="mvfish" id="mvF"></div><div class="mvs" id="mvS"></div><button class="go mvbtn" id="mvB" data-mv="1"></button>';
      g.state = 0; g.rt = 0; g.arm = 1;
    },
    update: function (g, st) {
      if (st.bite && !g.bite) { g.bite = Date.now(); J.vib([300, 80, 300]); }
    },
    act: function (g, t) {   // un coup sec (ou le bouton)
      if (!g.st.on || g.state >= 2) return;
      if (g.state === 0) { g.state = 1; g.castAt = t; J.vib(40); }
      else if (g.state === 1 && t - g.castAt > 700) {
        if (!g.bite) { g.state = 3; J.vib(200); } else { g.state = 2; g.rt = t - g.bite; J.vib(60); }
      }
      paint(g);
    },
    motion: function (g, t) {
      if (SN.lm > 11 && g.arm) { g.arm = 0; M.fish.act(g, t); }
      else if (SN.lm < 3) g.arm = 1;
    },
    tap: function (g, t) { M.fish.act(g, t); },
    paint: function (g) {
      var st = g.st, s = g.state, b = g.$('#mvB');
      var tt = !st.on ? 'Prépare ta canne…' : s === 0 ? (g.bite ? 'Lance vite !' : 'Lance !') : s === 1 ? (g.bite ? 'ÇA MORD !' : 'Attends…') : s === 2 ? 'Attrapé !' : 'Trop tôt…';
      g.$('#mvT').textContent = tt; g.$('#mvT').className = 'mvh' + (s === 1 && g.bite ? ' big gold' : s === 3 ? ' red' : '');
      g.$('#mvF').innerHTML = s === 2 ? '<img src="jeux/img/tropical-fish.webp" alt="">' : s === 3 ? '<img src="jeux/img/fishing-pole.webp" alt="" style="opacity:.5">' : '<img src="jeux/img/fishing-pole.webp" alt="">' + (s === 1 ? '<i class="bob' + (g.bite ? ' bite' : '') + '"></i>' : '');
      g.$('#mvS').innerHTML = s === 2 ? '<b>' + fr1(g.rt) + ' s</b> pour ferrer' : s === 3 ? 'Le poisson s\'est enfui' : s === 1 ? (g.bite ? 'Tire vers toi d\'un coup sec !' : 'Ne bouge pas avant que ça morde') : (SN.got ? 'Fais le geste de lancer, d\'un coup' : '');
      b.style.display = SN.got || s >= 2 || !st.on ? 'none' : ''; b.textContent = s === 0 ? 'Lancer' : 'Ferrer !';
    },
    value: function (g) { return g.state ? [g.state, Math.round(g.rt)] : null; }
  };

  // 66 · Tir à l'arc
  M.aim = {
    build: function (g) {
      g.root.innerHTML = '<div class="mvtgt" id="mvG"></div><div class="mvs" id="mvS"></div><button class="go mvbtn" id="mvB" data-mv="1">TIRER</button>';
      g.cv = canvasIn(g.$('#mvG')); g.cv._fit(); g.hits = []; g.tot = 0; g.cx = 0; g.cy = 0; g.wait = 0;
    },
    update: function (g, st) { if (st.on && !g.go) { g.go = Date.now(); g.r0 = roll(); g.p0 = pitch(); } },
    tap: function (g, t) {
      var st = g.st; if (!g.go || !st.on || g.hits.length >= (st.arrows || 3) || t < g.wait) return;
      var d = Math.sqrt(g.cx * g.cx + g.cy * g.cy), pts = Math.max(0, 10 - Math.floor(d * 10));
      g.hits.push([Math.round(g.cx * 100) / 100, Math.round(g.cy * 100) / 100, pts]); g.tot += pts; g.wait = t + 700; J.vib(pts >= 9 ? [40, 40, 40] : 40); paint(g);
    },
    frame: function (g, t) {
      var st = g.st, c = g.cv, x = c.getContext('2d'), W = c.width, H = c.height, R = Math.min(W, H) * 0.46, ox = W / 2, oy = H / 2;
      if (g.go) {
        var e = (t - g.go) / 1000, amp = (st.sway || 0.1) * (1 + 0.3 * Math.sin(e * 0.7)), wx = Math.sin(e * 1.3) * amp + Math.sin(e * 3.1) * amp * 0.4, wy = Math.cos(e * 1.1) * amp + Math.sin(e * 2.3) * amp * 0.4;
        var bx = SN.got ? (roll() - g.r0) / 14 : 0, by = SN.got ? -(pitch() - g.p0) / 14 : 0;
        g.cx = clamp(bx + wx + (st.wind || 0) * 0.15, -1.2, 1.2); g.cy = clamp(by + wy, -1.2, 1.2);
      }
      x.clearRect(0, 0, W, H);
      [['#14204d', 1], ['#fff', 0.72], ['#3b82f6', 0.7], ['#fff', 0.52], ['#e8505b', 0.5], ['#ffd23f', 0.3], ['#fff', 0.105], ['#ffd23f', 0.1]].forEach(function (r) { x.fillStyle = r[0]; x.beginPath(); x.arc(ox, oy, R * r[1], 0, 7); x.fill(); });
      g.hits.forEach(function (h) { x.fillStyle = '#3ddc84'; x.strokeStyle = '#14204d'; x.lineWidth = R * 0.03; x.beginPath(); x.arc(ox + h[0] * R, oy + h[1] * R, R * 0.06, 0, 7); x.fill(); x.stroke(); });
      if (g.go && g.hits.length < (st.arrows || 3)) {
        var hx = ox + g.cx * R, hy = oy + g.cy * R, s = R * 0.14; x.strokeStyle = '#fff'; x.lineWidth = R * 0.035; x.beginPath(); x.arc(hx, hy, s, 0, 7); x.moveTo(hx - s * 1.5, hy); x.lineTo(hx + s * 1.5, hy); x.moveTo(hx, hy - s * 1.5); x.lineTo(hx, hy + s * 1.5); x.stroke();
      }
    },
    paint: function (g) {
      var st = g.st, n = st.arrows || 3;
      g.$('#mvS').innerHTML = !st.on ? 'Vise en bougeant le téléphone' : '<b>' + g.tot + '</b> points · flèche ' + Math.min(n, g.hits.length + 1) + ' / ' + n;
      var b = g.$('#mvB'); b.disabled = !st.on || g.hits.length >= n; b.textContent = g.hits.length >= n ? 'Terminé !' : 'TIRER';
    },
    value: function (g) { return g.hits.length ? [g.tot, g.hits] : null; }
  };

  // 67 · Le labyrinthe
  function maze(cols, rows, seed) {
    var r = rng(seed), N = cols * rows, wallR = [], wallB = [], seen = [], st = [0];
    for (var i = 0; i < N; i++) { wallR[i] = 1; wallB[i] = 1; }
    seen[0] = 1;
    while (st.length) {
      var c = st[st.length - 1], cx = c % cols, cy = Math.floor(c / cols), nb = [];
      if (cx > 0 && !seen[c - 1]) nb.push([c - 1, 'L']); if (cx < cols - 1 && !seen[c + 1]) nb.push([c + 1, 'R']);
      if (cy > 0 && !seen[c - cols]) nb.push([c - cols, 'U']); if (cy < rows - 1 && !seen[c + cols]) nb.push([c + cols, 'D']);
      if (!nb.length) { st.pop(); continue; }
      var n = nb[Math.floor(r() * nb.length)];
      if (n[1] === 'R') wallR[c] = 0; else if (n[1] === 'L') wallR[n[0]] = 0; else if (n[1] === 'D') wallB[c] = 0; else wallB[n[0]] = 0;
      seen[n[0]] = 1; st.push(n[0]);
    }
    var open = function (a, b) { if (b === a + 1) return !wallR[a]; if (b === a - 1) return !wallR[b]; if (b === a + cols) return !wallB[a]; if (b === a - cols) return !wallB[b]; return false; };
    var dist = function (from) { var d = []; d[from] = 0; var q = [from]; while (q.length) { var a = q.shift(); [a - 1, a + 1, a - cols, a + cols].forEach(function (b) { if (b < 0 || b >= N || d[b] != null) return; if ((b === a - 1 || b === a + 1) && Math.floor(b / cols) !== Math.floor(a / cols)) return; if (open(a, b)) { d[b] = d[a] + 1; q.push(b); } }); } return d; };
    var goal = N - 1, dg = dist(goal), path = {}, c2 = 0; path[0] = 1;
    while (c2 !== goal) { var nx = [c2 - 1, c2 + 1, c2 - cols, c2 + cols].filter(function (b) { return b >= 0 && b < N && dg[b] === dg[c2] - 1 && open(c2, b) && !((b === c2 - 1 || b === c2 + 1) && Math.floor(b / cols) !== Math.floor(c2 / cols)); })[0]; if (nx == null) break; c2 = nx; path[c2] = 1; }
    var holes = []; for (var h = 1; h < N - 1; h++) if (!path[h] && r() < 0.45) holes.push(h);
    return { cols: cols, rows: rows, wallR: wallR, wallB: wallB, dg: dg, holes: holes, goal: goal };
  }
  M.maze = {
    build: function (g) {
      var lv = g.st.lv || 1, Z = maze([5, 6, 7][lv - 1] || 6, [7, 8, 10][lv - 1] || 8, g.st.seed || 3);
      g.Z = Z; g.bx = 0.5; g.by = 0.5; g.vx = 0; g.vy = 0; g.fin = 0; g.falls = 0; g.best = Z.dg[0] || 1; g.prog = 0;
      g.root.innerHTML = '<div class="mvmaze" id="mvZ"></div><div class="mvs" id="mvS"></div>';
      g.cv = canvasIn(g.$('#mvZ')); g.cv._fit();
      g.cv.addEventListener('pointerdown', function (e) { g.tp = e; }); g.cv.addEventListener('pointermove', function (e) { if (g.tp) g.tp = e; });
      g.cv.addEventListener('pointerup', function () { g.tp = null; });
    },
    update: function (g, st) { if (st.on && !g.go) g.go = Date.now(); },
    frame: function (g, t, dt) {
      var Z = g.Z, c = g.cv, x = c.getContext('2d'), W = c.width, H = c.height, cs = Math.min(W / Z.cols, H / Z.rows), ox = (W - cs * Z.cols) / 2, oy = (H - cs * Z.rows) / 2;
      if (g.go && g.st.on && !g.fin) {
        var ax, ay;
        if (SN.got) { ax = -SN.gx * 1.1; ay = SN.gy * 1.1; }
        else if (g.tp) { var b = c.getBoundingClientRect(), d2 = Math.min(W, H) / Math.min(b.width, b.height); ax = clamp(((g.tp.clientX - b.left) * (W / b.width) - ox - g.bx * cs) / cs * 3, -4, 4); ay = clamp(((g.tp.clientY - b.top) * (H / b.height) - oy - g.by * cs) / cs * 3, -4, 4); }
        else { ax = 0; ay = 0; }
        g.vx = clamp((g.vx + ax * dt) * 0.985, -4, 4); g.vy = clamp((g.vy + ay * dt) * 0.985, -4, 4);
        var R = 0.2, steps = 3;
        for (var s = 0; s < steps; s++) {
          var nx = g.bx + g.vx * dt / steps, ci = Math.floor(g.bx), cj = Math.floor(g.by), id = cj * Z.cols + ci;
          if (g.vx > 0 && nx + R > ci + 1 && (ci === Z.cols - 1 || Z.wallR[id])) { nx = ci + 1 - R; g.vx *= -0.25; }
          if (g.vx < 0 && nx - R < ci && (ci === 0 || Z.wallR[id - 1])) { nx = ci + R; g.vx *= -0.25; }
          g.bx = nx;
          var ny = g.by + g.vy * dt / steps; ci = Math.floor(g.bx); id = cj * Z.cols + ci;
          if (g.vy > 0 && ny + R > cj + 1 && (cj === Z.rows - 1 || Z.wallB[id])) { ny = cj + 1 - R; g.vy *= -0.25; }
          if (g.vy < 0 && ny - R < cj && (cj === 0 || Z.wallB[id - Z.cols])) { ny = cj + R; g.vy *= -0.25; }
          g.by = ny;
        }
        var cell = Math.floor(g.by) * Z.cols + Math.floor(g.bx), fx = g.bx - Math.floor(g.bx) - 0.5, fy = g.by - Math.floor(g.by) - 0.5, near = Math.sqrt(fx * fx + fy * fy) < 0.24;
        if (near && Z.holes.indexOf(cell) >= 0) { g.bx = 0.5; g.by = 0.5; g.vx = g.vy = 0; g.falls++; J.vib(250); paint(g); }
        else if (near && cell === Z.goal) { g.fin = t - g.go; J.vib([60, 50, 60, 50, 120]); paint(g); }
        var dd = Z.dg[cell]; if (dd != null) g.prog = Math.max(0, Math.min(1, 1 - dd / g.best));
        if (g.fin) g.prog = 1;
      }
      x.clearRect(0, 0, W, H); x.fillStyle = '#f4e7c5'; rr(x, ox - cs * 0.08, oy - cs * 0.08, cs * Z.cols + cs * 0.16, cs * Z.rows + cs * 0.16, cs * 0.2); x.fill();
      Z.holes.forEach(function (h) { x.fillStyle = '#e8505b'; x.beginPath(); x.arc(ox + (h % Z.cols + 0.5) * cs, oy + (Math.floor(h / Z.cols) + 0.5) * cs, cs * 0.23, 0, 7); x.fill(); });
      x.fillStyle = '#14204d'; x.beginPath(); x.arc(ox + (Z.cols - 0.5) * cs, oy + (Z.rows - 0.5) * cs, cs * 0.28, 0, 7); x.fill();
      x.strokeStyle = '#8a5a2b'; x.lineWidth = cs * 0.12; x.lineCap = 'round'; x.beginPath();
      for (var i = 0; i < Z.cols * Z.rows; i++) { var cx = i % Z.cols, cy = Math.floor(i / Z.cols); if (Z.wallR[i] && cx < Z.cols - 1) { x.moveTo(ox + (cx + 1) * cs, oy + cy * cs); x.lineTo(ox + (cx + 1) * cs, oy + (cy + 1) * cs); } if (Z.wallB[i] && cy < Z.rows - 1) { x.moveTo(ox + cx * cs, oy + (cy + 1) * cs); x.lineTo(ox + (cx + 1) * cs, oy + (cy + 1) * cs); } }
      x.rect(ox, oy, cs * Z.cols, cs * Z.rows); x.stroke();
      var gr = x.createRadialGradient(ox + (g.bx - 0.07) * cs, oy + (g.by - 0.07) * cs, cs * 0.02, ox + g.bx * cs, oy + g.by * cs, cs * 0.2); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#8f99b3');
      x.fillStyle = gr; x.beginPath(); x.arc(ox + g.bx * cs, oy + g.by * cs, cs * 0.19, 0, 7); x.fill();
      if (g.go && !g.fin) g.$('#mvS').innerHTML = '<b>' + fr1(t - g.go) + ' s</b>' + (g.falls ? ' · ' + g.falls + ' chute' + (g.falls > 1 ? 's' : '') : '');
    },
    paint: function (g) { g.$('#mvS').innerHTML = g.fin ? '<b>Arrivé en ' + fr1(g.fin) + ' s !</b>' : !g.st.on ? (SN.got ? 'Tiens le téléphone à plat' : 'Guide la bille avec ton doigt') : ''; },
    value: function (g) { return g.go ? [Math.round(g.fin), Math.round(g.prog * 100), g.falls] : null; }
  };

  // 68 · Gonfle le ballon (tourner le téléphone en rond)
  M.crank = {
    build: function (g) {
      g.root.innerHTML = '<div class="mvball" id="mvL"><img src="jeux/img/balloon.webp" alt=""></div><div class="mvh" id="mvT"></div><div class="mvbar"><i id="mvP"></i></div><button class="go mvbtn" id="mvB" data-mv="1">Pompe !</button>';
      g.ang = null; g.acc = 0; g.turns = 0; g.pop = 0;
    },
    update: function (g, st) { if (st.on && !g.go) g.go = Date.now(); },
    add: function (g, tr, t) {
      if (!g.go || !g.st.on || g.pop) return;
      g.turns = Math.min(g.turns + tr, (t - g.go) / 1000 * 4.5);
      if (g.turns >= (g.st.need || 12)) { g.pop = t - g.go; J.vib([200, 60, 300]); }
      paint(g);
    },
    motion: function (g, t) {
      if (SN.lm < 2.2) return;
      var a = Math.atan2(SN.ly, SN.lx);
      if (g.ang != null) { var d = a - g.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < 1.2) { g.acc += d; var tr = Math.abs(g.acc) / (2 * Math.PI); if (tr >= 0.25) { g.acc = 0; M.crank.add(g, 0.25, t); } } }
      g.ang = a;
    },
    tap: function (g, t) { M.crank.add(g, 0.15, t); },
    paint: function (g) {
      var need = g.st.need || 12, f = Math.min(1, g.turns / need), L = g.$('#mvL');
      L.style.transform = 'scale(' + (0.45 + f * 0.75).toFixed(3) + ')'; L.className = 'mvball' + (g.pop ? ' pop' : '');
      g.$('#mvT').textContent = g.pop ? 'BOUM ! ' + fr1(g.pop) + ' s' : !g.st.on ? 'Prépare-toi…' : (SN.got ? 'Tourne !' : 'Pompe !');
      g.$('#mvP').style.width = (f * 100).toFixed(1) + '%';
      g.$('#mvB').style.display = SN.got || g.pop ? 'none' : '';
    },
    value: function (g) { return g.turns ? [Math.round(g.turns * 100), Math.round(g.pop)] : null; }
  };

  // 69 · Jacques a dit
  var POSE = {
    plat: function () { return SN.gz > 7; }, retourne: function () { return SN.gz < -7; },
    debout: function () { return Math.abs(SN.gy) > 7.5; }, cote: function () { return Math.abs(SN.gx) > 7.5; }
  };
  var ORD = { plat: 'POSE-LE À PLAT', retourne: 'RETOURNE TON TÉLÉPHONE', debout: 'TIENS-LE DEBOUT', cote: 'METS-LE SUR LE CÔTÉ', secoue: 'SECOUE-LE', touche: 'TOUCHE L\'ÉCRAN' };
  M.simon = {
    build: function (g) {
      g.root.innerHTML = '<div class="mvs" id="mvJ"></div><div class="mvh big gold" id="mvT"></div><div class="mvres" id="mvR"></div><div class="mvgrid" id="mvK"></div>';
      g.sc = 0; g.k = -1; g.res = '';
      g.$('#mvK').innerHTML = Object.keys(ORD).map(function (k) { return '<button data-mv="' + k + '">' + ORD[k].replace(/ TON TÉLÉPHONE|-LE| L'ÉCRAN/g, '').toLowerCase() + '</button>'; }).join('');
    },
    update: function (g, st) {
      var o = st.ord;
      if (o && o.k !== g.k) {
        if (g.k >= 0 && g.o && !g.o.j && !g.done) { g.sc += 3; g.res = 'ok3'; }   // ordre piège bien évité
        g.k = o.k; g.o = o; g.t0 = Date.now(); g.done = 0; g.shk = 0; g.arm = 1;
        g.was = POSE[o.a] ? POSE[o.a]() : false; J.vib(30);
        if (o.a === 'fin') g.done = 1;
      }
    },
    did: function (g, t) {
      if (!g.o || g.done || !g.st.on) return;
      g.done = 1;
      if (g.o.j) { var pts = Math.max(3, 10 - Math.floor((t - g.t0) / 350)); g.sc += pts; g.res = 'ok'; J.vib(40); }
      else { g.res = 'trap'; J.vib([150, 60, 150]); }
      paint(g);
    },
    motion: function (g, t) {
      if (!g.o || g.done) return;
      var a = g.o.a;
      if (a === 'secoue') { if (SN.raw > 11 && g.arm) { g.arm = 0; if (++g.shk >= 3) M.simon.did(g, t); } else if (SN.raw < 4) g.arm = 1; return; }
      if (!POSE[a]) return;
      var on = POSE[a]();
      if (on && (!g.was || g.o.j)) M.simon.did(g, t);
      if (!on) g.was = false;
    },
    tap: function (g, t, k) {
      if (!g.o) return;
      if (k && k !== '1') { if (k === g.o.a) M.simon.did(g, t); else if (g.o.j && !g.done) { g.done = 1; g.res = 'bad'; paint(g); } return; }
      if (g.o.a === 'touche') M.simon.did(g, t);
    },
    paint: function (g) {
      var o = g.o, st = g.st;
      g.$('#mvJ').innerHTML = o && st.on && o.a !== 'fin' ? (o.j ? 'Jacques a dit :' : '&nbsp;') : '';
      g.$('#mvT').textContent = o && o.a === 'fin' ? 'Terminé !' : o && st.on ? ORD[o.a] : 'Prépare-toi…';
      g.$('#mvR').innerHTML = o && o.a === 'fin' ? '<b>' + g.sc + '</b> points' : !g.done ? '<b>' + g.sc + '</b> points' : g.res === 'ok' ? '<b class="g">Bravo !</b> ' + g.sc + ' points' : g.res === 'trap' ? '<b class="r">Piégé !</b> Jacques n\'a rien dit' : '<b class="r">Raté</b>';
      g.$('#mvK').style.display = SN.got ? 'none' : '';
    },
    value: function (g) { return g.k >= 0 ? [g.sc, g.k, g.res === 'trap' ? 1 : 0] : null; }
  };

  // 70 · La pagaie
  M.paddle = {
    build: function (g) {
      g.root.innerHTML = '<div class="mvh" id="mvT"></div><div class="mvcanoe" id="mvC"><img src="jeux/img/canoe.webp" alt=""></div><div class="mvpads"><button data-mv="L" id="mvL">⬅ Gauche</button><button data-mv="R" id="mvR">Droite ➡</button></div><div class="mvs" id="mvS"></div>';
      g.dist = 0; g.side = 0; g.last = 0; g.n = 0; g.bad = 0;
    },
    update: function (g, st) { if (st.on && !g.go) { g.go = Date.now(); g.r0 = 0; } },
    stroke: function (g, s, t) {
      if (!g.go || !g.st.on || s === g.side) return;
      var dt = g.last ? t - g.last : 600, p = dt < 280 ? 0.35 : dt > 1200 ? 0.7 : 1;
      if (g.side) { g.dist += 3 * p; g.n++; if (p < 1) g.bad = t + 500; }
      g.side = s; g.last = t; J.vib(15); paint(g);
    },
    motion: function (g, t) { if (!g.go) return; var r = roll() - g.r0; if (r < -15) M.paddle.stroke(g, -1, t); else if (r > 15) M.paddle.stroke(g, 1, t); var C = g.$('#mvC'); if (C) C.style.transform = 'rotate(' + clamp(r, -30, 30).toFixed(0) + 'deg)'; },
    tap: function (g, t, k) { if (k === 'L') M.paddle.stroke(g, -1, t); else if (k === 'R') M.paddle.stroke(g, 1, t); },
    paint: function (g) {
      var st = g.st, want = g.side === -1 ? 'R' : g.side === 1 ? 'L' : '';
      g.$('#mvT').textContent = !st.on ? 'Prépare-toi…' : Date.now() < g.bad ? 'Ça tangue !' : 'Rame !';
      g.$('#mvL').className = want === 'L' || !want ? 'on' : ''; g.$('#mvR').className = want === 'R' || !want ? 'on' : '';
      g.$('#mvS').innerHTML = '<b>' + Math.round(g.dist) + ' m</b>' + (SN.got ? ' · penche à gauche, à droite…' : '');
    },
    value: function (g) { return g.go ? [Math.round(g.dist), g.n] : null; }
  };

  // ---- moteur commun ----------------------------------------------------------------------------------------------------
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  var G = null, raf = 0, sendT = 0;
  function cur() { return G && G.root && G.root.isConnected ? G : null; }
  function paint(g) { if (g.def.paint) g.def.paint(g); }
  function loop() {
    raf = 0; var g = cur(); if (!g) return;
    var t = Date.now(), dt = Math.min(0.05, (t - (g.lt || t)) / 1000); g.lt = t;
    if (g.def.frame) g.def.frame(g, t, dt);
    if (g.def.paintLive) paint(g);
    raf = requestAnimationFrame(loop);
  }
  function tick() {
    var g = G, st = J.S.st;
    if (!g || !st || st.ph !== 'q' || st.kind !== 'motion' || J.S.qi !== g.qi) { clearInterval(sendT); sendT = 0; return; }
    var v = g.def.value(g); if (v == null) return;
    var k = JSON.stringify(v); if (k !== g.sent) { g.sent = k; J.send({ t: 'ans', qi: g.qi, v: v }); }
    if (g.def === M.freeze) paint(g);
  }
  window.GDJM = {
    has: function (mode) { return !!M[mode]; },
    // appelé après chaque affichage du téléphone : on remet en place le jeu (gardé en mémoire), puis on le met à jour
    after: function (st) {
      var box = document.getElementById('mv'); if (!box || !M[st.mode]) return;
      if (!G || G.qi !== J.S.qi || G.mode !== st.mode) {
        G = { qi: J.S.qi, mode: st.mode, def: M[st.mode], st: st, root: el('div', 'mvin mv-' + st.mode) };
        G.$ = function (s) { return G.root.querySelector(s); };
        box.appendChild(G.root); G.def.build(G);
        G.root.addEventListener('click', function (e) { var b = e.target.closest('[data-mv]'); if (b && G.def.tap) G.def.tap(G, Date.now(), b.getAttribute('data-mv')); });
        if (G.def.tapAny !== false) G.root.addEventListener('pointerdown', function (e) { if (!e.target.closest('[data-mv]') && G.mode === 'simon' && G.def.tap) G.def.tap(G, Date.now()); });
      } else box.appendChild(G.root);
      G.st = st;
      if (G.cv && G.cv._fit) G.cv._fit();
      if (G.def.update) G.def.update(G, st);
      paint(G);
      if (!raf) raf = requestAnimationFrame(loop);
      if (!sendT) sendT = setInterval(tick, 200);
    }
  };
  M.fish.paintLive = false; M.crank.paintLive = false;
})();
