// Musique d'ambiance de la Salle de jeux : entièrement synthétisée (aucun fichier), un thème par jeu,
// qui s'intensifie avec l'avancement de la partie (tempo, batterie, mélodie, tonalité finale).
// SALLE_MUSIC.apply({ on, game, mode: 'lobby' | 'play' | 'end', level: 0..1, hot: bool, vol: 0..1 })
(function (root) {
  'use strict';
  var Q = { M: [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10] };
  var PENTA = { maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10] };
  // un thème par jeu : tonique (midi), grille d'accords [décalage, qualité], tempo de base, gamme de la mélodie, couleur
  var PAL = {
    0: { root: 60, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], bpm: 104, sc: 'maj', lead: 'triangle' },
    8: { root: 60, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], bpm: 108, sc: 'maj', lead: 'square' },
    26: { root: 57, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], bpm: 122, sc: 'min', lead: 'sawtooth' },
    2: { root: 53, prog: [[0, 'M7'], [9, 'm7'], [2, 'm7'], [7, '7']], bpm: 92, sc: 'maj', lead: 'triangle' },
    5: { root: 55, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], bpm: 112, sc: 'maj', lead: 'square' },
    7: { root: 62, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], bpm: 100, sc: 'maj', lead: 'sine' },
    6: { root: 50, prog: [[0, 'm'], [5, 'm'], [7, '7'], [0, 'm']], bpm: 98, sc: 'min', lead: 'sawtooth' },
    28: { root: 55, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [9, 'm']], bpm: 114, sc: 'maj', lead: 'square' },
    29: { root: 57, prog: [[0, 'm'], [3, 'M'], [8, 'M'], [10, 'M']], bpm: 100, sc: 'min', lead: 'triangle' },
    30: { root: 60, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], bpm: 118, sc: 'maj', lead: 'sawtooth' },
    31: { root: 50, prog: [[0, 'm'], [5, 'm'], [8, 'M'], [7, '7']], bpm: 96, sc: 'min', lead: 'triangle' },
    32: { root: 62, prog: [[0, 'M'], [7, 'M'], [5, 'M'], [0, 'M']], bpm: 108, sc: 'maj', lead: 'sine' },
    33: { root: 53, prog: [[0, 'M7'], [9, 'm7'], [5, 'M7'], [7, '7']], bpm: 104, sc: 'maj', lead: 'triangle' },
    34: { root: 57, prog: [[0, 'm'], [7, 'm'], [3, 'M'], [10, 'M']], bpm: 110, sc: 'min', lead: 'square' },
    35: { root: 59, prog: [[0, 'M'], [5, 'M'], [9, 'm'], [7, 'M']], bpm: 102, sc: 'maj', lead: 'sine' },
    36: { root: 57, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], bpm: 132, sc: 'maj', lead: 'square' },
    37: { root: 55, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']], bpm: 96, sc: 'min', lead: 'sine' },
    38: { root: 60, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], bpm: 108, sc: 'maj', lead: 'sine' },
    39: { root: 57, prog: [[0, 'm'], [5, 'M'], [10, 'M'], [7, 'm']], bpm: 92, sc: 'min', lead: 'sine' },
    40: { root: 55, prog: [[0, 'M'], [7, 'M'], [5, 'M'], [7, 'M']], bpm: 120, sc: 'maj', lead: 'square' },
    41: { root: 62, prog: [[0, 'm'], [3, 'M'], [8, 'M'], [10, 'M']], bpm: 96, sc: 'min', lead: 'sine' },
    42: { root: 58, prog: [[0, 'M'], [2, 'm'], [7, 'M'], [5, 'M']], bpm: 118, sc: 'maj', lead: 'square' },
    43: { root: 60, prog: [[0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']], bpm: 112, sc: 'maj', lead: 'sine' },
    44: { root: 56, prog: [[0, 'm'], [7, 'm'], [3, 'M'], [10, 'M']], bpm: 126, sc: 'min', lead: 'square' },
    45: { root: 59, prog: [[0, 'M'], [9, 'm'], [2, 'm'], [7, 'M']], bpm: 100, sc: 'maj', lead: 'sine' },
    46: { root: 57, prog: [[0, 'm'], [8, 'M'], [5, 'M'], [10, 'M']], bpm: 124, sc: 'min', lead: 'square' },
    47: { root: 61, prog: [[0, 'M'], [4, 'm'], [9, 'm'], [5, 'M']], bpm: 98, sc: 'maj', lead: 'sine' },
    15: { root: 52, prog: [[0, 'm'], [8, 'M'], [10, 'M'], [7, '7']], bpm: 124, sc: 'min', lead: 'square' }
  };
  var END = { root: 60, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], bpm: 112, sc: 'maj', lead: 'triangle' };

  function mf(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function noiseBuf(c) {
    var n = Math.floor(c.sampleRate * 0.5), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0), s = 12345;
    for (var i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; a[i] = (s / 0x3fffffff) - 1; }
    return b;
  }
  function voice(c, dest, f, t, d, type, vol, lp) {
    var o = c.createOscillator(), g = c.createGain(), nd = o;
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (lp) { var fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); fl.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + d + 0.05);
  }
  function kick(c, dest, t, vol) {
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.25);
  }
  function hit(c, dest, nb, t, d, type, freq, vol) {
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = nb; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, 0.05); s.stop(t + d + 0.02);
  }
  function chordOf(pal, bar, tr) {
    var ch = pal.prog[bar % pal.prog.length], root = pal.root + tr + ch[0];
    return { root: root, notes: Q[ch[1]].map(function (i) { return root + i; }) };
  }
  // mélodie : motif déterministe, qui change à chaque tour de la grille
  function leadNote(pal, bar, k, tr) {
    var sc = PENTA[pal.sc], seed = (bar * 7 + k * 13 + (bar >> 2) * 5) % 17, deg = (seed + k * 2) % (sc.length * 2);
    return pal.root + tr + 12 + sc[deg % sc.length] + (deg >= sc.length ? 12 : 0);
  }
  // programme un seizième de croche. st : { pal, lvl, hot, nb, mode }
  function step(c, dest, t, stp, st) {
    var pal = st.pal, s = stp % 16, bar = Math.floor(stp / 16), L = st.lvl, tr = st.hot ? 2 : 0, spb = 60 / st.bpm / 4;
    var ch = chordOf(pal, bar, tr), v = st.mode === 'lobby' ? 0.6 : 1;
    if (s === 0) ch.notes.slice(0, 3).forEach(function (n) { voice(c, dest, mf(n), t, spb * 15, 'sine', 0.028 * v, 1800); voice(c, dest, mf(n) * 1.004, t, spb * 15, 'triangle', 0.012 * v, 1400); });
    if (s === 0 || s === 10 || (L > 0.5 && s === 6)) voice(c, dest, mf(ch.root - 24), t, spb * (s === 0 ? 6 : 3), 'triangle', 0.16 * v, 600);
    if (L >= 0.08 && s % 2 === 0) { var an = ch.notes[(s / 2 + (bar % 2)) % ch.notes.length] + (s % 8 >= 4 ? 12 : 0) + 12; voice(c, dest, mf(an), t, spb * 2.2, 'triangle', 0.05 * v, 3200); }
    if (L >= 0.6 && s % 2 === 1) voice(c, dest, mf(ch.notes[(s >> 1) % ch.notes.length] + 24), t, spb * 1.4, 'triangle', 0.025, 3800);
    if (L >= 0.3 && (s % 8 === 0 || (L >= 0.6 && s % 4 === 0))) kick(c, dest, t, 0.4);
    if (L >= 0.55 && (s === 4 || s === 12)) hit(c, dest, st.nb, t, 0.14, 'bandpass', 1900, 0.2);
    if (L >= 0.4 && s % 4 === 2) hit(c, dest, st.nb, t, 0.04, 'highpass', 7500, 0.09);
    if (L >= 0.8 && s % 2 === 1) hit(c, dest, st.nb, t, 0.03, 'highpass', 8500, 0.05);
    if (st.pal === PAL[15] && L >= 0.1 && s % 4 === 0) voice(c, dest, 1800, t, 0.03, 'square', 0.035); // tic-tac de la bombe
    if (L >= 0.45 && st.mode !== 'lobby') {
      var pat = [0, 3, 6, 8, 11, 14]; var k = pat.indexOf(s);
      if (k >= 0 && !(L < 0.7 && (bar % 2) && k > 3)) voice(c, dest, mf(leadNote(pal, bar, k, tr)), t, spb * (k === 3 ? 3 : 2), pal.lead, 0.05, 3000);
    }
  }
  // fanfare de victoire (une seule fois à l'arrivée du podium)
  function fanfare(c, dest, t) {
    [[60, 0], [64, 0.13], [67, 0.26], [72, 0.4], [67, 0.62], [72, 0.75], [76, 0.95], [79, 1.15]].forEach(function (x) {
      voice(c, dest, mf(x[0]), t + x[1], 0.5, 'square', 0.06, 2600); voice(c, dest, mf(x[0] - 12), t + x[1], 0.5, 'sawtooth', 0.04, 1200);
    });
    [60, 64, 67, 72].forEach(function (n) { voice(c, dest, mf(n), t + 1.35, 1.6, 'triangle', 0.08, 3000); });
  }

  // ---- lecteur en direct --------------------------------------------------------------------------------------
  var hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
  var P = { c: null, nb: null, dest: null, comp: null, master: null, timer: null, next: 0, stp: 0, key: '', st: null, tgt: 0, on: false, vol: 0.5 };
  function ctx() {
    if (P.c) return P.c;
    try { P.c = new (root.AudioContext || root.webkitAudioContext)(); P.nb = noiseBuf(P.c); } catch (e) { P.c = null; }
    return P.c;
  }
  function fade(g, c, to, s) { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), c.currentTime); g.gain.exponentialRampToValueAtTime(Math.max(0.0001, to), c.currentTime + s); } catch (e) { /* ignoré */ } }
  function halt() {
    if (P.timer) { clearInterval(P.timer); P.timer = null; }
    if (P.master && P.c) { var m = P.master; fade(m, P.c, 0.0001, 0.7); setTimeout(function () { try { m.disconnect(); } catch (e) { /* ignoré */ } }, 900); }
    P.master = null; P.on = false; P.key = '';
  }
  function tick() {
    var c = P.c; if (!c || !P.st) return;
    var st = P.st, bpm = st.pal.bpm + st.lvl * 26 + (st.hot ? 8 : 0);
    st.bpm = st.mode === 'lobby' ? st.pal.bpm * 0.82 : bpm;
    while (P.next < c.currentTime + 0.45) {
      if (P.stp % 16 === 0) st.lvl += (P.tgt - st.lvl) * 0.45;
      step(c, P.dest, P.next, P.stp, st);
      P.next += 60 / st.bpm / 4; P.stp++;
    }
  }
  function begin(o) {
    var c = ctx(); if (!c) return;
    halt();
    P.master = c.createGain(); P.master.gain.setValueAtTime(0.0001, c.currentTime); P.master.gain.exponentialRampToValueAtTime(Math.max(0.0002, P.vol), c.currentTime + 1.2);
    P.comp = c.createDynamicsCompressor(); P.comp.threshold.value = -16; P.comp.ratio.value = 6;
    P.comp.connect(P.master); P.master.connect(c.destination); P.dest = P.comp;
    var pal = o.mode === 'end' ? END : (PAL[o.game] || PAL[0]);
    P.st = { pal: pal, lvl: o.mode === 'end' ? 0.7 : o.mode === 'lobby' ? 0.1 : Math.max(0, o.level - 0.1), hot: !!o.hot, nb: P.nb, mode: o.mode, bpm: pal.bpm };
    P.tgt = o.mode === 'end' ? 0.7 : o.level; P.stp = 0; P.next = c.currentTime + 0.15; P.on = true; P.key = o.game + '|' + o.mode;
    if (o.mode === 'end') { fanfare(c, P.dest, P.next); P.next += 2.6; }
    P.timer = setInterval(tick, 100);
  }
  var api = {
    apply: function (o) {
      if (!hasDom) return;
      if (!o || !o.on) { if (P.on) halt(); return; }
      P.vol = Math.max(0.02, Math.min(1, (o.vol == null ? 0.5 : o.vol)));
      var c = ctx(); if (!c) return;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) { /* ignoré */ } }
      var key = o.game + '|' + o.mode;
      if (!P.on || P.key !== key) begin(o);
      else { P.tgt = o.mode === 'end' ? 0.7 : o.level; if (P.st) P.st.hot = !!o.hot; if (P.master) { try { P.master.gain.setTargetAtTime(P.vol, c.currentTime, 0.3); } catch (e) { /* ignoré */ } } }
    },
    stop: function () { halt(); },
    isOn: function () { return P.on; },
    // pour l'aperçu et les tests : écrit `bars` mesures dans un contexte (hors ligne) avec un niveau donné
    _render: function (c, dest, o, bars) {
      var nb = noiseBuf(c), pal = o.mode === 'end' ? END : (PAL[o.game] || PAL[0]);
      var st = { pal: pal, lvl: o.level, hot: !!o.hot, nb: nb, mode: o.mode || 'play', bpm: pal.bpm + o.level * 26 + (o.hot ? 8 : 0) };
      var t = 0.05; if (o.mode === 'end') { fanfare(c, dest, t); t += 2.6; }
      for (var i = 0; i < bars * 16; i++) { step(c, dest, t, i, st); t += 60 / st.bpm / 4; }
      return t;
    },
    _pal: PAL
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SALLE_MUSIC = api;
})(typeof window !== 'undefined' ? window : this);
