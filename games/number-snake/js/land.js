// What lies on each map beyond flat ground (his note, 13 Dec: every map must PLAY differently, so there is a
// reason to open it). Only shapes and numbers are here: the rules (rules.js) and the drawing (maps.js) both read
// them, so what the pupil sees is exactly what the rules use.
//
//   desert  plain: the learning field
//   oasis   a river with a current (with it: carried along; against it: held back), and bushes that hide a
//           snake from the hunters
//   beach   the tide: the sea rises over half the field and slows whoever is in it, then leaves a line of
//           pearls; a chest washes up, and a question opens it
//   night   dark; a right answer lights the whole field for a while; stars fall, and whoever gets there eats them
//   snow    a frozen lake in the middle, full of food: on ice a snake is faster for free but can hardly turn
// Later maps also give more length for a right answer.

export const LAND = {
  // SWITCHES (true = on). Each can be turned off here without touching anything else.
  RIVER: true,
  BUSHES: true,
  TIDE: true,
  CHESTS: true,
  NIGHT_LIGHT: true,
  STARS: true,
  LAKE: true,
  BONUS: true,
  // rocks are solid: a snake's head slides round one and its body bends round after it (a rock never kills).
  // false = rocks are only painted on the ground, as before.
  ROCKS: true,
  // (how fast a rock turns a head along its side, in turns of a radian a second: more than a snake can steer)
  ROCK_TURN: 9,
  // what stands on a field is solid like the rocks (his note, 13 Dec: «why can I walk through the camel?»):
  // camels, the well, the fire, tree trunks, posts, the sandcastle, the boat, the igloo, the snowmen.
  // A head slides round each; none of them kills. false = they are only painted.
  SOLID_PROPS: true,
  // the small animals (lizards, crabs, butterflies, penguins) see a snake coming and run from it.
  // false = they take no notice of snakes.
  SHY: true,
  // the dhub lizards can be caught (his wish, 15 Dec). A lizard runs faster than any snake, but only for LIZ_RUN_S;
  // then it is tired for LIZ_TIRED_S and runs at LIZ_TIRED, slower than a boosting snake. One near its burrow just
  // dives in, so the way to catch one: come at it from its burrow's side (it then runs into the open), boost after
  // it, and touch it with the head once it tires. The freeze ability stops lizards within 650 for 4 s too.
  // A caught lizard gives LIZ_V × the map's growth; a new one comes out of the burrow LIZ_BACK_S later.
  // false = they are scenery and cannot be caught.
  CATCH_LIZARDS: true,
  LIZ_RUN_S: 1.6,
  LIZ_TIRED_S: 3,
  LIZ_TIRED: 110,
  LIZ_V: 8,
  LIZ_BACK_S: 30,
  // a head that bumps a tree's trunk shakes it: a few pieces of food fall round it (then the tree rests).
  // false = a tree is only a trunk to go round.
  TREE_FOOD: true,
  TREE_FOOD_N: 4,
  TREE_REST: 30,
  // jars (desert, night, oasis), sand towers (beach) and snowmen (snow) BREAK when a head goes into one at full
  // speed: what was in it lies about, and it stands again after BREAK_BACK seconds. Slowly, it is solid like
  // a rock. false = they are only solid.
  BREAKS: true,
  BREAK_FOOD: 9,
  BREAK_BACK: 45,
  // a head caught between two solid things, or pressed on one for a second without getting anywhere, is sent
  // out the open way for UNWEDGE_S seconds, and a jar (tower, snowman) it is squeezed against gives way.
  // false = as before (a head could stay caught).
  UNWEDGE: true,
  UNWEDGE_S: 0.45,
  // the dunes are HILLS (his note, 15 Dec: the snake should show it is going up or down): a snake climbing a
  // dune is slower (down to HILL_UP of its speed on the steepest side), one coming down is faster (up to
  // HILL_DOWN); where its body lies over a crest it is drawn thicker (nearer the eye), darker on the shaded
  // side and lighter on the sunlit one. Desert and desert night only: the other fields are flat.
  // false = the dunes are only painted.
  HILLS: true,
  HILL_UP: 0.78,
  HILL_DOWN: 1.22,
  HILL_SWELL: 0.18,

  // the river: how fast its water carries a snake (a plain snake moves at 150), and half its width
  RIVER_PUSH: 70,
  RIVER_HALF: 92,
  BUSH_N: 9,

  // the tide: seconds of low water, of warning, of rising, of high water, of falling
  TIDE_EVERY: 34,
  TIDE_WARN: 4,
  TIDE_RISE: 5,
  TIDE_HOLD: 5,
  TIDE_FALL: 6,
  // a snake in the sea moves at this share of its speed
  SEA_SLOW: 0.55,
  PEARLS: 24,
  PEARL_V: 3,

  // the night: seconds of light after a right answer; a star every so many seconds, seen coming this long
  LIGHT_S: 20,
  STAR_EVERY: 24,
  STAR_WARN: 4.5,
  STAR_FOOD: 10,
  STAR_V: 4,

  // the frozen lake: its radius, speed and turning on ice (1 = as on snow), the share of new food put on it
  LAKE_R: 500,
  ICE_SPEED: 1.25,
  ICE_TURN: 0.6,
  LAKE_FOOD: 0.3,

  // how much more a right answer grows the snake on each map
  GROW: { desert: 1, oasis: 1.15, beach: 1.3, night: 1.45, snow: 1.6 },
};

const TAU = Math.PI * 2;

/** The map's land, made once for a round. rng = the round's own random numbers. */
/**
 * How many of a thing a field of this size holds: n was counted for the old field (R = 1500), and grows with the
 * field's area (pow = 2), or with its width (pow = 1) for things that lie along a line.
 */
export const more = (land, n, pow = 2) => Math.round(n * (land.R / 1500) ** pow);

export function makeLand(map, R, rng) {
  const land = { map, R, _rocks: new Map() };
  if (map === 'oasis') {
    if (LAND.RIVER) land.river = { th: rng() * TAU, len: R, amp: R * 0.2, turns: 2.5, ph: rng() * TAU, half: LAND.RIVER_HALF };
    land.bushes = [];
    for (let tries = 0; LAND.BUSHES && land.bushes.length < more(land, LAND.BUSH_N) && tries < 500; tries++) {
      const a = rng() * TAU;
      const d = (0.25 + 0.6 * Math.sqrt(rng())) * R;
      const b = { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 78 + rng() * 34 };
      if (riverAt(land, b.x, b.y, b.r + 40)) continue;
      if (land.bushes.some((o) => Math.hypot(o.x - b.x, o.y - b.y) < 330)) continue;
      land.bushes.push(b);
    }
  } else if (map === 'beach') {
    // the sea lies to the south: everything below the shore line is water
    land.sea = true;
    land.low = R * 0.6;
    land.high = R * 0.28;
    land.level = land.low;
    land.wetTo = land.low;
    land.tide = { phase: 'low', at: 16, told: false };
    land.chests = [];
  } else if (map === 'night') {
    land.night = true;
    land.stars = [];
    land.nextStar = 14;
    land.lightUntil = 0;
  } else if (map === 'snow') {
    if (LAND.LAKE) land.lake = { x: 0, y: 0, r: LAND.LAKE_R };
  }
  return land;
}

// ---------------------------------------------------------------- the river (oasis)

const FLOW = { x: 0, y: 0, d: 0 };
/**
 * The river at a point: null on dry land, or the direction of its water there (a unit vector, with d = how far
 * from the middle, 0 to 1). `half` may widen the river for a test («is this spot clear of the river?»).
 */
export function riverAt(land, x, y, more = 0) {
  const rv = land.river;
  if (!rv) return null;
  const c = Math.cos(rv.th);
  const s = Math.sin(rv.th);
  const u = x * c + y * s;
  const v = -x * s + y * c;
  const k = (u / rv.len) * rv.turns + rv.ph;
  const slope = ((rv.amp * rv.turns) / rv.len) * Math.cos(k);
  const n = Math.sqrt(1 + slope * slope);
  const d = Math.abs(v - rv.amp * Math.sin(k)) / n;
  if (d > rv.half + more) return null;
  FLOW.x = (c - slope * s) / n;
  FLOW.y = (s + slope * c) / n;
  FLOW.d = d / rv.half;
  return FLOW;
}
/** A point of the river's middle line (k from -1.15 to 1.15 crosses the whole field), moved `off` to one side. */
export function riverPoint(land, k, off = 0) {
  const rv = land.river;
  const u = k * rv.len;
  const q = k * rv.turns + rv.ph;
  const slope = ((rv.amp * rv.turns) / rv.len) * Math.cos(q);
  const n = Math.sqrt(1 + slope * slope);
  const uu = u - (slope / n) * off;
  const vv = rv.amp * Math.sin(q) + off / n;
  const c = Math.cos(rv.th);
  const s = Math.sin(rv.th);
  return { x: uu * c - vv * s, y: uu * s + vv * c };
}

/** The bush whose leaves cover this point, or null. */
export function bushAt(land, x, y) {
  if (!land.bushes) return null;
  for (const b of land.bushes) if (Math.abs(b.x - x) < b.r && Math.hypot(b.x - x, b.y - y) < b.r) return b;
  return null;
}

// ---------------------------------------------------------------- the sea (beach)

/** The shore line: the y of the water's edge at this x, for a sea at `level`. */
export const shoreY = (level, x) => level + 30 * Math.sin(x * 0.004 + 1.3) + 14 * Math.sin(x * 0.0113 + 0.4);
/** Is this point in the sea now? */
export const inSea = (land, x, y) => !!land.sea && y > shoreY(land.level, x);
/** Will this point be under the sea when the tide is in? (The computer snakes leave before it comes.) */
export const seaSoon = (land, x, y) => !!land.sea && land.tide.phase !== 'low' && land.tide.phase !== 'fall' && y > shoreY(land.high, x) - 30;

// ---------------------------------------------------------------- the frozen lake (snow)

/** How far the lake's edge is from its middle in this direction (it is not a perfect circle). */
export const lakeEdge = (lk, th) => lk.r * (1 + 0.07 * Math.sin(3 * th + 1) + 0.04 * Math.sin(7 * th + 2));
export function onIce(land, x, y) {
  const lk = land.lake;
  if (!lk) return false;
  const dx = x - lk.x;
  const dy = y - lk.y;
  const d = Math.hypot(dx, dy);
  if (d > lk.r * 1.12) return false;
  return d < lakeEdge(lk, Math.atan2(dy, dx));
}

/** May a question oasis (or a new snake) be put here? Not in the river, the tide's reach, a bush or the lake. */
export function landFree(land, x, y, room = 90) {
  if (riverAt(land, x, y, room)) return false;
  if (land.sea && y > shoreY(land.high, x) - room) return false;
  if (land.bushes && land.bushes.some((b) => Math.hypot(b.x - x, b.y - y) < b.r + room)) return false;
  if (land.lake && Math.hypot(x - land.lake.x, y - land.lake.y) < land.lake.r * 1.12 + room) return false;
  if (rockAt(land, x, y, room)) return false;
  return true;
}

// ---------------------------------------------------------------- where things stand (the same every round)

/** The landmarks of a field: each { kind, x, y, r } (r = how wide it covers, for fading and for keeping clear). */
export function spotsOf(land) {
  if (land._spots) return land._spots;
  const id = land.map;
  const list = [];
  const R = land.R;
  const rnd = cellRnd;
  const add = (kind, x, y, r, extra) => list.push({ kind, x, y, r, ...extra });
  // (while the list is being made, «is this ground free?» asks about water and rocks only, not about the list itself)
  land._making = true;
  if (id === 'desert' || id === 'night') {
    const flip = id === 'night' ? -1 : 1;
    add('camp', flip * R * 0.38, -R * 0.42, 190);
    add('well', -flip * R * 0.5, R * 0.3, 80);
    // jars: the camp's own, the well's, and a few left about the desert in twos and threes
    add('jar', flip * R * 0.38 - 120, -R * 0.42 + 96, 16, { v: 0 });
    add('jar', flip * R * 0.38 - 96, -R * 0.42 + 106, 16, { v: 1 });
    add('jar', flip * R * 0.38 + 60, -R * 0.42 + 112, 16, { v: 0 });
    // (clear of the well: the biggest snake passes between a jar and the well)
    add('jar', -flip * R * 0.5 + 118, R * 0.3 + 10, 16, { v: 1 });
    add('jar', -flip * R * 0.5 - 116, R * 0.3 + 16, 16, { v: 0 });
    breakables(land, list, 'jar', more(land, 5), 160 + flip, 3);
    for (let i = 0; i < more(land, 7); i++) {
      const a = rnd(i, 131 + flip) * TAU;
      const d = (0.2 + 0.68 * rnd(i, 132 + flip)) * R;
      add('acacia', Math.cos(a) * d, Math.sin(a) * d, 90);
    }
    if (id === 'night') for (let i = 0; i < more(land, 9); i++) add('lantern', Math.cos(i * 0.7 + 0.4) * R * (0.25 + (i % 3) * 0.24), Math.sin(i * 0.7 + 0.4) * R * (0.25 + (i % 3) * 0.24), 30);
  } else if (id === 'oasis') {
    for (const p of groves(land)) {
      for (let i = 0; i < 4; i++) add('palm', p.x + (rnd(i, p.x) - 0.5) * 260, p.y + (rnd(i, p.y) - 0.5) * 220, 80, { v: i % 2 });
    }
    breakables(land, list, 'jar', more(land, 6), 170, 2);
  } else if (id === 'beach') {
    add('castle', -R * 0.3, -R * 0.36, 80);
    add('umbrella', R * 0.36, -R * 0.2, 80);
    add('boat', R * 0.12, R * 0.4, 90);
    add('umbrella', -R * 0.56, -R * 0.08, 80);
    for (let i = 0; i < more(land, 8); i++) add('palm', (rnd(i, 141) - 0.5) * R * 1.5, -R * (0.5 + rnd(i, 142) * 0.36), 80, { v: i % 2 });
    // sand towers a child left: on the dry sand, above the highest water
    breakables(land, list, 'tower', more(land, 7), 180, 2, (x, y) => y < land.high - 170);
  } else if (id === 'snow') {
    add('igloo', R * 0.5, -R * 0.42, 100);
    add('snowman', -R * 0.46, -R * 0.36, 40);
    add('snowman', R * 0.2, R * 0.62, 40);
    add('hole', 150, 120, 40);
    breakables(land, list, 'snowman', more(land, 4), 190, 1);
    for (let i = 0; i < more(land, 26); i++) {
      const a = rnd(i, 151) * TAU;
      const d = (0.42 + 0.5 * rnd(i, 152)) * R;
      add('pine', Math.cos(a) * d, Math.sin(a) * d, 60, { v: i % 3 ? 1 : 0 });
    }
  }
  // (nothing stands in the river or on a bush, and only the fishing hole on the lake)
  const kept = list.filter((p) => !riverAt(land, p.x, p.y, 70) && !(land.bushes || []).some((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r + 60) && (p.kind === 'hole' || !land.lake || Math.hypot(p.x, p.y) > land.lake.r * 1.2) && Math.hypot(p.x, p.y) < R - 70);
  kept.sort((a, b) => a.y - b.y);
  land._making = false;
  land._spots = kept;
  return kept;
}
/**
 * Things that break (jars, sand towers, snowmen) put about a field in small groups: `groups` places, up to `each`
 * in a place, clear of the water and of what already stands there. The same on every device (no chance at play time).
 */
function breakables(land, list, kind, groups, salt, each, ok) {
  const R = land.R;
  for (let i = 0; i < groups; i++) {
    for (let tries = 0; tries < 8; tries++) {
      const a = cellRnd(i * 8 + tries, salt) * TAU;
      const d = (0.16 + 0.7 * Math.sqrt(cellRnd(i * 8 + tries, salt + 1))) * R;
      const x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (ok && !ok(x, y)) continue;
      if (!landFree(land, x, y, 70)) continue;
      if (list.some((p) => Math.hypot(p.x - x, p.y - y) < p.r + 110)) continue;
      const n = 1 + Math.floor(cellRnd(i, salt + 2) * each);
      for (let k = 0; k < n; k++) list.push({ kind, x: x + (k - (n - 1) / 2) * 24, y: y + (k % 2) * 6, r: 16, v: (i + k) % 2 });
      break;
    }
  }
}
// ---------------------------------------------------------------- the dunes (desert, desert night)

/**
 * The long ridges of sand of a field: where each lies and how it bends. maps.js PAINTS them from this list and
 * hillAt() reads heights from it, so what is seen and what is felt are the same hills.
 */
export function ridgesOf(land) {
  if (land._ridges) return land._ridges;
  const list = [];
  if (land.map === 'desert' || land.map === 'night') {
    const seed = land.map.charCodeAt(0) + land.map.charCodeAt(1);
    const Q = land.R / 1500;
    for (let i = 0; i < Math.round(15 * Q * Q); i++) {
      list.push({
        x: (cellRnd(i, seed + 5) - 0.5) * 2900 * Q,
        y: (cellRnd(i, seed + 6) - 0.5) * 2900 * Q,
        len: 520 + cellRnd(i, seed + 7) * 560,
        amp: 34 + cellRnd(i, seed + 8) * 40,
        wide: 120 + cellRnd(i, seed + 9) * 90,
        ph: cellRnd(i, seed + 10) * TAU,
        rot: -0.42 + (cellRnd(i, seed + 11) - 0.5) * 0.3,
      });
    }
  }
  land._ridges = list;
  return list;
}
const HILL_CELL = 32;
/** The heights of the field, worked out once: a grid of how high the ground is (0 to 1), signed by the side of the dune (minus = sunlit, plus = shaded). */
function hillGrid(land) {
  if (land._hills) return land._hills;
  const n = Math.ceil((land.R * 2 + 400) / HILL_CELL) + 2;
  const g = { n, o: -(n * HILL_CELL) / 2, v: new Float32Array(n * n) };
  for (const k of ridgesOf(land)) {
    const c = Math.cos(k.rot);
    const s = Math.sin(k.rot);
    const reach = k.len / 2 + k.wide + k.amp + HILL_CELL;
    const i0 = Math.max(0, Math.floor((k.x - reach - g.o) / HILL_CELL));
    const i1 = Math.min(n - 1, Math.ceil((k.x + reach - g.o) / HILL_CELL));
    const j0 = Math.max(0, Math.floor((k.y - reach - g.o) / HILL_CELL));
    const j1 = Math.min(n - 1, Math.ceil((k.y + reach - g.o) / HILL_CELL));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const dx = g.o + i * HILL_CELL - k.x;
        const dy = g.o + j * HILL_CELL - k.y;
        const lx = dx * c + dy * s;
        const ly = -dx * s + dy * c;
        const u = lx / k.len + 0.5;
        if (u <= 0 || u >= 1) continue;
        const taper = Math.sin(u * Math.PI);
        const d = ly - Math.sin(u * TAU * 1.5 + k.ph) * k.amp;
        const wd = k.wide * taper;
        if (Math.abs(d) >= wd) continue;
        const h = (1 - Math.abs(d) / wd) * taper;
        const at = j * n + i;
        if (h > Math.abs(g.v[at])) g.v[at] = d < 0 ? -h : h;
      }
    }
  }
  land._hills = g;
  return g;
}
/** How high the ground is at (x, y): 0 on the flat, up to 1 on a crest; minus on a dune's sunlit side, plus on its shaded side. */
export function hillAt(land, x, y) {
  if (!LAND.HILLS || !land || !ridgesOf(land).length) return 0;
  const g = hillGrid(land);
  const fx = (x - g.o) / HILL_CELL;
  const fy = (y - g.o) / HILL_CELL;
  const i = Math.floor(fx);
  const j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= g.n - 1 || j >= g.n - 1) return 0;
  const ax = fx - i;
  const ay = fy - j;
  const a = g.v[j * g.n + i];
  const b = g.v[j * g.n + i + 1];
  const c = g.v[(j + 1) * g.n + i];
  const d = g.v[(j + 1) * g.n + i + 1];
  // (the height is smoothed between the grid's points; the side is the nearest point's)
  const h = (Math.abs(a) * (1 - ax) + Math.abs(b) * ax) * (1 - ay) + (Math.abs(c) * (1 - ax) + Math.abs(d) * ax) * ay;
  const near = ay < 0.5 ? (ax < 0.5 ? a : b) : ax < 0.5 ? c : d;
  return near < 0 ? -h : h;
}

/** The palm groves of the oasis: a few fixed places, clear of the river. */
export function groves(land) {
  const out = [];
  for (let i = 0; i < 9; i++) {
    const a = cellRnd(i, 161) * TAU;
    const d = (0.2 + 0.62 * cellRnd(i, 162)) * land.R;
    const p = { x: Math.cos(a) * d, y: Math.sin(a) * d };
    if (!riverAt(land, p.x, p.y, 150)) out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------- the small things strewn over a field
// Which thing lies where is fixed by the place itself (no list is kept), so the drawing (maps.js) and the rules
// agree on where every rock is.

export const STREW = 150;
export const cellRnd = (i, j) => {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
function isRock(land, x, y, pick, patch) {
  if (land.map === 'oasis') return pick === 7;
  if (land.map === 'beach') return pick === 8 && y > shoreY(land.high, x) - 40;
  if (land.map === 'snow') return pick === 3 && !(land.lake && Math.hypot(x, y) < land.lake.r * 1.12);
  // the desert, by day and by night
  return pick < 5 && !(pick < 3 && patch > 0.4);
}
/** The thing of strew cell (i, j), or null: where it lies, the numbers that say what it is, and if it is a rock. */
export function strewAt(land, i, j) {
  const h = cellRnd(i + 31, j + 17);
  if (h > 0.6) return null;
  const x = (i + 0.15 + 0.7 * cellRnd(i, j + 7)) * STREW;
  const y = (j + 0.15 + 0.7 * cellRnd(i + 3, j)) * STREW;
  if (Math.hypot(x, y) > land.R - 50) return null;
  if (land.river && riverAt(land, x, y, 12)) return null;
  // (things come in patches: this number changes slowly from place to place)
  const patch = cellRnd(Math.floor(i / 3) + 5, Math.floor(j / 3) + 9);
  const pick = Math.floor(h * 1000) % 10;
  const v = Math.floor(h * 7919) % 3;
  return { x, y, patch, pick, v, rock: isRock(land, x, y, pick, patch) };
}
/** The rock of strew cell (i, j) as a solid round thing, or null. Worked out once, then kept. */
function rockOf(land, i, j) {
  const key = cellKey(i, j);
  let k = land._rocks.get(key);
  if (k === undefined) {
    const c = strewAt(land, i, j);
    // (the painted rock stands UP from its foot, so its middle is a little above where it lies)
    k = c && c.rock ? { x: c.x, y: c.y - (15 + c.v * 5) * 0.85, r: (20 + c.v * 8) * 0.85, foot: c.y } : null;
    land._rocks.set(key, k);
  }
  return k;
}
// What is solid in each landmark: rounds [dx, dy, r] from the place it stands (its foot). A tree is solid only at
// its trunk (a snake still passes under the crown); the tent is a roof (a snake goes in under it).
const SOLID = {
  camp: [[-244, 12, 23], [-206, 12, 25], [272, -58, 23], [234, -58, 25], [150, 50, 15]],
  well: [[0, -20, 31]],
  acacia: [[0, -7, 9]],
  lantern: [[0, -4, 6]],
  palm: [[0, -8, 10]],
  castle: [[-34, -30, 30], [34, -30, 30], [0, -40, 36]],
  umbrella: [[0, -4, 6]],
  boat: [[-56, -16, 22], [-20, -14, 25], [18, -14, 25], [56, -18, 21]],
  igloo: [[0, -34, 58]],
  snowman: [[0, -20, 22]],
  jar: [[0, -10, 12]],
  tower: [[0, -10, 15]],
  pine: [[0, -8, 9]],
};
const cellKey = (i, j) => (i + 2048) * 4096 + (j + 2048);
/** The solid rounds of the landmarks, sorted into the strew cells they can be touched from. Made once. */
const NOTHING = new Map();
function fixedOf(land) {
  if (land._fixed) return land._fixed;
  if (land._making) return NOTHING;
  const grid = new Map();
  const all = [];
  for (const p of spotsOf(land)) {
    for (const [dx, dy, r] of SOLID[p.kind] || []) {
      // (p = the thing itself: what a head bumped, and whether it is broken just now)
      const k = { x: p.x + dx, y: p.y + dy, r, foot: -1e9, kind: p.kind, p };
      all.push(k);
      const reach = r + 50;
      for (let i = Math.floor((k.x - reach) / STREW); i <= Math.floor((k.x + reach) / STREW); i++) {
        for (let j = Math.floor((k.y - reach) / STREW); j <= Math.floor((k.y + reach) / STREW); j++) {
          const key = cellKey(i, j);
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(k);
        }
      }
    }
  }
  land._fixed = grid;
  land._fixedAll = all;
  return grid;
}
/**
 * Each solid thing near (x, y) that is there to bump into now (a beach rock under the tide is not: it is not seen
 * either). only = 'rocks' (the strewn rocks alone) or 'props' (all but them: what a snake that goes over the rocks
 * still bumps into, CFG.ROCK_OVER); null = both.
 */
function rocksNear(land, x, y, each, all = false, only = null) {
  const ci = Math.floor(x / STREW);
  const cj = Math.floor(y / STREW);
  if (LAND.ROCKS && only !== 'props') {
    for (let i = ci - 1; i <= ci + 1; i++) {
      for (let j = cj - 1; j <= cj + 1; j++) {
        const k = rockOf(land, i, j);
        if (k && !(land.sea && k.foot > shoreY(land.level, k.x) - 8)) each(k);
      }
    }
  }
  if (LAND.SOLID_PROPS && only !== 'rocks') {
    // (a broken thing is not in the way until it stands again; `all` = count it anyway: no food is put where
    // it will stand)
    const list = fixedOf(land).get(cellKey(ci, cj));
    if (list) for (const k of list) if (all || !(k.p.gone > land.t)) each(k);
  }
}
/** Every solid round inside a rectangle (for the check pages, which draw them). */
export function solidsOf(land, x0, y0, x1, y1) {
  const out = [];
  if (!land || !land._rocks) return out;
  if (LAND.ROCKS) {
    for (let i = Math.floor(x0 / STREW) - 1; i <= Math.floor(x1 / STREW) + 1; i++) {
      for (let j = Math.floor(y0 / STREW) - 1; j <= Math.floor(y1 / STREW) + 1; j++) {
        const k = rockOf(land, i, j);
        if (k && !(land.sea && k.foot > shoreY(land.level, k.x) - 8)) out.push(k);
      }
    }
  }
  if (LAND.SOLID_PROPS) {
    fixedOf(land);
    for (const k of land._fixedAll || []) if (k.x > x0 - 80 && k.x < x1 + 80 && k.y > y0 - 80 && k.y < y1 + 80 && !(k.p.gone > land.t)) out.push(k);
  }
  return out;
}
/**
 * A rock is solid (LAND.ROCKS). A head (s.x, s.y, heading s.a, radius rad) that runs into one is put back at its
 * side and turned along it, the way it was already leaning, so the snake slides round the rock and its body
 * bends round after it. A rock never kills. Returns true if the head touched one.
 * over = this snake goes over the rocks (CFG.ROCK_OVER): only the things that stand turn it.
 */
export function rockSlide(land, s, rad, dt, over = false) {
  if (!land._rocks) return false;
  let hit = false;
  let hits = 0;
  let sx = 0;
  let sy = 0;
  s.hitK = null;
  s.hitSoft = null;
  rocksNear(land, s.x, s.y, (k) => {
    const dx = s.x - k.x;
    const dy = s.y - k.y;
    const d = Math.hypot(dx, dy);
    const min = k.r + rad;
    if (d >= min) return;
    hit = true;
    hits++;
    s.hitK = k;
    if (k.p && SOFT[k.p.kind]) s.hitSoft = k.p;
    const nx = d > 0.01 ? dx / d : -Math.cos(s.a);
    const ny = d > 0.01 ? dy / d : -Math.sin(s.a);
    sx += nx;
    sy += ny;
    s.x = k.x + nx * min;
    s.y = k.y + ny * min;
    const hx = Math.cos(s.a);
    const hy = Math.sin(s.a);
    // (only a head that is going INTO the rock is turned; and not one that is being sent out of a tight place:
    // two rocks would turn it against each other, harder than any steering, and hold it there)
    if (s.pushT > 0 || hx * nx + hy * ny >= 0) return;
    let side = hy * nx - hx * ny;
    // (straight at its middle: each snake has its own side to go round)
    if (Math.abs(side) < 0.05) side = s.id % 2 ? 1 : -1;
    const ta = side > 0 ? Math.atan2(nx, -ny) : Math.atan2(-nx, ny);
    const diff = ((((ta - s.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    const turn = LAND.ROCK_TURN * dt;
    s.a += Math.max(-turn, Math.min(turn, diff));
  }, false, over ? 'props' : null);
  // CAUGHT between two solid things (his note, 15 Dec: the head wedged between the well and a jar and could not
  // get out): each one turns the head into the other. The way out is the open side, which is where their two
  // sides point together; the head is sent that way for a moment, whatever the steering says.
  s.wedged = hits >= 2;
  if (s.wedged && LAND.UNWEDGE) {
    const out = Math.hypot(sx, sy) > 0.2 ? Math.atan2(sy, sx) : s.a + Math.PI;
    s.pushA = out;
    s.pushT = LAND.UNWEDGE_S;
  }
  if (hit && s.pushT > 0) {
    // on its way out: the head swings to the open side at once (a snake doubling back on itself)
    const diff = ((((s.pushA - s.a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    const turn = LAND.ROCK_TURN * 2 * dt;
    s.a += Math.max(-turn, Math.min(turn, diff));
  }
  return hit;
}
// (what gives way when a head is squeezed against it: see LAND.BREAKS)
const SOFT = { jar: 1, tower: 1, snowman: 1 };
/**
 * Is there a rock at (x, y), for a head of radius rad? (how a snake that looks ahead sees one)
 * only = 'rocks' or 'props' to ask about one kind alone (see rocksNear).
 */
export function rockAt(land, x, y, rad = 0, only = null) {
  if (!land || !land._rocks) return false;
  let hit = false;
  rocksNear(land, x, y, (k) => {
    if (Math.hypot(x - k.x, y - k.y) < k.r + rad) hit = true;
  }, false, only);
  return hit;
}
/**
 * How high a rock lifts a body that lies over it at (x, y), for the drawing of a snake big enough to go over the
 * rocks (CFG.ROCK_OVER): 0 off the rocks, up to 1 over a rock's middle, the way hillAt gives a dune: below 0 on the
 * side the sun lights (the top left), above 0 on the shaded side.
 */
export function rockSwell(land, x, y) {
  if (!land || !land._rocks || !LAND.ROCKS) return 0;
  let h = 0;
  let side = 1;
  rocksNear(land, x, y, (k) => {
    const dx = x - k.x;
    const dy = y - k.y;
    const q = (dx * dx + dy * dy) / (k.r * k.r);
    if (q >= 1) return;
    const v = Math.sqrt(1 - q);
    if (v > h) {
      h = v;
      side = dx + dy < 0 ? -1 : 1;
    }
  }, false, 'rocks');
  return h * side;
}
/** A place for food: (x, y) itself, or just outside the rock it would lie in (so it can always be eaten). */
export function offRock(land, x, y, room = 12) {
  if (!land || !land._rocks) return null;
  let out = null;
  rocksNear(land, x, y, (k) => {
    const dx = x - k.x;
    const dy = y - k.y;
    const d = Math.hypot(dx, dy);
    if (d >= k.r + room) return;
    const nx = d > 0.01 ? dx / d : 0;
    const ny = d > 0.01 ? dy / d : 1;
    out = { x: k.x + nx * (k.r + room), y: k.y + ny * (k.r + room) };
  }, true);
  return out;
}
