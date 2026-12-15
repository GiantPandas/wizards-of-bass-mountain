// ============ Scene: Platformer level (reproduces "Platforming_Levels.png") ============
'use strict';

GAME.scenes.platformer = (() => {
  const WORLD_W = 2500;
  const GRAV = 0.42, JUMP_V = -7.8, MOVE_ACC = 0.55, MOVE_MAX = 3.1;

  let bgSky, bgFar, bgNear, bgBridge, bgWorld;
  let player, rats, pickups, bolts, particles, cam, rng, shotMode, goalX;
  let springs = [], checkpoints = [], spawnX = 70, spawnY = 300;
  let hedgehogT = 0;

  // platform list: type 'ground' fills dirt to screen bottom; 'float' gets shallow body
  const plats = [
    { x: -60,  y: 354, w: 364, type: 'ground' },          // start ground (hedgehog)
    { x: 58,   y: 258, w: 212, type: 'float', truss: [170, 224] },
    { x: 437,  y: 230, w: 290, type: 'float', truss: [600, 650] },   // right upper ledge (rat)
    { x: 430,  y: 424, w: 310, type: 'ground' },          // lower-right ledge
    { x: 790,  y: 340, w: 190, type: 'float', truss: [850, 896] },
    { x: 1020, y: 268, w: 170, type: 'float' },
    { x: 1230, y: 356, w: 230, type: 'ground' },
    { x: 1500, y: 290, w: 160, type: 'float', truss: [1550, 1596] },
    { x: 1700, y: 380, w: 270, type: 'ground' },
    { x: 2010, y: 310, w: 200, type: 'float', truss: [2070, 2116] },
    { x: 2240, y: 250, w: 320, type: 'float' },           // goal ledge
  ];

  const ratDefs = [
    { plat: 2, x: 540, min: 460, max: 660 },
    { plat: 3, x: 560, min: 450, max: 700 },
    { plat: 6, x: 1300, min: 1240, max: 1420 },
    { plat: 8, x: 1780, min: 1710, max: 1930 },
    { plat: 10, x: 2300, min: 2250, max: 2440 },
  ];

  const pickupDefs = [
    [172, 226], [240, 200], [330, 170],                    // start area arc
    [500, 180], [620, 170],                                 // over right ledge
    [720, 260], [830, 290], [900, 250],                     // gap crossing
    [1060, 220], [1140, 200],                               // high float
    [1290, 310], [1380, 310],
    [1540, 240], [1620, 220],
    [1770, 330], [1870, 330],
    [2060, 260], [2150, 230],
    [2320, 200], [2420, 190],
    // spring-bonus arcs (only reachable with a good bounce)
    [245, 195], [635, 300], [1330, 210], [1355, 200], [1825, 240],
  ];

  // bounce pads: [x, platform-top y]
  const springDefs = [[250, 354], [640, 424], [1330, 356], [1830, 380]];
  // checkpoint flags: [x, platform-top y]
  const cpDefs = [[560, 424], [1250, 356], [1720, 380]];

  // ---------- baking static layers ----------
  function bake(w, h, fn) { const c = makeCanvas(w, h); fn(c.getContext('2d')); return c; }

  function buildSkyline(g, worldW, opts) {
    const r = mulberry32(opts.seed);
    let x = -40;
    while (x < worldW + 60) {
      const bw = opts.wMin + r() * (opts.wMax - opts.wMin);
      const bh = opts.hMin + r() * (opts.hMax - opts.hMin);
      const by = opts.baseY - bh;
      rect(g, x, by, bw, bh + 200, r() < 0.5 ? opts.col : opts.colAlt);
      // roof edges
      hline(g, x, x + bw, by, opts.edge);
      if (r() < 0.4) rect(g, x + bw * 0.2, by - 8, bw * 0.25, 8, opts.colAlt);   // roof box
      if (r() < 0.35) {                                                            // antenna
        vline(g, x + bw * 0.7, by - 26, by, opts.edge);
        px(g, x + bw * 0.7, by - 27, PAL.antennaTip);
        px(g, x + bw * 0.7 - 1, by - 27, PAL.antennaTip);
        px(g, x + bw * 0.7 + 1, by - 27, PAL.antennaTip);
      }
      // windows
      const cols = Math.floor(bw / 9), rows = Math.floor(bh / 13);
      for (let cy = 0; cy < rows; cy++) {
        for (let cx2 = 0; cx2 < cols; cx2++) {
          if (r() < opts.litChance) {
            const c = r() < 0.75 ? PAL.windowPink : PAL.windowCyan;
            rect(g, x + 4 + cx2 * 9, by + 6 + cy * 13, 3, 5, c);
          } else if (r() < 0.3) {
            rect(g, x + 4 + cx2 * 9, by + 6 + cy * 13, 3, 5, opts.dimWin);
          }
        }
      }
      x += bw + 4 + r() * 26;
    }
  }

  function bakeWorld() {
    bgWorld = bake(WORLD_W, H, g => {
      const r = mulberry32(777);
      for (const p of plats) {
        const depth = p.type === 'ground' ? H - p.y : 84;
        // dirt body
        rect(g, p.x, p.y + 8, p.w, depth - 8, PAL.dirtMid);
        // dirt texture: speckles + rocks
        for (let i = 0; i < p.w * depth / 260; i++) {
          const rx = p.x + r() * p.w, ry = p.y + 10 + r() * (depth - 14);
          const c = r();
          px(g, rx, ry, c < 0.5 ? PAL.dirtLite : (c < 0.8 ? PAL.dirtDark : PAL.rockLite));
        }
        for (let i = 0; i < p.w / 40; i++) {   // embedded rocks
          const rx = p.x + 12 + r() * (p.w - 24), ry = p.y + 26 + r() * (depth - 36);
          ellipse(g, rx, ry, 5 + r() * 7, 4 + r() * 5, PAL.dirtDark);
          ellipse(g, rx - 1, ry - 2, 4 + r() * 5, 3 + r() * 3, PAL.dirtLite);
        }
        // bottom shade
        if (p.type === 'float') {
          ditherRect(g, p.x, p.y + depth - 14, p.w, 14, PAL.dirtDark, PAL.dirtDeep, 0.6);
        } else {
          rect(g, p.x, H - 26, p.w, 26, PAL.dirtDark);
          ditherRect(g, p.x, H - 40, p.w, 16, PAL.dirtMid, PAL.dirtDark, 0.5);
        }
        // grass cap
        rect(g, p.x, p.y, p.w, 9, PAL.grassLite);
        rect(g, p.x, p.y + 7, p.w, 4, PAL.grassMid);
        // top tufts
        for (let tx = p.x; tx < p.x + p.w; tx += 3) {
          if (r() < 0.5) px(g, tx, p.y - 1 - Math.floor(r() * 3), PAL.grassLite);
          if (r() < 0.25) px(g, tx, p.y, '#8fd47e');
        }
        // hanging fringe strands under the cap
        for (let fx = p.x; fx < p.x + p.w; fx += 2) {
          const len = 3 + Math.floor(r() * 13);
          vline(g, fx, p.y + 9, p.y + 8 + len, PAL.grassTeal);
          if (len > 9) px(g, fx, p.y + 8 + len, PAL.grassDeep);
          if (r() < 0.3) px(g, fx, p.y + 10 + Math.floor(len / 2), PAL.grassMid);
        }
        // side edges darker
        vline(g, p.x, p.y, p.y + depth - 1, PAL.dirtDeep);
        vline(g, p.x + p.w - 1, p.y, p.y + depth - 1, PAL.dirtDeep);

        // truss tower
        if (p.truss) {
          const [tx0, tx1] = p.truss;
          const tw = tx1 - tx0;
          rect(g, tx0, p.y + depth - 6, tw, H - p.y, '#141038');            // shadow core
          vline(g, tx0, p.y + depth - 6, H, PAL.truss);
          vline(g, tx1, p.y + depth - 6, H, PAL.truss);
          vline(g, tx0 + 1, p.y + depth - 6, H, PAL.trussLite);
          const step = 26;
          for (let yy = p.y + depth + 4; yy < H; yy += step) {
            thickLine(g, tx0 + 2, yy, tx1 - 2, yy + step, 2, PAL.truss);
            thickLine(g, tx1 - 2, yy, tx0 + 2, yy + step, 2, PAL.truss);
            hline(g, tx0, tx1, yy, PAL.truss);
            px(g, tx0 + 1, yy, PAL.trussLite);
          }
        }
      }
    });
  }

  function enter(params) {
    rng = mulberry32(4242);
    shotMode = !!params.shot;
    GAME.notes = params.notes !== undefined ? parseInt(params.notes, 10) : (GAME.bootNotes || 0);
    GAME.hearts = params.hearts !== undefined ? parseInt(params.hearts, 10) : 4;

    // ----- bake background layers -----
    bgSky = bake(W, H, g => {
      ditherGradient(g, W, H, [
        [0, '#221395'], [90, PAL.plSkyTop], [200, '#3a34c6'],
        [330, '#5847d6'], [430, PAL.plHaze], [540, '#7a52cc'],
      ]);
      const r = mulberry32(31);
      for (let i = 0; i < 90; i++) {
        const sx = r() * W, sy = r() * H * 0.5;
        px(g, sx, sy, r() < 0.8 ? '#cdd3ff' : PAL.windowPink);
      }
    });
    bgFar = bake(W + WORLD_W * 0.2, H, g => {
      const r = mulberry32(9);
      // glow haze near horizon (scattered dots — no hard rect seam)
      for (let i = 0; i < 5200; i++) {
        const hx2 = r() * g.canvas.width, hy = 196 + r() * 180;
        const fall = 1 - Math.abs((hy - 286) / 92);        // brightest at band center
        if (r() < fall * 0.45) px(g, hx2, hy, '#5a48d8');
      }
      buildSkyline(g, g.canvas.width, {
        seed: 9, wMin: 40, wMax: 90, hMin: 90, hMax: 230, baseY: 360,
        col: PAL.bldgFar, colAlt: PAL.bldgFarDk, edge: '#5f52e0', dimWin: '#2a2478', litChance: 0.10,
      });
    });
    bgNear = bake(W + WORLD_W * 0.45, H, g => {
      buildSkyline(g, g.canvas.width, {
        seed: 21, wMin: 56, wMax: 120, hMin: 130, hMax: 300, baseY: 430,
        col: PAL.bldgNear, colAlt: PAL.bldgNearDk, edge: '#453a9e', dimWin: '#251d6e', litChance: 0.14,
      });
    });
    bgBridge = bake(W + WORLD_W * 0.6, H, g => {
      const deckY = 246;
      // piers + arches
      const span = 350;
      for (let x0 = -100; x0 < g.canvas.width + 100; x0 += span) {
        // pier columns
        rect(g, x0 - 7, deckY, 14, 190, PAL.bridgeDark);
        rect(g, x0 - 5, deckY, 3, 190, PAL.bridge);
        // arch (half ring under deck) — solid 3px curve
        const cx = x0 + span / 2, rad = span * 0.42;
        let prevA = null;
        for (let a = 0; a <= Math.PI; a += 0.05) {
          const ax = cx + Math.cos(a) * rad, ay = deckY + 8 + Math.sin(a) * rad * 0.62;
          if (prevA) thickLine(g, prevA[0], prevA[1], ax, ay, 3, PAL.bridge);
          prevA = [ax, ay];
        }
        // hangers
        for (let hx = x0 + 30; hx < x0 + span - 20; hx += 22) {
          const t = (hx - cx) / rad;
          const archY = deckY + 8 + Math.sqrt(Math.max(0, 1 - t * t)) * rad * 0.62;
          vline(g, hx, deckY + 6, archY, PAL.bridgeDark);
        }
      }
      // deck
      rect(g, 0, deckY - 8, g.canvas.width, 12, PAL.bridge);
      hline(g, 0, g.canvas.width, deckY - 8, PAL.bridgeLite);
      hline(g, 0, g.canvas.width, deckY + 3, PAL.bridgeDark);
      // railing posts
      for (let x = 0; x < g.canvas.width; x += 12) vline(g, x, deckY - 16, deckY - 8, '#453ac8');
      hline(g, 0, g.canvas.width, deckY - 16, PAL.bridge);
    });
    bakeWorld();

    // ----- entities -----
    player = {
      x: shotMode ? 300 : 70, y: shotMode ? 128 : plats[0].y - 56,
      vx: 0, vy: 0, w: 26, h: 52, onGround: false, facing: 1,
      iframes: 0, runT: 0, coyote: 0, jumpBuf: 0, shootCd: 0, flying: false,
    };
    rats = ratDefs.map((d, i) => ({
      x: shotMode && d.plat === 2 ? 545 : d.x,
      y: plats[d.plat].y - 50, vx: 0.7, dir: -1,
      min: d.min, max: d.max, dead: shotMode && i !== 0, t: rng() * 100, plat: d.plat,
    }));
    pickups = pickupDefs.map(p => ({ x: p[0], y: p[1], taken: false, ph: rng() * TAU }));
    springs = springDefs.map(s => ({ x: s[0], y: s[1], sq: 0 }));
    checkpoints = cpDefs.map(c => ({ x: c[0], y: c[1], on: false }));
    spawnX = 70; spawnY = plats[0].y - player.h - 2;
    bolts = [];
    particles = [];
    cam = { x: shotMode ? 0 : 0, shake: 0 };
    goalX = 2470;
    hedgehogT = 0;

    if (shotMode) {
      // sparkle trail arc from the note pickup up to the flying raccoon (like reference)
      const ax = 172, ay = 240, bx = 300, by = 160;
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const mx = lerp(ax, bx, t);
        const my = lerp(ay, by, t) - Math.sin(t * Math.PI) * 34;
        particles.push({ x: mx + (rng() - 0.5) * 8, y: my + (rng() - 0.5) * 8, life: 999, max: 999, c: rng() < 0.6 ? '#7fd4f0' : '#eafaff', kind: 'spark', vy: 0 });
      }
      particles.push({ x: 252, y: 140, life: 999, max: 999, c: '#fff', kind: 'note', vy: 0 });
      particles.push({ x: 366, y: 150, life: 999, max: 999, c: '#fff', kind: 'note', vy: 0 });
    }
    AUDIO.setTrack('level');
  }

  // ---------- helpers ----------
  function hurtPlayer(fromX) {
    if (player.iframes > 0) return;
    GAME.hearts--;
    player.iframes = 90;
    player.vy = -4.5;
    player.vx = player.x + 13 < fromX ? -3.4 : 3.4;
    AUDIO.hurt();
    cam.shake = 8;
    if (GAME.hearts <= 0) respawn();
  }

  function respawn() {
    GAME.hearts = 4;
    player.x = spawnX; player.y = spawnY - 30;
    player.vx = 0; player.vy = 0; player.iframes = 90;
    cam.x = clamp(player.x - W * 0.42, 0, WORLD_W - W);
  }

  function burst(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU, sp = 0.6 + rng() * 2;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, life: 24 + rng() * 16, max: 40, c: col, kind: 'spark', grav: 0.06 });
    }
  }

  // ---------- update ----------
  function update(dt) {
    hedgehogT += dt;
    if (shotMode) return;   // static tableau for screenshots

    // --- player movement ---
    const left = Input.anyDown('ArrowLeft', 'KeyA', 'PadLeft');
    const right = Input.anyDown('ArrowRight', 'KeyD', 'PadRight');
    const jumpHeld = Input.anyDown('Space', 'ArrowUp', 'KeyW', 'PadA', 'PadUp');

    if (left) { player.vx -= MOVE_ACC; player.facing = -1; }
    else if (right) { player.vx += MOVE_ACC; player.facing = 1; }
    else player.vx *= 0.78;
    player.vx = clamp(player.vx, -MOVE_MAX, MOVE_MAX);

    if (Input.pressed('Space', 'ArrowUp', 'KeyW', 'PadA', 'PadUp')) player.jumpBuf = 7;
    if (player.jumpBuf > 0) player.jumpBuf--;
    if (player.coyote > 0) player.coyote--;

    const wasGround = player.onGround;
    // gravity / flight
    player.flying = !player.onGround && jumpHeld && player.vy > -3;
    const grav = player.flying ? GRAV * 0.2 : GRAV;
    player.vy += grav;
    if (player.flying) player.vy = Math.min(player.vy, 1.3);
    if (!jumpHeld && player.vy < -2.5) player.vy *= 0.86;   // variable jump height

    // integrate & collide (vertical then horizontal, platforms are one-way tops)
    const prevBottom = player.y + player.h;
    player.x += player.vx;
    player.y += player.vy;
    player.onGround = false;
    for (const p of plats) {
      if (player.x + player.w > p.x + 3 && player.x < p.x + p.w - 3) {
        if (prevBottom <= p.y + 2 && player.y + player.h >= p.y && player.vy >= 0) {
          player.y = p.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.coyote = 7;
        }
      }
    }
    if (player.onGround && !wasGround) { /* landing puff */ burst(player.x + 13, player.y + player.h, '#b8a8d8', 5); }

    // springs: land on a pad = big bounce (reach the bonus note arcs)
    for (const s of springs) {
      if (s.sq > 0) s.sq--;
      if (player.onGround && Math.abs(player.x + 13 - s.x) < 15 && Math.abs(player.y + player.h - s.y) < 9) {
        player.vy = -12.4; player.onGround = false; player.jumpBuf = 0;
        s.sq = 14;
        burst(s.x, s.y - 4, '#f78ef0', 8);
        AUDIO.jump();
      }
    }

    // checkpoint flags: touching one sets the respawn point
    for (const cp of checkpoints) {
      if (!cp.on && player.x + 13 > cp.x) {
        cp.on = true; spawnX = cp.x + 4; spawnY = cp.y - player.h - 2;
        burst(cp.x, cp.y - 44, '#f78ef0', 14);
        AUDIO.collect(3);
      }
    }

    if (player.y < 16) { player.y = 16; player.vy = Math.max(0, player.vy); }
    if (player.y > H + 40) {                 // fell into a pit: lose a heart, back to checkpoint
      GAME.hearts--; AUDIO.hurt(); cam.shake = 8;
      if (GAME.hearts <= 0) GAME.hearts = 4;
      respawn();
    }

    if (player.onGround && player.jumpBuf > 0) {
      player.vy = JUMP_V; player.onGround = false; player.jumpBuf = 0;
      AUDIO.jump();
    }

    // flight sparkles + occasional note
    if (player.flying) {
      if (Math.floor(GAME.time * 60) % 3 === 0) {
        particles.push({
          x: player.x + 13 - player.facing * 14 + (rng() - 0.5) * 8,
          y: player.y + 20 + (rng() - 0.5) * 26,
          vx: -player.facing * (0.4 + rng()), vy: -0.3 - rng() * 0.5,
          life: 26, max: 26, c: rng() < 0.5 ? '#7fd4f0' : (rng() < 0.7 ? '#eafaff' : '#f78ef0'),
          kind: 'spark', grav: 0,
        });
      }
      if (Math.floor(GAME.time * 60) % 34 === 0) {
        particles.push({ x: player.x + 13 - player.facing * 18, y: player.y + 16, vx: -player.facing * 0.5, vy: -0.7, life: 50, max: 50, c: '#fff', kind: 'note', grav: 0 });
      }
    }

    // shooting (X primary, J alt)
    if (player.shootCd > 0) player.shootCd--;
    if (Input.anyDown('KeyX', 'KeyJ', 'PadB', 'PadX') && player.shootCd === 0) {
      bolts.push({ x: player.x + 13 + player.facing * 16, y: player.y + 20, vx: player.facing * 5.6, life: 70 });
      player.shootCd = 16;
      AUDIO.shoot();
    }

    // particles physics
    for (const p of particles) {
      p.x += p.vx || 0;
      p.y += p.vy || 0;
      if (p.grav) p.vy += p.grav;
      p.life--;
    }
    particles = particles.filter(p => p.life > 0);

    // bolts
    for (const b of bolts) { b.x += b.vx; b.life--; }
    bolts = bolts.filter(b => b.life > 0);

    // rats
    for (const rat of rats) {
      if (rat.dead) continue;
      rat.t += dt;
      rat.x += rat.vx * rat.dir;
      if (rat.x < rat.min) { rat.dir = 1; }
      if (rat.x > rat.max) { rat.dir = -1; }
      // bolt hits?
      for (const b of bolts) {
        if (b.life > 0 && Math.abs(b.x - (rat.x + 14)) < 20 && Math.abs(b.y - (rat.y + 30)) < 22) {
          rat.dead = true; b.life = 0;
          burst(rat.x + 14, rat.y + 30, '#b8b8c2', 14);
          GAME.notes += 3;
          AUDIO.collect(2);
        }
      }
      // touch hurt / stomp
      if (!rat.dead && player.iframes === 0 &&
          player.x + player.w > rat.x + 4 && player.x < rat.x + 26 &&
          player.y + player.h > rat.y + 12 && player.y < rat.y + 50) {
        if (player.vy > 1.2 && player.y + player.h < rat.y + 28) {
          rat.dead = true;
          player.vy = -5.5;
          burst(rat.x + 14, rat.y + 30, '#b8b8c2', 14);
          GAME.notes += 3;
          AUDIO.collect(2);
        } else {
          hurtPlayer(rat.x + 14);
        }
      }
    }

    // pickups
    for (const pk of pickups) {
      if (pk.taken) continue;
      const dx = (player.x + 13) - pk.x, dy = (player.y + 26) - pk.y;
      if (dx * dx + dy * dy < 26 * 26) {
        pk.taken = true;
        GAME.notes += 1;
        burst(pk.x, pk.y, PAL.noteCyan, 8);
        AUDIO.collect(GAME.notes);
      }
    }

    if (player.iframes > 0) player.iframes--;
    if (cam.shake > 0) cam.shake *= 0.85;

    // camera
    const target = clamp(player.x - W * 0.42, 0, WORLD_W - W);
    cam.x += (target - cam.x) * 0.12;

    // goal
    if (player.x + player.w > goalX) {
      AUDIO.fanfare();
      GAME.goto('dj');
    }
  }

  // ---------- speaker unit ----------
  function speakerUnit(g, x, y, w, h, pulse = 0) {
    rect(g, x, y, w, h, '#1c1450');
    rect(g, x + 2, y + 2, w - 4, h - 4, PAL.spkDark);
    rect(g, x + 2, y + 2, w - 4, 3, PAL.spkBody);
    // cone
    const cx = x + w / 2, cy = y + h * 0.55, r = Math.min(w, h) * 0.32 + pulse;
    disc(g, cx, cy, r + 3, PAL.spkCore);
    ellipseRing(g, cx, cy, r, r, PAL.spkRing);
    ellipseRing(g, cx, cy, r - 3, r - 3, '#5a3ab8');
    disc(g, cx, cy, Math.max(2, r * 0.3), '#12082e');
    // corner screws
    for (const [sx, sy] of [[x + 5, y + 5], [x + w - 6, y + 5], [x + 5, y + h - 6], [x + w - 6, y + h - 6]]) px(g, sx, sy, PAL.spkLite);
    // knob strip
    for (let k = 0; k < 3; k++) rect(g, x + 6 + k * 7, y + h - 10, 4, 4, PAL.spkRing);
  }

  function drawSpeakerTower(g, baseX, baseY, pulse) {
    // grass-capped tower of stacked speakers (like reference right side)
    const tw = 112;
    speakerUnit(g, baseX, baseY - 96, tw, 96, pulse);
    speakerUnit(g, baseX + 8, baseY - 176, tw - 16, 80, pulse * 0.6);
    // grass cap on top
    rect(g, baseX + 4, baseY - 182, tw - 24, 6, PAL.grassLite);
    for (let fx = baseX + 4; fx < baseX + tw - 20; fx += 2) {
      const len = 2 + ((fx * 7919) % 9);
      vline(g, fx, baseY - 176, baseY - 176 + len, PAL.grassTeal);
    }
  }

  // ---------- render ----------
  function render(g) {
    const t = GAME.sceneTime;
    const shx = cam.shake > 0.5 ? Math.round((rng() - 0.5) * cam.shake) : 0;
    const shy = cam.shake > 0.5 ? Math.round((rng() - 0.5) * cam.shake) : 0;

    // sky + moon
    g.drawImage(bgSky, 0, 0);
    const moonX = 253 - cam.x * 0.05, moonY = 96;
    for (let i = 0; i < 15; i++) {           // soft concentric glow (no dither grid)
      g.globalAlpha = Math.max(0, 0.22 - i * 0.015);
      ellipseRing(g, moonX, moonY, 64 + i * 2, 64 + i * 2, PAL.moonLite);
    }
    g.globalAlpha = 1;
    disc(g, moonX, moonY, 64, PAL.moonLite);
    const mr = mulberry32(5);
    for (let i = 0; i < 9; i++) {
      const a = mr() * TAU, d = mr() * 48;
      ellipse(g, moonX + Math.cos(a) * d, moonY + Math.sin(a) * d, 5 + mr() * 9, 4 + mr() * 7, PAL.moonShade);
    }
    for (let i = 0; i < 5; i++) {
      const a = mr() * TAU, d = mr() * 44;
      ellipse(g, moonX + Math.cos(a) * d, moonY + Math.sin(a) * d, 3 + mr() * 5, 2 + mr() * 4, PAL.moonCrater);
    }

    // parallax layers
    g.drawImage(bgFar, -Math.round(cam.x * 0.2) + shx, shy);
    g.drawImage(bgNear, -Math.round(cam.x * 0.45) + shx, shy);
    g.drawImage(bgBridge, -Math.round(cam.x * 0.6) + shx, shy);

    // world platforms (baked; full-width draw — no source-rect slice!)
    g.drawImage(bgWorld, -Math.round(cam.x) + shx, shy);

    // speaker towers (dynamic pulse)
    const pulse = Math.sin(t * 7) > 0.4 ? 1 : 0;
    drawSpeakerTower(g, 566 - cam.x + shx, 230 + shy, pulse);
    speakerUnit(g, 604 - cam.x + shx, 302 + shy, 88, 122, pulse);
    speakerUnit(g, -30 - cam.x + shx, 300 + shy, 66, 54, 0);   // little amp at start

    // hedgehog bard NPC
    const hh = buildHedgehog(Math.floor(hedgehogT * 3) % 2);
    g.drawImage(hh, Math.round(88 - cam.x) + shx, Math.round(plats[0].y - hh.height + 2) + shy);
    if (Math.floor(t * 2) % 3 === 0 && !shotMode) {
      const nph = (t * 1.3) % 3;
      drawA(g, buildNote(1, '#f78ef0', PAL.titlePink), Math.round(140 - cam.x + nph * 6), Math.round(plats[0].y - 70 - nph * 14), 0.8);
    }

    // springs (bounce pads)
    for (const s of springs) {
      const sx = Math.round(s.x - cam.x) + shx;
      if (sx < -30 || sx > W + 30) continue;
      const sq = s.sq > 0 ? Math.min(7, s.sq) : 0;
      rect(g, sx - 12, s.y - 4, 24, 4, '#3a2a8a');
      rect(g, sx - 10, s.y - 10 + sq, 20, 6, PAL.titlePink);
      rect(g, sx - 10, s.y - 10 + sq, 20, 2, '#fba7f8');
      for (let k = 0; k < 3; k++) px(g, sx - 6 + k * 6, s.y - 5, '#7c36ae');
    }

    // checkpoint flags
    for (const cp of checkpoints) {
      const sx = Math.round(cp.x - cam.x) + shx;
      if (sx < -30 || sx > W + 30) continue;
      vline(g, sx, cp.y - 46, cp.y - 2, '#8a86c8');
      px(g, sx, cp.y - 47, '#cdd3ff');
      if (cp.on) {
        halo(g, sx + 5, cp.y - 40, 4, 13, '#f78ef0', 0.22);
        rect(g, sx + 1, cp.y - 46, 13 + Math.round(Math.sin(t * 4 + cp.x) * 2), 9, PAL.titlePink);
        px(g, sx + 4, cp.y - 43, '#fff');
      } else {
        rect(g, sx + 1, cp.y - 46, 10, 8, '#5a54a8');
      }
    }

    // pickups
    for (const pk of pickups) {
      if (pk.taken) continue;
      const bob = Math.sin(t * 2.4 + pk.ph) * 4;
      const sx = Math.round(pk.x - cam.x), sy = Math.round(pk.y + bob);
      if (sx < -30 || sx > W + 30) continue;
      halo(g, sx + 9, sy + 9, 5, 13, PAL.noteCyan, 0.22);
      g.drawImage(buildNote(1.6, PAL.noteCyan, PAL.noteCyanDk), sx - 4, sy - 4);
    }

    // rats
    for (const rat of rats) {
      if (rat.dead) continue;
      const spr = buildRat(Math.floor(rat.t * 5) % 2);
      const rx = Math.round(rat.x - cam.x), ry = Math.round(rat.y);
      if (rx < -60 || rx > W + 60) continue;
      drawA(g, spr, rx - 1, ry, 1, rat.dir < 0);   // sprite faces right; flip when moving left
    }

    // bolts
    for (const b of bolts) {
      const bx = Math.round(b.x - cam.x), by = Math.round(b.y);
      halo(g, bx, by, 3, 10, '#eafaff', 0.4);
      g.drawImage(buildNote(1, '#ffffff', PAL.noteCyan), bx - 6, by - 7);
    }

    // particles
    for (const p of particles) {
      const alpha = p.life / p.max;
      if (p.kind === 'note') {
        drawA(g, buildNote(1.2, p.c, PAL.noteCyanDk), Math.round(p.x - cam.x), Math.round(p.y), alpha);
      } else {
        g.globalAlpha = alpha;
        px(g, p.x - cam.x, p.y, p.c);
        if (alpha > 0.5) { px(g, p.x - cam.x - 1, p.y, p.c); px(g, p.x - cam.x + 1, p.y, p.c); }
        g.globalAlpha = 1;
      }
    }

    // player
    if (!(player.iframes > 0 && Math.floor(GAME.time * 20) % 2 === 0)) {
      let pose = 'idle';
      if (shotMode) pose = 'fly';
      else if (player.flying) pose = 'fly';
      else if (!player.onGround) pose = player.vy < 0 ? 'jump' : 'idle';
      else if (Math.abs(player.vx) > 0.4) pose = Math.floor(player.runT) % 2 ? 'run1' : 'run2';
      if (Math.abs(player.vx) > 0.4 && player.onGround) player.runT += 0.18;
      const spr = buildRaccoon(pose);
      const px2 = Math.round(player.x - 19 - cam.x), py2 = Math.round(player.y - 21);
      drawA(g, spr, px2, py2 + shy, 1, player.facing < 0);
    }

    // goal portal
    const gx = goalX - cam.x;
    if (gx > -40 && gx < W + 40) {
      halo(g, gx + 10, 200, 16, 60, '#f78ef0', 0.35);
      ellipseRing(g, gx + 10, 200, 26, 46, '#f78ef0');
      ellipseRing(g, gx + 10, 200, 18, 34, '#b06ef7');
      ellipseRing(g, gx + 10, 200, 9, 18, '#eafaff');
    }

    // HUD: hearts + note counter
    for (let i = 0; i < 4; i++) {
      g.drawImage(buildHeart(2, i >= GAME.hearts), 14 + i * 30, 12);
    }
    const counter = String(GAME.notes);
    g.drawImage(buildNote(1.6, PAL.noteCyan, PAL.noteCyanDk), W - 20 - textWidth(counter, 2) - 26, 14);
    drawText(g, counter, W - 20, 14, { scale: 2, align: 'right' });

    // level progress bar (top center)
    if (!shotMode) {
      const prog = clamp((player.x - 60) / (goalX - 120), 0, 1);
      rect(g, W / 2 - 62, 12, 124, 8, '#221a5e');
      rect(g, W / 2 - 60, 14, Math.round(120 * prog), 4, PAL.titlePink);
      g.drawImage(buildNote(0.9, PAL.noteCyan, PAL.noteCyanDk), W / 2 + 64, 9);
    }

    // control hints (fade away after the first seconds)
    if (!shotMode && GAME.sceneTime > 0.4 && GAME.sceneTime < 8) {
      const a = clamp(GAME.sceneTime > 6.5 ? (8 - GAME.sceneTime) * 1.6 : 1, 0, 1);
      g.globalAlpha = 0.92 * a;
      rect(g, W / 2 - 132, H - 80, 264, 68, '#141038');
      drawText(g, 'MOVE: ARROWS / WASD', W / 2, H - 74, { scale: 1, align: 'center', color: '#cdd3ff' });
      drawText(g, 'JUMP: SPACE - HOLD TO FLY', W / 2, H - 58, { scale: 1, align: 'center', color: '#9de8f8' });
      drawText(g, 'SHOOT: X or J - STOMP RATS!', W / 2, H - 42, { scale: 1, align: 'center', color: '#f78ef0' });
      g.globalAlpha = 1;
    }
  }

  return { enter, update, render };
})();