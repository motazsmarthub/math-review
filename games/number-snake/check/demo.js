// Number Snake: the self-playing demo (it lives only in the single-file copy; pupils never get it).
// The game plays itself through every new thing, with a caption for each, so it can be WATCHED like a film:
// on a phone, or on the PC while somebody else looks. It drives the real game from outside, through the door
// the checks use (window.__snake.peek()), so what is seen is the real rules and the real drawing.
// The blue ring that shows now and then round the head is the demo's own safety (the real shield ability),
// so the tour is not cut short by an accident.
(function () {
  'use strict';
  let token = 0;
  let aim = null;
  let safe = 'near';
  let boost = false;
  let cap = null;
  let stopBtn = null;
  let tickId = 0;
  let mindId = 0;
  let minding = false;
  let step = 0;
  let testWas = null;
  let STEPS = 63;
  // (in a boss fight the demo lays its body before the dizzy boss only while this is true)
  let hit = true;

  const G = () => (window.__snake && window.__snake.peek ? window.__snake.peek() : null);
  const ang = (x0, y0, x1, y1) => Math.atan2(y1 - y0, x1 - x0);
  function sleep(ms) {
    const mine = token;
    return new Promise((ok, no) => setTimeout(() => (mine === token ? ok() : no(new Error('stop'))), ms));
  }
  /** Wait until test() is true (looked at ten times a second), or until maxMs has passed. */
  async function until(test, maxMs) {
    const t0 = Date.now();
    for (;;) {
      const g = G();
      if (g && g.state === 'over') throw new Error('over');
      let yes = false;
      try {
        yes = !!test(g);
      } catch (e) {
        yes = false;
      }
      if (yes) return true;
      if (Date.now() - t0 > maxMs) return false;
      await sleep(100);
    }
  }
  let saidAt = 0;
  /** A new caption. The one before it stays up at least three seconds, so each can be read. */
  async function say(text, count = true) {
    const left = 3000 - (Date.now() - saidAt);
    if (left > 0) await sleep(left);
    if (count) step++;
    cap.textContent = (count ? step + '/' + STEPS + ' · ' : '') + text;
    saidAt = Date.now();
  }
  /** A word more under the same number (what is happening right now). */
  function note(text) {
    const t = step + '/' + STEPS + ' · ' + text;
    if (cap.textContent !== t) cap.textContent = t;
  }

  // ---- the hands on the wheel: thirty times a second
  function nearBody(w, me, d) {
    for (const o of w.snakes) {
      if (o === me || !o.alive) continue;
      if (Math.hypot(o.x - me.x, o.y - me.y) < d) return true;
      for (let i = 0; i < o.pts.length; i += 2) {
        const p = o.pts[i];
        if (Math.abs(p.x - me.x) < d && Math.abs(p.y - me.y) < d && Math.hypot(p.x - me.x, p.y - me.y) < d) return true;
      }
    }
    return false;
  }
  function tick() {
    const g = G();
    if (!g || !g.me || !g.world || g.state !== 'play' || !g.me.alive) return;
    const me = g.me;
    const w = g.world;
    if (aim) {
      const a = aim(me, w);
      if (a != null && isFinite(a)) me.ta = a;
    }
    // never out of the field
    if (Math.hypot(me.x, me.y) > w.R - 240) me.ta = Math.atan2(-me.y, -me.x) + 0.6;
    if (safe === 'always' || (safe === 'near' && nearBody(w, me, 80))) me.shieldT = Math.max(me.shieldT, 0.5);
    me.boost = boost;
  }
  // ---- whatever card comes up, the demo answers it (after a moment, so it can be read)
  async function mind() {
    const g = G();
    // (while a question is open the caption moves down, off the answers)
    cap.classList.toggle('low', !!g && g.state === 'quiz');
    if (minding) return;
    if (!g) return;
    const mine = token;
    minding = true;
    try {
      if (g.state === 'second') {
        await sleep(2400);
        const b = document.querySelector('[data-second]');
        if (b && mine === token) b.click();
      } else if (g.state === 'quiz') {
        await sleep(1900);
        const f = document.querySelector('.sn-quiz iframe');
        let done = false;
        try {
          const ok = f && f.contentDocument && f.contentDocument.getElementById('ok');
          if (ok) {
            ok.click();
            done = true;
          }
        } catch (e) {
          done = false;
        }
        if (!done) cap.textContent = 'The demo cannot press the answer here: tap the green 12.';
        await sleep(2600);
      }
    } catch (e) {
      // stopped
    }
    minding = false;
  }

  // ---- a round on one map, with everything that happens by itself held back
  async function round(map, titans = false) {
    aim = null;
    boost = false;
    safe = 'near';
    if (document.querySelector('.sn-play')) {
      const p = document.querySelector('[data-pause]');
      if (p) p.click();
      await sleep(350);
      const x = document.querySelector('[data-exit]');
      if (x) x.click();
      await sleep(500);
    }
    await until(() => document.querySelector('[data-play]'), 6000);
    window.__SNAKE_ONE.test = 'mockquiz=1&nohints=1&open=1&fps=1&map=' + map;
    // (the Titans mode has its own button)
    document.querySelector(titans ? '[data-titans]' : '[data-play]').click();
    await until((g) => g && g.world && g.me && g.state === 'play', 8000);
    const g = G();
    const w = g.world;
    w.nextEventAt = 1e9;
    w.bossFrom = 1e9;
    w.bountyAt = 1e9;
    w.oasisAt = [1e9, 1e9];
    w.oases.length = 0;
    w.graceUntil = 1e9;
    if (w.land.tide) w.land.tide.at = 1e9;
    if (w.land.night) w.land.nextStar = 1e9;
    return g;
  }
  const wander = (me) => me.a + 0.035;
  const to = (x, y) => (me) => ang(me.x, me.y, x, y);
  async function goTo(x, y, near, maxMs) {
    aim = to(x, y);
    return until((g) => Math.hypot(g.me.x - x, g.me.y - y) < near, maxMs);
  }
  function rockNear(g, minV) {
    let best = null;
    const ci = Math.floor(g.me.x / 150);
    const cj = Math.floor(g.me.y / 150);
    for (let i = ci - 6; i <= ci + 6; i++) {
      for (let j = cj - 6; j <= cj + 6; j++) {
        const c = g.tools.strewAt(g.world.land, i, j);
        if (!c || !c.rock || c.v < minV || Math.hypot(c.x, c.y) > g.world.R - 420) continue;
        const d = Math.hypot(c.x - g.me.x, c.y - g.me.y);
        if (d > 130 && (!best || d < best.d)) best = { x: c.x, y: c.y - (15 + c.v * 5) * 0.85, r: (20 + c.v * 8) * 0.85, d };
      }
    }
    return best;
  }
  async function question(g, textBefore, textAfter) {
    const w = g.world;
    w.oasisAt[0] = w.t;
    await until(() => w.oases.length, 4000);
    const o = w.oases[0];
    if (!o) return;
    await say(textBefore);
    aim = to(o.x, o.y);
    await until((q) => q.state === 'quiz', 14000);
    await until((q) => q.state === 'play', 12000);
    note(textAfter);
  }

  // ---------------------------------------------------------------- the tour
  // ---- the boss: how the demo steers through a fight, and what it says about each thing the boss does
  const bossSteer = (m, ww) => {
    const b = ww.boss && ww.boss.snake;
    boost = false;
    if (!b) return m.a + 0.02;
    const away = ang(b.x, b.y, m.x, m.y);
    if (b.mode === 'under' && b.mark) {
      // out of the red ring, fast
      const d = Math.hypot(m.x - b.mark.x, m.y - b.mark.y);
      boost = d < 190;
      return d < 230 ? ang(b.mark.x, b.mark.y, m.x, m.y) : m.a + 0.03;
    }
    if (b.mode === 'aim' && !b.locked) return away + 0.4;
    if (b.mode === 'aim' || b.mode === 'dash' || b.mode === 'spit') return away + 1.5;
    if (b.mode === 'special') {
      // its own move: out of the whirl at full speed; otherwise away and across
      boost = !!b.spec && b.spec.kind === 'whirl';
      return boost ? away : away + 1.2;
    }
    if (b.mode === 'roar') return Math.hypot(b.x - m.x, b.y - m.y) < 260 ? away : m.a + 0.03;
    if (b.mode === 'tired' && !hit) return Math.hypot(b.x - m.x, b.y - m.y) < 200 ? away + 0.9 : m.a + 0.03;
    if (b.mode === 'tired') {
      const nx = b.x + Math.cos(b.a) * 45;
      const ny = b.y + Math.sin(b.a) * 45;
      return Math.hypot(nx - m.x, ny - m.y) < 60 ? m.a : ang(m.x, m.y, nx, ny);
    }
    return m.a + 0.025;
  };
  const OWN = {
    whirl: 'the SAND WHIRL. Inside the ring you are pulled in to it; at the middle you are bitten. Boost out.',
    spiral: 'the SPINNING SPRAY. Two arms of venom turn round it: keep moving round with them, or get far.',
    wave: 'the WAVE. A wall of venom with ONE gap (the green lanes); then a second wall, its gap elsewhere.',
    stars: 'FALLING STARS. Rings on the ground, one on you: a star lands in each. Get out of the rings.',
    frost: 'the FROST BREATH. A wide blue fan that freezes you (slow, nothing lost); then it dashes at once.',
  };
  const bossTell = (w) => {
    const b = w.boss && w.boss.snake;
    if (!w.boss) return true;
    if (!b) note('The boss is coming for you (a warning first).');
    else if (b.mode === 'aim') note(b.locked ? 'The lane is LOCKED (solid red): step out of it NOW.' : 'It aims: the red lane follows you…');
    else if (b.mode === 'dash') note('It dashes down the lane, armoured. If it hits a rock or a tree it is dizzy for longer.');
    else if (b.mode === 'spit') note(b.locked ? 'Venom lines LOCKED: get out from between them.' : 'NEW: it will spit venom along the red lines. A hit costs a fifth of your length.');
    else if (b.mode === 'under') note(b.locked ? 'The ring is LOCKED: it comes up there. Out of it NOW.' : 'NEW: it went under the ground. The red ring follows you…');
    else if (b.mode === 'special') note('NEW: this map\'s OWN move: ' + (OWN[b.move] || b.move));
    else if (b.mode === 'roar') note('NEW: it ROARS: stage ' + b.stage + ' of 3 begins. While it roars it cannot be hurt, and does not hurt.');
    else if (b.mode === 'leave') note('NEW: its minute is up, so it goes away (it fades as it leaves).');
    else if (b.mode === 'tired') note('Dizzy: ONLY NOW its hearts are open. Lay your body before its nose (' + b.hearts + ' hearts left).');
    else note('Stage ' + (b.stage || 1) + ' of 3 (the flames over its hearts). It stalks you; its ' + b.hearts + ' hearts are behind a grey guard until it is dizzy.');
    return false;
  };
  const nearest = (list, me) => list.slice().sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];

  /** NEW (15 Dec): the dunes are hills. Up one side (slower), over the crest, down the other (faster). */
  async function hills(g) {
    const me = g.me;
    const rd = g.tools.ridgesOf ? g.tools.ridgesOf(g.world.land) : [];
    if (!rd.length) return;
    const k = nearest(rd.filter((r) => Math.hypot(r.x, r.y) < g.world.R - 500), me);
    if (!k) return;
    const c = Math.cos(k.rot);
    const s = Math.sin(k.rot);
    const crest = Math.sin(0.5 * Math.PI * 3 + k.ph) * k.amp;
    const at = (lx, ly) => ({ x: k.x + lx * c - (crest + ly) * s, y: k.y + lx * s + (crest + ly) * c });
    const a = at(-60, -k.wide - 70);
    const b = at(60, k.wide + 70);
    await say('NEW: the dunes are HILLS. Going to one (the pale side is the sunny slope, the dark side the shaded one).');
    await goTo(a.x, a.y, 45, 14000);
    await say('Up the sunny side: SLOWER, the body lighter and thicker as it climbs. Over the crest, then DOWN: faster, darker.');
    await goTo(b.x, b.y, 45, 9000);
    await goTo(a.x, a.y, 45, 9000);
    await goTo(b.x, b.y, 45, 9000);
  }
  /** NEW (15 Dec): the head was caught between two solid things and could not get out. Now it is turned out. */
  /** NEW (15 Dec night, DESIGN §32): a big snake goes OVER the rocks (CFG.ROCK_OVER); then back to its length. */
  async function bigRocks(g, k) {
    const me = g.me;
    const over = g.tools.CFG ? g.tools.CFG.ROCK_OVER : 0;
    if (!k || !over) return;
    const was = me.L;
    try {
      g.tools.grow(g.world, me, over + 80 - me.L);
      await say(`NEW: from length ${over} a snake is bigger than the rocks: it glides OVER them (a little bump as it crosses), and no rock pushes it aside any more. Small snakes still go round.`);
      await goTo(k.x - 260, k.y, 60, 9000);
      aim = to(k.x + 600, k.y);
      await sleep(5000);
    } finally {
      // (the rest of the desert part is shown at the length it had)
      me.L = was;
    }
  }
  async function tight(g) {
    const me = g.me;
    if (!g.tools.solidsOf) return;
    const all = g.tools.solidsOf(g.world.land, me.x - 900, me.y - 900, me.x + 900, me.y + 900);
    let best = null;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const gap = Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y) - all[i].r - all[j].r;
        if (gap < 12 || gap > 44) continue;
        const mx = (all[i].x + all[j].x) / 2;
        const my = (all[i].y + all[j].y) / 2;
        const d = Math.hypot(mx - me.x, my - me.y);
        if (!best || d < best.d) best = { a: all[i], b: all[j], mx, my, d };
      }
    }
    if (!best) return;
    const px = -(best.b.y - best.a.y);
    const py = best.b.x - best.a.x;
    const pl = Math.hypot(px, py) || 1;
    await say('FIXED: you got stuck between two solid things. Going to a tight gap like that one.');
    await goTo(best.mx + (px / pl) * 170, best.my + (py / pl) * 170, 45, 14000);
    await say('Straight into the gap, pushing hard: the head is turned to the open side and comes out by itself.');
    aim = to(best.mx, best.my);
    await sleep(4500);
    await goTo(best.mx - (px / pl) * 200, best.my - (py / pl) * 200, 60, 6000);
  }

  /** NEW (15 Dec, DESIGN §22): the HEAD is the only weak spot; the body is armour. Venom shown on both. */
  async function hitsShow(g) {
    const me = g.me;
    const w = g.world;
    // (going straight, so the body lies long and plain)
    aim = to(me.x + Math.cos(me.a) * 2000, me.y + Math.sin(me.a) * 2000);
    await say('NEW: what hurts. Venom on your BODY is stopped (a grey spark and a little shield): the body is armour.');
    for (let i = 0; i < 3; i++) {
      const p = me.pts[Math.floor(me.pts.length * (0.4 + i * 0.15))] || me;
      const a = me.a + Math.PI / 2;
      w.shots.push({ x: p.x + Math.cos(a) * 160, y: p.y + Math.sin(a) * 160, vx: -Math.cos(a) * 330, vy: -Math.sin(a) * 330, until: w.t + 1.5 });
      await sleep(900);
    }
    await say('Venom on your HEAD is what costs: the screen edges flash red, the head blinks, the screen shakes, a big minus shows what was lost. In the boss fight a red ring beats round your head to remind you.');
    me.shieldT = 0;
    w.shots.push({ x: me.x + Math.cos(me.a) * 150, y: me.y + Math.sin(me.a) * 150, vx: -Math.cos(me.a) * 330, vy: -Math.sin(me.a) * 330, until: w.t + 1.5 });
    await sleep(3500);
  }
  /** NEW (15 Dec, after the powers): rare dear skins, the growth swell, and a won power shown alive. */
  async function newerShow(g) {
    const me = g.me;
    const w = g.world;
    aim = to(me.x + Math.cos(me.a) * 2000, me.y + Math.sin(me.a) * 2000);
    const tier = g.tools.SKIN_TIER || {};
    const n = [0, 0, 0, 0];
    for (const o of w.snakes) if (o.bot && !o.boss && o.skin in tier) n[tier[o.skin]]++;
    await say(`NEW: dear skins are RARE on computer snakes, and a snake in a dear skin drives cleverer and hunts bolder. On this field now: ${n[0]} plain, ${n[1]} fine, ${n[2]} rare, ${n[3]} dearest (the dragon: about one round in twenty).`);
    await sleep(1500);
    await say('NEW: a right answer no longer says «كبر ثعبانك». The snake SWELLS three times in gold, with a rising sound.');
    me.growT = 1.5;
    await sleep(2600);
    if (window.__powerReveal) {
      await say('NEW: a power won in its exam is shown ALIVE: gold rays, and the power playing in a little world of its boss\'s land, again and again.');
      const close = window.__powerReveal('stars');
      await sleep(6500);
      close();
    }
  }
  /** NEW (15 Dec, DESIGN §29): a lizard caught, and the help menu. */
  async function helpShow(g) {
    const me = g.me;
    const w = g.world;
    // (the nearest lizard out of its burrow; on the desert only)
    let c = null;
    let best = 900;
    if (w.map === 'desert' && w.land._life) {
      for (const k of w.land._life.values()) {
        const d = Math.hypot(k.x - me.x, k.y - me.y);
        if (k.mode !== 'hid' && k.mode !== 'gone' && d < best) {
          best = d;
          c = k;
        }
      }
    }
    if (c) {
      await say('NEW: the dhub lizards can be eaten now. One runs faster than you, but tires after a moment. Here the FREEZE ability stops it, and the demo goes and eats it (+8).');
      w.lizFreeze = { x: me.x, y: me.y, until: w.t + 6 };
      const L0 = me.L;
      aim = to(c.x, c.y);
      await until((gg) => gg.me.L > L0, 6000);
      aim = wander;
    } else {
      await say('NEW: the dhub lizards (desert) can be eaten now: come at one from its burrow side, boost after it, and touch it when it tires. (None near the demo just now.)');
      await sleep(1500);
    }
    const pause = document.querySelector('[data-pause]');
    if (pause) {
      await say('NEW: the HELP menu («مساعدة»), on the start screen and on the pause card: every rule, with a search box.');
      pause.click();
      await sleep(400);
      document.querySelector('.sn-card [data-help]')?.click();
      await sleep(5000);
      document.querySelector('.sn-help [data-close]')?.click();
      document.querySelector('[data-resume]')?.click();
    }
  }
  /** NEW (15 Dec, DESIGN §30): the falcon rides on his head, fetches food in a clear grab and drop, and hunts small snakes. */
  async function falconShow(g) {
    if (!g.tools.callFalcon) return;
    const w = g.world;
    const me = g.me;
    await say('NEW: the FALCON lands on your head and rides there (a gold ring round it). It is your helper, it never hurts you.');
    g.tools.callFalcon(w);
    await until(() => w.falcon && w.falcon.state === 'perch', 6000);
    await say('From your head it flies to food, grabs it in its feet (it glows), comes back over you and LETS GO: the food falls into your mouth.');
    await until(() => w.falcon && w.falcon.drop, 8000);
    await sleep(1200);
    // (a small computer snake brought close, for the hunt)
    if (me.L < 40) g.tools.grow(w, me, 40 - me.L);
    const prey = w.snakes.filter((o) => o.bot && o.alive && !o.boss && o.L < me.L).sort((a, b) => a.L - b.L)[0];
    if (prey && w.falcon) {
      w.falcon.huntAt = 0;
      const dx = me.x + Math.cos(me.a + 1.2) * 220 - prey.x;
      const dy = me.y + Math.sin(me.a + 1.2) * 220 - prey.y;
      prey.x += dx;
      prey.y += dy;
      for (const q of prey.pts) {
        q.x += dx;
        q.y += dy;
      }
      await say('A snake SHORTER than you comes near: the falcon strikes its head again and again until it falls (your kill). Then it lands on you and rests 30 seconds before it hunts again.');
      await until(() => !prey.alive || !w.falcon || w.falcon.state === 'perch', 8000);
      await sleep(1500);
    }
  }
  /** NEW (15 Dec, DESIGN §25): the Titans mode, from its own orange button on the start screen. */
  async function titansShow() {
    if (!document.querySelector('[data-titans]') && !document.querySelector('.sn-play')) return;
    const g = await round('desert', true);
    aim = wander;
    await say('NEW: TITANS, a mode of its own (the orange button on the start screen). The computer snakes start at sizes from a worm (6) to a giant (2600); past 150 a snake grows THICK. You start as a worm.');
    await sleep(3500);
    const giant = g.world.snakes.reduce((a, o) => (o.alive && o.L > a.L ? o : a));
    await say('The demo crawls up beside the biggest giant. Its body is a wall; a worm is quick and can turn where a giant cannot.');
    const beside = () => {
      const p = giant.pts[Math.floor(giant.pts.length * 0.4)] || giant;
      const side = giant.a + Math.PI / 2;
      return { x: p.x + Math.cos(side) * (radiusNear(giant) + 160), y: p.y + Math.sin(side) * (radiusNear(giant) + 160) };
    };
    aim = (m) => {
      const b = beside();
      return ang(m.x, m.y, b.x, b.y);
    };
    await sleep(14000);
    aim = wander;
    // NEW (15 Dec, DESIGN §26): the climb from a worm to a giant
    await say('THE CLIMB: the field\'s small food is worth more the longer you are, and a right answer gives a quarter of your length. Each new rank gets its own card. (The demo grows you fast here.)');
    const me = g.me;
    me.shieldT = 40;
    aim = (m) => ang(m.x, m.y, 0, 0) + 0.7;
    for (const L of [45, 160, 420, 1050]) {
      g.tools.grow(g.world, me, L - me.L + 2);
      await sleep(3800);
    }
    await say('A giant is slow and heavy. A worm SLIDES along a giant\'s body (it does not fall); only a giant\'s HEAD swallows a small snake. Now you are the giant: worms fear your head. A giant near makes the ground shake and rumble.');
    await sleep(7000);
    aim = wander;
    await say('No boss in this mode. Questions, abilities and the falcon work as in a normal round. A giant that falls leaves a feast.');
    await sleep(4000);
  }
  // (how wide a snake is, from its rules: the game's own radiusOf through the peek door)
  const radiusNear = (o) => (G().tools.radiusOf ? G().tools.radiusOf(o.L) : 20);
  /** NEW (15 Dec, DESIGN §22): the bosses' powers, won in their exam, used on the computer snakes. */
  async function powersShow(g) {
    const me = g.me;
    const w = g.world;
    if (!g.tools.usePower) return;
    const SAY = {
      whirl: 'WHIRL (desert boss): the snakes near are dragged to your coils; food comes to you.',
      spiral: 'SPINNING SPRAY (oasis boss): gold venom spins out; a computer snake\'s head it hits loses a quarter.',
      wave: 'WAVE (beach boss): a wall of gold venom ahead of you.',
      stars: 'FALLING STARS (night boss): a ring follows each of the nearest snakes, then a star lands on it.',
      frost: 'FROST BREATH (snow boss): a blue fan ahead that slows the snakes it hits.',
    };
    await say('NEW: the BOSS POWERS. Beat a map\'s boss, then pass its exam (4 of 5 questions) on the start screen\'s «قوى الزعماء» shelf. In play the power is the gold button: one use a round, one more for each right answer. Showing all five.');
    for (const k of ['whirl', 'spiral', 'wave', 'stars', 'frost']) {
      await say(SAY[k]);
      aim = to(me.x + Math.cos(me.a) * 2000, me.y + Math.sin(me.a) * 2000);
      // (some snakes brought near, in front, so the power has something to act on)
      let j = 0;
      for (const o of w.snakes) {
        if (!o.bot || o.boss || !o.alive || j >= 4) continue;
        const a = me.a + (j - 1.5) * 0.3;
        const d = 230 + j * 40;
        const dx = me.x + Math.cos(a) * d - o.x;
        const dy = me.y + Math.sin(a) * d - o.y;
        o.x += dx;
        o.y += dy;
        for (const p of o.pts) {
          p.x += dx;
          p.y += dy;
        }
        o.shieldT = 0;
        j++;
      }
      w.power = null;
      g.tools.usePower(w, me, k);
      await sleep(k === 'stars' ? 3200 : 3000);
    }
  }

  async function desert() {
    const g = await round('desert');
    const me = g.me;
    const w = g.world;
    g.tools.grow(w, me, 50);
    const k = rockNear(g, 1) || rockNear(g, 0);
    if (k) {
      await say('Desert. Rocks sit ON the ground now: flat foot, shadow joined to it. Going to one.');
      await goTo(k.x - 150, k.y, 40, 9000);
      await say('Rocks are solid. Straight at it: the head slides round, nothing is lost.');
      await goTo(k.x + 170, k.y, 45, 6000);
      await goTo(k.x - 20, k.y + 170, 45, 6000);
      await goTo(k.x, k.y - 170, 45, 6000);
      await say('Circling the rock: the body wraps it like a coil. A rock never kills.');
      // (round it a little way off, so the rock can be seen inside the coil)
      aim = (m) => {
        const th = ang(k.x, k.y, m.x, m.y) + 0.9;
        return ang(m.x, m.y, k.x + Math.cos(th) * (k.r + 30), k.y + Math.sin(th) * (k.r + 30));
      };
      await sleep(7500);
      await bigRocks(g, k);
    }
    await hills(g);
    await tight(g);
    await hitsShow(g);
    await powersShow(g);
    await newerShow(g);
    await helpShow(g);
    await falconShow(g);
    await question(g, 'A question oasis (the demo taps the right answer).', 'Right answer: you grow, win an ability, and YOUR FALCON comes. Watch it dive for food and bring it.');
    aim = (m) => m.a + 0.022;
    await sleep(11000);

    await say('Falling once, on purpose: the demo runs into another snake.');
    safe = 'off';
    w.graceUntil = 0;
    const victim = () => {
      let best = null;
      for (const o of w.snakes) {
        if (o === me || !o.alive || o.boss || o.pts.length < 8) continue;
        const p = o.pts[Math.floor(o.pts.length / 2)];
        const d = Math.hypot(p.x - me.x, p.y - me.y);
        if (!best || d < best.d) best = { p, d };
      }
      return best;
    };
    aim = (m) => {
      const v = victim();
      return v ? ang(m.x, m.y, v.p.x, v.p.y) : null;
    };
    boost = true;
    const fell = await until((q) => q.state === 'second' || !q.me.alive, 9000);
    boost = false;
    if (!fell) {
      const v = victim();
      if (v) {
        me.shieldT = 0;
        me.x = v.p.x;
        me.y = v.p.y;
      }
    }
    await until((q) => q.state === 'second', 5000);
    note('The second-chance card: one question brings you back.');
    safe = 'near';
    w.graceUntil = 1e9;
    await until((q) => q.state === 'play' && q.me.alive, 16000);
    await say('Second chance: back in the SAME place, the SAME length, pulsing until you are real again.');
    aim = wander;
    await sleep(6000);

    // the boss
    await say('The boss of the map is coming for you (a warning first).');
    if (me.L < 135) g.tools.grow(w, me, 135 - me.L);
    safe = 'always';
    w.bossFrom = 0;
    w.bossAgainAt = 0;
    aim = bossSteer;
    await until(() => w.boss, 6000);
    step++;
    const told = await until(() => bossTell(w), 70000);
    void told;
    boost = false;
    await say('The boss fight is over: read the green message (beaten = its skin is yours; outlasted = +40).');
    safe = 'near';
    aim = wander;
    await sleep(5000);

    // the bounty
    let second = 0;
    for (const o of w.snakes) if (o !== me && o.alive && !o.boss) second = Math.max(second, o.L);
    const need = Math.max(75, second * 1.6);
    if (me.L < need) g.tools.grow(w, me, need - me.L);
    w.bountyMeAt = 0;
    w.bountyAt = 0;
    w.graceUntil = 0;
    await say('Far ahead of everybody: a price is put on your head (the gold coin). The hunters come for 30 s.');
    await until(() => w.bounty && w.bounty.id === 0, 7000);
    await sleep(10000);
    if (w.bounty) w.bounty.until = w.t + 0.4;
    await say('Nobody caught you: the price is yours.');
    w.graceUntil = 1e9;
    await sleep(4500);
  }

  async function oasis() {
    const g = await round('oasis');
    const me = g.me;
    const w = g.world;
    g.tools.grow(w, me, 40);
    const land = w.land;
    if (land.river) {
      const at = (k) => g.tools.riverPoint(land, k);
      const myK = () => {
        let best = 0;
        let bd = 1e9;
        for (let k = -0.8; k <= 0.8; k += 0.02) {
          const p = at(k);
          const d = Math.hypot(p.x - me.x, p.y - me.y);
          if (d < bd) {
            bd = d;
            best = k;
          }
        }
        return best;
      };
      await say('Green oasis: going to the river.');
      const k0 = Math.max(-0.45, Math.min(0.45, myK()));
      const p0 = at(k0);
      await goTo(p0.x, p0.y, 40, 12000);
      const dir = k0 > 0 ? -1 : 1;
      await say('In the river: one way the current carries you (fast)…');
      aim = (m) => {
        const p = at(myK() + 0.07 * dir);
        return ang(m.x, m.y, p.x, p.y);
      };
      await sleep(6500);
      await say('…and the other way you fight it (slow). Ducks and lilies are on the water.');
      aim = (m) => {
        const p = at(myK() - 0.07 * dir);
        return ang(m.x, m.y, p.x, p.y);
      };
      await sleep(6500);
    }
    if (land.bushes && land.bushes.length) {
      let b = land.bushes[0];
      for (const o of land.bushes) if (Math.hypot(o.x - me.x, o.y - me.y) < Math.hypot(b.x - me.x, b.y - me.y)) b = o;
      await say('A bush: inside it you are hidden from the hunters and from the boss. It shakes as you pass.');
      await goTo(b.x, b.y, b.r * 0.45, 14000);
      aim = (m) => ang(m.x, m.y, b.x, b.y) + 1.15;
      await sleep(6000);
    }
    const spots = (land._spots || []).filter((p) => p.kind === 'palm');
    if (spots.length) {
      let p = spots[0];
      for (const o of spots) if (Math.hypot(o.x - me.x, o.y - me.y) < Math.hypot(p.x - me.x, p.y - me.y)) p = o;
      await say('Palms: the trunk stands in the ground, its shadow starts at the foot, and you pass under the crown.');
      await goTo(p.x - 60, p.y + 50, 40, 12000);
      await goTo(p.x + 90, p.y - 40, 40, 5000);
    }
    const things = w.land._spots || [];
    const tree = nearest(things.filter((p) => p.kind === 'palm'), me);
    if (tree) {
      await say('NEW: trees. Bump the trunk: the tree shakes and drops food (then it rests for 30 seconds).');
      await goTo(tree.x - 150, tree.y - 8, 45, 16000);
      aim = (m) => ang(m.x, m.y, tree.x, tree.y - 8);
      await until(() => tree.shook != null, 5000);
      aim = (m) => ang(m.x, m.y, tree.x, tree.y - 8) + 1.2;
      await sleep(3500);
    }
    const jar = nearest(things.filter((p) => p.kind === 'jar'), me);
    if (jar) {
      await say('NEW: clay jars. Slowly, a jar is solid like a rock: the head slides round it.');
      await goTo(jar.x - 150, jar.y - 10, 45, 16000);
      aim = (m) => ang(m.x, m.y, jar.x, jar.y - 10);
      await sleep(2200);
      await say('At full speed (boost) the head goes THROUGH it: it breaks and spills food. It stands again after 45 seconds.');
      await goTo(jar.x - 210, jar.y - 10, 45, 9000);
      aim = (m) => ang(m.x, m.y, jar.x, jar.y - 10);
      boost = true;
      await until(() => jar.gone > w.t, 4000);
      boost = false;
      aim = (m) => ang(m.x, m.y, jar.x, jar.y - 10) + 1.2;
      await sleep(4000);
    }
    // a MADE boss: the third of this map (as if two were beaten already)
    await say("NEW: after a map's first boss is beaten, the next one is a NEW boss: new look, more hearts, more moves. Here comes oasis boss number 3.");
    if (me.L < 135) g.tools.grow(w, me, 135 - me.L);
    safe = 'always';
    w.bossN = 2;
    w.bossFrom = 0;
    w.bossAgainAt = 0;
    aim = bossSteer;
    await until(() => w.boss && w.boss.snake, 9000);
    step++;
    // (the demo watches it for a while, then lets its time run out so that it is seen leaving)
    const t0 = Date.now();
    await until(() => {
      if (w.boss && w.boss.phase === 'run' && Date.now() - t0 > 30000) w.boss.until = w.t;
      return bossTell(w);
    }, 50000);
    boost = false;
    safe = 'near';
    aim = wander;
    await say('It left. A made boss you BEAT gives its own look, named after the map and its number.');
    await sleep(3000);
  }

  async function beach() {
    const g = await round('beach');
    const me = g.me;
    const w = g.world;
    g.tools.grow(w, me, 40);
    const land = w.land;
    await say('Beach: going down to the shore.');
    await goTo(me.x * 0.5, land.high - 150, 60, 12000);
    await say('The tide is coming (a warning first). The sea slows whoever stays in it.');
    land.tide.at = w.t + 4;
    let leg = 1;
    aim = (m) => {
      if (m.x > 420) leg = -1;
      if (m.x < -420) leg = 1;
      return ang(m.x, m.y, m.x + leg * 200, land.high - 110);
    };
    await until(() => land.tide.phase !== 'low', 9000);
    note('The sea rises over half the beach.');
    await until(() => land.tide.phase === 'hold', 9000);
    note('Into the water on purpose: see how slow the snake is in the sea.');
    aim = (m) => {
      if (m.x > 420) leg = -1;
      if (m.x < -420) leg = 1;
      return ang(m.x, m.y, m.x + leg * 200, land.high + 90);
    };
    await until(() => land.tide.phase === 'fall', 9000);
    aim = (m) => ang(m.x, m.y, m.x + leg * 200, land.high - 120);
    note('The sea goes back…');
    await until(() => land.tide.phase === 'low', 12000);
    land.tide.at = 1e9;
    await say('…and leaves a line of pearls and a chest on the wet sand.');
    const c = land.chests && land.chests[0];
    if (c) {
      await say('The chest: your head on it opens ONE question, with a bigger prize than an oasis.');
      await goTo(c.x - 140, c.y - 30, 50, 9000);
      aim = to(c.x, c.y);
      await until((q) => q.state === 'quiz', 9000);
      await until((q) => q.state === 'play', 12000);
    }
    await say('Eating the pearls along the tide line. Palms and the parasol stand in the sand.');
    leg = me.x > 0 ? -1 : 1;
    aim = (m) => {
      if (m.x > 520) leg = -1;
      if (m.x < -520) leg = 1;
      return ang(m.x, m.y, m.x + leg * 200, land.high + 40);
    };
    await sleep(8000);
  }

  async function night() {
    const g = await round('night');
    const me = g.me;
    const w = g.world;
    g.tools.grow(w, me, 40);
    const land = w.land;
    await say('Desert night: you see only what is near. A star is falling: race to where it will land.');
    land.nextStar = w.t;
    await until(() => land.stars.length, 4000);
    const st = land.stars[0];
    land.nextStar = 1e9;
    if (st) {
      aim = to(st.x, st.y);
      await until(() => w.t > st.at + 0.3 && Math.hypot(me.x - st.x, me.y - st.y) < 90, 14000);
      await say('It landed: ten star foods. Whoever gets there eats them.');
      aim = (m) => ang(m.x, m.y, st.x, st.y) + 0.95;
      await sleep(6500);
    }
    await question(g, 'A question at night…', 'A right answer LIGHTS the whole field for 20 seconds (and calls the falcon).');
    aim = wander;
    await sleep(9000);
  }

  async function snow() {
    const g = await round('snow');
    const me = g.me;
    const w = g.world;
    g.tools.grow(w, me, 40);
    const land = w.land;
    if (land.lake) {
      await say('Snow island: onto the frozen lake, where most of the food is.');
      await goTo(land.lake.x, land.lake.y, land.lake.r * 0.6, 14000);
      await say('On the ice you are faster for free, but you turn slowly: watch the wide swings.');
      const t0 = Date.now();
      aim = (m) => ang(m.x, m.y, land.lake.x, land.lake.y) + 1.25 + Math.sin((Date.now() - t0) / 700) * 0.9;
      await sleep(9000);
    }
    const spots = land._spots || [];
    const pick = spots.find((p) => p.kind === 'snowman') || spots.find((p) => p.kind === 'igloo') || spots.find((p) => p.kind === 'pine');
    if (pick) {
      await say('Off the ice: the snowman, the igloo and the pines stand IN the snow (no floating).');
      await goTo(pick.x - 90, pick.y + 70, 50, 14000);
      await goTo(pick.x + 110, pick.y + 60, 50, 6000);
    }
    const man = nearest(spots.filter((p) => p.kind === 'snowman'), me);
    if (man) {
      await say('NEW: a snowman breaks too when you boost into it (sand towers on the beach as well). It is rebuilt after 45 seconds.');
      await goTo(man.x - 210, man.y - 20, 45, 14000);
      aim = (m) => ang(m.x, m.y, man.x, man.y - 20);
      boost = true;
      await until(() => man.gone > w.t, 4000);
      boost = false;
      aim = (m) => ang(m.x, m.y, man.x, man.y - 20) + 1.2;
      await sleep(4000);
    }
  }

  /** NEW (15 Dec): the shelf says plainly which snake is MINE and which one I am only LOOKING AT. */
  async function shelf() {
    const open = document.querySelector('[data-shelf="skin"]');
    if (!open) return;
    await say('NEW: the snake shelf. Opening it. The green frame with the tick is MY snake.');
    open.click();
    await sleep(900);
    const box = document.querySelector('.sn-shelf-in');
    const tiles = Array.prototype.slice.call(document.querySelectorAll('.sn-tiles button'));
    const mine = tiles.filter((b) => b.classList.contains('is-mine'))[0];
    const other = tiles.filter((b) => !b.classList.contains('is-mine') && !b.classList.contains('is-locked'))[2] || tiles[1];
    if (!box || !other) return;
    other.scrollIntoView({ block: 'center' });
    await sleep(500);
    other.click();
    await say('Tapping another one: a broken purple ring = only LOOKING. The bar at the bottom shows it, with a green button.');
    await sleep(1500);
    const pick = document.querySelector('.sn-pick [data-choose]');
    if (pick && !pick.disabled) pick.click();
    await say('Pressed the button: the tile jumps, takes the green frame and the tick, the bar turns green. Now it is MINE.');
    await sleep(1500);
    // (and back to the one that was his)
    if (mine) {
      mine.click();
      await sleep(300);
      const again = document.querySelector('.sn-pick [data-choose]');
      if (again && !again.disabled) again.click();
      await sleep(300);
    }
    const close = document.querySelector('.sn-shelf-bar button');
    if (close) close.click();
    await sleep(500);
  }

  // ---------------------------------------------------------------- the boss, stage by stage (its own film)
  const MOVE = {
    dash: 'DASH (one red lane)',
    triple: 'TRIPLE DASH (three lanes, one after another)',
    spit: 'VENOM FAN (lines of venom towards you)',
    burst: 'VENOM RING (two rings, all round it)',
    burrow: 'BURROW (under the ground, up in the red ring)',
  };
  async function bossFilm() {
    const g = await round('desert');
    const me = g.me;
    const w = g.world;
    if (me.L < 140) g.tools.grow(w, me, 140 - me.L);
    safe = 'always';
    hit = false;
    await say('The boss film: its three stages and all five moves. It is coming (a warning first).');
    w.bossFrom = 0;
    w.bossAgainAt = 0;
    aim = bossSteer;
    await until(() => w.boss && w.boss.snake, 12000);
    const b = w.boss.snake;
    // for the film only: every move there is, six hearts, no clock, and the film says when each stage begins
    b.moves = ['dash', 'triple', 'spit', 'burst', 'burrow'];
    b.moveK = 0;
    b.hearts = 6;
    b.heartsMax = 6;
    b.stageHold = 1;
    b.noHurt = true;
    w.boss.until = w.t + 900;
    const line = () => {
      if (!w.boss) return true;
      const m = b.mode;
      const st = 'Stage ' + b.stage + ' · ';
      if (m === 'special') note(st + 'its OWN move: ' + (OWN[b.move] || b.move));
      else if (m === 'aim' || m === 'dash' || m === 'spit' || m === 'under') note(st + MOVE[b.move] + (b.locked ? ' · LOCKED: get out now' : ''));
      else if (m === 'roar') note('It ROARS: stage ' + b.stage + ' begins. It cannot be hurt, and does not hurt, while it roars.');
      else if (m === 'tired') note(st + 'DIZZY: only now its hearts are open (' + b.hearts + ' left). ' + (hit ? 'The demo lays its body before its nose.' : 'The film leaves it alone for now.'));
      else note(st + 'it stalks you (' + b.hearts + ' hearts, behind a grey guard).');
      return false;
    };
    const moved = () => b.mode === 'aim' || b.mode === 'spit' || b.mode === 'under' || b.mode === 'special';
    const roar = async () => {
      await until(() => line() || b.mode === 'roar', 15000);
      await until(() => line() || b.mode !== 'roar', 5000);
    };

    await say('STAGE 1 of 3 (ONE flame lit over its hearts, red glow). It tests you: ONE move only, long rests between.');
    await until(() => line() || moved(), 20000);
    await until(() => line() || b.mode === 'tired', 12000);
    hit = true;
    b.noHurt = false;
    const h0 = b.hearts;
    await until(() => line() || b.hearts < h0, 30000);
    hit = false;
    b.noHurt = true;

    await say('In a real fight stage 2 comes after 20 seconds, or when a third of its hearts are gone. Here it comes now.');
    b.stageHold = 2;
    await roar();
    await say('STAGE 2 (TWO flames, orange glow, thicker). ALL its moves in turn, quicker, shorter rests. (A real boss has 2 to 4 moves; the film gives it all five.)');
    const seen = {};
    await until(() => {
      if (moved()) seen[b.move] = 1;
      return line() || (seen.triple && seen.spit && seen.burst && seen.burrow && b.mode === 'tired');
    }, 90000);

    await say('Stage 3 comes after 40 seconds, or when two thirds of its hearts are gone. Here it comes now.');
    b.stageHold = 3;
    await roar();
    await say('STAGE 3 (THREE flames, white-hot). It opens with a move ONLY this map\'s boss has. Quicker still, and TWO moves in a row with NO rest.');
    const k0 = b.moveK;
    await until(() => line() || (b.moveK >= k0 + 2 && b.mode === 'tired'), 40000);
    hit = true;
    b.noHurt = false;
    await say('Now the demo fights back: each time it is dizzy, the body goes before its nose.');
    const gone = await until(() => line(), 45000);
    if (!gone && w.boss) {
      await say('The film has run long, so its clock is set to zero: time up, it LEAVES (it fades as it goes). Outlasting it pays too.', false);
      w.boss.until = w.t + 0.5;
      await until(() => !w.boss, 14000);
    }
    hit = true;
    safe = 'near';
    aim = wander;
    await say('The fight is over: read the green message.', false);
    await sleep(5000);
  }

  /** The own move of another map's boss: straight to its last stage, watch the move twice, on to the next map. */
  async function ownMove(map, text) {
    const g = await round(map);
    const me = g.me;
    const w = g.world;
    if (me.L < 140) g.tools.grow(w, me, 140 - me.L);
    safe = 'always';
    hit = false;
    await say(text);
    w.bossFrom = 0;
    w.bossAgainAt = 0;
    aim = bossSteer;
    await until(() => w.boss && w.boss.snake, 12000);
    const b = w.boss.snake;
    b.noHurt = true;
    b.stage = 2;
    b.stageHold = 3;
    w.boss.until = w.t + 900;
    let seen = 0;
    let was = '';
    await until(() => {
      if (!w.boss) return true;
      if (b.mode === 'special' && was !== 'special') seen++;
      // (again at once, so it is seen twice)
      if (was === 'special' && b.mode !== 'special') b.specK = 0;
      was = b.mode;
      bossTell(w);
      return seen >= 2 && b.mode !== 'special';
    }, 45000);
    hit = true;
  }

  // ---------------------------------------------------------------- the speed tour (how fast THIS device draws each map)
  function sampler() {
    let on = true;
    let last = 0;
    let first = 0;
    let n = 0;
    let worst = 0;
    let slow = 0;
    let sec = 0;
    let secN = 0;
    let low = 999;
    const f = (now) => {
      if (!on) return;
      if (last) {
        const gap = now - last;
        n++;
        if (gap > worst) worst = gap;
        if (gap > 25) slow++;
        sec += gap;
        secN++;
        if (sec >= 1000) {
          low = Math.min(low, Math.round((secN * 1000) / sec));
          sec = 0;
          secN = 0;
        }
      } else first = now;
      last = now;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
    return () => {
      on = false;
      const avg = last > first ? Math.round((n * 1000) / (last - first)) : 0;
      return { avg, low: low < 999 ? low : avg, worst: Math.round(worst), slow, frames: n };
    };
  }
  let speedRows = [];
  async function speedOn(map) {
    const g = await round(map);
    const me = g.me;
    const w = g.world;
    if (me.L < 150) g.tools.grow(w, me, 150 - me.L);
    safe = 'always';
    aim = (m) => m.a + 0.02;
    await say('Measuring ' + map + ': a plain stretch (8 seconds)…');
    await sleep(1200);
    let end = sampler();
    boost = true;
    await sleep(4000);
    boost = false;
    await sleep(4000);
    const plain = end();
    note('Measuring ' + map + ': the boss fight (the heaviest moment), 9 seconds…');
    w.bossFrom = 0;
    w.bossAgainAt = 0;
    aim = bossSteer;
    hit = false;
    await until(() => w.boss && w.boss.snake, 12000);
    end = sampler();
    await sleep(9000);
    const boss = end();
    hit = true;
    const cv = document.querySelector('.sn-play canvas');
    speedRows.push({ map, plain, boss, canvas: cv ? cv.width + 'x' + cv.height : '' });
  }
  function speedText() {
    const one = window.__SNAKE_ONE || {};
    const f = (r) => r.avg + ' fps avg, lowest second ' + r.low + ', worst frame ' + r.worst + ' ms, slow frames ' + r.slow + '/' + r.frames;
    const lines = ['Number Snake speed · build ' + (one.build || '?') + ' · screen ' + innerWidth + 'x' + innerHeight + ' · dpr ' + (window.devicePixelRatio || 1)];
    for (const r of speedRows) {
      lines.push(r.map + ' (canvas ' + r.canvas + ')');
      lines.push('  plain: ' + f(r.plain));
      lines.push('  boss:  ' + f(r.boss));
    }
    return lines.join('\n');
  }
  /** The numbers go where Claude can read them (only when this page is the Claude link); the Copy button always works. */
  async function sendSpeed(text) {
    try {
      if (!window.claude || !window.claude.use) return false;
      const db = await Promise.race([window.claude.use('db'), new Promise((r) => setTimeout(() => r(null), 9000))]);
      if (!db) return false;
      const one = window.__SNAKE_ONE || {};
      await db.doc('speed/run-' + Date.now()).set({ build: one.build || '', text, rows: speedRows, screen: innerWidth + 'x' + innerHeight, dpr: window.devicePixelRatio || 1 });
      return true;
    } catch (e) {
      return false;
    }
  }
  function showSpeed(text, sent) {
    let box = document.getElementById('sn-speed-box');
    if (box) box.remove();
    box = document.createElement('div');
    box.id = 'sn-speed-box';
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(20,12,34,.92);color:#fff;direction:ltr;text-align:left;padding:14px;overflow:auto;font:600 13px/1.45 system-ui,sans-serif';
    const h = document.createElement('p');
    h.style.cssText = 'font-size:16px;margin:0 0 8px';
    h.textContent = sent == null ? 'Speed results. Saving them for Claude…' : sent ? 'Speed results. SAVED: Claude can read them, just say "done".' : 'Speed results. Could not save them online: press Copy and paste them to Claude.';
    const ta = document.createElement('textarea');
    ta.readOnly = true;
    ta.value = text;
    ta.style.cssText = 'width:100%;height:55vh;box-sizing:border-box;font:12px/1.4 monospace;border-radius:8px;padding:8px';
    const row = document.createElement('p');
    const mk = (label, fn) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'font:700 16px system-ui,sans-serif;padding:8px 18px;margin:6px 8px 0 0;border-radius:10px;border:0;background:#fff;color:#4a148c';
      b.onclick = fn;
      row.appendChild(b);
      return b;
    };
    const copy = mk('Copy', () => {
      ta.focus();
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      const done = () => (copy.textContent = 'Copied \u2713');
      if (ok) done();
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => (copy.textContent = 'Select the text and copy it by hand'));
      else copy.textContent = 'Select the text and copy it by hand';
    });
    mk('Close', () => box.remove());
    box.appendChild(h);
    box.appendChild(ta);
    box.appendChild(row);
    document.body.appendChild(box);
    return h;
  }
  async function speedEnd() {
    const text = speedText();
    try {
      localStorage.setItem('snake.speed', text);
    } catch (e) {
      // no storage here: the box still shows it
    }
    const h = showSpeed(text, null);
    const sent = await sendSpeed(text);
    h.textContent = sent ? 'Speed results. SAVED: Claude can read them, just say "done".' : 'Speed results. Could not save them online: press Copy and paste them to Claude.';
  }

  // ---------------------------------------------------------------- the three films
  async function play(parts, total, bye, after) {
    token++;
    const mine = token;
    step = 0;
    STEPS = total;
    hit = true;
    if (testWas == null) testWas = window.__SNAKE_ONE.test;
    // (a boss the demo beats is not the pupil's win: game.js looks at this)
    window.__snakeDemoOn = true;
    cap.hidden = false;
    stopBtn.hidden = false;
    clearInterval(tickId);
    clearInterval(mindId);
    tickId = setInterval(tick, 33);
    mindId = setInterval(mind, 300);
    for (const part of parts) {
      try {
        await part();
      } catch (e) {
        if (e && e.message === 'stop') return;
        // (the round ended early, or something was not where the tour looked for it: on to the next part)
        await new Promise((r) => setTimeout(r, 800));
      }
      if (mine !== token) return;
    }
    try {
      aim = wander;
      if (bye) {
        await say(bye, false);
        await sleep(6000);
      }
    } catch (e) {
      // stopped
    }
    if (mine !== token) return;
    stop();
    if (after) after();
  }
  const run = () => play([shelf, desert, oasis, beach, night, snow, titansShow], 59, 'End of the demo. Tell me what looked wrong, with the number of the step.');
  const runBoss = () =>
    play(
      [
        bossFilm,
        () => ownMove('oasis', 'Each map\'s boss has its OWN move in its last stage. The oasis boss: the spinning spray.'),
        () => ownMove('beach', 'The beach boss: the wave (a wall of venom with one gap).'),
        () => ownMove('night', 'The desert-night boss: falling stars.'),
        () => ownMove('snow', 'The snow boss: the frost breath, then a dash.'),
      ],
      11,
      'End of the boss film. Tell me which stage or move looked wrong.',
    );
  const runSpeed = () => {
    speedRows = [];
    return play(['desert', 'oasis', 'beach', 'night', 'snow'].map((m) => () => speedOn(m)), 5, '', speedEnd);
  };
  function stop() {
    token++;
    aim = null;
    boost = false;
    clearInterval(tickId);
    clearInterval(mindId);
    minding = false;
    cap.hidden = true;
    stopBtn.hidden = true;
    if (testWas != null) window.__SNAKE_ONE.test = testWas;
    testWas = null;
    window.__snakeDemoOn = false;
    if (document.querySelector('.sn-play')) {
      const p = document.querySelector('[data-pause]');
      if (p) p.click();
      setTimeout(() => {
        const x = document.querySelector('[data-exit]');
        if (x) x.click();
      }, 350);
    }
  }

  function setUp() {
    cap = document.createElement('div');
    cap.id = 'sn-demo-cap';
    cap.hidden = true;
    stopBtn = document.createElement('button');
    stopBtn.id = 'sn-demo-stop';
    stopBtn.type = 'button';
    stopBtn.textContent = '\u25A0 Stop the demo';
    stopBtn.hidden = true;
    stopBtn.onclick = stop;
    document.body.appendChild(cap);
    document.body.appendChild(stopBtn);
    const pill = document.getElementById('sn-demo-pill');
    if (pill) pill.onclick = run;
    const bossPill = document.getElementById('sn-boss-pill');
    if (bossPill) bossPill.onclick = runBoss;
    const speedPill = document.getElementById('sn-speed-pill');
    if (speedPill) speedPill.onclick = runSpeed;
    const lastPill = document.getElementById('sn-speed-last');
    if (lastPill) {
      lastPill.onclick = () => {
        let text = '';
        try {
          text = localStorage.getItem('snake.speed') || '';
        } catch (e) {
          text = '';
        }
        showSpeed(text || 'No speed results yet: press "Measure speed" first.', false).textContent = 'The last speed results (press Copy and paste them to Claude).';
      };
    }
    // (runTitans: only the Titans part, to watch it alone)
    const runTitans = () => play([titansShow], 6, 'End of the Titans part.');
    window.__snakeDemo = { run, runBoss, runSpeed, runTitans, stop };
  }
  if (document.body) setUp();
  else document.addEventListener('DOMContentLoaded', setUp);
})();
