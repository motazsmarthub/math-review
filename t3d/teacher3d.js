/* THE 3D TEACHER (25 Dec 2026): Motaz's maths teacher from his 3D runner game, drawn inside the review programs.
   The brain (kit.js) and the engine (actor.js) stay as they are. They say WHERE he is and WHAT he does (sits, walks, points,
   talks, laughs); this file turns that into the 3D body: it picks and mixes the game's own recorded movements, and bends an arm
   or the legs itself when the brain asks for an exact place (pointing, sitting on an edge, hanging, landing).
   Loaded by actor.js only when he is chosen; if WebGL or the file is missing, the flat teacher is drawn instead.
   Units here: metres (he is about 1.8 m). S = page pixels in one metre. His left hand is on +x (the right of the screen when he faces us). */
import * as THREE from './three.js';
import { Actor, CLIPS, MOODS, inkU, clamp, lerp, sm } from './actor.js';
import { alive } from './people3d.js';

/* faces that the game did not need */
MOODS.happy = [35, -21, 3, .022, .022, .002, .120, .16, .98, .45, .12, .31];
MOODS.proud = [30, -14, 5, .034, .034, .006, .190, .85, 1, .8, .1, .32];
MOODS.focus = [28, -28, -5, -.014, -.002, .002, .080, 0, .18, 0, 0, .29];
MOODS.yawn = [4, -8, 4, .03, .02, .01, .07, .95, -.1, 0, 0, .30];
const FACE = { rest: 'kind', kind: 'kind', happy: 'happy', proud: 'proud', cheer: 'proud', focus: 'focus', stern: 'frown', effort: 'effort', think: 'curious', what: 'curious', yawn: 'yawn', surprised: 'realise' };
/* fingers: [index, middle, little, ring] bent 0..1, and the thumb */
const HAND = { relax: [.34, .4], open: [.04, .08], fist: [.97, .9], point: [[0, .95, .97, .97], .75], thumb: [.97, 0], pinch: [[.45, .8, .9, .9], .6] };
/* his own recorded movements for a moment of the program: [clip, from, to, seconds of easing in and out, face] */
const ACTS = { party: ['other.yes', 14, 90, .1, 'proud', 24, 38, 1500], bravo: ['lesson.bravo', 0, 50, .3, 'laugh'], yours: ['lesson.yours', 10, 60, .3, 'kind'], hello: ['greet.hello', 44, 118, .25, 'happy'], heart: ['greet.hello', 215, 285, .3, 'happy'], think: ['other.folded', 0, 90, .4, 'curious'], tut: ['other.tut', 0, 58, .3, 'kind'],
  cross: ['other.folded', 0, 118, .45, 'kind'], };
const WAITING = ['cross', 'yours', 'heart'];   /* small things he does by himself while the pupil works */

const PAR = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 12, 13, 14, 16, 17, 18, 19], RAD = Math.PI / 180;
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const qc = (q) => [-q[0], -q[1], -q[2], q[3]], qx = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], qz = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nl = (a, b, t) => { const f = dot(a, b) + a[3] * b[3] < 0 ? -t : t, r = a.map((v, i) => v * (1 - t) + b[i] * f), l = Math.hypot(...r) || 1; return r.map((v) => v / l); };
const ofAxes = (x, y, z) => { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)), q = new THREE.Quaternion().setFromRotationMatrix(m); return [q.x, q.y, q.z, q.w]; };
const damp = (v, to, tc, dt) => v + (to - v) * (1 - Math.exp(-dt / tc));

/* the picture: a box around the point he stands or sits on */
const BOX = { w: 2.3, up: 2.15, down: .95 }, FAR = 9;
let R = null, scene, cam, A, small = 0;
const T3D = { ready: false, dead: false, ms: 0, frames: 0, slow: 0, act: null };

function build() {
  const force = /[?&]t3d=1(&|$)/.test(location.search);
  R = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !force });   /* a computer that would draw 3D without its graphics chip keeps the flat teacher */
  scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xfffaf2, 0xb39a7c, 2.0));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.35), back = new THREE.DirectionalLight(0xeaf3ff, .7); sun.position.set(1.4, 2.6, 3.2); back.position.set(-1.5, 2.4, -1.2); scene.add(sun, back);
  const h = BOX.up + BOX.down; cam = new THREE.PerspectiveCamera(2 * Math.atan(h / 2 / FAR) / RAD, BOX.w / h, 1, 30); cam.position.set(0, (BOX.up - BOX.down) / 2, FAR);
  A = new Actor('main'); scene.add(A.group);
  R.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); T3D.ready = false; T3D.dead = true; });
}

/* where every joint is for the pose in A.q (body space) */
function joints() { const r = A.p.rest, q = [], p = []; for (let j = 0; j < 22; j++) { const l = [A.q[j * 4], A.q[j * 4 + 1], A.q[j * 4 + 2], A.q[j * 4 + 3]], P = PAR[j]; if (P < 0) { q.push(l); p.push(A.t.slice()); } else { q.push(qm(q[P], l)); p.push(add(p[P], qv(q[P], r[j]))); } } return { p, q }; }
const setQ = (j, v, w) => { const o = j * 4, r = w >= 1 ? v : nl([A.q[o], A.q[o + 1], A.q[o + 2], A.q[o + 3]], v, w); for (let c = 0; c < 4; c++) A.q[o + c] = r[c]; };
/* the hand of side h (0 = his left) goes to `rel` metres from his shoulder; `pole` = where the elbow looks */
function reach(J, h, rel, pole, w) {
  const sg = h ? -1 : 1, r = A.p.rest, l1 = len(r[18 + h]), l2 = len(r[20 + h]), d = clamp(len(rel), .12, (l1 + l2) * .985), u = unit(rel);
  let side = sub(pole, mul(u, dot(pole, u))); side = len(side) < .02 ? [0, 0, -1] : unit(side);
  const x = (l1 * l1 + d * d - l2 * l2) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E = add(mul(u, x), mul(side, y)), up = unit(E), lo = unit(sub(mul(u, d), E)), n = unit(cross(up, mul(side, -1)));   /* n: the elbow's hinge */
  const frame = (dir) => { const X = mul(dir, sg), Y = mul(n, -sg); return ofAxes(X, Y, cross(X, Y)); }, Q1 = frame(up), Q2 = frame(lo);
  setQ(16 + h, qm(qc(J.q[13 + h]), Q1), w); setQ(18 + h, qm(qc(Q1), Q2), w); setQ(20 + h, [0, 0, 0, 1], w * .8);
}
/* legs by angles in degrees: thigh forward, knee bent, foot down, opened to the side */
const leg = (h, t, k, f, out, w) => { setQ(1 + h, qm(qz((h ? -1 : 1) * out * RAD), qx(-t * RAD)), w); setQ(4 + h, qx(k * RAD), w); setQ(7 + h, qx(f * RAD), w); };

const st = { th: 0, wk: 0, wu: 0, wdir: 1, air: 0, hang: 0, sit: 0, sat: 0, satT: 0, crouch: 0, px: 0, py: 0, vx: 0, vy: 0, arm: [0, 0], rel: [[.1, -.45, .1], [-.1, -.45, .1]], cur: [[.34, .34, .34, .34, .4], [.34, .34, .34, .34, .4]], lx: 0, ly: 0, act: 0, last: 0, t: 0, eye: 0, fresh: true, next: 9000, land: 0, landT: -9, fall: 0, wasA: 0 };

T3D.play = (name, clock) => { if (ACTS[name]) T3D.act = { name, t: clock }; };
T3D.stop = () => { if (T3D.act) T3D.act.end = 1; };

/* a = the engine's actor, o = {clock, hold, clip, W}. Puts him on the page and returns the places of his hands in the engine's units */
T3D.draw = (a, o) => {
  const K = a.K, S = 300 * K / 1.8, now = performance.now(), c = R.domElement;
  const sit = a.sitT !== undefined ? a.sitT : a.sitting ? 1 : 0, arms = a.pose.arms || {}, hg = a.clipOn && arms.R && arms.L && arms.R.hand === 'fist' && arms.L.hand === 'fist' && Math.abs(arms.R.e || 0) > 120 && Math.abs(arms.L.e || 0) > 120 ? 1 : 0;
  /* the brain keeps his feet 65 units under the edge he sits on; when he hangs, the edge comes under his chin */
  const seat = 65 * K * sit; let y0 = a.y - seat; if (st.hang > 0 && o.clip) y0 += (o.clip.y + o.clip.h + 1.36 * S - y0) * sm(st.hang);
  const w = BOX.w * S, h = (BOX.up + BOX.down) * S, left = a.x - w / 2 + o.ox, top = y0 - BOX.up * S + o.oy;
  c.style.display = ''; c.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)` + (a.rot ? ` rotate(${a.rot.toFixed(2)}deg)` : ''); if (a.rot) c.style.transformOrigin = `${(w / 2 + a.piv[0] * K).toFixed(1)}px ${(BOX.up * S + a.piv[1] * K).toFixed(1)}px`;
  const cp = o.clip ? `inset(${Math.max(0, o.clip.y + o.oy - top).toFixed(1)}px ${Math.max(0, left + w - o.clip.x - o.clip.w - o.ox).toFixed(1)}px ${Math.max(0, top + h - o.clip.y - o.oy - o.clip.h).toFixed(1)}px ${Math.max(0, o.clip.x + o.ox - left).toFixed(1)}px)` : ''; if (c._cp !== cp) { c._cp = cp; c.style.clipPath = cp; }
  /* 30 pictures a second are enough at this size; a weak phone gets fewer, and nothing is drawn while he is off the screen */
  const gap = clamp(T3D.ms * 2.2, 31, 66); if (now - st.last < gap - 4) return st.hands; const sx = left - o.ox - scrollX, sy = top - o.oy - scrollY; if (!st.fresh && (sy > innerHeight || sy + h < 0 || sx > innerWidth || sx + w < 0)) { st.t = o.clock; st.px = a.x; st.py = a.y; return st.hands; }
  st.last = now; const dt = clamp((o.clock - st.t) / 1000, 0, .1), T = o.clock / 1000; st.t = o.clock;

  /* --- what the brain did since the last picture --- */
  const dx = (a.x - st.px) / S, dy = (a.y - st.py) / S, jump = Math.abs(dx) > .9 || Math.abs(dy) > .9 || st.fresh; st.px = a.x; st.py = a.y; if (dt > 0) { st.vx = damp(st.vx, jump ? 0 : dx / dt, .06, dt); st.vy = damp(st.vy, jump ? 0 : dy / dt, .06, dt); }
  if (st.fresh) { st.th = a.view === 'front' ? 0 : 1.1 * a.dir; st.sit = sit; }
  const ride = !!a.rope || a.chute > 0 || o.carpet, still = sit > 0 || ride || hg > 0, go = !still && Math.abs(st.vx) > .06 && Math.abs(st.vy) < .7 ? 1 : 0; if (go) st.wdir = Math.sign(st.vx) || st.wdir;
  st.wk = damp(st.wk, go, go ? .09 : .13, dt); if (!go && st.wk < .01) st.wk = 0; if (!jump) st.wu += Math.abs(dx) / 1.12;
  const fly = !still && Math.abs(st.vy) > .5 ? 1 : 0; if (st.wasA && !fly && st.fall > .9) { st.land = clamp(st.fall / 3.4, .35, 1); st.landT = T; } if (fly) st.fall = Math.max(0, st.vy); st.wasA = fly; st.air = damp(st.air, fly, fly ? .06 : .1, dt); if (!fly && st.air < .01) st.air = 0;
  st.hang = damp(st.hang, hg, .1, dt); if (Math.abs(hg - st.hang) < .01) st.hang = hg; if (sit >= 1 && st.sat < 1) st.satT = T; st.sat = sit;
  const front = a.view === 'front', act = T3D.act, AC = act && ACTS[act.name];

  const quiet = (m) => !m || !m.prop && (!m.hand || m.hand === 'relax' || m.hand === 'open') && Math.abs(m.a || 0) < 50;
  /* --- the movement under everything --- */
  const loop = (T * 20) % 120; A.play('lesson.rest', loop);
  if (st.wk > 0) A.play('walk.walk', (st.wu % 1) * (CLIPS['walk.walk'].n - 1), sm(st.wk), false, true);
  if (sit > 0) { const s = sm(sit); A.play('other.sit', (T * 24) % 180, s); for (const h of [0, 1]) { const sw = T - st.satT < 2.2 && sit >= 1 ? 13 * Math.exp(-(T - st.satT) / .6) * Math.sin((T - st.satT) * 7 - h) : 3 * Math.sin(T * 1.3 - h * 1.1); leg(h, 80 - h * 2, 78 - sw, 6, 7, s); } setQ(0, [0, 0, 0, 1], s * .85); }
  else if (!front && a.pose.legs && a.pose.legs.near && !go) {   /* crouching, tucking and falling: the brain's own leg angles */
    const L = a.pose.legs, m = Math.max(L.near.t, L.near.k * .6, L.far.k * .6), k = clamp((m - 5) / 14, 0, 1); if (k > 0) { const near = a.dir > 0 ? 1 : 0; leg(near, Math.min(L.near.t, 62), Math.min(L.near.k, 92), L.near.f, 3, k); leg(1 - near, Math.min(L.far.t, 50), Math.min(L.far.k, 80), L.far.f, 3, k); } }
  if (T - st.landT < .8 && !sit) { const k = st.land * Math.exp(-(T - st.landT) / .2); leg(0, 34, 58, -24, 5, k); leg(1, 34, 58, -24, 5, k); A.turn(3, 1, 0, 0, .28 * k); }
  /* a moment of his own (the party, «your turn»…): over the whole body when he stands, over the upper body when he sits */
  let mood = FACE[a.m1] || 'kind';
  if (!act && (front || sit > 0) && !go && !hg && !ride && !a.move && Object.values(arms).every(quiet)) { if (o.clock > st.next && !(o.clock < (a.talkUntil || 0))) { st.next = o.clock + 11000 + Math.random() * 9000; T3D.play(WAITING[Math.floor(Math.random() * WAITING.length)], o.clock); T3D.act.idle = 1; } }
  else if (!act || !act.idle) st.next = Math.max(st.next || 0, o.clock + 5000); else if (go || hg || a.talkUntil > o.clock || !Object.values(arms).every(quiet)) act.end = 1;
  if (AC) { const f = CLIPS[AC[0]].fps, ms = o.clock - act.t, k0 = (AC[5] - AC[1]) / f * 500, half = AC[5] ? (AC[6] - AC[5]) / f * 1000 : 1, wave = (ms - k0) / half,   /* the joy: his arms go up at double speed, stay up and pump, then come down */
      x = !AC[5] ? AC[1] + ms / 1000 * f : ms < k0 ? AC[1] + ms / 1000 * f * 2 : ms < AC[7] ? AC[5] + (AC[6] - AC[5]) * (1 - Math.abs(1 - wave % 2)) : AC[6] + (ms - AC[7]) / 1000 * f * 1.6, left2 = (AC[2] - x) / f; st.act = damp(st.act, act.end || left2 < AC[3] || go || hg ? 0 : 1, AC[3] / 2.2, dt);
    if (st.act > .01) { const keep = sit > 0 || act.name === 'party' ? Array.from(A.q.slice(0, 48)) : null, t0 = A.t.slice(); A.play(AC[0], clamp(x, AC[1], AC[2]), sm(st.act)); if (keep) { for (const j of [0, 1, 2, 4, 5, 7, 8, 10, 11]) for (let i = 0; i < 4; i++) A.q[j * 4 + i] = keep[j * 4 + i]; A.t = t0; } if (st.act > .4) mood = AC[4]; }
    if (st.act <= .01 && (act.end || left2 < AC[3])) { T3D.act = null; st.act = 0; } }

  /* --- which way he looks and leans --- */
  const p = a.pose, E = a.E || {}, lx = clamp((p.lx || 0) + (E.lx || 0), -1, 1), ly = clamp((p.ly || 0) + (E.ly || 0), -1, 1); st.lx = damp(st.lx, lx, .12, dt); st.ly = damp(st.ly, ly, .12, dt);
  const turned = sm(sit) * .52 * (a.x - scrollX < innerWidth / 2 ? 1 : -1), face = sit > 0 && !front ? .92 : 1.12, to = front ? lerp(clamp(st.lx, -1, 1) * .34, 1.2 * st.wdir, sm(st.wk)) + turned : face * a.dir, glad = AC && !act.end ? sm(st.act) : 0;   /* sitting, he is half turned to the page: straight on, his legs would look as if he stands */ st.th = damp(st.th, to * (1 - glad * .75), .11, dt);
  if (p.lean) A.turn(3, 1, 0, 0, clamp(p.lean, -18, 18) * RAD * (front ? 0 : 1)); if (front && p.tilt) A.turn(9, 0, 0, 1, -clamp(p.tilt, -12, 12) * RAD);
  A.turn(12, 0, 1, 0, st.lx * .16 * (front ? 1 : a.dir)); A.turn(15, 0, 1, 0, st.lx * .3 * (front ? 1 : a.dir)); A.turn(15, 1, 0, 0, st.ly * .22 + clamp(p.nod || 0, -14, 14) * RAD);

  /* --- the arms the brain asks for (its angles: a = upper arm from hanging, e = elbow) become a place for the hand --- */
  const J = joints(), want = [null, null], easy = (m) => !m.prop && (!m.hand || m.hand === 'relax' || m.hand === 'open');
  if (!a.move && !hg && !(AC && st.act > .3)) {
    if (front) for (const sd of ['L', 'R']) { const m = arms[sd]; if (!m) continue; const aa = Math.abs(m.a || 0), ee = Math.abs(m.e || 0); if (easy(m) && ((aa < 14 && ee < 14) || (sit > 0 && aa < 24 && ee < 64))) continue;
      let X; const a1 = (m.a || 0) * RAD, a2 = ((m.a || 0) + (m.e || 0)) * RAD, l1 = .26 * (m.l1 || 1), l2 = .25 * (m.l2 || 1); X = -(Math.sin(a1) * l1 + Math.sin(a2) * l2); const Y = -(Math.cos(a1) * l1 + Math.cos(a2) * l2); if (Y > .2 && !ride) { X = (sd === 'L' ? 1 : -1) * Math.max(Math.abs(X), .23) + (m.hand === 'open' ? .06 * Math.sin(T * 12) : 0); }   /* a raised hand stays clear of his head, and an open one waves */ want[sd === 'L' ? 0 : 1] = { rel: [X, Y, .10 + Math.max(0, .1 - Math.abs(X)) * .9], hand: m.hand }; }
    else for (const nm of ['near', 'far']) { const m = arms[nm]; if (!m) continue; const aa = Math.abs(m.a || 0), ee = Math.abs(m.e || 0); if (easy(m) && ((aa < 14 && ee < 26) || (sit > 0 && aa < 50 && ee < 40))) continue;
      const h = (nm === 'near') === (a.dir > 0) ? 1 : 0, a1 = (m.a || 0) * RAD, a2 = ((m.a || 0) + (m.e || 0)) * RAD; want[h] = { rel: [h ? -.06 : .06, -(.26 * Math.cos(a1) + .25 * Math.cos(a2)), .02 + .26 * Math.sin(a1) + .25 * Math.sin(a2)], hand: m.hand }; }
  }
  if (AC && act.name === 'party' && !act.end && o.clock - act.t < 1500) for (const h of [0, 1]) want[h] = { rel: [h ? -.17 : .17, .43 + .05 * Math.sin((o.clock - act.t) / 70), .1], hand: 'open' };   /* both hands up, pumping: nobody can miss it */
  if (hg) for (const h of [0, 1]) want[h] = { rel: [h ? -.1 : .1, .16, .22], hand: 'fist' };
  for (const h of [0, 1]) { const m = want[h]; st.arm[h] = damp(st.arm[h], m ? 1 : 0, m ? .07 : .12, dt); if (!m && st.arm[h] < .01) st.arm[h] = 0; if (m) for (let i = 0; i < 3; i++) st.rel[h][i] = st.arm[h] < .1 ? m.rel[i] : damp(st.rel[h][i], m.rel[i], .035, dt);
    /* the brain thinks on the flat page: a front arm keeps its direction on the page however he is turned */
    if (st.arm[h] > 0) { let v = st.rel[h]; if (front && Math.abs(st.th) > .01) { const cs = Math.cos(-st.th), sn = Math.sin(-st.th); v = [v[0] * cs + v[2] * sn, v[1], -v[0] * sn + v[2] * cs]; } reach(J, h, v, [h ? -.45 : .45, -1, -.5], sm(st.arm[h])); }
    const g = HAND[m && m.hand] || HAND[AC && act.name === 'bravo' && h === 0 && st.act > .3 ? 'thumb' : AC && act.name === 'party' ? 'fist' : 'relax'], f = Array.isArray(g[0]) ? g[0] : [g[0], g[0], g[0], g[0]], cu = st.cur[h]; for (let i = 0; i < 4; i++) cu[i] = damp(cu[i], f[i], .06, dt); cu[4] = damp(cu[4], g[1], .06, dt); A.p.curl[h] = [cu.slice(0, 4), cu[4]]; }

  /* --- his face: he looks at the pupil unless he looks at something, and his mouth moves while he talks --- */
  const talk = o.clock < (a.talkUntil || 0), open = talk && Math.sin(T * 27) + Math.sin(T * 17.3) > -.1; A.feel(open ? 'laugh' : mood, dt, {}, talk ? .045 : .1); A.live = alive(T, 3, .6, sit > 0 ? .35 : .6);
  const busy = Math.abs(st.lx) > .25 || Math.abs(st.ly) > .3 || st.wk > .4 || !front; st.eye = damp(st.eye, busy ? 0 : 1, .1, dt); const F = A.p.face; F.gaze = st.eye > .5 ? [Math.sin(-st.th) * FAR, 1.5, Math.cos(st.th) * FAR] : null; F.look = st.eye > .5 ? [0, 0] : [st.lx * .3 * (front ? 1 : a.dir), -st.ly * .26];
  if (a.blink > .5) A.blinkT = Math.min(A.blinkT, 0);

  /* --- stand him on the line, or seat him on it --- */
  A.t[0] = 0; A.t[2] = 0; A.group.rotation.set(0, st.th, 0); A.group.position.set(0, 0, 0); if (jump) A.prev = A.raw = null; A.show(dt || .001, T);
  const W = A.p.W, up = Math.max(0, -(p.dy || 0)) * K / S, foot = A.lowFoot() - .03; A.group.position.y = lerp(-foot, .115 - W.p[0][1], sm(sit)) * (1 - st.hang) + up * (1 - sit) - st.hang * 0;
  if (st.hang > 0) A.group.position.y += -foot * st.hang;

  /* --- the picture --- */
  const dpr = Math.min(2, window.devicePixelRatio || 1), pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr); if (c.width !== pw || c.height !== ph) { R.setPixelRatio(1); R.setSize(pw, ph, false); c.style.width = w.toFixed(1) + 'px'; c.style.height = h.toFixed(1) + 'px'; }
  const lo = S * dpr < 95 ? 1 : 0; if (lo !== small) { small = lo; if (lo) { A.p.makeFar(.022); A.p.far(true); } else A.p.far(false); }   /* a small picture does not need every triangle */
  inkU.uPix.value = 2 * Math.tan(cam.fov * RAD / 2) / ph; R.render(scene, cam);
  const cs = Math.cos(st.th), sn = Math.sin(st.th), at = (j) => { const q = W.p[j]; return [(q[0] * cs + q[2] * sn) * S / K, -(q[1] + A.group.position.y) * S / K + (y0 - a.y) / K]; }; st.hands = { L: at(20), R: at(21) }; st.fresh = false;
  const ms = performance.now() - now; T3D.ms = T3D.ms ? T3D.ms + (ms - T3D.ms) * .1 : ms; T3D.frames++; return st.hands;
};
/* a small picture of his head for the messages he says (made once for each face, on his own canvas between two pictures) */
const heads = {};
T3D.face = (name) => {
  const m = MOODS[FACE[name] || 'kind'], key = FACE[name] || 'kind'; if (heads[key]) return heads[key]; if (!T3D.ready) return '';
  const keep = A.mood, c2 = new THREE.PerspectiveCamera(6, 1, 1, 20); A.play('lesson.rest', 10); A.prev = A.raw = null; A.t = [0, .9, 0]; A.mood = m.slice(); A.p.face.gaze = null; A.p.face.look = [0, 0]; const bt = A.blinkT; A.blinkT = 2; A.group.rotation.set(0, .16, 0); A.group.position.set(0, 0, 0); A.p.far(false); A.live = null; A.show(0, 1); A.group.updateMatrixWorld();
  const y = A.p.headPoint(0, .47, 0)[1]; c2.position.set(0, y, 5.6); inkU.uPix.value = 2 * Math.tan(3 * RAD) / 120; R.setPixelRatio(1); R.setSize(120, 120, false); R.render(scene, c2); heads[key] = R.domElement.toDataURL('image/png');
  A.mood = keep; A.blinkT = bt; A.prev = A.raw = null; if (small) A.p.far(true); st.last = -1e9; return heads[key];
};
T3D.canvas = () => R.domElement; T3D.st = st; T3D.person = () => A;
T3D.fresh = () => { st.fresh = true; };

try { build(); await (R.compileAsync ? R.compileAsync(scene, cam) : 0); T3D.ready = true; } catch (e) { T3D.dead = true; T3D.why = String(e && e.message || e); }
window.T3D = T3D; export default T3D;
