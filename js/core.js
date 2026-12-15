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
    this.fade = { t: 0, dir: 1, next: name, params };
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
      f.t += dt * 2.4;
      if (f.dir === 1 && f.t >= 1) {
        f.t = 1;
        this.setScene(f.next, f.params);
        f.dir = -1;
      } else if (f.dir === -1 && f.t <= 0) {
        this.fade = null;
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
  GAME.setScene(sceneName, simMode ? {} : Object.fromEntries(qs.entries()));
  // deterministic fixed steps
  for (let i = 0; i < frames; i++) {
    GAME.time += STEP;
    GAME.sceneTime += STEP;
    const s = GAME.scenes[sceneName];
    if (s && s.update) s.update(STEP);
  }
  ctx.clearRect(0, 0, W, H);
  const s = GAME.scenes[sceneName];
  if (s && s.render) s.render(ctx);
  canvas.style.width = '1328px';
  canvas.style.height = '1080px';
}

// ---------- main loop ----------
const DBG_SCENES = ['title', 'platformer', 'dj', 'boss', 'victory'];
let last = 0, acc = 0;
function frame(ts) {
  if (!last) last = ts;
  let dt = (ts - last) / 1000;
  last = ts;
  // debug scene jumps: keys 1-5
  for (let i = 0; i < DBG_SCENES.length; i++) {
    if (Input.pressed('Digit' + (i + 1)) && !GAME.fade) { GAME.goto(DBG_SCENES[i]); break; }
  }
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    GAME.update(STEP);
    Input.endFrame();
    acc -= STEP;
    steps++;
  }
  ctx.clearRect(0, 0, W, H);
  GAME.render(ctx);
  requestAnimationFrame(frame);
}

function boot() {
  Input.init();
  fitCanvas();
  if (SHOT_MODE) {
    runShot();
    window.SHOT_DONE = true;
    return;
  }
  GAME.setScene('title');
  requestAnimationFrame(frame);
}