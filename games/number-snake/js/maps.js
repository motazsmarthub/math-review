// THE FIVE FIELDS, drawn (canvas 2D, no picture files). His note of 13 Dec: not "an idea of a map" but a place that
// is a pleasure to move around in, with things that answer the snake.
//
// How a field is put together, bottom to top:
//   1. the far ground: one soft painting of the whole field (dunes, meadows, drifts), made once for a round
//   2. a fine grain laid over it (sand ripples, grass blades, snow sparkle), a small picture repeated
//   3. what the map DOES (js/land.js), drawn live: the river and its current, the sea and its tide, the lake's ice
//   4. things on the ground, each painted once into a small picture and then only stamped: rocks, shrubs,
//      flowers, shells … and each field's own landmarks (a camp, a well, a sandcastle, an igloo)
//   5. small living things that keep out of a snake's way: lizards, crabs, butterflies, ducks, penguins
//   (the snakes and the food are drawn here, by art.js)
//   6. tall things the snakes pass under: palm crowns, bushes, tents, pines. They fade when the pupil is under one.
//   7. the weather and the lights: falling stars, snow, fireflies
import { CFG, bodyLenOf, radiusOf, grow } from './rules.js';
import { LAND, makeLand, riverPoint, riverAt, shoreY, lakeEdge, STREW, cellRnd, strewAt, spotsOf, solidsOf, groves, ridgesOf } from './land.js';

const TAU = Math.PI * 2;
// (pixels of a stamped picture for each unit of the field: sharp on a phone and on a desk)
const S = 2;
const rnd = cellRnd;
const hexA = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- colours of each field

export const MAP = {
  desert: { base: '#ecd09a', light: '#f8e6b9', shade: '#d7b373', deep: '#bd9355', out: '#b98b4e', rim: '#8f6a3a', rock: ['#d8c4a6', '#ac967c', '#7f6b57'], leaf: ['#7f8442', '#a09c55', '#c2b86c'], storm: [190, 146, 80] },
  oasis: { base: '#9fce6c', light: '#c1e48c', shade: '#7cb44f', deep: '#57933a', out: '#487a32', rim: '#3d5a28', rock: ['#c3c6b6', '#8f9486', '#636a5d'], leaf: ['#2f7d32', '#4caf50', '#8bd96a'], storm: [190, 146, 80] },
  beach: { base: '#f6e7bd', light: '#fff7dc', shade: '#e8d39f', deep: '#cfb47d', out: '#dcc692', rim: '#f8f4e4', rock: ['#d2cabb', '#a39b8c', '#777064'], leaf: ['#8ea05a', '#b3c170', '#d5dd92'], storm: [200, 170, 110] },
  night: { base: '#39457a', light: '#5565a3', shade: '#2a3362', deep: '#1e264d', out: '#131935', rim: '#1c2444', rock: ['#7781ad', '#4d5785', '#333a63'], leaf: ['#33506a', '#46708a', '#6aa0b0'], storm: [70, 66, 92], dark: true },
  snow: { base: '#f1f6fb', light: '#ffffff', shade: '#d2e1ef', deep: '#abc5dc', out: '#2c607e', rim: '#bcd6e8', rock: ['#b4bfca', '#86929e', '#5f6a76'], leaf: ['#1f5a3c', '#2f7a50', '#4c9a6c'], storm: [226, 238, 248] },
};

// ---------------------------------------------------------------- small helpers for painting

function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, TAU);
  g.fill();
}
function poly(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
}
/** A soft closed shape through points (round corners). */
function soft(g, pts) {
  const n = pts.length;
  g.beginPath();
  g.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  g.closePath();
}
function line(g, x0, y0, x1, y1) {
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
}
const shadow = (g, x, y, rx, ry) => {
  g.fillStyle = 'rgba(0,0,0,.17)';
  ell(g, x, y, rx, ry);
};

/**
 * The foot of a trunk, a post or a pole, so that it STANDS in the ground (one rule for all of them). Called after
 * the thing is painted: it cuts off whatever hangs below the ground line, lays the shade where it enters the
 * ground behind it, and heaps a little of that ground against it in front.
 */
function heap(g, x, hw, ground) {
  g.clearRect(x - hw - 1, 1.5, hw * 2 + 2, hw + 12);
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = 'rgba(0,0,0,.2)';
  ell(g, x + hw * 0.7, 0.5, hw * 2.4 + 2, hw * 0.6 + 2);
  g.globalCompositeOperation = 'source-over';
  const ry = hw * 0.35 + 1.6;
  g.fillStyle = ground;
  ell(g, x, 1.2, hw * 1.7 + 1, ry);
  g.fillStyle = 'rgba(0,0,0,.07)';
  ell(g, x + hw * 0.4, 1.8, hw * 1.2, ry * 0.5);
}
/**
 * The shadow a tree or a parasol throws on the ground: the crown's shade AND the trunk's, joined, so the shadow
 * begins at the foot (x, y) instead of lying alone beside it. One shape, filled once.
 */
function treeShade(ctx, x, y, cx, cy, rx, ry, wd, colour = 'rgba(0,0,0,.17)') {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.moveTo(x - wd, y - 1);
  ctx.lineTo(cx, cy - wd * 0.7);
  ctx.lineTo(cx, cy + wd * 0.7);
  ctx.lineTo(x + wd, y + 2);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------- stamped pictures (each painted once)

const SPR = new Map();
/** (for check/props.html only: every picture painted so far, by its name) */
export const _sprites = SPR;
/** A picture wd x hd (field units), its foot at (ax, ay). paint(g) draws it with the foot at 0,0. */
function sprite(key, wd, hd, ax, ay, paint) {
  let s = SPR.get(key);
  if (!s) {
    const c = document.createElement('canvas');
    c.width = wd * S;
    c.height = hd * S;
    const g = c.getContext('2d');
    g.scale(S, S);
    g.translate(ax, ay);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    try {
      paint(g);
    } catch (e) {
      // (a picture that fails is left empty: the game goes on)
      console.error('maps.js sprite', key, e);
    }
    s = { c, wd, hd, ax, ay };
    SPR.set(key, s);
  }
  return s;
}
function put(ctx, s, x, y, rot = 0, k = 1) {
  if (rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.drawImage(s.c, -s.ax * k, -s.ay * k, s.wd * k, s.hd * k);
    ctx.restore();
  } else ctx.drawImage(s.c, x - s.ax * k, y - s.ay * k, s.wd * k, s.hd * k);
}

// ---- rocks, plants

/**
 * A boulder that SITS on the ground: a wide flat foot on the ground line (y = 0), its shadow thrown to the right
 * from under that foot, a dark line where it touches, and the ground's own colour creeping up its base.
 */
function pRock(g, v, c, cap, ground) {
  const rx = 20 + v * 8;
  const ry = 15 + v * 5;
  const fw = rx * 0.8;
  const j = (i) => 0.86 + rnd(v * 7 + 3, i) * 0.28;
  // the shadow it throws (the sun is up on the left): it starts under the rock and lies to the right
  g.fillStyle = 'rgba(0,0,0,.15)';
  ell(g, rx * 0.42, -ry * 0.16, rx * 1.0, ry * 0.44);
  // where it touches the ground
  g.fillStyle = 'rgba(0,0,0,.24)';
  ell(g, rx * 0.04, ry * 0.07, fw * 1.06, ry * 0.2);
  const P = [
    [fw, 0],
    [rx * j(1), -ry * 0.8],
    [rx * 0.45, -ry * 1.6 * j(2)],
    [-rx * 0.15, -ry * 1.8 * j(3)],
    [-rx * 0.68, -ry * 1.45 * j(4)],
    [-rx * j(5), -ry * 0.72],
    [-fw, 0],
    [-fw * 0.45, ry * 0.14],
    [fw * 0.4, ry * 0.13],
  ];
  const gr = g.createLinearGradient(-rx, -ry * 1.8, rx * 0.7, 0);
  gr.addColorStop(0, c[0]);
  gr.addColorStop(0.5, c[1]);
  gr.addColorStop(1, c[2]);
  g.fillStyle = gr;
  poly(g, P);
  g.fill();
  // the lit top face, and the dark face turned away from the sun
  g.fillStyle = 'rgba(255,255,255,.26)';
  poly(g, [P[4], P[3], P[2], [rx * 0.2, -ry * 1.05], [-rx * 0.35, -ry * 0.9]]);
  g.fill();
  g.fillStyle = 'rgba(0,0,0,.16)';
  poly(g, [P[2], P[1], P[0], P[8], [rx * 0.15, -ry * 0.5], [rx * 0.2, -ry * 1.05]]);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.28)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(-rx * 0.1, -ry * 1.25);
  g.lineTo(-rx * 0.2, -ry * 0.8);
  g.lineTo(rx * 0.05, -ry * 0.45);
  g.stroke();
  // the ground's colour creeps up its base (dust, bounced light): it belongs to this ground
  g.save();
  poly(g, P);
  g.clip();
  const dust = g.createLinearGradient(0, -ry * 0.5, 0, ry * 0.16);
  dust.addColorStop(0, hexA(ground, 0));
  dust.addColorStop(1, hexA(ground, 0.6));
  g.fillStyle = dust;
  g.fillRect(-rx * 1.3, -ry * 0.5, rx * 2.6, ry * 0.7);
  g.restore();
  // the edge of its foot
  g.strokeStyle = 'rgba(0,0,0,.3)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(P[6][0], P[6][1]);
  g.lineTo(P[7][0], P[7][1]);
  g.lineTo(P[8][0], P[8][1]);
  g.lineTo(P[0][0], P[0][1]);
  g.stroke();
  if (cap) {
    // moss, or a cap of snow
    g.fillStyle = cap;
    soft(g, [P[4], P[3], P[2], [rx * 0.3, -ry * 1.15], [0, -ry * 1.0], [-rx * 0.5, -ry * 1.0]]);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)';
    ell(g, -rx * 0.2, -ry * 1.5, rx * 0.3, ry * 0.14);
  }
}
const rock = (m, id, v) => sprite(`rock${id}${v}`, 110, 80, 55, 62, (g) => pRock(g, v, m.rock, id === 'oasis' ? '#6c9a45' : id === 'snow' ? '#ffffff' : null, m.base));

function pPebbles(g, c) {
  for (let i = 0; i < 6; i++) {
    const x = (rnd(i, 21) - 0.5) * 60;
    const y = (rnd(i, 22) - 0.5) * 30;
    const r = 3 + rnd(i, 23) * 5;
    g.fillStyle = 'rgba(0,0,0,.15)';
    ell(g, x + 2, y + 2, r, r * 0.6);
    g.fillStyle = c[i % 3];
    ell(g, x, y, r, r * 0.7);
    g.fillStyle = 'rgba(255,255,255,.3)';
    ell(g, x - r * 0.3, y - r * 0.25, r * 0.4, r * 0.22);
  }
}

/** A dome of twigs (the desert's ʿarfaj, with its small yellow flowers), or frosted twigs with red berries. */
function pShrub(g, c, dot) {
  shadow(g, 6, 2, 30, 9);
  for (let layer = 0; layer < 3; layer++) {
    g.strokeStyle = c[layer];
    g.lineWidth = 2.2 - layer * 0.4;
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI * (0.06 + 0.88 * rnd(i, 30 + layer));
      const len = 18 + rnd(i, 33 + layer) * 16 - layer * 2;
      const bend = (rnd(i, 36 + layer) - 0.5) * 16;
      g.beginPath();
      g.moveTo((rnd(i, 39) - 0.5) * 10, 0);
      g.quadraticCurveTo(Math.cos(a) * len * 0.5 + bend, Math.sin(a) * len * 0.5, Math.cos(a) * len, Math.sin(a) * len * 0.82);
      g.stroke();
    }
  }
  if (dot) {
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI * (0.1 + 0.8 * rnd(i, 41));
      const len = 14 + rnd(i, 42) * 18;
      g.fillStyle = dot;
      ell(g, Math.cos(a) * len, Math.sin(a) * len * 0.82, 2.4, 2.4);
      g.fillStyle = 'rgba(255,255,255,.55)';
      ell(g, Math.cos(a) * len - 0.7, Math.sin(a) * len * 0.82 - 0.7, 0.9, 0.9);
    }
  }
}
function pTuft(g, c, tall) {
  for (let i = 0; i < 11; i++) {
    const lean = (i - 5) * 0.16 + (rnd(i, 51) - 0.5) * 0.2;
    const len = (tall ? 26 : 15) + rnd(i, 52) * (tall ? 16 : 9);
    g.strokeStyle = c[i % 3];
    g.lineWidth = tall ? 2.4 : 2;
    g.beginPath();
    g.moveTo((i - 5) * 1.6, 0);
    g.quadraticCurveTo(Math.sin(lean) * len * 0.4, -len * 0.6, Math.sin(lean) * len * 1.25, -len);
    g.stroke();
  }
}
function pFlowers(g, colour, c) {
  for (let i = 0; i < 7; i++) {
    const x = (rnd(i, 61) - 0.5) * 52;
    const y = -rnd(i, 62) * 24;
    g.strokeStyle = c[0];
    g.lineWidth = 1.6;
    line(g, x, y + 9, x + (rnd(i, 63) - 0.5) * 4, y);
    g.fillStyle = c[1];
    ell(g, x - 3, y + 6, 3.2, 1.6, 0.6);
    g.fillStyle = colour;
    for (let k = 0; k < 5; k++) ell(g, x + Math.cos((k / 5) * TAU) * 3.2, y + Math.sin((k / 5) * TAU) * 3.2, 2.6, 2.6);
    g.fillStyle = '#ffd94a';
    ell(g, x, y, 1.9, 1.9);
  }
}
function pReeds(g) {
  shadow(g, 4, 1, 22, 5);
  for (let i = 0; i < 12; i++) {
    const x = (rnd(i, 71) - 0.5) * 34;
    const len = 36 + rnd(i, 72) * 30;
    const lean = (rnd(i, 73) - 0.5) * 12;
    g.strokeStyle = i % 2 ? '#4f9a3a' : '#6dba4c';
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(x, 0);
    g.quadraticCurveTo(x + lean * 0.3, -len * 0.6, x + lean, -len);
    g.stroke();
    if (i % 3 === 0) {
      g.fillStyle = '#7a4b23';
      ell(g, x + lean, -len - 5, 2.6, 7, lean * 0.02);
    }
  }
}

// ---- trees (tall: the snakes pass under them)

function frond(g, x, y, a, len, droop, colour, width) {
  // the midrib, then leaflets combed out on both sides
  const ex = x + Math.cos(a) * len;
  const ey = y + Math.sin(a) * len + droop;
  const cx = x + Math.cos(a) * len * 0.55;
  const cy = y + Math.sin(a) * len * 0.55 - len * 0.16;
  g.strokeStyle = colour;
  g.lineWidth = width;
  for (let j = 1; j <= 11; j++) {
    const u = j / 11;
    const px = (1 - u) * (1 - u) * x + 2 * u * (1 - u) * cx + u * u * ex;
    const py = (1 - u) * (1 - u) * y + 2 * u * (1 - u) * cy + u * u * ey;
    const tx = 2 * (1 - u) * (cx - x) + 2 * u * (ex - cx);
    const ty = 2 * (1 - u) * (cy - y) + 2 * u * (ey - cy);
    const ta = Math.atan2(ty, tx);
    const l = 20 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12));
    for (const side of [-1, 1]) line(g, px, py, px + Math.cos(ta + side * 1.05) * l, py + Math.sin(ta + side * 1.05) * l + 3);
  }
  g.lineWidth = width * 0.8;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(cx, cy, ex, ey);
  g.stroke();
}
function pPalm(g, v, c) {
  const lean = v ? -20 : 18;
  const tx = lean;
  const ty = -112;
  // the trunk, ring by ring
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const x = lean * u * u;
    const y = ty * u;
    g.strokeStyle = i % 2 ? '#a67a48' : '#8a6238';
    g.lineWidth = 15 - u * 5;
    line(g, x - 0.1, y, x + 0.1, y - 9);
  }
  g.strokeStyle = 'rgba(255,255,255,.18)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-4, -4);
  g.quadraticCurveTo(-4 + lean * 0.3, ty * 0.5, tx - 3, ty);
  g.stroke();
  // the crown: dark fronds underneath, lighter ones on top
  for (let i = 0; i < 9; i++) frond(g, tx, ty, (i / 9) * TAU + 0.3, 62, 30, c[0], 3);
  for (let i = 0; i < 8; i++) frond(g, tx, ty - 3, (i / 8) * TAU + 0.05, 56, 18, c[1], 2.6);
  for (let i = 0; i < 5; i++) frond(g, tx, ty - 6, -Math.PI * (0.12 + 0.19 * i), 46, 4, c[2], 2.2);
  // dates
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? '#c8791f' : '#8f4a14';
    ell(g, tx - 10 + (i % 3) * 5 + (v ? 14 : 0), ty + 12 + Math.floor(i / 3) * 5, 3, 3.6);
  }
}
const palm = (m, id, v) =>
  sprite(`palm${id}${v}`, 200, 220, 100, 205, (g) => {
    pPalm(g, v, m.dark ? ['#1d4a4a', '#2c6a62', '#4a8f80'] : ['#2f7d32', '#4caf50', '#8bd96a']);
    heap(g, 0, 7.5, m.base);
  });

function pAcacia(g, c) {
  g.strokeStyle = '#6b4a2a';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(-4, -30, -22, -62);
  g.moveTo(-2, -26);
  g.quadraticCurveTo(10, -44, 30, -64);
  g.stroke();
  g.lineWidth = 4;
  line(g, -22, -62, -44, -74);
  line(g, 30, -64, 52, -72);
  // the flat crown, in three layers of leaf
  for (let layer = 0; layer < 3; layer++) {
    g.fillStyle = c[layer];
    for (let i = 0; i < 13; i++) {
      const x = -74 + (i / 12) * 148 + (rnd(i, 81 + layer) - 0.5) * 16;
      const y = -78 - layer * 7 - Math.sin((i / 12) * Math.PI) * 14 + (rnd(i, 84 + layer) - 0.5) * 6;
      ell(g, x * (1 - layer * 0.12), y, 21 - layer * 4, 12 - layer * 2.5);
    }
  }
}

function pBushTop(g, c) {
  // a round bush seen from above: leaf clumps dark to light towards the sun, and flowers
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 26 - layer * 6; i++) {
      const a = rnd(i, 91 + layer) * TAU;
      const d = Math.sqrt(rnd(i, 94 + layer)) * (88 - layer * 20);
      g.fillStyle = c[layer];
      ell(g, Math.cos(a) * d - layer * 7, Math.sin(a) * d - layer * 7, 24 - layer * 4, 20 - layer * 4, a);
    }
  }
  g.fillStyle = 'rgba(0,0,0,.14)';
  for (let i = 0; i < 9; i++) ell(g, (rnd(i, 97) - 0.5) * 120 + 14, (rnd(i, 98) - 0.5) * 120 + 16, 9, 6, i);
  for (let i = 0; i < 16; i++) {
    const a = rnd(i, 101) * TAU;
    const d = Math.sqrt(rnd(i, 102)) * 78;
    const x = Math.cos(a) * d;
    const y = Math.sin(a) * d;
    g.fillStyle = i % 3 ? '#ffffff' : '#ff9ec4';
    for (let k = 0; k < 5; k++) ell(g, x + Math.cos((k / 5) * TAU) * 4, y + Math.sin((k / 5) * TAU) * 4, 3.2, 3.2);
    g.fillStyle = '#ffd94a';
    ell(g, x, y, 2.2, 2.2);
  }
}

function pPine(g, v, c) {
  const h = v ? 150 : 104;
  const wd = v ? 62 : 46;
  g.fillStyle = '#6b4a2a';
  g.fillRect(-5, -16, 10, 18);
  const tiers = v ? 5 : 4;
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers;
    const y0 = -12 - u * (h - 22);
    const w0 = wd * (1 - u * 0.72);
    const hh = (h - 12) / tiers + 14;
    const gr = g.createLinearGradient(-w0, 0, w0, 0);
    gr.addColorStop(0, c[2]);
    gr.addColorStop(0.5, c[1]);
    gr.addColorStop(1, c[0]);
    g.fillStyle = gr;
    poly(g, [[-w0, y0], [-w0 * 0.55, y0 - 4], [-w0 * 0.3, y0 + 3], [0, y0 - 3], [w0 * 0.35, y0 + 3], [w0 * 0.6, y0 - 4], [w0, y0], [0, y0 - hh]]);
    g.fill();
    // snow lying on the branches
    g.fillStyle = '#ffffff';
    soft(g, [[-w0 * 0.92, y0 - 2], [-w0 * 0.5, y0 - 12], [-w0 * 0.2, y0 - hh * 0.5], [0, y0 - hh * 0.78], [w0 * 0.14, y0 - hh * 0.5], [-w0 * 0.1, y0 - 9], [-w0 * 0.5, y0 - 3]]);
    g.fill();
    g.fillStyle = 'rgba(190,215,235,.8)';
    ell(g, w0 * 0.42, y0 - 9, w0 * 0.26, 3.4, -0.3);
  }
  heap(g, 0, 5, MAP.snow.base);
}

// ---- the desert camp

/** A Bedouin tent (bayt shaʿar): black goat hair, a white and a red woven band, open to the front. */
function pTent(g, lit) {
  shadow(g, 14, 2, 150, 16);
  // ropes and pegs
  g.strokeStyle = '#c9b48a';
  g.lineWidth = 1.6;
  for (const [x0, y0, x1] of [[-118, -62, -188], [118, -62, 188], [-60, -92, -150], [60, -92, 150]]) {
    line(g, x0, y0, x1, -2);
    g.fillStyle = '#6b4a2a';
    g.fillRect(x1 - 2, -8, 4, 9);
  }
  // inside
  const inner = g.createLinearGradient(0, -34, 0, 0);
  inner.addColorStop(0, lit ? '#ffb347' : '#150f0d');
  inner.addColorStop(1, lit ? '#b9541a' : '#33241c');
  g.fillStyle = inner;
  poly(g, [[-122, -32], [122, -32], [130, 0], [-130, 0]]);
  g.fill();
  // cushions and a rug edge inside
  for (const [x, colour] of [[-84, '#b3261e'], [-46, '#d9792b'], [52, '#b3261e'], [88, '#7a1f4a']]) {
    g.fillStyle = colour;
    g.beginPath();
    g.roundRect(x - 15, -15, 30, 13, 5);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)';
    g.fillRect(x - 11, -12, 22, 2);
  }
  // the side walls
  g.fillStyle = '#2a211e';
  poly(g, [[-140, -30], [-118, -34], [-126, 0], [-148, 0]]);
  g.fill();
  poly(g, [[140, -30], [118, -34], [126, 0], [148, 0]]);
  g.fill();
  // the roof, with its woven bands
  const roof = [[-144, -28], [-118, -62], [-60, -92], [0, -82], [60, -92], [118, -62], [144, -28]];
  const top = g.createLinearGradient(0, -92, 0, -28);
  top.addColorStop(0, '#4a3c36');
  top.addColorStop(1, '#221a17');
  g.fillStyle = top;
  poly(g, roof);
  g.fill();
  g.save();
  poly(g, roof);
  g.clip();
  g.strokeStyle = '#efe6d2';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-150, -41);
  g.quadraticCurveTo(0, -47, 150, -41);
  g.stroke();
  g.strokeStyle = '#b3261e';
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-150, -50);
  g.quadraticCurveTo(0, -57, 150, -50);
  g.stroke();
  // (the weave: a row of small triangles)
  g.fillStyle = '#efe6d2';
  for (let x = -138; x < 140; x += 12) {
    const y = -50 - 6 * (1 - (x * x) / 22000);
    poly(g, [[x, y + 3], [x + 5, y - 3], [x + 10, y + 3]]);
    g.fill();
  }
  // folds of the cloth
  g.strokeStyle = 'rgba(0,0,0,.3)';
  g.lineWidth = 2;
  for (const [x0, x1] of [[-60, -84], [0, 0], [60, 84]]) line(g, x0, x0 ? -92 : -82, x1, -28);
  g.strokeStyle = 'rgba(255,255,255,.12)';
  for (const [x0, x1] of [[-60, -40], [60, 96]]) line(g, x0, -92, x1, -30);
  g.restore();
  // the poles
  g.strokeStyle = '#b08a56';
  g.lineWidth = 3;
  for (const x of [-60, 0, 60]) line(g, x, -30, x, 0);
}

/** A woven rug with the coffee things on it: a brass dallah and three small cups. */
function pRug(g) {
  g.fillStyle = 'rgba(0,0,0,.14)';
  poly(g, [[-58, -30], [66, -30], [78, 6], [-66, 6]]);
  g.fill();
  g.fillStyle = '#a3241c';
  poly(g, [[-60, -34], [60, -34], [70, 0], [-70, 0]]);
  g.fill();
  g.strokeStyle = '#efe6d2';
  g.lineWidth = 2;
  poly(g, [[-54, -30], [54, -30], [62, -4], [-62, -4]]);
  g.stroke();
  g.strokeStyle = '#1f1a17';
  g.lineWidth = 1.4;
  g.beginPath();
  for (let x = -50; x <= 46; x += 8) {
    g.moveTo(x, -8);
    g.lineTo(x + 4, -13);
    g.lineTo(x + 8, -8);
  }
  for (let x = -44; x <= 40; x += 8) {
    g.moveTo(x, -22);
    g.lineTo(x + 4, -27);
    g.lineTo(x + 8, -22);
  }
  g.stroke();
  // the fringe
  g.strokeStyle = '#efe6d2';
  for (let x = -68; x <= 68; x += 5) line(g, x, 0, x - 0.5, 4);
  // the dallah
  g.fillStyle = '#d9a52a';
  poly(g, [[-8, -12], [8, -12], [5, -22], [6, -30], [-6, -30], [-5, -22]]);
  g.fill();
  poly(g, [[5, -27], [19, -33], [17, -29], [6, -23]]);
  g.fill();
  poly(g, [[-4, -30], [4, -30], [0, -38]]);
  g.fill();
  g.strokeStyle = '#d9a52a';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(-9, -21, 6, 1.2, 5.1);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.5)';
  ell(g, -2, -18, 1.6, 4);
  g.fillStyle = '#ffffff';
  for (const x of [22, 31, 40]) {
    poly(g, [[x - 3, -16], [x + 3, -16], [x + 2, -11], [x - 2, -11]]);
    g.fill();
  }
}
function pFire(g) {
  shadow(g, 3, 1, 26, 8);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    g.fillStyle = i % 2 ? '#8f8a84' : '#6e6a65';
    ell(g, Math.cos(a) * 19, Math.sin(a) * 9 - 3, 6, 4.4);
    g.fillStyle = 'rgba(255,255,255,.25)';
    ell(g, Math.cos(a) * 19 - 1.5, Math.sin(a) * 9 - 5, 2.6, 1.4);
  }
  g.strokeStyle = '#5a3a1e';
  g.lineWidth = 5;
  line(g, -11, -1, 9, -8);
  line(g, 11, -1, -9, -8);
  g.fillStyle = '#ff8a2a';
  ell(g, 0, -5, 7, 3);
}
/** A camel at rest, legs folded, with a woven saddle cloth. */
function pCamel(g, flip) {
  g.scale(flip ? -1 : 1, 1);
  shadow(g, 6, 2, 52, 10);
  const body = '#c9a36a';
  const dark = '#a37f4b';
  // folded legs
  g.fillStyle = dark;
  ell(g, -28, -5, 17, 7);
  ell(g, 20, -5, 16, 7);
  // body and hump
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(-46, -12);
  g.bezierCurveTo(-48, -40, -24, -44, -14, -44);
  g.bezierCurveTo(-8, -66, 12, -64, 14, -44);
  g.bezierCurveTo(34, -44, 42, -30, 40, -10);
  g.bezierCurveTo(20, -2, -30, -2, -46, -12);
  g.fill();
  // neck and head
  g.strokeStyle = body;
  g.lineWidth = 11;
  g.beginPath();
  g.moveTo(34, -30);
  g.quadraticCurveTo(52, -34, 52, -62);
  g.stroke();
  g.fillStyle = body;
  ell(g, 59, -66, 13, 7, 0.25);
  g.fillStyle = dark;
  ell(g, 48, -72, 2.6, 5, -0.4);
  g.fillStyle = '#2a1a10';
  ell(g, 58, -68, 1.5, 1.5);
  ell(g, 70, -63, 1, 1);
  g.strokeStyle = dark;
  g.lineWidth = 1.2;
  line(g, 64, -62, 71, -61);
  // light along the back
  g.fillStyle = 'rgba(255,255,255,.22)';
  ell(g, -4, -52, 12, 5);
  // the saddle cloth and its tassels
  g.fillStyle = '#a3241c';
  poly(g, [[-22, -46], [22, -46], [26, -22], [-26, -22]]);
  g.fill();
  g.strokeStyle = '#efe6d2';
  g.lineWidth = 1.5;
  line(g, -24, -28, 24, -28);
  line(g, -22, -40, 22, -40);
  g.strokeStyle = '#d9a52a';
  for (let x = -24; x <= 24; x += 6) line(g, x, -22, x, -17);
  // tail
  g.strokeStyle = dark;
  g.lineWidth = 2.5;
  line(g, -45, -20, -52, -8);
}
function pWell(g) {
  shadow(g, 8, 4, 44, 12);
  // the stone ring
  g.fillStyle = '#9d9080';
  g.beginPath();
  g.ellipse(0, -8, 34, 13, 0, 0, Math.PI);
  g.lineTo(-34, -26);
  g.ellipse(0, -26, 34, 13, 0, Math.PI, 0, true);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.25)';
  g.lineWidth = 1.2;
  for (let i = -3; i <= 3; i++) line(g, i * 10, -14 + Math.abs(i) * -0.6, i * 10 + 3, -2 - Math.abs(i) * 1.4);
  g.beginPath();
  g.ellipse(0, -17, 34, 13, 0, 0.1, Math.PI - 0.1);
  g.stroke();
  g.fillStyle = '#c4b8a6';
  ell(g, 0, -26, 34, 13);
  g.fillStyle = '#1d2f3f';
  ell(g, 0, -26, 25, 8.5);
  g.fillStyle = 'rgba(120,200,255,.5)';
  ell(g, -6, -24, 9, 2.4);
  // the frame, the roller, the rope and the bucket
  g.strokeStyle = '#7a5630';
  g.lineWidth = 6;
  line(g, -36, -20, -36, -84);
  line(g, 36, -20, 36, -84);
  g.strokeStyle = '#a67a48';
  g.lineWidth = 8;
  line(g, -42, -84, 42, -84);
  g.strokeStyle = '#e6d6a8';
  g.lineWidth = 2;
  for (let x = -12; x <= 12; x += 4) line(g, x, -88, x, -80);
  line(g, 14, -84, 14, -46);
  g.fillStyle = '#7a5630';
  poly(g, [[7, -46], [21, -46], [19, -32], [9, -32]]);
  g.fill();
  g.strokeStyle = '#4a3320';
  g.lineWidth = 1.5;
  line(g, 8, -41, 20, -41);
}
function pTracks(g, colour) {
  // the marks a sidewinder leaves: a row of slanting J's
  g.strokeStyle = colour;
  g.lineWidth = 3.4;
  for (let i = 0; i < 6; i++) {
    const x = -70 + i * 26;
    const y = 18 - i * 8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 14, y - 16, x + 30, y - 22);
    g.quadraticCurveTo(x + 36, y - 23, x + 34, y - 17);
    g.stroke();
  }
}

// ---- the beach

function pShell(g, v) {
  if (v === 0) {
    // a scallop
    g.fillStyle = 'rgba(0,0,0,.14)';
    ell(g, 2, 3, 13, 5);
    const gr = g.createRadialGradient(0, 2, 2, 0, -4, 16);
    gr.addColorStop(0, '#ffd0c0');
    gr.addColorStop(1, '#fff4e8');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(-4, 4);
    g.lineTo(4, 4);
    g.lineTo(14, -6);
    g.arc(0, -4, 14, -0.15, Math.PI + 0.15, true);
    g.closePath();
    g.fill();
    g.strokeStyle = '#d99a84';
    g.lineWidth = 1.1;
    for (let i = -3; i <= 3; i++) line(g, i * 0.8, 3, Math.sin(i * 0.36) * 14, -4 - Math.cos(i * 0.36) * 13);
    g.stroke();
  } else {
    // a spiral shell
    g.fillStyle = 'rgba(0,0,0,.14)';
    ell(g, 3, 3, 14, 5);
    g.fillStyle = '#f3d9b8';
    poly(g, [[-15, 0], [-2, -11], [12, -5], [15, 2], [0, 5]]);
    g.fill();
    g.strokeStyle = '#b98660';
    g.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) line(g, -10 + i * 6, -3 - i * 1.2, -8 + i * 6, 3);
    g.fillStyle = '#ffb7a0';
    ell(g, 9, 0, 4.5, 3);
  }
}
function pStarfish(g) {
  g.fillStyle = 'rgba(0,0,0,.14)';
  ell(g, 3, 4, 17, 8);
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const d = i % 2 ? 6.5 : 18;
    pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.85]);
  }
  g.fillStyle = '#f2824a';
  soft(g, pts);
  g.fill();
  g.fillStyle = '#ffc49a';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    for (const d of [4, 9, 13]) ell(g, Math.cos(a) * d, Math.sin(a) * d * 0.85, 1.4, 1.4);
  }
}
function pSeaweed(g) {
  for (let i = 0; i < 7; i++) {
    g.strokeStyle = i % 2 ? '#4f8a3a' : '#2f6a3a';
    g.lineWidth = 3;
    const x = (rnd(i, 111) - 0.5) * 50;
    g.beginPath();
    g.moveTo(x, 6);
    g.bezierCurveTo(x + 10, -2, x - 10, -8, x + (rnd(i, 112) - 0.5) * 14, -16);
    g.stroke();
  }
}
function pDriftwood(g) {
  shadow(g, 4, 5, 44, 7);
  g.strokeStyle = '#a58a68';
  g.lineWidth = 12;
  line(g, -38, 2, 36, -6);
  g.lineWidth = 6;
  line(g, 4, -3, 22, -20);
  g.strokeStyle = 'rgba(255,255,255,.3)';
  g.lineWidth = 2.5;
  line(g, -34, -1, 30, -9);
  g.strokeStyle = 'rgba(0,0,0,.25)';
  g.lineWidth = 1.2;
  line(g, -20, 3, 10, 0);
  g.fillStyle = '#c9b08a';
  ell(g, 40, -6, 4, 6);
}
function pCastle(g) {
  shadow(g, 10, 6, 70, 16);
  const sand = '#e9cf8f';
  const dark = '#c9a960';
  const lightC = '#f8e7b5';
  // the moat
  g.strokeStyle = 'rgba(120,200,225,.75)';
  g.lineWidth = 7;
  g.beginPath();
  g.ellipse(0, -2, 66, 20, 0, 0, TAU);
  g.stroke();
  const tower = (x, wd, h) => {
    const gr = g.createLinearGradient(x - wd, 0, x + wd, 0);
    gr.addColorStop(0, lightC);
    gr.addColorStop(0.6, sand);
    gr.addColorStop(1, dark);
    g.fillStyle = gr;
    g.fillRect(x - wd, -h, wd * 2, h - 4);
    // battlements
    for (let i = 0; i < 3; i++) g.fillRect(x - wd + i * wd * 0.8, -h - 6, wd * 0.45, 7);
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(x - 2.5, -h + 10, 5, 9);
  };
  tower(-36, 13, 44);
  tower(36, 13, 44);
  // the wall and its gate
  const gr = g.createLinearGradient(-30, 0, 30, 0);
  gr.addColorStop(0, lightC);
  gr.addColorStop(1, dark);
  g.fillStyle = gr;
  g.fillRect(-26, -30, 52, 26);
  for (let i = 0; i < 5; i++) g.fillRect(-26 + i * 11.6, -35, 6, 6);
  g.fillStyle = '#7a5f30';
  g.beginPath();
  g.moveTo(-7, -4);
  g.lineTo(-7, -14);
  g.arc(0, -14, 7, Math.PI, 0);
  g.lineTo(7, -4);
  g.fill();
  tower(0, 15, 62);
  // the flag
  g.strokeStyle = '#7a5630';
  g.lineWidth = 2;
  line(g, 0, -68, 0, -92);
  g.fillStyle = '#e53935';
  poly(g, [[0, -92], [20, -86], [0, -80]]);
  g.fill();
}
function pTowel(g) {
  g.fillStyle = 'rgba(0,0,0,.12)';
  poly(g, [[-40, -18], [48, -22], [56, 12], [-34, 18]]);
  g.fill();
  const cols = ['#2e9bd6', '#ffffff', '#2e9bd6', '#ffffff', '#2e9bd6'];
  for (let i = 0; i < 5; i++) {
    g.fillStyle = cols[i];
    poly(g, [[-44 + i * 18, -22 - i * 0.8], [-26 + i * 18, -22.8 - i * 0.8], [-18 + i * 18, 13 - i * 1.2], [-36 + i * 18, 14.2 - i * 1.2]]);
    g.fill();
  }
  // a ball, a bucket and a spade
  shadow(g, 62, 6, 13, 4);
  const ball = ['#e53935', '#ffffff', '#fbc02d', '#ffffff', '#1e88e5', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = ball[i];
    g.beginPath();
    g.moveTo(60, -6);
    g.arc(60, -6, 12, (i / 6) * TAU, ((i + 1) / 6) * TAU);
    g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,.55)';
  ell(g, 56, -11, 4, 2.4, -0.5);
  g.fillStyle = '#1e88e5';
  poly(g, [[-66, -16], [-48, -16], [-51, 2], [-63, 2]]);
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(-57, -16, 9, Math.PI, 0);
  g.stroke();
  g.strokeStyle = '#e53935';
  g.lineWidth = 3;
  line(g, -74, 6, -82, -10);
  g.fillStyle = '#e53935';
  ell(g, -72, 9, 4, 5.5, -0.4);
}
function pUmbrella(g) {
  // seen from a little above: a striped dome on its pole
  g.strokeStyle = '#d9d2c4';
  g.lineWidth = 4;
  line(g, 0, 0, 0, -58);
  const cols = ['#e53935', '#ffffff'];
  for (let i = 0; i < 8; i++) {
    g.fillStyle = cols[i % 2];
    g.beginPath();
    g.moveTo(0, -84);
    g.lineTo(Math.cos((i / 8) * Math.PI + Math.PI) * 64, -56 + Math.sin((i / 8) * Math.PI) * 8);
    g.quadraticCurveTo(Math.cos(((i + 0.5) / 8) * Math.PI + Math.PI) * 66, -50 + Math.sin(((i + 0.5) / 8) * Math.PI) * 10, Math.cos(((i + 1) / 8) * Math.PI + Math.PI) * 64, -56 + Math.sin(((i + 1) / 8) * Math.PI) * 8);
    g.closePath();
    g.fill();
  }
  g.fillStyle = 'rgba(0,0,0,.12)';
  g.beginPath();
  g.moveTo(0, -84);
  g.lineTo(64, -56);
  g.quadraticCurveTo(30, -44, 0, -46);
  g.closePath();
  g.fill();
  g.fillStyle = '#fbc02d';
  ell(g, 0, -85, 3.5, 3.5);
  heap(g, 0, 2.5, MAP.beach.base);
}
function pBoat(g) {
  shadow(g, 10, 6, 78, 13);
  // a small wooden fishing boat pulled up on the sand
  g.fillStyle = '#7a4f2a';
  g.beginPath();
  g.moveTo(-76, -22);
  g.quadraticCurveTo(-60, 4, -30, 4);
  g.lineTo(44, 4);
  g.quadraticCurveTo(74, 2, 84, -30);
  g.quadraticCurveTo(40, -20, -76, -22);
  g.fill();
  g.fillStyle = '#f3ead6';
  g.beginPath();
  g.moveTo(-76, -22);
  g.quadraticCurveTo(-72, -14, -66, -9);
  g.quadraticCurveTo(20, -8, 78, -17);
  g.quadraticCurveTo(82, -24, 84, -30);
  g.quadraticCurveTo(40, -20, -76, -22);
  g.fill();
  g.fillStyle = '#2e7fb8';
  g.beginPath();
  g.moveTo(-70, -14);
  g.quadraticCurveTo(20, -10, 80, -22);
  g.lineTo(79, -18);
  g.quadraticCurveTo(20, -6, -67, -10);
  g.fill();
  g.strokeStyle = 'rgba(0,0,0,.22)';
  g.lineWidth = 1.2;
  for (const y of [-4, 0]) {
    g.beginPath();
    g.moveTo(-60, y - 2);
    g.quadraticCurveTo(10, y + 2, 72, y - 8);
    g.stroke();
  }
  // the inside, a bench, the oars
  g.fillStyle = '#4f3219';
  g.beginPath();
  g.moveTo(-66, -24);
  g.quadraticCurveTo(10, -34, 78, -31);
  g.quadraticCurveTo(30, -22, -66, -24);
  g.fill();
  g.strokeStyle = '#c9a060';
  g.lineWidth = 3;
  line(g, -40, -30, 60, -48);
  g.fillStyle = '#c9a060';
  ell(g, 64, -49, 8, 3.2, -0.2);
}
function pChest(g) {
  shadow(g, 4, 3, 30, 8);
  const wood = g.createLinearGradient(0, -30, 0, 0);
  wood.addColorStop(0, '#a06a34');
  wood.addColorStop(1, '#6b4320');
  g.fillStyle = wood;
  g.fillRect(-24, -20, 48, 20);
  // the lid, a little open: gold shines inside
  g.fillStyle = '#ffe27a';
  poly(g, [[-22, -20], [22, -20], [20, -27], [-20, -27]]);
  g.fill();
  g.fillStyle = '#8a5a2a';
  g.beginPath();
  g.moveTo(-25, -26);
  g.quadraticCurveTo(0, -48, 25, -26);
  g.lineTo(25, -29);
  g.quadraticCurveTo(0, -52, -25, -29);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(-25, -27);
  g.quadraticCurveTo(0, -49, 25, -27);
  g.quadraticCurveTo(0, -36, -25, -27);
  g.fill();
  g.fillStyle = '#f2c230';
  for (const x of [-24, -3, 18]) g.fillRect(x, -20, 6, 20);
  g.fillRect(-24, -21, 48, 3);
  g.fillStyle = '#8a5a0c';
  ell(g, 0, -10, 4, 5);
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.fillRect(-21, -18, 2, 15);
}

// ---- the snow island

function pMound(g) {
  const gr = g.createLinearGradient(-30, -24, 26, 6);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(1, '#cfe0ef');
  g.fillStyle = 'rgba(120,160,200,.25)';
  ell(g, 6, 2, 40, 9);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-40, 0);
  g.bezierCurveTo(-34, -30, 20, -34, 40, 0);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)';
  ell(g, -12, -16, 12, 4, -0.3);
}
function pShards(g) {
  g.fillStyle = 'rgba(120,160,200,.25)';
  ell(g, 5, 2, 30, 7);
  for (const [x, wd, h, lean] of [[-16, 9, 34, -6], [0, 12, 54, 3], [16, 9, 30, 8], [7, 7, 22, 12]]) {
    const gr = g.createLinearGradient(x - wd, 0, x + wd, 0);
    gr.addColorStop(0, '#e9fbff');
    gr.addColorStop(0.5, '#a8dcf5');
    gr.addColorStop(1, '#6fb4dc');
    g.fillStyle = gr;
    poly(g, [[x - wd, 0], [x + wd, 0], [x + wd * 0.7 + lean, -h * 0.7], [x + lean, -h], [x - wd * 0.7 + lean, -h * 0.66]]);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 1.3;
    line(g, x - wd * 0.2, -2, x + lean, -h);
  }
}
/** A clay jar standing on the ground (v = 1: the taller one, with two ears). */
function pJar(g, v, ground) {
  const h = v ? 30 : 24;
  const belly = v ? 10.5 : 12.5;
  const side = (k) => [[5 * k, 0], [belly * k, -h * 0.34], [belly * 0.92 * k, -h * 0.62], [4.6 * k, -h * 0.86], [6.4 * k, -h]];
  const L = side(-1);
  const Rt = side(1);
  const shape = () => {
    g.beginPath();
    g.moveTo(L[0][0], 0);
    g.quadraticCurveTo(L[1][0] - 2, L[1][1] + 4, L[1][0], L[1][1]);
    g.quadraticCurveTo(L[2][0] - 1, L[2][1] - 3, L[3][0], L[3][1]);
    g.lineTo(L[4][0], L[4][1]);
    g.lineTo(Rt[4][0], Rt[4][1]);
    g.lineTo(Rt[3][0], Rt[3][1]);
    g.quadraticCurveTo(Rt[2][0] + 1, Rt[2][1] - 3, Rt[1][0], Rt[1][1]);
    g.quadraticCurveTo(Rt[1][0] + 2, Rt[1][1] + 4, Rt[0][0], 0);
    g.closePath();
  };
  if (v) {
    // the ears
    g.strokeStyle = '#8f4f25';
    g.lineWidth = 2.6;
    for (const k of [-1, 1]) {
      g.beginPath();
      g.moveTo(5 * k, -h * 0.84);
      g.quadraticCurveTo(13 * k, -h * 0.86, 9.6 * k, -h * 0.58);
      g.stroke();
    }
  }
  const gr = g.createLinearGradient(-belly, 0, belly, 0);
  gr.addColorStop(0, '#e2a468');
  gr.addColorStop(0.45, '#c9793f');
  gr.addColorStop(1, '#8f4f25');
  g.fillStyle = gr;
  shape();
  g.fill();
  g.save();
  shape();
  g.clip();
  // two painted bands round the belly
  g.strokeStyle = 'rgba(96,46,18,.75)';
  g.lineWidth = 1.6;
  for (const y of [-h * 0.3, -h * 0.5]) {
    g.beginPath();
    g.ellipse(0, y, belly + 2, 2.6, 0, 0, Math.PI);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = '#6b3a1b';
  g.lineWidth = 1.2;
  shape();
  g.stroke();
  // the mouth: a dark oval
  g.fillStyle = '#4a2610';
  ell(g, 0, -h, 6.2, 1.9);
  // (it stands a little INTO the ground, its shadow thrown from under its foot)
  heap(g, 0, 5.2, ground);
}
/** What is left of a jar: its foot and its pieces, flat on the ground. */
function pJarBroken(g) {
  g.fillStyle = 'rgba(0,0,0,.15)';
  ell(g, 2, 1, 22, 6);
  const piece = (x, y, pts, colour) => {
    g.fillStyle = colour;
    poly(g, pts.map(([a, b]) => [x + a, y + b]));
    g.fill();
    g.strokeStyle = '#6b3a1b';
    g.lineWidth = 0.9;
    g.stroke();
  };
  // the foot still stands: a low broken ring
  piece(0, 0, [[-6, 0], [-8, -6], [-4, -4], [-1, -8], [3, -4], [7, -7], [6, 0]], '#b9683a');
  g.fillStyle = '#4a2610';
  ell(g, 0, -2.4, 4.6, 1.5);
  piece(-15, 1, [[-5, 0], [-2, -4], [4, -3], [5, 1]], '#d18a50');
  piece(14, 2, [[-4, 0], [-1, -4], [5, -2], [3, 2]], '#c9793f');
  piece(8, -7, [[-3, 0], [0, -3], [4, 0]], '#e2a468');
  piece(-9, -8, [[-3, 1], [1, -3], [3, 1]], '#a85c30');
  piece(20, -4, [[-2, 0], [1, -2], [3, 1]], '#d18a50');
}
/** A sand tower turned out of a bucket, a small flag on it (v = 1: a little taller). */
function pTower(g, v, ground) {
  const h = v ? 27 : 22;
  const gr = g.createLinearGradient(-14, 0, 14, 0);
  gr.addColorStop(0, '#f3dba2');
  gr.addColorStop(0.5, '#e3c283');
  gr.addColorStop(1, '#c19f62');
  g.fillStyle = gr;
  g.strokeStyle = '#9c7d47';
  g.lineWidth = 1.1;
  poly(g, [[-14, 0], [-10, -h], [10, -h], [14, 0]]);
  g.fill();
  g.stroke();
  // the bucket's rings, pressed into the sand
  g.strokeStyle = 'rgba(140,108,58,.6)';
  line(g, -12.6, -h * 0.34, 12.6, -h * 0.34);
  line(g, -11.4, -h * 0.68, 11.4, -h * 0.68);
  // teeth along the top
  g.fillStyle = '#ecd092';
  g.strokeStyle = '#9c7d47';
  for (const x of [-9, -2.5, 4]) {
    g.beginPath();
    g.rect(x, -h - 5, 5, 5);
    g.fill();
    g.stroke();
  }
  // a twig with a scrap of cloth
  g.strokeStyle = '#7a5a34';
  g.lineWidth = 1.5;
  line(g, 0, -h, 0, -h - 17);
  g.fillStyle = '#e5533d';
  poly(g, [[0, -h - 17], [11, -h - 13.5], [0, -h - 10]]);
  g.fill();
  heap(g, 0, 13, ground);
}
/** A sand tower knocked flat: a low heap, the twig lying on it. */
function pTowerBroken(g) {
  g.fillStyle = 'rgba(0,0,0,.13)';
  ell(g, 3, 1.5, 25, 6.5);
  g.fillStyle = '#e3c283';
  g.beginPath();
  g.moveTo(-22, 1);
  g.quadraticCurveTo(-12, -9, -2, -6);
  g.quadraticCurveTo(6, -11, 13, -5);
  g.quadraticCurveTo(20, -4, 23, 1);
  g.closePath();
  g.fill();
  g.fillStyle = '#f3dba2';
  ell(g, -8, -4, 7, 2.4);
  ell(g, 9, -4.5, 5, 1.8);
  g.strokeStyle = '#7a5a34';
  g.lineWidth = 1.5;
  line(g, -6, -3, 12, -9);
  g.fillStyle = '#e5533d';
  poly(g, [[12, -9], [18, -3], [8, -5]]);
  g.fill();
}
/** A snowman knocked down: a heap of snow, its bucket, its scarf and its nose lying about. */
function pSnowHeap(g) {
  g.fillStyle = 'rgba(110,150,190,.3)';
  ell(g, 4, 2, 34, 8);
  const lump = (x, y, r) => {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(1, '#cddfee');
    g.fillStyle = gr;
    ell(g, x, y, r, r * 0.62);
  };
  lump(-12, -5, 15);
  lump(9, -4, 13);
  lump(-1, -9, 11);
  g.fillStyle = '#e53935';
  poly(g, [[-20, -1], [-6, -4], [-4, 0], [-18, 3]]);
  g.fill();
  g.fillStyle = '#2e6fb8';
  poly(g, [[18, -1], [30, -5], [33, 3], [22, 5]]);
  g.fill();
  g.fillStyle = '#f08a2a';
  poly(g, [[2, -12], [14, -14], [3, -9]]);
  g.fill();
  g.fillStyle = '#1f1f1f';
  ell(g, -8, -10, 1.8, 1.8);
  ell(g, 6, 1, 1.8, 1.8);
}
function pSnowman(g) {
  shadow(g, 8, 2, 30, 8);
  const ball = (y, r) => {
    const gr = g.createRadialGradient(-r * 0.35, y - r * 0.35, r * 0.1, 0, y, r);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(1, '#cddfee');
    g.fillStyle = gr;
    ell(g, 0, y, r, r);
  };
  ball(-22, 24);
  ball(-56, 17);
  // (it sits a little INTO the snow: a low drift against its foot)
  g.fillStyle = MAP.snow.base;
  ell(g, -1, 2.5, 21, 4.6);
  g.fillStyle = 'rgba(160,190,215,.35)';
  ell(g, 2, 4.6, 19, 2.2);
  // arms
  g.strokeStyle = '#6b4a2a';
  g.lineWidth = 2.5;
  line(g, -18, -40, -40, -56);
  line(g, -40, -56, -46, -50);
  line(g, 18, -40, 40, -58);
  line(g, 40, -58, 46, -52);
  // scarf
  g.fillStyle = '#e53935';
  g.beginPath();
  g.roundRect(-16, -46, 32, 8, 4);
  g.fill();
  poly(g, [[6, -40], [16, -40], [18, -20], [9, -22]]);
  g.fill();
  // face and buttons
  g.fillStyle = '#1f1f1f';
  ell(g, -6, -60, 2, 2);
  ell(g, 6, -60, 2, 2);
  for (const y of [-30, -20, -10]) ell(g, 0, y, 2.2, 2.2);
  g.fillStyle = '#f08a2a';
  poly(g, [[0, -57], [17, -53], [0, -51]]);
  g.fill();
  // a bucket for a hat
  g.fillStyle = '#2e6fb8';
  poly(g, [[-12, -70], [12, -70], [9, -88], [-9, -88]]);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.3)';
  g.fillRect(-9, -86, 4, 15);
}
function pIgloo(g) {
  g.fillStyle = 'rgba(120,160,200,.3)';
  ell(g, 10, 3, 82, 15);
  const gr = g.createRadialGradient(-26, -64, 8, 0, -20, 96);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(1, '#bcd6ea');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-74, 0);
  g.bezierCurveTo(-76, -96, 76, -96, 74, 0);
  g.closePath();
  g.fill();
  // the blocks of ice
  g.strokeStyle = 'rgba(110,160,200,.6)';
  g.lineWidth = 1.5;
  for (let row = 1; row <= 4; row++) {
    const y = -row * 15;
    const half = 74 * Math.sqrt(Math.max(0, 1 - (row * 15) ** 2 / 73 ** 2));
    g.beginPath();
    g.moveTo(-half, y);
    g.quadraticCurveTo(0, y + 5, half, y);
    g.stroke();
    for (let x = -half + (row % 2 ? 12 : 24); x < half - 6; x += 24) line(g, x, y + 2, x, y + 15);
  }
  // the door: a short tunnel, warm inside
  g.fillStyle = '#d6e6f2';
  g.beginPath();
  g.moveTo(-24, 6);
  g.lineTo(-24, -20);
  g.arc(0, -20, 24, Math.PI, 0);
  g.lineTo(24, 6);
  g.closePath();
  g.fill();
  const warm = g.createRadialGradient(0, -8, 2, 0, -10, 22);
  warm.addColorStop(0, '#ffe08a');
  warm.addColorStop(1, '#c8641e');
  g.fillStyle = warm;
  g.beginPath();
  g.moveTo(-15, 6);
  g.lineTo(-15, -18);
  g.arc(0, -18, 15, Math.PI, 0);
  g.lineTo(15, 6);
  g.closePath();
  g.fill();
}
function pHole(g) {
  // a fishing hole in the ice, with a rod and a little stool
  g.fillStyle = '#eaf6fd';
  ell(g, 0, 0, 30, 13);
  g.fillStyle = '#1f4c6e';
  ell(g, 0, 0, 23, 9);
  g.fillStyle = 'rgba(150,215,255,.5)';
  ell(g, -6, -2, 9, 2.6);
  g.fillStyle = '#7a5630';
  g.fillRect(34, -16, 18, 4);
  g.fillRect(36, -12, 3, 12);
  g.fillRect(47, -12, 3, 12);
  g.strokeStyle = '#5a3a1e';
  g.lineWidth = 2.2;
  line(g, 42, -18, 8, -48);
  g.strokeStyle = 'rgba(255,255,255,.8)';
  g.lineWidth = 1;
  line(g, 8, -48, 2, -2);
  g.fillStyle = '#e53935';
  ell(g, 2, -2, 2.4, 2.4);
}

// ---- the night

function pLantern(g) {
  shadow(g, 4, 1, 12, 4);
  g.strokeStyle = '#4a3a2e';
  g.lineWidth = 4;
  line(g, 0, 0, 0, -56);
  line(g, 0, -56, 15, -56);
  g.strokeStyle = '#2b211b';
  g.lineWidth = 1.5;
  line(g, 15, -56, 15, -50);
  g.fillStyle = '#2b211b';
  poly(g, [[9, -50], [21, -50], [19, -46], [11, -46]]);
  g.fill();
  const gr = g.createRadialGradient(15, -39, 1, 15, -39, 9);
  gr.addColorStop(0, '#fff6c8');
  gr.addColorStop(1, '#ffb030');
  g.fillStyle = gr;
  g.fillRect(10, -46, 10, 13);
  g.fillStyle = '#2b211b';
  g.fillRect(9, -33, 12, 3);
  heap(g, 0, 2.5, MAP.night.base);
}
function pGlowFlower(g) {
  for (let i = 0; i < 5; i++) {
    const x = (rnd(i, 121) - 0.5) * 40;
    const h = 14 + rnd(i, 122) * 16;
    g.strokeStyle = '#3f7f86';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(x, 0);
    g.quadraticCurveTo(x + 5, -h * 0.6, x + 2, -h);
    g.stroke();
    const gr = g.createRadialGradient(x + 2, -h, 0, x + 2, -h, 12);
    gr.addColorStop(0, 'rgba(160,240,255,.95)');
    gr.addColorStop(0.35, 'rgba(90,200,255,.5)');
    gr.addColorStop(1, 'rgba(90,200,255,0)');
    g.fillStyle = gr;
    ell(g, x + 2, -h, 12, 12);
    g.fillStyle = '#e8fdff';
    for (let k = 0; k < 5; k++) ell(g, x + 2 + Math.cos((k / 5) * TAU) * 2.6, -h + Math.sin((k / 5) * TAU) * 2.6, 1.8, 1.8);
  }
}

// ---------------------------------------------------------------- the far ground and its grain

const TEX = new Map();
function texture(id) {
  let pat = TEX.get(id);
  if (pat) return pat;
  const m = MAP[id];
  const N = 320;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  // (everything is drawn nine times, shifted, so the picture repeats with no seam)
  const wrap = (fn) => {
    for (const ox of [-N, 0, N]) {
      for (const oy of [-N, 0, N]) {
        g.save();
        g.translate(ox, oy);
        fn();
        g.restore();
      }
    }
  };
  wrap(() => {
    for (let i = 0; i < 300; i++) {
      g.fillStyle = rnd(i, 4) > 0.5 ? hexA(m.deep, 0.22) : hexA(m.light, 0.5);
      ell(g, rnd(i, 1) * N, rnd(i, 2) * N, 0.6 + rnd(i, 3) * 1.3, 0.6 + rnd(i, 3) * 1.3);
    }
    if (id === 'desert' || id === 'night') {
      // ripples of blown sand: a dark line with a light one beside it
      for (let i = 0; i < 30; i++) {
        const x = rnd(i, 5) * N;
        const y = rnd(i, 6) * N;
        const len = 46 + rnd(i, 7) * 70;
        for (const [dy, colour] of [[0, hexA(m.deep, 0.3)], [-2.2, hexA(m.light, 0.42)]]) {
          g.strokeStyle = colour;
          g.lineWidth = 1.6;
          g.beginPath();
          for (let k = 0; k <= 8; k++) {
            const px = x + (k / 8) * len;
            const py = y + dy - (k / 8) * len * 0.22 + Math.sin(k * 1.1 + i) * 2.4;
            if (k) g.lineTo(px, py);
            else g.moveTo(px, py);
          }
          g.stroke();
        }
      }
    } else if (id === 'oasis') {
      for (let i = 0; i < 520; i++) {
        const x = rnd(i, 8) * N;
        const y = rnd(i, 9) * N;
        g.strokeStyle = rnd(i, 10) > 0.5 ? hexA(m.deep, 0.42) : hexA(m.light, 0.55);
        g.lineWidth = 1.3;
        line(g, x, y, x + (rnd(i, 11) - 0.5) * 4, y - 4 - rnd(i, 12) * 4);
      }
      for (let i = 0; i < 12; i++) {
        g.fillStyle = i % 2 ? '#ffffff' : '#fff2a0';
        ell(g, rnd(i, 13) * N, rnd(i, 14) * N, 1.6, 1.6);
      }
    } else if (id === 'beach') {
      for (let i = 0; i < 26; i++) {
        g.fillStyle = i % 3 ? 'rgba(255,255,255,.8)' : 'rgba(240,170,150,.7)';
        ell(g, rnd(i, 15) * N, rnd(i, 16) * N, 1.4, 1);
      }
    } else {
      for (let i = 0; i < 120; i++) {
        g.fillStyle = 'rgba(255,255,255,.95)';
        ell(g, rnd(i, 17) * N, rnd(i, 18) * N, 0.9, 0.9);
      }
      for (let i = 0; i < 26; i++) {
        g.fillStyle = hexA(m.shade, 0.5);
        ell(g, rnd(i, 19) * N, rnd(i, 20) * N, 7 + rnd(i, 24) * 8, 3 + rnd(i, 25) * 3, -0.3);
      }
    }
  });
  pat = g.createPattern(c, 'repeat');
  TEX.set(id, pat);
  return pat;
}

// the far ground covers the field and a margin round it, at a fifth of its size (it is soft on purpose)
// (Q = how much wider the field is than the one these pictures were first laid out for)
const Q = CFG.R / 1500;
const FAR = Math.round(CFG.R + 300);
const FAR_K = 0.2;
function farGround(w) {
  // (kept with the round's land, so two worlds on screen at once never fight over one picture)
  if (w.land._far) return w.land._far;
  const id = w.map;
  const m = MAP[id] || MAP.desert;
  const land = w.land;
  const c = document.createElement('canvas');
  c.width = c.height = FAR * 2 * FAR_K;
  const g = c.getContext('2d');
  g.setTransform(FAR_K, 0, 0, FAR_K, FAR * FAR_K, FAR * FAR_K);
  g.fillStyle = m.base;
  g.fillRect(-FAR, -FAR, FAR * 2, FAR * 2);
  const seed = id.charCodeAt(0) + id.charCodeAt(1);
  const glow = (x, y, r, colour, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hexA(colour, a));
    gr.addColorStop(1, hexA(colour, 0));
    g.fillStyle = gr;
    ell(g, x, y, r, r);
  };
  // light and shade in big soft patches
  for (let i = 0; i < Math.round(90 * Q * Q); i++) glow((rnd(i, seed) - 0.5) * 3300 * Q, (rnd(i, seed + 1) - 0.5) * 3300 * Q, 170 + rnd(i, seed + 2) * 330, rnd(i, seed + 3) > 0.5 ? m.light : m.shade, 0.5);
  if (id === 'desert' || id === 'night') {
    // long wavy ridges of sand, all combed by the same wind: a sunlit side, a sharp crest, a shaded side
    // (ridges, not crescents: nothing on a field may read as a symbol)
    for (const rd of ridgesOf(land)) {
      const { x, y, len, amp, wide, ph } = rd;
      const crest = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        crest.push([(u - 0.5) * len, Math.sin(u * TAU * 1.5 + ph) * amp, Math.sin(u * Math.PI)]);
      }
      g.save();
      g.translate(x, y);
      g.rotate(rd.rot);
      const side = (dir, colour, a) => {
        const gr = g.createLinearGradient(0, 0, 0, dir * wide);
        gr.addColorStop(0, hexA(colour, a));
        gr.addColorStop(1, hexA(colour, 0));
        g.fillStyle = gr;
        g.beginPath();
        for (const c of crest) g.lineTo(c[0], c[1]);
        for (let k = crest.length - 1; k >= 0; k--) g.lineTo(crest[k][0], crest[k][1] + dir * wide * crest[k][2]);
        g.closePath();
        g.fill();
      };
      side(-1, m.light, 0.8);
      side(1, m.deep, 0.62);
      g.strokeStyle = hexA(m.light, 0.95);
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      for (const c of crest) g.lineTo(c[0], c[1]);
      g.stroke();
      g.restore();
    }
  } else if (id === 'oasis') {
    // darker under the groves, and the pale banks of the river
    for (const p of groves(land)) glow(p.x, p.y, 260, m.deep, 0.55);
    if (land.river) {
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const [more, colour] of [[46, hexA('#d9cf96', 0.65)], [20, '#e8dba6']]) {
        g.strokeStyle = colour;
        g.lineWidth = (land.river.half + more) * 2;
        g.beginPath();
        for (let k = -1.25; k <= 1.251; k += 0.05) {
          const p = riverPoint(land, k);
          g.lineTo(p.x, p.y);
        }
        g.stroke();
      }
    }
  } else if (id === 'beach') {
    // dune grass colour in the north, damp sand towards the sea
    const gr = g.createLinearGradient(0, -1700, 0, 1700);
    gr.addColorStop(0, hexA('#cfc37a', 0.55));
    gr.addColorStop(0.3, hexA('#cfc37a', 0));
    gr.addColorStop(0.62, hexA(m.deep, 0));
    gr.addColorStop(0.78, hexA(m.deep, 0.75));
    gr.addColorStop(1, hexA('#b89a68', 0.9));
    g.fillStyle = gr;
    g.fillRect(-FAR, -FAR, FAR * 2, FAR * 2);
  } else if (id === 'snow') {
    // long blue shadows of the drifts
    for (let i = 0; i < Math.round(26 * Q * Q); i++) {
      const x = (rnd(i, seed + 9) - 0.5) * 3000 * Q;
      const y = (rnd(i, seed + 10) - 0.5) * 3000 * Q;
      g.fillStyle = hexA(m.deep, 0.32);
      ell(g, x, y, 190 + rnd(i, seed + 11) * 200, 36 + rnd(i, seed + 12) * 30, -0.35);
      g.fillStyle = hexA('#ffffff', 0.9);
      ell(g, x - 20, y - 34, 170 + rnd(i, seed + 11) * 180, 24, -0.35);
    }
    if (land.lake) {
      // the lake: a rim of snow, thin dark ice at the edge, pale ice in the middle
      const lk = land.lake;
      const ring = (k) => {
        g.beginPath();
        for (let i = 0; i <= 72; i++) {
          const th = (i / 72) * TAU;
          const d = lakeEdge(lk, th) * k;
          g.lineTo(lk.x + Math.cos(th) * d, lk.y + Math.sin(th) * d);
        }
        g.closePath();
      };
      g.fillStyle = '#ffffff';
      ring(1.05);
      g.fill();
      const ice = g.createRadialGradient(lk.x - 80, lk.y - 110, 40, lk.x, lk.y, lk.r * 1.05);
      ice.addColorStop(0, '#e2f5fd');
      ice.addColorStop(0.7, '#b5ddf2');
      ice.addColorStop(1, '#7fbbe0');
      g.fillStyle = ice;
      ring(1);
      g.fill();
    }
  }
  land._far = c;
  return c;
}

// ---------------------------------------------------------------- where things stand (the same every round)

/** The landmarks of a field (js/land.js says where they stand: the rules bump into them too). */
const landmarks = (w) => spotsOf(w.land);

// ---------------------------------------------------------------- what answers the snakes

/** How close any snake's head is to a spot: 0 (far) to 1 (on it). */
function touch(w, x, y, reach) {
  let best = 0;
  for (const s of w.snakes) {
    if (!s.alive) continue;
    const dx = s.x - x;
    const dy = s.y - y;
    if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
    best = Math.max(best, 1 - Math.hypot(dx, dy) / reach);
  }
  return best;
}
// ---- small animals that move (his note, 13 Dec: «they teleport, they speed up behind me»)
// Before, an animal's place was worked out afresh every frame from its home and the nearest snake: a snake that
// crossed the home threw the animal to its other side in one frame. Now each animal HAS a place and a heading of
// its own and moves from where it is: it sees a snake coming, turns and runs from it (a lizard to its burrow, if
// the burrow is not past the snake), stops and watches when it is far enough, and walks home when all is quiet.
// LAND.SHY = false: they take no notice of snakes at all.
const WAYS = {
  // see = how near a head must come; run and walk = speeds (a snake moves at 150, a boosting one at 255);
  // turn = radians a second; wait = seconds it watches before it goes home
  lizard: { see: 185, run: 300, walk: 70, turn: 16, wait: 2.6, burrow: true, dart: true, tire: true },
  crab: { see: 150, run: 215, walk: 40, turn: 30, wait: 1.6 },
  moth: { see: 120, run: 190, walk: 60, turn: 9, wait: 0.8 },
  penguin: { see: 170, run: 250, walk: 34, turn: 7, wait: 2.2, glide: true },
};
const TH = { x: 0, y: 0, d: 0 };
/** What an animal at (x, y) runs from: the nearest head within reach, or a body lying still nearer. */
function threat(w, x, y, reach) {
  let found = false;
  let bd = reach;
  for (const s of w.snakes) {
    if (!s.alive) continue;
    const dh = Math.hypot(s.x - x, s.y - y);
    if (dh < bd) {
      bd = dh;
      TH.x = s.x;
      TH.y = s.y;
      found = true;
    }
    if (dh > bodyLenOf(s.L) + reach) continue;
    // (a body is feared at half the distance of a head)
    const near = bd * 0.5;
    for (let i = 3; i < s.pts.length; i += 3) {
      const p = s.pts[i];
      if (Math.abs(p.x - x) > near || Math.abs(p.y - y) > near) continue;
      const d = Math.hypot(p.x - x, p.y - y) * 2;
      if (d < bd) {
        bd = d;
        TH.x = p.x;
        TH.y = p.y;
        found = true;
      }
    }
  }
  TH.d = bd;
  return found;
}
const turnTo = (a, to, max) => {
  let d = (to - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + clamp(d, -max, max);
};
/**
 * One animal for this frame. key = which one; (hx, hy) = its home now (where it rests); kind = a row of WAYS;
 * (ux, uy) = the mouth of its burrow, for the kinds that have one.
 * Returns it: { x, y, a (heading), v (speed now), mode: 'home' | 'run' | 'watch' | 'back' | 'hid', run (0 or 1) }.
 */
function animal(w, key, hx, hy, kind, dt, ux = hx, uy = hy) {
  const land = w.land;
  if (!land._life) land._life = new Map();
  let c = land._life.get(key);
  if (!c) {
    c = { x: hx, y: hy, a: rnd(key, 213) * TAU, v: 0, mode: 'home', calm: 9, run: 0, step: 0 };
    land._life.set(key, c);
  }
  const way = WAYS[kind];
  // (a caught lizard: gone until a new one comes out of the burrow: LAND.CATCH_LIZARDS)
  if (c.mode === 'gone') {
    if (w.t < c.goneT) return c;
    Object.assign(c, { x: ux, y: uy, v: 0, mode: 'hid', calm: 0, run: 0, tired: 0, runT: 0 });
  }
  // (frozen by the pupil's freeze ability)
  const fz = w.lizFreeze;
  if (way.tire && LAND.CATCH_LIZARDS && fz && w.t < fz.until && c.mode !== 'hid' && Math.hypot(c.x - fz.x, c.y - fz.y) < 650) {
    c.v = 0;
    c.run = 0;
    return c;
  }
  // (nobody is looking at it or at its home: it is at home)
  if (!seen(c.x, c.y, 260) && !seen(hx, hy, 260)) {
    c.x = hx;
    c.y = hy;
    c.v = 0;
    c.mode = 'home';
    c.calm = 9;
    c.run = 0;
    return c;
  }
  const scared = LAND.SHY && threat(w, c.x, c.y, way.see * (c.mode === 'run' ? 1.45 : c.mode === 'hid' ? 1.3 : 1));
  if (c.mode === 'hid') {
    // in its burrow until the snake has been gone a while
    c.calm = scared ? 0 : c.calm + dt;
    // (then it comes out and walks back to where it suns itself)
    if (c.calm > 2.4) c.mode = 'back';
    c.run = 0;
    return c;
  }
  let goal = c.a;
  let want = 0;
  // a lizard runs flat out only for a moment, then it is tired and slower than a boosting snake
  if (way.tire && LAND.CATCH_LIZARDS) {
    if (c.tired > 0) {
      if ((c.tired -= dt) <= 0) c.runT = 0;
    } else if (scared) {
      if ((c.runT = (c.runT || 0) + dt) > LAND.LIZ_RUN_S) c.tired = LAND.LIZ_TIRED_S;
    } else c.runT = Math.max(0, (c.runT || 0) - dt);
  }
  const tired = c.tired > 0;
  if (scared) {
    c.calm = 0;
    c.mode = 'run';
    let ax = c.x - TH.x;
    let ay = c.y - TH.y;
    const d = Math.hypot(ax, ay) || 1;
    ax /= d;
    ay /= d;
    if (way.burrow) {
      const bx = ux - c.x;
      const by = uy - c.y;
      const db = Math.hypot(bx, by);
      if (db < 16) {
        // down the hole
        c.mode = 'hid';
        c.x = ux;
        c.y = uy;
        c.a = Math.atan2(hy - uy, hx - ux);
        c.v = 0;
        c.run = 0;
        return c;
      }
      // (to the burrow, unless that way leads past the snake)
      if (db < 480 && (bx * ax + by * ay) / db > -0.25) {
        ax = ax * 0.3 + (bx / db) * 0.7;
        ay = ay * 0.3 + (by / db) * 0.7;
      }
    }
    // never out of the field
    const far = Math.hypot(c.x, c.y);
    if (far > w.R - 110) {
      ax -= (c.x / far) * 1.2;
      ay -= (c.y / far) * 1.2;
    }
    goal = Math.atan2(ay, ax);
    want = tired ? LAND.LIZ_TIRED : way.run;
  } else {
    c.calm += dt;
    const bx = hx - c.x;
    const by = hy - c.y;
    const db = Math.hypot(bx, by);
    if (c.mode === 'run') c.mode = 'watch';
    if (c.mode === 'watch' && c.calm > way.wait) c.mode = 'back';
    if (c.mode === 'back' && db < 6) c.mode = 'home';
    if (c.mode === 'home' && db > 60) c.mode = 'back';
    if (c.mode === 'back' || (c.mode === 'home' && db > 1.5)) {
      goal = Math.atan2(by, bx);
      // (a lizard walks in short dashes with stops between them)
      const dash = !way.dart || c.mode === 'home' || c.calm % 1.15 < 0.55;
      want = dash ? Math.min(way.walk, db * 4) : 0;
    }
  }
  c.a = turnTo(c.a, goal, way.turn * (tired ? 0.3 : 1) * dt);
  // (quick off the mark, and a penguin on its belly glides on a while)
  const gain = want > c.v ? 1400 : way.glide ? 170 : 900;
  c.v += clamp(want - c.v, -gain * dt, gain * dt);
  c.x += Math.cos(c.a) * c.v * dt;
  c.y += Math.sin(c.a) * c.v * dt;
  c.step += c.v * dt;
  c.run = c.mode === 'run' || (way.glide && c.v > 70) ? 1 : 0;
  return c;
}
/** Seconds since the animals were last moved (never a jump: a paused game, a hidden tab). */
function lifeDt(land, t) {
  const dt = land._lifeT == null ? 0 : clamp(t - land._lifeT, 0, 0.05);
  land._lifeT = t;
  return dt;
}

// ---------------------------------------------------------------- 1 to 5: the ground and what lies on it

const view = { x0: 0, x1: 0, y0: 0, y1: 0 };
const seen = (x, y, r) => x + r > view.x0 && x - r < view.x1 && y + r > view.y0 && y - r < view.y1;

export function drawGround(ctx, w, cam, t, me) {
  const id = MAP[w.map] ? w.map : 'desert';
  const m = MAP[id];
  const land = w.land;
  const z = cam.z;
  view.x0 = cam.x - cam.W / 2 / z;
  view.x1 = cam.x + cam.W / 2 / z;
  view.y0 = cam.y - cam.H / 2 / z;
  view.y1 = cam.y + cam.H / 2 / z;
  const vw = view.x1 - view.x0;
  const vh = view.y1 - view.y0;

  // 1. the far ground (only the part in view is copied), 2. its grain
  const fg = farGround(w);
  ctx.fillStyle = m.out;
  ctx.fillRect(view.x0 - 5, view.y0 - 5, vw + 10, vh + 10);
  const sx = clamp((view.x0 + FAR) * FAR_K, 0, fg.width);
  const sy = clamp((view.y0 + FAR) * FAR_K, 0, fg.height);
  const sw = clamp((view.x1 + FAR) * FAR_K, 0, fg.width) - sx;
  const sh = clamp((view.y1 + FAR) * FAR_K, 0, fg.height) - sy;
  if (sw > 0 && sh > 0) ctx.drawImage(fg, sx, sy, sw, sh, sx / FAR_K - FAR, sy / FAR_K - FAR, sw / FAR_K, sh / FAR_K);
  ctx.fillStyle = texture(id);
  ctx.fillRect(view.x0 - 5, view.y0 - 5, vw + 10, vh + 10);

  // 3. what the map does
  if (land.river) drawRiver(ctx, w, t);
  if (land.lake) drawLake(ctx, w, t);
  if (land.sea) drawSea(ctx, w, t, m);

  // outside the field: darker (the sea of the snow island: water with floes of ice)
  ctx.fillStyle = id === 'snow' ? m.out : hexA(m.out, land.sea ? 0.45 : 0.62);
  ctx.beginPath();
  ctx.arc(0, 0, CFG.R + 4000, 0, TAU);
  ctx.arc(0, 0, CFG.R, 0, TAU, true);
  ctx.fill();
  if (id === 'snow') drawFloes(ctx, t);

  // 4. things on the ground
  drawScatter(ctx, w, t, id, m);
  for (const p of landmarks(w)) if (seen(p.x, p.y, 240)) drawLandmark(ctx, w, p, t, id, m, false, me);
  if (land.bushes) {
    ctx.fillStyle = 'rgba(20,60,20,.3)';
    for (const b of land.bushes) if (seen(b.x, b.y, b.r + 20)) ell(ctx, b.x + 8, b.y + 10, b.r * 1.02, b.r * 0.98);
  }
  if (land.chests) for (const c of land.chests) drawChest(ctx, c, t);
  if (land.crater) drawCrater(ctx, land.crater, w.t);

  // 5. small living things
  drawLife(ctx, w, t, id);

  drawRim(ctx, w, t, id, m);

  // the storm: sand (or snow) over everything outside the ring that is still open
  if (w.R < CFG.R) {
    const c = m.storm;
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},.9)`;
    ctx.beginPath();
    ctx.arc(0, 0, CFG.R + 3000, 0, TAU);
    ctx.arc(0, 0, w.R, 0, TAU, true);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,205,.7)';
    ctx.lineWidth = 10;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, w.R + 18 + i * 34, t * 0.5 + i * 1.3, t * 0.5 + i * 1.3 + 0.9);
      ctx.stroke();
    }
  }
  // the red warning near the edge
  if (me && me.alive && Math.hypot(me.x, me.y) > w.R - 250) {
    ctx.strokeStyle = `rgba(230,40,40,${0.45 + 0.35 * Math.sin(t * 9)})`;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(0, 0, w.R, 0, TAU);
    ctx.stroke();
  }
}

/** The small things strewn over a field. Which thing goes where is fixed by the place itself, so it never moves. */
function drawScatter(ctx, w, t, id, m) {
  const T = STREW;
  const land = w.land;
  for (let i = Math.floor(view.x0 / T) - 1; i <= Math.floor(view.x1 / T); i++) {
    for (let j = Math.floor(view.y0 / T) - 1; j <= Math.floor(view.y1 / T); j++) {
      // (where each thing lies, and which ones are rocks, is land.js's to say: the rules use the same rocks)
      const c = strewAt(land, i, j);
      if (!c) continue;
      const { x, y, patch, pick, v } = c;
      let s = null;
      let sway = 0;
      if (c.rock) {
        // (a beach rock under the tide is not seen until the sea goes out again)
        if (land.sea && y > shoreY(land.level, x) - 8) continue;
        s = rock(m, id, v);
      } else if (id === 'desert' || id === 'night') {
        if (pick < 3 && patch > 0.4) {
          s = sprite(`shrub${id}`, 90, 60, 45, 52, (g) => pShrub(g, m.leaf, id === 'night' ? null : '#f2c230'));
          sway = 1;
        } else if (pick < 7) {
          s = sprite(`tuft${id}`, 60, 50, 30, 46, (g) => pTuft(g, id === 'night' ? m.leaf : ['#b59a52', '#cdb46a', '#9c8444'], false));
          sway = 1;
        } else if (pick === 7) s = sprite(`peb${id}`, 80, 50, 40, 25, (g) => pPebbles(g, m.rock));
        else if (pick === 8 && patch < 0.5) s = sprite(`trk${id}`, 180, 80, 90, 44, (g) => pTracks(g, hexA(m.deep, 0.5)));
        else if (id === 'night' && patch > 0.55) {
          s = sprite('glowf', 70, 60, 35, 52, pGlowFlower);
          sway = 1;
        }
      } else if (id === 'oasis') {
        if (pick < 4) {
          s = sprite(`flw${pick}`, 70, 50, 35, 40, (g) => pFlowers(g, ['#ffffff', '#ff8fb8', '#ffd94a', '#c79bff'][pick], m.leaf));
          sway = 1;
        } else if (pick < 7) {
          s = sprite('tuftO', 70, 70, 35, 64, (g) => pTuft(g, m.leaf, true));
          sway = 1;
        } else if (pick === 8) s = sprite('pebO', 80, 50, 40, 25, (g) => pPebbles(g, m.rock));
      } else if (id === 'beach') {
        // (what the sea covers is not seen until the tide goes out again)
        if (y > shoreY(land.level, x) - 8) continue;
        const wet = y > shoreY(land.high, x) - 40;
        if (pick < 2) s = sprite(`shell${pick}`, 40, 36, 20, 22, (g) => pShell(g, pick));
        else if (pick === 2) s = sprite('starf', 50, 44, 25, 22, pStarfish);
        else if (pick === 3) s = sprite('pebB', 80, 50, 40, 25, (g) => pPebbles(g, m.rock));
        else if (pick === 4 && wet) s = sprite('weed', 70, 40, 35, 24, pSeaweed);
        else if (pick === 5 && patch > 0.6) s = sprite('drift', 110, 50, 55, 36, pDriftwood);
        else if (pick < 8 && !wet) {
          s = sprite('tuftB', 70, 70, 35, 64, (g) => pTuft(g, m.leaf, true));
          sway = 1;
        }
      } else {
        const ice = land.lake && Math.hypot(x, y) < land.lake.r * 1.12;
        if (ice) {
          if (pick === 0) s = sprite('shards', 80, 70, 40, 62, pShards);
        } else if (pick < 3) s = sprite('mound', 100, 50, 50, 40, pMound);
        else if (pick === 4) s = sprite('shards', 80, 70, 40, 62, pShards);
        else if (pick === 5) {
          s = sprite('berry', 90, 60, 45, 52, (g) => pShrub(g, ['#8a7a6a', '#b0a294', '#e9f2f8'], '#d9262a'));
          sway = 1;
        } else if (pick === 6 && patch > 0.5) {
          s = sprite('pineS', 120, 130, 55, 122, (g) => {
            pPine(g, 0, m.leaf);
            // (its shadow goes in behind it)
            g.globalCompositeOperation = 'destination-over';
            treeShade(g, 0, 0, 22, 3, 34, 4.5, 5, 'rgba(110,150,190,.28)');
            g.globalCompositeOperation = 'source-over';
          });
        }
      }
      if (!s) continue;
      // a plant shakes when a snake brushes past it
      const k = sway ? touch(w, x, y, 46) : 0;
      put(ctx, s, x, y, sway ? Math.sin(t * 1.3 + i + j) * 0.03 + (k ? Math.sin(t * 26 + i) * 0.16 * k : 0) : 0);
    }
  }
}

/** One landmark. over = false: its part on the ground; over = true: the part the snakes pass under. */
function drawLandmark(ctx, w, p, t, id, m, over, me) {
  // (what stands tall fades when the pupil is under it, so he always sees himself)
  const fade = over && me && me.alive ? clamp((Math.hypot(me.x - p.x, me.y - (p.y - p.r * 0.7)) - p.r * 0.7) / (p.r * 0.6), 0.35, 1) : 1;
  ctx.globalAlpha = fade;
  const k = p.kind;
  // (a tree that was just bumped shakes; a broken thing lies on the ground until it stands again)
  const shake = p.shook != null && w.t - p.shook < 0.7 && w.t >= p.shook ? (1 - (w.t - p.shook) / 0.7) * Math.sin(t * 34) * 0.07 : 0;
  const broken = p.gone > w.t;
  if (k === 'jar') {
    if (broken) {
      if (!over) put(ctx, sprite('jarB', 70, 40, 35, 28, pJarBroken), p.x, p.y);
    } else if (over) put(ctx, sprite(`jar${p.v}${id}`, 60, 60, 30, 46, (g) => pJar(g, p.v, m.base)), p.x, p.y);
  } else if (k === 'tower') {
    if (broken) {
      if (!over) put(ctx, sprite('towerB', 70, 40, 35, 26, pTowerBroken), p.x, p.y);
    } else if (over) put(ctx, sprite(`tower${p.v}`, 104, 84, 42, 64, (g) => pTower(g, p.v, m.base)), p.x, p.y);
  } else if (k === 'snowman' && broken) {
    if (!over) put(ctx, sprite('snowB', 90, 50, 45, 34, pSnowHeap), p.x, p.y);
  } else if (k === 'camp') {
    if (!over) {
      put(ctx, sprite('rug', 170, 60, 85, 44, pRug), p.x - 10, p.y + 74);
      put(ctx, sprite('fire', 70, 40, 35, 26, pFire), p.x + 150, p.y + 60);
      drawFlame(ctx, p.x + 150, p.y + 52, t, id === 'night' ? 1.25 : 1, id !== 'night');
    } else {
      put(ctx, sprite(`tent${id}`, 400, 130, 200, 112, (g) => pTent(g, id === 'night')), p.x, p.y);
      // (the camels are solid, so they stand in the upper layer: a snake behind one is hidden by it)
      ctx.globalAlpha = 1;
      put(ctx, sprite('camel0', 150, 100, 70, 88, (g) => pCamel(g, false)), p.x - 220, p.y + 40);
      put(ctx, sprite('camel1', 150, 100, 80, 88, (g) => pCamel(g, true)), p.x + 250, p.y - 30);
    }
  } else if (k === 'well') {
    if (over) put(ctx, sprite(`well${id}`, 110, 120, 55, 100, pWell), p.x, p.y);
  } else if (k === 'acacia') {
    if (!over) treeShade(ctx, p.x, p.y, p.x + 34, p.y + 8, 78, 16, 4.5);
    else {
      const tree = sprite(`acacia${id}`, 190, 130, 95, 118, (g) => {
        pAcacia(g, id === 'night' ? ['#24465a', '#34607a', '#4a8092'] : ['#6f7f36', '#8a9c46', '#a9ba5c']);
        heap(g, 0, 4.5, m.base);
      });
      put(ctx, tree, p.x, p.y, Math.sin(t * 0.8 + p.x) * 0.012 + shake);
    }
  } else if (k === 'lantern') {
    if (over) put(ctx, sprite('lantern', 50, 70, 14, 62, pLantern), p.x, p.y);
  } else if (k === 'palm') {
    if (!over) treeShade(ctx, p.x, p.y, p.x + 38, p.y + 10, 62, 18, 6.5);
    else put(ctx, palm(m, id, p.v), p.x, p.y, Math.sin(t * 1.1 + p.x * 0.01) * 0.025 + touch(w, p.x, p.y, 40) * Math.sin(t * 22) * 0.04 + shake);
  } else if (k === 'castle') {
    if (over) put(ctx, sprite('castle', 170, 130, 85, 104, pCastle), p.x, p.y);
  } else if (k === 'umbrella') {
    if (!over) {
      put(ctx, sprite('towel', 190, 60, 95, 34, pTowel), p.x + 6, p.y + 30);
      treeShade(ctx, p.x, p.y, p.x + 30, p.y + 6, 58, 13, 2);
    } else put(ctx, sprite('umbrella', 150, 110, 75, 96, pUmbrella), p.x, p.y);
  } else if (k === 'boat') {
    // (when the tide is in, the boat floats and rocks)
    const afloat = w.land.sea && p.y > shoreY(w.land.level, p.x);
    if (over) put(ctx, sprite('boat', 190, 90, 90, 66, pBoat), p.x, p.y + (afloat ? Math.sin(t * 1.8) * 3 : 0), afloat ? Math.sin(t * 1.3) * 0.04 : 0);
  } else if (k === 'igloo') {
    if (over) put(ctx, sprite('igloo', 190, 120, 95, 102, pIgloo), p.x, p.y);
  } else if (k === 'snowman') {
    if (over) put(ctx, sprite('snowman', 110, 110, 55, 98, pSnowman), p.x, p.y);
  } else if (k === 'hole') {
    if (!over) put(ctx, sprite('hole', 110, 80, 40, 60, pHole), p.x, p.y);
  } else if (k === 'pine') {
    if (!over) {
      treeShade(ctx, p.x, p.y, p.x + 24, p.y + 5, p.v ? 46 : 34, 11, 5, 'rgba(110,150,190,.28)');
    } else put(ctx, sprite(`pine${p.v}`, 150, 180, 75, 166, (g) => pPine(g, p.v, m.leaf)), p.x, p.y, touch(w, p.x, p.y, 36) * Math.sin(t * 24) * 0.05 + shake);
  }
  ctx.globalAlpha = 1;
}

/** A fire's flame, alive: three tongues that flicker, sparks, and by day a little smoke. */
function drawFlame(ctx, x, y, t, k, smoke) {
  if (smoke) {
    for (let i = 0; i < 4; i++) {
      const life = (t * 0.35 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(120,115,110,${(1 - life) * 0.22})`;
      ell(ctx, x + Math.sin(t + i * 2) * 8 + life * 16, y - 20 - life * 70, 7 + life * 14, 7 + life * 14);
    }
  }
  for (const [colour, wd, h, ph] of [['#ff5a1f', 11, 30, 0], ['#ff9a2e', 8, 24, 1.3], ['#ffe27a', 4.5, 15, 2.1]]) {
    const hh = h * k * (0.8 + 0.2 * Math.sin(t * 13 + ph));
    const sw = Math.sin(t * 9 + ph) * 3;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - wd * k, y);
    ctx.quadraticCurveTo(x - wd * k * 0.8 + sw, y - hh * 0.6, x + sw, y - hh);
    ctx.quadraticCurveTo(x + wd * k * 0.8 + sw, y - hh * 0.6, x + wd * k, y);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const life = (t * 0.8 + i * 0.27) % 1;
    ctx.fillStyle = `rgba(255,${190 - i * 20},70,${1 - life})`;
    ell(ctx, x + Math.sin(i * 3 + t * 2) * 9, y - 18 - life * 46, 1.6, 1.6);
  }
}

// ---- the river (oasis)

function riverLines(land) {
  if (land._riv) return land._riv;
  const half = land.river.half;
  const lines = { left: [], right: [], mid: [], lanes: [[], [], []] };
  for (let k = -1.25; k <= 1.2501; k += 0.035) {
    lines.left.push(riverPoint(land, k, -half));
    lines.right.push(riverPoint(land, k, half));
    lines.mid.push(riverPoint(land, k, 0));
    lines.lanes[0].push(riverPoint(land, k, -half * 0.55));
    lines.lanes[1].push(riverPoint(land, k, half * 0.08));
    lines.lanes[2].push(riverPoint(land, k, half * 0.6));
  }
  land._riv = lines;
  return lines;
}
const trace = (ctx, pts) => {
  ctx.beginPath();
  for (const p of pts) ctx.lineTo(p.x, p.y);
};
function drawRiver(ctx, w, t) {
  const land = w.land;
  const L = riverLines(land);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the water: pale at the banks, deep in the middle
  ctx.fillStyle = '#58c2dc';
  ctx.beginPath();
  for (const p of L.left) ctx.lineTo(p.x, p.y);
  for (let i = L.right.length - 1; i >= 0; i--) ctx.lineTo(L.right[i].x, L.right[i].y);
  ctx.closePath();
  ctx.fill();
  for (const [wd, colour] of [[1.5, 'rgba(46,160,205,.6)'], [0.9, 'rgba(30,132,188,.6)']]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = land.river.half * wd;
    trace(ctx, L.mid);
    ctx.stroke();
  }
  // the banks' wet edge
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 3;
  trace(ctx, L.left);
  ctx.stroke();
  trace(ctx, L.right);
  ctx.stroke();
  // the current: streaks of light that run with the water, so its direction is read at a glance
  ctx.strokeStyle = 'rgba(255,255,255,.72)';
  ctx.lineWidth = 3.5;
  L.lanes.forEach((lane, i) => {
    ctx.setLineDash([30 + i * 8, 86 - i * 10]);
    ctx.lineDashOffset = -t * (LAND.RIVER_PUSH + 30) - i * 40;
    trace(ctx, lane);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  // rings round every snake that swims
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 2;
  for (const s of w.snakes) {
    if (!s.alive || !s.river) continue;
    const life = (t * 1.6 + s.id * 0.3) % 1;
    ctx.globalAlpha = 1 - life;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 16 + life * 30, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // lily pads, fish under the water, a duck and her ducklings riding down
  for (let i = 0; i < 16; i++) {
    const p = riverPoint(land, -1.05 + i * 0.14 + rnd(i, 171) * 0.05, (rnd(i, 172) - 0.5) * land.river.half * 1.5);
    if (!seen(p.x, p.y, 30)) continue;
    const bob = Math.sin(t * 1.4 + i) * 1.5;
    ctx.fillStyle = '#3f9a48';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + bob);
    ctx.arc(p.x, p.y + bob, 13, 0.5 + i, 0.5 + i + TAU - 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6cc46a';
    ell(ctx, p.x - 3, p.y - 3 + bob, 5, 3);
    if (i % 3 === 0) {
      ctx.fillStyle = '#ff9ec4';
      for (let q = 0; q < 6; q++) ell(ctx, p.x + Math.cos((q / 6) * TAU) * 4, p.y + bob + Math.sin((q / 6) * TAU) * 4, 3, 3);
      ctx.fillStyle = '#ffe27a';
      ell(ctx, p.x, p.y + bob, 2.4, 2.4);
    }
  }
  ctx.fillStyle = 'rgba(15,70,110,.38)';
  for (let i = 0; i < 9; i++) {
    const k = 1.2 - ((t * 0.012 + i * 0.27) % 2.4);
    const p = riverPoint(land, k, Math.sin(t * 0.9 + i * 2) * land.river.half * 0.5);
    if (!seen(p.x, p.y, 30)) continue;
    const q = riverPoint(land, k - 0.01, Math.sin(t * 0.9 + i * 2) * land.river.half * 0.5);
    const a = Math.atan2(q.y - p.y, q.x - p.x);
    ell(ctx, p.x, p.y, 13, 4.5, a);
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(a) * 11, p.y - Math.sin(a) * 11);
    ctx.lineTo(p.x - Math.cos(a - 0.5) * 20, p.y - Math.sin(a - 0.5) * 20);
    ctx.lineTo(p.x - Math.cos(a + 0.5) * 20, p.y - Math.sin(a + 0.5) * 20);
    ctx.fill();
  }
  for (let d = 0; d < 2; d++) {
    for (let i = 0; i < 4; i++) {
      const k = -1.2 + ((t * 0.02 + d * 1.2 - i * 0.022) % 2.4 + 2.4) % 2.4;
      const p = riverPoint(land, k, (d ? -0.3 : 0.25) * land.river.half + Math.sin(t * 2 + i) * 4);
      if (!seen(p.x, p.y, 30)) continue;
      const q = riverPoint(land, k + 0.01, (d ? -0.3 : 0.25) * land.river.half);
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      const big = i === 0 ? 1 : 0.55;
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - Math.cos(a - 0.45) * 22 * big, p.y - Math.sin(a - 0.45) * 22 * big);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x - Math.cos(a + 0.45) * 22 * big, p.y - Math.sin(a + 0.45) * 22 * big);
      ctx.stroke();
      ctx.fillStyle = i === 0 ? '#ffffff' : '#ffe27a';
      ell(ctx, p.x, p.y, 10 * big, 6.5 * big, a);
      ell(ctx, p.x + Math.cos(a) * 9 * big, p.y + Math.sin(a) * 9 * big, 4.6 * big, 4.6 * big);
      ctx.fillStyle = '#f08a2a';
      ell(ctx, p.x + Math.cos(a) * 14 * big, p.y + Math.sin(a) * 14 * big, 2.6 * big, 1.8 * big, a);
    }
  }
  // reeds along the banks
  const reeds = sprite('reeds', 60, 90, 30, 80, pReeds);
  for (let i = 0; i < 40; i++) {
    const p = riverPoint(land, -1.1 + i * 0.056, (i % 2 ? 1 : -1) * (land.river.half + 6 + rnd(i, 173) * 10));
    if (seen(p.x, p.y, 60)) put(ctx, reeds, p.x, p.y, Math.sin(t * 1.5 + i) * 0.05 + touch(w, p.x, p.y, 40) * Math.sin(t * 25) * 0.14);
  }
}

// ---- the frozen lake (snow)

function drawLake(ctx, w, t) {
  const lk = w.land.lake;
  if (!seen(lk.x, lk.y, lk.r * 1.2)) return;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const th = (i / 60) * TAU;
    const d = lakeEdge(lk, th);
    ctx.lineTo(lk.x + Math.cos(th) * d, lk.y + Math.sin(th) * d);
  }
  ctx.closePath();
  ctx.clip();
  // cracks in the ice
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    let x = lk.x + (rnd(i, 181) - 0.5) * lk.r * 1.5;
    let y = lk.y + (rnd(i, 182) - 0.5) * lk.r * 1.5;
    let a = rnd(i, 183) * TAU;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) {
      a += (rnd(i, 184 + k) - 0.5) * 1.2;
      x += Math.cos(a) * 38;
      y += Math.sin(a) * 38;
      ctx.lineTo(x, y);
      if (k === 2) {
        ctx.lineTo(x + Math.cos(a + 1.1) * 30, y + Math.sin(a + 1.1) * 30);
        ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  }
  // fish under the ice
  ctx.fillStyle = 'rgba(40,90,130,.22)';
  for (let i = 0; i < 7; i++) {
    const a = t * (0.1 + i * 0.012) * (i % 2 ? 1 : -1) + i * 1.9;
    const d = lk.r * (0.25 + (i % 4) * 0.17);
    const dir = a + (i % 2 ? 1 : -1) * Math.PI * 0.5;
    ell(ctx, lk.x + Math.cos(a) * d, lk.y + Math.sin(a) * d, 17, 5.5, dir);
  }
  // light sliding over the ice
  for (let i = 0; i < 3; i++) {
    const x = lk.x - lk.r * 1.6 + ((t * 46 + i * lk.r * 1.2) % (lk.r * 3.4));
    const gr = ctx.createLinearGradient(x - 70, 0, x + 70, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.3)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(x - 70, lk.y - lk.r * 1.2);
    ctx.lineTo(x + 70, lk.y - lk.r * 1.2);
    ctx.lineTo(x - 130, lk.y + lk.r * 1.2);
    ctx.lineTo(x - 270, lk.y + lk.r * 1.2);
    ctx.fill();
  }
  // the scratch a snake leaves as it slides
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 3;
  for (const s of w.snakes) {
    if (!s.alive || !s.ice) continue;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    for (let i = 2; i < s.pts.length; i += 3) ctx.lineTo(s.pts[i].x + 5, s.pts[i].y + 7);
    ctx.stroke();
  }
  ctx.restore();
}
function drawFloes(ctx, t) {
  const floes = Math.round(46 * Q);
  for (let i = 0; i < floes; i++) {
    const a = (i / floes) * TAU + rnd(i, 191) * 0.1;
    const d = CFG.R + 60 + rnd(i, 192) * 260;
    const x = Math.cos(a) * d + Math.sin(t * 0.3 + i) * 6;
    const y = Math.sin(a) * d + Math.cos(t * 0.25 + i) * 5;
    if (!seen(x, y, 70)) continue;
    const r = 22 + rnd(i, 193) * 36;
    ctx.fillStyle = 'rgba(150,205,235,.6)';
    ell(ctx, x + 4, y + 6, r, r * 0.62, i);
    ctx.fillStyle = '#f4faff';
    ell(ctx, x, y, r, r * 0.62, i);
  }
  // the shore of the island: a soft white edge
  ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, CFG.R + 2, 0, TAU);
  ctx.stroke();
}

// ---- the sea and its tide (beach)

function drawSea(ctx, w, t, m) {
  const land = w.land;
  const x0 = view.x0 - 40;
  const x1 = view.x1 + 40;
  const step = 40;
  // sand left dark and wet where the water has just been
  if (land.wetTo < land.level - 2) {
    ctx.fillStyle = 'rgba(150,120,70,.3)';
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) ctx.lineTo(x, shoreY(land.wetTo, x));
    for (let x = x1; x >= x0; x -= step) ctx.lineTo(x, shoreY(land.level, x) + 4);
    ctx.fill();
  }
  if (shoreY(land.level, 0) - 60 > view.y1) return;
  const lap = (x, k) => Math.sin(t * 1.6 + x * 0.012 + k) * 7 + Math.sin(t * 0.9 + x * 0.031) * 4;
  // three depths: pale at the shore, deep further out
  for (const [off, colour, k] of [[0, '#8ee0e6', 0], [70, '#4fbfdc', 1], [200, '#2f95cc', 2], [420, '#1f74b4', 3]]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) ctx.lineTo(x, shoreY(land.level, x) + off + lap(x, k) * (k ? 1.6 : 1));
    ctx.lineTo(x1, view.y1 + 60);
    ctx.lineTo(x0, view.y1 + 60);
    ctx.fill();
  }
  // foam: the lapping edge, and a second line a little behind it
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [off, wd, a] of [[0, 7, 0.95], [26, 4, 0.5], [84, 3, 0.3]]) {
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.lineWidth = wd;
    ctx.beginPath();
    for (let x = x0; x <= x1; x += step) ctx.lineTo(x, shoreY(land.level, x) + off + lap(x, off * 0.02) * (off ? 1.5 : 1));
    ctx.stroke();
  }
  // glints on the water
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = Math.floor(x0 / 90); i <= Math.floor(x1 / 90); i++) {
    for (let j = 0; j < 7; j++) {
      const tw = Math.sin(t * 2.2 + i * 1.7 + j * 2.3);
      if (tw < 0.55) continue;
      const x = (i + rnd(i, j + 201)) * 90;
      const y = shoreY(land.level, x) + 60 + j * 95 + rnd(i + 5, j) * 60;
      if (y > view.y1 + 10) break;
      ell(ctx, x, y, 7 * (tw - 0.4), 1.6);
    }
  }
  // far out, a dhow under sail
  const dx = ((t * 14) % 3600) - 1800;
  const dy = land.low + 400 + Math.sin(t * 0.8) * 5;
  if (seen(dx, dy, 150)) {
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ell(ctx, dx - 70, dy + 6, 60, 5);
    ctx.fillStyle = '#6b4320';
    ctx.beginPath();
    ctx.moveTo(dx - 62, dy - 14);
    ctx.quadraticCurveTo(dx - 40, dy + 12, dx + 30, dy + 10);
    ctx.quadraticCurveTo(dx + 62, dy + 6, dx + 78, dy - 22);
    ctx.quadraticCurveTo(dx + 20, dy - 8, dx - 62, dy - 14);
    ctx.fill();
    ctx.strokeStyle = '#4a2f18';
    ctx.lineWidth = 4;
    line(ctx, dx, dy - 10, dx + 8, dy - 96);
    ctx.fillStyle = '#fdf6e3';
    ctx.beginPath();
    ctx.moveTo(dx - 48, dy - 30);
    ctx.quadraticCurveTo(dx + 4, dy - 70, dx + 46, dy - 108);
    ctx.quadraticCurveTo(dx + 30, dy - 50, dx + 40, dy - 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,140,100,.6)';
    ctx.lineWidth = 1.2;
    line(ctx, dx - 20, dy - 44, dx + 38, dy - 34);
    line(ctx, dx + 4, dy - 64, dx + 34, dy - 60);
  }
  // rings round every snake in the water
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 2;
  for (const s of w.snakes) {
    if (!s.alive || !s.wet) continue;
    const life = (t * 1.6 + s.id * 0.3) % 1;
    ctx.globalAlpha = 1 - life;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 16 + life * 30, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  void m;
}
function drawChest(ctx, c, t) {
  // it shines so it is seen from far
  ctx.fillStyle = `rgba(255,224,90,${0.2 + 0.1 * Math.sin(t * 4)})`;
  ell(ctx, c.x, c.y - 12, 58, 58);
  ctx.strokeStyle = 'rgba(255,240,170,.8)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + t * 0.6;
    line(ctx, c.x + Math.cos(a) * 40, c.y - 12 + Math.sin(a) * 40, c.x + Math.cos(a) * 54, c.y - 12 + Math.sin(a) * 54);
  }
  put(ctx, sprite('chest', 70, 70, 35, 56, pChest), c.x, c.y + Math.sin(t * 3) * 1.5);
}
function drawCrater(ctx, c, now) {
  const age = now - c.at;
  if (age > 40) return;
  const a = clamp(1 - age / 40, 0, 1);
  ctx.fillStyle = `rgba(10,14,40,${0.35 * a})`;
  ell(ctx, c.x, c.y, 62, 34);
  ctx.strokeStyle = `rgba(140,220,255,${0.6 * a})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, 66, 37, 0, 0, TAU);
  ctx.stroke();
}

// ---- small living things

function drawLife(ctx, w, t, id) {
  const dt = lifeDt(w.land, t);
  // (one name for where the animal of this turn of a loop is: what its picture is drawn from)
  let AT = null;
  // (the pupil, who alone can catch a lizard)
  const me = w.attract ? null : w.snakes.find((s) => !s.bot && s.alive);
  if (id === 'desert') {
    // the dhub lizards: each suns itself by its burrow, and dashes down it (or away) when a snake comes
    for (let i = 0; i < Math.round(12 * Q * Q); i++) {
      const hx = (rnd(i, 211) - 0.5) * CFG.R * 1.6;
      const hy = (rnd(i, 212) - 0.5) * CFG.R * 1.6;
      // (it suns itself a few steps from the mouth of its burrow)
      const ub = rnd(i, 214) * TAU;
      const ux = hx + Math.cos(ub) * 95;
      const uy = hy + Math.sin(ub) * 95;
      const c = animal(w, i, hx, hy, 'lizard', dt, ux, uy);
      // a head that touches a lizard out of its burrow eats it (LAND.CATCH_LIZARDS)
      if (LAND.CATCH_LIZARDS && me && c.mode !== 'hid' && c.mode !== 'gone' && Math.hypot(me.x - c.x, me.y - c.y) < radiusOf(me.L) + 10) {
        const v = Math.round(LAND.LIZ_V * (LAND.BONUS ? LAND.GROW[w.map] || 1 : 1));
        grow(w, me, v);
        w.notes.push({ type: 'lizard', v, x: c.x, y: c.y });
        c.mode = 'gone';
        c.goneT = w.t + LAND.LIZ_BACK_S;
      }
      if (!seen(ux, uy, 60) && !seen(c.x, c.y, 60)) continue;
      // its burrow: a dark mouth under a little heap of thrown-out sand
      ctx.fillStyle = 'rgba(120,90,50,.28)';
      ell(ctx, ux + 3, uy - 5, 17, 8);
      ctx.fillStyle = 'rgba(60,40,20,.75)';
      ell(ctx, ux, uy, 9, 5);
      // (caught: an empty burrow until a new one comes out)
      if (c.mode === 'gone') continue;
      if (c.mode === 'hid') {
        // only its nose shows, once it dares to look
        if (c.calm > 1) {
          ctx.fillStyle = '#b99554';
          ell(ctx, ux + 4, uy - 1, 5, 3.6);
          ctx.fillStyle = '#1f1408';
          ell(ctx, ux + 6, uy - 3, 0.9, 0.9);
          ell(ctx, ux + 6, uy + 1, 0.9, 0.9);
        }
        continue;
      }
      // (at home it lies as it always lay, and turns its head a little)
      const a = c.mode === 'home' && c.v < 4 ? c.a + Math.sin(t * 0.4 + i) * 0.3 : c.a;
      // its legs and tail swing with the ground it covers, not with the clock
      const wig = c.v > 4 ? Math.sin(c.step * 0.3) * 0.5 : 0;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(0,0,0,.15)';
      ell(ctx, 2, 4, 15, 5);
      ctx.strokeStyle = '#8a6a34';
      ctx.lineWidth = 2.4;
      for (const [lx, side] of [[7, 1], [7, -1], [-7, 1], [-7, -1]]) line(ctx, lx, side * 4, lx + wig * 5 * side * (lx > 0 ? 1 : -1), side * 11);
      ctx.fillStyle = '#b99554';
      ell(ctx, 0, 0, 13, 6);
      ell(ctx, 13, 0, 6, 4.5);
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.quadraticCurveTo(-24, wig * 5 - 3, -31, wig * 8);
      ctx.quadraticCurveTo(-24, wig * 5 + 3, -10, 4);
      ctx.fill();
      ctx.fillStyle = '#8a6a34';
      for (const x of [-4, 2, 8]) ell(ctx, x, 0, 1.6, 4);
      ctx.fillStyle = '#1f1408';
      ell(ctx, 15, -2.5, 1, 1);
      ell(ctx, 15, 2.5, 1, 1);
      ctx.restore();
    }
  } else if (id === 'beach') {
    // crabs: sideways walkers that scuttle off when a snake comes
    for (let i = 0; i < Math.round(14 * Q * Q); i++) {
      const hx = (rnd(i, 221) - 0.5) * CFG.R * 1.5 + Math.sin(t * 0.5 + i) * 30;
      const hy = w.land.high * 0 + (rnd(i, 222) - 0.35) * CFG.R * 0.9;
      // (a crab whose home is under the water is not there)
      if (hy > shoreY(w.land.level, hx) - 20) continue;
      AT = animal(w, 100 + i, hx, hy, 'crab', dt);
      if (!seen(AT.x, AT.y, 40)) continue;
      // (its legs go with the ground it covers)
      const leg = Math.sin(AT.step * 0.55 + i) * 3;
      ctx.fillStyle = 'rgba(0,0,0,.15)';
      ell(ctx, AT.x + 2, AT.y + 5, 13, 4);
      ctx.strokeStyle = '#c4421f';
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 3; k++) line(ctx, AT.x + side * 8, AT.y + k * 3 - 2, AT.x + side * (17 + (k % 2 ? leg : -leg) * 0.6), AT.y + k * 4 + 1);
        line(ctx, AT.x + side * 8, AT.y - 5, AT.x + side * 14, AT.y - 12);
        ctx.fillStyle = '#e8572a';
        ell(ctx, AT.x + side * 15, AT.y - 14, 4.5, 3.4, side * 0.5);
      }
      ctx.fillStyle = '#e8572a';
      ell(ctx, AT.x, AT.y, 11, 7.5);
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      ell(ctx, AT.x - 2, AT.y - 3, 6, 2.2);
      ctx.strokeStyle = '#e8572a';
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        line(ctx, AT.x + side * 3.5, AT.y - 6, AT.x + side * 4.5, AT.y - 11);
        ctx.fillStyle = '#1f1408';
        ell(ctx, AT.x + side * 4.5, AT.y - 12, 1.6, 1.6);
      }
    }
  } else if (id === 'oasis') {
    // butterflies over the flowers
    const cols = ['#ff8a3c', '#ffe14a', '#7fc8ff', '#ff8fd0', '#ffffff'];
    for (let i = 0; i < Math.round(26 * Q * Q); i++) {
      const hx = (rnd(i, 231) - 0.5) * CFG.R * 1.7 + Math.cos(t * 0.5 + i * 1.3) * 46;
      const hy = (rnd(i, 232) - 0.5) * CFG.R * 1.7 + Math.sin(t * 0.7 + i * 2.1) * 30;
      AT = animal(w, 200 + i, hx, hy, 'moth', dt);
      if (!seen(AT.x, AT.y, 40)) continue;
      const flap = Math.abs(Math.sin(t * (AT.run ? 20 : 12) + i));
      ctx.save();
      ctx.translate(AT.x, AT.y);
      ctx.rotate(Math.sin(t * 0.6 + i) * 0.8);
      ctx.fillStyle = 'rgba(0,0,0,.12)';
      ell(ctx, 6, 14, 6, 2.4);
      ctx.fillStyle = cols[i % 5];
      for (const side of [-1, 1]) {
        ell(ctx, side * 5 * flap, -2, 6 * flap + 0.6, 5, side * 0.4);
        ell(ctx, side * 4 * flap, 4, 4.4 * flap + 0.5, 3.6, -side * 0.4);
      }
      ctx.fillStyle = '#3a2a1a';
      ell(ctx, 0, 0, 1.2, 5);
      ctx.restore();
    }
  } else if (id === 'snow') {
    // penguins by the lake: they waddle about, and slide away on their bellies from a snake
    for (let i = 0; i < 14; i++) {
      const a0 = rnd(i, 241) * TAU;
      const d0 = w.land.lake ? w.land.lake.r * (0.5 + rnd(i, 242) * 0.75) : 400 + rnd(i, 242) * 500;
      const hx = Math.cos(a0) * d0 + Math.sin(t * 0.3 + i) * 34;
      const hy = Math.sin(a0) * d0 + Math.cos(t * 0.23 + i * 2) * 22;
      AT = animal(w, 300 + i, hx, hy, 'penguin', dt);
      if (!seen(AT.x, AT.y, 50)) continue;
      const slide = AT.run > 0;
      ctx.save();
      ctx.translate(AT.x, AT.y);
      ctx.fillStyle = 'rgba(90,130,170,.25)';
      ell(ctx, 3, slide ? 4 : 2, slide ? 17 : 10, 4);
      if (slide) {
        ctx.rotate(AT.a);
        ctx.fillStyle = '#1f2a36';
        ell(ctx, 0, 0, 16, 9);
        ctx.fillStyle = '#ffffff';
        ell(ctx, 3, 2, 10, 5);
        ctx.fillStyle = '#1f2a36';
        ell(ctx, 14, 0, 6, 5.5);
        ctx.fillStyle = '#f08a2a';
        ell(ctx, 20, 0, 3.2, 1.8);
      } else {
        ctx.rotate(Math.sin(t * 5 + i) * 0.12);
        ctx.fillStyle = '#f08a2a';
        ell(ctx, -4, 0, 4, 2);
        ell(ctx, 4, 0, 4, 2);
        ctx.fillStyle = '#1f2a36';
        ell(ctx, 0, -14, 10, 14);
        ctx.fillStyle = '#ffffff';
        ell(ctx, 0, -11, 6.5, 10.5);
        ctx.fillStyle = '#1f2a36';
        ell(ctx, 0, -29, 7.5, 7);
        ell(ctx, -10, -14, 3, 8, 0.3);
        ell(ctx, 10, -14, 3, 8, -0.3);
        ctx.fillStyle = '#ffffff';
        ell(ctx, -3, -30, 2, 2.4);
        ell(ctx, 3, -30, 2, 2.4);
        ctx.fillStyle = '#10161c';
        ell(ctx, -3, -30, 1, 1);
        ell(ctx, 3, -30, 1, 1);
        ctx.fillStyle = '#f08a2a';
        ctx.beginPath();
        ctx.moveTo(-2.5, -27);
        ctx.lineTo(2.5, -27);
        ctx.lineTo(0, -22);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  // a bird high above: only its shadow crosses the ground
  if (id === 'desert' || id === 'beach') {
    for (let i = 0; i < (id === 'beach' ? 3 : 1); i++) {
      const a = t * (0.07 + i * 0.02) + i * 2.1;
      const x = Math.cos(a) * CFG.R * (0.55 + i * 0.12);
      const y = Math.sin(a * 1.3) * CFG.R * 0.55;
      if (!seen(x, y, 80)) continue;
      const k = id === 'beach' ? 0.6 : 1;
      const flap = Math.sin(t * (id === 'beach' ? 5 : 1.2) + i) * 0.25;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + Math.PI / 2);
      ctx.scale(k, k);
      ctx.fillStyle = 'rgba(0,0,0,.13)';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(-30, -10 + flap * 30, -62, 4 + flap * 40);
      ctx.quadraticCurveTo(-28, 4, -6, 10);
      ctx.lineTo(-8, 26);
      ctx.lineTo(8, 26);
      ctx.lineTo(6, 10);
      ctx.quadraticCurveTo(28, 4, 62, 4 + flap * 40);
      ctx.quadraticCurveTo(30, -10 + flap * 30, 0, -14);
      ctx.fill();
      ctx.restore();
    }
  }
}

// ---- the rim of the field

function drawRim(ctx, w, t, id, m) {
  if (id === 'snow') return;
  ctx.strokeStyle = hexA(m.rim, 0.55);
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(0, 0, CFG.R + 9, 0, TAU);
  ctx.stroke();
  const n = 150;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const x = Math.cos(a) * (CFG.R + 8);
    const y = Math.sin(a) * (CFG.R + 8);
    if (!seen(x, y, 30)) continue;
    if (id === 'beach' && y > shoreY(w.land.level, x)) {
      // floats on a rope where the field runs into the sea
      const bob = Math.sin(t * 2 + i) * 2;
      ctx.fillStyle = i % 2 ? '#e53935' : '#ffffff';
      ell(ctx, x, y + bob, 8, 8);
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ell(ctx, x - 2.5, y - 2.5 + bob, 2.6, 2.6);
    } else if (id === 'oasis' || id === 'beach') {
      // posts with a rope between them
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ell(ctx, x + 4, y + 3, 7, 3);
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(x - 4, y - 20, 8, 22);
      ctx.fillStyle = '#b78a54';
      ctx.fillRect(x - 4, y - 20, 3, 22);
      ctx.fillStyle = '#6b4a2a';
      ell(ctx, x, y - 20, 4, 2);
    } else {
      // a ring of stones
      ctx.fillStyle = 'rgba(0,0,0,.18)';
      ell(ctx, x + 4, y + 4, 13, 6);
      ctx.fillStyle = m.rock[1];
      ell(ctx, x, y, 12 + (i % 3) * 2, 8 + (i % 2) * 2, i);
      ctx.fillStyle = hexA(m.rock[0], 0.9);
      ell(ctx, x - 3, y - 3, 6, 3, i);
    }
  }
}

// ---------------------------------------------------------------- 6: what the snakes pass under

export function drawOver(ctx, w, cam, t, me) {
  const id = MAP[w.map] ? w.map : 'desert';
  const m = MAP[id];
  const land = w.land;
  for (const p of landmarks(w)) if (seen(p.x, p.y, 240)) drawLandmark(ctx, w, p, t, id, m, true, me);
  if (w.showSolids) {
    // (for the check pages: every solid thing's round, in red)
    ctx.strokeStyle = 'rgba(255,0,0,.8)';
    ctx.lineWidth = 2;
    for (const k of solidsOf(land, view.x0, view.y0, view.x1, view.y1)) {
      ctx.beginPath();
      ctx.arc(k.x, k.y, k.r, 0, TAU);
      ctx.stroke();
    }
  }
  if (land.bushes) {
    const top = sprite('bush', 220, 220, 110, 110, (g) => pBushTop(g, m.leaf));
    for (const b of land.bushes) {
      if (!seen(b.x, b.y, b.r + 30)) continue;
      const k = touch(w, b.x, b.y, b.r);
      const mine = me && me.alive && Math.hypot(me.x - b.x, me.y - b.y) < b.r + 20;
      ctx.globalAlpha = mine ? 0.5 : 0.93;
      put(ctx, top, b.x, b.y, Math.sin(t * 0.9 + b.x) * 0.02 + (k ? Math.sin(t * 24) * 0.035 : 0), b.r / 96);
    }
    ctx.globalAlpha = 1;
  }
  if (id === 'snow') {
    // the northern lights: wide, slow bands of colour lying over the snow
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const y = cam.y + Math.sin(t * 0.13 + i * 2.2) * 420 + (i - 1) * 260;
      const gr = ctx.createLinearGradient(0, y - 130, 0, y + 130);
      const colour = ['90,255,170', '120,200,255', '200,130,255'][i];
      gr.addColorStop(0, `rgba(${colour},0)`);
      gr.addColorStop(0.5, `rgba(${colour},.11)`);
      gr.addColorStop(1, `rgba(${colour},0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      for (let x = view.x0 - 60; x <= view.x1 + 60; x += 60) ctx.lineTo(x, y - 130 + Math.sin(x * 0.004 + t * 0.4 + i) * 70);
      for (let x = view.x1 + 60; x >= view.x0 - 60; x -= 60) ctx.lineTo(x, y + 130 + Math.sin(x * 0.004 + t * 0.4 + i) * 70);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------- 7: lights in the dark, and the weather

/** How dark the night is now, 0 to 1 (a right answer lights the whole field for a while; it fades back at the end). */
export function darkness(w) {
  const left = (w.land.lightUntil || 0) - w.t;
  if (left <= 0) return 1;
  return clamp(1 - Math.min(1, left / 3), 0.12, 1);
}
/** The night map's own lights: hole(x, y, r) opens the dark there. */
export function nightLights(w, t, hole) {
  for (const p of landmarks(w)) {
    if (!seen(p.x, p.y, 320)) continue;
    if (p.kind === 'camp') {
      hole(p.x + 150, p.y + 46, 230 + Math.sin(t * 11) * 9);
      hole(p.x, p.y - 20, 190);
    } else if (p.kind === 'lantern') hole(p.x + 15, p.y - 38, 120 + Math.sin(t * 7 + p.x) * 5);
  }
  for (const st of w.land.stars || []) hole(st.x, st.y, 130);
  if (w.land.crater && w.t - w.land.crater.at < 12) hole(w.land.crater.x, w.land.crater.y, 170);
}
/** Lights drawn over the dark: fireflies, a star on its way down, the ring where it will land. */
export function drawGlow(ctx, w, cam, t) {
  const land = w.land;
  if (!land.night) return;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < Math.round(70 * Q * Q); i++) {
    const x = (rnd(i, 251) - 0.5) * CFG.R * 1.8 + Math.sin(t * 0.6 + i) * 40;
    const y = (rnd(i, 252) - 0.5) * CFG.R * 1.8 + Math.cos(t * 0.45 + i * 1.7) * 30;
    if (!seen(x, y, 20)) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 1.3);
    ctx.fillStyle = `rgba(190,255,120,${0.16 * tw})`;
    ell(ctx, x, y, 9, 9);
    ctx.fillStyle = `rgba(230,255,170,${0.9 * tw})`;
    ell(ctx, x, y, 2.2, 2.2);
  }
  for (const st of land.stars) {
    const k = clamp((w.t - st.born) / (st.at - st.born), 0, 1);
    // where it will land: a ring that closes as the star comes down
    ctx.strokeStyle = `rgba(160,225,255,${0.5 + 0.4 * Math.sin(t * 10)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(st.x, st.y, 26 + (1 - k) * 90, 0, TAU);
    ctx.stroke();
    // the star itself, coming down a slanting line with a tail of light
    const fx = st.x - (1 - k) * 620;
    const fy = st.y - (1 - k) * 900;
    const gr = ctx.createLinearGradient(fx - 150, fy - 218, fx, fy);
    gr.addColorStop(0, 'rgba(160,225,255,0)');
    gr.addColorStop(1, 'rgba(230,248,255,.95)');
    ctx.strokeStyle = gr;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    line(ctx, fx - 150, fy - 218, fx, fy);
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    star5(ctx, fx, fy, 17, t * 3);
    ctx.fillStyle = 'rgba(170,230,255,.3)';
    ell(ctx, fx, fy, 34, 34);
  }
  ctx.globalCompositeOperation = 'source-over';
}
/**
 * The pupil's falcon, seen from above. (The look is from general knowledge of the saker, the falcon of Arab
 * falconry: brown above with paler feather edges, a pale head, long pointed wings. Not studied from footage.)
 */
export function drawFalcon(ctx, f, t) {
  const h = f.h;
  const sit = f.state === 'perch';
  const stoop = f.state === 'dive';
  // riding on his head: a soft gold ring under it says it is HIS
  if (sit) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.strokeStyle = `rgba(255,214,70,${0.45 + 0.3 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 24 + pulse * 3, 0, TAU);
    ctx.stroke();
    // how strong it is (CFG.FALCON_GUARD: one gold bead for each right answer of the round, at most 8, round the ring)
    const lv = Math.min(8, f.level || 1);
    if (lv > 1) {
      ctx.fillStyle = '#ffd23c';
      ctx.strokeStyle = 'rgba(90,50,0,.7)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < lv; i++) {
        const a = -Math.PI / 2 + (i - (lv - 1) / 2) * 0.42;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * 31, f.y + Math.sin(a) * 31, 3.2, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  // wings: folded when it sits, spread to glide, beating when it carries, travels, grabs or strikes, back in the stoop
  const busy = f.state === 'carry' || f.state === 'come' || f.state === 'leave' || f.state === 'land' || f.state === 'grab' || f.state === 'hunt';
  const beat = busy ? Math.sin(f.flap) : Math.sin(t * 1.7) * 0.12;
  const span = sit ? 0.3 : stoop ? 0.42 : f.state === 'grab' ? 1 + 0.2 * beat : 0.82 + 0.18 * beat;
  const sweep = sit ? 0.75 : stoop ? 0.9 : 0.12 - 0.1 * beat;
  const k = (sit ? 0.85 : 1) + 0.22 * h;
  const shape = (colourBody, colourWing, colourTip, alpha) => {
    ctx.globalAlpha = alpha;
    for (const side of [-1, 1]) {
      // the arm of the wing, then the long pointed hand
      ctx.fillStyle = colourWing;
      ctx.beginPath();
      ctx.moveTo(6, side * 4);
      ctx.quadraticCurveTo(10 - sweep * 10, side * 20 * span, 2 - sweep * 22, side * 30 * span);
      ctx.lineTo(-12 - sweep * 18, side * 26 * span);
      ctx.quadraticCurveTo(-10, side * 12 * span, -8, side * 4);
      ctx.closePath();
      ctx.fill();
      if (alpha === 1) ctx.stroke();
      ctx.fillStyle = colourTip;
      ctx.beginPath();
      ctx.moveTo(2 - sweep * 22, side * 30 * span);
      ctx.quadraticCurveTo(-4 - sweep * 34, side * 44 * span, -18 - sweep * 40, side * 52 * span);
      ctx.quadraticCurveTo(-16 - sweep * 26, side * 36 * span, -12 - sweep * 18, side * 26 * span);
      ctx.closePath();
      ctx.fill();
      if (alpha === 1) ctx.stroke();
    }
    // tail, body, head
    ctx.fillStyle = colourWing;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-30, -6 - (stoop ? 0 : 2));
    ctx.lineTo(-32, 0);
    ctx.lineTo(-30, 6 + (stoop ? 0 : 2));
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
      if (alpha === 1) ctx.stroke();
    ctx.fillStyle = colourBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 7.5, 0, 0, TAU);
    ctx.fill();
      if (alpha === 1) ctx.stroke();
  };
  // its shadow on the ground, further off the higher it flies
  ctx.save();
  ctx.translate(f.x + 26 * h + 6, f.y + 36 * h + 8);
  ctx.rotate(f.a);
  shape('#000000', '#000000', '#000000', 0.16);
  ctx.restore();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.a);
  ctx.scale(k, k);
  // (a strike: it lunges forward a little)
  if (f.peck) ctx.translate(f.peck * 9, 0);
  // (a dark edge, so it stands out on a sandy snake and on sand)
  ctx.strokeStyle = 'rgba(35,22,8,.85)';
  ctx.lineWidth = 1.6;
  shape('#8a6844', '#7a5a3a', '#4a3524', 1);
  // (drawn over the body, so it is plain to see from above)
  if (f.carry) {
    // what it carries, held in its feet, glowing so it is plain to see (bigger while it lifts it in the grab)
    const r = (f.carryBig ? 8.5 : 7) * (f.state === 'grab' ? 1.25 : 1);
    ctx.fillStyle = 'rgba(255,220,90,.45)';
    ctx.beginPath();
    ctx.arc(-1, 0, r + 5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.strokeStyle = '#8a5a0c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-1, 0, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    // the talons round it
    ctx.strokeStyle = '#3a2a14';
    ctx.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-1, 0, r + 1, side * 0.5, side * 1.3, side < 0);
      ctx.stroke();
    }
  }
  if (f.state === 'hunt') {
    // talons forward, open, to strike
    ctx.strokeStyle = '#3a2a14';
    ctx.lineWidth = 2.2;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(6, side * 3);
      ctx.lineTo(20, side * 7);
      ctx.lineTo(24, side * 4);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // paler edges to the feathers of the back and wings, bars on the tail
  ctx.strokeStyle = 'rgba(232,210,170,.75)';
  ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(4 - i * 3, side * (5 + i * 6) * span);
      ctx.lineTo(-9 - sweep * 12 - i * 2, side * (4 + i * 7) * span);
      ctx.stroke();
    }
  }
  for (const x of [-16, -21, -26]) {
    ctx.beginPath();
    ctx.moveTo(x, -4.5);
    ctx.lineTo(x, 4.5);
    ctx.stroke();
  }
  // the pale head, the dark line down from the eye, the hooked beak
  ctx.fillStyle = '#efe2c8';
  ctx.beginPath();
  ctx.ellipse(13, 0, 7, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5a4026';
  ctx.beginPath();
  ctx.ellipse(11, 0, 4, 3.4, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#20160c';
  ctx.beginPath();
  ctx.arc(15, -3.6, 1.3, 0, TAU);
  ctx.arc(15, 3.6, 1.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.moveTo(18.5, -2.2);
  ctx.lineTo(23.5, 0);
  ctx.lineTo(18.5, 2.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3a3a';
  ctx.beginPath();
  ctx.moveTo(21.5, -1);
  ctx.lineTo(24.5, 0);
  ctx.lineTo(21.5, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // the food it let go, falling into his mouth (CFG.FALCON_PERCH): it shrinks as it comes down
  if (f.drop) {
    const d = f.drop;
    const p = Math.min(1, d.t / 0.4);
    const x = d.x + (d.tx - d.x) * p;
    const y = d.y + (d.ty - d.y) * p;
    const r = (d.big ? 9 : 7) * (1.5 - 0.6 * p);
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath();
    ctx.ellipse(d.tx, d.ty, r * 0.9, r * 0.5, 0, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r * 1.8);
    g.addColorStop(0, '#fff8d8');
    g.addColorStop(0.45, '#ffd23c');
    g.addColorStop(1, 'rgba(255,190,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.8, 0, TAU);
    ctx.fill();
    // (a trail of sparks behind it)
    ctx.strokeStyle = 'rgba(255,230,140,.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (d.tx - d.x) * 0.15, y - (d.ty - d.y) * 0.15);
    ctx.stroke();
  }
}

/** A small palm for the question oasis (the same picture as the big ones, smaller). */
export function smallPalm(ctx, x, y, v, k, t) {
  put(ctx, palm(MAP.oasis, 'oasis', v), x, y, Math.sin(t * 1.2 + x) * 0.03, k);
}
export function star5(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + rot;
    const d = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

/** The weather, drawn on the screen itself (W, H in CSS pixels): snow that falls on the snow island. */
export function drawWeather(ctx, w, cam, dpr, t) {
  if (w.map !== 'snow') return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 70; i++) {
    const depth = 0.4 + rnd(i, 261) * 0.8;
    const x = (((rnd(i, 262) * cam.W + t * 22 * depth - cam.x * cam.z * depth * 0.6) % cam.W) + cam.W) % cam.W;
    const y = (((rnd(i, 263) * cam.H + t * 70 * depth - cam.y * cam.z * depth * 0.6) % cam.H) + cam.H) % cam.H;
    ell(ctx, x + Math.sin(t * 1.5 + i) * 6, y, 1.2 + depth * 1.6, 1.2 + depth * 1.6);
  }
}

// ---------------------------------------------------------------- a small view of a map, for the shelf

const PREVIEW = new Map();
/** A window onto the real field, with its landmark in the middle (so the shelf shows what the map really is). */
export function drawMapPreview(ctx, map, t, Wd, Hd, dpr = 1, locked = false) {
  const id = MAP[map] ? map : 'desert';
  let w = PREVIEW.get(id);
  if (!w) {
    // (a still world: the map's land, no snakes)
    let seed = 7;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    w = { map: id, land: null, snakes: [], R: CFG.R, t: 0 };
    w.land = makeLand(id, CFG.R, rng);
    PREVIEW.set(id, w);
  }
  const at = { desert: [570, -560], oasis: [0, 0], beach: [-200, 250], night: [-570, -560], snow: [300, -260] }[id];
  if (id === 'oasis' && w.land.river) {
    const p = riverPoint(w.land, 0.1);
    at[0] = p.x;
    at[1] = p.y;
  }
  w.t = t;
  if (w.land.sea) w.land.level = w.land.low - 380 + Math.sin(t * 0.7) * 60;
  const cam = { x: at[0], y: at[1], z: Wd / 760, W: Wd, H: Hd };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, Wd, Hd);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, Wd, Hd, 12);
  ctx.clip();
  ctx.setTransform(cam.z * dpr, 0, 0, cam.z * dpr, (Wd / 2 - cam.x * cam.z) * dpr, (Hd / 2 - cam.y * cam.z) * dpr);
  drawGround(ctx, w, cam, t, null);
  drawOver(ctx, w, cam, t, null);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (MAP[id].dark) {
    const g = ctx.createRadialGradient(Wd / 2, Hd / 2, Hd * 0.25, Wd / 2, Hd / 2, Hd * 0.85);
    g.addColorStop(0, 'rgba(6,8,26,0)');
    g.addColorStop(1, 'rgba(6,8,26,.9)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, Wd, Hd);
  }
  drawWeather(ctx, w, cam, dpr, t);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (locked) {
    ctx.fillStyle = 'rgba(20,16,40,.62)';
    ctx.fillRect(0, 0, Wd, Hd);
  }
  ctx.restore();
}
