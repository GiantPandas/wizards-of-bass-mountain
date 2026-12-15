// ============ Scene: DJ minigame (reproduces "DJminigame.png") ============
'use strict';

GAME.scenes.dj = (() => {
  const BPM = 128, BEAT = 60 / BPM;
  let bg, rng, shotMode;
  let wizard, foxMate, rabMate, beatT, beatCount, groove, combo;
  let popups, sparkles, chestOpened, songDone, doneT;

  function bakeBG() {
    bg = bake(W, H, g => {
      const r = mulberry32(1234);
      // --- base grass ---
      rect(g, 0, 0, W, H, PAL.djGrass);
      // dithered clumps of darker/lighter grass
      for (let i = 0; i < 260; i++) {
        const cx = r() * W, cy = r() * H, rad = 4 + r() * 14;
        const col = r() < 0.55 ? PAL.djGrassDk : (r() < 0.7 ? PAL.djGrassDD : PAL.djGrassLt);
        ditherRect(g, cx - rad, cy - rad * 0.6, rad * 2, rad * 1.2, col, col === PAL.djGrassDk ? PAL.djGrass : col, 0.45);
      }
      // grass blade specks
      for (let i = 0; i < 900; i++) {
        const x = r() * W, y = r() * H;
        px(g, x, y, r() < 0.5 ? PAL.djGrassDD : PAL.djGrassLt);
      }
      // --- winding dirt path (S-curve) ---
      const pathPts = [];
      for (let t = 0; t <= 1; t += 0.012) {
        // curve: top-center down, sweep left, then right toward bottom
        const x = 335 + Math.sin(t * Math.PI * 1.6) * -90 - t * 40 + Math.sin(t * 9) * 6;
        const y = 40 + t * 500;
        pathPts.push([x, y]);
      }
      for (const [x, y] of pathPts) {
        ellipse(g, x, y, 24, 13, PAL.djPathDk);
      }
      for (const [x, y] of pathPts) {
        ellipse(g, x, y, 20, 10, PAL.djPath);
      }
      for (const [x, y] of pathPts) {
        if ((x * 13 + y * 7) % 5 < 2) px(g, x + (r() - 0.5) * 20, y + (r() - 0.5) * 8, PAL.djPathLt);
      }
      // --- bottom-left plateau cliff with waterfall gap ---
      const cliffTop = 396;
      rect(g, 0, cliffTop, 118, H - cliffTop, PAL.djCliff);          // dirt face
      for (let i = 0; i < 70; i++) {
        const x = r() * 112, y = cliffTop + 6 + r() * (H - cliffTop - 8);
        rect(g, x, y, 3 + r() * 9, 2, r() < 0.5 ? PAL.djCliffDk : PAL.djCliffLt);
      }
      // grass cap with overhanging fringe
      rect(g, 0, cliffTop - 12, 126, 12, PAL.djGrass);
      for (let x = 0; x < 126; x += 2) {
        if (r() < 0.7) px(g, x, cliffTop + Math.floor(r() * 4), PAL.djGrassDk);
        if (r() < 0.5) px(g, x, cliffTop - 13 - Math.floor(r() * 2), PAL.djGrassLt);
      }
      // waterfall: gap cut through the cap and face
      rect(g, 44, cliffTop - 6, 48, H - cliffTop + 6, PAL.waterDk);
      for (let i = 0; i < 12; i++) {
        const x = 46 + r() * 42;
        rect(g, x, cliffTop - 6, 3 + r() * 5, H - cliffTop + 6, PAL.water);
      }
      rect(g, 44, cliffTop - 6, 5, H - cliffTop + 6, '#bfeaff');
      rect(g, 87, cliffTop - 6, 5, H - cliffTop + 6, '#bfeaff');
      for (let i = 0; i < 46; i++) {
        const x = 46 + r() * 44, y = cliffTop - 6 + r() * (H - cliffTop);
        px(g, x, y, PAL.foam);
      }
      // lip pool + mist at the top
      ellipse(g, 68, cliffTop - 5, 26, 7, '#bfeaff');
      for (let i = 0; i < 12; i++) px(g, 48 + r() * 40, cliffTop - 9 + r() * 5, '#dff6ff');
      // --- top forest edge: dense canopy wall ---
      rect(g, 0, 0, W, 152, '#0a3530');
      const cr = mulberry32(4);
      for (let x = -16; x < W + 20; x += 17) {
        const hgt = 95 + cr() * 60;
        pineSide(g, x, 150 + cr() * 10, hgt, cr() < 0.5 ? PAL.treeGreen : '#0f4a3e');
      }
      for (let x = -10; x < W + 20; x += 26) {
        const hgt = 70 + cr() * 55;
        pineSide(g, x, 148 + cr() * 14, hgt, PAL.treeMid);
      }
      // light dappling on canopy
      for (let i = 0; i < 240; i++) {
        const x = cr() * W, y = cr() * 140;
        px(g, x, y, cr() < 0.6 ? '#1d6a52' : PAL.treeLite);
      }
      // scalloped under-edge of the canopy (bushes)
      for (let x = -6; x < W + 10; x += 22) {
        ellipse(g, x, 152 + cr() * 8, 14 + cr() * 8, 8 + cr() * 5, PAL.treeGreen);
      }
      // right-side pines & bushes
      pineSide(g, 620, 300, 120, PAL.treeGreen);
      pineSide(g, 588, 306, 90, PAL.treeMid);
      bush(g, 560, 344, 20);
      bush(g, 120, 300, 16);
      // --- right ledge dirt edge (wavy top like the reference plateau) ---
      for (let x = 552; x < W + 8; x += 2) {
        const top = 372 + Math.round(Math.sin(x * 0.11) * 4);
        rect(g, x, top, 2, 34, PAL.djCliff);
        px(g, x, top - 1, PAL.djGrassDk);
      }
      for (let i = 0; i < 40; i++) {
        const x = 556 + r() * (W - 560), y = 378 + r() * 24;
        rect(g, x, y, 3 + r() * 6, 2, r() < 0.5 ? PAL.djCliffDk : PAL.djCliffLt);
      }
      // mid-field pines (like reference bottom-middle pair)
      pineSide(g, 190, 470, 110, PAL.treeGreen);
      pineSide(g, 235, 480, 90, PAL.treeMid);
      bush(g, 300, 500, 14);
      // --- flowers (scattered + tight clusters like the reference) ---
      const clusters = [[150, 300], [420, 246], [250, 420], [95, 250], [478, 305], [545, 452]];
      for (let i = 0; i < 130; i++) {
        let x, y;
        if (i < 75) { x = r() * W; y = 175 + r() * 335; }
        else { const c = clusters[i % clusters.length]; x = c[0] + (r() - 0.5) * 52; y = c[1] + (r() - 0.5) * 38; }
        if (x < 128 && y > 340) continue;                 // waterfall cliff
        if (x > 285 && x < 590 && y < 255) continue;      // booth footprint
        const c = r();
        flower(g, Math.round(x), Math.round(y), c < 0.4 ? '#fff' : (c < 0.72 ? '#ffd23e' : '#f78ef0'));
      }
      // --- wooden bridge bottom-right (planks under the fence) ---
      rect(g, 500, 468, 150, H - 468, PAL.wood);
      for (let y = 468; y < H; y += 12) {
        hline(g, 500, 650, y, PAL.woodDark);
        hline(g, 500, 650, y + 2, PAL.woodLite);
      }
      vline(g, 500, 468, H, PAL.woodDark);
      // --- fence bottom-right ---
      fence(g, 295, 640, 486);
    });
  }

  function bake(w, h, fn) { const c = makeCanvas(w, h); fn(c.getContext('2d')); return c; }

  function pineSide(g, x, baseY, hgt, col) {
    // side-view pine with overlapping layered tiers + trunk
    rect(g, x - 3, baseY - 8, 6, 10, '#5a3a26');
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const ty = baseY - 8 - (hgt - 8) * (i / tiers);
      const tw = hgt * 0.30 * (1 - i / (tiers + 1.4));
      poly(g, [[x, ty - (hgt / tiers) * 1.45], [x - tw, ty], [x + tw, ty]], col);
    }
    // lighter left edge
    for (let i = 0; i < tiers; i++) {
      const ty = baseY - 8 - (hgt - 8) * (i / tiers);
      const tw = hgt * 0.30 * (1 - i / (tiers + 1.4));
      thickLine(g, x - 1, ty - (hgt / tiers) * 1.3, x - tw + 2, ty - 2, 2, PAL.treeLite);
    }
  }

  function bush(g, x, y, r0) {
    ellipse(g, x, y, r0, r0 * 0.62, PAL.treeGreen);
    ellipse(g, x - r0 * 0.3, y - r0 * 0.25, r0 * 0.6, r0 * 0.4, PAL.treeMid);
    for (let i = 0; i < 6; i++) px(g, x - r0 + Math.random() * 0 + (i * r0 / 3), y - r0 * 0.3, PAL.treeLite);
  }

  function flower(g, x, y, col) {
    px(g, x, y, col);
    px(g, x - 1, y, col); px(g, x + 1, y, col);
    px(g, x, y - 1, col); px(g, x, y + 1, col);
    px(g, x, y + 2, '#3f7a34');
  }

  function fence(g, x0, x1, y) {
    // posts + two rails, wood
    for (let x = x0; x <= x1; x += 26) {
      rect(g, x - 3, y - 18, 6, 26, PAL.wood);
      rect(g, x - 3, y - 18, 2, 26, PAL.woodLite);
      rect(g, x - 4, y - 20, 8, 3, PAL.woodDark);
    }
    rect(g, x0, y - 14, x1 - x0, 4, PAL.wood);
    hline(g, x0, x1, y - 14, PAL.woodLite);
    rect(g, x0, y - 4, x1 - x0, 4, PAL.wood);
    hline(g, x0, x1, y - 4, PAL.woodLite);
  }

  // ---------- booth ----------
  function drawBooth(g, t, beatPulse) {
    const bx = 285;
    // plank backdrop wall behind the deck (like the reference's wooden booth wall)
    rect(g, bx + 30, 46, 222, 92, PAL.woodDark);
    for (let x = bx + 30; x < bx + 252; x += 13) {
      rect(g, x + 1, 48, 10, 88, PAL.wood);
      vline(g, x + 1, 48, 88, PAL.woodLite);
    }
    rect(g, bx + 30, 76, 222, 6, PAL.woodDark);
    hline(g, bx + 30, bx + 252, 76, PAL.wood);
    // diagonal brace on the left (visible behind the bear in the reference)
    thickLine(g, bx + 40, 132, bx + 74, 52, 7, PAL.woodDark);

    // back posts + beam
    rect(g, bx + 22, 36, 10, 140, PAL.wood);
    rect(g, bx + 22, 36, 3, 140, PAL.woodLite);
    rect(g, bx + 258, 36, 10, 150, PAL.wood);
    rect(g, bx + 258, 36, 3, 150, PAL.woodLite);
    rect(g, bx + 14, 40, 262, 10, PAL.woodDark);
    hline(g, bx + 14, bx + 276, 40, PAL.wood);

    // synth rack (purple) mounted mid-beam
    rect(g, bx + 108, 52, 100, 34, '#5a2b9e');
    rect(g, bx + 110, 54, 96, 30, PAL.synthBody);
    hline(g, bx + 110, bx + 206, 54, PAL.synthLite);
    for (let i = 0; i < 5; i++) {
      const lit = ((t * 4 + i) | 0) % 3 === 0 ? '#e8d8ff' : '#2a1258';
      rect(g, bx + 116 + i * 18, 60, 8, 6, lit);
    }
    for (let i = 0; i < 4; i++) rect(g, bx + 120 + i * 22, 72, 12, 4, beatPulse > 0.3 ? '#e8d8ff' : '#3a1a78');

    // banners
    banner(g, bx + 34, 52, t);
    banner(g, bx + 250, 78, t + 1.7);

    // deck (turntable table)
    rect(g, bx + 62, 132, 196, 46, '#241a3a');
    rect(g, bx + 64, 134, 192, 8, '#3a2a5e');
    // turntables
    for (const tx of [bx + 78, bx + 196]) {
      rect(g, tx, 142, 46, 30, '#16102b');
      ellipse(g, tx + 23, 157, 17, 10, '#2a1a4e');
      ellipse(g, tx + 23, 157, 12, 7, PAL.synthBody);
      disc(g, tx + 23, 157, 3, '#e8d8ff');
      // tone arm
      thickLine(g, tx + 40, 146, tx + 30, 154, 2, '#b8a8d8');
    }
    // mixer center
    rect(g, bx + 134, 142, 52, 30, '#16102b');
    for (let i = 0; i < 4; i++) {
      rect(g, bx + 140 + i * 12, 148, 6, 6, beatPulse > 0.2 && i % 2 === 0 ? PAL.windowCyan : '#3a2a5e');
      rect(g, bx + 140 + i * 12, 158, 6, 8, '#3a2a5e');
    }

    // deck front (wood planks) down to ground
    rect(g, bx + 40, 178, 240, 62, PAL.wood);
    for (let x = bx + 40; x < bx + 280; x += 16) {
      vline(g, x, 178, 240, PAL.woodDark);
      vline(g, x + 2, 178, 240, PAL.woodLite);
    }
    rect(g, bx + 40, 178, 240, 4, PAL.woodDark);
    // deck skirt shadow
    ditherRect(g, bx + 40, 236, 240, 8, PAL.woodDark, PAL.wood, 0.5);

    // flanking speakers
    djSpeaker(g, bx + 8, 152, 52, 78, beatPulse);
    djSpeaker(g, bx + 222, 164, 52, 76, beatPulse * 0.8);
  }

  function banner(g, x, y, t) {
    // pole
    rect(g, x - 2, y - 14, 4, 110, PAL.wood);
    disc(g, x, y - 16, 4, PAL.gold);
    // pennant with slight sway
    const sway = Math.sin(t * 2) * 1.5;
    poly(g, [
      [x - 16, y], [x + 16, y],
      [x + 14 + sway, y + 58], [x + sway, y + 74], [x - 14 + sway, y + 58],
    ], PAL.bannerRed);
    poly(g, [
      [x - 16, y], [x + 16, y], [x + 15, y + 6], [x - 15, y + 6],
    ], PAL.gold);
    // gold note emblem
    drawA(g, buildNote(1.4, PAL.gold, PAL.goldDark), x - 9 + sway * 0.5, y + 20);
  }

  function djSpeaker(g, x, y, w, h, pulse) {
    rect(g, x, y, w, h, '#241a3a');
    rect(g, x + 2, y + 2, w - 4, h - 4, '#32264e');
    const cx = x + w / 2, cy = y + h * 0.55;
    const r = Math.min(w, h) * 0.3 + pulse * 1.5;
    disc(g, cx, cy, r + 3, '#120a24');
    ellipseRing(g, cx, cy, r, r, PAL.spkRing);
    ellipseRing(g, cx, cy, r - 3, r - 3, '#5a3ab8');
    disc(g, cx, cy, Math.max(2, r * 0.34), pulse > 0.4 ? '#7a5ad0' : '#1e1240');
    for (const [sx, sy] of [[x + 4, y + 4], [x + w - 5, y + 4], [x + 4, y + h - 5], [x + w - 5, y + h - 5]]) px(g, sx, sy, '#8a7ab8');
  }

  // ---------- chest ----------
  function drawChest(g, x, y, opened) {
    rect(g, x, y + 6, 44, 22, PAL.wood);
    hline(g, x, x + 44, y + 6, PAL.woodLite);
    for (let i = 0; i < 4; i++) vline(g, x + 6 + i * 10, y + 8, y + 26, PAL.woodDark);
    if (opened) {
      // lid tilted open
      poly(g, [[x, y + 6], [x + 44, y + 6], [x + 40, y - 12], [x + 4, y - 12]], PAL.woodDark);
      rect(g, x + 4, y + 2, 36, 6, '#ffe08a');
    } else {
      rect(g, x - 2, y - 4, 48, 12, PAL.woodLite);
      hline(g, x - 2, x + 46, y - 4, '#b87850');
      rect(g, x + 18, y + 2, 8, 10, PAL.gold);
      px(g, x + 21, y + 6, PAL.goldDark);
    }
    // gold band corners
    rect(g, x + 2, y + 6, 4, 22, PAL.gold);
    rect(g, x + 38, y + 6, 4, 22, PAL.gold);
  }

  function enter(params) {
    rng = mulberry32(555);
    shotMode = !!params.shot;
    if (params.notes !== undefined) GAME.notes = parseInt(params.notes, 10);
    bakeBG();
    wizard = { x: shotMode ? 315 : 330, y: shotMode ? 340 : 350, vx: 0, vy: 0, facing: 1, danceT: 0 };
    foxMate = { x: shotMode ? 452 : 460, y: shotMode ? 330 : 330, ph: 0.8 };
    rabMate = { x: shotMode ? 400 : 396, y: shotMode ? 452 : 445, ph: 2.1 };
    beatT = shotMode ? BEAT * 0.5 : 0;
    beatCount = 0;
    groove = shotMode ? 12 : 0;
    combo = 0;
    popups = [];
    sparkles = [];
    chestOpened = false;
    songDone = false;
    doneT = 0;
    AUDIO.setTrack('party');
  }

  function popup(x, y, text, col) {
    popups.push({ x, y, text, col, life: 50 });
  }

  function burstAt(x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, sp = 0.8 + rng() * 2.4;
      sparkles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 30 + rng() * 14, max: 44, c: col });
    }
  }

  function update(dt) {
    if (shotMode && !songDone) return;
    const t = GAME.sceneTime;

    // beat clock
    const prevBeat = Math.floor(beatT / BEAT);
    beatT += dt;
    const nowBeat = Math.floor(beatT / BEAT);
    let beatPulse = 0;
    if (nowBeat > prevBeat) {
      beatCount++;
      // ambient note from booth on each beat
      sparkles.push({ x: 360 + rng() * 180, y: 150, vx: (rng() - 0.5) * 0.6, vy: -0.8 - rng() * 0.6, life: 46, max: 46, c: rng() < 0.5 ? PAL.synthLite : '#f78ef0', note: true });
    }
    beatPulse = Math.max(0, 1 - (beatT % BEAT) / (BEAT * 0.55));

    // wizard movement
    if (!songDone) {
      let mx = 0, my = 0;
      if (Input.anyDown('ArrowLeft', 'KeyA', 'PadLeft')) mx -= 1;
      if (Input.anyDown('ArrowRight', 'KeyD', 'PadRight')) mx += 1;
      if (Input.anyDown('ArrowUp', 'KeyW', 'PadUp')) my -= 1;
      if (Input.anyDown('ArrowDown', 'KeyS', 'PadDown')) my += 1;
      const sp = 2.4;
      wizard.x = clamp(wizard.x + mx * sp, 36, W - 36);
      wizard.y = clamp(wizard.y + my * sp * 0.8, 200, H - 34);
      if (mx !== 0) wizard.facing = mx > 0 ? 1 : -1;
      wizard.danceT += dt * (mx || my ? 2 : 1);
    }

    // beat hits
    if (!songDone && Input.anyPressed('KeyJ', 'Space', 'KeyZ', 'KeyX', 'PadA', 'PadB')) {
      const off = Math.min(beatT % BEAT, BEAT - (beatT % BEAT));
      if (off < 0.10) {
        groove += 2; combo++;
        GAME.notes += 10;
        popup(wizard.x, wizard.y - 60, 'PERFECT!', PAL.goldLite);
        burstAt(wizard.x, wizard.y - 20, '#f78ef0', 14);
        AUDIO.beat(true);
      } else if (off < 0.20) {
        groove += 1; combo++;
        GAME.notes += 5;
        popup(wizard.x, wizard.y - 60, 'GOOD', PAL.noteCyan);
        burstAt(wizard.x, wizard.y - 20, '#7fd4f0', 8);
        AUDIO.beat(false);
      } else {
        combo = 0;
        popup(wizard.x, wizard.y - 60, 'MISS', '#9aa0b8');
        AUDIO.hurt();
      }
      if (groove >= 24) {
        songDone = true; doneT = 0;
        AUDIO.fanfare();
      }
    }

    // chest interaction
    if (!chestOpened && Math.abs(wizard.x - 182) < 34 && Math.abs(wizard.y - 215) < 30 &&
        Input.anyPressed('KeyJ', 'KeyE', 'Space', 'PadA', 'PadB')) {
      chestOpened = true;
      GAME.notes += 50;
      popup(182, 190, '+50!', PAL.goldLite);
      burstAt(182, 210, '#ffe08a', 20);
      AUDIO.collect(4);
    }

    if (songDone) {
      doneT += dt;
      if (doneT > 2.2 && Input.anyPressed('Enter', 'Space', 'KeyJ', 'PadStart', 'PadA')) GAME.goto('boss');
      if (doneT > 6) GAME.goto('boss');
    }

    // particles
    for (const s of sparkles) {
      s.x += s.vx; s.y += s.vy; s.vy += 0.03; s.life--;
    }
    sparkles = sparkles.filter(s => s.life > 0);
    for (const p of popups) { p.y -= 0.5; p.life--; }
    popups = popups.filter(p => p.life > 0);

    // companions gently follow-ish (stay near their spots, bob)
    foxMate.ph += dt; rabMate.ph += dt;
  }

  function render(g) {
    const t = GAME.sceneTime;
    g.drawImage(bg, 0, 0);

    // animated waterfall shimmer (deterministic from t)
    for (let i = 0; i < 26; i++) {
      const y = 394 + ((i * 37 + t * 90) % (H - 398));
      const x = 48 + ((i * 53) % 40);
      px(g, x, y, PAL.foam);
      px(g, x + 2, y + 3, '#bfeaff');
    }

    // chest
    drawChest(g, 160, 200, chestOpened);

    // booth (behind characters)
    const beatPulse = Math.max(0, 1 - (beatT % BEAT) / (BEAT * 0.55));
    drawBooth(g, t, shotMode ? 0.6 : beatPulse);

    // DJ bear behind deck, bobbing on beat (scaled up, paws on the turntables)
    const bear = scaleCanvas(buildDJBear(), 1.3);
    const bearBob = shotMode ? 0 : Math.round(beatPulse * 2);
    g.drawImage(bear, 408, 84 - bearBob);

    // companions
    const foxSpr = buildFox('dance');
    const rabSpr = buildRabbit('walk1');
    const foxBob = Math.round(Math.sin((shotMode ? 0.8 : foxMate.ph * 3)) * 2);
    const rabBob = Math.round(Math.sin((shotMode ? 2.1 : rabMate.ph * 3)) * 2);
    drawA(g, foxSpr, foxMate.x - 30, foxMate.y - 62 + foxBob, 1, wizard.x < foxMate.x);
    drawA(g, scaleCanvas(rabSpr, 0.9), rabMate.x - 26, rabMate.y - 58 + rabBob, 1, wizard.x < rabMate.x);

    // player wizard with dance ring
    const wBob = Math.round(Math.abs(Math.sin((shotMode ? 1 : wizard.danceT * 4))) * -3);
    const ringR = shotMode ? 26 : 18 + beatPulse * 9;
    halo(g, wizard.x, wizard.y - 6, ringR - 8, ringR + 8, '#e8d8ff', 0.4);
    ellipseRing(g, wizard.x, wizard.y - 4, ringR, ringR * 0.45, '#f4ecff');
    ellipseRing(g, wizard.x, wizard.y - 4, ringR - 5, (ringR - 5) * 0.45, '#c8a8f8');
    const racSpr = buildRaccoon(wizard.danceT % 1 > 0.5 ? 'run1' : 'idle');
    drawA(g, racSpr, wizard.x - 30, wizard.y - 66 + wBob, 1, wizard.facing < 0);

    // ambient notes around wizard in shot mode (like reference)
    if (shotMode) {
      drawA(g, buildNote(1.8, '#b06ef7', '#6e269a'), 372, 262);
      drawA(g, buildNote(1.5, '#f4ecff', '#b06ef7'), 352, 348);
      drawA(g, buildNote(1.4, '#b06ef7', '#6e269a'), 268, 350);
    }

    // sparkles
    for (const s of sparkles) {
      const a = s.life / s.max;
      if (s.note) drawA(g, buildNote(1.1, s.c, '#6e269a'), s.x - 5, s.y - 6, a);
      else {
        g.globalAlpha = a;
        px(g, s.x, s.y, s.c);
        g.globalAlpha = 1;
      }
    }

    // popups
    for (const p of popups) {
      drawText(g, p.text, p.x, p.y, { scale: 1.4, align: 'center', color: p.col, outline: 2 });
    }

    // song done overlay
    if (songDone) {
      g.globalAlpha = Math.min(0.55, doneT);
      rect(g, 0, 0, W, H, '#0a0620');
      g.globalAlpha = 1;
      drawText(g, 'GREAT SET!', W / 2, H / 2 - 40, { scale: 3, align: 'center', color: PAL.goldLite });
      drawText(g, 'THE OWL AWAITS...', W / 2, H / 2 + 4, { scale: 1.6, align: 'center', color: '#cdd3ff' });
      if (doneT > 2.2 && Math.floor(t * 2) % 2 === 0)
        drawText(g, 'PRESS ENTER', W / 2, H / 2 + 40, { scale: 1.6, align: 'center' });
    }

    // ----- HUD -----
    // portraits + hearts (left)
    const kinds = ['raccoon', 'fox', 'rabbit'];
    for (let i = 0; i < 3; i++) {
      const py = 22 + i * 62;
      rect(g, 18, py - 2, 56, 56, '#14101e');
      rect(g, 20, py, 52, 52, PAL.gold);
      rect(g, 23, py + 3, 46, 46, '#14101e');
      g.drawImage(scaleCanvas(buildPortrait(kinds[i]), 46 / 26), 24, py + 4);
      for (let hI = 0; hI < 3; hI++) {
        g.drawImage(buildHeart(2), 86 + hI * 28, py + 14);
      }
    }
    // note counter (right) with gold note
    const counter = String(GAME.notes);
    g.drawImage(buildNote(1.7, PAL.gold, PAL.goldDark), W - 26 - textWidth(counter, 2) - 28, 14);
    drawText(g, counter, W - 20, 14, { scale: 2, align: 'right' });

    // groove progress (subtle, bottom center; hidden in shot tableaux)
    if (!songDone && !shotMode) {
      const gw = Math.floor(groove / 24 * 200);
      rect(g, W / 2 - 100, H - 18, 200, 6, '#14101e');
      rect(g, W / 2 - 98, H - 16, Math.max(0, gw - 4), 2, PAL.gold);
      drawText(g, 'BEATS ' + groove + '/24', W / 2, H - 32, { scale: 1, align: 'center', color: '#cdd3ff' });
    }
  }

  return { enter, update, render };
})();