// ============ Scene: Owl boss fight (reproduces "OWL_boss_fight.png") ============
'use strict';

GAME.scenes.boss = (() => {
  const GRAV = 0.46, JUMP_V = -8.6;
  const FLOOR = 452;                    // stage walking line (feet)
  let bg, rng, shotMode;
  let player, boss, waves, shots, bolts, heroSparks, coins, heartsFx;
  let foxBack, wizBack, rabBack;
  let defeatT = 0, victoryT = -1;

  // ---------- hero back-view sprites ----------
  function buildFoxBack() {
    return cached('foxBack', () => outlined(64, 150, g => {
      // tail out from under cloak
      poly(g, [[10, 108], [2, 96], [4, 84], [12, 92], [18, 104]], PAL.foxFur);
      poly(g, [[5, 90], [8, 86], [12, 94]], PAL.foxCream);
      // cloak (flared trapezoid)
      poly(g, [[20, 46], [44, 46], [54, 122], [32, 132], [10, 122]], PAL.cloakRed);
      poly(g, [[26, 50], [38, 50], [44, 118], [32, 124], [20, 118]], PAL.cloakRedDk);
      vline(g, 32, 52, 124, '#5a0e0a');
      poly(g, [[20, 46], [44, 46], [46, 56], [18, 56]], PAL.cloakRedLt);   // collar
      // head from behind
      ellipse(g, 32, 34, 14, 12, PAL.foxFur);
      poly(g, [[20, 28], [14, 8], [28, 20]], PAL.foxFur);                    // ears
      poly(g, [[44, 28], [50, 8], [36, 20]], PAL.foxFur);
      poly(g, [[16, 14], [20, 20], [17, 22]], '#3d1808');
      poly(g, [[48, 14], [44, 20], [47, 22]], '#3d1808');
      px(g, 19, 36, PAL.foxCream); px(g, 45, 36, PAL.foxCream);              // cheek fluff edges
      // feet
      rect(g, 22, 130, 8, 8, '#3d1808');
      rect(g, 36, 130, 8, 8, '#3d1808');
    }, '#2a0e08', 2));
  }

  function buildWizardBack() {
    return cached('wizBack', () => outlined(76, 160, g => {
      // robe (wide flared)
      poly(g, [[24, 56], [52, 56], [66, 136], [38, 148], [10, 136]], PAL.robe);
      poly(g, [[30, 60], [46, 60], [56, 132], [38, 140], [20, 132]], PAL.robeDk);
      vline(g, 38, 62, 140, '#2a0c4e');
      poly(g, [[24, 56], [52, 56], [54, 68], [22, 68]], PAL.robeLite);       // shoulder cape
      // hat from behind: brim + cone leaning left
      ellipse(g, 38, 44, 26, 7, PAL.robeDk);
      poly(g, [[22, 42], [54, 42], [48, 26], [22, 10], [12, 14], [18, 26], [24, 34]], PAL.robe);
      poly(g, [[25, 40], [50, 40], [45, 27], [24, 14], [17, 16], [22, 26]], PAL.robeLite);
      rect(g, 24, 36, 28, 4, PAL.hatBand);
      rect(g, 40, 34, 6, 6, '#8a5a14');
      // grey head-fur peeking under hat
      ellipse(g, 38, 52, 12, 7, PAL.racFurDk);
      // feet
      rect(g, 26, 144, 9, 9, '#241f2e');
      rect(g, 42, 144, 9, 9, '#241f2e');
    }, '#171126', 2));
  }

  function buildRabbitBack() {
    return cached('rabBack', () => outlined(64, 150, g => {
      // cloak
      poly(g, [[20, 50], [44, 50], [54, 122], [32, 132], [10, 122]], PAL.cloakBlue);
      poly(g, [[26, 54], [38, 54], [44, 118], [32, 124], [20, 118]], PAL.cloakBlueDk);
      vline(g, 32, 56, 124, '#14294e');
      poly(g, [[20, 50], [44, 50], [46, 60], [18, 60]], PAL.gold);            // gold collar
      px(g, 30, 54, PAL.goldDark); px(g, 34, 54, PAL.goldDark);
      // hood bulge
      ellipse(g, 32, 48, 12, 8, PAL.cloakBlueDk);
      // ears up from hood (grey backs with pink edges)
      poly(g, [[24, 44], [16, 8], [28, 12], [30, 42]], PAL.rabbitFur);
      poly(g, [[22, 38], [17, 12], [24, 14], [26, 40]], '#e8dcc9');
      poly(g, [[40, 44], [48, 6], [36, 10], [34, 42]], PAL.rabbitFur);
      poly(g, [[42, 38], [47, 10], [40, 12], [38, 40]], '#e8dcc9');
      // head from behind
      ellipse(g, 32, 36, 13, 10, PAL.rabbitFur);
      // headphone cups at sides
      ellipse(g, 20, 38, 5, 6, PAL.headphones);
      ellipse(g, 44, 38, 5, 6, PAL.headphones);
      px(g, 19, 35, PAL.headphoneLite); px(g, 43, 35, PAL.headphoneLite);
      // feet
      rect(g, 22, 130, 8, 8, '#3d322e');
      rect(g, 36, 130, 8, 8, '#3d322e');
    }, '#1a2438', 2));
  }

  // ---------- background ----------
  function bakeBG() {
    bg = bake(W, H, g => {
      ditherGradient(g, W, H, [
        [0, PAL.bossBgTop], [120, '#160f45'], [300, PAL.bossBgMid], [470, PAL.bossBgLow], [H, '#4a2a90'],
      ]);
      const r = mulberry32(808);
      // aurora streaks (subtle, thin)
      g.globalAlpha = 0.35;
      for (let i = 0; i < 4; i++) {
        const x0 = -60 + r() * 300, y0 = -20 + r() * 80;
        poly(g, [[x0, y0], [x0 + 22, y0], [x0 + 330, 470], [x0 + 306, 476]], i % 2 ? '#3a1e88' : '#4a2a9e');
      }
      g.globalAlpha = 1;
      // vertical magenta light streaks (city bass-beams)
      for (let i = 0; i < 14; i++) {
        const x = r() * W, wdt = 2 + Math.floor(r() * 3);
        g.globalAlpha = 0.35 + r() * 0.3;
        rect(g, x, r() * 60, wdt, 480 - r() * 120, i % 3 ? '#a44ae0' : '#f07ae0');
      }
      g.globalAlpha = 1;
      // distant city silhouettes low
      let x = -20;
      while (x < W + 20) {
        const bw = 30 + r() * 60, bh = 60 + r() * 130;
        rect(g, x, 470 - bh, bw, bh, '#2e1a70');
        if (r() < 0.5) rect(g, x + bw * 0.3, 470 - bh - 10, bw * 0.3, 10, '#2e1a70');
        x += bw + 6 + r() * 18;
      }
      // rock debris silhouettes at edges
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1;
        const rx = side < 0 ? r() * 70 : W - r() * 70;
        const ry = 80 + r() * 360;
        ellipse(g, rx, ry, 8 + r() * 16, 6 + r() * 10, '#241542');
        ellipse(g, rx - 2, ry - 2, 5 + r() * 8, 3 + r() * 5, '#3a2470');
      }
    });
  }

  function bake(w, h, fn) { const c = makeCanvas(w, h); fn(c.getContext('2d')); return c; }

  // ---------- stage ----------
  function drawStage(g, t) {
    const cx = W / 2, cy = 486, rx = 310, ry = 56;
    // elliptical glow hugging the rim (flat, never domes into the sky)
    for (let ring = 0; ring < 3; ring++) {
      const scale = 1 + ring * 0.05;
      g.globalAlpha = [0.5, 0.28, 0.14][ring];
      const steps = 240;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * TAU;
        px(g, cx + Math.cos(a) * (rx - 3) * scale, cy - 6 + Math.sin(a) * (ry - 5) * scale,
           ring === 0 ? PAL.rimGlowLt : PAL.rimGlow);
      }
      g.globalAlpha = 1;
    }
    ellipse(g, cx, cy, rx, ry, '#1e1240');
    ellipse(g, cx, cy - 6, rx - 6, ry - 8, PAL.stageTile);
    // tile seams (radial + rings)
    for (let ring = 1; ring <= 3; ring++) {
      ellipseRing(g, cx, cy - 6, (rx - 6) * ring / 3.4, (ry - 8) * ring / 3.4, '#2e1c58');
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      thickLine(g, cx + Math.cos(a) * 30, cy - 6 + Math.sin(a) * 8,
                   cx + Math.cos(a) * (rx - 8), cy - 6 + Math.sin(a) * (ry - 10), 1, '#2e1c58');
    }
    // orange rim light
    ellipseRing(g, cx, cy - 4, rx - 2, ry - 3, PAL.rimGlow);
    ellipseRing(g, cx, cy - 6, rx - 8, ry - 7, PAL.rimGlowLt);
    // front edge thickness
    poly(g, [[cx - rx, cy], [cx + rx, cy], [cx + rx - 30, cy + 22], [cx - rx + 30, cy + 22]], '#160d30');
  }

  function bossSpeaker(g, x, y, pulse) {
    const w = 124, h = 118;
    // light columns rising off the top (bass beams)
    g.globalAlpha = 0.5;
    rect(g, x - w / 2 + 8, 0, 7, y, '#f07ae0');
    rect(g, x + w / 2 - 20, 30, 5, y - 30, '#c95af0');
    g.globalAlpha = 1;
    // purple cabinet
    rect(g, x - w / 2, y, w, h, '#3a2470');
    rect(g, x - w / 2 + 3, y + 3, w - 6, h - 6, '#4a2f8c');
    rect(g, x - w / 2 + 6, y + 6, w - 12, 4, '#5a3aa8');
    const cx = x, cy = y + h * 0.52;
    disc(g, cx, cy, 42, '#2c1a5c');
    ellipseRing(g, cx, cy, 37, 37, '#6e4ac2');
    ellipseRing(g, cx, cy, 30, 30, '#8a5ae0');
    // glowing orange orb core
    halo(g, cx, cy, 8, 26 + pulse * 6, '#f28d3e', 0.5);
    disc(g, cx, cy, 17 + pulse, '#f8c46a');
    disc(g, cx, cy, 11 + pulse, '#fde6d3');
    ellipseRing(g, cx, cy, 22 + pulse, 22 + pulse, '#f28d3e');
    // bright magic arcs over the cabinet
    arcRing(g, cx, y - 4, w * 0.52, 16, '#f78ef0', Math.PI * 1.05, Math.PI * 1.95);
    arcRing(g, cx, y - 4, w * 0.38, 11, '#eafaff', Math.PI * 1.15, Math.PI * 1.85);
    // talons gripping top
    for (let i = -1; i <= 1; i++) {
      poly(g, [[x + i * 22 - 6, y - 4], [x + i * 22, y + 12], [x + i * 22 + 6, y - 4]], PAL.owlTan);
      px(g, x + i * 22, y + 10, PAL.owlTanDk);
    }
  }

  // ---------- EQ bars (dynamic, beat-ish) ----------
  function drawEQ(g, t, intensity) {
    const r = mulberry32(51);
    for (let i = 0; i < 46; i++) {
      const bx = 8 + i * 14.2;
      const base = 40 + r() * 150;
      const hgt = base * (0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.7)) * intensity;
      const col = i % 3 === 0 ? PAL.eqBarLite : PAL.eqBar;
      g.globalAlpha = 0.65;
      rect(g, bx, 300 - hgt, 8, hgt, col);
      g.globalAlpha = 0.9;
      rect(g, bx + 2, 300 - hgt, 4, 6, '#f0b8ff');
      g.globalAlpha = 1;
    }
  }

  function enter(params) {
    rng = mulberry32(616);
    shotMode = !!params.shot;
    if (params.hearts !== undefined) GAME.hearts = parseInt(params.hearts, 10);
    bakeBG();
    foxBack = scaleCanvas(buildFoxBack(), 1.2); wizBack = scaleCanvas(buildWizardBack(), 1.2); rabBack = scaleCanvas(buildRabbitBack(), 1.2);

    player = {
      x: shotMode ? 324 : 200, y: FLOOR - 52, vx: 0, vy: 0,
      w: 26, h: 52, onGround: true, facing: 1, iframes: 0, shootCd: 0, runT: 0,
    };
    boss = {
      hp: shotMode ? 0.78 : 1.0,
      x: W / 2, y: 60, phase: 'idle', pt: 0, next: 'volley',
      flap: 0, shake: 0, hurtT: 0,
    };
    waves = []; shots = []; bolts = []; heroSparks = []; coins = []; heartsFx = [];
    defeatT = 0; victoryT = -1;
    AUDIO.setTrack('boss');
  }

  function burst(x, y, col, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, sp = 0.8 + rng() * 2.6;
      heartsFx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8, life: 30 + rng() * 16, max: 46, c: col });
    }
  }

  function hurtPlayer(fromX) {
    if (player.iframes > 0 || victoryT >= 0) return;
    GAME.hearts--;
    player.iframes = 80;
    player.vy = -5;
    player.vx = player.x < fromX ? -3.6 : 3.6;
    AUDIO.hurt();
    boss.shake = 4;
    if (GAME.hearts <= 0) defeatT = 0.001;
  }

  function update(dt) {
    if (shotMode) return;
    const t = GAME.sceneTime;

    // ----- defeat / victory states -----
    if (defeatT > 0) {
      defeatT += dt;
      if (defeatT > 1.2 && Input.anyPressed('Enter', 'Space', 'KeyJ', 'PadStart', 'PadA')) {
        GAME.hearts = 4;
        GAME.goto('boss', {});
      }
      return;
    }
    if (victoryT >= 0) {
      victoryT += dt;
      if (victoryT > 2.6) { AUDIO.setTrack(null); GAME.goto('victory'); }
      return;
    }

    // ----- player -----
    const left = Input.anyDown('ArrowLeft', 'KeyA', 'PadLeft');
    const right = Input.anyDown('ArrowRight', 'KeyD', 'PadRight');
    if (left) { player.vx -= 0.6; player.facing = -1; }
    else if (right) { player.vx += 0.6; player.facing = 1; }
    else player.vx *= 0.76;
    player.vx = clamp(player.vx, -3.4, 3.4);
    player.vy += GRAV;
    player.x = clamp(player.x + player.vx, 70, W - 96);
    player.y += player.vy;
    if (player.y + player.h >= FLOOR) { player.y = FLOOR - player.h; player.vy = 0; player.onGround = true; }
    else player.onGround = false;
    if (Input.pressed('Space', 'ArrowUp', 'KeyW', 'PadA', 'PadUp') && player.onGround) {
      player.vy = JUMP_V; player.onGround = false; AUDIO.jump();
    }
    if (player.iframes > 0) player.iframes--;
    if (player.shootCd > 0) player.shootCd--;

    // shoot note bolts upward (X primary, J alt)
    if (Input.anyDown('KeyX', 'KeyJ', 'PadB', 'PadX') && player.shootCd === 0) {
      bolts.push({ x: player.x + 13, y: player.y + 8, vx: player.facing * 1.4, vy: -6.2, life: 80 });
      player.shootCd = 20;
      AUDIO.shoot();
    }
    for (const b of bolts) { b.x += b.vx; b.y += b.vy; b.life--; }
    bolts = bolts.filter(b => b.life > 0 && b.y > -20);

    // ----- boss AI -----
    boss.pt += dt;
    if (boss.shake > 0) boss.shake *= 0.86;
    if (boss.hurtT > 0) boss.hurtT -= dt;
    const intensity = 0.7 + 0.3 * Math.sin(t * 2);

    switch (boss.phase) {
      case 'idle':
        boss.y = 60 + Math.sin(t * 1.8) * 4;
        if (boss.pt > 1.5) {
          boss.phase = boss.next; boss.pt = 0;
          boss.next = ['volley', 'slam', 'rain'][(['volley', 'slam', 'rain'].indexOf(boss.next) + 1) % 3];
        }
        break;
      case 'volley': {
        // spawn arcing notes from wing tips toward the player, staggered
        const n = Math.floor(boss.pt / 0.24);
        if (n < 6 && boss.pt > 0.3 + n * 0.24 && !boss['fired' + n]) {
          boss['fired' + n] = true;
          const side = n % 2 ? 1 : -1;
          const sx = boss.x + side * 200, sy = boss.y + 120;
          const T = 1.2, grav = 240;   // px/s flight time & gravity
          const dx = (player.x + 13) - sx, dy = (player.y + 20) - sy;
          shots.push({
            x: sx, y: sy,
            vx: dx / T,
            vy: (dy - 0.5 * grav * T * T) / T,
            grav, life: 240, c: n % 2 ? '#f78ef0' : '#7fd4f0', note: true,
          });
        }
        if (boss.pt > 2.0) { boss.phase = 'idle'; boss.pt = 0; for (const k in boss) if (k.startsWith('fired')) delete boss[k]; }
        break;
      }
      case 'slam': {
        // raise then slam
        if (boss.pt < 0.5) boss.y = 60 - boss.pt * 40;
        else if (boss.pt < 0.7) boss.y = 40 + (boss.pt - 0.5) * 240;
        else {
          if (!boss.slammed) {
            boss.slammed = true;
            boss.y = 60;
            boss.shake = 14;
            AUDIO.slam();
            waves.push({ x: 230, r: 6, max: 420 });
            waves.push({ x: 433, r: 6, max: 420 });
            burst(230, 470, PAL.rimGlow, 16);
            burst(433, 470, PAL.rimGlow, 16);
          }
          if (boss.pt > 1.6) { boss.phase = 'idle'; boss.pt = 0; boss.slammed = false; }
        }
        break;
      }
      case 'rain': {
        const n = Math.floor((boss.pt - 0.2) / 0.3);
        if (n >= 0 && n < 7 && !boss['rained' + n]) {
          boss['rained' + n] = true;
          const rx = 90 + rng() * (W - 180);
          shots.push({ x: rx, y: -14, vx: 0, vy: 150, grav: 0, life: 300, c: '#f78ef0', note: true, fall: true });
          burst(rx, 40, '#f78ef0', 4);
        }
        if (boss.pt > 2.6) { boss.phase = 'idle'; boss.pt = 0; for (const k in boss) if (k.startsWith('rained')) delete boss[k]; }
        break;
      }
    }

    // shot physics (px/s integration)
    for (const s of shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.grav) s.vy += s.grav * dt;
      s.life--;
      // hit player?
      if (player.iframes === 0 && Math.abs(s.x - (player.x + 13)) < 20 && Math.abs(s.y - (player.y + 26)) < 24) {
        hurtPlayer(s.x); s.life = 0;
      }
    }
    shots = shots.filter(s => s.life > 0 && s.y < H + 30);

    // shockwaves
    for (const wv of waves) {
      wv.r += 190 * dt;
      const dist = Math.abs((player.x + 13) - wv.x);
      if (player.iframes === 0 && player.y + player.h > FLOOR - 26 && Math.abs(dist - wv.r) < 14) {
        hurtPlayer(wv.x);
      }
    }
    waves = waves.filter(w => w.r < w.max);

    // player bolts hit boss?
    const bossBox = { x: boss.x - 100, y: boss.y + 40, w: 200, h: 260 };
    for (const b of bolts) {
      if (b.life > 0 && b.x > bossBox.x && b.x < bossBox.x + bossBox.w && b.y > bossBox.y && b.y < bossBox.y + bossBox.h) {
        b.life = 0;
        boss.hp -= 0.012;
        boss.hurtT = 0.15;
        burst(b.x, b.y, '#eafaff', 6);
        if (boss.hp <= 0) {
          boss.hp = 0; victoryT = 0;
          AUDIO.fanfare();
          burst(boss.x, boss.y + 150, '#f78ef0', 40);
        }
      }
    }

    // hero helper sparks (flavor damage)
    if (Math.floor(t / 2.8) !== Math.floor((t - dt) / 2.8) && victoryT < 0) {
      const hx = [177, 471][Math.floor(rng() * 2)];
      heroSparks.push({ x: hx, y: 380, tx: boss.x + (rng() - 0.5) * 120, ty: boss.y + 160, t: 0 });
      boss.hp -= 0.004;
    }
    for (const hs of heroSparks) hs.t += dt * 2.2;
    heroSparks = heroSparks.filter(hs => hs.t < 1);

    // particles
    for (const p of heartsFx) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life--; }
    heartsFx = heartsFx.filter(p => p.life > 0);
  }

  // ---------- render ----------
  function render(g) {
    const t = GAME.sceneTime;
    g.drawImage(bg, 0, 0);
    drawEQ(g, t, shotMode ? 1 : 0.75 + 0.25 * Math.sin(t * 1.3));

    // floating rocks bobbing
    const rr = mulberry32(808);
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1;
      const rx = side < 0 ? rr() * 70 : W - rr() * 70;
      const ry = 80 + rr() * 360 + Math.sin(t * 1.2 + i) * 5;
      ellipse(g, rx, ry, 8 + (i % 4) * 4, 6 + (i % 3) * 3, '#241542');
      ellipse(g, rx - 2, ry - 2, 4 + (i % 3) * 3, 3 + (i % 2) * 2, '#3a2470');
    }

    const shakeX = boss.shake > 0.5 ? Math.round((rng() - 0.5) * boss.shake) : 0;
    const shakeY = boss.shake > 0.5 ? Math.round((rng() - 0.5) * boss.shake) : 0;

    // stage
    drawStage(g, t);

    // magic swirl circles at stage sides (like reference)
    swirl(g, 120, 430, '#f78ef0', t);
    swirl(g, 545, 430, '#7fd4f0', t + 2);

    // boss owl + held speakers
    // boss owl + held speakers (speakers follow the owl's bob)
    const bossDy = shotMode ? 0 : boss.y - 60;
    const owlSpr = buildOwl({ eyeGlow: true, headphones: true, chain: true });
    const pulse = shotMode ? 0.5 : Math.max(0, Math.sin(t * 6));
    bossSpeaker(g, 230 + shakeX, 240 + bossDy * 0.5 + shakeY, pulse);
    bossSpeaker(g, 433 + shakeX, 240 + bossDy * 0.5 + shakeY, pulse * 0.8);
    if (victoryT < 0) {
      g.save();
      if (boss.hurtT > 0) g.globalAlpha = 0.75;
      drawA(g, owlSpr, boss.x - owlSpr.width / 2 + shakeX, boss.y - 40 + shakeY);
      g.restore();
    }

    // shockwaves
    for (const wv of waves) {
      const a = 1 - wv.r / wv.max;
      g.globalAlpha = a;
      ellipseRing(g, wv.x, FLOOR + 16, wv.r, wv.r * 0.3, PAL.rimGlow);
      ellipseRing(g, wv.x, FLOOR + 16, wv.r - 5, (wv.r - 5) * 0.3, PAL.rimGlowLt);
      g.globalAlpha = 1;
    }

    // note shots
    for (const s of shots) {
      halo(g, s.x, s.y, 4, 12, s.c, 0.4);
      drawA(g, buildNote(1.3, s.c, '#6e269a'), s.x - 8, s.y - 9);
    }

    // hero helper sparks
    for (const hs of heroSparks) {
      const x = lerp(hs.x, hs.tx, hs.t), y = lerp(hs.y, hs.ty, hs.t) - Math.sin(hs.t * Math.PI) * 40;
      halo(g, x, y, 2, 8, '#9de8f8', 0.5);
      px(g, x, y, '#eafaff');
    }

    // heroes (backs) + player wizard
    if (shotMode) {
      // tableau: three heroes with magic circles, like reference
      heroCircle(g, 177, 408, '#f78ef0', t);
      g.drawImage(foxBack, Math.round(177 - foxBack.width / 2), 476 - foxBack.height);
      heroCircle(g, 324, 408, '#7fd4f0', t + 1);
      g.drawImage(wizBack, Math.round(324 - wizBack.width / 2), 482 - wizBack.height);
      heroCircle(g, 471, 408, '#9de8f8', t + 2);
      g.drawImage(rabBack, Math.round(471 - rabBack.width / 2), 476 - rabBack.height);
    } else {
      // companions cheer/stand at stage edges; player wizard fights
      const cheerY = victoryT >= 0 ? Math.abs(Math.sin(t * 6)) * -10 : 0;
      g.drawImage(foxBack, 120, 476 - foxBack.height + cheerY);
      g.drawImage(rabBack, W - 170, 476 - rabBack.height - cheerY);
      // player
      if (!(player.iframes > 0 && Math.floor(t * 20) % 2 === 0)) {
        let pose = 'idle';
        if (!player.onGround) pose = player.vy < 0 ? 'jump' : 'idle';
        else if (Math.abs(player.vx) > 0.4) pose = Math.floor(player.runT) % 2 ? 'run1' : 'run2';
        if (Math.abs(player.vx) > 0.4 && player.onGround) player.runT += 0.2;
        const spr = buildRaccoon(pose);
        drawA(g, spr, Math.round(player.x - 19), Math.round(player.y - 21), 1, player.facing < 0);
      }
    }

    // player bolts
    for (const b of bolts) {
      halo(g, b.x, b.y, 3, 9, '#eafaff', 0.45);
      drawA(g, buildNote(1.1, '#ffffff', PAL.noteCyan), b.x - 6, b.y - 7);
    }

    // particles
    for (const p of heartsFx) {
      g.globalAlpha = p.life / p.max;
      px(g, p.x, p.y, p.c);
      g.globalAlpha = 1;
    }

    // victory: owl dissolves into light
    if (victoryT >= 0) {
      g.globalAlpha = Math.max(0, 1 - victoryT / 2);
      drawA(g, owlSpr, boss.x - owlSpr.width / 2, 60 - 40);
      g.globalAlpha = 1;
      if (victoryT > 1) {
        drawText(g, 'THE BASS IS FREE!', W / 2, 250, { scale: 2, align: 'center', color: PAL.goldLite });
      }
    }

    // defeat overlay
    if (defeatT > 0) {
      g.globalAlpha = Math.min(0.6, defeatT * 0.6);
      rect(g, 0, 0, W, H, '#0a0620');
      g.globalAlpha = 1;
      drawText(g, 'THE DROP GOT YOU...', W / 2, H / 2 - 30, { scale: 2, align: 'center', color: PAL.hpFill });
      if (defeatT > 1.2 && Math.floor(t * 2) % 2 === 0)
        drawText(g, 'PRESS ENTER TO TRY AGAIN', W / 2, H / 2 + 10, { scale: 1.5, align: 'center' });
    }

    // ----- HUD: boss health bar (top, like reference) -----
    const bx = 109, bw = 444, by = 16, bh = 26;
    rect(g, bx - 4, by - 4, bw + 8, bh + 8, '#0a0620');
    rect(g, bx - 2, by - 2, bw + 4, bh + 4, PAL.hpBorder);
    rect(g, bx, by, bw, bh, PAL.hpEmpty);
    const fw = Math.round(bw * boss.hp);
    if (fw > 0) {
      rect(g, bx, by, fw, bh, PAL.hpFillDk);
      rect(g, bx, by, fw, bh - 8, PAL.hpFill);
      rect(g, bx, by + 2, fw, 5, PAL.hpFillHi);
    }
    // notch marks
    for (let i = 1; i < 4; i++) vline(g, bx + Math.round(bw * i / 4), by + 2, by + bh - 2, '#0a0620');

    // player hearts bottom-left
    if (!shotMode) {
      for (let i = 0; i < 4; i++) g.drawImage(buildHeart(2, i >= GAME.hearts), 12 + i * 28, H - 30);
    }
  }

  function arcRing(g, cx, cy, rx, ry, col, a0, a1) {
    const steps = Math.max(8, Math.floor((a1 - a0) * Math.max(rx, ry) * 0.6));
    for (let i = 0; i <= steps; i++) {
      const a = lerp(a0, a1, i / steps);
      px(g, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, col);
    }
  }

  function swirl(g, x, y, col, t) {
    halo(g, x, y, 6, 34, col, 0.35);
    const a0 = t * 1.5;
    // broken rotating arcs — vortexy magic circle
    for (let i = 0; i < 3; i++) {
      const base = a0 * (i % 2 ? -1 : 1) + i * 2.1;
      arcRing(g, x, y, 24 - i * 5, (24 - i * 5) * 0.85, i % 2 ? col : '#eafaff', base, base + 1.9);
      arcRing(g, x, y, 24 - i * 5, (24 - i * 5) * 0.85, i % 2 ? col : '#eafaff', base + Math.PI, base + Math.PI + 1.9);
    }
    for (let i = 0; i < 5; i++) {
      const a = a0 + i * TAU / 5;
      px(g, x + Math.cos(a) * 27, y + Math.sin(a) * 22, '#fff');
    }
  }

  function heroCircle(g, x, y, col, t) {
    halo(g, x + 30, y, 8, 40, col, 0.4);
    const a0 = t * 1.2;
    arcRing(g, x + 30, y, 27, 31, col, a0, a0 + 2.2);
    arcRing(g, x + 30, y, 27, 31, col, a0 + Math.PI, a0 + Math.PI + 2.2);
    arcRing(g, x + 30, y, 18, 21, '#eafaff', -a0, -a0 + 2.4);
    arcRing(g, x + 30, y, 9, 10, col, a0 * 1.4, a0 * 1.4 + 2.6);
    px(g, x + 30, y, '#fff');
  }

  return { enter, update, render };
})();