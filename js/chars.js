// ============ Characters: part-based pixel-art builders (cached) ============
'use strict';

const CHAR = { cache: new Map() };

function cached(key, build) {
  if (!CHAR.cache.has(key)) CHAR.cache.set(key, build());
  return CHAR.cache.get(key);
}

// Draw fn onto canvas, then outline it. fn(g) draws inside (0,0,w,h).
function outlined(w, h, fn, outlineCol = '#14101e', thick = 1) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  fn(g);
  const o = addOutline(c, outlineCol, thick);
  return o.canvas;
}

// =====================================================================
// RACCOON WIZARD — side view facing right. All poses on 64x82 canvas.
// poses: idle | run1 | run2 | jump | fly | hurt
// =====================================================================
function drawRac(g, pose) {
  const fly = pose === 'fly';
  const jump = pose === 'jump';
  const hurt = pose === 'hurt';
  const legOff = pose === 'run1' ? 3 : (pose === 'run2' ? -3 : 0);

  // ---- cape / robe billow (behind everything) ----
  if (fly) {
    poly(g, [[34, 36], [16, 34], [4, 42], [12, 46], [2, 56], [14, 56], [8, 66], [24, 58], [32, 48]], PAL.robeDk);
    poly(g, [[34, 36], [18, 36], [8, 44], [18, 46], [26, 44]], PAL.robe);
    // lite edge along top of cape
    thickLine(g, 33, 35, 12, 37, 2, PAL.robeLite);
    thickLine(g, 12, 38, 4, 44, 2, PAL.robeLite);
  } else {
    poly(g, [[30, 36], [16, 44], [12, 62], [20, 58], [18, 70], [28, 62], [34, 50]], PAL.robeDk);
    poly(g, [[30, 36], [20, 44], [18, 56], [26, 50]], PAL.robe);
    thickLine(g, 29, 37, 18, 46, 2, PAL.robeLite);
  }

  // ---- legs & feet ----
  if (fly) {
    rect(g, 28, 56, 7, 9, PAL.racFurDk);
    rect(g, 38, 54, 7, 10, PAL.racFurDk);
    rect(g, 27, 63, 9, 4, '#241f2e');
    rect(g, 37, 62, 9, 4, '#241f2e');
  } else if (jump) {
    rect(g, 25 - legOff, 58, 7, 9, PAL.racFurDk);
    rect(g, 36 + legOff, 57, 7, 8, PAL.racFurDk);
    rect(g, 24 - legOff, 65, 9, 4, '#241f2e');
    rect(g, 35 + legOff, 63, 9, 4, '#241f2e');
  } else {
    rect(g, 24 + legOff, 58, 7, 12, PAL.racFurDk);
    rect(g, 35 - legOff, 58, 7, 12, PAL.racFurDk);
    rect(g, 23 + legOff, 68, 9, 4, '#241f2e');
    rect(g, 34 - legOff, 68, 9, 4, '#241f2e');
  }

  // ---- body (dark slate fur, lighter belly) ----
  ellipse(g, 35, 47, 12, 13, PAL.racFurDk);
  ellipse(g, 38, 49, 8, 9, '#6e6378');
  if (!fly) ellipse(g, 37, 51, 6, 6, '#8a7f94');
  // robe sash at waist
  rect(g, 26, 52, 18, 3, PAL.robeDk);

  // ---- front arm ----
  if (fly) {
    thickLine(g, 40, 40, 54, 34, 6, PAL.racFurDk);
    disc(g, 55, 33, 3, '#241f2e');
  } else if (pose === 'idle' || hurt) {
    thickLine(g, 40, 42, 48, 50, 6, PAL.racFurDk);
    disc(g, 49, 51, 3, '#241f2e');
  } else {
    thickLine(g, 40, 42, 47 + legOff, 48, 6, PAL.racFurDk);
    disc(g, 48 + legOff, 49, 3, '#241f2e');
  }

  // ---- head ----
  const hx = fly ? 42 : 38, hy = fly ? 27 : 26;
  // ears (peek from under hat)
  poly(g, [[hx - 12, hy - 6], [hx - 16, hy - 15], [hx - 5, hy - 10]], PAL.racFur);
  poly(g, [[hx - 11, hy - 8], [hx - 13, hy - 13], [hx - 7, hy - 10]], '#3d3344');
  poly(g, [[hx + 3, hy - 9], [hx + 6, hy - 16], [hx + 11, hy - 8]], PAL.racFur);
  // head base: light gray
  ellipse(g, hx, hy, 14, 12, PAL.racFurLt);
  // darker cap over top of head
  g.fillStyle = PAL.racFur;
  for (let dy = -12; dy <= -3; dy++) {
    const t = 1 - (dy * dy) / 144;
    if (t < 0) continue;
    const w = Math.round(14 * Math.sqrt(t));
    rect(g, hx - w, hy + dy, w * 2 + 1, 1, PAL.racFur);
  }
  // muzzle (near-white)
  ellipse(g, hx + 7, hy + 5, 8, 6, '#e8e2ee');
  // darker mask patches around the eyes (raccoon markings)
  ellipse(g, hx - 3, hy - 1, 6, 5, PAL.racFur);
  ellipse(g, hx + 6, hy - 1, 5, 4, PAL.racFur);
  // nose
  rect(g, hx + 12, hy + 2, 3, 3, '#241f2e');
  // mouth
  if (hurt) rect(g, hx + 8, hy + 8, 4, 2, '#241f2e');
  else { px(g, hx + 9, hy + 9, '#241f2e'); px(g, hx + 10, hy + 10, '#241f2e'); }
  // cheek blush hint
  px(g, hx + 4, hy + 8, '#d8b8c8');

  // ---- sunglasses ----
  rect(g, hx - 4, hy - 3, 17, 5, PAL.sunglasses);
  rect(g, hx - 1, hy - 2, 5, 3, '#3a3a6e');       // glint L
  rect(g, hx + 6, hy - 2, 4, 3, '#3a3a6e');       // glint R
  rect(g, hx - 7, hy - 2, 3, 2, PAL.sunglasses);  // temple arm

  // ---- witch hat ----
  const hatY = hy - 10;
  ellipse(g, hx + 1, hatY, 19, 4, PAL.robeDk);            // brim underside
  ellipse(g, hx + 1, hatY - 1, 17, 3, PAL.robe);          // brim top
  if (fly) {
    // cone streams backward while flying
    poly(g, [[hx - 9, hatY - 2], [hx + 9, hatY - 2], [hx + 5, hatY - 13], [hx - 17, hatY - 18], [hx - 21, hatY - 11], [hx - 11, hatY - 7]], PAL.robe);
    poly(g, [[hx - 7, hatY - 3], [hx + 6, hatY - 3], [hx + 3, hatY - 11], [hx - 13, hatY - 14], [hx - 9, hatY - 8]], PAL.robeLite);
  } else {
    // tall cone leaning back with floppy tip
    poly(g, [[hx - 8, hatY - 1], [hx + 8, hatY - 1], [hx + 5, hatY - 14], [hx - 4, hatY - 26], [hx - 13, hatY - 24], [hx - 10, hatY - 14], [hx - 7, hatY - 7]], PAL.robe);
    poly(g, [[hx - 6, hatY - 2], [hx + 5, hatY - 2], [hx + 3, hatY - 12], [hx - 4, hatY - 22], [hx - 9, hatY - 20], [hx - 7, hatY - 11]], PAL.robeLite);
    px(g, hx - 12, hatY - 23, PAL.robeDk);
  }
  rect(g, hx - 9, hatY - 5, 18, 3, PAL.hatBand);          // band
  rect(g, hx + 2, hatY - 6, 5, 5, '#8a5a14');             // buckle frame
  rect(g, hx + 3, hatY - 5, 3, 3, PAL.hatBand);

  if (hurt) {
    px(g, hx + 14, hy - 14, '#ffe08a');
    px(g, hx - 14, hy - 12, '#ffe08a');
    px(g, hx + 16, hy - 8, '#ffe08a');
  }
}

function buildRaccoon(pose, S = 1) {
  return cached('rac' + pose + S, () => {
    const cv = outlined(64, 82, g => drawRac(g, pose), '#171126', 1);
    return S === 1 ? cv : scaleCanvas(cv, S);
  });
}

// =====================================================================
// FOX — side view facing right. poses: stand | dance | sit
// =====================================================================
function buildFox(pose = 'stand', closedEyes = false) {
  return cached('fox' + pose + (closedEyes ? 'c' : ''), () => {
    const cv = outlined(64, 72, g => {
      // ---- tail: big, sweeping up behind with cream tip ----
      poly(g, [[18, 50], [6, 46], [0, 36], [2, 26], [8, 30], [6, 22], [14, 30], [20, 42]], PAL.foxFur);
      poly(g, [[8, 40], [2, 32], [3, 25], [9, 29], [12, 36]], PAL.foxCream);
      px(g, 4, 27, '#fff'); px(g, 6, 30, '#fff');

      // ---- cloak back panel ----
      poly(g, [[24, 32], [14, 54], [24, 62], [34, 46]], PAL.cloakRedDk);

      // ---- legs ----
      rect(g, 27, 56, 6, 10, '#5a2410');
      rect(g, 38, 56, 6, 10, '#5a2410');
      rect(g, 26, 64, 8, 4, '#3d1808');
      rect(g, 37, 64, 8, 4, '#3d1808');

      // ---- body: orange fur + red shoulder cloak ----
      ellipse(g, 35, 45, 12, 13, PAL.foxFur);
      poly(g, [[26, 34], [46, 34], [48, 54], [40, 60], [28, 58], [24, 48]], PAL.cloakRed);
      // cloak fold shading
      poly(g, [[30, 36], [36, 36], [38, 54], [32, 56]], PAL.cloakRedDk);
      poly(g, [[42, 36], [46, 38], [47, 50], [43, 52]], PAL.cloakRedLt);
      rect(g, 32, 38, 6, 6, PAL.gold);                       // clasp
      px(g, 34, 40, PAL.goldDark);
      // chest fluff (cream)
      ellipse(g, 43, 42, 6, 8, PAL.foxCream);

      // ---- arm ----
      if (pose === 'dance') {
        thickLine(g, 41, 38, 54, 28, 6, PAL.foxFur);
        disc(g, 55, 27, 3, '#5a2410');
        thickLine(g, 29, 40, 20, 48, 5, PAL.cloakRedDk);
      } else if (pose === 'sit') {
        thickLine(g, 41, 40, 48, 48, 6, PAL.foxFur);
        disc(g, 49, 49, 3, '#5a2410');
      } else {
        thickLine(g, 41, 40, 47, 48, 6, PAL.foxFur);
        disc(g, 48, 49, 3, '#5a2410');
      }

      // ---- head (facing right) ----
      const hx = 42, hy = 24;
      ellipse(g, hx, hy, 13, 11, PAL.foxFurLt);
      // forehead darker orange cap
      g.fillStyle = PAL.foxFur;
      for (let dy = -11; dy <= -4; dy++) {
        const t = 1 - (dy * dy) / 121;
        if (t < 0) continue;
        const w = Math.round(13 * Math.sqrt(t));
        rect(g, hx - w, hy + dy, w * 2 + 1, 1, PAL.foxFur);
      }
      // ears: tall with dark tips
      poly(g, [[hx - 9, hy - 6], [hx - 14, hy - 20], [hx - 1, hy - 10]], PAL.foxFurLt);
      poly(g, [[hx + 2, hy - 9], [hx + 7, hy - 21], [hx + 12, hy - 8]], PAL.foxFurLt);
      poly(g, [[hx - 12, hy - 16], [hx - 8, hy - 12], [hx - 11, hy - 9]], '#3d1808');
      poly(g, [[hx + 5, hy - 17], [hx + 8, hy - 12], [hx + 10, hy - 14]], '#3d1808');
      px(g, hx - 12, hy - 17, '#3d1808'); px(g, hx + 6, hy - 18, '#3d1808');
      // muzzle cream + nose
      ellipse(g, hx + 9, hy + 5, 7, 5, PAL.foxCream);
      rect(g, hx + 13, hy + 2, 3, 3, '#241f2e');
      // eyes
      if (closedEyes) {
        g.fillStyle = '#241f2e';
        rect(g, hx - 2, hy - 2, 4, 1, '#241f2e');
        px(g, hx - 3, hy - 3, '#241f2e'); px(g, hx + 2, hy - 3, '#241f2e');
        rect(g, hx + 5, hy - 2, 3, 1, '#241f2e');
        px(g, hx + 4, hy - 3, '#241f2e');
      } else {
        rect(g, hx - 2, hy - 4, 3, 5, '#241f2e');
        rect(g, hx + 5, hy - 4, 3, 5, '#241f2e');
        px(g, hx - 2, hy - 4, '#fff'); px(g, hx + 5, hy - 4, '#fff');
      }
      // content smile
      px(g, hx + 10, hy + 7, '#241f2e');
      px(g, hx + 8, hy + 8, '#241f2e');
    }, '#2a0e08', 1);
    return cv;
  });
}

// =====================================================================
// RABBIT — three-quarter view. poses: stand | walk1 | walk2 | dance
// =====================================================================
function buildRabbit(pose = 'stand') {
  return cached('rab' + pose, () => {
    const cv = outlined(60, 84, g => {
      const legOff = pose === 'walk1' ? 3 : (pose === 'walk2' ? -3 : 0);
      // ---- cloak back panel ----
      poly(g, [[20, 36], [12, 60], [22, 66], [30, 50]], PAL.cloakBlueDk);
      // tail puff
      disc(g, 18, 52, 4, '#efe9e2');

      // ---- legs ----
      rect(g, 26 + legOff, 58, 6, 10, '#5a4a44');
      rect(g, 37 - legOff, 58, 6, 10, '#5a4a44');
      rect(g, 25 + legOff, 66, 8, 4, '#3d322e');
      rect(g, 36 - legOff, 66, 8, 4, '#3d322e');

      // ---- body: blue cloak ----
      ellipse(g, 34, 47, 12, 13, PAL.cloakBlue);
      poly(g, [[26, 38], [46, 38], [48, 58], [38, 62], [28, 60], [24, 50]], PAL.cloakBlue);
      poly(g, [[29, 40], [43, 40], [44, 54], [32, 56]], PAL.cloakBlueLt);
      // hood bulge behind neck
      ellipse(g, 28, 38, 7, 6, PAL.cloakBlueDk);
      rect(g, 33, 42, 6, 6, PAL.gold);                        // clasp
      px(g, 35, 44, PAL.goldDark);

      // ---- arm ----
      if (pose === 'dance') {
        thickLine(g, 40, 42, 52, 32, 6, PAL.cloakBlueLt);
        disc(g, 53, 31, 3, PAL.rabbitFurLt);
      } else {
        thickLine(g, 40, 44, 47, 52, 6, PAL.cloakBlue);
        disc(g, 48, 53, 3, PAL.rabbitFurLt);
      }

      // ---- head ----
      const hx = 38, hy = 28;
      // LONG ears first (behind head top) — wide fur outer, narrow pink inner
      poly(g, [[hx - 9, hy - 5], [hx - 17, hy - 36], [hx - 4, hy - 33], [hx - 0, hy - 8]], PAL.rabbitFurLt);
      poly(g, [[hx - 8, hy - 9], [hx - 13, hy - 32], [hx - 7, hy - 30], [hx - 4, hy - 9]], PAL.earPink);
      poly(g, [[hx + 1, hy - 8], [hx + 4, hy - 38], [hx + 15, hy - 34], [hx + 10, hy - 6]], PAL.rabbitFurLt);
      poly(g, [[hx + 4, hy - 11], [hx + 6, hy - 34], [hx + 12, hy - 32], [hx + 9, hy - 10]], PAL.earPink);
      // head
      ellipse(g, hx, hy, 12, 10, PAL.rabbitFurLt);
      // muzzle lighter
      ellipse(g, hx + 6, hy + 4, 7, 5, '#efe6d8');
      rect(g, hx + 10, hy + 1, 3, 2, '#d88a94');               // nose
      px(g, hx + 9, hy + 6, '#5a4a44');                        // mouth
      // eyes (bright, cheeky)
      rect(g, hx - 2, hy - 4, 3, 5, '#241f2e');
      rect(g, hx + 5, hy - 4, 3, 5, '#241f2e');
      px(g, hx - 2, hy - 4, '#fff'); px(g, hx + 5, hy - 4, '#fff');
      // buck tooth hint
      rect(g, hx + 6, hy + 7, 2, 3, '#fff');

      // ---- headphones: band over head + cups at sides ----
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * (1.05 + 0.9 * (i / 12));   // arc over top
        px(g, hx + Math.cos(a) * 14, hy - 2 + Math.sin(a) * 12, PAL.headphones);
        px(g, hx + Math.cos(a) * 13, hy - 2 + Math.sin(a) * 11, PAL.headphones);
      }
      ellipse(g, hx - 13, hy + 2, 4, 5, PAL.headphones);
      ellipse(g, hx - 13, hy + 2, 2, 3, '#1d5a8a');
      px(g, hx - 15, hy, PAL.headphoneLite);
      ellipse(g, hx + 13, hy + 2, 4, 5, PAL.headphones);
      ellipse(g, hx + 13, hy + 2, 2, 3, '#1d5a8a');
      px(g, hx + 11, hy, PAL.headphoneLite);
    }, '#1a2438', 1);
    return cv;
  });
}

// =====================================================================
// RAT enemy — side view, red glasses
// =====================================================================
function buildRat(frame = 1) {
  return cached('rat' + frame, () => {
    const cv = outlined(56, 52, g => {
      const legOff = frame === 1 ? 2 : -2;
      // tail
      thickLine(g, 8, 38, 0, 30, 2, '#b88a94');
      thickLine(g, 0, 30, 2, 22, 2, '#b88a94');
      // legs
      rect(g, 20 + legOff, 40, 6, 8, '#6e6e78');
      rect(g, 32 - legOff, 40, 6, 8, '#6e6e78');
      // body
      ellipse(g, 30, 32, 14, 12, '#8a8a94');
      ellipse(g, 34, 35, 9, 8, '#b8b8c2');                       // belly
      // arm holding snack
      thickLine(g, 36, 30, 44, 26, 5, '#8a8a94');
      rect(g, 44, 20, 5, 7, '#c92a2a');                          // red thing
      px(g, 45, 21, '#ff6a5a');
      // head
      const hx = 38, hy = 18;
      ellipse(g, hx, hy, 11, 9, '#8a8a94');
      ellipse(g, hx + 6, hy + 3, 6, 5, '#b8b8c2');
      rect(g, hx + 9, hy + 1, 3, 2, '#e88a9a');                   // nose pink
      // ears
      ellipse(g, hx - 4, hy - 8, 4, 4, '#8a8a94');
      ellipse(g, hx - 4, hy - 8, 2, 2, '#e88a9a');
      ellipse(g, hx + 4, hy - 9, 4, 4, '#8a8a94');
      ellipse(g, hx + 4, hy - 9, 2, 2, '#e88a9a');
      // red glasses
      rect(g, hx - 4, hy - 3, 14, 5, '#d81f1f');
      rect(g, hx - 3, hy - 2, 5, 3, '#5a0e0e');
      rect(g, hx + 4, hy - 2, 5, 3, '#5a0e0e');
      px(g, hx - 2, hy - 2, '#ff8a7a');
    }, '#20202c', 1);
    return cv;
  });
}

// =====================================================================
// HEDGEHOG BARD — with lyre, mohawk
// =====================================================================
function buildHedgehog(frame = 1) {
  return cached('hh' + frame, () => {
    const cv = outlined(58, 62, g => {
      const armY = frame === 1 ? 0 : 3;
      // quill mass (back) — darker so the pink crest reads first
      ellipse(g, 22, 32, 14, 16, '#5f3f1a');
      for (let i = 0; i < 26; i++) {
        const a = Math.PI * (0.55 + 0.9 * (i / 26));
        const r1 = 12 + (i % 3) * 3;
        thickLine(g, 22 + Math.cos(a) * 6, 32 + Math.sin(a) * 7,
                     22 + Math.cos(a) * r1, 32 + Math.sin(a) * (r1 + 3), 2, i % 2 ? '#6a4820' : '#4a2f12');
      }
      // legs
      rect(g, 26, 50, 6, 8, '#8f6430');
      rect(g, 36, 50, 6, 8, '#8f6430');
      // body / tunic
      ellipse(g, 34, 42, 11, 12, '#d8d4dc');
      ellipse(g, 36, 45, 8, 8, '#efeaf2');
      // arm strumming
      thickLine(g, 38, 36, 46, 30 + armY, 5, '#b87838');
      disc(g, 47, 29 + armY, 3, '#8f6430');
      // head
      const hx = 38, hy = 22;
      ellipse(g, hx, hy, 10, 9, '#b87838');
      ellipse(g, hx + 5, hy + 3, 6, 5, '#e8c898');                // face
      rect(g, hx + 8, hy + 1, 3, 2, '#3d2a14');                   // nose
      // eyes (yellow, confident)
      rect(g, hx - 1, hy - 3, 3, 4, '#ffd23e');
      rect(g, hx + 4, hy - 3, 3, 4, '#ffd23e');
      px(g, hx - 1, hy - 2, '#241f2e'); px(g, hx + 5, hy - 2, '#241f2e');
      // big pink mohawk crest (like the reference)
      for (let i = 0; i < 6; i++) {
        const bx = hx - 11 + i * 4;
        poly(g, [[bx, hy - 6], [bx + 2, hy - 19 - (i % 2) * 4], [bx + 4, hy - 6]], '#f25ac0');
      }
      for (let i = 0; i < 5; i++) {
        const bx = hx - 9 + i * 4;
        poly(g, [[bx, hy - 7], [bx + 2, hy - 16 - (i % 2) * 3], [bx + 4, hy - 7]], '#ff7ad1');
      }
      // lyre (cyan)
      const lx = 46, ly = 34;
      thickLine(g, lx, ly + 10, lx - 2, ly - 6, 3, '#6fd3e8');
      thickLine(g, lx, ly + 10, lx + 8, ly - 4, 3, '#6fd3e8');
      ellipseRing(g, lx + 1, ly - 6, 6, 3, '#9de8f8');
      vline(g, lx, ly - 4, ly + 8, '#eafaff');
      vline(g, lx + 3, ly - 5, ly + 8, '#eafaff');
      vline(g, lx + 6, ly - 4, ly + 8, '#eafaff');
    }, '#2a1c0e', 1);
    return cv;
  });
}

// =====================================================================
// OWL — front view, big canvas. opts: eyeGlow(bool), headphones, chain
// Wing design: fan of layered feather blades sweeping up & out.
// =====================================================================
function featherBlade(g, sx, sy, angDeg, len, wBase, colMain, tipCol) {
  const a = angDeg * Math.PI / 180;
  const dx = Math.cos(a), dy = Math.sin(a);
  const nx = -dy, ny = dx;
  const b1x = sx + nx * wBase * 0.5, b1y = sy + ny * wBase * 0.5;
  const b2x = sx - nx * wBase * 0.5, b2y = sy - ny * wBase * 0.5;
  const tipx = sx + dx * len, tipy = sy + dy * len;
  const mx = sx + dx * len * 0.55 + nx * len * 0.10;
  const my = sy + dy * len * 0.55 + ny * len * 0.10;
  // dark backing (slightly larger) for separation
  poly(g, [
    [b1x + nx * 1.5, b1y + ny * 1.5],
    [mx + nx * wBase * 0.42, my + ny * wBase * 0.42],
    [tipx + dx * 2, tipy + dy * 2],
    [mx - nx * wBase * 0.34, my - ny * wBase * 0.34],
    [b2x - nx * 1.5, b2y - ny * 1.5],
  ], PAL.owlTanDk);
  poly(g, [
    [b1x, b1y],
    [mx + nx * wBase * 0.36, my + ny * wBase * 0.36],
    [tipx - dx * 1.5, tipy - dy * 1.5],
    [mx - nx * wBase * 0.28, my - ny * wBase * 0.28],
    [b2x, b2y],
  ], colMain);
  // lighter pink tip on the outer third
  const t0 = 0.62;
  const tx0 = sx + dx * len * t0, ty0 = sy + dy * len * t0;
  poly(g, [
    [tx0 + nx * wBase * 0.33, ty0 + ny * wBase * 0.33],
    [tipx - dx * 1.5, tipy - dy * 1.5],
    [tx0 - nx * wBase * 0.26, ty0 - ny * wBase * 0.26],
  ], tipCol);
}

function buildOwl(opts = {}) {
  const key = 'owl' + JSON.stringify(opts);
  return cached(key, () => {
    const eyeGlow = !!opts.eyeGlow;
    const W0 = 560, H0 = 340;
    const cv = outlined(W0, H0, g => {
      const cx = W0 / 2;
      const headY = 108;

      // ----- wings: layered feather petals (tapered disc strokes) -----
      for (const side of [-1, 1]) {
        const sx = cx + side * 46, sy = headY + 34;
        const hub = [sx + side * 8, sy + 10];
        const blades = [[-72, 120], [-58, 160], [-45, 192], [-32, 216], [-19, 226], [-7, 214]];
        for (let i = blades.length - 1; i >= 0; i--) {
          const deg = blades[i][0], len = blades[i][1];
          const a = (side === 1 ? deg : 180 - deg) * Math.PI / 180;
          const dx = Math.cos(a), dy = Math.sin(a);
          const wBase = 30 - Math.abs(deg) * 0.08;
          // pass 0: dark outline, pass 1: body, pass 2: bright pink tip
          for (const pass of [0, 1, 2]) {
            for (let s = 0; s <= 1.001; s += 0.015) {
              const bend = Math.sin(s * Math.PI) * -8;
              const bx = hub[0] + dx * len * s;
              const by = hub[1] + dy * len * s + bend;
              const r = wBase * (1 - s * 0.78) + 2;
              if (pass === 0) disc(g, bx, by, Math.round(r) + 2, PAL.owlTanDk);
              else if (pass === 1 && s < 0.64) disc(g, bx, by, Math.round(r), i % 2 ? PAL.owlTan : '#e5ae87');
              else if (pass === 2 && s >= 0.62) disc(g, bx, by, Math.max(3, Math.round(r) - 2), PAL.owlTanLt);
            }
          }
        }
        // dark under-wedge connecting to body
        poly(g, [
          [sx - side * 8, sy + 26],
          [sx + side * 90, sy - 20],
          [sx + side * 130, sy + 10],
          [sx + side * 40, sy + 44],
        ], PAL.owlBodyDk);
        // shoulder covert patch (tan over body joint)
        ellipse(g, sx, sy - 6, 28, 22, PAL.owlTanDk);
        ellipse(g, sx - side * 4, sy - 10, 20, 15, '#c99a63');
      }

      // ----- body/torso -----
      ellipse(g, cx, headY + 92, 66, 84, PAL.owlBody);
      ellipse(g, cx, headY + 82, 50, 62, '#5a3a9e');
      // chest feather patch (tan speckle)
      ellipse(g, cx, headY + 74, 32, 40, PAL.owlTanDk);
      const srng = mulberry32(99);
      for (let i = 0; i < 60; i++) {
        px(g, cx - 26 + srng() * 52, headY + 42 + srng() * 62, srng() < 0.5 ? PAL.owlTan : '#c99a63');
      }

      // ----- head -----
      ellipse(g, cx, headY, 56, 48, PAL.owlBody);
      // ear tufts
      poly(g, [[cx - 48, headY - 26], [cx - 64, headY - 62], [cx - 26, headY - 42]], PAL.owlBody);
      poly(g, [[cx + 48, headY - 26], [cx + 64, headY - 62], [cx + 26, headY - 42]], PAL.owlBody);
      poly(g, [[cx - 50, headY - 34], [cx - 60, headY - 56], [cx - 34, headY - 42]], PAL.owlBodyDk);
      poly(g, [[cx + 50, headY - 34], [cx + 60, headY - 56], [cx + 34, headY - 42]], PAL.owlBodyDk);
      // face disk: two overlapping tan lobes + chin
      ellipse(g, cx - 20, headY - 4, 24, 22, PAL.owlTan);
      ellipse(g, cx + 20, headY - 4, 24, 22, PAL.owlTan);
      ellipse(g, cx, headY + 12, 28, 18, PAL.owlTan);
      // face rim shadow (under brow)
      ellipse(g, cx - 20, headY - 12, 20, 8, '#c99a63');
      ellipse(g, cx + 20, headY - 12, 20, 8, '#c99a63');

      // brows
      if (eyeGlow) {
        poly(g, [[cx - 42, headY - 26], [cx - 4, headY - 12], [cx - 8, headY - 4], [cx - 42, headY - 16]], PAL.owlBodyDk);
        poly(g, [[cx + 42, headY - 26], [cx + 4, headY - 12], [cx + 8, headY - 4], [cx + 42, headY - 16]], PAL.owlBodyDk);
      }

      // eyes
      for (const side of [-1, 1]) {
        const ex = cx + side * 20, ey = headY - 2;
        if (eyeGlow) {
          ellipseRing(g, ex, ey, 12, 12, '#2e1660');       // dark socket ring
          disc(g, ex, ey, 10, PAL.eyeGlow);
          disc(g, ex, ey, 6, '#ff8aa8');
          disc(g, ex, ey, 3, PAL.eyeCore);
          halo(g, ex, ey, 12, 20, PAL.eyeGlow, 0.3);
        } else {
          // content closed eyes: curved arcs
          for (let i = -7; i <= 7; i++) {
            px(g, ex + i, ey - 2 + Math.round(Math.abs(i) * 0.45), '#241f2e');
            px(g, ex + i, ey - 3 + Math.round(Math.abs(i) * 0.45), '#241f2e');
          }
          px(g, ex - 8, ey - 5, '#241f2e');
          px(g, ex + 8, ey - 5, '#241f2e');
        }
      }

      // beak
      poly(g, [[cx - 7, headY + 6], [cx + 7, headY + 6], [cx, headY + 26]], PAL.beak);
      poly(g, [[cx - 5, headY + 7], [cx + 1, headY + 7], [cx - 1, headY + 18]], '#f8b45a');

      // ----- headphones -----
      if (opts.headphones !== false) {
        // band arc resting on head
        for (let i = 0; i <= 24; i++) {
          const a = Math.PI * (1.0 + 1.0 * (i / 24));
          const bx = cx + Math.cos(a) * 55, by = headY - 2 + Math.sin(a) * 47;
          rect(g, bx - 3, by - 3, 6, 6, PAL.tealHp);
        }
        for (const side of [-1, 1]) {
          const ex = cx + side * 56, ey = headY + 6;
          ellipse(g, ex, ey, 14, 19, '#1d5a8a');
          ellipse(g, ex, ey - 1, 11, 15, PAL.tealHp);
          ellipse(g, ex - side * 3, ey - 4, 4, 7, PAL.tealHpLt);
        }
      }

      // ----- chain + medallion -----
      if (opts.chain !== false) {
        for (let i = -16; i <= 16; i++) {
          const yy = headY + 52 + Math.round(Math.abs(i) * 0.85);
          px(g, cx + i * 2, yy, PAL.gold);
          px(g, cx + i * 2, yy + 1, PAL.goldDark);
        }
        disc(g, cx, headY + 82, 12, PAL.goldDark);
        disc(g, cx, headY + 81, 10, PAL.gold);
        ellipseRing(g, cx, headY + 81, 7, 7, PAL.goldDark);
        rect(g, cx - 1, headY + 76, 2, 7, PAL.goldDark);
        disc(g, cx - 2, headY + 83, 2, PAL.goldDark);
      }
    }, '#160b30', 2);
    return opts.scale ? scaleCanvas(cv, opts.scale) : cv;
  });
}

// =====================================================================
// DJ BEAR — bust behind decks (front view)
// =====================================================================
function buildDJBear() {
  return cached('djbear', () => {
    const cv = outlined(56, 52, g => {
      // shoulders/arms on decks
      thickLine(g, 12, 40, 4, 48, 7, '#5a3a86');
      thickLine(g, 44, 40, 52, 48, 7, '#5a3a86');
      ellipse(g, 28, 42, 18, 12, '#6e4a9e');                       // vest
      // head
      ellipse(g, 28, 24, 15, 14, '#9a6a42');
      ellipse(g, 20, 14, 5, 5, '#9a6a42');                          // ears
      ellipse(g, 36, 14, 5, 5, '#9a6a42');
      px(g, 20, 14, '#6e4a2a'); px(g, 36, 14, '#6e4a2a');
      ellipse(g, 28, 30, 8, 6, '#e8c898');                          // muzzle
      rect(g, 26, 27, 4, 3, '#241f2e');                             // nose
      rect(g, 20, 20, 3, 4, '#241f2e');                             // eyes
      rect(g, 33, 20, 3, 4, '#241f2e');
      px(g, 20, 20, '#fff'); px(g, 33, 20, '#fff');
      // cap (backwards teal)
      ellipse(g, 28, 12, 14, 7, '#496d98');
      rect(g, 14, 12, 8, 4, '#3a5a80');
      // gold chain
      for (let i = -8; i <= 8; i++) px(g, 28 + i * 2, 36 + Math.abs(i), PAL.gold);
      disc(g, 28, 41, 5, PAL.gold);
      px(g, 27, 39, PAL.goldDark);
      // paws on turntables
      disc(g, 6, 50, 4, '#9a6a42');
      disc(g, 50, 50, 4, '#9a6a42');
    }, '#241526', 1);
    return cv;
  });
}

// =====================================================================
// Icons: heart, music note, coin
// =====================================================================
function buildHeart(scale = 2, empty = false) {
  return cached('heart' + scale + (empty ? 'e' : ''), () => {
    const mask = [
      '..##...##..',
      '.####.####.',
      '############',
      '############',
      '############',
      '.##########.',
      '..########..',
      '...######...',
      '....####....',
      '.....##.....',
    ];
    const w = 12, h = 10;
    const cv = makeCanvas(w * scale, h * scale);
    const g = cv.getContext('2d');
    const fill = empty ? '#3a3350' : PAL.heartPink;
    const lite = empty ? '#4a4368' : PAL.heartLite;
    const dark = empty ? '#2a2440' : PAL.heartDark;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (mask[y][x] !== '#') continue;
        let col = fill;
        const edge = (
          x === 0 || y === 0 || x === w - 1 || y === h - 1 ||
          mask[y - 1]?.[x] !== '#' || mask[y + 1]?.[x] !== '#' ||
          mask[y]?.[x - 1] !== '#' || mask[y]?.[x + 1] !== '#');
        if (edge) col = empty ? '#141020' : PAL.heartOutline;
        else if ((x < 5 && y < 4)) col = lite;         // highlight top-left
        else if (x > 6 && y > 5) col = dark;            // shade bottom-right
        rect(g, x * scale, y * scale, scale, scale, col);
      }
    }
    return cv;
  });
}

function buildNote(scale = 2, main = PAL.noteCyan, dark = PAL.noteCyanDk) {
  return cached('note' + scale + main, () => {
    const w = 13, h = 14;
    const cv = makeCanvas(w * scale, h * scale);
    const g = cv.getContext('2d');
    // two note heads
    ellipse(g, 3 * scale, 11 * scale, 2.6 * scale, 2 * scale, main);
    ellipse(g, 9.5 * scale, 9.5 * scale, 2.6 * scale, 2 * scale, main);
    // stems
    rect(g, 5 * scale, 3 * scale, 1.4 * scale, 8 * scale, main);
    rect(g, 11.4 * scale, 1.6 * scale, 1.4 * scale, 8 * scale, main);
    // beam
    poly(g, [
      [5 * scale, 3 * scale], [12.8 * scale, 1.6 * scale],
      [12.8 * scale, 4.4 * scale], [5 * scale, 5.8 * scale]], main);
    // shading
    rect(g, 5 * scale, 3 * scale, 0.6 * scale, 8 * scale, dark);
    return cv;
  });
}

function buildCoin(r = 7) {
  return cached('coin' + r, () => {
    const cv = makeCanvas(r * 2 + 2, r * 2 + 2);
    const g = cv.getContext('2d');
    const c = r + 1;
    disc(g, c, c, r, PAL.goldDark);
    disc(g, c, c - 1, r - 1, PAL.gold);
    ellipseRing(g, c, c, r - 3, r - 3, PAL.goldDark);
    rect(g, c - 1, c - 4, 2, 7, PAL.goldDark);
    disc(g, c - 2, c + 2, 2, PAL.goldDark);
    return cv;
  });
}

// portrait bust (for DJ HUD)
function buildPortrait(kind) {
  return cached('portrait' + kind, () => {
    const S = 26;
    const cv = makeCanvas(S, S);
    const g = cv.getContext('2d');
    if (kind === 'raccoon') {
      rect(g, 0, 0, S, S, '#3a2a7e');
      ellipse(g, 13, 16, 9, 8, PAL.racFurLt);
      ellipse(g, 16, 18, 5, 4, '#e8e2ee');
      rect(g, 7, 12, 13, 4, PAL.sunglasses);
      rect(g, 9, 13, 3, 2, '#3a3a6e');
      // hat
      ellipse(g, 13, 9, 11, 3, PAL.robeDk);
      poly(g, [[7, 8], [19, 8], [15, 0], [9, 2]], PAL.robe);
      rect(g, 8, 6, 10, 2, PAL.hatBand);
    } else if (kind === 'fox') {
      rect(g, 0, 0, S, S, '#7e2a14');
      poly(g, [[5, 10], [2, 1], [11, 6]], PAL.foxFurLt);
      poly(g, [[21, 10], [24, 1], [15, 6]], PAL.foxFurLt);
      ellipse(g, 13, 15, 10, 9, PAL.foxFurLt);
      ellipse(g, 13, 20, 6, 5, PAL.foxCream);
      rect(g, 8, 13, 3, 3, '#241f2e');
      rect(g, 16, 13, 3, 3, '#241f2e');
      rect(g, 11, 18, 4, 3, '#241f2e');
    } else {
      rect(g, 0, 0, S, S, '#1d3d78');
      // ears up
      poly(g, [[8, 10], [5, 0], [12, 4]], PAL.rabbitFurLt);
      poly(g, [[18, 10], [21, 0], [14, 4]], PAL.rabbitFurLt);
      ellipse(g, 13, 16, 9, 8, PAL.rabbitFurLt);
      rect(g, 8, 14, 3, 3, '#241f2e');
      rect(g, 15, 14, 3, 3, '#241f2e');
      ellipse(g, 13, 20, 4, 3, '#fff');
      // headphones
      thickLine(g, 4, 8, 22, 8, 2, PAL.headphones);
      ellipse(g, 4, 12, 3, 4, PAL.headphones);
      ellipse(g, 22, 12, 3, 4, PAL.headphones);
    }
    return cv;
  });
}