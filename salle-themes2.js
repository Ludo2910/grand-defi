/* Salle de jeux : identité visuelle des jeux ajoutés après les sept premiers (lot réflexes, quiz, soirée, coop).
   Chaque jeu garde une couleur et une police propres. Ce fichier s'ajoute à SALLE_THEMES_CSS : il doit être chargé avant salle.js.
   14 Top départ     : portique de feux de départ (noir, rouge, police condensée)
   16 Simon          : console de jeu d'arcade (fond violet nuit, grosses pastilles)
   17 Stop ou encore : machine à sous / cagnotte (vert tapis, chiffres jaunes)
   18 Chaise musicale: piste de fête (rose et bleu nuit, notes qui dansent)
   19 Roi de la montagne : jauges verticales sur fond de ciel de montagne */
(function (root) {
  'use strict';
  var T = [
    // ---- 14 Top départ
    "@14{--bgc:#08090d;--ink:#f4f4f6;--mut:#8f93a3;--acc:#ff2b2b;--line:#262833;--card:#14161e;--ok:#2bd46b;--bad:#ff4a4a;font-family:'Barlow Condensed','Inter',sans-serif;font-weight:800;letter-spacing:.01em}",
    '@14 .tp-gantry{display:flex;gap:2.4cqw;justify-content:center;background:#14161e;border:.5cqh solid #262833;border-radius:2cqh;padding:3cqh 3.4cqw}',
    '@14 .tp-l{width:clamp(44px,9.5cqw,170px);aspect-ratio:1;border-radius:50%;background:#2a0b0b;box-shadow:inset 0 0 0 .5cqh #000;opacity:.95}',
    '@14 .tp-l.on{background:#ff2b2b;box-shadow:0 0 5cqh #ff2b2b,inset 0 0 0 .5cqh #7a0000;animation:tpon .01s linear both}',
    '@14 .tp-gantry.go .tp-l{background:#2a0b0b;box-shadow:inset 0 0 0 .5cqh #000;animation:none}',
    '@keyframes tpon{from{opacity:0}to{opacity:1}}',
    '@14 .tp-gantry .tp-l.seq{opacity:0;animation:tpon .01s linear forwards}',
    '@14 .tp-rows{display:flex;flex-direction:column;gap:1cqh;width:min(90%,60cqw)}',
    '@14 .tp-row{display:flex;align-items:center;gap:1.6cqw;font-size:clamp(20px,3.2cqw,56px);background:#14161e;border-radius:1.2cqh;padding:.8cqh 1.6cqw}',
    '@14 .tp-row b{flex:1;text-transform:uppercase;letter-spacing:.04em}@14 .tp-row i{font-style:normal;font-variant-numeric:tabular-nums;color:#2bd46b}@14 .tp-row.bad i{color:#ff4a4a}@14 .tp-row .pt{color:#ffd23f;min-width:3.6cqw;text-align:right}',
    '@14 .sl-big{font-size:clamp(70px,16cqw,280px);color:#2bd46b;line-height:1}',
    // ---- 16 Simon
    "@16{--bgc:#14102b;--ink:#f3f1ff;--mut:#9d97c9;--acc:#ffd23f;--line:#2f2860;--card:#1d1740;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Fredoka','Nunito','Inter',sans-serif;font-weight:700}",
    '@16 .sm-pads{display:flex;gap:2.4cqw;justify-content:center;flex-wrap:wrap}',
    '@16 .sm-pad{width:clamp(70px,15cqw,260px);aspect-ratio:1;border-radius:26%;background:var(--pc);opacity:.42;transition:opacity .08s,transform .08s,box-shadow .08s}',
    '@16 .sm-pad.lit{opacity:1;transform:scale(1.08);box-shadow:0 0 6cqh var(--pc)}',
    '@16 .sm-dots{display:flex;gap:1cqw;justify-content:center;min-height:3cqh}@16 .sm-dots i{width:1.6cqw;height:1.6cqw;border-radius:50%;background:#2f2860}@16 .sm-dots i.f{background:#ffd23f}',
    // ---- 17 Stop ou encore
    "@17{--bgc:#0d2b1c;--ink:#f6f3e3;--mut:#9fc4ab;--acc:#ffd23f;--line:#1e5a3a;--card:#123a26;--ok:#3ddc84;--bad:#ff5d4a;font-family:'Montserrat','Inter',sans-serif;font-weight:800}",
    '@17 .st-pot{font-size:clamp(90px,24cqw,420px);font-weight:900;line-height:1;color:#ffd23f;font-variant-numeric:tabular-nums;text-shadow:0 .6cqh 0 #7a5b00}',
    '@17 .st-pot.boom{color:#ff5d4a;text-shadow:0 .6cqh 0 #5a0f06}',
    '@17 .st-list{display:flex;gap:1.4cqw;flex-wrap:wrap;justify-content:center}@17 .st-chip{background:#123a26;border:.4cqh solid #1e5a3a;border-radius:1.4cqh;padding:.8cqh 1.6cqw;font-size:clamp(16px,2.4cqw,42px)}@17 .st-chip.ok{border-color:#3ddc84;color:#3ddc84}@17 .st-chip.ko{border-color:#ff5d4a;color:#ff5d4a}',
    // ---- 18 Chaise musicale
    "@18{--bgc:#1b0f3d;--ink:#fff3fb;--mut:#c7a8e8;--acc:#ff5cc8;--line:#3a2478;--card:#27164f;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Lilita One','Fredoka','Nunito',sans-serif;font-weight:400}",
    '@18 .cm-notes{font-size:clamp(70px,16cqw,280px);line-height:1;animation:cmdance .7s ease-in-out infinite alternate}@keyframes cmdance{from{transform:rotate(-8deg) scale(.96)}to{transform:rotate(8deg) scale(1.06)}}',
    '@18 .cm-stop{font-size:clamp(70px,17cqw,300px);color:#ff5d6c;line-height:1}',
    '@18 .cm-order{display:flex;gap:1.4cqw;flex-wrap:wrap;justify-content:center}@18 .cm-order span{background:#27164f;border:.4cqh solid #3a2478;border-radius:99px;padding:.8cqh 1.8cqw;font-size:clamp(16px,2.4cqw,42px)}@18 .cm-order span.last{border-color:#ff5d6c;color:#ff5d6c}',
    // ---- 19 Roi de la montagne
    "@19{--bgc:#0c1a2e;--ink:#eef6ff;--mut:#8fb0d6;--acc:#7dd3fc;--line:#1f3a5f;--card:#12294a;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Space Grotesk','Inter',sans-serif;font-weight:700}",
    '@19 .rm-cols{display:flex;gap:2cqw;align-items:flex-end;justify-content:center;height:46cqh;width:min(92%,90cqw)}',
    '@19 .rm-col{flex:1;max-width:16cqw;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:.8cqh}',
    '@19 .rm-bar{width:100%;background:var(--pc);border-radius:1.2cqh 1.2cqh 0 0;min-height:1.2cqh;transition:height .12s linear}',
    '@19 .rm-col b{font-size:clamp(18px,3cqw,52px);font-variant-numeric:tabular-nums}@19 .rm-col small{font-size:clamp(12px,1.8cqw,30px);color:#8fb0d6;text-transform:uppercase;letter-spacing:.06em}@19 .rm-col.king b::before{content:"♛ ";color:#ffd23f}',
    // ---- liseré du panneau de commande + fonds
    '.sl[data-th="14"]{--thc:#ff2b2b}.sl[data-th="16"]{--thc:#7c5cff}.sl[data-th="17"]{--thc:#3ddc84}.sl[data-th="18"]{--thc:#ff5cc8}.sl[data-th="19"]{--thc:#7dd3fc}',
    'body.ecran[data-slth="14"],body[data-slth="14"]{background:#08090d!important}body.ecran[data-slth="16"],body[data-slth="16"]{background:#14102b!important}',
    'body.ecran[data-slth="17"],body[data-slth="17"]{background:#0d2b1c!important}body.ecran[data-slth="18"],body[data-slth="18"]{background:#1b0f3d!important}',
    'body.ecran[data-slth="19"],body[data-slth="19"]{background:#0c1a2e!important}'
  ];
  var css = T.map(function (r) { return r.replace(/@(\d+)(?![\d%])/g, '.sl-scr[data-th="$1"]'); }).join('');
  root.SALLE_THEMES_CSS = (root.SALLE_THEMES_CSS || '') + css;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
