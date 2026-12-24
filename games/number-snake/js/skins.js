// The snakes' looks (canvas 2D, no picture files). Every skin is DATA in the table below; the drawing code is
// shared by all of them, so a new skin is one more row.
//
// A skin:
//   head, outline      colours of the head, and of the dark line round the body
//   col(c, t, n)       the colour of body band c (0 = at the head) of n bands; t = time, for skins that move
//   over: [...]        what is drawn on top of the body (see overlay() for the kinds)
// The finer skins (his note, 13 Dec: slick, deadly, beautiful, bright) may add:
//   back: {colour, w}  a narrower stripe down the back, so `col` shows only along the sides
//   glow: [r,g,b]      a light round the whole body ('hue' = it changes colour); such a skin is seen in the dark
//   ridge: {...}       plates or spikes along the spine
//   headKind           'round' (default), 'viper' (arrow-shaped) or 'dragon' (long snout)
//   horns, frill, eyes, lid, fangs, whiskers, crest, hood, lip, rim, headMark, tail, motes: see the parts below
import { CFG, radiusOf, angDiff } from './rules.js';

const TAU = Math.PI * 2;
const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
const cyc = (list, i) => list[((i % list.length) + list.length) % list.length];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
/** A bright colour of the rainbow as [r, g, b] (for the skin whose light changes colour). */
function hueRgb(h) {
  const k = (n) => {
    const x = (n + h / 60) % 6;
    return Math.round(255 * (1 - Math.max(0, Math.min(x, 4 - x, 1)) * 0.8));
  };
  return [k(5), k(3), k(1)];
}

export const SKIN = {
  // ---- the first twelve ----
  // the Arabian sand boa: sandy, dark cross bands, white flecks, eyes on top of the head
  sand: { head: '#d2ad68', outline: '#6d4a25', col: (c) => (c % 5 === 3 ? '#8a5f33' : c % 5 === 4 ? '#c79d5c' : '#dcb873'), over: ['flecks'] },
  striped: { head: '#6c8f38', outline: '#33471a', col: (c) => (c % 2 ? '#779c3f' : '#6c8f38'), over: ['line'], line: '#f1e17a' },
  spotted: { head: '#dfae5c', outline: '#6b4320', col: () => '#e2b464', over: ['spots'], spot: '#5a391d' },
  coral: { head: '#1c1c1c', outline: '#111', col: (c) => cyc(['#d92b2b', '#d92b2b', '#d92b2b', '#f6d84a', '#1c1c1c', '#1c1c1c', '#f6d84a'], c) },
  emerald: { head: '#1c9567', outline: '#0b4a33', col: (c) => (c % 2 ? '#2fc48a' : '#1f9d6b'), over: ['spots'], spot: '#0f6b4a' },
  ice: { head: '#bfe6fb', outline: '#5b93b8', col: (c) => (c % 2 ? '#cfefff' : '#a8dcf7'), over: ['flecks', 'sparkle'] },
  fire: { head: '#ffd447', outline: '#8a2408', col: (c, t, n) => hsl(48 - (c / Math.max(1, n)) * 46 + Math.sin(t * 6 + c) * 4, 96, 54), over: ['embers'] },
  bolt: { head: '#27378a', outline: '#0e1540', col: (c) => (c % 2 ? '#223079' : '#1b2766'), over: ['zigzag'], line: '#ffe84a' },
  rainbow: { head: '#ffffff', outline: '#4a3a6a', col: (c, t) => hsl(c * 11 - t * 70, 86, 60) },
  gold: { head: '#f8d251', outline: '#8a5a0c', col: (c) => (c % 2 ? '#f6c945' : '#e0a522'), over: ['shine'] },
  diamond: { head: '#e9fcff', outline: '#4b93a8', col: (c) => cyc(['#e8fbff', '#b9ecf7', '#8fd8ee'], c), over: ['sparkle', 'shine'] },
  galaxy: { head: '#3b2a8c', outline: '#0d0a26', col: (c) => cyc(['#2a1a5e', '#3b2a8c', '#1b2d6b', '#4a1f6e'], c), over: ['stars'] },

  // ---- the finer twelve (13 Dec) ----
  // His own wish: black, with light blue that shines, so in the dark it looks like a demon.
  demon: {
    head: '#0c1019',
    outline: '#03050a',
    col: (c) => (c % 2 ? '#0f1420' : '#0a0e17'),
    over: ['chevrons'],
    mark: [96, 226, 255],
    glow: [70, 200, 255],
    headKind: 'viper',
    rim: [96, 226, 255],
    horns: { kind: 'demon', colour: '#16203a', edge: '#2f9fd0', tip: '#8fecff', glow: [96, 226, 255] },
    lid: '#05070c',
    eyes: { white: '#bff4ff', iris: '#3fd6ff', pupil: 'slit', glow: [96, 226, 255] },
    fangs: true,
    tail: 'spade',
    motes: { c: [130, 232, 255], kind: 'rise', glow: true },
  },
  // black rock with red fire in its cracks
  lava: {
    head: '#1c1411',
    outline: '#060303',
    col: (c) => cyc(['#1d1613', '#261b16', '#17110e', '#211813'], c),
    over: ['veins'],
    mark: [255, 86, 24],
    core: [255, 214, 96],
    glow: [255, 70, 14],
    headKind: 'viper',
    rim: [255, 96, 24],
    horns: { kind: 'viper', colour: '#2b1d17', edge: '#d9541a', tip: '#ffb347', glow: [255, 120, 30] },
    lid: '#0b0605',
    eyes: { white: '#ffd9a0', iris: '#ff9a2e', pupil: 'slit', glow: [255, 130, 30] },
    fangs: true,
    tail: 'flame',
    flame: ['#ff4a17', '#ff9a2e', '#ffe27a'],
    motes: { c: [255, 150, 50], kind: 'rise', glow: true },
  },
  // A real one, the banded krait: broad black and yellow bands right round the body, a yellow arrow on the
  // black head (colours read on its Wikipedia page; that the bands are about equal is my own knowledge).
  krait: {
    head: '#17171a',
    outline: '#08080a',
    col: (c) => (Math.floor(c / 3) % 2 ? '#f5c81c' : '#18181b'),
    over: ['scales'],
    headMark: '#f5c81c',
    eyes: { white: '#f5e7a8', pupil: 'round' },
  },
  // A real one of our own sea, the yellow-bellied sea snake: black above, bright yellow along the sides, sharply
  // divided, and a tail flattened into a paddle (Wikipedia; the paddle's black spots are my own knowledge).
  seasnake: {
    head: '#14171d',
    outline: '#07090c',
    col: (c) => (c % 2 ? '#f7d51f' : '#f2c916'),
    back: { colour: '#14171d', w: 0.6 },
    lip: '#f7d51f',
    tail: 'paddle',
    eyes: { white: '#fdf3b4', pupil: 'round' },
  },
  // A real one of Kuwait's desert, the Arabian horned viper: a horn over each eye. (Wikipedia gives no colours
  // for it; the sandy body with brown saddles is from what I know of horned vipers: a guess to check.)
  hornedviper: {
    head: '#d8b678',
    outline: '#6a4a22',
    col: (c) => (c % 2 ? '#dcbd84' : '#d2ae72'),
    over: ['saddles', 'flecks'],
    spot: '#8a5c2c',
    headKind: 'viper',
    horns: { kind: 'viper', colour: '#8a5c2c', tip: '#f4e4bd' },
    eyes: { white: '#f6e6b0', iris: '#d9a531', pupil: 'slit' },
    fangs: true,
  },
  // the hood spread wide behind the head, with its two rings
  cobra: {
    head: '#8b6a2d',
    outline: '#3a2709',
    col: (c) => (c % 2 ? '#9c7934' : '#85642a'),
    over: ['scales'],
    hood: { colour: '#a9843c', inner: '#c9a556', mark: '#f6e7ae', dark: '#3a2709' },
    eyes: { white: '#fff3c4', iris: '#ffc233', pupil: 'round' },
    fangs: true,
  },
  icedragon: {
    head: '#ecf9ff',
    outline: '#4d8cb3',
    col: (c) => cyc(['#f3fcff', '#d6f0ff', '#b6e2fb', '#d6f0ff'], c),
    over: ['sparkle'],
    glow: [150, 220, 255],
    ridge: { colour: '#8ed5ff', edge: '#ffffff', every: 4, size: 1.15 },
    headKind: 'dragon',
    horns: { kind: 'dragon', colour: '#7cc4ee', tip: '#ffffff' },
    frill: '#a9dcf7',
    whiskers: '#eaf8ff',
    eyes: { white: '#ffffff', iris: '#2fb2ff', pupil: 'slit', glow: [120, 210, 255] },
    tail: 'crystal',
    shard: ['#d6f0ff', '#ffffff'],
    motes: { c: [255, 255, 255], kind: 'fall' },
  },
  // green back, golden sides, red plates down the spine, golden horns and whiskers
  dragon: {
    head: '#1f9450',
    outline: '#0a381e',
    col: (c) => (c % 2 ? '#edc040' : '#dba92d'),
    back: { colour: '#1f9a54', w: 0.64 },
    over: ['scales'],
    ridge: { colour: '#e2432a', edge: '#ffb24a', every: 4, size: 1.25 },
    headKind: 'dragon',
    horns: { kind: 'dragon', colour: '#f0c64a', tip: '#fff3bf' },
    frill: '#e2432a',
    whiskers: '#f5d86e',
    eyes: { white: '#fff6c9', iris: '#ffb81f', pupil: 'slit' },
    smoke: true,
    tail: 'flame',
    flame: ['#ff5a1f', '#ff9a2e', '#ffe27a'],
  },
  // black, with lines of light that run through every colour
  neon: {
    head: '#0c0c14',
    outline: '#000000',
    col: () => '#0e0e18',
    over: ['neon'],
    glow: 'hue',
    eyes: { white: '#ffffff', pupil: 'round', glowHue: true },
  },
  // the ʿanqāʾ: gold at the head to deep red at the tail, feathered, with a tail of flames
  phoenix: {
    head: '#ffd65c',
    outline: '#8a1d08',
    col: (c, t, n) => hsl(50 - (c / Math.max(1, n)) * 46, 96, 56 - (c % 2) * 5),
    over: ['feathers'],
    glow: [255, 140, 30],
    crest: { colours: ['#ffe27a', '#ff8a1f', '#d9261a'], edge: '#8a1d08', flame: true },
    eyes: { white: '#ffffff', iris: '#ff7a1a', pupil: 'round' },
    tail: 'plume',
    flame: ['#e8321a', '#ff8a1f', '#ffe27a'],
    motes: { c: [255, 196, 70], kind: 'rise', glow: true },
  },
  crystal: {
    head: '#ead0ff',
    outline: '#57298a',
    col: (c) => cyc(['#dcaeff', '#b97cf5', '#f1d6ff', '#a365e6'], c),
    over: ['facets', 'sparkle'],
    glow: [205, 140, 255],
    ridge: { colour: '#c58bff', edge: '#ffffff', every: 6, size: 1.2, gem: true, face: 'rgba(255,255,255,.6)' },
    eyes: { white: '#ffffff', iris: '#ff7fd0', pupil: 'round' },
    tail: 'crystal',
    shard: ['#f1d6ff', '#ffffff'],
  },
  // sea green and blue, with the eyes of a peacock's feathers down its back and a fan for a tail
  peacock: {
    head: '#0f6f8d',
    outline: '#05293a',
    col: (c) => cyc(['#109090', '#0f6f8d', '#1a9c6c', '#0f6f8d'], c),
    over: ['eyespots', 'shine'],
    crest: { colours: ['#19c2a8', '#19c2a8', '#19c2a8'], stalk: '#0b5a5c', dots: '#1b2a6b' },
    eyes: { white: '#ffffff', iris: '#f2c14e', pupil: 'round' },
    tail: 'fan',
  },
};

// ---------------------------------------------------------------- bosses that are made, not written

// His note (13 Dec): "a system that generates new bosses with new looks". The first boss of each map has a row
// in the table above. Every boss AFTER it has none: its look is put together here, from the same parts, by its
// own number. Nothing is drawn by chance at play time: boss number 3 of the desert is the same snake on every
// device and every day, so the look a pupil wins is the look he fought.
//   - the BUILD walks through five kinds in turn (dragon, demon, hooded, crested, armoured), so two bosses in a
//     row are never built alike;
//   - the COLOUR steps through the map's own range (sand and rust in the desert, greens in the oasis, sea blues
//     on the beach, white and ice in the snow, black with a light of any colour at night);
//   - the pattern, the tail and the small lights are chosen by the boss's number.
// Colours here are my own choices from those ranges, not read from any real snake.

const hslRgb = (h, s, l) => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (k) => {
    const x = (k + (((h % 360) + 360) % 360) / 30) % 12;
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(x - 3, 9 - x, 1))));
  };
  return [f(0), f(8), f(4)];
};
const THEME = {
  desert: { hue: [10, 48], sat: 62, schemes: ['bright', 'dark', 'bright', 'pale'] },
  oasis: { hue: [78, 168], sat: 60, schemes: ['bright', 'bright', 'dark', 'pale'] },
  beach: { hue: [172, 226], sat: 70, schemes: ['bright', 'pale', 'dark', 'bright'] },
  night: { hue: [0, 360], sat: 80, schemes: ['dark'] },
  snow: { hue: [186, 270], sat: 55, schemes: ['pale', 'dark', 'pale', 'bright'] },
};
const BUILDS = ['dragon', 'demon', 'hooded', 'crested', 'armoured'];

/** The look of boss number n (1, 2, 3 …) of a map, as a row like those of the table. */
export function bossLook(map, n) {
  const th = THEME[map] || THEME.desert;
  const mi = Math.max(0, Object.keys(THEME).indexOf(map));
  let seed = (mi * 7919 + n * 104729 + 12345) >>> 0;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const build = cyc(BUILDS, n + mi * 2);
  const scheme = cyc(th.schemes, n + mi);
  // (the golden share: each next number lands far from the last one inside the map's range)
  const h = th.hue[0] + ((n * 0.618 + mi * 0.37) % 1) * (th.hue[1] - th.hue[0]);
  const h2 = h + pick([150, 180, 210, 40, -40]);
  let body;
  let head;
  let outline;
  let accent;
  let light;
  let spot;
  if (scheme === 'dark') {
    // black, with a light that shines
    body = [hsl(h, 30, 10), hsl(h, 30, 13), hsl(h, 26, 8), hsl(h, 30, 12)];
    head = hsl(h, 30, 11);
    outline = hsl(h, 40, 3);
    accent = [h2, 96, 62];
    light = hsl(h2, 100, 84);
    spot = hsl(h, 30, 22);
  } else if (scheme === 'pale') {
    body = [hsl(h, th.sat * 0.7, 91), hsl(h, th.sat * 0.85, 83), hsl(h, th.sat, 75), hsl(h, th.sat * 0.85, 83)];
    head = hsl(h, th.sat * 0.7, 91);
    outline = hsl(h, 50, 32);
    accent = [h2, 85, 54];
    light = '#ffffff';
    spot = hsl(h, 45, 56);
  } else {
    body = [hsl(h, th.sat, 52), hsl(h, th.sat, 45), hsl(h, th.sat, 56), hsl(h, th.sat, 45)];
    head = hsl(h, th.sat, 49);
    outline = hsl(h, th.sat, 15);
    accent = [h2, 88, 54];
    light = hsl(h, 80, 88);
    spot = hsl(h, 60, 20);
  }
  const ac = hsl(...accent);
  const acRgb = hslRgb(accent[0], accent[1], Math.min(70, accent[2] + 6));
  const shines = scheme === 'dark' || map === 'night';
  const sk = { head, outline, made: true, fangs: true };
  // ---- the body's bands
  const lay = pick(scheme === 'dark' ? ['alt', 'cyc'] : ['alt', 'cyc', 'broad', 'back', 'grad']);
  if (lay === 'alt') sk.col = (c) => (c % 2 ? body[0] : body[1]);
  else if (lay === 'cyc') sk.col = (c) => cyc(body, c);
  else if (lay === 'broad') sk.col = (c) => (Math.floor(c / 3) % 2 ? ac : body[1]);
  else if (lay === 'back') {
    sk.col = (c) => (c % 2 ? ac : hsl(accent[0], accent[1], accent[2] - 7));
    sk.back = { colour: body[1], w: 0.62 };
  } else {
    const sat = scheme === 'pale' ? th.sat * 0.9 : th.sat;
    const lum = scheme === 'pale' ? 80 : 50;
    sk.col = (c, t, k) => hsl(h + (c / Math.max(1, k)) * 60, sat, lum - (c % 2) * 5);
  }
  // ---- what lies on the body
  if (scheme === 'dark') {
    sk.over = pick([['chevrons'], ['veins'], ['stars', 'chevrons'], ['veins']]);
    sk.mark = acRgb;
    sk.core = hslRgb(accent[0], 100, 84);
  } else if (scheme === 'pale') sk.over = pick([['sparkle'], ['facets', 'sparkle'], ['scales', 'sparkle'], ['saddles', 'sparkle']]);
  else sk.over = pick([['scales'], ['saddles', 'flecks'], ['spots'], ['zigzag'], ['scales', 'shine'], ['line']]);
  sk.spot = spot;
  sk.line = ac;
  if (shines) sk.glow = acRgb;
  const flame = [hsl(accent[0] - 12, 92, 48), hsl(accent[0] + 14, 96, 60), hsl(accent[0] + 34, 100, 80)];
  const shard = [body[0], '#ffffff'];
  // ---- the build: what makes it a boss and not one more snake
  if (build === 'dragon') {
    sk.headKind = 'dragon';
    sk.horns = { kind: 'dragon', colour: ac, tip: light };
    sk.frill = ac;
    sk.whiskers = light;
    sk.ridge = { colour: ac, edge: light, every: 4, size: 1.25 };
    sk.tail = pick(['flame', 'crystal', 'spade']);
    sk.smoke = rnd() < 0.5;
  } else if (build === 'demon') {
    sk.headKind = 'viper';
    sk.horns = { kind: 'demon', colour: hsl(h, 30, scheme === 'pale' ? 40 : 16), edge: ac, tip: light, glow: acRgb };
    sk.rim = acRgb;
    sk.lid = outline;
    sk.tail = 'spade';
    sk.motes = { c: acRgb, kind: 'rise', glow: true };
  } else if (build === 'hooded') {
    sk.hood = { colour: body[1], inner: body[0], mark: ac, dark: outline };
    sk.tail = pick([null, 'paddle', 'spade']);
    if (!sk.tail) delete sk.tail;
    sk.headMark = rnd() < 0.5 ? ac : null;
    if (!sk.headMark) delete sk.headMark;
  } else if (build === 'crested') {
    sk.crest = { colours: [light, ac, hsl(accent[0] - 14, 90, 40)], edge: outline, flame: true };
    sk.tail = pick(['plume', 'flame']);
    if (scheme !== 'dark' && rnd() < 0.6) sk.over = ['feathers'];
    sk.motes = { c: acRgb, kind: 'rise', glow: true };
  } else {
    sk.headKind = 'viper';
    sk.horns = { kind: 'viper', colour: scheme === 'dark' ? hsl(h, 30, 20) : spot, edge: scheme === 'dark' ? ac : undefined, tip: light };
    sk.ridge = { colour: ac, edge: '#ffffff', every: 6, size: 1.25, gem: true, face: 'rgba(255,255,255,.6)' };
    sk.tail = 'crystal';
  }
  sk.flame = flame;
  sk.shard = shard;
  if (map === 'snow' && !sk.motes) sk.motes = { c: [255, 255, 255], kind: 'fall' };
  sk.eyes = { white: scheme === 'dark' ? light : '#fffbe6', iris: ac, pupil: 'slit' };
  if (shines) sk.eyes.glow = acRgb;
  return sk;
}
/** A skin's look by its id: a row of the table, or a made boss ("boss-<map>-<n>"), made once and then kept. */
export function skinOf(id) {
  if (SKIN[id]) return SKIN[id];
  const m = /^boss-([a-z]+)-(\d+)$/.exec(id || '');
  if (!m || !THEME[m[1]]) return null;
  SKIN[id] = bossLook(m[1], Number(m[2]));
  return SKIN[id];
}

// ---------------------------------------------------------------- the body's points

const HILLS_BUF = new Float32Array(700);
const xs = new Float32Array(2048);
const ys = new Float32Array(2048);
const BAND = 3;
// the snake's own see-through level (a pulsing second chance), kept so that no part forgets it
let A = 1;
// the direction along the body at a point (towards the tail), set by dirAt()
let tx = 1;
let ty = 0;

function fillPoints(s) {
  const n = Math.min(2047, s.pts.length + 1);
  xs[0] = s.x;
  ys[0] = s.y;
  for (let i = 1; i < n; i++) {
    xs[i] = s.pts[i - 1].x;
    ys[i] = s.pts[i - 1].y;
  }
  return n;
}
function dirAt(i, n) {
  const j = Math.min(n - 1, i + 1);
  const k = Math.max(0, j - 1);
  const dx = xs[j] - xs[k];
  const dy = ys[j] - ys[k];
  const d = Math.hypot(dx, dy) || 1;
  tx = dx / d;
  ty = dy / d;
}
/** The line down the back as a path, as far as `share` of the body, moved by (ox, oy). */
function spine(ctx, n, share, ox = 0, oy = 0) {
  ctx.beginPath();
  ctx.moveTo(xs[0] + ox, ys[0] + oy);
  const end = Math.max(2, Math.floor(n * share));
  for (let i = 2; i < end; i += 2) ctx.lineTo(xs[i] + ox, ys[i] + oy);
}

// ---------------------------------------------------------------- a snake

// How high the ground is under a point (set by art.js for the field being drawn; null = flat, as on the shelf).
// A body lying over a dune is drawn thicker there, darker on the dune's shaded side, lighter on its sunlit one.
let hill = null;
let swell = 0.18;
export function setHill(fn, k = 0.18) {
  hill = fn;
  swell = k;
}

/** The snake itself: light, shadow, body, pattern, head and its own effects (no name, crown or card). */
export function drawSnakeBody(ctx, s, t) {
  // (s.swell: for a moment after a right answer the body is drawn wider: see CFG.GROW_FX in art.js)
  const sk = skinOf(s.skin) || SKIN.sand;
  const r = radiusOf(s.L) * (s.swell || 1);
  const n = fillPoints(s);
  const bands = Math.ceil((n - 1) / BAND);
  // (the ground's height under each band, once a snake a frame)
  let HV = null;
  if (hill) {
    HV = HILLS_BUF;
    for (let c = 0; c < bands && c < 700; c++) {
      const i = Math.min(n - 1, c * BAND + 1);
      HV[c] = hill(xs[i], ys[i]);
    }
  }
  const widthAt = (c) => {
    const u = c / Math.max(1, bands);
    return 2 * r * (u < 0.72 ? 1 : 1 - ((u - 0.72) / 0.28) * 0.66) * (HV ? 1 + swell * Math.abs(HV[c] || 0) : 1);
  };
  const band = (c) => {
    const a = c * BAND;
    const b = Math.min(n - 1, a + BAND);
    ctx.beginPath();
    ctx.moveTo(xs[a], ys[a]);
    for (let i = a + 1; i <= b; i++) ctx.lineTo(xs[i], ys[i]);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // the pulsing second chance: see-through, beating faster as it turns real
  A = s.ghostT > 0 ? 0.4 + 0.25 * Math.sin(t * (s.ghostT < 1 ? 24 : 11)) : 1;
  // (a boss sinking into the ground, or leaving, fades: art.js sets s.fade)
  if (s.fade != null) A *= Math.max(0, Math.min(1, s.fade));
  ctx.globalAlpha = A;

  // its light, under everything
  const glow = sk.glow === 'hue' ? hueRgb(t * 70 + s.id * 40) : sk.glow;
  if (glow) {
    const beat = 0.75 + 0.25 * Math.sin(t * 3 + s.id);
    ctx.globalCompositeOperation = 'lighter';
    spine(ctx, n, 0.94);
    for (const [more, a] of [[34, 0.07], [22, 0.1], [11, 0.16]]) {
      ctx.strokeStyle = rgba(glow, a * beat);
      ctx.lineWidth = 2 * r + more;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // shadow
  ctx.strokeStyle = 'rgba(0,0,0,.16)';
  ctx.lineWidth = 2 * r * 0.9;
  spine(ctx, n, 0.8, 4, 6);
  ctx.stroke();

  if (sk.tail) drawTail(ctx, sk, n, r, t, s.id, glow);

  // (24 Dec) THE BOSS is never mistaken for him: a beating red rim round the whole body, whatever its skin is. The desert's
  // first boss has the same sand colours as the snake every pupil starts with, and his body crossed it unseen.
  if (s.boss) {
    const beat = 0.5 + 0.5 * Math.sin(t * 5);
    spine(ctx, n, 0.97);
    ctx.strokeStyle = `rgba(255,40,56,${(0.28 + 0.14 * beat).toFixed(3)})`;
    ctx.lineWidth = 2 * r + 20 + 6 * beat;
    ctx.stroke();
    ctx.strokeStyle = '#c8102e';
    ctx.lineWidth = 2 * r + 9;
    ctx.stroke();
  }

  // outline, then the coloured bands, tail first so the head side lies on top
  ctx.strokeStyle = sk.outline;
  for (let c = bands - 1; c >= 0; c--) {
    ctx.lineWidth = widthAt(c) + 4;
    band(c);
    ctx.stroke();
  }
  for (let c = bands - 1; c >= 0; c--) {
    ctx.strokeStyle = sk.col(c, t, bands);
    ctx.lineWidth = widthAt(c);
    band(c);
    ctx.stroke();
  }
  if (sk.back) {
    spine(ctx, n, 0.86);
    ctx.strokeStyle = sk.back.colour;
    ctx.lineWidth = 2 * r * sk.back.w;
    ctx.stroke();
  }
  // on a dune: in its shadow on the far side, in the sun on the near side
  if (HV) {
    // (bands of the same shade are stroked as ONE line with flat ends, so no joint shows twice as dark)
    ctx.lineCap = 'butt';
    const level = (c) => Math.round((HV[c] || 0) * 5);
    let c = 0;
    while (c < bands) {
      const lv = level(c);
      let e = c;
      while (e + 1 < bands && level(e + 1) === lv) e++;
      if (lv !== 0) {
        const v = lv / 5;
        ctx.strokeStyle = v > 0 ? `rgba(46,26,8,${(0.36 * v).toFixed(3)})` : `rgba(255,246,214,${(0.26 * -v).toFixed(3)})`;
        ctx.lineWidth = widthAt((c + e) >> 1);
        const a = c * BAND;
        const b = Math.min(n - 1, (e + 1) * BAND);
        ctx.beginPath();
        ctx.moveTo(xs[a], ys[a]);
        for (let q = a + 1; q <= b; q++) ctx.lineTo(xs[q], ys[q]);
        ctx.stroke();
      }
      c = e + 1;
    }
    ctx.lineCap = 'round';
  }
  if (s.boss) {
    // (and a darker body than any pupil's snake)
    spine(ctx, n, 0.86);
    ctx.strokeStyle = 'rgba(60,0,24,.3)';
    ctx.lineWidth = 2 * r * 0.98;
    ctx.stroke();
  }
  // roundness: lighter along the middle, and a thin gleam on the side the light comes from
  spine(ctx, n, 0.8);
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.lineWidth = r * 1.05;
  ctx.stroke();
  spine(ctx, n, 0.7, -r * 0.26, -r * 0.3);
  ctx.strokeStyle = 'rgba(255,255,255,.2)';
  ctx.lineWidth = r * 0.24;
  ctx.stroke();

  if (sk.over) for (const kind of sk.over) overlay(ctx, kind, sk, n, r, t, s.id);
  if (sk.ridge) drawRidge(ctx, sk.ridge, n, r);

  // frozen: a cold wash over the body
  if (s.slowT > 0) {
    ctx.strokeStyle = 'rgba(150,215,255,.5)';
    ctx.lineWidth = 2 * r;
    spine(ctx, n, 0.7);
    ctx.stroke();
  }

  if (sk.hood) drawHood(ctx, sk.hood, n, r, t);
  drawHead(ctx, s, sk, HV ? r * (1 + swell * Math.abs(HV[0] || 0)) : r, t, glow);
  if (sk.motes) motes(ctx, sk.motes, n, r, t);

  if (s.shieldT > 0) {
    ctx.fillStyle = 'rgba(90,190,255,.16)';
    ctx.strokeStyle = `rgba(90,190,255,${0.5 + 0.4 * Math.sin(t * 10)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 2, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  if (s.fx && s.fx.magnet > 0) {
    ctx.strokeStyle = 'rgba(230,60,60,.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = t * 60;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 190, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (s.fx && s.fx.double > 0) {
    ctx.strokeStyle = `rgba(255,205,60,${0.6 + 0.3 * Math.sin(t * 8)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r * 1.55, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** For the night map: a skin that shines opens the dark along its own body (g = the dark layer). */
export function cutGlow(g, s) {
  const sk = skinOf(s.skin);
  if (!sk || !sk.glow) return;
  const r = radiusOf(s.L);
  const n = fillPoints(s);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  spine(g, n, 1);
  g.strokeStyle = 'rgba(0,0,0,.5)';
  g.lineWidth = 2 * r + 34;
  g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.92)';
  g.lineWidth = 2 * r + 8;
  g.stroke();
}

// ---------------------------------------------------------------- patterns on the body

function overlay(ctx, kind, sk, n, r, t, id) {
  if (kind === 'flecks') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 4; i < n * 0.8; i += 5) {
      const side = ((i * 7 + id) % 3) - 1;
      ctx.beginPath();
      ctx.arc(xs[i] + side * r * 0.4, ys[i] + (((i * 3) % 3) - 1) * r * 0.35, r * 0.13, 0, TAU);
      ctx.fill();
    }
  } else if (kind === 'spots') {
    ctx.fillStyle = sk.spot;
    for (let i = 5; i < n * 0.78; i += 7) {
      const side = (i / 7) % 2 < 1 ? 1 : -1;
      dirAt(i, n);
      ctx.beginPath();
      ctx.arc(xs[i] - ty * side * r * 0.38, ys[i] + tx * side * r * 0.38, r * 0.3, 0, TAU);
      ctx.fill();
    }
  } else if (kind === 'line' || kind === 'zigzag') {
    ctx.strokeStyle = sk.line;
    ctx.lineWidth = r * (kind === 'line' ? 0.42 : 0.3);
    ctx.beginPath();
    ctx.moveTo(xs[2], ys[2]);
    for (let i = 4; i < n * 0.8; i += 2) {
      let x = xs[i];
      let y = ys[i];
      if (kind === 'zigzag') {
        dirAt(i, n);
        const side = (((i / 2) | 0) + Math.floor(t * 12)) % 2 ? 1 : -1;
        x += -ty * side * r * 0.45;
        y += tx * side * r * 0.45;
      }
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (kind === 'stars' || kind === 'sparkle') {
    ctx.fillStyle = '#ffffff';
    const stepBy = kind === 'stars' ? 3 : 9;
    for (let i = 3; i < n * 0.85; i += stepBy) {
      const tw = Math.sin(t * 5 + i * 1.7);
      if (tw < 0.1) continue;
      const ox = (((i * 37) % 11) / 11 - 0.5) * r * 1.3;
      const oy = (((i * 53) % 13) / 13 - 0.5) * r * 1.3;
      ctx.globalAlpha = A * tw;
      ctx.beginPath();
      ctx.arc(xs[i] + ox, ys[i] + oy, kind === 'stars' ? r * 0.09 + 0.6 : r * 0.16, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = A;
  } else if (kind === 'shine') {
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = r * 0.3;
    const at = Math.floor((t * 40) % Math.max(8, n));
    ctx.beginPath();
    for (let i = at; i < Math.min(n - 1, at + 6); i++) ctx.lineTo(xs[i], ys[i]);
    ctx.stroke();
  } else if (kind === 'embers') {
    motes(ctx, { c: [255, 170, 40], kind: 'rise' }, n, r, t);
  } else if (kind === 'scales') {
    // a fine dark curve across the back at every step: the edge of a row of scales
    ctx.strokeStyle = 'rgba(0,0,0,.2)';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    for (let i = 3; i < n * 0.84; i += 2) {
      dirAt(i, n);
      const w = r * 0.62;
      ctx.moveTo(xs[i] + ty * w, ys[i] - tx * w);
      ctx.quadraticCurveTo(xs[i] + tx * r * 0.45, ys[i] + ty * r * 0.45, xs[i] - ty * w, ys[i] + tx * w);
    }
    ctx.stroke();
  } else if (kind === 'saddles') {
    // dark blotches across the back, like a desert viper's
    ctx.fillStyle = sk.spot;
    for (let i = 5; i < n * 0.8; i += 7) {
      dirAt(i, n);
      ctx.beginPath();
      ctx.ellipse(xs[i], ys[i], r * 0.34, r * 0.72, Math.atan2(ty, tx), 0, TAU);
      ctx.fill();
    }
  } else if (kind === 'chevrons') {
    // marks of light down the back; a wave of brightness runs from the head to the tail
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = Math.max(1.6, r * 0.2);
    for (let i = 4; i < n * 0.88; i += 4) {
      dirAt(i, n);
      const wave = Math.max(0, Math.sin(t * 5 - i * 0.22));
      ctx.globalAlpha = A * (0.3 + 0.7 * wave);
      ctx.strokeStyle = rgba(sk.mark, 1);
      const w = r * 0.58;
      const back = r * 0.55;
      ctx.beginPath();
      ctx.moveTo(xs[i] + tx * back + ty * w, ys[i] + ty * back - tx * w);
      ctx.lineTo(xs[i], ys[i]);
      ctx.lineTo(xs[i] + tx * back - ty * w, ys[i] + ty * back + tx * w);
      ctx.stroke();
    }
    ctx.globalAlpha = A;
    ctx.globalCompositeOperation = 'source-over';
  } else if (kind === 'veins') {
    // cracks of fire: a broken line down the back with short side cracks; it breathes
    const beat = 0.65 + 0.35 * Math.sin(t * 2.6);
    const crack = (width, colour) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(xs[1], ys[1]);
      for (let i = 2; i < n * 0.88; i += 2) {
        dirAt(i, n);
        const off = (((i * 37 + id * 11) % 17) / 17 - 0.5) * r * 0.9;
        const x = xs[i] - ty * off;
        const y = ys[i] + tx * off;
        ctx.lineTo(x, y);
        if (i % 6 === 0) {
          const side = off > 0 ? -1 : 1;
          ctx.lineTo(x - ty * side * r * 0.5 + tx * r * 0.2, y + tx * side * r * 0.5 + ty * r * 0.2);
          ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
    };
    ctx.globalCompositeOperation = 'lighter';
    crack(Math.max(2.4, r * 0.34), rgba(sk.mark, 0.75 * beat));
    crack(Math.max(1, r * 0.12), rgba(sk.core, 0.9 * beat));
    ctx.globalCompositeOperation = 'source-over';
  } else if (kind === 'neon') {
    // a line of light along each side and a dash down the back, every stretch its own colour
    ctx.lineWidth = Math.max(1.6, r * 0.2);
    for (let i = 2; i + 3 < n * 0.92; i += 3) {
      ctx.strokeStyle = hsl(i * 9 - t * 110, 100, 62);
      ctx.beginPath();
      for (const side of [-1, 1]) {
        dirAt(i, n);
        ctx.moveTo(xs[i] - ty * side * r * 0.62, ys[i] + tx * side * r * 0.62);
        dirAt(i + 3, n);
        ctx.lineTo(xs[i + 3] - ty * side * r * 0.62, ys[i + 3] + tx * side * r * 0.62);
      }
      if ((i / 3) % 2 < 1) {
        ctx.moveTo(xs[i], ys[i]);
        ctx.lineTo(xs[i + 2], ys[i + 2]);
      }
      ctx.stroke();
    }
  } else if (kind === 'feathers') {
    // rows of feather tips, each a little curve, lighter than the body under it
    ctx.strokeStyle = 'rgba(255,240,170,.55)';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    for (let i = 3; i < n * 0.84; i += 3) {
      dirAt(i, n);
      for (const side of [-0.5, 0.5]) {
        const cx = xs[i] - ty * side * r * 0.9;
        const cy = ys[i] + tx * side * r * 0.9;
        ctx.moveTo(cx - ty * r * 0.34, cy + tx * r * 0.34);
        ctx.quadraticCurveTo(cx + tx * r * 0.6, cy + ty * r * 0.6, cx + ty * r * 0.34, cy - tx * r * 0.34);
      }
    }
    ctx.stroke();
  } else if (kind === 'facets') {
    // the flat faces of a cut stone: pale triangles, left and right in turn
    for (let i = 3; i + 4 < n * 0.84; i += 4) {
      const side = (i / 4) % 2 < 1 ? 1 : -1;
      dirAt(i, n);
      ctx.fillStyle = side > 0 ? 'rgba(255,255,255,.36)' : 'rgba(255,255,255,.16)';
      ctx.beginPath();
      ctx.moveTo(xs[i], ys[i]);
      ctx.lineTo(xs[i + 4], ys[i + 4]);
      ctx.lineTo(xs[i + 2] - ty * side * r * 0.82, ys[i + 2] + tx * side * r * 0.82);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'eyespots') {
    // the eyes of a peacock's feathers, one after another down the back
    for (let i = 5; i < n * 0.8; i += 7) {
      for (const [k, colour] of [[0.58, '#19c2a8'], [0.4, '#f2c14e'], [0.22, '#1b2a6b']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(xs[i], ys[i], r * k, 0, TAU);
        ctx.fill();
      }
    }
  }
}

/** Plates (or shards) along the spine, each pointing back towards the tail. */
function drawRidge(ctx, rd, n, r) {
  ctx.lineWidth = Math.max(1, r * 0.07);
  for (let i = 3; i < n * 0.84; i += rd.every) {
    dirAt(i, n);
    // (smaller towards the tail)
    const k = (i < n * 0.6 ? 1 : 1 - ((i - n * 0.6) / (n * 0.24)) * 0.55) * rd.size;
    const half = r * (rd.gem ? 0.34 : 0.3) * k;
    const len = r * (rd.gem ? 0.6 : 0.85) * k;
    ctx.fillStyle = rd.colour;
    ctx.strokeStyle = rd.edge;
    ctx.beginPath();
    ctx.moveTo(xs[i] + ty * half, ys[i] - tx * half);
    ctx.lineTo(xs[i] + tx * len, ys[i] + ty * len);
    ctx.lineTo(xs[i] - ty * half, ys[i] + tx * half);
    // (a gem is a diamond shape: it has a point towards the head too)
    if (rd.gem) ctx.lineTo(xs[i] - tx * len, ys[i] - ty * len);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (rd.gem) {
      // its bright face
      ctx.fillStyle = rd.face;
      ctx.beginPath();
      ctx.moveTo(xs[i] + ty * half, ys[i] - tx * half);
      ctx.lineTo(xs[i] - tx * len, ys[i] - ty * len);
      ctx.lineTo(xs[i], ys[i]);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** Small lights (or snow) that leave the body and fade. They hold no memory: time alone places them. */
function motes(ctx, m, n, r, t) {
  if (m.glow) ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 8; k++) {
    const i = Math.min(n - 1, Math.floor(n * (0.06 + k * 0.11)));
    const life = (t * 1.3 + k * 0.37) % 1;
    ctx.fillStyle = rgba(m.c, (1 - life) * 0.9);
    ctx.beginPath();
    ctx.arc(xs[i] + Math.sin(k * 5 + t * 3) * r, m.kind === 'fall' ? ys[i] + life * 22 : ys[i] - life * 28, r * 0.13 * (1 - life) + 0.8, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- the end of the tail

function drawTail(ctx, sk, n, r, t, id, glow) {
  const e = n - 1;
  const b = Math.max(0, e - 3);
  const ang = Math.atan2(ys[e] - ys[b], xs[e] - xs[b]);
  ctx.save();
  ctx.translate(xs[e], ys[e]);
  ctx.rotate(ang);
  const kind = sk.tail;
  if (kind === 'spade') {
    // an arrow point, like a demon's
    ctx.fillStyle = sk.head;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.14);
    ctx.lineTo(r * 0.55, -r * 0.14);
    ctx.lineTo(r * 0.45, -r * 0.62);
    ctx.lineTo(r * 1.6, 0);
    ctx.lineTo(r * 0.45, r * 0.62);
    ctx.lineTo(r * 0.55, r * 0.14);
    ctx.lineTo(-r * 0.2, r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (glow) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rgba(glow, 0.55 + 0.35 * Math.sin(t * 5));
      ctx.lineWidth = Math.max(1.5, r * 0.14);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    }
  } else if (kind === 'flame' || kind === 'plume') {
    // tongues of flame, the longest in the middle, each flickering at its own beat
    const many = kind === 'plume' ? 5 : 3;
    const long = kind === 'plume' ? 3.1 : 1.9;
    for (let layer = 0; layer < 3; layer++) {
      ctx.fillStyle = sk.flame[layer];
      for (let k = 0; k < many; k++) {
        const u = k - (many - 1) / 2;
        const len = r * long * (1 - Math.abs(u) * 0.22) * (1 - layer * 0.25) * (0.85 + 0.15 * Math.sin(t * 9 + k * 2.1 + id));
        const w = r * 0.42 * (1 - layer * 0.25);
        ctx.save();
        ctx.rotate(u * 0.3 + Math.sin(t * 4 + k) * 0.06);
        ctx.beginPath();
        ctx.moveTo(-r * 0.15, 0);
        ctx.quadraticCurveTo(len * 0.45, w, len, 0);
        ctx.quadraticCurveTo(len * 0.45, -w, -r * 0.15, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (kind === 'paddle') {
    // the sea snake's flat tail: yellow, with dark spots
    ctx.fillStyle = '#f7d51f';
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r * 0.75, 0, r * 1.05, r * 0.6, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14171d';
    for (const [x, y, k] of [[0.35, -0.12, 0.2], [0.85, 0.16, 0.22], [1.3, -0.08, 0.17]]) {
      ctx.beginPath();
      ctx.arc(r * x, r * y, r * k, 0, TAU);
      ctx.fill();
    }
  } else if (kind === 'crystal') {
    ctx.fillStyle = sk.shard[0];
    ctx.strokeStyle = sk.shard[1];
    ctx.lineWidth = Math.max(1, r * 0.08);
    for (const [turn, len] of [[-0.5, 1.1], [0.5, 1.1], [0, 1.9]]) {
      ctx.save();
      ctx.rotate(turn);
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.24);
      ctx.lineTo(r * len, 0);
      ctx.lineTo(-r * 0.1, r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (kind === 'fan') {
    // a peacock's fan: five feathers, an eye at the end of each, swaying
    for (let k = -2; k <= 2; k++) {
      ctx.save();
      ctx.rotate(k * 0.36 + Math.sin(t * 2 + k) * 0.05);
      const len = r * (2.7 - Math.abs(k) * 0.25);
      ctx.strokeStyle = '#0b5a5c';
      ctx.lineWidth = Math.max(1.5, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      for (const [q, colour] of [[0.52, '#19c2a8'], [0.36, '#f2c14e'], [0.2, '#1b2a6b']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(len, 0, r * q * 1.25, r * q, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the hood and the head

/** A cobra's hood: spread behind the head, breathing, with its two rings. */
function drawHood(ctx, h, n, r, t) {
  const i = Math.min(n - 1, 3);
  const j = Math.min(n - 1, 6);
  const ang = Math.atan2(ys[0] - ys[j], xs[0] - xs[j]);
  ctx.save();
  ctx.translate(xs[i], ys[i]);
  ctx.rotate(ang);
  const wide = r * 2.45 * (1 + 0.05 * Math.sin(t * 3));
  const shape = (k) => {
    ctx.beginPath();
    ctx.moveTo(r * 1.1 * k, 0);
    ctx.bezierCurveTo(r * 1.1 * k, -wide * 0.75 * k, r * 0.35, -wide * k, -r * 0.6, -wide * k);
    ctx.bezierCurveTo(-r * 1.8, -wide * k, -r * 2.3 * k, -r * 1.3, -r * 3.1 * k, -r * 0.6);
    ctx.lineTo(-r * 3.1 * k, r * 0.6);
    ctx.bezierCurveTo(-r * 2.3 * k, r * 1.3, -r * 1.8, wide * k, -r * 0.6, wide * k);
    ctx.bezierCurveTo(r * 0.35, wide * k, r * 1.1 * k, wide * 0.75 * k, r * 1.1 * k, 0);
    ctx.closePath();
  };
  ctx.fillStyle = h.colour;
  ctx.strokeStyle = h.dark;
  ctx.lineWidth = 2;
  shape(1);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = h.inner;
  shape(0.72);
  ctx.fill();
  // the ribs under the skin
  ctx.strokeStyle = 'rgba(0,0,0,.14)';
  ctx.lineWidth = Math.max(1, r * 0.07);
  for (const side of [-1, 1]) {
    for (const x of [-0.2, -0.9, -1.6]) {
      ctx.beginPath();
      ctx.moveTo(r * x, side * r * 0.5);
      ctx.quadraticCurveTo(r * (x + 0.3), side * wide * 0.5, r * (x - 0.1), side * wide * 0.74);
      ctx.stroke();
    }
  }
  // the two rings, joined
  ctx.strokeStyle = h.mark;
  ctx.lineWidth = Math.max(1.5, r * 0.16);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(-r * 1.25, side * r * 0.72, r * 0.36, 0, TAU);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-r * 0.95, -r * 0.5);
  ctx.quadraticCurveTo(-r * 0.5, 0, -r * 0.95, r * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** The outline of the head, in the head's own space (x forward), k = how much bigger than life. */
function headPath(ctx, kind, r, k = 1) {
  const q = (a, b, c, d) => ctx.quadraticCurveTo(a * r * k, b * r * k, c * r * k, d * r * k);
  ctx.beginPath();
  if (kind === 'viper') {
    ctx.moveTo(1.3 * r * k, 0);
    q(1.25, -0.55, 0.5, -0.84);
    q(-0.45, -1.4, -0.95, -0.8);
    q(-1.08, 0, -0.95, 0.8);
    q(-0.45, 1.4, 0.5, 0.84);
    q(1.25, 0.55, 1.3, 0);
  } else if (kind === 'dragon') {
    ctx.moveTo(1.75 * r * k, 0);
    q(1.78, -0.5, 1.2, -0.54);
    q(0.75, -0.56, 0.45, -0.94);
    q(-0.25, -1.24, -0.85, -0.86);
    q(-1.08, 0, -0.85, 0.86);
    q(-0.25, 1.24, 0.45, 0.94);
    q(0.75, 0.56, 1.2, 0.54);
    q(1.78, 0.5, 1.75, 0);
  } else {
    ctx.ellipse(r * 0.1 * k, 0, r * 1.22 * k, r * 1.08 * k, 0, 0, TAU);
  }
  ctx.closePath();
}

function drawHorns(ctx, h, r, t, outline) {
  for (const side of [-1, 1]) {
    let tipX;
    let tipY;
    ctx.fillStyle = h.colour;
    ctx.strokeStyle = h.edge || outline;
    ctx.lineWidth = Math.max(1.2, r * 0.09);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (h.kind === 'viper') {
      // a short spike over each eye, leaning out and a little back
      ctx.moveTo(r * 0.7, side * r * 0.82);
      ctx.quadraticCurveTo(r * 0.3, side * r * 1.3, r * 0.02, side * r * 1.78);
      ctx.quadraticCurveTo(r * 0.0, side * r * 1.2, r * 0.14, side * r * 0.86);
      tipX = r * 0.04;
      tipY = side * r * 1.68;
    } else if (h.kind === 'demon') {
      // out to the side, then swept back, the tips curving in again
      ctx.moveTo(-r * 0.05, side * r * 0.6);
      ctx.quadraticCurveTo(-r * 0.35, side * r * 2.35, -r * 2.15, side * r * 1.95);
      ctx.quadraticCurveTo(-r * 1.05, side * r * 1.7, -r * 0.82, side * r * 0.52);
      tipX = -r * 2.02;
      tipY = side * r * 1.93;
    } else {
      // a dragon's: long, swept back and out, with a small second point
      ctx.moveTo(-r * 0.15, side * r * 0.62);
      ctx.quadraticCurveTo(-r * 0.9, side * r * 1.75, -r * 2.75, side * r * 1.9);
      ctx.quadraticCurveTo(-r * 1.9, side * r * 1.55, -r * 1.5, side * r * 1.25);
      ctx.lineTo(-r * 1.75, side * r * 0.95);
      ctx.quadraticCurveTo(-r * 1.2, side * r * 0.95, -r * 0.85, side * r * 0.5);
      tipX = -r * 2.6;
      tipY = side * r * 1.87;
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (h.tip) {
      if (h.glow) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgba(h.glow, 0.35 + 0.2 * Math.sin(t * 5));
        ctx.beginPath();
        ctx.arc(tipX, tipY, r * 0.42, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.fillStyle = h.tip;
      ctx.beginPath();
      ctx.arc(tipX, tipY, r * 0.15, 0, TAU);
      ctx.fill();
    }
  }
}

function drawHead(ctx, s, sk, r, t, glow) {
  const kind = sk.headKind || 'round';
  const snout = kind === 'dragon' ? 1.75 : kind === 'viper' ? 1.3 : 1.32;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.a);
  ctx.lineCap = 'round';
  // the tongue flicks now and then
  if (Math.sin(t * 3.1 + s.id * 1.9) > 0.55) {
    const from = r * (snout - 0.25);
    const len = r * (0.5 + 0.4 * Math.sin(t * 22));
    ctx.strokeStyle = '#d7263d';
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(from, 0);
    ctx.lineTo(from + len, 0);
    ctx.lineTo(from + len + r * 0.25, -r * 0.2);
    ctx.moveTo(from + len, 0);
    ctx.lineTo(from + len + r * 0.25, r * 0.2);
    ctx.stroke();
  }
  // a dragon's whiskers trail from the snout and sway
  if (sk.whiskers) {
    ctx.strokeStyle = sk.whiskers;
    ctx.lineWidth = Math.max(1.2, r * 0.1);
    for (const side of [-1, 1]) {
      const sway = Math.sin(t * 2.4 + side) * r * 0.25;
      ctx.beginPath();
      ctx.moveTo(r * 1.45, side * r * 0.42);
      ctx.quadraticCurveTo(r * 1.95, side * r * 1.15 + sway, r * 0.75, side * r * 1.85 + sway);
      ctx.stroke();
    }
  }
  // spikes at the back corners of a dragon's jaw
  if (sk.frill) {
    ctx.fillStyle = sk.frill;
    ctx.strokeStyle = sk.outline;
    ctx.lineWidth = Math.max(1, r * 0.08);
    for (const side of [-1, 1]) {
      for (const [x, len] of [[-0.35, 0.62], [-0.72, 0.5]]) {
        ctx.beginPath();
        ctx.moveTo(r * (x + 0.28), side * r * 0.86);
        ctx.lineTo(r * (x - 0.42), side * r * (0.98 + len));
        ctx.lineTo(r * (x - 0.22), side * r * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  // a rim of another colour round the head (the sea snake's yellow lips)
  if (sk.lip) {
    ctx.fillStyle = sk.lip;
    headPath(ctx, kind, r, 1.14);
    ctx.fill();
  }
  ctx.fillStyle = sk.head;
  ctx.strokeStyle = sk.outline;
  ctx.lineWidth = 2;
  headPath(ctx, kind, r);
  ctx.fill();
  ctx.stroke();
  // a head that shines: a line of its light round the edge
  if (sk.rim) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(sk.rim, 0.45 + 0.25 * Math.sin(t * 3 + s.id));
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    headPath(ctx, kind, r, 0.9);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  // roundness
  ctx.fillStyle = 'rgba(255,255,255,.13)';
  ctx.beginPath();
  ctx.ellipse(r * 0.15, 0, r * 0.78, r * 0.4, 0, 0, TAU);
  ctx.fill();
  if (sk.horns) drawHorns(ctx, sk.horns, r, t, sk.outline);
  // feathers (or flames) on the back of the head, laid back over the neck and spread like a fan
  if (sk.crest) {
    const c = sk.crest;
    for (const k of [-2, 2, -1, 1, 0]) {
      ctx.save();
      ctx.translate(-r * 0.45, k * r * 0.2);
      ctx.rotate(Math.PI + k * 0.33 + Math.sin(t * 3 + k) * 0.06);
      const len = r * (2.5 - Math.abs(k) * 0.4) * (c.flame ? 0.9 + 0.1 * Math.sin(t * 10 + k) : 1);
      if (c.stalk) {
        ctx.strokeStyle = c.stalk;
        ctx.lineWidth = Math.max(1.2, r * 0.1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(len, 0);
        ctx.stroke();
        ctx.fillStyle = c.colours[Math.abs(k)];
        ctx.beginPath();
        ctx.arc(len, 0, r * 0.3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = c.dots;
        ctx.beginPath();
        ctx.arc(len, 0, r * 0.14, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = c.colours[Math.abs(k)];
        ctx.strokeStyle = c.edge;
        ctx.lineWidth = Math.max(1, r * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.5, r * 0.36, len, 0);
        ctx.quadraticCurveTo(len * 0.5, -r * 0.36, 0, 0);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  if (sk.headMark) {
    ctx.strokeStyle = sk.headMark;
    ctx.lineWidth = r * 0.26;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.62);
    ctx.lineTo(r * 0.75, 0);
    ctx.lineTo(-r * 0.5, r * 0.62);
    ctx.stroke();
  }

  // eyes on top of the head; they look where the snake is turning
  const e = sk.eyes || {};
  const look = Math.max(-0.9, Math.min(0.9, angDiff(s.ta, s.a)));
  const blink = (t * 0.37 + s.id * 0.61) % 1 < 0.035;
  const ex = r * (kind === 'dragon' ? 0.5 : 0.38);
  const eyeLight = e.glowHue ? glow : e.glow;
  for (const side of [-1, 1]) {
    const ey = side * r * (kind === 'viper' ? 0.58 : 0.52);
    if (eyeLight) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rgba(eyeLight, 0.4);
      ctx.beginPath();
      ctx.arc(ex, ey, r * 0.62, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (blink) {
      ctx.strokeStyle = sk.outline;
      ctx.lineWidth = Math.max(1.5, r * 0.1);
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.2, ey);
      ctx.lineTo(ex + r * 0.2, ey);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = e.white || '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ex, ey, r * 0.34, 0, TAU);
    ctx.fill();
    ctx.stroke();
    if (e.iris) {
      ctx.fillStyle = e.iris;
      ctx.beginPath();
      ctx.arc(ex + r * 0.06, ey + look * r * 0.08, r * 0.26, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#1b1024';
    ctx.beginPath();
    if (e.pupil === 'slit') ctx.ellipse(ex + r * 0.08, ey + look * r * 0.1, r * 0.22, r * 0.075, 0, 0, TAU);
    else ctx.arc(ex + r * 0.12, ey + look * r * 0.13, r * (e.iris ? 0.14 : 0.18), 0, TAU);
    ctx.fill();
    // the small light in the eye
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath();
    ctx.arc(ex - r * 0.04, ey - r * 0.1, r * 0.07, 0, TAU);
    ctx.fill();
    // a heavy lid over the inner back of the eye makes a viper or a dragon look stern
    if (kind !== 'round') {
      const R = r * 0.36;
      const mid = Math.atan2(-side * 0.72, -0.62);
      const half = Math.acos(0.22);
      ctx.fillStyle = sk.lid || sk.head;
      ctx.strokeStyle = sk.outline;
      ctx.lineWidth = Math.max(1.2, r * 0.1);
      ctx.beginPath();
      ctx.arc(ex, ey, R, mid - half, mid + half);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  // nostrils
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.beginPath();
  ctx.arc(r * (snout - 0.27), -r * 0.2, r * 0.06, 0, TAU);
  ctx.arc(r * (snout - 0.27), r * 0.2, r * 0.06, 0, TAU);
  ctx.fill();
  if (sk.fangs) {
    ctx.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(r * (snout - 0.2), side * r * 0.36);
      ctx.quadraticCurveTo(r * (snout + 0.08), side * r * 0.34, r * (snout + 0.2), side * r * 0.16);
      ctx.lineTo(r * (snout - 0.1), side * r * 0.18);
      ctx.closePath();
      ctx.fill();
    }
  }
  // a dragon breathes out a little smoke
  if (sk.smoke) {
    for (let k = 0; k < 4; k++) {
      const life = (t * 0.9 + k * 0.25) % 1;
      ctx.fillStyle = `rgba(90,90,90,${(1 - life) * 0.35})`;
      ctx.beginPath();
      ctx.arc(r * (snout + 0.1 + life * 1.3), (k % 2 ? 1 : -1) * r * (0.2 + life * 0.5), r * (0.14 + life * 0.3), 0, TAU);
      ctx.fill();
    }
  }
  // speed streaks
  if (s.moving > CFG.SPEED * 1.2) {
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 3;
    for (const side of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(-r * 1.6, side * r * 0.9);
      ctx.lineTo(-r * 2.6 - ((t * 300 + side * 40) % 30), side * r * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}
