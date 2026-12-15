// ============ Scene: Victory / The End ============
'use strict';

GAME.scenes.victory = (() => {
  let bg, stars = [], confetti = [], rng;

  function enter(params) {
    rng = mulberry32(777);
    GAME.bootNotes = GAME.notes;
    bg = makeCanvas(W, H);
    const g = bg.getContext('2d');
    ditherGradient(g, W, H, [
      [0, PAL.skyTop], [140, '#1a1070'], [300, PAL.skyMid], [H, PAL.skyBlue],
    ]);
    // mountain silhouette backdrop
    poly(g, [[180, H], [430, 120], [664, H]], '#241a78');
    poly(g, [[430, 120], [470, 170], [520, 150], [664, 340], [664, H], [180, H]], '#1e1668');
    poly(g, [[410, 160], [430, 120], [452, 158], [438, 150], [424, 162]], PAL.snowCap);
    stars = [];
    for (let i = 0; i < 110; i++) {
      stars.push({ x: rng() * W, y: rng() * H * 0.7, c: rng() < 0.75 ? '#cdd3ff' : PAL.titlePink, tw: rng() * TAU });
    }
    confetti = [];
    for (let i = 0; i < 40; i++) {
      confetti.push({
        x: rng() * W, y: rng() * H, vy: 0.5 + rng() * 1.2, ph: rng() * TAU,
        c: [PAL.titlePink, '#f78ef0', PAL.noteCyan, PAL.goldLite][i % 4], s: 1 + (i % 3) * 0.5,
      });
    }
    AUDIO.setTrack('title');
  }

  function update(dt) {
    const t = GAME.sceneTime;
    for (const c of confetti) {
      c.y += c.vy;
      c.x += Math.sin(t * 2 + c.ph) * 0.6;
      if (c.y > H + 10) { c.y = -10; c.x = rng() * W; }
    }
    if (GAME.sceneTime > 2 && Input.anyPressed('Enter', 'Space', 'KeyZ', 'PadStart', 'PadA')) {
      AUDIO.select();
      GAME.goto('title');
    }
  }

  function render(g) {
    const t = GAME.sceneTime;
    g.drawImage(bg, 0, 0);
    for (const s of stars) {
      g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + s.tw);
      px(g, s.x, s.y, s.c);
    }
    g.globalAlpha = 1;

    // peaceful owl centered behind text
    const owl = buildOwl({ eyeGlow: false });
    drawA(g, owl, W / 2 - owl.width / 2, 90);

    // trio below, cheering (bounce)
    const bounce = Math.abs(Math.sin(t * 3)) * -6;
    const fox = scaleCanvas(buildFox('dance'), 1.6);
    const rab = scaleCanvas(buildRabbit('dance'), 1.6);
    const rac = scaleCanvas(buildRaccoon('jump'), 1.6);
    drawA(g, flipX(fox), 130, H - 150 + bounce);
    drawA(g, rac, W / 2 - rac.width / 2, H - 160 - bounce * 0.6);
    drawA(g, rab, W - 130 - rab.width, H - 150 - bounce);

    // confetti notes
    for (const c of confetti) {
      drawA(g, buildNote(c.s, c.c, '#6e269a'), c.x, c.y, 0.9);
    }

    drawText(g, 'THE END', W / 2, 300, { scale: 4, align: 'center', color: PAL.titleGold, outlineColor: '#0d0714' });
    drawText(g, 'THANKS FOR PARTIES WITH THE WIZARDS', W / 2, 350, { scale: 1.4, align: 'center', color: '#cdd3ff' });
    drawText(g, 'NOTES COLLECTED: ' + GAME.notes, W / 2, 376, { scale: 1.4, align: 'center', color: PAL.noteCyan });
    if (t > 2 && Math.floor(t * 2) % 2 === 0) {
      drawText(g, 'PRESS ENTER FOR TITLE', W / 2, H - 30, { scale: 1.5, align: 'center' });
    }
  }

  return { enter, update, render };
})();