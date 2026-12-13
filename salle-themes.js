/* Salle de jeux : une identité visuelle propre à chaque jeu (mise en page, police, couleurs, place des scores),
   dans l'esprit de vraies applications. Aucun décor imité (papier, bois, punaises) : surfaces plates, bordures fines.
     8  Course au podium  : tableau de score de retransmission sportive (bandeau orange, équipes en haut, police condensée)
     26 Jeux éclair       : appli d'apprentissage des langues (colonne centrée, gros boutons ronds, police arrondie)
     2  Indices qui tombent : messagerie (liste des équipes à gauche, fil de discussion à droite)
     5  Mot mystère       : page de journal (titre centré, filets, résultats en ligne, police à empattements)
     7  Estimation        : relevé de mesure bleu nuit (police à chasse fixe, tableau de résultats)
     6  Enchères          : page de vente en ligne (fiche de l'article à gauche, liste des enchérisseurs à droite)
     15 Patate chaude     : panneau de danger jaune et noir (équipes de chaque côté de la bombe)
   Écrit dans window.SALLE_THEMES_CSS, ajouté par salle.js. Polices dans /fonts (fonctionne hors ligne). */
(function (root) {
  'use strict';

  var FONTS = [
    ['Inter', 'inter-500', 500], ['Inter', 'inter-700', 700], ['Inter', 'inter-800', 800], ['Playfair Display', 'playfair-display-700', 700],
    ['Barlow Condensed', 'barlow-condensed-700', 700], ['Barlow Condensed', 'barlow-condensed-800', 800],
    ['Nunito', 'nunito-700', 700], ['Nunito', 'nunito-900', 900],
    ['Roboto', 'roboto-400', 400], ['Roboto', 'roboto-500', 500], ['Roboto', 'roboto-700', 700],
    ['Libre Baskerville', 'baskerville-400', 400], ['Libre Baskerville', 'baskerville-700', 700],
    ['IBM Plex Mono', 'plexmono-500', 500], ['IBM Plex Mono', 'plexmono-700', 700],
    ['DM Sans', 'dmsans-500', 500], ['DM Sans', 'dmsans-700', 700], ['DM Sans', 'dmsans-800', 800],
    ['Space Grotesk', 'spacegrotesk-500', 500], ['Space Grotesk', 'spacegrotesk-700', 700]
  ].map(function (f) {
    return "@font-face{font-family:'" + f[0] + "';src:url(fonts/" + f[1] + ".woff2) format('woff2');font-weight:" + f[2] + ";font-style:normal;font-display:swap}";
  }).join('');

  // @A = base commune (poids faible : chaque jeu la remplace) ; @N = écran du jeu N
  var T = [
    // ---- commun : valeurs par défaut, remplacées par chaque jeu --------------------------------------------------------------
    "@A{font-family:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;font-weight:500;font-feature-settings:'tnum' 1;-webkit-font-smoothing:antialiased;border-radius:16px;box-shadow:none;background:var(--bgc);color:var(--ink);padding:clamp(14px,2.4vmin,32px)}",
    '@A.buzzed{outline:clamp(10px,1.6vmin,22px) solid var(--tc);outline-offset:calc(-1 * clamp(10px,1.6vmin,22px))}',
    '@A .sl-gname{font-weight:800;letter-spacing:-.01em}@A .sl-ph{font-weight:700}@A .sl-bq{font-weight:800;letter-spacing:-.02em}@A .sl-ba{font-weight:800}',
    '@A .sl-t{box-shadow:none;transform:none;border-radius:12px}@A .sl-t.lit{box-shadow:none;transform:none}',
    '@A .sl-t .n{display:flex;align-items:center;justify-content:center;gap:.6cqw;font-weight:700}',
    '@A .sl-t .n::before{content:"";flex:none;width:1.5cqh;height:1.5cqh;border-radius:50%;background:var(--tc)}',
    '@A .sl-bz{box-shadow:none}',

    // =====================================================================================================================
    // 8 · COURSE AU PODIUM : tableau de score de retransmission sportive
    //     bandeau orange en haut, équipes en bandeau sous le titre, texte aligné à gauche, police condensée en capitales
    // =====================================================================================================================
    "@8{--bgc:#0b0b0d;--ink:#ffffff;--mut:#a1a1aa;--acc:#ff5a1f;--line:#2b2b31;--card:#17171b;--ok:#3ddc84;--bad:#ff4d4d;font-family:'Barlow Condensed','Inter',sans-serif;font-weight:700;padding:0;gap:0;border-radius:0;overflow:hidden}",
    '@8 .sl-top{order:1;background:#ff5a1f;color:#0b0b0d;padding:1.8cqh 3cqw;align-items:center}',
    '@8 .sl-gname{font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:clamp(24px,3.6cqw,62px);color:#0b0b0d}@8 .sl-gname span{color:#0b0b0d}',
    '@8 .sl-ph{color:#0b0b0d;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:clamp(16px,2.3cqw,40px)}',
    '@8 .sl-teams{order:2;gap:0;padding:0;border-bottom:1px solid #2b2b31;background:#17171b}',
    '@8 .sl-t{max-width:none;flex-direction:row;justify-content:flex-start;align-items:center;padding:1.6cqh 1.8cqw;border:0;border-top:1.1cqh solid var(--tc);border-right:1px solid #2b2b31;border-radius:0;background:transparent;transition:background .2s}',
    '@8 .sl-t:last-child{border-right:0}',
    '@8 .sl-t .n{flex:1;justify-content:flex-start;text-transform:uppercase;letter-spacing:.04em;font-weight:800;font-size:clamp(16px,3.1cqw,54px);color:#fff}@8 .sl-t .n::before{display:none}',
    '@8 .sl-t .s{display:none}',
    '@8 .sl-t.lit{background:var(--tc)}@8 .sl-t.lit .n{color:var(--ink2)}',
    '@8 .sl-stage{order:3;align-items:flex-start;text-align:left;justify-content:safe center;padding:3cqh 6cqw 4cqh;gap:2.4cqh}',
    '@8 .sl-bs{background:#fff;color:#0b0b0d;font-weight:800;text-transform:uppercase;letter-spacing:.1em;padding:.3cqh 1.4cqw;font-size:clamp(15px,2.2cqw,38px)}',
    '@8 .sl-bq{font-weight:800;text-transform:uppercase;letter-spacing:.01em;line-height:1.02;text-wrap:pretty;max-width:100%;font-size:clamp(34px,6.4cqw,112px)}',
    '@8 .sl-ba{color:#ff5a1f;text-transform:uppercase;font-weight:800;line-height:1;font-size:clamp(38px,7.2cqw,126px)}',
    '@8 .sl-ba::before{content:"Réponse";display:block;color:#a1a1aa;letter-spacing:.14em;font-size:.32em;margin-bottom:.4em}',
    '@8 .sl-bz{border-radius:0;text-transform:uppercase;letter-spacing:.04em;font-weight:800}',
    '@8 .sl-big{text-transform:uppercase;font-weight:800;font-size:clamp(70px,15cqw,260px)}',
    '@8 .sl-timer{width:100%;height:max(10px,2cqh);border-radius:0;background:#2b2b31}@8 .sl-timer i{border-radius:0;background:#ff5a1f}',
    '@8 .sl-podium{align-self:center;width:100%}@8 .sl-podium .b{background:#17171b!important;color:#fff!important;border-radius:0;border-top:1cqh solid var(--tc)}@8 .sl-podium .p:nth-child(2) .b{background:#ff5a1f!important;color:#0b0b0d!important}@8 .sl-podium .pn{color:#fff!important;text-transform:uppercase;font-weight:800}',

    // =====================================================================================================================
    // 26 · JEUX ÉCLAIR : appli d'apprentissage des langues
    //     colonne centrée étroite, police arrondie, gros boutons à bord inférieur épais, équipes en bas
    // =====================================================================================================================
    "@26{--bgc:#ffffff;--ink:#3c3c3c;--mut:#777777;--acc:#58cc02;--line:#e5e5e5;--card:#ffffff;--ok:#58cc02;--bad:#ff4b4b;font-family:'Nunito','Inter',sans-serif;font-weight:700;padding:3cqh 14cqw 2cqh;gap:1.6cqh}",
    '@26 .sl-top{align-items:center;justify-content:center;gap:2cqw;padding:0}',
    '@26 .sl-gname{color:#afafaf;font-weight:900;text-transform:uppercase;letter-spacing:.12em;font-size:clamp(16px,2.4cqw,40px)}',
    '@26 .sl-ph{color:#58cc02;font-weight:900;text-transform:uppercase;letter-spacing:.1em;font-size:clamp(16px,2.4cqw,40px)}',
    '@26 .sl-stage{gap:2.6cqh;padding:0}',
    '@26 .sl-bs{color:#afafaf;font-weight:900;text-transform:uppercase;letter-spacing:.1em;font-size:clamp(15px,2cqw,34px)}',
    '@26 .sl-bq{background:#fff;border:2px solid #e5e5e5;border-bottom-width:6px;border-radius:3cqh;padding:3cqh 3cqw;width:100%;font-weight:900;letter-spacing:0;font-size:clamp(30px,4.6cqw,80px)}',
    '@26 .sl-ba{background:#d7ffb8;color:#58a700;border:2px solid #b8f28b;border-bottom-width:6px;border-radius:3cqh;padding:1.8cqh 2.4cqw;width:100%;font-weight:900;font-size:clamp(32px,4.8cqw,84px)}',
    '@26 .sl-ba::before{content:"Bonne réponse";display:block;font-size:.34em;text-transform:uppercase;letter-spacing:.12em;margin-bottom:.4em}',
    '@26 .sl-bz{border-radius:999px;border-bottom:.8cqh solid rgba(0,0,0,.22);font-weight:900}',
    '@26 .sl-timer{width:100%;height:max(14px,2.6cqh);border-radius:999px;background:#e5e5e5}@26 .sl-timer i{border-radius:999px;background:#58cc02}',
    '@26 .sl-teams{gap:1.6cqw;padding:0 0 1.4cqh}',
    '@26 .sl-t{max-width:none;background:#fff;color:#3c3c3c;border:2px solid #e5e5e5;border-bottom:1.4cqh solid var(--tc);border-radius:3cqh;padding:1.2cqh .8cqw .8cqh;gap:0}',
    '@26 .sl-t .n{color:#777;font-weight:900;font-size:clamp(12px,2.4cqw,42px);gap:.8cqw}@26 .sl-t .n::before{width:2.2cqh;height:2.2cqh;box-shadow:0 0 0 2px #cfcfcf}@26 .sl-t .s{font-weight:900;color:#3c3c3c;font-size:clamp(32px,6.4cqw,110px)}',
    '@26 .sl-t.lit{background:var(--tc);border-color:var(--tc);color:var(--ink2)}@26 .sl-t.lit .n,@26 .sl-t.lit .s{color:var(--ink2)}',
    '@26 .sl-podium .b{background:#e5e5e5!important;color:#777!important;border-radius:3cqh 3cqh 0 0}@26 .sl-podium .p:nth-child(2) .b{background:#58cc02!important;color:#fff!important}@26 .sl-podium .pn{color:#3c3c3c!important;font-weight:900}',

    // =====================================================================================================================
    // 2 · INDICES QUI TOMBENT : messagerie
    //     liste des équipes à gauche (comme la liste des conversations), fil de discussion à droite, barre de saisie en bas
    // =====================================================================================================================
    "@2{--bgc:#0b141a;--ink:#e9edef;--mut:#8696a0;--acc:#00a884;--line:#222d34;--card:#202c33;--ok:#00a884;--bad:#f15c6e;font-family:'Roboto','Inter',sans-serif;font-weight:400;padding:0;gap:0;border-radius:0;overflow:hidden}",
    '@media(min-aspect-ratio:11/10){@2{display:grid;grid-template-columns:27cqw minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:"teams top" "teams stage"}@2 .sl-top{grid-area:top}@2 .sl-stage{grid-area:stage}@2 .sl-teams{grid-area:teams}}',
    '@2 .sl-top{background:#202c33;border-bottom:1px solid #111b21;padding:1.8cqh 2.4cqw;align-items:center}',
    '@2 .sl-gname{display:flex;align-items:center;gap:1.2cqw;font-weight:500;letter-spacing:0;font-size:clamp(18px,2.3cqw,40px);color:#e9edef}@2 .sl-gname::before{content:"";width:5.4cqh;height:5.4cqh;border-radius:50%;background:#00a884;flex:none}',
    '@2 .sl-ph{color:#8696a0;font-weight:400}',
    '@2 .sl-teams{flex-direction:column;justify-content:flex-start;gap:0;padding:0;background:#111b21;border-right:1px solid #222d34}',
    '@2 .sl-teams::before{content:"Équipes";display:block;background:#202c33;color:#e9edef;font-weight:500;font-size:clamp(16px,2.1cqw,36px);padding:2.4cqh 1.8cqw;border-bottom:1px solid #111b21}',
    '@2 .sl-t{flex:none;max-width:none;flex-direction:row;align-items:center;gap:1.2cqw;padding:2.2cqh 1.6cqw;border:0;border-bottom:1px solid #222d34;border-left:.6cqw solid transparent;border-radius:0;background:transparent}',
    '@2 .sl-t .n{flex:1;justify-content:flex-start;font-weight:500;color:#e9edef;font-size:clamp(14px,2.1cqw,36px);gap:1.2cqw}',
    '@2 .sl-t .n::before{width:6cqh;height:6cqh;border-radius:50%;background:var(--tc)}',
    '@2 .sl-t .s{min-width:5.4cqh;height:5.4cqh;padding:0 1cqw;border-radius:999px;background:#00a884;color:#0b141a;display:flex;align-items:center;justify-content:center;font-weight:500;font-size:clamp(16px,2.4cqw,42px)}',
    '@2 .sl-t.lit{background:#2a3942;border-left-color:var(--tc);color:#e9edef}@2 .sl-t.lit .n{color:#e9edef}',
    '@2 .sl-stage{background:#0b141a;align-items:stretch;justify-content:flex-end;text-align:left;padding:2cqh 3cqw 0;gap:1cqh}',
    '@2 .sl-stage::after{content:"Buzze pour proposer ta réponse";flex:none;display:block;margin:1.2cqh -3cqw 0;padding:2.2cqh 3cqw;background:#202c33;color:#8696a0;font-size:clamp(14px,1.9cqw,32px)}',
    '@2 .sl-bs{align-self:center;background:#182229;color:#8696a0;padding:.6cqh 1.4cqw;border-radius:1cqh;font-weight:400;font-size:clamp(14px,1.8cqw,30px)}',
    '@2 .sl-clues{width:min(100%,64cqw);gap:1cqh;align-items:flex-start}',
    '@2 .sl-clues .c{background:#202c33;color:#e9edef;border:0;border-radius:0 1.6cqh 1.6cqh 1.6cqh;padding:1.2cqh 1.6cqw;font-weight:400;font-size:clamp(17px,2.4cqw,42px);text-align:left}',
    '@2 .sl-clues .c i{font-weight:400;color:#8696a0}',
    '@2 .sl-ba{align-self:flex-end;background:#005c4b;color:#e9edef;border-radius:1.6cqh 0 1.6cqh 1.6cqh;padding:1.2cqh 1.8cqw;font-weight:400;font-size:clamp(22px,3.2cqw,56px)}',
    '@2 .sl-bz{align-self:flex-end;border-radius:1.6cqh 0 1.6cqh 1.6cqh;font-weight:500}',
    '@2 .sl-timer{height:max(6px,.8cqh);background:#222d34}@2 .sl-timer i{background:#00a884}',
    '@2 .sl-podium .b{background:#202c33!important;color:#e9edef!important;border-radius:10px 10px 0 0}@2 .sl-podium .p:nth-child(2) .b{background:#00a884!important;color:#0b141a!important}@2 .sl-podium .pn{color:#e9edef!important}',

    // =====================================================================================================================
    // 5 · MOT MYSTÈRE : page de journal
    //     titre centré entre deux filets, résultats sur une ligne, grandes cases de mots croisés, police à empattements
    // =====================================================================================================================
    "@5{--bgc:#f5f0e4;--ink:#1c1c1c;--mut:#6a645a;--acc:#1c1c1c;--line:#1c1c1c;--card:#fffdf7;--ok:#1c1c1c;--bad:#b3261e;font-family:'Libre Baskerville',Georgia,serif;font-weight:400;padding:2.4cqh 5cqw 3cqh;gap:0}",
    '@5 .sl-top{order:1;flex-direction:column;align-items:center;gap:.8cqh;border-top:1cqh solid #1c1c1c;border-bottom:.3cqh solid #1c1c1c;padding:1.8cqh 0 1.4cqh}',
    "@5 .sl-gname{font-family:'Playfair Display',Georgia,serif;font-weight:700;letter-spacing:.01em;font-size:clamp(32px,6.4cqw,110px);line-height:1}",
    '@5 .sl-ph{font-weight:400;font-style:italic;color:#6a645a;font-size:clamp(14px,1.9cqw,32px)}',
    '@5 .sl-teams{order:2;justify-content:center;gap:0;padding:1.4cqh 0;border-bottom:.3cqh solid #1c1c1c}',
    '@5 .sl-t{flex:none;max-width:none;flex-direction:row;align-items:baseline;gap:1cqw;padding:0 2.6cqw;border:0;border-right:1px solid #1c1c1c;border-radius:0;background:transparent}',
    '@5 .sl-t:last-child{border-right:0}',
    '@5 .sl-t .n{font-weight:400;font-style:italic;color:#1c1c1c;font-size:clamp(13px,2.2cqw,38px);gap:1cqw}@5 .sl-t .n::before{width:1.8cqh;height:1.8cqh;border-radius:0;border:1px solid #1c1c1c}',
    "@5 .sl-t .s{font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(26px,4.6cqw,80px)}",
    '@5 .sl-t.lit{background:var(--tc);color:var(--ink2)}@5 .sl-t.lit .n{color:var(--ink2)}',
    '@5 .sl-stage{order:3;gap:3cqh;padding:0}',
    '@5 .sl-bs{color:#1c1c1c;font-weight:700;text-transform:uppercase;letter-spacing:.16em;font-size:clamp(13px,1.8cqw,30px)}',
    "@5 .sl-letters{gap:.6cqw}@5 .sl-letters b{width:clamp(38px,7cqw,116px);height:clamp(38px,7cqw,116px);border:.5cqh solid #1c1c1c;border-radius:0;background:#fffdf7;color:#1c1c1c;font-family:'Playfair Display',Georgia,serif;font-weight:700;font-size:clamp(26px,5cqw,88px)}",
    '@5 .sl-letters b.on{background:#1c1c1c;border-color:#1c1c1c;color:#f5f0e4}',
    '@5 .sl-bq,@5 .sl-ba{color:#1c1c1c;font-weight:700;letter-spacing:0}',
    '@5 .sl-timer{width:60cqw;height:max(8px,.9cqh);border-radius:0;background:#d9d1bd}@5 .sl-timer i{border-radius:0;background:#1c1c1c}',
    "@5 .sl-podium .b{background:#fffdf7!important;color:#1c1c1c!important;border:.5cqh solid #1c1c1c;border-bottom:0;border-radius:0;font-family:'Playfair Display',serif}@5 .sl-podium .p:nth-child(2) .b{background:#1c1c1c!important;color:#f5f0e4!important}@5 .sl-podium .pn{color:#1c1c1c!important;font-family:'Playfair Display',serif}",

    // =====================================================================================================================
    // 7 · ESTIMATION : relevé de mesure bleu nuit
    //     police à chasse fixe, barre d'état en haut, tableau de résultats, équipes en bandeau de cellules en bas
    // =====================================================================================================================
    "@7{--bgc:#0d2137;--ink:#e6f0fa;--mut:#7f9cb8;--acc:#7dd3fc;--line:#2b4764;--card:#12304d;--ok:#7dd3fc;--bad:#ff8a80;font-family:'IBM Plex Mono',ui-monospace,monospace;font-weight:500;padding:0;gap:0;border-radius:0;overflow:hidden;font-feature-settings:'zero' 1}",
    '@7 .sl-top{order:1;background:#12304d;border-bottom:1px solid #2b4764;padding:1.6cqh 3cqw;align-items:center}',
    '@7 .sl-gname{font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:#7dd3fc;font-size:clamp(16px,2.1cqw,36px)}',
    '@7 .sl-ph{font-weight:500;text-transform:uppercase;letter-spacing:.12em;color:#7f9cb8;font-size:clamp(14px,1.9cqw,32px)}',
    '@7 .sl-stage{order:2;gap:2cqh;padding:2cqh 4cqw}',
    '@7 .sl-bs{color:#7f9cb8;font-weight:500;letter-spacing:.06em;font-size:clamp(14px,2cqw,34px)}',
    '@7 .sl-bq{font-weight:700;letter-spacing:-.02em;line-height:1.25;font-size:clamp(26px,3.7cqw,66px)}',
    '@7 .sl-ba{background:transparent;border:.5cqh solid #7dd3fc;color:#7dd3fc;border-radius:0;padding:.8cqh 2cqw;font-weight:700;letter-spacing:-.02em;font-size:clamp(26px,4.2cqw,76px)}',
    '@7 .sl-res{gap:0;background:#12304d;border:1px solid #2b4764;border-radius:0}',
    '@7 .sl-res .r{background:transparent;border:0;border-bottom:1px solid #2b4764;border-radius:0;padding:.9cqh 1.8cqw;font-weight:500;font-size:clamp(16px,2.3cqw,40px);color:#e6f0fa}@7 .sl-res .r:last-child{border-bottom:0}',
    '@7 .sl-res .r::before{content:"";flex:none;width:1.8cqh;height:1.8cqh;border-radius:0;background:var(--tc)}@7 .sl-res .r.win{background:#7dd3fc;color:#0d2137}@7 .sl-res .r.win em,@7 .sl-res .r.win span{color:#0d2137}@7 .sl-res .r em{color:#7f9cb8}@7 .sl-res .r span:last-child{color:#7dd3fc}',
    '@7 .sl-teams{order:3;gap:0;padding:0;border-top:1px solid #2b4764;background:#12304d}',
    '@7 .sl-t{max-width:none;flex-direction:row;justify-content:space-between;align-items:center;gap:1cqw;padding:1.8cqh 2cqw;border:0;border-right:1px solid #2b4764;border-radius:0;background:transparent}@7 .sl-t:last-child{border-right:0}',
    '@7 .sl-t .n{flex:1;justify-content:flex-start;text-transform:uppercase;letter-spacing:.04em;font-weight:500;color:#7f9cb8;font-size:clamp(12px,1.8cqw,30px)}@7 .sl-t .n::before{width:1.7cqh;height:1.7cqh;border-radius:0}',
    '@7 .sl-t .s{font-weight:700;color:#e6f0fa;font-size:clamp(26px,4.4cqw,76px)}',
    '@7 .sl-t.lit{background:var(--tc);color:var(--ink2)}@7 .sl-t.lit .n,@7 .sl-t.lit .s{color:var(--ink2)}@7 .sl-t .rd{background:#7dd3fc;color:#0d2137;border-radius:0}',
    '@7 .sl-timer{height:max(8px,1cqh);border-radius:0;background:#2b4764}@7 .sl-timer i{border-radius:0;background:#7dd3fc}',
    '@7 .sl-podium .b{background:#12304d!important;color:#e6f0fa!important;border:1px solid #2b4764;border-bottom:0;border-radius:0}@7 .sl-podium .p:nth-child(2) .b{background:#7dd3fc!important;color:#0d2137!important}@7 .sl-podium .pn{color:#e6f0fa!important}',
    '.sl-rule{position:relative;width:min(88cqw,1500px);height:5cqh;margin-top:1.4cqh;border-top:.5cqh solid var(--mut);background:repeating-linear-gradient(90deg,var(--mut) 0 .1cqw,transparent .1cqw 1.5cqw) 0 0/100% 1.3cqh no-repeat}',
    '.sl-rule b{position:absolute;top:0;width:3cqh;height:3cqh;border-radius:50%;background:var(--tc);border:.5cqh solid var(--bgc);transform:translate(-50%,-50%)}',
    '.sl-rule .ans{position:absolute;top:-1.8cqh;height:3.6cqh;width:.6cqh;border-radius:1cqh;background:var(--acc);transform:translateX(-50%)}',
    '.sl-rule .ans u{position:absolute;top:100%;left:50%;transform:translateX(-50%);text-decoration:none;white-space:nowrap;color:var(--acc);font-weight:700;font-size:clamp(14px,1.8cqw,30px)}',

    // =====================================================================================================================
    // 6 · ENCHÈRES : page de vente en ligne
    //     bandeau bleu marine, fiche de l'article à gauche (prix en gros, rouge), liste des enchérisseurs à droite
    // =====================================================================================================================
    "@6{--bgc:#eef0f4;--ink:#161b26;--mut:#667085;--acc:#e63946;--line:#dfe3ea;--card:#ffffff;--ok:#16a34a;--bad:#e63946;font-family:'DM Sans','Inter',sans-serif;font-weight:500;gap:2cqh 2cqw;padding:2.4cqh 2.4cqw}",
    '@media(min-aspect-ratio:11/10){@6{display:grid;grid-template-columns:minmax(0,1fr) 30cqw;grid-template-rows:auto minmax(0,1fr);grid-template-areas:"top top" "stage teams"}@6 .sl-top{grid-area:top}@6 .sl-stage{grid-area:stage}@6 .sl-teams{grid-area:teams}}',
    '@6 .sl-top{background:#1b2a49;color:#fff;border-radius:12px;padding:2cqh 2.4cqw;align-items:center}',
    '@6 .sl-gname{color:#fff;font-weight:800;letter-spacing:0;font-size:clamp(20px,2.8cqw,48px)}@6 .sl-ph{color:#b6c2dc;font-weight:500}',
    '@6 .sl-stage{background:#fff;border:1px solid #dfe3ea;border-radius:16px;align-items:flex-start;text-align:left;padding:4cqh 4cqw;gap:2cqh}',
    '@6 .sl-lot{display:inline-block;background:#fde8ea;color:#c0202e;padding:.5cqh 1.4cqw;border-radius:999px;font-weight:700;letter-spacing:.02em;font-size:clamp(14px,1.9cqw,32px)}',
    '@6 .sl-bs{color:#667085;font-weight:500}',
    '@6 .sl-bq{font-weight:800;letter-spacing:-.02em;text-wrap:pretty;font-size:clamp(28px,4.2cqw,74px)}@6 .sl-ba{color:#161b26;font-weight:800;text-align:left}',
    '@6 .sl-big{color:#161b26!important;font-weight:800;letter-spacing:-.03em;font-size:clamp(64px,10cqw,170px);border-bottom:1.2cqh solid var(--tc);padding:0 1.6cqw 0 0}',
    '@6 .sl-big::before{content:"Enchère actuelle";display:block;font-size:.15em;font-weight:500;letter-spacing:0;color:#667085;margin-bottom:.5em}',
    '@6 .sl-big::after{content:" à citer";font-size:.28em;font-weight:500;color:#667085}',
    '@6 .sl-slots{justify-content:flex-start}@6 .sl-slots i{border-radius:1cqh;border:2px solid #dfe3ea;color:#667085;background:#fff;font-weight:700}@6 .sl-slots i.on{background:#1b2a49;border-color:#1b2a49;color:#fff}',
    '@6 .sl-teams{flex-direction:column;justify-content:flex-start;gap:1.2cqh;padding:0}',
    '@6 .sl-teams::before{content:"Enchérisseurs";display:block;color:#667085;font-weight:700;text-transform:uppercase;letter-spacing:.1em;font-size:clamp(13px,1.7cqw,28px);padding:0 .4cqw .2cqh}',
    '@6 .sl-t{flex:none;max-width:none;flex-direction:row;align-items:center;gap:1.2cqw;padding:1.8cqh 1.4cqw;background:#fff;border:1px solid #dfe3ea;border-radius:12px}',
    '@6 .sl-t .n{flex:1;justify-content:flex-start;gap:1.2cqw;font-weight:700;color:#161b26;font-size:clamp(14px,2.2cqw,38px)}@6 .sl-t .n::before{width:4.4cqh;height:4.4cqh;box-shadow:0 0 0 2px rgba(0,0,0,.18)}',
    '@6 .sl-t .s{font-weight:800;color:#161b26;font-size:clamp(24px,3.8cqw,66px)}@6 .sl-t .s::after{content:" pts";font-size:.4em;font-weight:500;color:#667085}',
    '@6 .sl-t.lit{background:var(--tc);border-color:var(--tc);color:var(--ink2)}@6 .sl-t.lit .n,@6 .sl-t.lit .s,@6 .sl-t.lit .s::after{color:var(--ink2)}',
    '@6 .sl-timer{width:100%;height:max(10px,1.2cqh);background:#e7eaf0}@6 .sl-timer i{background:#e63946}',
    '@6 .sl-podium .b{background:#fff!important;color:#161b26!important;border:1px solid #dfe3ea;border-bottom:0;border-radius:10px 10px 0 0}@6 .sl-podium .p:nth-child(2) .b{background:#1b2a49!important;color:#fff!important;border-color:#1b2a49}@6 .sl-podium .pn{color:#161b26!important}',

    // =====================================================================================================================
    // 15 · PATATE CHAUDE : panneau de danger jaune et noir
    //     fond jaune, bombe noire au centre, les équipes de chaque côté (comme autour d'une table), police géométrique
    // =====================================================================================================================
    "@15{--bgc:#ffd60a;--ink:#111111;--mut:#4a4200;--acc:#111111;--line:#111111;--card:#111111;--ok:#111111;--bad:#111111;font-family:'Space Grotesk','Inter',sans-serif;font-weight:700;gap:0 2cqw;padding:2.4cqh 2.4cqw}",
    '@15 .sl-top{border-bottom:1cqh solid #111;padding:0 0 1.2cqh;align-items:center}',
    '@15 .sl-gname{font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#111}@15 .sl-ph{color:#111;font-weight:700;text-transform:uppercase;letter-spacing:.08em}',
    '@media(min-aspect-ratio:11/10){@15{display:grid;grid-template-columns:minmax(0,1fr) 44cqw minmax(0,1fr);grid-template-rows:auto repeat(3,minmax(0,1fr))}@15 .sl-top{grid-column:1/-1;grid-row:1}@15 .sl-stage{grid-column:2;grid-row:2/5}@15 .sl-teams{display:contents}@15 .sl-t{align-self:center;max-width:none;margin:0}',
    '@15 .sl-t:nth-child(1){grid-column:1;grid-row:2}@15 .sl-t:nth-child(2){grid-column:3;grid-row:2}@15 .sl-t:nth-child(3){grid-column:1;grid-row:3}@15 .sl-t:nth-child(4){grid-column:3;grid-row:3}@15 .sl-t:nth-child(5){grid-column:1;grid-row:4}',
    '@15:has(.sl-t:nth-child(2)):not(:has(.sl-t:nth-child(3))) .sl-t:nth-child(1),@15:has(.sl-t:nth-child(2)):not(:has(.sl-t:nth-child(3))) .sl-t:nth-child(2){grid-row:3}',
    '@15:has(.sl-t:nth-child(3)):not(:has(.sl-t:nth-child(4))) .sl-t:nth-child(1){grid-row:3}@15:has(.sl-t:nth-child(3)):not(:has(.sl-t:nth-child(4))) .sl-t:nth-child(2){grid-row:2}@15:has(.sl-t:nth-child(3)):not(:has(.sl-t:nth-child(4))) .sl-t:nth-child(3){grid-column:3;grid-row:4}',
    '@15:has(.sl-t:nth-child(4)):not(:has(.sl-t:nth-child(5))) .sl-t:nth-child(3),@15:has(.sl-t:nth-child(4)):not(:has(.sl-t:nth-child(5))) .sl-t:nth-child(4){grid-row:4}}',
    '@15 .sl-stage{gap:2.4cqh}',
    '@15 .sl-bs{color:#111;font-weight:500;font-size:clamp(16px,2.2cqw,38px)}',
    '@15 .sl-bq{font-weight:700;letter-spacing:-.03em;color:#111;font-size:clamp(28px,4.3cqw,76px)}',
    '@15 .sl-ba{color:#111!important;background:#fff;border:.6cqh solid #111;padding:.8cqh 2cqw;font-weight:700;font-size:clamp(28px,4cqw,70px)}',
    '@15 .sl-big{color:#111;font-weight:700;letter-spacing:-.04em}',
    '@15 .sl-bomb{width:clamp(130px,24cqw,360px);aspect-ratio:1;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0;box-shadow:none;background:#111}',
    '@15 .sl-bomb::after{content:"!";color:#ffd60a;font-weight:700;font-size:clamp(70px,14cqw,210px);line-height:1}',
    '@15 .sl-t{background:#111;color:#ffd60a;border:0;border-radius:1.6cqh;padding:2cqh 1.2cqw;gap:.6cqh;text-align:center}',
    '@15 .sl-t .n{color:#ffd60a;text-transform:uppercase;letter-spacing:.08em;font-weight:700;font-size:clamp(12px,1.9cqw,32px)}@15 .sl-t .n::before{display:none}',
    '@15 .sl-t .hp{color:#fff;font-size:clamp(26px,4.4cqw,76px);letter-spacing:.2em}',
    '@15 .sl-t.lit{background:#fff;color:#111;outline:1cqh solid #111;outline-offset:-1cqh}@15 .sl-t.lit .n,@15 .sl-t.lit .hp{color:#111}',
    '@15 .sl-podium .b{background:#111!important;color:#ffd60a!important;border-radius:1.6cqh 1.6cqh 0 0}@15 .sl-podium .p:nth-child(2) .b{background:#fff!important;color:#111!important;border:.6cqh solid #111;border-bottom:0}@15 .sl-podium .pn{color:#111!important}',

    // ---- écran en hauteur (téléphone) : les équipes passent en rangée sous le jeu ------------------------------------------------------------------------------------
    '@media(max-aspect-ratio:11/10){@2 .sl-stage{order:2}@2 .sl-teams{order:3;flex-direction:row;flex-wrap:wrap;border-right:0;border-top:1px solid #222d34}@2 .sl-teams::before{display:none}@2 .sl-t{flex:1 1 45%;padding:1.4cqh 2cqw}@2 .sl-t .n::before{width:4cqh;height:4cqh}}',
    '@media(max-aspect-ratio:11/10){@6 .sl-teams{flex-direction:row;flex-wrap:wrap}@6 .sl-teams::before{display:none}@6 .sl-t{flex:1 1 45%}@6 .sl-stage{padding:3cqh 4cqw}}',
    '@media(max-aspect-ratio:11/10){@5 .sl-teams{flex-wrap:wrap;row-gap:1cqh}@5 .sl-t{padding:0 2cqw}}',
    '@media(max-aspect-ratio:11/10){@15 .sl-teams{flex-wrap:wrap;gap:1.2cqw}@15 .sl-t{flex:1 1 28%}}',

    // ---- mode sans admin : le nom de l'équipe reste lisible sur tous les fonds (pastille de sa couleur devant) ---------------------------------------------------------
    '@A .sl-sj .sl-sjt,@A .sl-sj .sl-sjs b{color:var(--ink)}',
    '@A .sl-sj .sl-sjt::before{content:"";display:inline-block;width:.62em;height:.62em;border-radius:50%;background:var(--tc);box-shadow:0 0 0 .1em rgba(128,128,128,.55);margin-right:.5em;vertical-align:.04em}',
    '@2 .sl-sj{width:100%;align-items:flex-start}@2 .sl-sj.self{align-items:center}',
    '@5 .sl-teams{flex-wrap:wrap;row-gap:1cqh}@5:has(.sl-t:nth-child(5)) .sl-t{padding:0 1.6cqw}@5:has(.sl-t:nth-child(5)) .sl-t .n{font-size:clamp(12px,1.7cqw,30px)}@5:has(.sl-t:nth-child(5)) .sl-t .s{font-size:clamp(22px,3.6cqw,64px)}',
    '@7:has(.sl-t:nth-child(5)) .sl-t{padding:1.8cqh 1cqw;gap:.4cqw}@7:has(.sl-t:nth-child(5)) .sl-t .n{font-size:clamp(10px,1.45cqw,26px);letter-spacing:0}@7:has(.sl-t:nth-child(5)) .sl-t .s{font-size:clamp(22px,3.6cqw,64px)}',

    // ---- lisibilité à distance : tailles minimales de repli (un jeu qui fixe ses propres tailles les remplace) --------------------------------------------
    '@A .sl-gname{font-size:clamp(22px,2.7cqw,46px)}@A .sl-ph{font-size:clamp(16px,2.1cqw,36px)}',
    '@A .sl-bs{font-size:clamp(15px,2.3cqw,40px)}',
    '@A .sl-bq{font-size:clamp(30px,4.9cqw,86px)}@A .sl-ba{font-size:clamp(34px,5.3cqw,94px)}',
    '@A .sl-bz{font-size:clamp(24px,3.6cqw,60px)}',
    '@A .sl-t .n{font-size:clamp(11px,2.1cqw,36px);justify-content:safe center}@A .sl-t .s{font-size:clamp(26px,4.8cqw,82px)}@A .sl-t{padding-top:1.4cqh;padding-bottom:1.4cqh}',
    '@A .sl-timer{height:max(10px,1.8cqh);border-radius:999px}@A .sl-timer i{border-radius:999px}',
    '@A .sl-clues .c{font-size:clamp(20px,2.9cqw,50px)}@A .sl-res .r{font-size:clamp(20px,2.7cqw,46px)}',
    '@A .sl-sj .sl-sjs{font-size:clamp(17px,2.2cqw,36px)}@A .sl-sj .sl-sjt{font-size:clamp(24px,3.4cqw,58px)}@A .sl-sj .sl-sja{font-size:clamp(36px,6.4cqw,116px)}',

    // ---- panneau de commande : un liseré de la couleur du jeu ----------------------------------------------------------------------------------------------------
    '.sl[data-th] .sl-bar{border-left:.5rem solid var(--thc,#888);padding-left:10px}',
    '.sl[data-th="8"]{--thc:#ff5a1f}.sl[data-th="26"]{--thc:#58cc02}.sl[data-th="2"]{--thc:#00a884}.sl[data-th="5"]{--thc:#1c1c1c}.sl[data-th="7"]{--thc:#7dd3fc}.sl[data-th="6"]{--thc:#e63946}.sl[data-th="15"]{--thc:#ffd60a}',

    // ---- fond de la page derrière l'écran ------------------------------------------------------------------------------------------------------------------------
    'body[data-slth]::before{display:none!important}',
    'body.ecran[data-slth="8"],body[data-slth="8"]{background:#050506!important}body.ecran[data-slth="26"],body[data-slth="26"]{background:#e9ecef!important}',
    'body.ecran[data-slth="2"],body[data-slth="2"]{background:#060b0f!important}body.ecran[data-slth="5"],body[data-slth="5"]{background:#e4ddcc!important}',
    'body.ecran[data-slth="7"],body[data-slth="7"]{background:#071423!important}body.ecran[data-slth="6"],body[data-slth="6"]{background:#dfe3ea!important}',
    'body.ecran[data-slth="15"],body[data-slth="15"]{background:#e6bd00!important}'
  ];

  root.SALLE_THEMES_CSS = FONTS + T.map(function (r) {
    return r.indexOf('@A') >= 0 ? r.replace(/@A/g, ':where(.sl-scr[data-th])') : r.replace(/@(\d+)/g, '.sl-scr[data-th="$1"]');
  }).join('');
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
