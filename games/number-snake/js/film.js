// A boss power shown ALIVE (his wish, 15 Dec: a won power is a special prize, so it is shown like a moving picture,
// not a still icon). A small world of its own plays the power again and again: his snake, a few computer snakes
// brought in front of it, the power going off, the gold minus numbers over the heads it caught. It is the same
// idea as the ability films in game.js (showAbilityFilm), made to stand alone so the start screen can use it too:
// after the power's exam is passed, and on a won power's card in the powers shelf.
import { CFG, makeWorld, step, usePower, pickBotSkins, SKIN_TIER } from './rules.js';
import { drawWorld } from './art.js';
import { ar } from './words.js';

const STEP = 1 / 60;
// (how long one showing of each power lasts before the snakes are brought round again)
const CYCLE = { whirl: 3.6, spiral: 3.6, wave: 2.8, stars: 4.2, frost: 2.6 };

/**
 * Plays `kind` in `canvas` until the canvas leaves the page. Returns a function that stops it sooner.
 * The canvas is drawn at twice its CSS size (width / height are the drawn pixels).
 */
export function powerFilm(canvas, kind, { map = 'desert', skin = 'sand', font = 'sans-serif' } = {}) {
  const g = canvas.getContext('2d');
  const cam = { x: 0, y: 0, z: 0.38, W: canvas.width / 2, H: canvas.height / 2 };
  let w = null;
  let me = null;
  let next = 0;
  let shows = 0;
  let acc = 0;
  let last = performance.now();
  let t = 0;
  let raf = 0;
  let floats = [];

  function fresh() {
    w = makeWorld({ seed: 7 + Math.floor(Math.random() * 1e6), map, attract: true, botSkins: pickBotSkins(Object.keys(SKIN_TIER), CFG.BOTS), names: [] });
    w.nextEventAt = 1e9;
    me = w.snakes[0];
    // (his snake: steered here, not by the computer's head)
    me.bot = false;
    me.skin = skin;
    me.L = 80;
    me.maxL = 80;
    for (let i = 0; i < 90; i++) step(w, STEP);
    w.notes = [];
    cam.x = me.x;
    cam.y = me.y;
    next = 0.3;
    shows = 0;
  }

  /** Four computer snakes brought in front of him, unshielded, so the power has something to act on. */
  function gather() {
    let j = 0;
    for (const o of w.snakes) {
      if (o === me || !o.alive || j >= 4) continue;
      const a = me.a + (j - 1.5) * 0.32;
      const d = 210 + j * 35;
      const dx = me.x + Math.cos(a) * d - o.x;
      const dy = me.y + Math.sin(a) * d - o.y;
      o.x += dx;
      o.y += dy;
      for (const p of o.pts) {
        p.x += dx;
        p.y += dy;
      }
      o.L = Math.max(o.L, 50);
      o.shieldT = 0;
      o.ghostT = 0;
      j++;
    }
  }

  function tick(dt) {
    t += dt;
    // a gentle curve that keeps him well inside the field
    const out = Math.hypot(me.x, me.y) > w.R * 0.55;
    me.ta = out ? Math.atan2(-me.y, -me.x) : me.ta;
    if ((next -= dt) <= 0) {
      if (shows >= 4) fresh();
      gather();
      w.power = null;
      usePower(w, me, kind);
      next = CYCLE[kind] || 4;
      shows++;
    }
    step(w, STEP);
    me.L = Math.max(me.L, 80);
    if (!me.alive) fresh();
    for (const n of w.notes) {
      if (n.type === 'powerHit') floats.push({ x: n.x, y: n.y - 20, text: `−${ar(n.lose)}`, life: 1.1 });
    }
    w.notes = [];
  }

  function frame(now) {
    if (!canvas.isConnected) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      tick(STEP);
    }
    // the camera looks a little ahead of him, where the power goes off
    const ax = me.x + Math.cos(me.a) * 120;
    const ay = me.y + Math.sin(me.a) * 120;
    cam.x += (ax - cam.x) * Math.min(1, dt * 3);
    cam.y += (ay - cam.y) * Math.min(1, dt * 3);
    drawWorld(g, w, cam, 2, { t, me, font, kingId: -1, now: w.t });
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 18px ${font}`;
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(70,45,10,.85)';
    g.fillStyle = '#ffd23c';
    for (const f of floats) {
      f.life -= dt;
      f.y -= 40 * dt;
      g.globalAlpha = Math.max(0, Math.min(1, f.life / 0.5));
      const sx = (f.x - cam.x) * cam.z + cam.W / 2;
      const sy = (f.y - cam.y) * cam.z + cam.H / 2;
      g.strokeText(f.text, sx, sy);
      g.fillText(f.text, sx, sy);
    }
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    floats = floats.filter((f) => f.life > 0);
  }

  fresh();
  // (for checks only: what the film's world holds now)
  canvas.peek = () => ({ w, me, shows });
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
