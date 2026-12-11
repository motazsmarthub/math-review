// "Number Rush": a new ability's show, on the card that announces it. A short scripted bit of the
// real game, played like a recording: the road, the team, a row of gates coming down, and a
// finger tapping the ability's button at the right moment, then what it does. It loops.
import { q, drawSum, simplifyStep, applyGate, countText } from './math-expr.js';
import { UNIT, RUNNER, HELD, WEAPON } from './runner-art.js';

const W = 360;
const H = 270;
const ROAD = 240;
const RX = (W - ROAD) / 2;
const TEAM_Y = 214;
const n = (v) => ({ t: 'num', v: q(v) });
const bin = (op, a, b) => ({ t: 'bin', op, a, b });
const par = (e) => ({ t: 'par', e });
const BUTTON = { x: W - 40, y: H - 40, r: 26 };
const COLOURS = { slow: ['#4fc3f7', '#1e88e5'], simplify: ['#c77dff', '#8e44ad'], warp: ['#ff8fab', '#e0457b'], peek: ['#ffd166', '#f0a020'], double: ['#ff9a5a', '#e0301e'] };

/** Starts the show for ability `id` on `canvas`, with the game's pictures. Returns a stop function. */
export function startDemo(canvas, id, { ar, font, art }) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  const num = (v) => countText(v, ar);
  const sumStyle = { size: 22, fill: '#fff', stroke: '#1d2a5a', font };
  let raf = 0;
  let t0 = 0;

  const box = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

  function road(scroll) {
    ctx.fillStyle = '#74c25b';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = (scroll % 80) - 80; y < H; y += 80) ctx.fillRect(0, y, W, 40);
    ctx.fillStyle = '#ecd29a';
    ctx.fillRect(RX, 0, ROAD, H);
    for (let y = (scroll % 40) - 40; y < H; y += 40) {
      for (const x0 of [RX - 7, RX + ROAD]) {
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(x0, y, 7, 20);
        ctx.fillStyle = '#fbf3e6';
        ctx.fillRect(x0, y + 20, 7, 20);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let y = (scroll % 60) - 60; y < H; y += 60) ctx.fillRect(W / 2 - 2.5, y, 5, 28);
  }

  /** A row of two gates at `y` (the left one first), each with its sum; `mark`: 0/1 the better one, lit green after. */
  function gates(y, left, right, { mark = -1, peek = null, glow = false } = {}) {
    const hw = ROAD / 4 - 6;
    [left, right].forEach((g, i) => {
      const x = RX + (i ? (ROAD * 3) / 4 : ROAD / 4);
      const grad = ctx.createLinearGradient(0, y - 24, 0, y + 24);
      grad.addColorStop(0, 'rgba(120, 190, 255, 0.85)');
      grad.addColorStop(1, 'rgba(70, 120, 220, 0.85)');
      ctx.fillStyle = mark === i ? 'rgba(80, 210, 120, 0.9)' : grad;
      box(x - hw, y - 24, hw * 2, 48, 10);
      ctx.fill();
      ctx.strokeStyle = glow ? '#fff6b0' : '#ffe9a8';
      ctx.lineWidth = glow ? 4 : 2.5;
      ctx.stroke();
      drawSum(ctx, g.lead, g.expr, x, y + 1, hw * 2 - 12, ar, sumStyle);
      if (peek) tag((ar ? '← ' : '→ ') + num(peek[i]), x, y + 38, 14, 'rgba(160, 110, 10, 0.95)');
    });
    for (const px of [RX - 2, RX + ROAD / 2, RX + ROAD + 2]) {
      ctx.fillStyle = '#d9b860';
      box(px - 5, y - 32, 10, 64, 4);
      ctx.fill();
    }
  }

  function tag(text, x, y, size, back) {
    ctx.direction = 'ltr';
    ctx.font = `800 ${size}px ${font}`;
    const w = Math.max(size * 1.6, ctx.measureText(text).width + size * 0.9);
    ctx.fillStyle = back;
    box(x - w / 2, y - size * 0.75, w, size * 1.5, size * 0.75);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  }

  /** The team: a squad of three soldiers (from the game's own pictures), firing up the road, its count above. */
  function team(x, count, clock, glow = null, hot = false) {
    const u = UNIT[1];
    const w = u.w * 0.8; // (a little smaller here than in the game)
    const h = u.h * 0.8;
    const k = w / RUNNER.w;
    if (glow) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(x, TEAM_Y, 56, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Shots going up (hot and thick while the damage is doubled).
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const sy = TEAM_Y - 44 - ((clock * 380 + i * 47) % 200);
      const sw = hot ? 5 : 3;
      ctx.fillStyle = hot ? 'rgba(255, 120, 40, 0.95)' : 'rgba(255, 220, 120, 0.85)';
      box(x - 30 + i * 15 - sw / 2, sy, sw, hot ? 16 : 12, sw / 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const [i, [dx, dy]] of [
      [0, -14],
      [-26, 6],
      [26, 6],
    ].entries()) {
      const left = x + dx - w / 2;
      const top = TEAM_Y + dy - h * 0.62;
      ctx.drawImage(art.foot[1][Math.floor(clock * 12 + i * 1.7) % 4], left, top, w, h);
      ctx.drawImage(art.weapons[1], left + HELD.x * k, top + HELD.y * k, WEAPON.w * HELD.scale * k, WEAPON.h * HELD.scale * k);
    }
    tag(num(Math.round(count)), x, TEAM_Y - 66, 15, '#2559c4');
  }

  /** The ability's button, bottom corner, as in the game; pressed when `down`. */
  function button(icon, down, used) {
    const [light, deep] = COLOURS[id];
    const { x, y, r } = BUTTON;
    ctx.save();
    if (down) ctx.translate(0, 3);
    ctx.globalAlpha = used ? 0.45 : 1;
    ctx.fillStyle = deep;
    box(x - r, y - r + 4, r * 2, r * 2, 14);
    ctx.fill();
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, light);
    g.addColorStop(1, deep);
    ctx.fillStyle = g;
    box(x - r, y - r, r * 2, r * 2, 14);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
    icon(x, y);
    ctx.restore();
  }

  /** A finger coming in to tap the button at `tap` seconds (and a ring where it taps). */
  function finger(t, tap) {
    const { x, y } = BUTTON;
    const come = ease((t - (tap - 0.9)) / 0.8);
    const go = ease((t - (tap + 0.3)) / 0.6);
    if (come <= 0 || go >= 1) return;
    const fx = lerp(x + 70, x + 8, come) + go * 60;
    const fy = lerp(y + 60, y + 10, come) + go * 50;
    const pressed = t >= tap && t < tap + 0.25;
    if (t >= tap && t < tap + 0.6) {
      const k = (t - tap) / 0.6;
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - k})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, 20 + k * 30, 0, Math.PI * 2);
      ctx.stroke();
    }
    // A pointing hand: a fingertip, the finger, the back of the hand.
    ctx.save();
    ctx.translate(fx, fy + (pressed ? 3 : 0));
    ctx.rotate(-0.35);
    ctx.fillStyle = '#f3c597';
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    box(-6, -2, 12, 30, 6);
    ctx.fill();
    ctx.stroke();
    box(-12, 18, 28, 26, 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Icons on the button.
  const ICONS = {
    slow(x, y) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y + 1, 11, 0, Math.PI * 2);
      ctx.moveTo(x, y + 1);
      ctx.lineTo(x, y - 6);
      ctx.moveTo(x, y + 1);
      ctx.lineTo(x + 5, y + 4);
      ctx.moveTo(x - 4, y - 13);
      ctx.lineTo(x + 4, y - 13);
      ctx.stroke();
    },
    simplify(x, y) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 10);
      ctx.lineTo(x + 4, y - 4);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      star(x + 6, y - 6, 7);
    },
    warp(x, y) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 9);
      ctx.lineTo(x - 10, y);
      ctx.lineTo(x - 1, y + 9);
      ctx.moveTo(x + 10, y - 9);
      ctx.lineTo(x + 1, y);
      ctx.lineTo(x + 10, y + 9);
      ctx.stroke();
    },
    peek(x, y) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, 12, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    },
    double(x, y) {
      // A lightning bolt.
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(x + 2, y - 13);
      ctx.lineTo(x - 8, y + 2);
      ctx.lineTo(x - 1, y + 2);
      ctx.lineTo(x - 3, y + 13);
      ctx.lineTo(x + 8, y - 2);
      ctx.lineTo(x + 1, y - 2);
      ctx.closePath();
      ctx.fill();
    },
  };
  function star(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }
  function sparkles(x, y, k) {
    if (k <= 0 || k >= 1) return;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ffe066';
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * (14 + k * 50), y + Math.sin(a) * (8 + k * 22), 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function floatText(text, x, y, colour, k) {
    if (k <= 0 || k >= 1) return;
    ctx.globalAlpha = 1 - k;
    ctx.direction = 'ltr';
    ctx.font = `800 26px ${font}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(30,22,40,0.85)';
    ctx.strokeText(text, x, y - k * 30);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y - k * 30);
    ctx.globalAlpha = 1;
  }
  const leftX = RX + ROAD / 4;
  const rightX = RX + (ROAD * 3) / 4;

  // Each show: a script over its loop, `t` seconds in.
  const SHOWS = {
    slow: {
      T: 7,
      draw(t) {
        // Gates rushing in; tap; everything slows (blue); the better gate is picked calmly.
        const tap = 1.6;
        const end = 5.4;
        const fast = 105;
        const y = -40 + fast * Math.min(t, tap) + fast * 0.28 * Math.max(0, Math.min(t, end) - tap) + fast * Math.max(0, t - end);
        const slowed = t >= tap && t < end;
        road(y * 0.9);
        const a = { lead: '+', expr: bin('×', n(3), n(4)) };
        const b = { lead: '×', expr: n(2) };
        const passed = y > TEAM_Y;
        gates(y, a, b, { mark: passed ? 0 : -1 });
        const x = lerp(W / 2, leftX, (t - 2.6) / 1.2);
        team(x, passed ? applyGate(10, a) : 10, t * (slowed ? 0.3 : 1));
        if (passed) floatText('+' + num(12), x, TEAM_Y - 70, '#8dffa8', (y - TEAM_Y) / 80);
        if (slowed) {
          ctx.fillStyle = 'rgba(60, 140, 255, 0.2)';
          ctx.fillRect(0, 0, W, H);
        }
        button(ICONS.slow, t >= tap && t < tap + 0.25, t >= tap);
        finger(t, tap);
      },
    },
    simplify: {
      T: 7,
      draw(t) {
        // A tricky row of gates; tap; each sum is worked out one step; the bigger one is taken.
        const tap = 1.8;
        const y = -40 + 44 * t;
        road(y * 0.9);
        const a0 = { lead: '+', expr: bin('×', par(bin('+', n(2), n(3))), n(4)) };
        const b0 = { lead: '+', expr: bin('×', n(6), n(3)) };
        const done = t >= tap + 0.3;
        const a = done ? { ...a0, expr: simplifyStep(a0.expr) } : a0;
        const b = done ? { ...b0, expr: simplifyStep(b0.expr) } : b0;
        const passed = y > TEAM_Y;
        gates(y, a, b, { mark: passed ? 0 : -1, glow: t >= tap && t < tap + 0.6 });
        sparkles(leftX, y, (t - tap) / 0.7);
        sparkles(rightX, y, (t - tap) / 0.7);
        const x = lerp(W / 2, leftX, (t - 3.6) / 1.2);
        team(x, passed ? applyGate(10, a0) : 10, t);
        if (passed) floatText('+' + num(20), x, TEAM_Y - 70, '#8dffa8', (y - TEAM_Y) / 80);
        button(ICONS.simplify, t >= tap && t < tap + 0.25, t >= tap);
        finger(t, tap);
      },
    },
    warp: {
      T: 8,
      draw(t) {
        // The team goes through the worse gate; tap; time runs back; it takes the better one.
        const tap = 2.9;
        const back0 = 3.1;
        const back1 = 3.9;
        const speed = 105;
        const a = { lead: '−', expr: n(5) };
        const b = { lead: '+', expr: n(6) };
        let y;
        let x;
        if (t < back0) {
          y = -40 + speed * t;
          x = leftX;
        } else if (t < back1) {
          const k = ease((t - back0) / (back1 - back0));
          y = lerp(-40 + speed * back0, 60, k);
          x = leftX;
        } else {
          y = 60 + speed * (t - back1);
          x = lerp(leftX, rightX, (t - back1 - 0.2) / 0.8);
        }
        road(y * 0.9);
        const first = t < back0 && y > TEAM_Y;
        const second = t >= back1 && y > TEAM_Y;
        gates(y, a, b, { mark: second ? 1 : -1 });
        const count = first ? applyGate(12, a) : second ? applyGate(12, b) : 12;
        team(x, count, t, first ? 'rgba(255, 60, 60, 0.35)' : null);
        if (first) floatText('−' + num(5), x, TEAM_Y - 70, '#ff8f8f', (y - TEAM_Y) / 90);
        if (second) floatText('+' + num(6), x, TEAM_Y - 70, '#8dffa8', (y - TEAM_Y) / 90);
        if (t >= back0 && t < back1) {
          const k = (t - back0) / (back1 - back0);
          ctx.fillStyle = `rgba(140, 90, 255, ${0.35 * Math.sin(Math.PI * k)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = `rgba(230, 210, 255, ${0.8 * Math.sin(Math.PI * k)})`;
          ctx.lineWidth = 2;
          for (let i = 0; i < 22; i++) {
            const ang = (i / 22) * Math.PI * 2;
            const r0 = 20 + k * 150;
            ctx.beginPath();
            ctx.moveTo(W / 2 + Math.cos(ang) * r0, H / 2 + Math.sin(ang) * r0 * 0.7);
            ctx.lineTo(W / 2 + Math.cos(ang) * (r0 + 30), H / 2 + Math.sin(ang) * (r0 + 30) * 0.7);
            ctx.stroke();
          }
        }
        button(ICONS.warp, t >= tap && t < tap + 0.25, t >= tap);
        finger(t, tap);
      },
    },
    peek: {
      T: 7,
      draw(t) {
        // Gates coming; tap; each shows what it would make of the team; the bigger is taken.
        const tap = 1.6;
        const y = -40 + 50 * t;
        road(y * 0.9);
        const a = { lead: '+', expr: bin('×', n(3), n(4)) };
        const b = { lead: '×', expr: n(2) };
        const passed = y > TEAM_Y;
        const shown = t >= tap + 0.2 && !passed;
        gates(y, a, b, { mark: passed ? 0 : -1, peek: shown ? [applyGate(10, a), applyGate(10, b)] : null });
        const x = lerp(W / 2, leftX, (t - 3.4) / 1.2);
        team(x, passed ? applyGate(10, a) : 10, t);
        if (passed) floatText('+' + num(12), x, TEAM_Y - 70, '#8dffa8', (y - TEAM_Y) / 80);
        button(ICONS.peek, t >= tap && t < tap + 0.25, t >= tap);
        finger(t, tap);
      },
    },
    // Double damage: monsters coming at the team, too tough for it; tap; the team burns and they fall fast.
    double: {
      T: 6.5,
      draw(t) {
        const tap = 1.5;
        const end = tap + 3.6;
        const on = t >= tap && t < end;
        road(t * 60);
        team(W / 2, 30, t, on ? `rgba(255, 140, 40, ${0.35 + 0.15 * Math.sin(t * 14)})` : null, on);
        for (const [i, [dx, delay]] of [
          [-30, 0],
          [30, 0.5],
          [0, 0.25],
        ].entries()) {
          const x = W / 2 + dx;
          const y = -30 + 45 * (t - delay);
          // Their health: worn down slowly at first, twice as fast (and more) once the damage is doubled.
          const from = delay + 0.5;
          const hp = 30 - Math.max(0, Math.min(t, tap) - from) * 5 - Math.max(0, Math.min(t, end) - Math.max(tap, from)) * 14 - Math.max(0, t - Math.max(end, from)) * 5;
          if (hp > 0) {
            const size = 50;
            ctx.drawImage(art.blob[i % art.blob.length][Math.floor(t * 6 + i) % 2], x - size / 2, y - size * 0.55, size, size);
            tag(num(Math.ceil(hp)), x, y - size * 0.55, 12, 'rgba(214, 58, 58, 0.92)');
          } else sparkles(x, y, -hp / 8);
        }
        if (on) {
          ctx.fillStyle = 'rgba(255, 90, 20, 0.12)';
          ctx.fillRect(0, 0, W, H);
          tag('×' + num(2), W / 2 + 44, TEAM_Y - 66, 14, 'rgba(230, 80, 20, 0.95)');
        }
        floatText('×' + num(2), W / 2, TEAM_Y - 96, '#ffb347', (t - tap) / 1.2);
        button(ICONS.double, t >= tap && t < tap + 0.25, t >= tap);
        finger(t, tap);
      },
    },
  };

  const show = SHOWS[id] || SHOWS.slow;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!t0) t0 = now;
    const t = ((now - t0) / 1000) % show.T;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    show.draw(t);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
