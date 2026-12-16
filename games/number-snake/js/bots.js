// The computer snakes' heads. Each one looks ahead for danger first, then goes for what its kind wants:
// a hunter cuts off smaller snakes, a grazer eats, a coward keeps away from bigger ones. They make mistakes
// (aim noise, slow reactions, wrong beliefs in the number events), so they are beatable and sometimes crash.
import { CFG, radiusOf, bodyLenOf, foodNear, bigForRocks } from './rules.js';
import { inSea, seaSoon, rockAt } from './land.js';

const near = [];

export function think(w, s, dt) {
  s.thinkT -= dt;
  if (s.thinkT > 0) return;
  s.thinkT = s.react * (0.7 + w.rng() * 0.6);
  const r = radiusOf(s.L);
  const ev = w.event;
  const run = ev && ev.phase === 'run';
  const duel = run && ev.type === 'duel';
  const rain = run && ev.type === 'rain';
  s.boost = false;

  // The boss aiming turns to face the pupil; the boss dashing goes straight on, whatever is in the way.
  if (s.boss && (s.mode === 'aim' || s.mode === 'dash')) {
    const me = w.snakes[0];
    // (aiming, it follows him until the lane locks, a moment before the dash)
    const locked = s.mode === 'aim' && w.t >= s.modeUntil - (s.lockS || CFG.BOSS_LOCK_S);
    if (s.mode === 'aim' && me.alive && !locked) s.ta = Math.atan2(me.y - s.y, me.x - s.x);
    else s.ta = s.a;
    s.locked = locked;
    return;
  }

  // The boss about to spit turns to face the pupil until its lines lock; under the ground it does nothing; on
  // its way out it turns its back on him.
  if (s.boss && (s.mode === 'spit' || s.mode === 'under' || s.mode === 'leave' || s.mode === 'roar' || s.mode === 'special')) {
    const me = w.snakes[0];
    // (roaring, it stands and faces him)
    // (its own move: it faces him until the lines lock, then stands)
    if (s.mode === 'special') {
      s.ta = me.alive && !s.locked && w.t < (s.spec ? s.spec.fireAt : 0) ? Math.atan2(me.y - s.y, me.x - s.x) : s.a;
      return;
    }
    if (s.mode === 'roar') {
      s.ta = me.alive ? Math.atan2(me.y - s.y, me.x - s.x) : s.a;
      return;
    }
    if (s.mode === 'spit') {
      s.locked = w.t >= s.modeUntil - CFG.BOSS_SPIT_LOCK_S;
      if (me.alive && !s.locked && s.move === 'spit') s.ta = Math.atan2(me.y - s.y, me.x - s.x);
      else s.ta = s.a;
    } else if (s.mode === 'leave') {
      // (straight away from him, off the field if that is where it leads: it is going)
      s.ta = Math.atan2(s.y - me.y, s.x - me.x);
    }
    return;
  }

  // 1. Danger ahead: turn to the first free side. (The boss turns wide, so it looks further.)
  // (on the ice nobody turns well, so a computer snake looks further too)
  const look = (135 + r * 2) * (s.boss ? 1.5 : 1) * (s.ice ? 1.5 : 1) * (1 + (s.brain || 0) * 0.13);
  if (!clear(w, s, s.a, look, duel)) {
    for (const off of [-0.5, 0.5, -1, 1, -1.6, 1.6]) {
      if (clear(w, s, s.a + off, look, duel)) {
        s.ta = s.a + off * 1.5;
        return;
      }
    }
    s.ta = s.a + 2.4;
    return;
  }

  // The boss wants one thing only: the pupil. (Tired, it just carries on the way it was going.)
  if (s.boss) {
    if (s.mode === 'tired') {
      s.ta = s.a;
      return;
    }
    const goal = bossGoal(w, s) || wanderGoal(w, s);
    let ta = Math.atan2(goal.y - s.y, goal.x - s.x) + (w.rng() - 0.5) * 0.1;
    if (!clear(w, s, ta, look * 0.8, duel)) ta = s.a;
    s.ta = ta;
    return;
  }

  // 1b. A fair start: in the first seconds of a round (and just after a second life) the computer snakes move
  // out of the pupil's way, so his first steps are never ended by a body that crossed in front of him.
  if (!w.attract && w.t < w.graceUntil) {
    const me = w.snakes[0];
    if (me !== s && me.alive && Math.hypot(me.x - s.x, me.y - s.y) < 420) {
      let away = Math.atan2(s.y - me.y, s.x - me.x);
      if (!clear(w, s, away, look * 0.8, duel)) away = s.a;
      s.ta = away;
      return;
    }
  }

  // 1c. The beach: out of the sea, and out of the tide's way before it comes.
  if (w.land.sea && (inSea(w.land, s.x, s.y + 50) || seaSoon(w.land, s.x, s.y))) {
    const north = -Math.PI / 2 + (w.rng() - 0.5) * 0.9;
    if (clear(w, s, north, look * 0.8, duel)) {
      s.ta = north;
      return;
    }
  }

  // 2. What it wants.
  let goal = null;
  // (Titans: a giant hunts the small snakes, a small snake gets away from a giant's head: CFG.TITAN_BOTS)
  if (w.titans && CFG.TITAN_BOTS && CFG.TITAN_SIZE_RULES && !duel && !rain) goal = titanGoal(w, s, r);
  if (rain) goal = fruitGoal(w, s);
  else if (duel) goal = duelGoal(w, s);
  // a star has just fallen near by: everybody runs to it
  if (!goal && w.lure && w.t < w.lure.until) {
    const d = Math.hypot(w.lure.x - s.x, w.lure.y - s.y);
    if (d < 850 && d > 70) goal = { x: w.lure.x, y: w.lure.y, boost: d > 260 && s.kind !== 'coward' };
  }
  // a price is on a snake's head: the hunters (and a grazer that is near) go for it
  if (!goal && w.bounty && !duel && !rain) goal = bountyGoal(w, s);
  // (a clever one in a dear skin is patient: while still small it eats and keeps clear of big heads, and only
  // hunts once it has the length to close round a snake: CFG.SMART_SKINS)
  const growing = (s.brain || 0) >= 1 && s.L < 60;
  if (!goal && (s.kind === 'coward' || growing)) goal = fleeGoal(w, s);
  if (!goal && s.kind === 'hunter' && !duel && !growing) goal = huntGoal(w, s);
  if (!goal && !rain) goal = foodGoal(w, s);
  // (the falcon struck it while it was coming for the pupil: it runs from him for a while: CFG.FALCON_GUARD)
  if (s.fearUntil > w.t && !duel) goal = fearGoal(w, s) || goal;
  if (!goal) goal = wanderGoal(w, s);
  // (whom it is after: the falcon guards the pupil against the ones coming for him)
  s.chasing = goal.chase != null ? goal.chase : -1;

  let ta = Math.atan2(goal.y - s.y, goal.x - s.x) + (w.rng() - 0.5) * s.noise;
  // never steer into danger for a goal
  if (!clear(w, s, ta, look * 0.8, duel)) ta = s.a;
  s.ta = ta;
  if (goal.boost && s.L > 40) s.boost = true;
}

/** Is the way free for `look` ahead in this direction (no edge, no body)? */
export function clear(w, s, angle, look, duel) {
  const r = radiusOf(s.L);
  const cx = Math.cos(angle);
  const cy = Math.sin(angle);
  for (const k of [0.35, 0.7, 1]) {
    const x = s.x + cx * look * k;
    const y = s.y + cy * look * k;
    if (Math.hypot(x, y) > w.R - 45) return false;
    // (a rock is in the way too: it does not kill, but it turns a head where it did not mean to go. A snake big
    // enough to go over the rocks sees only the things that stand: CFG.ROCK_OVER, the same rule as move())
    if (rockAt(w.land, x, y, s.boss ? r * 0.6 : r, bigForRocks(s) || s.overRock ? 'props' : null)) return false;
    for (const o of w.snakes) {
      if (o === s || !o.alive) continue;
      // (a boss under the ground, or fading away, is in nobody's way)
      if (o.boss && (o.mode === 'under' || o.mode === 'leave')) continue;
      // in a duel a snake it believes smaller is food, not danger
      if (duel && believesSmaller(w, s, o)) continue;
      // (the boss, tired after its dash, does not see the pupil's body at all. That is how he can make it
      // crash: by cutting across its way while it is tired.)
      if (s.boss && s.mode === 'tired' && o.id === 0) continue;
      const ro = radiusOf(o.L);
      // (Titans with the size rules: a much smaller snake is no danger to a giant, and a giant's body is only a
      // wall to a small one: what it fears is the giant's head and the ground just in front of it)
      if (w.titans && CFG.TITAN_BOTS && CFG.TITAN_SIZE_RULES && !duel) {
        if (r >= ro * CFG.TITAN_GAP) continue;
        if (ro >= r * CFG.TITAN_GAP) {
          const mx = o.x + Math.cos(o.a) * ro;
          const my = o.y + Math.sin(o.a) * ro;
          if (Math.hypot(mx - x, my - y) < ro * 1.6 + r + 20) return false;
          continue;
        }
      }
      if (Math.hypot(o.x - x, o.y - y) > bodyLenOf(o.L) + ro + 30) continue;
      const hit = ro + r + 10;
      // (a computer snake keeps well away from the pupil's HEAD, so it does not bump him head-on)
      if (Math.hypot(o.x - x, o.y - y) < hit + (o.id === 0 && !w.attract && !s.boss ? 45 : 0)) return false;
      for (let i = 1; i < o.pts.length; i += 2) {
        const p = o.pts[i];
        if (Math.abs(p.x - x) < hit && Math.abs(p.y - y) < hit && Math.hypot(p.x - x, p.y - y) < hit) return false;
      }
    }
  }
  return true;
}

/** What this snake believes about another one's card (wrong now and then, until a card changes). */
function believesSmaller(w, s, o) {
  if (!s.card || !o.card) return false;
  const b = s.believe[o.id];
  if (b && b.mine === s.card && b.theirs === o.card) return b.smaller;
  const truth = o.card.v < s.card.v;
  const smaller = w.rng() < s.err ? !truth : truth;
  s.believe[o.id] = { mine: s.card, theirs: o.card, smaller };
  return smaller;
}

function fruitGoal(w, s) {
  let best = null;
  let bestD = 600;
  for (const f of w.fruits) {
    // it reads each fruit once, and sometimes wrongly
    const wrongRead = ((s.id * 7 + f.id * 13) % 100) / 100 < s.err;
    if ((wrongRead ? !f.ok : f.ok) === false) continue;
    const d = Math.hypot(f.x - s.x, f.y - s.y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best;
}

function duelGoal(w, s) {
  let prey = null;
  let preyD = 520;
  for (const o of w.snakes) {
    if (o === s || !o.alive) continue;
    const d = Math.hypot(o.x - s.x, o.y - s.y);
    if (believesSmaller(w, s, o)) {
      if (d < preyD) {
        preyD = d;
        prey = o;
      }
    } else if (d < 260) {
      // a bigger number close by: get away from its head
      return { x: s.x + (s.x - o.x), y: s.y + (s.y - o.y) };
    }
  }
  if (!prey) return null;
  const mid = prey.pts[Math.floor(prey.pts.length / 3)] || prey;
  return { x: mid.x, y: mid.y, boost: preyD < 300 };
}

/**
 * Titans: a giant goes for the nearest small snake's head (a hunter from further off); a small snake with a
 * giant's head coming at it runs along the giant's body, towards its tail, where the mouth cannot turn quickly.
 */
function titanGoal(w, s, r) {
  let giant = null;
  let gd = 520;
  let prey = null;
  let pd = s.kind === 'hunter' ? 650 : s.kind === 'coward' ? 0 : 330;
  for (const o of w.snakes) {
    if (o === s || !o.alive || o.ghostT > 0) continue;
    const ro = radiusOf(o.L);
    const d = Math.hypot(o.x - s.x, o.y - s.y);
    if (ro >= r * CFG.TITAN_GAP && d < gd) {
      // (only a head that is coming its way)
      const toward = Math.cos(o.a) * (s.x - o.x) + Math.sin(o.a) * (s.y - o.y);
      if (toward > 0) {
        gd = d;
        giant = o;
      }
    } else if (r >= ro * CFG.TITAN_GAP && d < pd) {
      // (a fair start: the pupil is left alone for the first half minute, and only the hunters go for him at all;
      // under a bush he is not seen)
      // (and never a brand-new worm under 40, and from no further than 420)
      if (o.id === 0 && !w.attract && (w.t < 30 || s.kind !== 'hunter' || o.L < 40 || d > 420)) continue;
      if (o.hidden && d > 150) continue;
      pd = d;
      prey = o;
    }
  }
  if (giant) {
    // along the giant's body, towards its tail
    const tail = giant.pts[Math.floor(giant.pts.length * 0.75)] || giant;
    // (unless the tail lies near the edge: then out of the mouth's way to the side nearer the middle)
    if (Math.hypot(tail.x, tail.y) < w.R - 260) return { x: tail.x, y: tail.y, boost: gd < 260 };
    const side = giant.a + Math.PI / 2;
    const sx = Math.cos(side);
    const sy = Math.sin(side);
    const k = sx * -s.x + sy * -s.y > 0 ? 1 : -1;
    return { x: s.x + sx * k * 300, y: s.y + sy * k * 300, boost: gd < 260 };
  }
  if (prey) {
    // a giant turns slowly, so it aims only a little in front of the head
    const lead = 40 + pd * 0.25;
    return { x: prey.x + Math.cos(prey.a) * lead, y: prey.y + Math.sin(prey.a) * lead, boost: false };
  }
  return null;
}

/** Deterred by the falcon (CFG.FALCON_GUARD): straight away from the pupil, fast while he is near. */
function fearGoal(w, s) {
  const me = w.snakes[0];
  if (!me || !me.alive) return null;
  const d = Math.hypot(s.x - me.x, s.y - me.y);
  if (d > 900) return null;
  return { x: s.x + (s.x - me.x), y: s.y + (s.y - me.y), boost: d < 300 && s.L > 40 };
}

function fleeGoal(w, s) {
  for (const o of w.snakes) {
    if (o === s || !o.alive || o.L < s.L * 1.1) continue;
    if (Math.hypot(o.x - s.x, o.y - s.y) < 300) return { x: s.x + (s.x - o.x), y: s.y + (s.y - o.y) };
  }
  return null;
}

/** The boss: straight for a point in front of the pupil's head. Under a bush he is lost from its sight. */
function bossGoal(w, s) {
  const me = w.snakes[0];
  if (!me.alive) return null;
  const d = Math.hypot(me.x - s.x, me.y - s.y);
  if (me.hidden && d > 150) {
    // it goes to where it last saw him, then searches
    if (!s.seen) return null;
    if (Math.hypot(s.seen.x - s.x, s.seen.y - s.y) < 90) {
      s.seen = null;
      return null;
    }
    return s.seen;
  }
  s.seen = { x: me.x, y: me.y };
  // far away it comes straight for him; near, it stalks: round him in a ring, waiting for its next dash
  if (d > 430) return { x: me.x + Math.cos(me.a) * 120, y: me.y + Math.sin(me.a) * 120 };
  const side = s.id % 2 ? 1 : -1;
  const ang = Math.atan2(s.y - me.y, s.x - me.x) + 0.7 * side;
  return { x: me.x + Math.cos(ang) * 330, y: me.y + Math.sin(ang) * 330 };
}

/** The snake with a price on its head, if this one is of a kind to go for it and near enough. */
function bountyGoal(w, s) {
  const o = w.snakes[w.bounty.id];
  if (!o || o === s || !o.alive || o.ghostT > 0) return null;
  const reach = s.kind === 'hunter' ? 800 : s.kind === 'grazer' ? 380 : 0;
  const d = Math.hypot(o.x - s.x, o.y - s.y);
  if (d > reach || (o.hidden && d > 150)) return null;
  const lead = 90 + d * 0.4;
  return { x: o.x + Math.cos(o.a) * lead, y: o.y + Math.sin(o.a) * lead, boost: d < 320, chase: o.id };
}

function huntGoal(w, s) {
  let prey = null;
  let preyD = 430 + (s.brain || 0) * 60;
  for (const o of w.snakes) {
    // (nobody hunts a ghost: the pulsing second chance cannot be touched)
    if (o === s || !o.alive || o.L > s.L * 0.9 || o.ghostT > 0) continue;
    // a snake under a bush is not seen, unless the hunter is almost on it
    if (o.hidden && Math.hypot(o.x - s.x, o.y - s.y) > 150) continue;
    // a fair start: the pupil is left alone for the first minute and while still small, and until the middle
    // of the round only every other hunter goes for him
    if (o.id === 0 && !w.attract && (w.t < 60 || o.L < 60 || (w.t < 150 && s.id % 2 === 1))) continue;
    const d = Math.hypot(o.x - s.x, o.y - s.y);
    if (d < preyD) {
      preyD = d;
      prey = o;
    }
  }
  if (!prey) return null;
  // aim in front of its head, to cut it off (the clever ones aim further in front, and to the side it is
  // turning to, so they close round it)
  const b = s.brain || 0;
  const lead = 90 + preyD * (0.4 + b * 0.08);
  const turn = b >= 2 ? Math.sign(((prey.ta - prey.a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.35 : 0;
  const a = prey.a + turn;
  return { x: prey.x + Math.cos(a) * lead, y: prey.y + Math.sin(a) * lead, boost: preyD < 320 + b * 30, chase: prey.id };
}

function foodGoal(w, s) {
  // (a clever one sees food further off)
  foodNear(w, s.x, s.y, 330 + (s.brain || 0) * 110, near);
  let best = null;
  let bestScore = 0;
  for (const f of near) {
    if (Math.hypot(f.x, f.y) > w.R - 60) continue;
    if (w.land.sea && inSea(w.land, f.x, f.y)) continue;
    const d = Math.hypot(f.x - s.x, f.y - s.y);
    const score = (f.v * (f.big ? 3 : 1)) / (d + 40);
    if (score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return best;
}

function wanderGoal(w, s) {
  s.wander += (w.rng() - 0.5) * 0.8;
  let x = s.x + Math.cos(s.wander) * 300;
  let y = s.y + Math.sin(s.wander) * 300;
  if (Math.hypot(x, y) > w.R * 0.8) {
    s.wander = Math.atan2(-s.y, -s.x) + (w.rng() - 0.5);
    x = s.x + Math.cos(s.wander) * 300;
    y = s.y + Math.sin(s.wander) * 300;
  }
  return { x, y };
}
