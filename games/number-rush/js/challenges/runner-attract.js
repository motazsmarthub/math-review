// "Number Rush": the start screen's living picture (Motaz, 12 Dec: the window before «ابدأ اللعب» was dull).
// The game plays itself behind the title, drawn with the game's own pictures: the road running, a squad
// firing up it, monsters coming down that flash, get knocked back and burst when shot down, rows of
// gates with their sums that the squad steers through (the better one, its count growing), and now and
// then a boss with its weak spot. Silent: no sound at all until the player taps.
import { q, drawSum, applyGate, countText } from './math-expr.js';
import { UNIT, RUNNER, HELD, WEAPON, MONSTER, MONSTER_LOOKS, KIND_LOOKS, BOSS_LOOKS, DECOR } from './runner-art.js';

const n = (v) => ({ t: 'num', v: q(v) });
const SHOT_EVERY = 0.15;
const SHOT_SPEED = 720;
const MON_SPEED = 52;
const GATE_EVERY = 7.5;
const BOSS_EVERY = 32;

/** Starts the scene on `canvas` (it fills its box). Returns a stop function. */
export function startAttract(canvas, { ar, font, art }) {
  const ctx = canvas.getContext('2d');
  let W = 1;
  let H = 1;
  let dpr = 1;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let scroll = 0;
  let shake = 0;
  let flash = 0;
  let people = 20;
  let shown = 20;
  let teamX = 0.5;
  let fireIn = 0;
  let volley = 0;
  let spawnIn = 0.6;
  let gateIn = 3.5;
  let bossIn = 18;
  let streak = 0;
  let lastKill = -9;
  let ids = 0;
  const mons = [];
  const shots = [];
  const gates = []; // rows: { y, sides: [gate, gate], done }
  const bits = [];
  const rings = [];
  const floats = [];
  const pops = [];
  const splats = [];
  let boss = null;
  const patterns = { grass: ctx.createPattern(art.grass, 'repeat'), road: ctx.createPattern(art.road, 'repeat') };
  const num = (v) => countText(Math.round(v), ar);
  const rnd = Math.random;

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const roadW = () => Math.min(440, W - 40);
  const roadX = () => (W - roadW()) / 2;
  const sx = (x) => roadX() + x * roadW();
  const teamY = () => H * 0.84;
  const horizon = () => H * 0.56; // (things come in from here: above it is the title)
  const fadeIn = (y) => Math.max(0, Math.min(1, (y - horizon() + 30) / 50));

  const box = (x, y, w, h, r) => {
    ctx.beginPath();
    if (ctx.roundRect) return ctx.roundRect(x, y, w, h, r);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  function label(text, x, y, size, colour, outline = 'rgba(30, 22, 40, 0.9)') {
    ctx.direction = ar ? 'rtl' : 'ltr';
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size * 0.2);
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }
  const WHITES = new WeakMap();
  function white(spr) {
    let out = WHITES.get(spr);
    if (out) return out;
    out = document.createElement('canvas');
    out.width = spr.width;
    out.height = spr.height;
    const g = out.getContext('2d');
    g.drawImage(spr, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, out.width, out.height);
    WHITES.set(spr, out);
    return out;
  }
  function burst(x, y, colours, count, speed, size, gravity = 0) {
    for (let i = 0; i < count && bits.length < 260; i++) {
      const a = rnd() * Math.PI * 2;
      const v = speed * (0.4 + rnd() * 0.8);
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + rnd() * 0.4, max: 0.9, colour: colours[i % colours.length], r: size * (0.6 + rnd() * 0.8), g: gravity });
    }
  }
  const lookOf = (m) => (m.type === 'blob' ? MONSTER_LOOKS[m.look % MONSTER_LOOKS.length] : KIND_LOOKS[m.type]);
  const spriteOf = (m, frame) => (m.type === 'blob' ? art.blob[m.look % art.blob.length][frame] : art.kinds[m.type][frame]);
  const sizeOf = (m) => ((m.type === 'bat' ? 42 : m.type === 'spiky' ? 46 : 44) * MONSTER.w) / 58;

  // ---- what happens --------------------------------------------------------------------------
  function newGates() {
    // Two different sums, small and friendly; the squad takes the better one.
    const kinds = [
      () => ({ lead: '+', expr: n(3 + Math.floor(rnd() * 14)) }),
      () => ({ lead: '+', expr: { t: 'bin', op: '×', a: n(2 + Math.floor(rnd() * 4)), b: n(2 + Math.floor(rnd() * 4)) } }),
      () => ({ lead: '×', expr: n(2) }),
      () => ({ lead: '−', expr: n(2 + Math.floor(rnd() * 8)) }),
    ];
    let a;
    let b;
    for (let i = 0; i < 20; i++) {
      a = kinds[Math.floor(rnd() * kinds.length)]();
      b = kinds[Math.floor(rnd() * kinds.length)]();
      if (people > 120 && (a.lead === '×' || b.lead === '×')) continue;
      const ra = applyGate(people, a);
      const rb = applyGate(people, b);
      if (ra !== rb && Math.min(ra, rb) > 4) break;
    }
    gates.push({ y: horizon() - 40, sides: [a, b], verdict: null });
  }
  function hit(m, dmg, crit, x) {
    m.hp -= dmg;
    m.flash = 0.1;
    m.pop = 1;
    m.hitAt = clock;
    m.kb = (m.kb || 0) + Math.min(10, (34 * dmg) / m.max);
    rings.push({ x, y: m.y + 14, life: 0.09, max: 0.09, colour: crit ? '#ffe14d' : '#fff', size: crit ? 18 : 10 });
    const open = floats.find((f) => f.id === m.id && !f.crit && f.age < 0.15);
    if (open && !crit) {
      open.value += dmg;
      open.age = 0.04;
    } else floats.push({ id: m.id, value: dmg, crit, x: x + (rnd() - 0.5) * 14, y: m.y - (m.boss ? 100 : 40), age: 0, life: crit ? 0.75 : 0.6, size: crit ? 22 : 16, colour: crit ? '#ffe14d' : '#fff' });
    if (m.hp > 0) return;
    m.dead = true;
    const x0 = sx(m.x);
    if (m.boss) {
      const look = BOSS_LOOKS[m.look];
      burst(x0, m.y, [look.fill, look.light, '#ffd23f', '#fff'], 50, 380, 6);
      burst(x0, m.y, ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff'], 40, 460, 4, 260);
      rings.push({ x: x0, y: m.y, life: 0.6, max: 0.6, colour: '#fff', size: 150 });
      shake = 14;
      flash = 0.45;
      boss = null;
      floats.push({ text: ar ? 'فوز!' : 'Win!', x: W / 2, y: H * 0.5, age: 0, life: 1.4, size: 34, colour: '#8dffa8' });
      return;
    }
    const look = lookOf(m);
    const size = sizeOf(m);
    pops.push({ spr: spriteOf(m, 0), x: x0, y: m.y, size, life: 0.2, max: 0.2 });
    burst(x0, m.y, [look.fill, look.light, look.dark], 13, 250, 5, 520);
    burst(x0, m.y, [look.light, '#fff'], 8, 340, 2.6);
    rings.push({ x: x0, y: m.y, life: 0.34, max: 0.34, colour: look.light, size: 56 });
    splats.push({ x: x0, y: m.y + size * 0.28, colour: look.dark, r: 15, life: 2.6, max: 2.6, drops: Array.from({ length: 6 }, () => ({ a: rnd() * 6.28, d: 10 + rnd() * 14, r: 2 + rnd() * 3 })) });
    shake = Math.max(shake, 3.5);
    streak = clock - lastKill < 1.4 ? streak + 1 : 1;
    lastKill = clock;
    if (streak >= 2) floats.push({ text: '×' + num(streak), x: x0, y: m.y - 50, age: 0, life: 0.8, size: 18 + 2 * Math.min(6, streak), colour: '#ffe066' });
  }

  function step(dt) {
    clock += dt;
    scroll += (boss?.stopped ? 0 : 70) * dt;
    shake = Math.max(0, shake - dt * 40);
    flash = Math.max(0, flash - dt * 1.4);
    const ty = teamY();

    // Where the squad heads: the better gate when a row is near, else the weak spot, else the lowest monster.
    const row = gates.find((g) => !g.verdict && g.y > ty - 330);
    let want = teamX;
    if (row) want = applyGate(people, row.sides[0]) >= applyGate(people, row.sides[1]) ? 0.25 : 0.75;
    else if (boss) want = boss.x + (boss.stopped ? [-50, 0, 50][boss.weak] / roadW() : 0);
    else {
      const low = mons.filter((m) => m.y > 0 && !m.dead).sort((a, b) => b.y - a.y)[0];
      if (low) want = low.x;
    }
    teamX += Math.max(-1.3 * dt, Math.min(1.3 * dt, want - teamX));
    teamX = Math.min(0.85, Math.max(0.15, teamX));

    // Volleys: three shots, the middle one the strongest.
    if ((fireIn -= dt) <= 0) {
      fireIn += SHOT_EVERY;
      volley = (volley + 1) % 3;
      for (let i = -1; i <= 1; i++) shots.push({ x: sx(teamX) + i * 18 + (volley - 1) * 4, y: ty - 44, core: i === 0 });
    }
    for (const s of shots) {
      s.y -= SHOT_SPEED * dt;
      for (const m of boss ? [...mons, boss] : mons) {
        if (m.dead || m.y < horizon()) continue;
        const half = m.boss ? 70 : 22;
        const dx = s.x - sx(m.x);
        if (Math.abs(dx) > half || Math.abs(s.y - m.y) > (m.boss ? 50 : 22)) continue;
        s.dead = true;
        const crit = m.boss ? m.stopped && Math.abs(dx - [-50, 0, 50][m.weak]) < 18 : Math.abs(dx) < 9;
        hit(m, (s.core ? 3 : 1.5) * (crit ? 2 : 1), crit, s.x);
        if (m.boss && crit) m.weakHit = 0.14;
        break;
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) if (shots[i].dead || shots[i].y < -30) shots.splice(i, 1);

    // Monsters: come down, knocked back by hits; one that reaches the squad bites.
    if (!boss && (spawnIn -= dt) <= 0 && mons.length < 5) {
      spawnIn = 0.9 + rnd() * 0.8;
      const type = rnd() < 0.7 ? 'blob' : rnd() < 0.5 ? 'spiky' : 'bat';
      const hp = 9 + Math.floor(rnd() * 10);
      mons.push({ id: ++ids, type, look: Math.floor(rnd() * 4), x: 0.14 + rnd() * 0.72, y: horizon() - 30, hp, max: hp, phase: rnd() * 6 });
    }
    for (const m of mons) {
      if (m.dead) continue;
      m.phase += dt;
      m.flash = Math.max(0, (m.flash || 0) - dt);
      if (m.kb > 0.05) {
        const back = m.kb * Math.min(1, dt * 18);
        m.y -= back;
        m.kb -= back;
      }
      m.y += MON_SPEED * (m.type === 'bat' ? 1.3 : 1) * dt;
      if (m.type === 'bat') m.x += Math.cos(m.phase * 3) * 0.1 * dt;
      if (m.y > ty * 0.72) m.x += Math.sign(teamX - m.x) * Math.min(Math.abs(teamX - m.x), 0.8 * dt);
      if (m.y > ty - 40) {
        m.dead = true;
        const lost = 2 + Math.floor(rnd() * 3);
        people = Math.max(8, people - lost);
        floats.push({ text: '−' + num(lost), x: sx(teamX), y: ty - 80, age: 0, life: 1, size: 28, colour: '#ff6b6b' });
        rings.push({ x: sx(teamX), y: ty - 10, life: 0.3, max: 0.3, colour: '#ff4d4d', size: 60 });
        burst(sx(m.x), m.y, [lookOf(m).fill, '#fff'], 12, 200, 4);
        shake = Math.max(shake, 7);
      }
    }
    for (let i = mons.length - 1; i >= 0; i--) if (mons[i].dead) mons.splice(i, 1);

    // Gates: a row now and then; through the better one, the count grows.
    if (!boss && (gateIn -= dt) <= 0) {
      gateIn = GATE_EVERY;
      newGates();
    }
    for (const g of gates) {
      g.y += 70 * dt;
      if (!g.verdict && g.y >= ty) {
        const side = sx(teamX) < W / 2 ? 0 : 1;
        const before = people;
        people = Math.max(4, Math.min(999, applyGate(people, g.sides[side])));
        g.verdict = side;
        const change = people - before;
        floats.push({ text: (change >= 0 ? '+' : '−') + num(Math.abs(change)), x: sx(teamX), y: ty - 80, age: 0, life: 1.2, size: 32, colour: change >= 0 ? '#8dffa8' : '#ff8f8f' });
        burst(sx(teamX), ty, ['#8dffa8', '#fff', '#4fc3f7', '#ffe066'], 22, 230, 3.5);
        if (people > 400) people = 20; // (round again)
      }
    }
    for (let i = gates.length - 1; i >= 0; i--) if (gates[i].y > H + 80) gates.splice(i, 1);

    // A boss now and then: it walks in, stands, its weak spot moving; the squad aims at it.
    if (!boss && (bossIn -= dt) <= 0 && !gates.some((g) => g.y < H)) {
      bossIn = BOSS_EVERY;
      boss = { boss: true, id: ++ids, x: 0.5, y: horizon() - 60, hp: 150, max: 150, look: Math.floor(rnd() * BOSS_LOOKS.length), weak: 1, weakIn: 2.2, stopped: false };
    }
    if (boss) {
      boss.flash = Math.max(0, (boss.flash || 0) - dt);
      boss.weakHit = Math.max(0, (boss.weakHit || 0) - dt);
      const stopAt = H * 0.7;
      if (boss.y < stopAt) boss.y = Math.min(stopAt, boss.y + 60 * dt);
      else {
        boss.stopped = true;
        if ((boss.weakIn -= dt) <= 0) {
          boss.weakIn = 2.2;
          boss.weak = (boss.weak + 1 + Math.floor(rnd() * 2)) % 3;
        }
      }
    }
    shown += (people - shown) * Math.min(1, dt * 10);
  }

  // ---- drawing -------------------------------------------------------------------------------
  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) ctx.translate((rnd() - 0.5) * shake, (rnd() - 0.5) * shake);
    const rx = roadX();
    const rw = roadW();
    const off = scroll % 64;
    ctx.save();
    ctx.translate(0, off);
    ctx.fillStyle = patterns.grass;
    ctx.fillRect(-20, -64, W + 40, H + 128);
    ctx.restore();
    // Roadside trees and flowers.
    const sideW = rx - 10;
    if (sideW > 26) {
      const first = Math.floor(-scroll / 80) - 1;
      for (let i = first; i < first + H / 80 + 3; i++) {
        for (const side of [0, 1]) {
          const h = ((i * 2 + side) * 2654435761) % 1000 / 1000;
          if (h < 0.4) continue;
          const kind = Math.floor(h * 13) % 4;
          const x = side ? rx + rw + 10 + DECOR.w * 0.4 + h * Math.max(0, sideW - DECOR.w * 0.6) : rx - 10 - DECOR.w * 0.4 - h * Math.max(0, sideW - DECOR.w * 0.6);
          ctx.drawImage(art.decor[kind], x - DECOR.w / 2, i * 80 + scroll - DECOR.h / 2, DECOR.w, DECOR.h);
        }
      }
    }
    ctx.fillStyle = 'rgba(60, 40, 10, 0.22)';
    ctx.fillRect(rx - 12, 0, rw + 24, H);
    ctx.save();
    ctx.translate(0, off);
    ctx.fillStyle = patterns.road;
    ctx.fillRect(rx, -64, rw, H + 128);
    ctx.restore();
    for (let y = (scroll % 48) - 48; y < H; y += 48) {
      for (const x0 of [rx - 10, rx + rw]) {
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(x0, y, 10, 24);
        ctx.fillStyle = '#fbf3e6';
        ctx.fillRect(x0, y + 24, 10, 24);
      }
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let y = (scroll % 90) - 90; y < H; y += 90) {
      box(rx + rw / 2 - 3.5, y, 7, 44, 3.5);
      ctx.fill();
    }
    // Splats left on the road.
    for (const s of splats) {
      s.y += (boss?.stopped ? 0 : 70) * dt;
      s.life -= dt;
      ctx.globalAlpha = Math.max(0, Math.min(0.55, (s.life / s.max) * 1.4));
      ctx.fillStyle = s.colour;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, s.r, s.r * 0.55, 0, 0, Math.PI * 2);
      for (const p of s.drops) {
        const px = s.x + Math.cos(p.a) * p.d;
        const py = s.y + Math.sin(p.a) * p.d * 0.55;
        ctx.moveTo(px + p.r, py);
        ctx.ellipse(px, py, p.r, p.r * 0.6, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = splats.length - 1; i >= 0; i--) if (splats[i].life <= 0) splats.splice(i, 1);

    // Gates.
    for (const g of gates) {
      const hw = rw / 4 - 8;
      const fade = g.verdict != null ? Math.max(0, 1 - (g.y - teamY()) / 200) : fadeIn(g.y);
      ctx.globalAlpha = fade;
      g.sides.forEach((gate, i) => {
        const x = rx + (i ? (rw * 3) / 4 : rw / 4);
        const glass = ctx.createLinearGradient(0, g.y - 34, 0, g.y + 34);
        glass.addColorStop(0, 'rgba(120, 190, 255, 0.8)');
        glass.addColorStop(1, 'rgba(70, 120, 220, 0.8)');
        ctx.fillStyle = g.verdict === i ? 'rgba(80, 210, 120, 0.88)' : glass;
        box(x - hw, g.y - 34, hw * 2, 68, 12);
        ctx.fill();
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 3;
        ctx.stroke();
        drawSum(ctx, gate.lead, gate.expr, x, g.y + 1, hw * 2 - 18, ar, { size: 26, fill: '#fff', stroke: '#1d2a5a', font });
      });
      for (const px of [rx - 4, rx + rw / 2, rx + rw + 4]) {
        ctx.fillStyle = '#d9b860';
        box(px - 7, g.y - 44, 14, 88, 6);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Shots.
    ctx.globalCompositeOperation = 'lighter';
    for (const s of shots) {
      const k = s.core ? 1.4 : 1;
      ctx.fillStyle = 'rgba(255, 200, 80, 0.35)';
      ctx.beginPath();
      ctx.arc(s.x, s.y + 2, 7 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 235, 150, 0.95)';
      box(s.x - 1.6 * k, s.y, 3.2 * k, 16 * k, 1.6 * k);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Monsters (white when hit, squashing), each with its health draining.
    for (const m of mons) {
      const size = sizeOf(m);
      const spr = spriteOf(m, Math.floor(clock * 6 + m.phase * 3) % 2);
      m.pop = Math.max(0, (m.pop || 0) - dt * 9);
      const w = size * (1 + 0.16 * m.pop);
      const h = size * (1 - 0.14 * m.pop);
      const x = sx(m.x);
      const top = m.y + size * 0.45 - h;
      ctx.globalAlpha = fadeIn(m.y);
      ctx.drawImage(spr, x - w / 2, top, w, h);
      if (m.flash > 0) {
        ctx.globalAlpha = Math.min(0.9, (m.flash / 0.1) * 0.9);
        ctx.drawImage(white(spr), x - w / 2, top, w, h);
        ctx.globalAlpha = 1;
      }
      hpPill(m, x, m.y - size * 0.55, dt);
      ctx.globalAlpha = 1;
    }

    // The boss and its weak spot.
    if (boss) {
      const size = 150;
      const spr = art.bosses[boss.look % art.bosses.length][Math.floor(clock * 3) % 2];
      const x = sx(boss.x);
      const stomp = boss.stopped ? Math.abs(Math.sin(clock * 5)) * 4 : 0;
      ctx.drawImage(spr, x - size / 2, boss.y - size * 0.62 - stomp, size, size);
      if (boss.flash > 0) {
        ctx.globalAlpha = 0.5 * (boss.flash / 0.1);
        ctx.drawImage(white(spr), x - size / 2, boss.y - size * 0.62 - stomp, size, size);
        ctx.globalAlpha = 1;
      }
      if (boss.stopped) {
        boss.wx = boss.wx == null ? 0 : boss.wx + ([-50, 0, 50][boss.weak] - boss.wx) * Math.min(1, dt * 9);
        const wx = x + boss.wx;
        const wy = boss.y - 12 - stomp;
        const p = 1 + 0.12 * Math.sin(clock * 8) + (boss.weakHit > 0 ? 0.25 : 0);
        const glow = ctx.createRadialGradient(wx, wy, 2, wx, wy, 28 * p);
        glow.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
        glow.addColorStop(0.45, 'rgba(255, 215, 60, 0.55)');
        glow.addColorStop(1, 'rgba(255, 180, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(wx, wy, 28 * p, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = boss.weakHit > 0 ? '#fff' : '#ff3b3b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wx, wy, 15 * p, 0, Math.PI * 2);
        ctx.stroke();
      }
      hpPill(boss, x, boss.y - 118, dt, 15);
    }

    // The squad.
    const ty = teamY();
    const cx = sx(teamX);
    const u = UNIT[1];
    const k = u.w / RUNNER.w;
    for (const [i, [dx, dy]] of [[0, -16], [-28, 6], [28, 6], [-14, 26], [14, 26]].entries()) {
      const left = cx + dx - u.w / 2;
      const top = ty + dy - u.h * 0.62;
      ctx.drawImage(art.foot[1][Math.floor(clock * 12 + i * 1.7) % 4], left, top, u.w, u.h);
      ctx.drawImage(art.weapons[1], left + HELD.x * k, top + HELD.y * k, WEAPON.w * HELD.scale * k, WEAPON.h * HELD.scale * k);
      if (fireIn > SHOT_EVERY - 0.05) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 200, 90, 0.9)';
        ctx.beginPath();
        ctx.arc(left + u.w * 0.77, top + u.h * 0.04, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    // Its count, on a blue badge.
    const text = num(shown);
    ctx.direction = ar ? 'rtl' : 'ltr';
    ctx.font = `800 19px ${font}`;
    const bw = ctx.measureText(text).width + 30;
    const grad = ctx.createLinearGradient(0, ty - 92, 0, ty - 64);
    grad.addColorStop(0, '#4f9bff');
    grad.addColorStop(1, '#2559c4');
    ctx.fillStyle = grad;
    box(cx - bw / 2, ty - 92, bw, 28, 14);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, ty - 78);

    // Bursts, rings, numbers.
    for (const p of pops) {
      const kk = 1 - p.life / p.max;
      const s = p.size * (1 + 0.55 * kk);
      ctx.globalAlpha = Math.max(0, 1 - kk);
      ctx.drawImage(white(p.spr), p.x - s / 2, p.y - s * 0.55, s, s);
      p.life -= dt;
    }
    ctx.globalAlpha = 1;
    for (const r of rings) {
      const kk = 1 - r.life / r.max;
      ctx.strokeStyle = r.colour;
      ctx.globalAlpha = Math.max(0, (r.life / r.max) * 0.9);
      ctx.lineWidth = 5 * (1 - kk) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + kk * r.size, 0, Math.PI * 2);
      ctx.stroke();
      r.life -= dt;
    }
    for (const b of bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += b.g * dt;
      b.vx *= 1 - 2.6 * dt;
      b.vy *= 1 - 2.6 * dt;
      b.life -= dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, b.life / (b.max * 0.5)));
      ctx.fillStyle = b.colour;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const f of floats) {
      f.age += dt;
      const kk = Math.min(1, f.age / f.life);
      const pop = f.age < 0.07 ? 0.7 + (f.age / 0.07) * 0.65 : f.age < 0.15 ? 1.35 - ((f.age - 0.07) / 0.08) * 0.35 : 1;
      ctx.globalAlpha = kk < 0.6 ? 1 : Math.max(0, 1 - (kk - 0.6) / 0.4);
      const text2 = f.text ?? num(Math.max(1, f.value));
      label(text2, f.x, f.y - 46 * (1 - (1 - kk) * (1 - kk)), f.size * pop, f.colour, f.crit ? 'rgba(130, 30, 0, 0.9)' : 'rgba(30, 22, 40, 0.9)');
    }
    ctx.globalAlpha = 1;
    for (const list of [pops, rings, bits]) for (let i = list.length - 1; i >= 0; i--) if (list[i].life <= 0) list.splice(i, 1);
    for (let i = floats.length - 1; i >= 0; i--) if (floats[i].age >= floats[i].life) floats.splice(i, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  /** Health as a red pill with the number on it, draining (from the reading side) as it's hit. */
  function hpPill(m, x, y, dt, size = 13) {
    const frac = Math.max(0, m.hp / m.max);
    if (m.ghost == null || m.ghost < frac) m.ghost = frac;
    if (clock - (m.hitAt ?? -9) > 0.22) m.ghost = Math.max(frac, m.ghost - dt * 1.6);
    const text = num(Math.ceil(Math.max(0, m.hp)));
    ctx.font = `800 ${size}px ${font}`;
    const w = Math.max(size * 2.8, ctx.measureText(text).width + size * 1.1);
    const h = size * 1.44;
    const left = x - w / 2;
    const from = (kk) => (ar ? left + w * (1 - kk) : left);
    ctx.save();
    box(left, y - h / 2, w, h, h / 2);
    ctx.fillStyle = 'rgba(40, 18, 24, 0.82)';
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 240, 190, 0.95)';
    ctx.fillRect(from(m.ghost), y - h / 2, w * m.ghost, h);
    ctx.fillStyle = 'rgba(214, 58, 58, 0.95)';
    ctx.fillRect(from(frac), y - h / 2, w * frac, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    box(left, y - h / 2, w, h, h / 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + size * 0.04);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (document.hidden || !dt) return;
    step(dt);
    draw(dt);
  }
  // (Already lively on the first frame: a little of the scene played ahead.)
  for (let i = 0; i < 150; i++) step(1 / 60);
  draw(0);
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}
