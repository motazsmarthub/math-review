// ALL the drawing of Number Snake (canvas 2D, no picture files): the ground of each map, the snakes and their
// skins, food, question oases, the number fruits, the duel cards, the golden dhub, the storm and the night.
// Skins and maps are DATA (the tables below); the drawing code is shared by all of them.
import { CFG, radiusOf } from './rules.js';
import { W, ar } from './words.js';
import { LAND, ridgesOf, hillAt, rockSwell } from './land.js';
import { drawSnakeBody, cutGlow, setHill } from './skins.js';
import { MAP, drawGround, drawOver, darkness, nightLights, drawGlow, drawWeather, star5, smallPalm, drawFalcon } from './maps.js';

const TAU = Math.PI * 2;
const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
const cyc = (list, i) => list[((i % list.length) + list.length) % list.length];
// a steady "random" number from two whole numbers (for decor that must not flicker)
const hash = (i, j) => {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const FOOD_COLOURS = ['#e2574c', '#f2a03d', '#f7d154', '#7ac74f', '#5aa9e6', '#b377d9'];
// (24 Dec: no red and no green: a red or green fruit read as «wrong» or «right» before he had worked the number out)
const FRUIT_COLOURS = ['#f08a3c', '#a86be0', '#38a3e0', '#f2c84b'];

// (CFG.POLISH) a food as a glowing glass bead: drawn ONCE per colour into a small picture, then only copied, so a
// field with hundreds of foods costs no more than before. The bead is 1/2.6 of the picture; the rest is its glow.
const foodSprites = [];
function foodSprite(hue) {
  if (foodSprites[hue]) return foodSprites[hue];
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const col = FOOD_COLOURS[hue];
  const r = 32 / 2.6;
  const halo = g.createRadialGradient(32, 32, r * 0.6, 32, 32, 32);
  halo.addColorStop(0, col + 'aa');
  halo.addColorStop(1, col + '00');
  g.fillStyle = halo;
  g.fillRect(0, 0, 64, 64);
  const body = g.createRadialGradient(32 - r * 0.35, 32 - r * 0.4, r * 0.1, 32, 32, r);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.28, col);
  body.addColorStop(1, col);
  g.fillStyle = body;
  g.beginPath();
  g.arc(32, 32, r, 0, TAU);
  g.fill();
  // (a darker rim at the bottom, so it is round, not flat)
  const rim = g.createLinearGradient(0, 32 - r, 0, 32 + r);
  rim.addColorStop(0.55, 'rgba(0,0,0,0)');
  rim.addColorStop(1, 'rgba(40,10,0,.35)');
  g.fillStyle = rim;
  g.beginPath();
  g.arc(32, 32, r, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.beginPath();
  g.ellipse(32 - r * 0.32, 32 - r * 0.42, r * 0.32, r * 0.2, -0.5, 0, TAU);
  g.fill();
  foodSprites[hue] = c;
  return c;
}

// ---------------------------------------------------------------- small shared pieces

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A value (whole number, decimal or stacked fraction) centred at x, y. `size` is the height of a plain number. */
export function drawValue(ctx, val, x, y, size, colour, font) {
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  if (val.kind === 'frac') {
    const s = size * 0.74;
    ctx.font = `900 ${s}px ${font}`;
    ctx.fillText(ar(val.n), x, y - s * 0.56);
    ctx.fillText(ar(val.d), x, y + s * 0.62);
    ctx.fillRect(x - s * 0.52, y - size * 0.05, s * 1.04, size * 0.1);
  } else {
    ctx.font = `900 ${size}px ${font}`;
    ctx.fillText(val.text, x, y + size * 0.04);
  }
}

// ---------------------------------------------------------------- food, oases, fruits, the dhub

function drawFood(ctx, w, cam, t, faded) {
  const z = cam.z;
  const c0 = Math.floor((cam.x - cam.W / 2 / z) / CFG.CELL);
  const c1 = Math.floor((cam.x + cam.W / 2 / z) / CFG.CELL);
  const r0 = Math.floor((cam.y - cam.H / 2 / z) / CFG.CELL);
  const r1 = Math.floor((cam.y + cam.H / 2 / z) / CFG.CELL);
  ctx.globalAlpha = faded ? 0.22 : 1;
  for (let c = c0; c <= c1; c++) {
    for (let r = r0; r <= r1; r++) {
      const cell = w.cells.get(`${c},${r}`);
      if (!cell) continue;
      for (const f of cell) {
        const rad = f.big ? 8 + Math.min(6, f.v) : 5.5;
        const bob = Math.sin(t * 3 + f.x * 0.05) * 1.2;
        if (f.pearl) {
          // what the tide leaves: a pearl
          const gr = ctx.createRadialGradient(f.x - 3, f.y + bob - 3, 1, f.x, f.y + bob, 10);
          gr.addColorStop(0, '#ffffff');
          gr.addColorStop(0.6, '#f3e9f7');
          gr.addColorStop(1, '#c9b6d6');
          ctx.fillStyle = 'rgba(0,0,0,.15)';
          ctx.beginPath();
          ctx.ellipse(f.x + 2, f.y + 8, 9, 3.5, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = gr;
          ctx.beginPath();
          ctx.arc(f.x, f.y + bob, 10, 0, TAU);
          ctx.fill();
          continue;
        }
        if (f.star) {
          // what a fallen star leaves: small stars that turn and shine
          ctx.fillStyle = 'rgba(160,225,255,.3)';
          ctx.beginPath();
          ctx.arc(f.x, f.y + bob, 17, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#fff6b8';
          star5(ctx, f.x, f.y + bob, 12, t * 2 + f.x);
          continue;
        }
        if (CFG.POLISH) {
          const k = rad * 2.6 * (f.big ? 1 + 0.08 * Math.sin(t * 5 + f.x) : 1);
          ctx.drawImage(foodSprite(f.hue), f.x - k, f.y + bob - k, k * 2, k * 2);
          continue;
        }
        if (f.big) {
          ctx.fillStyle = 'rgba(255,255,255,.35)';
          ctx.beginPath();
          ctx.arc(f.x, f.y + bob, rad + 5, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = FOOD_COLOURS[f.hue];
        ctx.beginPath();
        ctx.arc(f.x, f.y + bob, rad, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)';
        ctx.beginPath();
        ctx.arc(f.x - rad * 0.3, f.y + bob - rad * 0.3, rad * 0.32, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

/** A question oasis: a pool among palms, with a ring of light so it is seen from far. */
function drawOasis(ctx, o, t, font, z) {
  const pulse = 1 + Math.sin(t * 3) * 0.06;
  ctx.fillStyle = 'rgba(255,224,90,.22)';
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r * 1.5 * pulse, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#ffd84a';
  ctx.lineWidth = 7;
  ctx.setLineDash([20, 14]);
  ctx.lineDashOffset = -t * 40;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r * pulse, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  // grass round the pool, then the water: pale at the edge, deep in the middle, with moving rings
  ctx.fillStyle = '#7fbf58';
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 2, o.r * 0.78, o.r * 0.62, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#a5d977';
  ctx.beginPath();
  ctx.ellipse(o.x - 4, o.y - 2, o.r * 0.7, o.r * 0.54, 0, 0, TAU);
  ctx.fill();
  const water = ctx.createRadialGradient(o.x - 8, o.y - 8, 4, o.x, o.y, o.r * 0.56);
  water.addColorStop(0, '#2f95cc');
  water.addColorStop(0.75, '#4fbfdc');
  water.addColorStop(1, '#a8e8ee');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y, o.r * 0.56, o.r * 0.42, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const life = (t * 0.5 + i * 0.5) % 1;
    ctx.globalAlpha = 1 - life;
    ctx.beginPath();
    ctx.ellipse(o.x, o.y, o.r * 0.5 * life, o.r * 0.38 * life, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  smallPalm(ctx, o.x - o.r * 0.62, o.y + o.r * 0.2, 0, 0.5, t);
  smallPalm(ctx, o.x + o.r * 0.64, o.y + o.r * 0.12, 1, 0.5, t);
  smallPalm(ctx, o.x + o.r * 0.05, o.y - o.r * 0.34, 0, 0.42, t);
  // the question mark and the oasis's name, upright and readable at any zoom
  const s = 1 / z;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#7a4b00';
  ctx.lineWidth = 5 * s;
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.font = `900 ${40 * s}px ${font}`;
  ctx.strokeText('؟', o.x, o.y + o.r * 0.3 + Math.sin(t * 4) * 3);
  ctx.fillText('؟', o.x, o.y + o.r * 0.3 + Math.sin(t * 4) * 3);
  ctx.font = `800 ${17 * s}px ${font}`;
  ctx.strokeText(W.oasis, o.x, o.y + o.r + 20 * s);
  ctx.fillText(W.oasis, o.x, o.y + o.r + 20 * s);
}

function drawFruit(ctx, f, t, font, z) {
  const age = Math.max(0, Math.min(1, (t - f.bornDraw) * 3));
  const r = (f.val.kind === 'frac' ? 40 : 35) * (0.4 + 0.6 * age);
  const y = f.y + Math.sin(t * 2.5 + f.id) * 3;
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  ctx.beginPath();
  ctx.ellipse(f.x + 4, f.y + r * 0.8, r * 0.9, r * 0.35, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = FRUIT_COLOURS[f.shape];
  ctx.beginPath();
  ctx.arc(f.x, y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.28)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // a leaf
  ctx.fillStyle = '#3f9a3f';
  ctx.beginPath();
  ctx.ellipse(f.x + r * 0.25, y - r * 0.98, r * 0.3, r * 0.14, -0.6, 0, TAU);
  ctx.fill();
  // the number on a white plate, big and dark
  ctx.fillStyle = '#fffdf5';
  ctx.beginPath();
  ctx.arc(f.x, y, r * 0.78, 0, TAU);
  ctx.fill();
  // (never smaller than 22 screen pixels, whatever the zoom)
  const size = Math.max(r * 0.92, 24 / z);
  drawValue(ctx, f.val, f.x, y, f.val.kind === 'int' && f.val.text.length > 2 ? size * 0.78 : size, '#2a1a3a', font);
}

function drawDhub(ctx, g, t) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.a);
  const step = Math.sin(t * (g.run ? 26 : 9));
  ctx.fillStyle = 'rgba(255,220,90,.3)';
  ctx.beginPath();
  ctx.arc(0, 0, 46 + Math.sin(t * 6) * 4, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#a8760e';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  // four legs
  for (const [lx, side] of [[10, 1], [10, -1], [-12, 1], [-12, -1]]) {
    const sw = step * 7 * side * (lx > 0 ? 1 : -1);
    ctx.beginPath();
    ctx.moveTo(lx, side * 9);
    ctx.lineTo(lx + sw, side * 22);
    ctx.stroke();
  }
  // the fat spiny tail
  ctx.fillStyle = '#d9a21c';
  ctx.beginPath();
  ctx.moveTo(-16, -9);
  ctx.quadraticCurveTo(-34, step * 5 - 8, -46, step * 9);
  ctx.quadraticCurveTo(-34, step * 5 + 8, -16, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a0c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-20 - i * 6, -8 + i * 1.2 + step * i);
    ctx.lineTo(-20 - i * 6, 8 - i * 1.2 + step * i);
    ctx.stroke();
  }
  // body and head
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.ellipse(-2, 0, 20, 13, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f7d251';
  ctx.beginPath();
  ctx.ellipse(21, 0, 11, 9, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#2a1a05';
  ctx.beginPath();
  ctx.arc(24, -5, 2.2, 0, TAU);
  ctx.arc(24, 5, 2.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- the boss's signs on the ground, and its venom

/** Where a boss under the ground will come up: a ring that follows the pupil (broken, flashing), then stands still (solid). */
function bossRing(ctx, s, t) {
  const m = s.mark;
  if (!m) return;
  const R = CFG.BOSS_ERUPT_R;
  // the ground heaves over it
  ctx.fillStyle = 'rgba(60,40,20,.22)';
  for (let i = 0; i < 5; i++) {
    const a = t * 2.3 + i * 1.26;
    ctx.beginPath();
    ctx.ellipse(m.x + Math.cos(a) * R * 0.35, m.y + Math.sin(a * 1.3) * R * 0.3, 20 + 6 * Math.sin(t * 9 + i), 10, a, 0, TAU);
    ctx.fill();
  }
  if (s.locked) {
    ctx.fillStyle = `rgba(255,30,30,${0.34 + 0.12 * Math.sin(t * 30)})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, R, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = s.locked ? 'rgba(255,40,40,.95)' : `rgba(255,40,40,${0.45 + 0.3 * Math.sin(t * 18)})`;
  ctx.lineWidth = s.locked ? 7 : 5;
  ctx.setLineDash(s.locked ? [] : [22, 16]);
  ctx.lineDashOffset = -t * 90;
  ctx.beginPath();
  ctx.arc(m.x, m.y, R, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
}
/** Where its venom will fly: thin red lines from its head (flashing while it still turns, solid once locked). */
function bossLines(ctx, s, t) {
  const ring = s.move === 'burst';
  const n = ring ? CFG.BOSS_BURST_N : CFG.BOSS_SPIT_N;
  const len = CFG.BOSS_SHOT_SPEED * CFG.BOSS_SHOT_S;
  const a0 = s.locked ? 0.6 : 0.24 + 0.18 * Math.sin(t * 22);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = ring ? s.spitA + (i / n) * TAU : s.a + (n > 1 ? i / (n - 1) - 0.5 : 0) * CFG.BOSS_SPIT_FAN;
    const ex = s.x + Math.cos(a) * len;
    const ey = s.y + Math.sin(a) * len;
    const g = ctx.createLinearGradient(s.x, s.y, ex, ey);
    g.addColorStop(0, `rgba(255,30,30,${a0})`);
    g.addColorStop(1, 'rgba(255,30,30,0)');
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
}
/** A red lane on the ground from (x, y) towards a, fading with distance (flashing until locked). */
function lane(ctx, x, y, a, len, alpha, colour = '255,30,30') {
  const ex = x + Math.cos(a) * len;
  const ey = y + Math.sin(a) * len;
  const g = ctx.createLinearGradient(x, y, ex, ey);
  g.addColorStop(0, `rgba(${colour},${alpha})`);
  g.addColorStop(1, `rgba(${colour},0)`);
  ctx.strokeStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(ex, ey);
  ctx.stroke();
}
/** The map's own boss move, shown on the ground: first where it WILL happen (flashing, then solid), then as it happens. */
function bossSpecial(ctx, s, t, now) {
  const sp = s.spec;
  const on = now >= sp.fireAt;
  const a0 = s.locked ? 0.6 : 0.24 + 0.18 * Math.sin(t * 22);
  ctx.lineCap = 'round';
  if (sp.kind === 'whirl') {
    // the sand turns round it: a wide ring, and arms of sand winding in
    const R = CFG.BOSS_WHIRL_R;
    ctx.fillStyle = on ? 'rgba(150,105,50,.2)' : `rgba(255,40,40,${a0 * 0.16})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, R, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 9;
    for (let i = 0; i < 6; i++) {
      const turn = t * (on ? 3.4 : 1.2) + (i / 6) * TAU;
      ctx.strokeStyle = on ? `rgba(120,80,35,${0.5 - i * 0.03})` : `rgba(160,110,55,.3)`;
      ctx.beginPath();
      for (let k = 0; k <= 14; k++) {
        const u = k / 14;
        const rr = R * (1 - u * 0.86);
        const aa = turn + u * 2.6;
        ctx.lineTo(s.x + Math.cos(aa) * rr, s.y + Math.sin(aa) * rr);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = on || s.locked ? 'rgba(255,40,40,.95)' : `rgba(255,40,40,${0.45 + 0.3 * Math.sin(t * 18)})`;
    ctx.lineWidth = on || s.locked ? 7 : 5;
    ctx.setLineDash(on || s.locked ? [] : [26, 18]);
    ctx.lineDashOffset = -t * 110;
    ctx.beginPath();
    ctx.arc(s.x, s.y, R, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (sp.kind === 'spiral') {
    // two arms, turning: where the spray is about to go
    ctx.lineWidth = 8;
    const turn = sp.a0 + Math.max(0, now - sp.fireAt) * CFG.BOSS_SPIRAL_TURN;
    for (let arm = 0; arm < 2; arm++) {
      lane(ctx, s.x, s.y, turn + arm * Math.PI, 420, on ? 0.5 : a0);
      // (and, fainter, where it turns to next)
      lane(ctx, s.x, s.y, turn + arm * Math.PI + 0.5, 320, (on ? 0.5 : a0) * 0.4);
    }
  } else if (sp.kind === 'wave') {
    // the lanes of the wall, all but the gap (then, fainter, of the second wall)
    const N = CFG.BOSS_WAVE_N;
    const a = sp.n > 0 ? sp.a : s.a;
    const x0 = sp.n > 0 ? sp.x : s.x;
    const y0 = sp.n > 0 ? sp.y : s.y;
    const gap = sp.n === 0 ? sp.gap : sp.n === 1 ? sp.gap2 : -9;
    ctx.lineWidth = 7;
    for (let i = 0; i < N && gap > -9; i++) {
      const off = (i - (N - 1) / 2) * CFG.BOSS_WAVE_GAP;
      const x = x0 + Math.cos(a) * 30 - Math.sin(a) * off;
      const y = y0 + Math.sin(a) * 30 + Math.cos(a) * off;
      if (i === gap || i === gap + 1) lane(ctx, x, y, a, 620, 0.28, '90,255,120');
      else lane(ctx, x, y, a, 620, sp.n === 1 ? 0.5 : a0);
    }
  } else if (sp.kind === 'stars') {
    for (const m of sp.marks) {
      if (m.done) continue;
      const left = m.at - now;
      const hot = left < 0.4;
      const R = CFG.BOSS_STAR_R;
      if (hot) {
        ctx.fillStyle = `rgba(255,30,30,${0.34 + 0.12 * Math.sin(t * 30)})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, R, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = hot ? 'rgba(255,40,40,.95)' : `rgba(255,40,40,${0.45 + 0.3 * Math.sin(t * 18)})`;
      ctx.lineWidth = hot ? 7 : 5;
      ctx.setLineDash(hot ? [] : [20, 14]);
      ctx.lineDashOffset = -t * 90;
      ctx.beginPath();
      ctx.arc(m.x, m.y, R, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      // the star itself, coming down its slanted path
      if (left < 0.9) {
        const u = Math.max(0, left / 0.9);
        const sx = m.x + u * 260;
        const sy = m.y - u * 520;
        const g = ctx.createLinearGradient(sx + 60, sy - 120, sx, sy);
        g.addColorStop(0, 'rgba(255,240,170,0)');
        g.addColorStop(1, 'rgba(255,240,170,.9)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(sx + 60, sy - 120);
        ctx.lineTo(sx, sy);
        ctx.stroke();
        ctx.fillStyle = '#fff6c8';
        ctx.beginPath();
        ctx.arc(sx, sy, 10, 0, TAU);
        ctx.fill();
      }
    }
  } else if (sp.kind === 'frost' && !on) {
    // a wide fan of cold: pale blue lanes
    const N = CFG.BOSS_FROST_N;
    ctx.lineWidth = 8;
    for (let i = 0; i < N; i++) lane(ctx, s.x, s.y, s.a + (i / (N - 1) - 0.5) * CFG.BOSS_FROST_FAN, CFG.BOSS_SHOT_SPEED * CFG.BOSS_SHOT_S, a0 + 0.15, '120,200,255');
  }
}
/** The venom in the air: bright green balls with a dark edge (seen on sand, grass, snow and in the dark), each with a tail. */
function drawShots(ctx, w, t) {
  for (const q of w.shots) {
    const a = Math.atan2(q.vy, q.vx);
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(a);
    // (his own venom, from a boss power, is gold; frost is blue either way)
    const gold = q.mine && !q.ice;
    ctx.fillStyle = q.ice ? 'rgba(170,225,255,.45)' : gold ? 'rgba(255,210,60,.4)' : 'rgba(120,255,60,.35)';
    ctx.beginPath();
    ctx.moveTo(4, -8);
    ctx.lineTo(-44, 0);
    ctx.lineTo(4, 8);
    ctx.fill();
    ctx.fillStyle = q.ice ? '#12324a' : gold ? '#4a3208' : '#16330a';
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = q.ice ? '#9fdcff' : gold ? '#ffd23c' : '#8dff3a';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#efffc4';
    ctx.beginPath();
    ctx.arc(2.5, -2.5 + Math.sin(t * 30) * 0.6, 3.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

/** The pupil's boss power while it works: the whirl's turning sand round him, the rings where his stars will land. */
function drawPower(ctx, w, t) {
  const p = w.power;
  const me = w.snakes[0];
  if (p.kind === 'whirl') {
    const R = CFG.POWER_WHIRL_R;
    ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + (i * TAU) / 4;
      ctx.strokeStyle = 'rgba(255,215,120,.45)';
      ctx.beginPath();
      ctx.arc(me.x, me.y, R * (0.4 + 0.15 * i), a, a + 1.6);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,215,120,.3)';
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(me.x, me.y, R, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (p.kind === 'stars' && p.marks) {
    for (const m of p.marks) {
      if (m.done) continue;
      const left = Math.max(0, m.at - w.t);
      ctx.strokeStyle = `rgba(255,220,90,${0.5 + 0.4 * Math.sin(t * 20)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, CFG.BOSS_STAR_R, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,90,.25)';
      ctx.beginPath();
      ctx.arc(m.x, m.y, CFG.BOSS_STAR_R * (1 - Math.min(1, left / 1.1)), 0, TAU);
      ctx.fill();
    }
  }
}

// ---------------------------------------------------------------- a snake (its look is in skins.js)

export function drawSnake(ctx, s, t, o = {}) {
  s.fade = null;
  if (o.boss) {
    const now = o.now || 0;
    if (s.mode === 'under') {
      // under the ground: only the ring where it will come up (and, for a moment, the body sinking away)
      bossRing(ctx, s, t);
      s.fade = 1 - (now - (s.wentDown || 0)) / 0.4;
      if (s.fade <= 0) return;
    } else if (s.mode === 'leave') {
      // its time is up: it fades as it goes
      s.fade = Math.max(0, 1 - (now - (s.left || 0)) / CFG.BOSS_LEAVE_S);
    }
    if (s.mode === 'spit') bossLines(ctx, s, t);
    if (s.mode === 'special' && s.spec) bossSpecial(ctx, s, t, now);
    if (s.mode === 'roar') {
      // the roar between two stages: rings of sound go out from its head
      const u = Math.max(0, Math.min(1, (now - (s.roarAt || 0)) / CFG.BOSS_ROAR_S));
      for (let i = 0; i < 3; i++) {
        const q = (u * 1.6 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(255,${s.stage === 3 ? 235 : 150},60,${(1 - q) * 0.8})`;
        ctx.lineWidth = 9 * (1 - q) + 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 30 + q * 230, 0, TAU);
        ctx.stroke();
      }
    }
    if (s.mode === 'aim' || s.mode === 'dash') {
      // the lane it will dash down (aiming), or is dashing down: a red band from its head
      const len = CFG.SPEED * CFG.BOSS_DASH * (s.dashS || CFG.BOSS_DASH_S) + 40;
      const wd = radiusOf(s.L) * 1.5;
      const ex = s.x + Math.cos(s.a) * len;
      const ey = s.y + Math.sin(s.a) * len;
      const lane = ctx.createLinearGradient(s.x, s.y, ex, ey);
      // (flashing while it still follows him, solid once it is locked: that is the moment to step out)
      const a = s.mode === 'aim' ? (s.locked ? 0.62 : 0.26 + 0.2 * Math.sin(t * 22)) : 0.22;
      lane.addColorStop(0, `rgba(255,30,30,${a})`);
      lane.addColorStop(1, 'rgba(255,30,30,0)');
      ctx.fillStyle = lane;
      ctx.beginPath();
      ctx.moveTo(s.x - Math.sin(s.a) * wd, s.y + Math.cos(s.a) * wd);
      ctx.lineTo(ex - Math.sin(s.a) * wd * 0.5, ey + Math.cos(s.a) * wd * 0.5);
      ctx.lineTo(ex + Math.sin(s.a) * wd * 0.5, ey - Math.cos(s.a) * wd * 0.5);
      ctx.lineTo(s.x + Math.sin(s.a) * wd, s.y - Math.cos(s.a) * wd);
      ctx.closePath();
      ctx.fill();
    }
    // the boss: a red glow under the whole body, beating (white-hot while it aims, dim while it is tired)
    ctx.globalAlpha = s.fade == null ? 1 : s.fade;
    // (its stage is seen on it: red, then orange and beating faster, then white-hot and flickering)
    const st = s.stage || 1;
    const calm = st === 1 ? `rgba(255,40,40,${0.2 + 0.1 * Math.sin(t * 7)})` : st === 2 ? `rgba(255,120,20,${0.3 + 0.14 * Math.sin(t * 12)})` : `rgba(255,${200 + 55 * Math.sin(t * 31)},120,${0.4 + 0.16 * Math.sin(t * 23)})`;
    ctx.strokeStyle = s.mode === 'roar' ? `rgba(255,255,255,${0.55 + 0.35 * Math.sin(t * 40)})` : s.mode === 'aim' || s.mode === 'spit' ? `rgba(255,${120 + 120 * Math.sin(t * 22)},90,.5)` : s.mode === 'tired' ? 'rgba(120,120,160,.25)' : calm;
    ctx.lineWidth = radiusOf(s.L) * 2 + 26 + (st - 1) * 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    for (let i = 2; i < s.pts.length; i += 3) ctx.lineTo(s.pts[i].x, s.pts[i].y);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // A right answer: the snake swells and shrinks three times, each swell a little smaller, wrapped in a gold
  // glow that fades (CFG.GROW_FX). He sees and hears that he grew; no line has to tell him.
  s.swell = 1;
  if (CFG.GROW_FX && s.growT > 0) {
    const u = 1 - s.growT / CFG.GROW_S;
    const pump = Math.sin(u * Math.PI * 6) > 0 ? 1 : 0.3;
    s.swell = 1 + 0.55 * pump * (1 - u * 0.7);
    ctx.strokeStyle = `rgba(255,214,70,${0.55 * (1 - u)})`;
    ctx.lineWidth = radiusOf(s.L) * 2 * s.swell + 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    for (let i = 2; i < s.pts.length; i += 3) ctx.lineTo(s.pts[i].x, s.pts[i].y);
    ctx.stroke();
  }
  drawSnakeBody(ctx, s, t);
  // (a boss that is sinking away or leaving shows nothing over its head)
  if (s.fade != null) return;
  const r = radiusOf(s.L);
  if (CFG.HIT_CLEAR) {
    // DESIGN §22: his head is the one place that must be kept safe. In the boss fight a ring beats round it;
    // a hurt head (his, or a computer snake's caught by his power) blinks red.
    if (o.weak) {
      const beat = 0.5 + 0.5 * Math.sin(t * 6);
      ctx.strokeStyle = `rgba(255,60,70,${0.45 + 0.4 * beat})`;
      ctx.lineWidth = 3 + 2 * beat;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 1.45 + 6 + beat * 4, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (s.hurtT > 0 && Math.sin(t * 40) > -0.2) {
      ctx.fillStyle = `rgba(255,30,40,${0.35 + 0.35 * (s.hurtT / CFG.HURT_S)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 1.25, 0, TAU);
      ctx.fill();
    }
  }
  // upright things over the head: the crown, the name, the duel card
  const z = o.z || 1;
  const k = 1 / z;
  let top = s.y - r * 1.5;
  if (o.king) {
    const cw = 15 * k;
    ctx.fillStyle = '#ffd23c';
    ctx.strokeStyle = '#8a5a0c';
    ctx.lineWidth = 2 * k;
    ctx.beginPath();
    ctx.moveTo(s.x - cw, top);
    ctx.lineTo(s.x - cw, top - 13 * k);
    ctx.lineTo(s.x - cw / 2, top - 6 * k);
    ctx.lineTo(s.x, top - 16 * k);
    ctx.lineTo(s.x + cw / 2, top - 6 * k);
    ctx.lineTo(s.x + cw, top - 13 * k);
    ctx.lineTo(s.x + cw, top);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    top -= 20 * k;
  }
  if (s.card) {
    const cw = (s.card.kind === 'frac' ? 46 : 58) * k;
    const ch = (s.card.kind === 'frac' ? 62 : 46) * k;
    ctx.fillStyle = '#fffdf5';
    ctx.strokeStyle = o.mine ? '#e8a400' : '#2a1a3a';
    ctx.lineWidth = (o.mine ? 5 : 3) * k;
    roundRect(ctx, s.x - cw / 2, top - ch, cw, ch, 9 * k);
    ctx.fill();
    ctx.stroke();
    drawValue(ctx, s.card, s.x, top - ch / 2, 30 * k, '#2a1a3a', o.font);
    top -= ch + 4 * k;
  }
  if (o.bounty) {
    // a price on its head: a gold coin with the price on it, and rays that turn
    const cy = top - 19 * k + Math.sin(t * 5) * 2 * k;
    ctx.strokeStyle = 'rgba(255,210,60,.85)';
    ctx.lineWidth = 3 * k;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + t * 1.4;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * 21 * k, cy + Math.sin(a) * 21 * k);
      ctx.lineTo(s.x + Math.cos(a) * 28 * k, cy + Math.sin(a) * 28 * k);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd23c';
    ctx.strokeStyle = '#8a5a0c';
    ctx.lineWidth = 3 * k;
    ctx.beginPath();
    ctx.arc(s.x, cy, 17 * k, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(s.x - 5 * k, cy - 6 * k, 5 * k, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#5a3a00';
    ctx.font = `900 ${17 * k}px ${o.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ar(o.bounty), s.x, cy + 1 * k);
    top -= 42 * k;
  }
  if (o.boss && s.mode === 'tired') {
    // tired after its dash: small stars go round its head (now is the time to cut across its way)
    ctx.fillStyle = '#ffe14a';
    for (let i = 0; i < 3; i++) {
      const a = t * 5 + (i / 3) * TAU;
      star5(ctx, s.x + Math.cos(a) * 20 * k, top + 4 * k + Math.sin(a) * 6 * k, 6 * k, a);
    }
    top -= 12 * k;
  }
  if (o.boss) {
    // its hearts: one is lost each time its head meets the pupil's body WHILE IT IS DIZZY. The rest of the time
    // they are behind a grey guard (it cannot be hurt); dizzy, they stand free and beat.
    const hn = s.heartsMax || CFG.BOSS_HEARTS;
    const open = s.mode === 'tired' || !CFG.BOSS_ONLY_DIZZY;
    if (!open) {
      ctx.fillStyle = 'rgba(70,78,96,.82)';
      ctx.strokeStyle = 'rgba(225,232,245,.9)';
      ctx.lineWidth = 1.5 * k;
      roundRect(ctx, s.x - (hn * 17 * k) / 2 - 5 * k, top - 20 * k, hn * 17 * k + 10 * k, 22 * k, 8 * k);
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i < hn; i++) {
      const hx = s.x + (i - (hn - 1) / 2) * 17 * k;
      const hy = top - 9 * k;
      const u = (open ? 7 + Math.sin(t * 12) * 1.2 : 6) * k;
      ctx.globalAlpha = open ? 1 : 0.6;
      ctx.fillStyle = i < (s.hearts || 0) ? '#ff3b4e' : 'rgba(40,20,30,.55)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5 * k;
      ctx.beginPath();
      ctx.moveTo(hx, hy + u * 0.9);
      ctx.bezierCurveTo(hx - u * 1.5, hy - u * 0.2, hx - u * 0.7, hy - u * 1.2, hx, hy - u * 0.4);
      ctx.bezierCurveTo(hx + u * 0.7, hy - u * 1.2, hx + u * 1.5, hy - u * 0.2, hx, hy + u * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    top -= 22 * k;
    if (CFG.BOSS_STAGES) {
      // its stage: three flames over its hearts, lit one by one
      const st = s.stage || 1;
      for (let i = 0; i < 3; i++) {
        const fx = s.x + (1 - i) * 15 * k;
        const fy = top - 2 * k;
        const lit = i < st;
        const u = (lit ? 6.5 + Math.sin(t * 14 + i) * 1 : 5) * k;
        ctx.fillStyle = lit ? ['#ffd23c', '#ff8a1f', '#ff3b2e'][i] : 'rgba(40,20,30,.5)';
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.lineWidth = 1.3 * k;
        ctx.beginPath();
        ctx.moveTo(fx, fy - u * 1.5);
        ctx.quadraticCurveTo(fx + u * 1.1, fy - u * 0.2, fx, fy + u * 0.5);
        ctx.quadraticCurveTo(fx - u * 1.1, fy - u * 0.2, fx, fy - u * 1.5);
        ctx.fill();
        ctx.stroke();
      }
      top -= 16 * k;
    }
  }
  if (o.boss && o.name) {
    // the boss's name on a dark red plate
    ctx.font = `900 ${18 * k}px ${o.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    const tw = ctx.measureText(o.name).width + 22 * k;
    ctx.fillStyle = '#8f1010';
    ctx.strokeStyle = '#ffd23c';
    ctx.lineWidth = 2.5 * k;
    roundRect(ctx, s.x - tw / 2, top - 28 * k, tw, 26 * k, 9 * k);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(o.name, s.x, top - 14 * k);
  } else if (o.name) {
    ctx.font = `800 ${15 * k}px ${o.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.direction = 'rtl';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 4 * k;
    ctx.strokeText(o.name, s.x, top);
    ctx.fillStyle = '#2a1a3a';
    ctx.fillText(o.name, s.x, top);
  }
}

// ---------------------------------------------------------------- the whole scene

let darkLayer = null;

/**
 * Draw the world. cam = { x, y, z, W, H } (W, H in CSS pixels), dpr the pixel ratio.
 * o = { t, me, font, kingId, particles(ctx) }.
 */
export function drawWorld(ctx, w, cam, dpr, o) {
  const m = MAP[w.map] || MAP.desert;
  // (the snakes are drawn on this field's hills: see LAND.HILLS)
  const hills = LAND.HILLS && ridgesOf(w.land).length ? (x, y) => hillAt(w.land, x, y) : null;
  // (a snake big enough to go over the rocks lies ON them: where its body crosses one it swells a little and is
  // lit and shaded like over a small hill, so it reads as too big for that rock: CFG.ROCK_OVER, s.overRock)
  const rocky = CFG.ROCK_OVER && LAND.ROCKS
    ? (x, y) => {
        const r = rockSwell(w.land, x, y);
        const h = hills ? hills(x, y) : 0;
        return Math.abs(r) > Math.abs(h) ? r : h;
      }
    : null;
  setHill(hills, LAND.HILL_SWELL);
  const z = cam.z;
  const t = o.t;
  ctx.setTransform(z * dpr, 0, 0, z * dpr, (cam.W / 2 - cam.x * z) * dpr, (cam.H / 2 - cam.y * z) * dpr);
  drawGround(ctx, w, cam, t, o.me);
  const raining = w.event && w.event.type === 'rain';
  drawFood(ctx, w, cam, t, raining && w.event.phase === 'run');
  for (const oa of w.oases) drawOasis(ctx, oa, t, o.font, z);

  const viewR = Math.hypot(cam.W, cam.H) / 2 / z;
  // dead first is not needed: only the living are drawn, shortest first so big ones lie on top
  const order = w.snakes.filter((s) => s.alive).sort((a, b) => a.L - b.L);
  for (const s of order) {
    const far = Math.hypot(s.x - cam.x, s.y - cam.y);
    const mid = s.pts[s.pts.length >> 1] || s;
    const tail = s.pts[s.pts.length - 1] || s;
    if (far > viewR + 120 && Math.hypot(mid.x - cam.x, mid.y - cam.y) > viewR + 120 && Math.hypot(tail.x - cam.x, tail.y - cam.y) > viewR + 120) continue;
    if (rocky) setHill(s.overRock ? rocky : hills, LAND.HILL_SWELL);
    drawSnake(ctx, s, t, { z, font: o.font, king: s.id === o.kingId, mine: o.me === s, weak: !!o.fight && o.me === s, name: s.bot && !w.attract ? s.name : '', boss: !!s.boss, bounty: w.bounty && w.bounty.id === s.id ? w.bounty.value : 0, now: w.t });
  }
  if (rocky) setHill(hills, LAND.HILL_SWELL);
  if (w.shots && w.shots.length) drawShots(ctx, w, t);
  if (w.power) drawPower(ctx, w, t);

  if (w.runaway) drawDhub(ctx, w.runaway, t);
  // what stands tall (palm crowns, bushes, tents): the snakes pass under it
  drawOver(ctx, w, cam, t, o.me);
  // the numbers of the rain are over the tree tops: a number he cannot read is not a question (24 Dec)
  for (const f of w.fruits) {
    if (f.bornDraw == null) f.bornDraw = t;
    drawFruit(ctx, f, t, o.font, z);
  }
  // the pupil's falcon flies above everything
  if (w.falcon) drawFalcon(ctx, w.falcon, t);
  if (o.particles) o.particles(ctx);

  // the night map: darkness with a circle of light round the pupil; oases and fruits glow from far
  const dark = m.dark && o.me ? darkness(w) : 0;
  if (dark > 0) {
    if (!darkLayer) darkLayer = document.createElement('canvas');
    const d = darkLayer;
    if (d.width !== ctx.canvas.width || d.height !== ctx.canvas.height) {
      d.width = ctx.canvas.width;
      d.height = ctx.canvas.height;
    }
    const g = d.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, d.width, d.height);
    g.fillStyle = `rgba(6,8,26,${0.9 * dark})`;
    g.fillRect(0, 0, d.width, d.height);
    g.globalCompositeOperation = 'destination-out';
    g.setTransform(z * dpr, 0, 0, z * dpr, (cam.W / 2 - cam.x * z) * dpr, (cam.H / 2 - cam.y * z) * dpr);
    const hole = (x, y, r) => {
      const gr = g.createRadialGradient(x, y, r * 0.35, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,1)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
    hole(o.me.x, o.me.y, 300);
    if (w.falcon) hole(w.falcon.x, w.falcon.y, 70);
    nightLights(w, t, hole);
    for (const oa of w.oases) hole(oa.x, oa.y, 150);
    for (const f of w.fruits) hole(f.x, f.y, 80);
    if (w.runaway) hole(w.runaway.x, w.runaway.y, 90);
    for (const s of w.snakes) if (s.alive && s.card) hole(s.x, s.y - 40 / z, 90);
    // the boss, its ring and its venom are seen in the dark (a fight nobody can see is no fight)
    const bs = w.boss && w.boss.snake;
    if (bs && bs.alive) {
      if (bs.mode === 'under' && bs.mark) hole(bs.mark.x, bs.mark.y, 170);
      else hole(bs.x, bs.y, 190);
    }
    for (const q of w.shots || []) hole(q.x, q.y, 60);
    // a skin that shines is seen in the dark, the whole length of it
    for (const s of w.snakes) if (s.alive && Math.hypot(s.x - cam.x, s.y - cam.y) < viewR + 700) cutGlow(g, s);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(d, 0, 0);
    // eyes in the dark: every other snake's head shows as two small lights
    ctx.setTransform(z * dpr, 0, 0, z * dpr, (cam.W / 2 - cam.x * z) * dpr, (cam.H / 2 - cam.y * z) * dpr);
    ctx.fillStyle = `rgba(255,233,138,${dark})`;
    for (const s of w.snakes) {
      if (!s.alive || s === o.me) continue;
      const r = radiusOf(s.L);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(s.a) * r * 0.38 - Math.sin(s.a) * side * r * 0.52, s.y + Math.sin(s.a) * r * 0.38 + Math.cos(s.a) * side * r * 0.52, Math.max(2.5, r * 0.2), 0, TAU);
        ctx.fill();
      }
    }
  }
  if (m.dark) {
    ctx.setTransform(z * dpr, 0, 0, z * dpr, (cam.W / 2 - cam.x * z) * dpr, (cam.H / 2 - cam.y * z) * dpr);
    drawGlow(ctx, w, cam, t);
  }
  if (CFG.POLISH) drawGrade(ctx, w, cam, dpr, m);
  drawWeather(ctx, w, cam, dpr, t);
  drawHunt(ctx, w, cam, dpr, o);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

/**
 * (CFG.POLISH) The light over the whole screen: soft sunlight from the top left and darker edges (a vignette), so the
 * field has depth like a finished game. Two gradients, made once per screen size and map, then only filled.
 */
let grade = null;
function drawGrade(ctx, w, cam, dpr, m) {
  const key = cam.W + 'x' + cam.H + w.map;
  if (!grade || grade.key !== key || grade.ctx !== ctx) {
    const W2 = cam.W;
    const H2 = cam.H;
    const cold = w.map === 'snow';
    const sun = ctx.createRadialGradient(W2 * 0.25, -H2 * 0.15, 0, W2 * 0.25, -H2 * 0.15, Math.max(W2, H2) * 1.05);
    sun.addColorStop(0, cold ? 'rgba(235,248,255,.22)' : 'rgba(255,240,200,.24)');
    sun.addColorStop(1, 'rgba(255,240,200,0)');
    const edge = ctx.createRadialGradient(W2 / 2, H2 / 2, Math.min(W2, H2) * 0.38, W2 / 2, H2 / 2, Math.hypot(W2, H2) * 0.58);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, cold ? 'rgba(20,40,80,.3)' : m.dark ? 'rgba(0,0,20,.35)' : 'rgba(70,32,6,.32)');
    grade = { key, ctx, sun, edge, dark: !!m.dark };
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!grade.dark) {
    ctx.fillStyle = grade.sun;
    ctx.fillRect(0, 0, cam.W, cam.H);
  }
  ctx.fillStyle = grade.edge;
  ctx.fillRect(0, 0, cam.W, cam.H);
}

/** On the screen itself: the red edge of a boss's attack, and arrows to a boss or a bounty that is out of view. */
function drawHunt(ctx, w, cam, dpr, o) {
  if (!w.boss && !w.bounty) return;
  const t = o.t;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (w.boss && w.boss.phase !== 'leave') {
    const g = ctx.createRadialGradient(cam.W / 2, cam.H / 2, Math.min(cam.W, cam.H) * 0.42, cam.W / 2, cam.H / 2, Math.hypot(cam.W, cam.H) * 0.56);
    g.addColorStop(0, 'rgba(210,20,20,0)');
    g.addColorStop(1, `rgba(210,20,20,${0.26 + 0.12 * Math.sin(t * 6)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cam.W, cam.H);
  }
  const arrow = (s, fill, edge) => {
    const dx = (s.x - cam.x) * cam.z;
    const dy = (s.y - cam.y) * cam.z;
    const hw = cam.W / 2 - 34;
    const hh = cam.H / 2 - 34;
    if (Math.abs(dx) < hw && Math.abs(dy) < hh) return;
    const k = Math.min(hw / Math.abs(dx || 1), hh / Math.abs(dy || 1));
    const a = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(cam.W / 2 + dx * k, cam.H / 2 + dy * k);
    ctx.rotate(a);
    ctx.scale(1 + 0.12 * Math.sin(t * 8), 1 + 0.12 * Math.sin(t * 8));
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-10, -15);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-10, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  if (w.boss && w.boss.phase !== 'leave' && w.boss.snake && w.boss.snake.alive) arrow(w.boss.snake.mode === 'under' && w.boss.snake.mark ? w.boss.snake.mark : w.boss.snake, '#e02020', '#ffffff');
  const holder = w.bounty ? w.snakes[w.bounty.id] : null;
  if (holder && holder.alive && holder !== o.me) arrow(holder, '#ffd23c', '#7a4b00');
}

// ---------------------------------------------------------------- small pictures for the shelves

/** A snake wearing a skin, winding across a small canvas (animated by t). */
export function drawSkinPreview(ctx, skin, t, Wd, Hd, dpr = 1, locked = false) {
  setHill(null);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, Wd, Hd);
  const L = 70;
  const r = radiusOf(L);
  const k = Math.min(Wd / 250, Hd / 110);
  const pts = [];
  const n = 34;
  const hx = 84;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    pts.push({ x: hx - u * 166, y: Math.sin(u * 7 - t * 3) * 20 * (0.4 + u * 0.6) });
  }
  const head = pts.shift();
  const a = Math.atan2(head.y - pts[0].y, head.x - pts[0].x);
  ctx.save();
  ctx.translate(Wd / 2, Hd / 2);
  ctx.scale(k, k);
  drawSnake(ctx, { x: head.x, y: head.y, a, ta: a, L, pts, skin, id: 1, slowT: 0, shieldT: 0, moving: 0 }, t, { z: k });
  ctx.restore();
  void r;
  if (locked) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(20,16,40,${locked === true ? 0.72 : locked})`;
    ctx.fillRect(0, 0, Wd, Hd);
    ctx.globalCompositeOperation = 'source-over';
  }
}
