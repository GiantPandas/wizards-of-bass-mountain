// ============ Scene: Title screen (reproduces "Title screen.png") ============
'use strict';

GAME.scenes.title = (() => {
  let bgCanvas, stars = [], notes = [], rng;

  function bakeBG() {
    bgCanvas = makeCanvas(W, H);
    const g = bgCanvas.getContext('2d');
    // sky: dithered vertical gradient
    ditherGradient(g, W, H, [
      [0, PAL.skyTop], [120, '#1a1070'], [260, PAL.skyMid], [400, PAL.skyBlue], [H, '#3a3cc2'],
    ]);
    // stars (static part)
    for (const s of stars) px(g, s.x, s.y, s.c);
    // --- mountains ---
    poly(g, [[-20, 330], [90, 210], [200, 300], [300, 250], [420, 340], [-20, 420]], '#241a78');
    poly(g, [[90, 210], [200, 300], [150, 305], [60, 260]], '#2e2390');
    const peakX = 505, peakY = 18;
    poly(g, [[peakX - 210, 340], [peakX, peakY], [peakX + 175, 330], [W, 300], [W, H], [peakX - 260, H]], '#3b2a96');
    poly(g, [[peakX, peakY], [peakX - 210, 340], [peakX - 120, 330], [peakX - 30, 120]], '#5e47b0');
    poly(g, [[peakX, peakY], [peakX + 175, 330], [peakX + 60, 300], [peakX + 18, 90]], '#241a6e');
    poly(g, [
      [peakX - 52, peakY + 62], [peakX - 30, peakY + 30], [peakX - 14, peakY + 44], [peakX, peakY],
      [peakX + 16, peakY + 34], [peakX + 30, peakY + 22], [peakX + 52, peakY + 58],
      [peakX + 30, peakY + 52], [peakX + 14, peakY + 64], [peakX - 2, peakY + 50], [peakX - 18, peakY + 66], [peakX - 34, peakY + 54],
    ], PAL.snowCap);
    poly(g, [[peakX + 16, peakY + 34], [peakX + 30, peakY + 22], [peakX + 52, peakY + 58], [peakX + 34, peakY + 52]], PAL.snowShade);
    // pines (static silhouettes)
    for (const tr of title.treesBack) makePine(g, tr.x, H - 26, tr.h, '#0d1430');
    for (const tr of title.treesFront) makePine(g, tr.x, H + 4, tr.h * 1.15, PAL.treeSil);
  }

  const title = { treesBack: [], treesFront: [] };

  function makePine(g, x, baseY, hgt, col) {
    const w = hgt * 0.55;
    poly(g, [[x, baseY - hgt], [x - w * 0.5, baseY - hgt * 0.45], [x + w * 0.5, baseY - hgt * 0.45]], col);
    poly(g, [[x, baseY - hgt * 0.8], [x - w * 0.7, baseY - hgt * 0.18], [x + w * 0.7, baseY - hgt * 0.18]], col);
    poly(g, [[x, baseY - hgt * 0.55], [x - w * 0.9, baseY], [x + w * 0.9, baseY]], col);
    rect(g, x - 2, baseY, 4, 6, col);
  }

  function enter(params) {
    rng = mulberry32(20261215);
    stars = [];
    for (let i = 0; i < 130; i++) {
      stars.push({
        x: rng() * W, y: rng() * H * 0.75,
        c: rng() < 0.72 ? '#cdd3ff' : (rng() < 0.5 ? PAL.titlePink : PAL.noteCyan),
        tw: rng() * TAU, big: rng() < 0.08,
      });
    }
    title.treesBack = []; title.treesFront = [];
    for (let x = -10; x < W + 20; x += 14 + rng() * 22) {
      title.treesBack.push({ x, h: 60 + rng() * 70 });
    }
    for (let x = -10; x < W + 20; x += 18 + rng() * 30) {
      title.treesFront.push({ x, h: 90 + rng() * 110 });
    }
    for (let y = H * 0.45; y < H; y += 26 + rng() * 30) {
      title.treesFront.push({ x: 8 + rng() * 26, h: 70 + rng() * 60, edge: true });
      title.treesFront.push({ x: W - 8 - rng() * 26, h: 70 + rng() * 60, edge: true });
    }
    bakeBG();
    // floating notes (positions mirror the reference)
    notes = [
      { x: 105, y: 210, s: 2.4, c: '#f78ef0', d: PAL.titlePink, ph: 0.0 },
      { x: 132, y: 236, s: 1.8, c: '#fba7f8', d: PAL.titlePink, ph: 1.4 },
      { x: 253, y: 200, s: 1.9, c: '#b06ef7', d: '#6e269a', ph: 2.2 },
      { x: 543, y: 118, s: 1.7, c: '#f78ef0', d: PAL.titlePink, ph: 0.7 },
      { x: 556, y: 300, s: 2.2, c: '#6fc3f2', d: PAL.noteCyanDk, ph: 1.9 },
      { x: 596, y: 330, s: 1.7, c: '#8fd8ff', d: PAL.noteCyanDk, ph: 2.8 },
      { x: 468, y: 92,  s: 1.5, c: '#f78ef0', d: PAL.titlePink, ph: 3.4 },
    ];
    AUDIO.setTrack('title');
  }

  function update(dt) {
    if (Input.anyPressed('Enter', 'Space', 'KeyZ', 'KeyJ', 'PadStart', 'PadA')) {
      AUDIO.select();
      GAME.goto('platformer');
    }
  }

  // ---- title lettering via rasterized canvas font + gradient + outline ----
  function drawTitle(g) {
    g.save();
    // "The Wizards of" — small cream serif
    g.font = 'bold 30px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const tx = 268, ty = 74;
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      if (dx || dy) { g.fillStyle = '#1a0f08'; g.fillText('The Wizards of', tx + dx * 1.6, ty + dy * 1.6); }
    }
    g.fillStyle = PAL.titleCream;
    g.fillText('The Wizards of', tx, ty);
    g.strokeStyle = '#7e4a16'; g.lineWidth = 1;
    g.strokeText('The Wizards of', tx, ty);

    // "Bass Mountain" — huge gradient display text
    g.font = 'bold 74px Georgia, serif';
    const bx = 300, by = 172;
    // purple glow (dithered offsets)
    g.globalAlpha = 0.28;
    for (let dx = -4; dx <= 4; dx += 2) for (let dy = -4; dy <= 4; dy += 2) {
      if (!dx && !dy) continue;
      g.fillStyle = '#bf2a7f';
      g.fillText('Bass Mountain', bx + dx, by + dy);
    }
    g.globalAlpha = 1;
    // black outline
    for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
      if (!dx && !dy) continue;
      g.fillStyle = '#0d0714';
      g.fillText('Bass Mountain', bx + dx * 1.5, by + dy * 1.5);
    }
    // gradient fill
    const grad = g.createLinearGradient(0, by - 62, 0, by + 12);
    grad.addColorStop(0, '#ffe9a8');
    grad.addColorStop(0.45, PAL.titleOrange);
    grad.addColorStop(1, PAL.titlePink);
    g.fillStyle = grad;
    g.fillText('Bass Mountain', bx, by);
    g.restore();
  }

  function render(g) {
    const t = GAME.sceneTime;
    // --- baked background (sky, stars base, mountains, pines) ---
    g.drawImage(bgCanvas, 0, 0);

    // --- dynamic star twinkle overlay ---
    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(t * 2 + s.tw);
      if (tw < 0.75) continue;                 // only bright phase re-drawn (cheap shimmer)
      g.globalAlpha = tw;
      px(g, s.x, s.y, s.c);
      if (s.big) {
        px(g, s.x - 1, s.y, s.c); px(g, s.x + 1, s.y, s.c);
        px(g, s.x, s.y - 1, s.c); px(g, s.x, s.y + 1, s.c);
      }
    }
    g.globalAlpha = 1;

    // --- floating notes (behind characters, glowing) ---
    for (const n of notes) {
      const bob = Math.sin(t * 1.6 + n.ph) * 4;
      const spr = buildNote(n.s, n.c, n.d);
      halo(g, n.x + spr.width / 2, n.y + bob + spr.height / 2, spr.width * 0.5, spr.width * 0.95, n.c, 0.3);
      drawA(g, spr, n.x, n.y + bob, 0.95);
    }

    // --- characters ---
    const owl = buildOwl({ eyeGlow: false, headphones: true, chain: true });
    drawA(g, owl, 168, 118);                                          // big DJ owl, wings behind title
    const foxBig = scaleCanvas(buildFox('sit', true), 3.2);
    drawA(g, flipX(foxBig), 26, H - 56 - foxBig.height + 8);         // fox lower left, facing left
    const rabBig = scaleCanvas(buildRabbit('stand'), 3.0);
    drawA(g, rabBig, W - 172, H - 44 - rabBig.height + 6);           // rabbit lower right
    const racBig = scaleCanvas(buildRaccoon('idle'), 3.1);
    drawA(g, racBig, W / 2 - 96, H - 24 - racBig.height);            // raccoon center

    // staff for the raccoon (rainbow swirl orb like reference)
    const sx = 453, sy = 305;
    thickLine(g, sx + 2, sy + 8, sx + 92, H - 6, 5, '#7e4a26');
    thickLine(g, sx + 4, sy + 12, sx + 93, H - 12, 2, '#a86a3a');
    halo(g, sx, sy, 8, 24, '#f78ef0', 0.35);
    ellipseRing(g, sx, sy, 12, 12, '#f78ef0');
    ellipseRing(g, sx, sy, 8, 8, '#6fc3f2');
    disc(g, sx, sy, 5, '#b06ef7');
    px(g, sx - 1, sy - 1, '#fff');

    // --- title text on top ---
    drawTitle(g);

    // --- prompt ---
    if (GAME.sceneTime > 1.2 && Math.floor(t * 2) % 2 === 0) {
      drawText(g, 'PRESS ENTER', W / 2, H - 34, { scale: 2, align: 'center', color: PAL.textWhite });
    }
    // little subtitle
    drawText(g, 'NEW BEGGININGS', W / 2, H - 16, { scale: 1, align: 'center', color: '#9aa0e8', outline: 1 });
  }

  return { enter, update, render };
})();