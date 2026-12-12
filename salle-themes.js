/* Salle de jeux : un habillage par jeu, dans l'esprit de vraies applications.
   Aucun décor imité (papier, bois, punaises) : des surfaces plates, des cartes, des bordures fines, une seule police.
     8  Course au podium  : appli de sport (sombre, orange)
     26 Jeux éclair       : appli d'apprentissage des langues (clair, vert, gros boutons)
     2  Indices qui tombent : messagerie (les indices arrivent comme des messages)
     5  Mot mystère       : jeu de mots du journal (cases blanches, lettres vertes)
     7  Estimation        : réglages iOS sombre (liste groupée, bleu)
     6  Enchères          : site de petites annonces (fiche d'article, prix)
     15 Patate chaude     : minuteur iOS (noir, anneau orange)
   Écrit dans window.SALLE_THEMES_CSS, ajouté par salle.js. Polices dans /fonts (fonctionne hors ligne). */
(function (root) {
  'use strict';

  var FONTS = [
    ['Inter', 'inter-500', 500], ['Inter', 'inter-700', 700], ['Inter', 'inter-800', 800], ['Playfair Display', 'playfair-display-700', 700]
  ].map(function (f) {
    return "@font-face{font-family:'" + f[0] + "';src:url(fonts/" + f[1] + ".woff2) format('woff2');font-weight:" + f[2] + ";font-style:normal;font-display:swap}";
  }).join('');

  // @N = écran du jeu N
  var T = [
    // ---- commun -------------------------------------------------------------------------------------------------------------
    "@A{font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;font-weight:500;font-feature-settings:'tnum' 1;-webkit-font-smoothing:antialiased;border-radius:16px;box-shadow:none;background:var(--bgc);color:var(--ink);padding:clamp(14px,2.4vmin,32px)}",
    '@A.buzzed{outline:clamp(10px,1.6vmin,22px) solid var(--tc);outline-offset:calc(-1 * clamp(10px,1.6vmin,22px))}',
    '@A .sl-gname{font-weight:800;letter-spacing:-.01em}@A .sl-ph{font-weight:700}@A .sl-bq{font-weight:800;letter-spacing:-.02em}@A .sl-ba{font-weight:800}',
    '@A .sl-t{box-shadow:none;transform:none;border-radius:12px}@A .sl-t.lit{box-shadow:none;transform:none}',
    '@A .sl-t .n{display:flex;align-items:center;justify-content:center;gap:.6cqw;font-weight:700}',
    '@A .sl-t .n::before{content:"";flex:none;width:1.5cqh;height:1.5cqh;border-radius:50%;background:var(--tc);box-shadow:0 0 0 .2cqh rgba(128,128,128,.55)}',
    '@A .sl-t.lit .n::before{background:var(--ink2)}',
    '@A .sl-bz{box-shadow:none}',
    '@A .sl-timer{border-radius:999px}@A .sl-timer i{border-radius:999px}',

    // ---- 8 · Course au podium : appli de sport ---------------------------------------------------------------------------------
    '@8{--bgc:#121214;--ink:#f5f5f5;--mut:#9a9aa0;--acc:#fc4c02;--line:#2e2e33;--card:#1c1c1f;--ok:#34c759;--bad:#ff453a}',
    '@8 .sl-gname{font-size:clamp(20px,2.4cqw,40px)}@8 .sl-gname span{color:#fc4c02}',
    '@8 .sl-top{border-bottom:1px solid #2e2e33;padding-bottom:1.4cqh}',
    '@8 .sl-ph,@8 .sl-bs{font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:#9a9aa0;font-size:clamp(12px,1.4cqw,23px)}',
    '@8 .sl-bq{font-size:clamp(28px,4.2cqw,72px)}@8 .sl-ba{color:#fc4c02}',
    '@8 .sl-t{background:#1c1c1f;border:1px solid #2e2e33;border-left:.7cqw solid var(--tc)}@8 .sl-t .n{color:#9a9aa0}@8 .sl-t.lit{background:var(--tc);border-color:var(--tc);color:var(--ink2)}@8 .sl-t.lit .n{color:var(--ink2)}',
    '@8 .sl-timer{height:.9cqh;background:#2e2e33}@8 .sl-timer i{background:#fc4c02}',
    '@8 .sl-podium .b{background:#2a2a2f!important;color:#f5f5f5!important;border-radius:10px 10px 0 0;border-top:.6cqh solid var(--tc)}@8 .sl-podium .p:nth-child(2) .b{background:#fc4c02!important;color:#fff!important;border-top-color:#fff}',
    '@8 .sl-podium .pn{color:#f5f5f5!important;font-weight:700}',

    // ---- 26 · Jeux éclair : appli d'apprentissage ------------------------------------------------------------------------------------
    '@26{--bgc:#ffffff;--ink:#3c3c3c;--mut:#777777;--acc:#58cc02;--line:#e5e5e5;--card:#ffffff;--ok:#58cc02;--bad:#ff4b4b}',
    '@26 .sl-gname{color:#3c3c3c}@26 .sl-ph,@26 .sl-bs{color:#afafaf;font-weight:700;text-transform:uppercase;letter-spacing:.08em}',
    '@26 .sl-bq{background:#fff;border:2px solid #e5e5e5;border-bottom-width:5px;border-radius:2cqh;padding:2cqh 2.4cqw;font-size:clamp(26px,3.6cqw,62px)}',
    '@26 .sl-ba{background:#d7ffb8;color:#58a700;border:2px solid #b8f28b;border-bottom-width:5px;border-radius:2cqh;padding:1.2cqh 2cqw}',
    '@26 .sl-bz{border-radius:2cqh;border-bottom:.6cqh solid rgba(0,0,0,.2)}',
    '@26 .sl-t{background:#fff;color:#3c3c3c;border:2px solid #e5e5e5;border-bottom:5px solid #e5e5e5;border-radius:2cqh}@26 .sl-t .n{color:#777}@26 .sl-t.lit{background:var(--tc);border-color:var(--tc);color:var(--ink2)}@26 .sl-t.lit .n{color:var(--ink2)}',
    '@26 .sl-timer{height:1.8cqh;background:#e5e5e5}@26 .sl-timer i{background:#58cc02}',
    '@26 .sl-podium .b{background:#e5e5e5!important;color:#777!important;border-radius:2cqh 2cqh 0 0}@26 .sl-podium .p:nth-child(2) .b{background:#58cc02!important;color:#fff!important}@26 .sl-podium .pn{color:#3c3c3c!important}',

    // ---- 2 · Indices qui tombent : messagerie ---------------------------------------------------------------------------------------
    '@2{--bgc:#0b141a;--ink:#e9edef;--mut:#8696a0;--acc:#00a884;--line:#2a3942;--card:#202c33;--ok:#00a884;--bad:#f15c6e}',
    '@2 .sl-top{background:#202c33;border-radius:12px;padding:1.4cqh 1.6cqw;align-items:center}',
    '@2 .sl-gname{font-weight:700;display:flex;align-items:center;gap:1cqw;font-size:clamp(18px,2.1cqw,34px)}@2 .sl-gname::before{content:"";width:4.6cqh;height:4.6cqh;border-radius:50%;background:#00a884;flex:none}',
    '@2 .sl-ph{color:#8696a0;font-weight:500}',
    '@2 .sl-bs{background:#182229;color:#8696a0;padding:.6cqh 1.4cqw;border-radius:1cqh;font-weight:500;font-size:clamp(14px,1.7cqw,28px)}',
    '@2 .sl-stage{justify-content:flex-end;padding-bottom:1cqh}',
    '@2 .sl-clues{width:min(74cqw,1200px);gap:1cqh;align-items:flex-start}',
    '@2 .sl-clues .c{background:#202c33;color:#e9edef;border:0;border-radius:0 1.6cqh 1.6cqh 1.6cqh;padding:1.2cqh 1.6cqw;font-weight:500;font-size:clamp(17px,2.2cqw,38px);display:flex;flex-wrap:wrap;align-items:flex-end;gap:0 1.6cqw;width:fit-content;max-width:88%;text-align:left}',
    '@2 .sl-clues .c span{order:1}@2 .sl-clues .c i{order:2;margin-left:auto;min-width:0;font-weight:500;font-size:.55em;color:#8696a0}',
    '@2 .sl-clues .c.no{border-radius:0 1.6cqh 1.6cqh 1.6cqh;background:#202c33;border:0;padding:1.5cqh 1.6cqw}@2 .sl-clues .c.no i{display:none}@2 .sl-clues .c.no span{font-size:0}@2 .sl-clues .c.no span::before{content:"\\2022 \\2022 \\2022";font-size:clamp(22px,2.8cqw,46px);letter-spacing:.2em;color:#8696a0;line-height:1}@2 .sl-clues .c.no~.c.no{display:none}',
    '@2 .sl-ba{background:#005c4b;color:#e9edef;border-radius:1.6cqh;padding:1cqh 1.8cqw;font-weight:500}',
    '@2 .sl-t{background:#202c33;border:0;border-left:.7cqw solid var(--tc)}@2 .sl-t .n{color:#8696a0}@2 .sl-t.lit{background:var(--tc);color:var(--ink2)}@2 .sl-t.lit .n{color:var(--ink2)}',
    '@2 .sl-timer{height:.7cqh;background:#2a3942}@2 .sl-timer i{background:#00a884}',
    '@2 .sl-podium .b{background:#202c33!important;color:#e9edef!important;border-radius:10px 10px 0 0}@2 .sl-podium .p:nth-child(2) .b{background:#00a884!important;color:#fff!important}@2 .sl-podium .pn{color:#e9edef!important}',

    // ---- 5 · Mot mystère : jeu de mots du journal ---------------------------------------------------------------------------------------------
    '@5{--bgc:#ffffff;--ink:#1a1a1b;--mut:#787c7e;--acc:#6aaa64;--line:#d3d6da;--card:#ffffff;--ok:#6aaa64;--bad:#c9b458}',
    "@5 .sl-top{border-bottom:1px solid #d3d6da;padding-bottom:1.4cqh}@5 .sl-gname{font-family:'Playfair Display',Georgia,serif;font-weight:700;letter-spacing:.01em;font-size:clamp(24px,3cqw,50px)}",
    '@5 .sl-ph,@5 .sl-bs{color:#787c7e;font-weight:700;text-transform:uppercase;letter-spacing:.1em;font-size:clamp(13px,1.6cqw,27px)}',
    '@5 .sl-letters{gap:.8cqw}@5 .sl-letters b{width:clamp(40px,6.2cqw,100px);height:clamp(40px,6.2cqw,100px);border:2px solid #d3d6da;border-radius:0;background:#fff;color:#1a1a1b;font-weight:800;font-size:clamp(26px,4.2cqw,72px);text-transform:uppercase}',
    '@5 .sl-letters b.on{background:#6aaa64;border-color:#6aaa64;color:#fff}',
    '@5 .sl-bq,@5 .sl-ba{color:#1a1a1b}',
    '@5 .sl-t{background:#fff;color:#1a1a1b;border:2px solid #d3d6da;border-radius:8px}@5 .sl-t .n{color:#787c7e}@5 .sl-t.lit{background:var(--tc);border-color:var(--tc);color:var(--ink2)}@5 .sl-t.lit .n{color:var(--ink2)}',
    '@5 .sl-timer{height:.8cqh;background:#d3d6da}@5 .sl-timer i{background:#6aaa64}',
    '@5 .sl-podium .b{background:#d3d6da!important;color:#1a1a1b!important;border-radius:0}@5 .sl-podium .p:nth-child(2) .b{background:#6aaa64!important;color:#fff!important}@5 .sl-podium .pn{color:#1a1a1b!important}',

    // ---- 7 · Estimation : réglages iOS sombre ------------------------------------------------------------------------------------------------------
    '@7{--bgc:#000000;--ink:#ffffff;--mut:#8e8e93;--acc:#0a84ff;--line:#38383a;--card:#1c1c1e;--ok:#30d158;--bad:#ff453a}',
    '@7 .sl-gname{font-weight:700}@7 .sl-ph,@7 .sl-bs{color:#8e8e93;font-weight:500}',
    '@7 .sl-bq{font-weight:700;font-size:clamp(30px,4.4cqw,76px)}@7 .sl-stage{gap:1.4cqh}',
    '@7 .sl-ba{background:#1c1c1e;color:#0a84ff;border-radius:2.2cqh;padding:.8cqh 2cqw;font-weight:700;font-size:clamp(28px,4cqw,70px)}',
    '@7 .sl-res{gap:0;background:#1c1c1e;border-radius:2cqh;overflow:hidden}',
    '@7 .sl-res .r{background:transparent;border:0;border-bottom:1px solid #38383a;border-radius:0;padding:.9cqh 1.8cqw;font-size:clamp(16px,2.1cqw,34px);color:#fff}@7 .sl-res .r:last-child{border-bottom:0}',
    '@7 .sl-res .r::before{content:"";flex:none;width:1.8cqh;height:1.8cqh;border-radius:50%;background:var(--tc)}@7 .sl-res .r.win{background:rgba(10,132,255,.2);color:#fff}@7 .sl-res .r em{color:#8e8e93}@7 .sl-res .r span:last-child{color:#0a84ff}',
    '.sl-rule{position:relative;width:min(88cqw,1500px);height:5cqh;margin-top:1.4cqh;border-top:.5cqh solid var(--mut);background:repeating-linear-gradient(90deg,var(--mut) 0 .1cqw,transparent .1cqw 1.5cqw) 0 0/100% 1.3cqh no-repeat}',
    '.sl-rule b{position:absolute;top:0;width:3cqh;height:3cqh;border-radius:50%;background:var(--tc);border:.5cqh solid var(--bgc);transform:translate(-50%,-50%)}',
    '.sl-rule .ans{position:absolute;top:-1.8cqh;height:3.6cqh;width:.6cqh;border-radius:1cqh;background:var(--acc);transform:translateX(-50%)}',
    '.sl-rule .ans u{position:absolute;top:100%;left:50%;transform:translateX(-50%);text-decoration:none;white-space:nowrap;color:var(--acc);font-weight:700;font-size:clamp(14px,1.8cqw,30px)}',
    '@7 .sl-t{background:#1c1c1e;border:0;border-radius:2cqh}@7 .sl-t .n{color:#8e8e93}@7 .sl-t.lit{background:var(--tc);color:var(--ink2)}@7 .sl-t.lit .n{color:var(--ink2)}@7 .sl-t .rd{background:#0a84ff;color:#fff}',
    '@7 .sl-podium .b{background:#1c1c1e!important;color:#fff!important;border-radius:2cqh 2cqh 0 0}@7 .sl-podium .p:nth-child(2) .b{background:#0a84ff!important}@7 .sl-podium .pn{color:#fff!important}',

    // ---- 6 · Enchères : site de petites annonces ------------------------------------------------------------------------------------------------------
    '@6{--bgc:#f4f5f6;--ink:#171717;--mut:#6b7280;--acc:#09808a;--line:#e5e7eb;--card:#ffffff;--ok:#16a34a;--bad:#dc2626}',
    '@6 .sl-top{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:1.2cqh 1.6cqw}',
    '@6 .sl-ph,@6 .sl-bs{color:#6b7280;font-weight:500}',
    '@6 .sl-stage{background:#fff;border:1px solid #e5e7eb;border-radius:16px;margin:0 1cqw}',
    '@6 .sl-lot{background:#e3f3f4;color:#09808a;padding:.5cqh 1.4cqw;border-radius:999px;font-weight:700;letter-spacing:.02em;font-size:clamp(14px,1.8cqw,30px)}',
    '@6 .sl-bq{font-weight:700;font-size:clamp(26px,3.8cqw,66px)}@6 .sl-ba{color:#171717}',
    '@6 .sl-big{color:#171717!important;font-weight:800;font-size:clamp(56px,9cqw,150px);border-bottom:1cqh solid var(--tc);padding:0 1.6cqw}',
    '@6 .sl-big::before{content:"Enchère actuelle";display:block;font-size:.14em;font-weight:500;color:#6b7280;margin-bottom:.6em}',
    '@6 .sl-slots i{border-radius:1cqh;border:2px solid #e5e7eb;color:#6b7280;background:#fff;font-weight:700}@6 .sl-slots i.on{background:#09808a;border-color:#09808a;color:#fff}',
    '@6 .sl-t{background:#fff;color:#171717;border:1px solid #e5e7eb}@6 .sl-t .n{color:#6b7280}@6 .sl-t.lit{background:var(--tc);border-color:var(--tc);color:var(--ink2)}@6 .sl-t.lit .n{color:var(--ink2)}',
    '@6 .sl-timer{height:.9cqh;background:#e5e7eb}@6 .sl-timer i{background:#09808a}',
    '@6 .sl-podium .b{background:#e5e7eb!important;color:#171717!important;border-radius:10px 10px 0 0}@6 .sl-podium .p:nth-child(2) .b{background:#09808a!important;color:#fff!important}@6 .sl-podium .pn{color:#171717!important}',

    // ---- 15 · Patate chaude : minuteur iOS ----------------------------------------------------------------------------------------------------------------
    '@15{--bgc:#000000;--ink:#ffffff;--mut:#8e8e93;--acc:#ff9f0a;--line:#38383a;--card:#1c1c1e;--ok:#30d158;--bad:#ff453a}',
    '@15 .sl-gname{font-weight:700}@15 .sl-ph,@15 .sl-bs{color:#8e8e93;font-weight:500}',
    '@15 .sl-ba{color:#ff9f0a}@15 .sl-big{font-weight:800}',
    '@15 .sl-bomb{width:clamp(130px,22cqw,330px);aspect-ratio:1;border-radius:50%;display:block;font-size:0;box-shadow:none;background:radial-gradient(circle closest-side,#000 0 87%,transparent 87.5%),conic-gradient(#ff9f0a 0 72%,#2c2c2e 0)}',
    '@15 .sl-t{background:#1c1c1e;border:0;border-radius:2cqh}@15 .sl-t .n{color:#8e8e93}@15 .sl-t .hp{color:#ff9f0a}@15 .sl-t.lit{background:var(--tc);color:var(--ink2)}@15 .sl-t.lit .n,@15 .sl-t.lit .hp{color:var(--ink2)}',
    '@15 .sl-podium .b{background:#1c1c1e!important;color:#fff!important;border-radius:2cqh 2cqh 0 0}@15 .sl-podium .p:nth-child(2) .b{background:#ff9f0a!important;color:#000!important}@15 .sl-podium .pn{color:#fff!important}',

    // ---- panneau de commande : un liseré de la couleur du jeu ----------------------------------------------------------------------------------------------------
    '.sl[data-th] .sl-bar{border-left:.5rem solid var(--thc,#888);padding-left:10px}',
    '.sl[data-th="8"]{--thc:#fc4c02}.sl[data-th="26"]{--thc:#58cc02}.sl[data-th="2"]{--thc:#00a884}.sl[data-th="5"]{--thc:#6aaa64}.sl[data-th="7"]{--thc:#0a84ff}.sl[data-th="6"]{--thc:#09808a}.sl[data-th="15"]{--thc:#ff9f0a}',

    // ---- fond de la page derrière l'écran (remplace le fond dégradé de l'écran des joueurs) ------------------------------------------------------------------------
    'body[data-slth]::before{display:none!important}',
    'body.ecran[data-slth="8"],body[data-slth="8"]{background:#0a0a0b!important}body.ecran[data-slth="26"],body[data-slth="26"]{background:#e9ecef!important}',
    'body.ecran[data-slth="2"],body[data-slth="2"]{background:#060b0f!important}body.ecran[data-slth="5"],body[data-slth="5"]{background:#ececee!important}',
    'body.ecran[data-slth="7"],body[data-slth="7"]{background:#000!important}body.ecran[data-slth="6"],body[data-slth="6"]{background:#e3e5e8!important}',
    'body.ecran[data-slth="15"],body[data-slth="15"]{background:#000!important}'
  ];

  root.SALLE_THEMES_CSS = FONTS + T.map(function (r) {
    return r.indexOf('@A') >= 0 ? r.replace(/@A/g, '.sl-scr[data-th]') : r.replace(/@(\d+)/g, '.sl-scr[data-th="$1"]');
  }).join('');
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
