// Le Grand Défi : messagerie entre l'écran (l'animateur) et les téléphones des joueurs.
// Un « salon » = un canal diffusé (Supabase Realtime) nommé d'après un code à 4 chiffres. Pas de compte, pas de base de données.
// En essai local (localhost ou ?bus=local), les pages d'un même navigateur se parlent par BroadcastChannel : même protocole.
(function (root) {
  'use strict';
  var TEL = root.TELBUS = {};

  TEL.newCode = function () { return String(Math.floor(1000 + Math.random() * 9000)); };
  TEL.cleanCode = function (c) { return String(c || '').replace(/\D/g, '').slice(0, 4); };

  function useLocal() {
    var q = root.location ? root.location.search : '';
    if (/[?&]bus=local/.test(q)) return true;
    if (/[?&]bus=sb/.test(q)) return false;
    if (!root.supabase || !root.DEFI_CONFIG || !root.DEFI_CONFIG.url || root.DEFI_CONFIG.url === 'A_REMPLIR') return true;
    return false;
  }

  // open(code, onMsg, onStatus) -> { send(obj), close(), kind }
  // Chaque message est un objet { t: 'type', ... }. onStatus('ok' | 'off' | 'retry').
  TEL.open = function (code, onMsg, onStatus) {
    var name = 'gd-j-' + TEL.cleanCode(code), closed = false;
    if (useLocal()) {
      var bc = new BroadcastChannel(name);
      bc.onmessage = function (e) { if (!closed) onMsg(e.data); };
      setTimeout(function () { if (onStatus) onStatus('ok'); }, 0);
      return { kind: 'local', send: function (m) { if (!closed) bc.postMessage(JSON.parse(JSON.stringify(m))); }, close: function () { closed = true; try { bc.close(); } catch (e) { /* ignoré */ } } };
    }
    var C = root.DEFI_CONFIG, cl = root.supabase.createClient(C.url, C.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false, storageKey: 'gd-tel-' + name },
      realtime: { params: { eventsPerSecond: 40 }, heartbeatIntervalMs: 4000, reconnectAfterMs: function (n) { return [150, 400, 900, 1500][n - 1] || 2000; } }
    });
    var ch = cl.channel(name, { config: { broadcast: { self: false, ack: false } } }), ready = false, queue = [];
    ch.on('broadcast', { event: 'm' }, function (m) { if (!closed && m && m.payload) onMsg(m.payload); });
    ch.subscribe(function (st) {
      if (st === 'SUBSCRIBED') { ready = true; if (onStatus) onStatus('ok'); queue.splice(0).forEach(function (m) { ch.send({ type: 'broadcast', event: 'm', payload: m }); }); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { ready = false; if (onStatus) onStatus('retry'); }
      else if (st === 'CLOSED') { ready = false; if (onStatus && !closed) onStatus('off'); }
    });
    return {
      kind: 'sb',
      send: function (m) {
        if (closed) return;
        if (!ready) { if (queue.length >= 40) queue.shift(); queue.push(m); return; }
        try { ch.send({ type: 'broadcast', event: 'm', payload: m }); } catch (e) { /* ignoré */ }
      },
      close: function () { closed = true; try { cl.removeChannel(ch); } catch (e) { /* ignoré */ } }
    };
  };

  // Adresse que les joueurs ouvrent (QR code) : la page « jouer.html » du même site.
  TEL.joinUrl = function (code) {
    var base = root.location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
    return base + 'jouer.html?c=' + TEL.cleanCode(code) + (/[?&]bus=local/.test(root.location.search) ? '&bus=local' : '');
  };
  // Réponse d'un joueur : comparaison tolérante (accents, majuscules, articles, petite faute de frappe).
  TEL.norm = function (s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/['’\-]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  };
  function noArt(s) { return s.replace(/^(le|la|les|l|un|une|des|du|de la|de l|d|the) /, ''); }
  function lev(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, p = [], i, j;
    if (Math.abs(m - n) > 3) return 9;
    for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) {
      var prev = p[0], cur;
      p[0] = i;
      for (j = 1; j <= n; j++) { cur = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    }
    return p[n];
  }
  TEL.sameAnswer = function (input, okList) {
    var a = noArt(TEL.norm(input));
    if (!a) return false;
    return (okList || []).some(function (o) {
      var b = noArt(TEL.norm(o));
      if (!b) return false;
      if (a === b) return true;
      var tol = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
      return tol > 0 && lev(a, b) <= tol;
    });
  };
})(typeof window !== 'undefined' ? window : this);
