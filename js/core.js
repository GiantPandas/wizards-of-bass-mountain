// ============ Core: canvas, loop, input, scene manager ============
'use strict';

const W = 664, H = 540;            // internal resolution (x2 => 1328x1080 like the reference shots)
const STEP = 1 / 60;

const canvas = document.getElementById('g');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ---------- utils ----------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// ---------- input ----------
const Input = {
  keys: Object.create(null),       // held
  pressedSet: new Set(),           // edge, cleared each frame
  releasedSet: new Set(),
  init() {
    addEventListener('keydown', e => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
      if (!this.keys[e.code]) this.pressedSet.add(e.code);
      this.keys[e.code] = true;
      AUDIO.unlock();
    });
    addEventListener('keyup', e => {
      this.keys[e.code] = false;
      this.releasedSet.add(e.code);
    });
    addEventListener('pointerdown', () => AUDIO.unlock());
  },
  down(code) { return !!this.keys[code]; },
  pressed(code) { return this.pressedSet.has(code); },
  released(code) { return this.releasedSet.has(code); },
  endFrame() { this.pressedSet.clear(); this.releasedSet.clear(); },
  // convenience: any of codes pressed this frame
  anyPressed(...codes) { return codes.some(c => this.pressedSet.has(c)); },
  anyDown(...codes) { return codes.some(c => !!this.keys[c]); },
};

// ---------- gamepad (fed into the same Input system) ----------
const PAD = {
  // standard layout buttons -> virtual codes
  map: [
    [0, 'PadA'],        // A  = jump / confirm
    [1, 'PadB'],        // B  = shoot / interact
    [2, 'PadX'],        // X  = shoot (alt)
    [3, 'PadY'],        // Y  = (spare)
    [8, 'PadSelect'],   // Select/Back = mute
    [9, 'PadStart'],    // Start = menu confirm
    [12, 'PadUp'], [13, 'PadDown'], [14, 'PadLeft'], [15, 'PadRight'],  // d-pad
  ],
  prev: Object.create(null),
  poll() {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const now = Object.create(null);
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      for (const [btn, code] of this.map) {
        const b = gp.buttons[btn];
        if (b && (b.pressed || b.value > 0.5)) now[code] = true;
      }
      // left stick with deadzone
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (ax < -0.4) now.PadLeft = true;
      if (ax > 0.4) now.PadRight = true;
      if (ay < -0.4) now.PadUp = true;
      if (ay > 0.4) now.PadDown = true;
    }
    // edges go into the shared pressed set; held state into keys
    let anyEdge = false;
    for (const code in now) {
      if (!this.prev[code]) { Input.pressedSet.add(code); anyEdge = true; }
      Input.keys[code] = true;
    }
    if (anyEdge) AUDIO.unlock();      // gamepad presses count as user gestures
    for (const code in this.prev) {
      if (!now[code]) Input.keys[code] = false;
    }
    this.prev = now;
  },
};

// ---------- global game state (persists across scenes) ----------
const GAME = {
  scene: null,
  scenes: Object.create(null),      // name -> { enter(params), update(dt), render(g), key(code) }
  notes: 0,                         // music-note counter (shared HUD)
  hearts: 4,                        // player hearts
  time: 0,                          // seconds since boot (for animations)
  sceneTime: 0,
  fade: null,                       // { t, dir, next, params } transition state
  rng: mulberry32(1234),            // gameplay rng
  goto(name, params = {}) {
    if (this.fade) return;
    this.fade = { t: 0, dir: 1, next: name, params, born: frameCount };
  },
  setScene(name, params = {}) {
    const s = this.scenes[name];
    if (!s) throw new Error('no scene ' + name);
    this.scene = name;
    this.sceneTime = 0;
    if (s.enter) s.enter(params || {});
  },
  update(dt) {
    this.time += dt;
    this.sceneTime += dt;
    // fade transitions
    if (this.fade) {
      const f = this.fade;
      if (f.dir === 1) {                      // fade OUT: t 0 -> 1, then swap scene
        f.t += dt * 2.4;
        if (f.t >= 1) {
          f.t = 1;
          this.setScene(f.next, f.params);
          f.dir = -1;
        }
      } else {                                // fade IN: t 1 -> 0, then done
        f.t -= dt * 2.4;
        if (f.t <= 0) this.fade = null;
      }
    }
    const s = this.scenes[this.scene];
    if (s && s.update) s.update(dt);
  },
  render(g) {
    const s = this.scenes[this.scene];
    if (s && s.render) s.render(g);
    if (this.fade) {
      g.globalAlpha = clamp(this.fade.t, 0, 1);
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
  },
};

// ---------- scaling / letterbox ----------
function fitCanvas() {
  const ww = innerWidth, wh = innerHeight;
  let scale = Math.min(ww / W, wh / H);
  // prefer integer scale when close, keeps pixels crisp & equal to shot size at x2
  const floor = Math.floor(scale);
  if (floor >= 1 && scale - floor > 0.35) scale = floor;
  canvas.style.width = Math.round(W * scale) + 'px';
  canvas.style.height = Math.round(H * scale) + 'px';
}
addEventListener('resize', fitCanvas);

// ---------- shot mode: ?scene=name&shot=N renders deterministic frame N ----------
const qs = new URLSearchParams(location.search);
const SHOT_MODE = qs.has('shot');

function runShot() {
  const sceneName = qs.get('scene') || 'title';
  const frames = parseInt(qs.get('shot') || '60', 10);
  const simMode = qs.has('sim');     // ?sim=N runs live updates (physics smoke test), no tableau
  const transTo = qs.get('trans');   // ?trans=NAME drives a real fade transition synchronously
  if (qs.has('devaudio')) AUDIO.unlock();
  if (transTo) {
    // simulate the real flow: press the key, drive updates until the fade is
    // COMPLETELY done (scene swapped AND overlay cleared), then verify by state
    GAME.setScene(sceneName, Object.fromEntries(qs.entries()));
    Input.pressedSet.add(qs.get('key') || 'Enter');
    let i = 0;
    for (; i < 900 && (GAME.fade || i < 2); i++) {   // >=2 updates so the key press is consumed first
      GAME.update(STEP);
      Input.endFrame();
    }
    if (GAME.fade) document.title = 'ERR: fade never completes';
    else if (GAME.scene !== transTo) document.title = 'ERR: wrong scene after transition: ' + GAME.scene;
  } else {
    GAME.setScene(sceneName, simMode ? {} : Object.fromEntries(qs.entries()));
    for (let i = 0; i < frames; i++) {
      GAME.time += STEP;
      GAME.sceneTime += STEP;
      const s = GAME.scenes[sceneName];
      if (s && s.update) s.update(STEP);
    }
  }
  ctx.clearRect(0, 0, W, H);
  const s = GAME.scenes[GAME.scene];
  if (s && s.render) s.render(ctx);
  canvas.style.width = '1328px';
  canvas.style.height = '1080px';
}

// ---------- main loop ----------
const DBG_SCENES = ['title', 'platformer', 'dj', 'boss', 'victory'];
let crashMsg = null;
let contextLost = false;
let frameCount = 0;
let debugOn = false;

function reportCrash(err) {
  console.error(err);
  if (crashMsg) return;
  crashMsg = 'CRASH: ' + ((err && err.message) || err);
  // recover: if we were mid-fade, force-complete the scene switch so the
  // screen never stays stuck on the black fade overlay
  try {
    if (GAME.fade) { const n = GAME.fade.next; GAME.fade = null; GAME.setScene(n, {}); }
  } catch (_) { /* nothing more we can do */ }
}

function drawBanner(g, title, sub) {
  rect(g, 0, 0, W, 50, '#3a0a12');
  drawText(g, title, W / 2, 8, { scale: 1.5, align: 'center', color: '#ff8a8a' });
  drawText(g, sub.slice(0, 76), W / 2, 28, { scale: 1, align: 'center', color: '#ffd0d0' });
}

let last = 0, acc = 0;
let lastSeenST = -1, stillFrames = 0;

function frame(ts) {
  try {
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    PAD.poll();
    if (Input.pressed('F3')) debugOn = !debugOn;
    // debug scene jumps: keys 1-5
    for (let i = 0; i < DBG_SCENES.length; i++) {
      if (Input.pressed('Digit' + (i + 1)) && !GAME.fade) { GAME.goto(DBG_SCENES[i]); break; }
    }
    // fade-stall watchdog: a real fade takes ~30 frames. If one is alive far
    // longer, the update path is broken (frozen timestamps, dead updates...) -
    // force-complete the transition so the screen can never stick on black.
    if (GAME.fade && frameCount - (GAME.fade.born || 0) > 240) {
      const f = GAME.fade;
      GAME.fade = null;
      try { GAME.setScene(f.next, f.params); } catch (_) { /* reported below */ }
      reportCrash(new Error('fade to ' + f.next + ' stalled at t=' + f.t.toFixed(2)));
    }
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      try { GAME.update(STEP); } catch (err) { reportCrash(err); }
      Input.endFrame();
      acc -= STEP;
      steps++;
    }
    ctx.clearRect(0, 0, W, H);
    try { GAME.render(ctx); } catch (err) { reportCrash(err); }

    // --- self-diagnostics: never leave the player on a silent black screen ---
    frameCount++;
    if (GAME.sceneTime === lastSeenST) stillFrames++; else { stillFrames = 0; lastSeenST = GAME.sceneTime; }
    if (contextLost) { document.title = 'DIAG: canvas context lost'; drawBanner(ctx, 'CANVAS CONTEXT LOST', 'GPU hiccup - press F5 to reload'); }
    else if (crashMsg) { document.title = 'DIAG: crash'; drawBanner(ctx, 'THE GAME CRASHED', crashMsg); }
    else if (stillFrames > 240) {
      // simulation frozen for 4+ seconds (rAF timestamps stopped advancing?)
      document.title = 'DIAG: simulation stalled';
      drawBanner(ctx, 'GAME STALLED', 'simulation not advancing - press F5 to reload');
    }
    else if (!GAME.fade && GAME.sceneTime > 1.5 && frameCount % 90 === 0) {
      // watchdog: a live scene should never be pure black at center + corner
      try {
        const c = ctx.getImageData(W >> 1, H >> 1, 1, 1).data;
        const k = ctx.getImageData(8, 8, 1, 1).data;
        if (c[0] + c[1] + c[2] < 12 && k[0] + k[1] + k[2] < 12) {
          const info = 'scene=' + GAME.scene + ' frames=' + frameCount;
          document.title = 'DIAG: black frame, ' + info;
          drawBanner(ctx, 'BLACK FRAME DETECTED', info);
        }
      } catch (_) { /* getImageData unsupported - skip watchdog */ }
    }
    if (debugOn) {
      const f = GAME.fade;
      drawText(ctx, 'scene=' + GAME.scene + ' t=' + GAME.sceneTime.toFixed(1) +
        ' fade=' + (f ? f.dir + ':' + f.t.toFixed(2) : '-') +
        ' notes=' + GAME.notes + ' hearts=' + GAME.hearts, 6, H - 14,
        { scale: 1, color: '#9de8f8' });
    }
    // dev probe: expose live state via the tab title for headless diagnosis
    if ((qs.has('devkey') || qs.get('goto')) && frameCount % 30 === 0) {
      const f = GAME.fade;
      document.title = 'STATE scene=' + GAME.scene + ' st=' + GAME.sceneTime.toFixed(1) +
        ' fade=' + (f ? f.dir + ':' + f.t.toFixed(2) : '-') + ' frames=' + frameCount;
    }
  } catch (err) { reportCrash(err); }
  requestAnimationFrame(frame);   // always in finally-position: loop can never die
}

function boot() {
  Input.init();
  fitCanvas();
  canvas.addEventListener('contextlost', e => { e.preventDefault(); contextLost = true; });
  canvas.addEventListener('contextrestored', () => { contextLost = false; });
  // dev diagnostics: surface runtime errors (readable via --dump-dom)
  addEventListener('error', e => { document.title = 'ERR: ' + e.message; });
  if (SHOT_MODE) {
    runShot();
    window.SHOT_DONE = true;
    return;
  }
  GAME.setScene('title');
  if (qs.has('devaudio')) AUDIO.unlock();          // dev: simulate the gesture unlock path
  if (qs.get('devkey')) dispatchEvent(new KeyboardEvent('keydown', { code: qs.get('devkey') }));
  if (qs.get('goto')) GAME.goto(qs.get('goto'));   // dev: exercise the fade transition
  requestAnimationFrame(frame);
}