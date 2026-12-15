// ============ Pixel-art toolkit: rasterizers, outlines, dither, textures ============
'use strict';

const sprCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return c;
}

// ---- basic pixel ops (all coords are device pixels of target ctx) ----
function px(g, x, y, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); }
function rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, Math.round(w), Math.round(h)); }
function hline(g, x0, x1, y, col) { rect(g, x0, y, x1 - x0 + 1, 1, col); }
function vline(g, x, y0, y1, col) { rect(g, x, y0, 1, y1 - y0 + 1, col); }

// filled circle (pixel-snapped scanlines)
function disc(g, cx, cy, r, col) {
  g.fillStyle = col;
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}

// filled ellipse via scanlines
function ellipse(g, cx, cy, rx, ry, col) {
  g.fillStyle = col;
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -ry; dy <= ry; dy++) {
    const t = 1 - (dy * dy) / (ry * ry);
    if (t < 0) continue;
    const w = Math.round(rx * Math.sqrt(t));
    g.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}

// ellipse outline (1px ring)
function ellipseRing(g, cx, cy, rx, ry, col) {
  const steps = Math.max(rx, ry) * 8;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    px(g, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, col);
  }
}

// polygon fill (even-odd scanline), pts = [[x,y],...]
function poly(g, pts, col) {
  g.fillStyle = col;
  let minY = 1e9, maxY = -1e9;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  minY = Math.ceil(minY); maxY = Math.floor(maxY);
  const xs = [];
  for (let y = minY; y <= maxY; y++) {
    xs.length = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.round(xs[k]), x1 = Math.round(xs[k + 1]);
      if (x1 >= x0) g.fillRect(x0, y, x1 - x0 + 1, 1);
    }
  }
}

// thick line (pixel-snap, Bresenham with width)
function thickLine(g, x0, y0, x1, y1, w, col) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0;
    disc(g, lerp(x0, x1, t), lerp(y0, y1, t), Math.max(0, Math.floor(w / 2)), col);
  }
}

// ---- Bayer 4x4 ordered dithering ----
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function ditherRect(g, x, y, w, h, colA, colB, threshold = 0.5) {
  // fills rect with checker-dither mix of two colors; threshold 0..1 controls B coverage
  x |= 0; y |= 0; w |= 0; h |= 0;
  const t = threshold * 16;             // compare raw Bayer ints (0..15) vs 0..16
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const b = BAYER[((y + dy) & 3) * 4 + ((x + dx) & 3)];
      px(g, x + dx, y + dy, b < t ? colB : colA);
    }
  }
}

// dithered soft halo: per-pixel radial falloff with ordered dithering (pixel-art glow)
function halo(g, cx, cy, rInner, rOuter, col, density = 0.55) {
  cx = Math.round(cx); cy = Math.round(cy);
  const R = Math.ceil(rOuter) + 1;
  const span = Math.max(0.001, rOuter - rInner);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > rOuter) continue;
      let t;                                  // 0 inner -> 1 outer
      if (d <= rInner) t = 0;
      else t = (d - rInner) / span;
      const cov = density * (1 - t) * (1 - t);
      const b = BAYER[((cy + dy) & 3) * 4 + ((cx + dx) & 3)] / 16;
      if (b < cov) px(g, cx + dx, cy + dy, col);
    }
  }
}
function ringDither(g, cx, cy, r, col, coverage) {
  const R = Math.ceil(r) + 1;
  const t = coverage * 16;
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r * r + r || d2 < (r - 1.5) * (r - 1.5)) continue;
      const b = BAYER[((cy + dy) & 3) * 4 + ((cx + dx) & 3)];
      if (b < t) px(g, cx + dx, cy + dy, col);
    }
  }
}

// ---- outline: dilate a sprite canvas by 1px with a color ----
function addOutline(src, color, thickness = 1) {
  const w = src.width + thickness * 2, h = src.height + thickness * 2;
  // silhouette
  const sil = makeCanvas(w, h);
  const sg = sil.getContext('2d');
  for (let dy = -thickness; dy <= thickness; dy++)
    for (let dx = -thickness; dx <= thickness; dx++)
      sg.drawImage(src, thickness + dx, thickness + dy);
  sg.globalCompositeOperation = 'source-in';
  sg.fillStyle = color;
  sg.fillRect(0, 0, w, h);
  const out = makeCanvas(w, h);
  out.getContext('2d').drawImage(src, thickness, thickness);
  return { canvas: out, silhouette: sil, w, h };
}

function flipX(src) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

// scale a canvas by integer factor (nearest)
function scaleCanvas(src, k) {
  const c = makeCanvas(src.width * k, src.height * k);
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

// draw cached sprite centered at (cx, cy) — convenience
function drawSpr(g, spr, cx, cy) {
  const im = spr.canvas || spr;
  g.drawImage(im, Math.round(cx - im.width / 2), Math.round(cy - im.height / 2));
}

// ---- textures ----
// speckle noise canvas
function noiseTex(w, h, rng, colors, weights) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  let total = 0; for (const cw of weights) total += cw;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = rng() * total, i = 0;
      while (r > weights[i]) { r -= weights[i]; i++; }
      px(g, x, y, colors[i]);
    }
  }
  return c;
}

// vertical gradient with ordered dither between stops: stops = [[y,color],...] sorted
function ditherGradient(g, w, h, stops) {
  // find band boundaries then dither-fill between adjacent stop colors
  for (let i = 0; i < stops.length - 1; i++) {
    const [y0, c0] = stops[i], [y1, c1] = stops[i + 1];
    const span = Math.max(1, y1 - y0);
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / span;
      // per-row dither threshold: rows fully c0 near top
      ditherRect(g, 0, y, w, 1, c1, c0, 1 - t); // A=c1 base? careful: A when b>=t
    }
  }
}

// helper: draw a sprite (canvas) with global alpha & optional flip
function drawA(g, im, x, y, alpha = 1, flip = false) {
  g.save();
  g.globalAlpha = alpha;
  if (flip) {
    g.translate(Math.round(x) + im.width, Math.round(y));
    g.scale(-1, 1);
    g.drawImage(im, 0, 0);
  } else {
    g.drawImage(im, Math.round(x), Math.round(y));
  }
  g.restore();
}