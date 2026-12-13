// Lot 3 de la Salle de jeux : jeux de soirée (9 Devine le mot, 10 Dessin, 11 Trois manches mêmes cartes, 12 Mini-jeux déjantés, 13 Spécial famille).
// Même contrat que salle-jeux.js. Charger après salle-jeux2.js.
(function (root) {
  'use strict';
  if (!root.SALLE || !root.SALLE.x) return;
  var U = SALLE.u, X = SALLE.x, esc = U.esc, now = U.now, rg_ = X.rg;
  var scoreRank = X.scoreRank, endScreen = X.endScreen, orderOf = X.orderOf, finish = X.finish;
  function who(bz, name) { return '<span style="color:' + U.BZC[bz].hex + '">' + esc(name) + '</span>'; }
  function curTeam(S) { return S.teams[S.ti % S.teams.length]; }
  function secOpt(def) { return { k: 'sec', lab: 'Durée d\'un tour', choices: [{ v: '45', l: '45 s' }, { v: '60', l: '1 min' }, { v: '90', l: '1 min 30' }], def: def || '60' }; }
  function split(s) { return String(s).split('|'); }

  // =====================================================================================================
  // 9. DEVINE LE MOT : faire deviner sans dire les mots interdits
  // =====================================================================================================
  var TABOU = ('Pizza|Italie,fromage,four,tomate;Plage|sable,mer,vacances,soleil;Football|ballon,but,match,joueur;Anniversaire|gâteau,bougies,cadeau,fête;Hôpital|médecin,malade,infirmière,soigner;École|élève,professeur,classe,cours;' +
    'Chocolat|cacao,sucre,noir,barre;Vélo|roues,pédaler,guidon,selle;Cinéma|film,écran,salle,popcorn;Neige|froid,hiver,blanc,ski;Pirate|bateau,trésor,mer,perroquet;Dentiste|dents,bouche,soigner,brosse;' +
    'Boulangerie|pain,baguette,croissant,boulanger;Pluie|eau,nuage,parapluie,goutte;Piscine|nager,eau,plonger,maillot;Voiture|roues,conduire,moteur,route;Ordinateur|clavier,écran,souris,internet;Téléphone|appeler,portable,sonner,numéro;' +
    'Noël|sapin,cadeau,père,neige;Camping|tente,nature,feu,dormir;Pompier|feu,camion,incendie,casque;Jardin|fleurs,herbe,plante,tondre;Musique|chanson,instrument,note,écouter;Dragon|feu,ailes,cracher,légende;' +
    'Vampire|sang,dents,nuit,cape;Robot|machine,métal,intelligence,futur;Girafe|cou,long,Afrique,animal;Fantôme|peur,drap,hanté,esprit;Sorcière|balai,magie,chapeau,potion;Volcan|lave,éruption,montagne,feu;' +
    'Espace|étoiles,fusée,planète,astronaute;Magicien|tour,baguette,chapeau,magie;Mariage|robe,époux,église,bague;Spaghetti|pâtes,sauce,Italie,fourchette;Tennis|raquette,balle,filet,court;Miroir|reflet,glace,regarder,visage;' +
    'Réveil|dormir,sonner,matin,heure;Parapluie|pluie,eau,ouvrir,protéger;Bibliothèque|livres,lire,silence,emprunter;Lunettes|yeux,voir,verres,nez;Fromage|lait,vache,odeur,camembert;Crocodile|dents,rivière,vert,reptile;' +
    'Tracteur|ferme,agriculteur,champ,roues;Château|roi,prince,tour,princesse;Escalier|marches,monter,descendre,rampe;Montagne|sommet,neige,randonnée,haute;Hamburger|pain,viande,frites,fast-food;Savon|laver,mousse,mains,bain;' +
    'Cirque|clown,chapiteau,acrobate,animaux;Pompe|essence,gonfler,vélo,air;Cuisine|manger,cuisinier,recette,four;Montre|poignet,heure,bracelet,aiguilles').split(';').map(function (x) {
    var p = x.split('|'); return { m: p[0], i: p[1].split(',') };
  });
  function ready9(S) { S.ph = 'ready'; S.tf = 0; S.tfa = 0; S.tm = null; S.buzz = null; }
  function card9(S) { return S.deck[S.ci % S.deck.length]; }
  function found9(S, ok) {
    var t = curTeam(S);
    if (ok) { S.tf++; U.add(t, 1); U.fx('good'); } else { S.tfa++; U.add(t, -1); U.fx('bad'); }
    S.ci++; U.hub.open();
  }
  SALLE.register(9, {
    title: 'Devine le mot', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'tours', lab: 'Tours de jeu par équipe', choices: ['1', '2', '3'], def: '2' }, secOpt('60')],
    init: function (S) { S.ti = 0; S.deck = U.shuffle(TABOU.slice()); S.ci = 0; ready9(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Tour ' + Math.min(S.ti + 1, S.teams.length * (+S.cfg.tours || 2)) + '/' + S.teams.length * (+S.cfg.tours || 2); },
    press: function (S, t) {
      if (S.ph !== 'run') return false;
      found9(S, t.bz === curTeam(S).bz);
      return true;
    },
    tick: function (S, n) {
      if (S.ph === 'run' && n >= S.tm.end) { S.ph = 'rev'; S.tm = { auto: n + 12000 }; U.fx('ding'); U.hub.close(); return true; }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return SALLE._games[9].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (a === 'go' && S.ph === 'ready') { S.ph = 'run'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 60) * 1000 }; U.fx('go'); U.hub.open(); return true; }
      if (S.ph === 'run') {
        if (a === 'ok') { found9(S, true); return true; }
        if (a === 'ko') { found9(S, false); return true; }
        if (a === 'skip') { S.ci++; return true; }
      }
      if (a === 'next' && S.ph === 'rev') { S.ti++; if (S.ti >= S.teams.length * (+S.cfg.tours || 2)) finish(S); else ready9(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, t = curTeam(S);
      if (S.ph === 'ready') return { now: '<b>Au tour de ' + esc(t.name) + '</b><br>Le joueur qui décrit prend le téléphone : la carte s\'affichera ici.', main: R.main('Lancer le chrono', 'le joueur lit la carte et fait deviner', 'g:go'), nobanner: true, noRearm: true };
      if (S.ph === 'run') {
        var c = card9(S);
        return {
          now: '<b>' + esc(t.name) + '</b> fait deviner · <b data-cd="' + S.tm.end + '"></b> s<br>✔ ' + S.tf + ' · fautes ' + S.tfa,
          ans: R.ans('Carte (que le joueur qui décrit voit)', '<span style="font-size:1.5em"><b>' + esc(c.m) + '</b></span><br><span class="mut">Interdits : ' + c.i.map(esc).join(' · ') + '</span>'),
          judge: R.judge('✔ Trouvé', '✘ Mot interdit (−1)'), second: R.sec('Passer la carte', 'g:skip'), nobanner: true, noRearm: true
        };
      }
      return { now: '<b>Tour terminé : ' + S.tf + ' mot' + (S.tf > 1 ? 's' : '') + ' trouvé' + (S.tf > 1 ? 's' : '') + '</b>' + (S.tfa ? ', ' + S.tfa + ' faute' + (S.tfa > 1 ? 's' : '') : ''), main: R.main('Tour suivant', 'sinon il part tout seul', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      var t = S.ti < S.teams.length * (+S.cfg.tours || 2) ? curTeam(S) : S.teams[0];
      return { ph: S.ph, tm: S.tm, bz: t.bz, nm: t.name, tf: S.tf, tfa: S.tfa, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var head = '<div class="td-who">' + who(s.bz, s.nm) + '</div>';
      if (s.ph === 'ready') return head + '<div class="sl-bs">fait deviner le mot</div>';
      if (s.ph === 'run') return head + '<div class="td-n"><b>' + s.tf + '</b><small>trouvé' + (s.tf > 1 ? 's' : '') + '</small></div>' + (s.tfa ? '<div class="td-f">' + '✘'.repeat(Math.min(6, s.tfa)) + '</div>' : '') + U.timerBar(s.tm.t0, s.tm.end);
      return head + '<div class="td-n"><b>' + s.tf + '</b><small>mot' + (s.tf > 1 ? 's' : '') + ' trouvé' + (s.tf > 1 ? 's' : '') + '</small></div>' + (s.tfa ? '<div class="td-f">' + s.tfa + ' faute' + (s.tfa > 1 ? 's' : '') + '</div>' : '');
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(9, {
    keys: ['tours'], grid: function () { return { tours: rg_(1, 6) }; },
    est: function (c, nb) { return (+c.tours || 2) * (nb || 3) * ((+c.sec || 60) + 25) + 10; },
    sum: function (c) { return c.tours + ' tour' + (+c.tours > 1 ? 's' : '') + ' par équipe'; }
  });

  // =====================================================================================================
  // 10. DESSIN : un joueur dessine sur papier, les autres devinent (une seule tentative chacun)
  // =====================================================================================================
  var DESS = {
    1: 'soleil,maison,fleur,chat,arbre,voiture,bateau,poisson,bonhomme de neige,ballon,lune,étoile,cœur,avion,vélo,parapluie,clé,chaussure,chapeau,fusée,pomme,escargot,chien,lunettes'.split(','),
    2: 'girafe,château,pirate,fantôme,tour Eiffel,guitare,dragon,pizza,robot,sirène,volcan,pont,feu d\'artifice,tente,requin,montgolfière,cactus,horloge,trampoline,pingouin,pyramide,moulin,train,hérisson'.split(','),
    3: 'embouteillage,anniversaire,tempête,plongeur,apiculteur,fête foraine,marché de Noël,orchestre,tremblement de terre,cascadeur,déménagement,randonnée,pique-nique,course de relais,dentiste,coup de soleil,carnaval,vendanges,cambriolage,fusée sur la Lune'.split(',')
  };
  function word10(S) {
    var lv = S.cfg.diff === 'Facile' ? [1] : S.cfg.diff === 'Moyen' ? [2] : S.cfg.diff === 'Difficile' ? [3] : [1, 2, 3];
    var pool = [];
    lv.forEach(function (l) { DESS[l].forEach(function (w) { if (!S.usedW[w]) pool.push(w); }); });
    if (!pool.length) { S.usedW = {}; lv.forEach(function (l) { pool = pool.concat(DESS[l]); }); }
    var w = U.pick(pool); S.usedW[w] = 1; return w;
  }
  function ready10(S) { S.ph = 'ready'; S.word = word10(S); S.lock = {}; S.buzz = null; S.lock[curTeam(S).bz] = 1; S.tm = null; S.sol = null; }
  function run10(S, ms) { S.ph = 'run'; S.buzz = null; S.tm = { t0: now(), end: now() + ms }; U.hub.open(); }
  SALLE.register(10, {
    title: 'Dessin', min: 2, max: 5,
    opts: [{ k: 'tours', lab: 'Tours de jeu par équipe', choices: ['1', '2', '3'], def: '2' },
      { k: 'diff', lab: 'Difficulté des mots', choices: ['Facile', 'Moyen', 'Difficile', 'Mélangé'], def: 'Mélangé' },
      { k: 'sec', lab: 'Temps pour dessiner', choices: [{ v: '60', l: '1 min' }, { v: '90', l: '1 min 30' }, { v: '120', l: '2 min' }], def: '90' }],
    init: function (S) { S.ti = 0; S.usedW = {}; ready10(S); },
    sub: function (S) { var n = S.teams.length * (+S.cfg.tours || 2); return S.ph === 'end' ? 'Résultats' : 'Dessin ' + Math.min(S.ti + 1, n) + '/' + n; },
    press: function (S, t, n) {
      if (S.ph !== 'run' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.ph = 'ans'; S.rest = Math.max(1500, S.tm.end - n); S.tm = { t0: S.tm.t0, end: S.tm.end, ans: n + 15000 };
      return true;
    },
    unbuzz: function (S) { run10(S, S.rest || 10000); },
    tick: function (S, n) {
      var g = SALLE._games[10];
      if (S.ph === 'run' && n >= S.tm.end) { S.ph = 'rev'; S.sol = null; S.tm = { auto: n + 10000 }; U.fx('ding'); return true; }
      if (S.ph === 'ans' && n >= S.tm.ans) return g.act(S, 'ko');
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'go' && S.ph === 'ready') { run10(S, (+S.cfg.sec || 90) * 1000); U.fx('go'); return true; }
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, 2); U.add(curTeam(S), 1); S.sol = t.bz; S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 10000 }; U.fx('good'); U.hub.close(); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        S.lock[t.bz] = 1; U.fx('bad');
        if (S.teams.some(function (x) { return !U.locked(x); })) run10(S, S.rest || 10000); else { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 10000 }; }
        return true;
      }
      if (a === 'skip' && (S.ph === 'run' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 10000 }; return true; }
      if (a === 'next' && S.ph === 'rev') { S.ti++; if (S.ti >= S.teams.length * (+S.cfg.tours || 2)) finish(S); else ready10(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, d = curTeam(S), ans = R.ans('Mot à dessiner (que le dessinateur voit)', '<span style="font-size:1.6em"><b>' + esc(S.word) + '</b></span>');
      if (S.ph === 'ready') return { now: '<b>' + esc(d.name) + ' dessine.</b><br>Le dessinateur lit le mot, les autres ne regardent pas.', ans: ans, main: R.main('Lancer le chrono', 'le dessinateur dessine sur papier', 'g:go'), nobanner: true, noRearm: true };
      if (S.ph === 'run') return { now: '<b>' + esc(d.name) + ' dessine</b> · <b data-cd="' + S.tm.end + '"></b> s<br>Une équipe a trouvé ? Touche sa couleur.', tiles: true, ans: ans, second: R.sec('Passer ce mot', 'g:skip') };
      if (S.ph === 'ans') return { now: '<b>Une équipe propose sa réponse</b> (une seule fois).', judge: R.judge('✔ Juste (+2, dessinateur +1)', '✘ Faux'), ans: ans, second: R.sec('Passer ce mot', 'g:skip') };
      return { now: '<b>Le mot était : ' + esc(S.word) + '</b>', main: R.main('Dessin suivant', 'sinon il part tout seul', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      var t = S.ti < S.teams.length * (+S.cfg.tours || 2) ? curTeam(S) : S.teams[0];
      return { ph: S.ph, tm: S.tm, bz: t.bz, nm: t.name, word: S.ph === 'rev' ? S.word : null, sol: S.sol, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var head = '<div class="ds-who">' + who(s.bz, s.nm) + '</div><div class="sl-bs">dessine</div>';
      if (s.ph === 'ready') return head + '<div class="ds-pen">✏️</div>';
      if (s.ph === 'run') return head + '<div class="ds-pen">✏️</div>' + U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') return head + '<div class="sl-big">?</div>' + U.timerBar(s.tm.t0, s.tm.ans);
      return head + '<div class="sl-ba">' + esc(s.word) + '</div>';
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(10, {
    keys: ['tours'], grid: function () { return { tours: rg_(1, 6) }; },
    est: function (c, nb) { return (+c.tours || 2) * (nb || 3) * ((+c.sec || 90) * 0.55 + 30) + 10; },
    sum: function (c) { return c.tours + ' tour' + (+c.tours > 1 ? 's' : '') + ' par équipe'; }
  });

  // =====================================================================================================
  // 11. TROIS MANCHES, MÊMES CARTES : décrire, un seul mot, mime
  // =====================================================================================================
  var CARTES = ('Tour Eiffel,Père Noël,Pizza,Dinosaure,Cow-boy,Pirate,Astronaute,Dentiste,Karaoké,Trampoline,Moustique,Escargot,Pingouin,Hérisson,Marathon,Crêpe,Barbecue,Montgolfière,Château de sable,Cirque,' +
    'Magicien,Clown,Pompier,Cuisinier,Chewing-gum,Parapluie,Réveil,Mariage,Anniversaire,Vacances,Piscine,Sieste,Selfie,Karaté,Guitare,Piano,Lunettes,Moto,Hélicoptère,Volcan,Tempête,Bonhomme de neige,Plage,Camping,Fantôme,Vampire,' +
    'Sorcière,Sirène,Dragon,Robot,Zombie,Bibliothèque,Boulanger,Facteur,Chef d\'orchestre,Zèbre,Kangourou,Père Fouettard,Roi Soleil').split(',');
  var RULES11 = [['Décris', 'Décris librement, sans dire le nom de la carte'], ['Un seul mot', 'Un seul mot par carte'], ['Mime', 'Mime, sans un mot']];
  function ready11(S) { S.ph = 'ready'; S.tf = 0; S.tm = null; }
  function fill11(S) { S.rem = U.shuffle(S.pick.slice()); }
  SALLE.register(11, {
    title: 'Trois manches, mêmes cartes', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de cartes', choices: ['8', '12', '16'], def: '12' }, secOpt('60')],
    init: function (S) { S.rd = 0; S.ti = 0; S.pick = U.shuffle(CARTES.slice()).slice(0, +S.cfg.n || 12); S.byT = {}; fill11(S); ready11(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Manche ' + Math.min(S.rd + 1, 3) + '/3 · ' + RULES11[Math.min(S.rd, 2)][0]; },
    press: function (S, t) {
      if (S.ph !== 'run' || t.bz !== curTeam(S).bz) return false;
      return SALLE._games[11].act(S, 'ok');
    },
    tick: function (S, n) {
      if (S.ph === 'run' && n >= S.tm.end) { S.ph = 'turn'; S.tm = { auto: n + 9000 }; U.fx('ding'); U.hub.close(); return true; }
      if ((S.ph === 'turn' || S.ph === 'rr') && S.tm.auto && n >= S.tm.auto) return SALLE._games[11].act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (a === 'go' && S.ph === 'ready') { S.ph = 'run'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 60) * 1000 }; U.fx('go'); U.hub.open(); return true; }
      if (S.ph === 'run') {
        if (a === 'ok') {
          U.add(curTeam(S), 1); S.tf++; S.rem.shift(); U.fx('good'); U.hub.open();
          if (!S.rem.length) { S.ph = 'rr'; S.tm = { auto: now() + 12000 }; U.fx('win'); U.hub.close(); }
          return true;
        }
        if (a === 'skip' && S.rem.length > 1) { S.rem.push(S.rem.shift()); return true; }
      }
      if (a === 'next' && S.ph === 'turn') { S.ti++; ready11(S); return true; }
      if (a === 'next' && S.ph === 'rr') {
        S.rd++; S.ti++;
        if (S.rd >= 3) finish(S); else { fill11(S); ready11(S); }
        return true;
      }
      return false;
    },
    admin: function (S) {
      var R = U.rc, t = curTeam(S), ru = RULES11[Math.min(S.rd, 2)];
      if (S.ph === 'ready') return { now: '<b>Manche ' + (S.rd + 1) + ' : ' + esc(ru[1]) + '.</b><br>Au tour de ' + esc(t.name) + ' · ' + S.rem.length + ' carte' + (S.rem.length > 1 ? 's' : '') + ' à faire deviner.', main: R.main('Lancer le chrono', 'le joueur prend le téléphone', 'g:go'), nobanner: true, noRearm: true };
      if (S.ph === 'run') {
        return {
          now: '<b>' + esc(t.name) + '</b> · <b data-cd="' + S.tm.end + '"></b> s · ' + S.rem.length + ' restante' + (S.rem.length > 1 ? 's' : '') + '<br>' + esc(ru[1]),
          ans: R.ans('Carte (que le joueur voit)', '<span style="font-size:1.6em"><b>' + esc(S.rem[0]) + '</b></span>'),
          main: R.main('✔ Trouvé', 'carte suivante', 'g:ok'), second: S.rem.length > 1 ? R.sec('Passer (elle reviendra)', 'g:skip') : '', nobanner: true, noRearm: true
        };
      }
      if (S.ph === 'turn') return { now: '<b>Temps écoulé : ' + S.tf + ' trouvée' + (S.tf > 1 ? 's' : '') + '.</b><br>Il reste ' + S.rem.length + ' carte' + (S.rem.length > 1 ? 's' : '') + '.', main: R.main('Équipe suivante', 'sinon ça part tout seul', 'g:next'), nobanner: true, noRearm: true };
      return { now: '<b>Manche ' + (S.rd + 1) + ' terminée : toutes les cartes sont trouvées.</b>', main: R.main(S.rd >= 2 ? 'Terminer' : 'Manche suivante', 'mêmes cartes, règle plus dure', 'g:next'), nobanner: true, noRearm: true };
    },
    view: function (S) {
      var t = curTeam(S), ru = RULES11[Math.min(S.rd, 2)];
      return { ph: S.ph, tm: S.tm, bz: t.bz, nm: t.name, rd: S.rd, rule: ru[0], long: ru[1], left: S.rem.length, tot: S.pick.length, tf: S.tf, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var rule = '<div class="tm-rule"><span>Manche ' + (s.rd + 1) + '</span><b>' + esc(s.rule) + '</b></div>';
      if (s.ph === 'ready') return rule + '<div class="td-who">' + who(s.bz, s.nm) + '</div><div class="sl-bs">' + esc(s.long) + '</div>';
      if (s.ph === 'run') return rule + '<div class="td-who">' + who(s.bz, s.nm) + '</div><div class="td-n"><b>' + s.tf + '</b><small>sur ce tour · ' + s.left + ' en jeu</small></div>' + U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'turn') return rule + '<div class="td-who">' + who(s.bz, s.nm) + '</div><div class="td-n"><b>' + s.tf + '</b><small>carte' + (s.tf > 1 ? 's' : '') + ' trouvée' + (s.tf > 1 ? 's' : '') + '</small></div>';
      return rule + '<div class="sl-ba">Manche terminée</div>';
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(11, {
    keys: ['n'], grid: function () { return { n: rg_(6, 30) }; },
    est: function (c, nb) { return (+c.n || 12) * 3 * 11 + 3 * 25 + 10; },
    sum: function (c) { return c.n + ' cartes, 3 manches'; }
  });

  // =====================================================================================================
  // 12. MINI-JEUX DÉJANTÉS : une roulette choisit le prochain mini-jeu
  // =====================================================================================================
  var DEFIS = ['Imite un animal de la ferme, sans un mot', 'Chante le refrain d\'une chanson en chuchotant', 'Fais rire l\'animateur sans le toucher', 'Raconte ta journée en parlant comme un robot', 'Fais une statue de super-héros pendant 10 secondes',
    'Dis l\'alphabet à l\'envers le plus loin possible', 'Mime un métier, les autres devinent', 'Parle avec l\'accent d\'un pirate pendant 20 secondes', 'Cite 8 animaux qui commencent par une lettre tirée au hasard', 'Danse comme si le sol était brûlant',
    'Fais un compliment très exagéré à l\'équipe voisine', 'Dis « les chaussettes de l\'archiduchesse » 3 fois vite', 'Marche comme un mannequin sur un podium', 'Fais le bruit d\'un objet de la maison', 'Compte jusqu\'à 20 en changeant de voix à chaque nombre',
    'Invente un slogan pour vendre une brosse à dents', 'Fais deviner un film en le mimant', 'Parle sans fermer la bouche pendant 15 secondes', 'Fais la grimace la plus effrayante possible', 'Raconte une blague (ou essaie)',
    'Fais semblant d\'être un bébé qui découvre un citron', 'Cite 5 capitales en 10 secondes', 'Épelle ton prénom en dansant', 'Fais une pub de télé pour un caillou'];
  var DUELS = ['Qui cite le plus de fruits en 15 secondes ?', 'Qui tient le plus longtemps sur un pied ?', 'Qui fait la meilleure imitation de chat ?', 'Qui reste sérieux le plus longtemps face à l\'autre ?', 'Qui cite le plus de pays en 15 secondes ?',
    'Qui dessine le plus beau soleil les yeux fermés ?', 'Qui a la plus grosse voix de monstre ?', 'Qui cite le plus de métiers en 15 secondes ?', 'Qui retient sa respiration le plus longtemps ?', 'Qui fait le meilleur cri de victoire ?',
    'Qui cite le plus de couleurs en 10 secondes ?', 'Qui fait la plus longue phrase sans respirer ?', 'Qui imite le mieux un président en colère ?', 'Qui trouve le plus de mots qui riment avec « chat » ?', 'Qui fait la meilleure tête de poisson ?'];
  var FM = { defi: ['Défi', '🎯'], duel: ['Duel', '⚔️'], rapide: ['Réflexe', '⚡'], mitrail: ['Mitraillette', '🔥'] };
  function spin12(S) {
    var keys = Object.keys(FM).filter(function (k) { return k !== S.last; });
    S.f = U.pick(keys); S.last = S.f; S.ph = 'spin'; S.tm = { auto: now() + 3200 }; S.lock = {}; S.cnt = {}; S.res = null; S.buzz = null; S.sol = null; S.go = 0;
    var all = S.teams;
    if (S.f === 'defi') { S.tt = U.pick(all).bz; S.txt = U.pick(DEFIS); }
    if (S.f === 'duel') { var two = U.shuffle(all.slice()).slice(0, 2); S.dd = [two[0].bz, two[1].bz]; S.txt = U.pick(DUELS); }
    U.hub.close();
  }
  function play12(S, n) {
    S.ph = 'play';
    if (S.f === 'defi') S.tm = { t0: n, end: n + 30000 };
    else if (S.f === 'duel') S.tm = { t0: n, end: n + 30000 };
    else if (S.f === 'rapide') S.tm = { t0: n, go: n + U.rnd(2500, 6000), end: n + 20000 };
    else S.tm = { t0: n, end: n + 6000 };
    S.cnt = {}; U.hub.open();
  }
  function rev12(S, msg) { S.ph = 'rev'; S.res = msg || S.res; S.tm = { auto: now() + 5500 }; U.hub.close(); }
  SALLE.register(12, {
    title: 'Mini-jeux déjantés', min: 2, max: 5, noBuzzFx: true,
    opts: [{ k: 'n', lab: 'Nombre de manches', choices: ['4', '6', '8', '10'], def: '6' }],
    init: function (S) { S.rn = 0; S.last = null; spin12(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Manche ' + Math.min(S.rn + 1, +S.cfg.n) + '/' + S.cfg.n; },
    press: function (S, t, n) {
      if (S.ph !== 'play') return false;
      if (S.f === 'rapide') {
        if (U.locked(t)) return false;
        if (n < S.tm.go) { S.lock[t.bz] = 1; U.add(t, -1); U.fx('bad'); if (!S.teams.some(function (x) { return !U.locked(x); })) rev12(S, 'Tout le monde a été trop pressé !'); return true; }
        U.add(t, 2); S.sol = t.bz; U.fx('good'); rev12(S, t.name + ' est le plus rapide (+2)'); return true;
      }
      if (S.f === 'mitrail') { S.cnt[t.bz] = (S.cnt[t.bz] || 0) + 1; S.dirty = 1; return false; }
      if (S.f === 'duel' && S.dd.indexOf(t.bz) >= 0) { U.add(t, 2); S.sol = t.bz; U.fx('good'); rev12(S, t.name + ' gagne le duel (+2)'); return true; }
      return false;
    },
    tick: function (S, n) {
      var g = SALLE._games[12];
      if (S.ph === 'spin' && n >= S.tm.auto) { play12(S, n); U.fx('go'); return true; }
      if (S.ph === 'play') {
        if (S.f === 'rapide' && S.tm.go && n >= S.tm.go && !S.go) { S.go = 1; U.fx('beep2'); return true; }
        if (n >= S.tm.end) {
          if (S.f === 'mitrail') {
            var ord = S.teams.slice().sort(function (a, b) { return (S.cnt[b.bz] || 0) - (S.cnt[a.bz] || 0); });
            if (ord.length && (S.cnt[ord[0].bz] || 0) > 0) { U.add(ord[0], 2); S.sol = ord[0].bz; if (ord[1] && (S.cnt[ord[1].bz] || 0) > 0) U.add(ord[1], 1); }
            S.dirty = 0; U.fx('win'); rev12(S, ord.length && (S.cnt[ord[0].bz] || 0) > 0 ? ord[0].name + ' remporte la mitraillette (+2)' : 'Personne n\'a appuyé');
          } else { U.fx('ding'); rev12(S, 'Temps écoulé'); }
          return true;
        }
        if (S.dirty) { S.dirty = 0; return true; }
      }
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
      return false;
    },
    act: function (S, a) {
      if (S.ph === 'play' && S.f === 'defi') {
        var t = U.teamBz(S.tt);
        if (a === 'ok') { U.add(t, 2); S.sol = t.bz; U.fx('good'); rev12(S, t.name + ' réussit le défi (+2)'); return true; }
        if (a === 'ko') { U.fx('bad'); rev12(S, 'Défi raté, pas de point'); return true; }
      }
      if (S.ph === 'play' && S.f === 'duel' && a === 'skip') { rev12(S, 'Match nul'); return true; }
      if (a === 'next' && S.ph === 'rev') { S.rn++; S.go = 0; if (S.rn >= +S.cfg.n) finish(S); else spin12(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, f = FM[S.f] || ['', ''];
      if (S.ph === 'spin') return { now: '<b>La roulette tourne…</b>', nobanner: true, noRearm: true };
      if (S.ph === 'rev') return { now: '<b>' + esc(S.res || '') + '</b>', main: R.main('Manche suivante', 'sinon elle part toute seule', 'g:next'), nobanner: true, noRearm: true };
      if (S.f === 'defi') return { now: '<b>Défi pour ' + esc(U.teamBz(S.tt).name) + '</b><br>« ' + esc(S.txt) + ' »', judge: R.judge('✔ Réussi (+2)', '✘ Raté'), nobanner: true, noRearm: true };
      if (S.f === 'duel') return { now: '<b>Duel : ' + esc(U.teamBz(S.dd[0]).name) + ' contre ' + esc(U.teamBz(S.dd[1]).name) + '</b><br>« ' + esc(S.txt) + ' »<br>Touche la couleur du gagnant.', tiles: true, tilesLab: 'Qui gagne le duel ?', second: R.sec('Match nul', 'g:skip'), nobanner: true, noRearm: true };
      if (S.f === 'rapide') return { now: '<b>Réflexe :</b> le premier qui appuie après le signal gagne. Trop tôt : −1.', tiles: true, tilesLab: 'Touche la couleur qui appuie', nobanner: true, noRearm: true };
      return { now: '<b>Mitraillette :</b> appuyez le plus de fois possible ! <b data-cd="' + S.tm.end + '"></b> s', tiles: true, tilesLab: 'Touche une couleur pour compter un appui', nobanner: true, noRearm: true };
    },
    view: function (S) {
      var tt = S.f === 'defi' ? U.teamBz(S.tt) : null;
      return { ph: S.ph, f: S.f, tm: S.tm, txt: S.txt, tt: tt && { bz: tt.bz, n: tt.name }, dd: S.dd && S.dd.map(function (b) { var q = U.teamBz(b); return { bz: b, n: q ? q.name : '' }; }), cnt: S.cnt, res: S.res, sol: S.sol, go: S.ph === 'play' && S.f === 'rapide' && S.tm.go ? S.tm.go : 0, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null, wheel: Object.keys(FM).map(function (k) { return FM[k]; }) };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var fm = FM[s.f];
      if (s.ph === 'spin') {
        return '<div class="mj-wheel">' + s.wheel.map(function (w, i) { return '<div class="mj-seg" style="animation-delay:' + (i * 0.2).toFixed(1) + 's"><span>' + w[1] + '</span><b>' + esc(w[0]) + '</b></div>'; }).join('') + '</div><div class="sl-bs">La roulette tourne…</div>';
      }
      var head = '<div class="mj-tag">' + fm[1] + ' ' + esc(fm[0]) + '</div>';
      if (s.ph === 'rev') return head + '<div class="sl-ba">' + esc(s.res || '') + '</div>';
      if (s.f === 'defi') return head + '<div class="td-who">' + who(s.tt.bz, s.tt.n) + '</div><div class="sl-bq">' + esc(s.txt) + '</div>' + U.timerBar(s.tm.t0, s.tm.end);
      if (s.f === 'duel') return head + '<div class="mj-vs">' + who(s.dd[0].bz, s.dd[0].n) + ' <i>contre</i> ' + who(s.dd[1].bz, s.dd[1].n) + '</div><div class="sl-bq">' + esc(s.txt) + '</div>' + U.timerBar(s.tm.t0, s.tm.end);
      if (s.f === 'rapide') return head + '<div class="mj-go" data-go="' + s.go + '">' + (now() >= s.go ? 'MAINTENANT !' : 'Attendez…') + '</div>';
      var top = Math.max.apply(null, [1].concat(v.teams.map(function (t) { return s.cnt[t.bz] || 0; })));
      return head + '<div class="rm-cols">' + v.teams.map(function (t) { var c = s.cnt[t.bz] || 0; return '<div class="rm-col" style="--pc:' + U.BZC[t.bz].hex + '"><b>' + c + '</b><div class="rm-bar" style="height:' + Math.round(100 * c / Math.max(24, top)) + '%"></div><small>' + esc(t.n) + '</small></div>'; }).join('') + '</div>' + U.timerBar(s.tm.t0, s.tm.end);
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.timing(12, {
    keys: ['n'], grid: function () { return { n: rg_(3, 30) }; },
    est: function (c) { return (+c.n || 6) * 50 + 10; },
    sum: function (c) { return c.n + ' manches'; }
  });

  // =====================================================================================================
  // 13. SPÉCIAL FAMILLE : citations et photos de la famille, à qui sont-elles ?
  // =====================================================================================================
  function cards13(txt) {
    var out = [];
    String(txt || '').split(/\n+/).forEach(function (l, i) {
      var p = l.split('|'), a = (p[0] || '').trim(), b = p.slice(1).join('|').trim();
      if (a && b) out.push({ id: 'f' + i, q: a, a: b, img: /^(https?:\/\/|data:image\/)/i.test(a) });
    });
    return out;
  }
  function ask13(S, keepLock) {
    if (!keepLock) S.lock = {};
    S.buzz = null; S.ph = 'ask'; S.tm = { t0: now(), end: now() + (+S.cfg.sec || 20) * 1000 }; U.hub.open();
  }
  SALLE.register(13, {
    title: 'Spécial famille', min: 2, max: 5,
    opts: [
      { k: 'txt', lab: 'Tes cartes de famille', area: true, def: '', ph: 'Une carte par ligne : la phrase, une barre |, puis la personne.\nExemple :\nIl faut toujours garder son sang-froid | Papi\nAdresse d\'une photo (https://…) | Mamie à 5 ans',
        info: function (o) { var n = cards13(o.txt).length; return n ? n + ' carte' + (n > 1 ? 's' : '') + ' prête' + (n > 1 ? 's' : '') + '.' : 'Aucune carte pour l\'instant.'; },
        help: 'Chaque ligne : la phrase (ou l\'adresse d\'une photo), une barre |, puis la bonne réponse. Les cartes sont gardées pour la prochaine fois.' },
      { k: 'sec', lab: 'Temps pour buzzer et répondre', choices: [{ v: '12', l: '12 s' }, { v: '20', l: '20 s' }, { v: '30', l: '30 s' }], def: '20' }],
    optCheck: function (o, k) {
      if (k !== 'txt') return null;
      var n = cards13(o.txt).length;
      return n < 3 ? 'Écris au moins 3 cartes, une par ligne : la phrase, une barre | puis la personne. Pour l\'instant : ' + n + '.' : null;
    },
    init: function (S) { S.items = U.shuffle(cards13(S.cfg.txt)); S.i = 0; ask13(S); },
    sub: function (S) { return S.ph === 'end' ? 'Résultats' : 'Carte ' + Math.min(S.i + 1, S.items.length) + '/' + S.items.length; },
    press: function (S, t) {
      if (S.ph !== 'ask' || S.buzz || U.locked(t)) return false;
      U.grab(t); S.ph = 'ans'; S.tm = { t0: now(), ans: now() + (+S.cfg.sec || 20) * 1000 };
      return true;
    },
    unbuzz: function (S) { ask13(S, true); },
    tick: function (S, n) {
      var g = SALLE._games[13];
      if (S.ph === 'ask' && n >= S.tm.end) { S.ph = 'rev'; S.tm = { auto: n + 6000 }; U.fx('ding'); return true; }
      if (S.ph === 'ans' && n >= S.tm.ans) return g.act(S, 'ko');
      if (S.ph === 'rev' && S.tm.auto && n >= S.tm.auto) return g.act(S, 'next');
      return false;
    },
    act: function (S, a) {
      var t = S.buzz && U.teamBz(S.buzz.bz);
      if (a === 'ok' && S.ph === 'ans' && t) { U.add(t, 1); S.ph = 'rev'; S.tm = { auto: now() + 6000 }; U.fx('good'); return true; }
      if (a === 'ko' && S.ph === 'ans' && t) {
        U.add(t, -1); S.lock[t.bz] = 1; S.buzz = null; U.fx('bad');
        if (S.teams.some(function (x) { return !U.locked(x); })) ask13(S, true); else { S.ph = 'rev'; S.tm = { auto: now() + 6000 }; }
        return true;
      }
      if (a === 'skip' && (S.ph === 'ask' || S.ph === 'ans')) { S.buzz = null; S.ph = 'rev'; S.tm = { auto: now() + 6000 }; return true; }
      if (a === 'next' && S.ph === 'rev') { S.buzz = null; S.i++; if (S.i >= S.items.length) finish(S); else ask13(S); return true; }
      return false;
    },
    admin: function (S) {
      var R = U.rc, it = S.items[S.i] || { q: '', a: '' }, shown = it.img ? '(photo)' : '« ' + esc(it.q) + ' »', ans = R.ans('', '<b>' + esc(it.a) + '</b>');
      if (S.ph === 'ask') return { now: shown + '<br><b>Qui est-ce ?</b> · encore <b data-cd="' + S.tm.end + '"></b> s', tiles: true, ans: ans, second: R.sec('Passer la carte', 'g:skip') };
      if (S.ph === 'ans') return { now: shown + '<br><b>Une équipe répond.</b>', judge: R.judge('✔ Juste', '✘ Faux (−1)'), ans: ans, second: R.sec('Passer la carte', 'g:skip') };
      return { now: shown + '<br><b>C\'était : ' + esc(it.a) + '</b>', main: R.main('Carte suivante', 'sinon elle part toute seule', 'g:next'), ans: ans };
    },
    view: function (S) {
      var it = S.items[S.i] || { q: '', a: '' };
      return { ph: S.ph, q: it.q, img: !!it.img, a: S.ph === 'rev' ? it.a : null, tm: S.tm, order: S.ph === 'end' ? orderOf(S, scoreRank(S)) : null };
    },
    screen: function (v) {
      var s = v.st;
      if (s.ph === 'end') return endScreen(v, s.order);
      var h = s.img ? '<div class="fm-photo"><img src="' + esc(s.q) + '" alt=""></div>' : '<div class="fm-quote">« ' + esc(s.q) + ' »</div>';
      if (s.ph === 'ask') h += U.timerBar(s.tm.t0, s.tm.end);
      if (s.ph === 'ans') h += U.timerBar(s.tm.t0, s.tm.ans);
      if (s.ph === 'rev') h += '<div class="sl-ba">' + esc(s.a) + '</div>';
      return h;
    },
    rank: function (S) { return scoreRank(S); }
  });
  SALLE.gen = SALLE.gen || {}; SALLE.gen.fam = cards13; SALLE.gen.tabou = TABOU; SALLE.gen.dess = DESS;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
