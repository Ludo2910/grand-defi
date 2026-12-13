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
    // ---- 3 Image qui se dévoile
    "@3{--bgc:#0b2a3a;--ink:#f1fbff;--mut:#8fc4d9;--acc:#ffd23f;--line:#17506b;--card:#0f3a50;--ok:#3ddc84;--bad:#ff5d6c;font-family:'DM Sans','Inter',sans-serif;font-weight:800}",
    '@3 .im-pic{width:min(56cqh,70cqw);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#d9ecf7 70%);display:grid;place-items:center;overflow:hidden;box-shadow:0 0 0 1.2cqh #ffd23f,0 2cqh 6cqh rgba(0,0,0,.45)}',
    '@3 .im-e{font-size:clamp(110px,36cqh,520px);line-height:1;will-change:filter}',
    '@3 .im-tag{background:#ffd23f;color:#0b2a3a;border-radius:99px;padding:.7cqh 2.4cqw;font-size:clamp(16px,2.6cqw,44px);text-transform:uppercase;letter-spacing:.08em}',
    // ---- 4 Blind test
    "@4{--bgc:#16061f;--ink:#fdf2ff;--mut:#c9a0dc;--acc:#ff3df0;--line:#4a1a63;--card:#240b33;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Space Grotesk','Inter',sans-serif;font-weight:700}",
    '@4 .bt-disc{width:min(34cqh,40cqw);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#16061f 0 9%,#ff3df0 9% 13%,#16061f 13% 36%,#2d0f40 36% 100%),conic-gradient(#2d0f40,#5b1d80,#2d0f40,#5b1d80,#2d0f40);box-shadow:0 0 5cqh #ff3df0;animation:btspin 2.4s linear infinite}',
    '@4 .bt-disc.stop{animation-play-state:paused;box-shadow:0 0 2cqh #6a2a85}@keyframes btspin{to{transform:rotate(360deg)}}',
    '@4 .bt-eq{display:flex;gap:.8cqw;align-items:flex-end;height:12cqh}@4 .bt-eq i{width:1.8cqw;height:100%;background:linear-gradient(#ff3df0,#7c5cff);border-radius:.6cqh;transform-origin:bottom;animation:bteq .7s ease-in-out infinite alternate}',
    '@keyframes bteq{from{transform:scaleY(.15)}to{transform:scaleY(1)}}',
    // ---- 21 Boss final
    "@21{--bgc:#1c0a0f;--ink:#fff1ee;--mut:#d6a09a;--acc:#ff5a3c;--line:#5a1c20;--card:#2a1015;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Barlow Condensed','Inter',sans-serif;font-weight:800}",
    '@21 .bs-top{display:flex;gap:3cqw;align-items:center;justify-content:center}',
    '@21 .bs-boss{font-size:clamp(60px,15cqh,230px);line-height:1;filter:drop-shadow(0 0 3cqh #ff5a3c);animation:bsidle 1.6s ease-in-out infinite alternate}@keyframes bsidle{from{transform:translateY(0)}to{transform:translateY(-1.4cqh)}}',
    '@21 .bs-boss.h0{animation:bshit0 .5s}@21 .bs-boss.h1{animation:bshit1 .5s}@keyframes bshit0{0%,100%{transform:translateX(0)}25%{transform:translateX(-2cqw)}75%{transform:translateX(2cqw)}}@keyframes bshit1{0%,100%{transform:translateX(0)}25%{transform:translateX(2cqw)}75%{transform:translateX(-2cqw)}}',
    '@21 .bs-boss.dead{animation:none;filter:grayscale(1);transform:rotate(90deg);opacity:.55}@21 .bs-boss.win{filter:drop-shadow(0 0 5cqh #ff2b2b)}',
    '@21 .bs-side{display:flex;flex-direction:column;gap:1.6cqh;min-width:34cqw}',
    '@21 .bs-hp{position:relative;height:5cqh;background:#2a1015;border:.5cqh solid #5a1c20;border-radius:99px;overflow:hidden}@21 .bs-hp i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#ff2b2b,#ff8a3c);transition:width .5s}@21 .bs-hp b{position:absolute;inset:0;display:grid;place-items:center;font-size:clamp(14px,2.2cqw,36px)}',
    '@21 .bs-hearts{display:flex;gap:.8cqw;font-size:clamp(24px,4cqw,68px);line-height:1}@21 .bs-hearts .on{color:#ff4a6a}@21 .bs-hearts .off{color:#4a2a30}',
    // ---- 27 Quiz depuis un texte
    "@27{--bgc:#10172e;--ink:#f6efd8;--mut:#a9b0c9;--acc:#ffd23f;--line:#2a3560;--card:#18224a;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Libre Baskerville','Playfair Display',serif;font-weight:400}",
    '@27 .tx-q{font-size:clamp(22px,3.6cqw,64px);line-height:1.5;text-align:center;max-width:88cqw;font-weight:700}',
    '@27 .tx-gap{display:inline-block;min-width:8cqw;border-bottom:.6cqh solid #ffd23f;color:#ffd23f;padding:0 .6cqw}',
    // ---- 9 Devine le mot
    "@9{--bgc:#2a0b1f;--ink:#fff0f4;--mut:#e0a3b8;--acc:#ff3b6b;--line:#6a1e45;--card:#3a1029;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Nunito','Inter',sans-serif;font-weight:900}",
    '@9 .td-who,@11 .td-who{font-size:clamp(34px,7cqw,120px);line-height:1.05;text-align:center;text-transform:uppercase;letter-spacing:.02em}',
    '@9 .td-n,@11 .td-n{display:flex;flex-direction:column;align-items:center;line-height:1}@9 .td-n b,@11 .td-n b{font-size:clamp(80px,22cqh,300px);color:var(--acc)}@9 .td-n small,@11 .td-n small{font-size:clamp(16px,2.4cqw,40px);color:var(--mut);text-transform:uppercase;letter-spacing:.1em}',
    '@9 .td-f{font-size:clamp(22px,3.4cqw,56px);color:#ff5d6c;letter-spacing:.2em}',
    // ---- 10 Dessin
    "@10{--bgc:#12301f;--ink:#f4f7ee;--mut:#9fc4a8;--acc:#ffe27a;--line:#2d5a3f;--card:#1a4029;--ok:#3ddc84;--bad:#ff7a6a;font-family:'DM Sans','Inter',sans-serif;font-weight:700}",
    '@10 .ds-who{font-size:clamp(34px,7cqw,120px);line-height:1.05;text-align:center;text-transform:uppercase}@10 .ds-pen{font-size:clamp(90px,24cqh,340px);line-height:1;transform:rotate(-12deg);animation:dspen 1.4s ease-in-out infinite alternate}@keyframes dspen{from{transform:rotate(-18deg) translateX(-1cqw)}to{transform:rotate(-6deg) translateX(1cqw)}}',
    // ---- 11 Trois manches
    "@11{--bgc:#0f1a3a;--ink:#f6f1e1;--mut:#9fb0d9;--acc:#f5c542;--line:#27407c;--card:#16244f;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Playfair Display','Libre Baskerville',serif;font-weight:700}",
    '@11 .tm-rule{display:flex;flex-direction:column;align-items:center;gap:.4cqh}@11 .tm-rule span{font-size:clamp(14px,2cqw,34px);color:var(--mut);text-transform:uppercase;letter-spacing:.2em}@11 .tm-rule b{font-size:clamp(36px,8cqw,140px);color:var(--acc);line-height:1}',
    // ---- 12 Mini-jeux déjantés
    "@12{--bgc:#0d0818;--ink:#fff7e6;--mut:#c4a97a;--acc:#ff9f1c;--line:#4a2a66;--card:#1c1030;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Barlow Condensed','Inter',sans-serif;font-weight:800}",
    '@12 .mj-wheel{display:flex;gap:2cqw;justify-content:center;flex-wrap:wrap}@12 .mj-seg{display:flex;flex-direction:column;align-items:center;gap:.6cqh;background:#1c1030;border:.5cqh solid #4a2a66;border-radius:2cqh;padding:2cqh 2.6cqw;min-width:14cqw;animation:mjseg .8s steps(1) infinite}',
    '@12 .mj-seg span{font-size:clamp(50px,11cqw,170px);line-height:1}@12 .mj-seg b{font-size:clamp(18px,3cqw,50px);text-transform:uppercase;letter-spacing:.06em}@keyframes mjseg{0%{background:#ff9f1c;color:#0d0818;transform:scale(1.1)}25%,100%{background:#1c1030;color:#fff7e6;transform:scale(1)}}',
    '@12 .mj-tag{background:#ff9f1c;color:#0d0818;border-radius:99px;padding:.6cqh 2.6cqw;font-size:clamp(18px,3cqw,52px);text-transform:uppercase;letter-spacing:.1em}',
    '@12 .mj-vs{font-size:clamp(30px,6cqw,100px);text-align:center;text-transform:uppercase}@12 .mj-vs i{font-style:normal;font-size:.5em;color:var(--mut);margin:0 1cqw}',
    '@12 .mj-go{font-size:clamp(60px,15cqw,260px);line-height:1;text-transform:uppercase;color:#ff9f1c}',
    '@12 .rm-cols{display:flex;gap:2cqw;align-items:flex-end;justify-content:center;height:34cqh;width:min(92%,90cqw)}@12 .rm-col{flex:1;max-width:16cqw;height:100%;display:flex;flex-direction:column-reverse;justify-content:flex-start;align-items:center;gap:.8cqh}',
    '@12 .rm-bar{width:100%;background:var(--pc);border-radius:1.2cqh 1.2cqh 0 0;min-height:1.2cqh;transition:height .12s linear}@12 .rm-col b{font-size:clamp(18px,3cqw,52px);font-variant-numeric:tabular-nums}@12 .rm-col small{font-size:clamp(12px,1.8cqw,30px);color:#c4a97a;text-transform:uppercase}',
    // ---- 13 Spécial famille
    "@13{--bgc:#2a1f14;--ink:#f6e9d2;--mut:#c3ab84;--acc:#e0b36a;--line:#5a4328;--card:#3a2b1b;--ok:#3ddc84;--bad:#ff7a6a;font-family:'Libre Baskerville','Playfair Display',serif;font-weight:400}",
    '@13 .fm-quote{font-size:clamp(24px,4.2cqw,76px);line-height:1.45;text-align:center;max-width:86cqw;font-style:italic;font-weight:700}',
    '@13 .fm-photo{background:#f6e9d2;padding:1.6cqh 1.6cqh 5cqh;box-shadow:0 2cqh 5cqh rgba(0,0,0,.5);transform:rotate(-2deg)}@13 .fm-photo img{display:block;max-height:46cqh;max-width:60cqw;object-fit:contain}',
    // ---- 20 Escape game
    "@20{--bgc:#06201f;--ink:#e9fff7;--mut:#7fc4b4;--acc:#f5c542;--line:#145048;--card:#0b2e2b;--ok:#3ddc84;--bad:#ff5d6c;font-family:'IBM Plex Mono','Inter',monospace;font-weight:700}",
    '@20 .es-room{display:flex;flex-direction:column;align-items:center}@20 .es-room span{font-size:clamp(13px,1.8cqw,30px);color:var(--mut);text-transform:uppercase;letter-spacing:.2em}@20 .es-room b{font-size:clamp(34px,6.4cqw,110px);color:var(--acc);line-height:1.05}',
    '@20 .es-row{display:flex;align-items:center;gap:2cqw;background:#0b2e2b;border:.4cqh solid #145048;border-radius:1.6cqh;padding:1.2cqh 2cqw;width:min(92%,84cqw)}@20 .es-c{flex:1;font-size:clamp(16px,2.5cqw,44px);line-height:1.25}',
    '@20 .es-slot{min-width:5cqw;height:5cqw;display:grid;place-items:center;border:.5cqh dashed #2b8a7a;border-radius:1.2cqh;font-size:clamp(26px,4cqw,70px);color:#f5c542}@20 .es-slot.f{border-style:solid;border-color:#f5c542;background:#173f3a}@20 .es-slot.h{color:#4aa594;border-color:#2b8a7a}@20 .es-slot.ok{border-color:#3ddc84;color:#3ddc84}',
    '@20 .es-leg{display:flex;gap:1.2cqw}@20 .es-leg i{font-style:normal;width:4.2cqw;height:4.2cqw;min-width:30px;min-height:30px;border-radius:50%;display:grid;place-items:center;background:#173f3a;color:#4aa594;font-size:clamp(14px,2.2cqw,38px)}',
    // ---- 22 Enquête (et 23 L'imposteur)
    "@22{--bgc:#14110f;--ink:#f1e6d0;--mut:#b5a688;--acc:#d94a3a;--line:#3f352a;--card:#1f1a15;--ok:#3ddc84;--bad:#ff5d6c;font-family:'Playfair Display','Libre Baskerville',serif;font-weight:700}",
    "@23{--bgc:#1a0f2e;--ink:#f3eeff;--mut:#b3a3d9;--acc:#7cff6b;--line:#41296b;--card:#251641;--ok:#7cff6b;--bad:#ff5d6c;font-family:'Space Grotesk','Inter',sans-serif;font-weight:700}",
    '@22 .en-title,@23 .en-title{font-size:clamp(28px,5.4cqw,92px);text-align:center;line-height:1.1;color:var(--acc)}',
    '@22 .en-sus,@23 .en-sus{display:flex;gap:1.6cqw;justify-content:center;flex-wrap:wrap}@22 .en-sus div{display:flex;flex-direction:column;align-items:center;gap:.4cqh;background:#1f1a15;border:.4cqh solid #3f352a;border-radius:1.6cqh;padding:1.2cqh 1.6cqw;min-width:11cqw}',
    '@22 .en-sus span{font-size:clamp(34px,6cqw,100px);line-height:1}@22 .en-sus b{font-size:clamp(13px,1.9cqw,32px);text-align:center}@22 .en-sus .cul{border-color:#d94a3a;background:#3a1612;transform:scale(1.08)}@22 .en-sus .out{opacity:.35}',
    '@22 .en-clues{display:flex;flex-direction:column;gap:.8cqh;width:min(92%,86cqw)}@22 .en-clues p{margin:0;display:flex;gap:1.4cqw;align-items:baseline;font-size:clamp(15px,2.3cqw,40px);line-height:1.3;opacity:.8}@22 .en-clues p b{color:#d94a3a;min-width:2cqw}@22 .en-clues p.new{opacity:1;color:#fff}',
    '@22 .en-dots,@23 .en-dots{display:flex;gap:1.2cqw;flex-wrap:wrap;justify-content:center}@22 .en-dots span,@23 .en-dots span{border:.4cqh solid var(--pc);border-radius:99px;padding:.6cqh 1.6cqw;font-size:clamp(14px,2.2cqw,38px);opacity:.45}@22 .en-dots span.on,@23 .en-dots span.on{opacity:1;background:rgba(255,255,255,.08)}@22 .en-dots span.ko,@23 .en-dots span.ko{opacity:1;border-color:#ff5d6c;color:#ff5d6c}',
    '@23 .im-big{font-size:clamp(90px,24cqh,340px);line-height:1}@23 .im-who{font-size:clamp(28px,5cqw,90px);text-transform:uppercase;line-height:1}@23 .en-title{font-size:clamp(26px,4.4cqw,76px)}',
    // ---- 24 Révisions personnelles
    "@24{--bgc:#0f2a24;--ink:#effff9;--mut:#8fc7b9;--acc:#5eead4;--line:#1f5a4d;--card:#143a31;--ok:#3ddc84;--bad:#ff7a6a;font-family:'Nunito','Inter',sans-serif;font-weight:800}",
    '@24 .td-who{font-size:clamp(26px,4.6cqw,80px);text-transform:uppercase}@24 .rv-box{display:flex;gap:1.4cqw}@24 .rv-box i{font-style:normal;width:5cqw;height:5cqw;min-width:34px;min-height:34px;border-radius:1.2cqh;display:grid;place-items:center;background:#143a31;color:#8fc7b9;font-size:clamp(16px,2.4cqw,40px)}@24 .rv-box i.on{background:#5eead4;color:#0f2a24}',
    '@24 .rv-sum{font-size:clamp(50px,12cqw,200px);line-height:1;color:#5eead4}@24 .rv-sum b{font-size:1.3em}',
    // ---- 25 Ligue des classes
    "@25{--bgc:#0a1a3a;--ink:#f4f8ff;--mut:#97aedb;--acc:#ff4b4b;--line:#1f3a7a;--card:#102650;--ok:#3ddc84;--bad:#ff7a6a;font-family:'Barlow Condensed','Inter',sans-serif;font-weight:800}",
    '@25 .lg-title{font-size:clamp(32px,6.4cqw,110px);text-transform:uppercase;letter-spacing:.04em;color:#ff4b4b;line-height:1}@25 .lg-title.small{font-size:clamp(20px,3.4cqw,56px);color:#97aedb}',
    '@25 .lg-tab{display:flex;flex-direction:column;gap:.6cqh;width:min(80%,64cqw)}@25 .lg-r{display:flex;align-items:center;gap:1.6cqw;background:#102650;border-radius:1.2cqh;padding:.5cqh 1.6cqw;font-size:clamp(16px,2.6cqw,44px)}@25 .lg-r i{font-style:normal;min-width:3cqw;text-align:center;color:#97aedb}@25 .lg-r b{flex:1;text-transform:uppercase}@25 .lg-r span{color:#ffd23f}@25 .lg-r em{font-style:normal;color:#3ddc84;margin-left:.8cqw}@25 .lg-r.top{background:#1d3a7a;border:.3cqh solid #ffd23f}',
    // ---- liseré du panneau de commande + fonds
    '.sl[data-th="14"]{--thc:#ff2b2b}.sl[data-th="16"]{--thc:#7c5cff}.sl[data-th="17"]{--thc:#3ddc84}.sl[data-th="18"]{--thc:#ff5cc8}.sl[data-th="19"]{--thc:#7dd3fc}.sl[data-th="3"]{--thc:#ffd23f}.sl[data-th="4"]{--thc:#ff3df0}.sl[data-th="21"]{--thc:#ff5a3c}.sl[data-th="27"]{--thc:#ffd23f}.sl[data-th="9"]{--thc:#ff3b6b}.sl[data-th="10"]{--thc:#ffe27a}.sl[data-th="11"]{--thc:#f5c542}.sl[data-th="12"]{--thc:#ff9f1c}.sl[data-th="13"]{--thc:#e0b36a}.sl[data-th="20"]{--thc:#f5c542}.sl[data-th="22"]{--thc:#d94a3a}.sl[data-th="23"]{--thc:#7cff6b}.sl[data-th="24"]{--thc:#5eead4}.sl[data-th="25"]{--thc:#ff4b4b}',
    'body.ecran[data-slth="14"],body[data-slth="14"]{background:#08090d!important}body.ecran[data-slth="16"],body[data-slth="16"]{background:#14102b!important}',
    'body.ecran[data-slth="17"],body[data-slth="17"]{background:#0d2b1c!important}body.ecran[data-slth="18"],body[data-slth="18"]{background:#1b0f3d!important}',
    'body.ecran[data-slth="19"],body[data-slth="19"]{background:#0c1a2e!important}body.ecran[data-slth="3"],body[data-slth="3"]{background:#0b2a3a!important}body.ecran[data-slth="4"],body[data-slth="4"]{background:#16061f!important}',
    'body.ecran[data-slth="21"],body[data-slth="21"]{background:#1c0a0f!important}body.ecran[data-slth="27"],body[data-slth="27"]{background:#10172e!important}',
    'body.ecran[data-slth="9"],body[data-slth="9"]{background:#2a0b1f!important}body.ecran[data-slth="10"],body[data-slth="10"]{background:#12301f!important}body.ecran[data-slth="11"],body[data-slth="11"]{background:#0f1a3a!important}',
    'body.ecran[data-slth="12"],body[data-slth="12"]{background:#0d0818!important}body.ecran[data-slth="13"],body[data-slth="13"]{background:#2a1f14!important}',
    'body.ecran[data-slth="20"],body[data-slth="20"]{background:#06201f!important}body.ecran[data-slth="22"],body[data-slth="22"]{background:#14110f!important}body.ecran[data-slth="23"],body[data-slth="23"]{background:#1a0f2e!important}',
    'body.ecran[data-slth="24"],body[data-slth="24"]{background:#0f2a24!important}body.ecran[data-slth="25"],body[data-slth="25"]{background:#0a1a3a!important}'
  ];
  var css = T.map(function (r) { return r.replace(/@(\d+)(?![\d%])/g, '.sl-scr[data-th="$1"]'); }).join('');
  root.SALLE_THEMES_CSS = (root.SALLE_THEMES_CSS || '') + css;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
