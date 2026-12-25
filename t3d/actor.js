import { Person, outfit, MOODS, un, clamp, lerp, sm, inkU } from './people3d.js';
import { BODY, CL } from './data.js';
export { MOODS, clamp, lerp, sm, inkU };
const SET = { WINTER: true, DAY: 0 };
const SWAP = [0, 2, 1, 3, 5, 4, 6, 8, 7, 9, 11, 10, 12, 14, 13, 15, 17, 16, 19, 18, 21, 20];
const damp = (v, to, tc, dt) => (tc <= 0 ? to : v + (to - v) * (1 - Math.exp(-dt / tc)));
const wrap = (x) => x - Math.floor(x);
const mulq = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const about = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
export const GEAR = { dress: null, hands: null };
export const CLIPS = {};
function fingers({ hands: H, t, mir }) {
  let i = 0; while (i < H.length - 1 && t >= H[i + 1][0]) i++; const a = H[i], b = H[Math.min(i + 1, H.length - 1)], u = b === a ? 0 : clamp((t - a[0]) / Math.max(1e-3, b[0] - a[0]), 0, 1);
  const four = (v) => (Array.isArray(v) ? v : [v, v, v, v]), mix = (x, y) => { const f = four(x).map((v, k) => lerp(v, four(y)[k], u)); return [f, Array.isArray(x) || Array.isArray(y) ? 0.8 : (f[0] + f[3]) / 2]; };
  const l = mix(a[1], b[1]), r = mix(a[2], b[2]); return mir ? [r, l] : [l, r];
}
export const STEPS = { karate: 1.18 };
export class Actor {
  constructor(who) {
    this.p = new Person(who, BODY, { rot: CL.move.run.rot, root: CL.move.run.root, n: CL.move.run.n, fps: 60 });
    this.q = new Float64Array(88); this.t = [0, 0.9, 0]; this.sq = new Float64Array(88); this.st = [0, 0, 0];
    this.p.take = { n: 1, fps: 60 }; this.p.rot = new Int16Array(88); this.p.root = new Float32Array(3);
    this.group = this.p.group; this.mood = MOODS.calm.slice(); this.tone = { red: 0, fear: 0, blush: 0, eyeRed: 0 }; this.blinkT = 2;
    this.group.rotation.order = 'YXZ';
  }
  become(who, B, dress) {
    if (this.p.name === who) return; const G = this.group, keep = this.bodies || (this.bodies = new Map()), old = this.p; if (!keep.has(old.name)) keep.set(old.name, { p: old, own: [...G.children], dress: null });
    for (const m of keep.get(old.name).own) G.remove(m); if (this.gear) this.gear.remove(); this.gear = null;
    if (!keep.has(who)) { const p = new Person(who, B, { rot: MV.moves.run.rot, root: MV.moves.run.root, n: MV.moves.run.n, fps: 60 }); p.take = { n: 1, fps: 60 }; p.rot = new Int16Array(88); p.root = new Float32Array(3); const own = [...p.group.children]; p.group = G; keep.set(who, { p, own }); }
    const k = keep.get(who); this.p = k.p; G.add(...k.own); this.raw = null; this.prev = null; this.hk = 0; if (dress) this.gear = dress(this, who);
  }
  read(k, x, mir, whole) {
    const c = CLIPS[k], n = c.n, R = c.R, P = c.P, o = this.sq; let a, b;
    if (whole) { x = wrap(x / n) * n; a = Math.floor(x) % n; b = (a + 1) % n; } else { x = clamp(x, 0, n - 1); a = Math.floor(x); b = Math.min(a + 1, n - 1); }
    const u = x - Math.floor(x);
    for (let j = 0; j < 22; j++) {
      const s = mir ? SWAP[j] : j, i = (a * 22 + s) * 4, k2 = (b * 22 + s) * 4, d = j * 4; let g = 0; for (let c1 = 0; c1 < 4; c1++) g += R[i + c1] * R[k2 + c1]; const f = g < 0 ? -u : u; let l = 0;
      for (let c1 = 0; c1 < 4; c1++) { const v = (R[i + c1] * (1 - u) + R[k2 + c1] * f) * (mir && (c1 === 1 || c1 === 2) ? -1 : 1); o[d + c1] = v; l += v * v; } l = Math.sqrt(l) || 1; for (let c1 = 0; c1 < 4; c1++) o[d + c1] /= l;
    }
    for (let c1 = 0; c1 < 3; c1++) this.st[c1] = (P[a * 3 + c1] * (1 - u) + P[b * 3 + c1] * u) * (mir && c1 === 0 ? -1 : 1);
  }
  over(w) {
    if (w <= 0) return; const q = this.q, s = this.sq; if (w >= 1) { q.set(s); this.t = this.st.slice(); return; }
    for (let j = 0; j < 88; j += 4) { let g = 0; for (let c = 0; c < 4; c++) g += q[j + c] * s[j + c]; let f = g < 0 ? -w : w; if (Math.abs(g) < 0.4 && this.prev) { const P = this.prev; let a1 = 0, b1 = 0; for (let c = 0; c < 4; c++) { a1 += (q[j + c] * (1 - w) + s[j + c] * w) * P[j + c]; b1 += (q[j + c] * (1 - w) - s[j + c] * w) * P[j + c]; } f = Math.abs(a1) >= Math.abs(b1) ? w : -w; }    
      let l = 0; for (let c = 0; c < 4; c++) { q[j + c] = q[j + c] * (1 - w) + s[j + c] * f; l += q[j + c] ** 2; } l = Math.sqrt(l) || 1; for (let c = 0; c < 4; c++) q[j + c] /= l; }
    for (let c = 0; c < 3; c++) this.t[c] = lerp(this.t[c], this.st[c], w);
  }
  play(k, x, w = 1, mir = false, whole = false) { if (w > 0.002) { this.read(k, x, mir, whole); this.over(w); } if (w > 0.5 && CLIPS[k]) this.now = { k: k.slice(k.indexOf('/') + 1), t: x / CLIPS[k].fps, mir, hands: CLIPS[k].hands }; }
  legs(k, x, w = 1) { if (w <= 0.002) return; const up = this.q.slice(); this.read(k, x, false, true); this.over(w); for (const j of [3, 6, 9, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]) for (let c = 0; c < 4; c++) this.q[j * 4 + c] = up[j * 4 + c]; }
  turn(j, x, y, z, a) { if (!a) return; const d = j * 4, r = mulq(about(x, y, z, a), [this.q[d], this.q[d + 1], this.q[d + 2], this.q[d + 3]]); for (let c = 0; c < 4; c++) this.q[d + c] = r[c]; }
  wrists() {
    for (let h = 0; h < 2; h++) {
      const o = (20 + h) * 4, q = this.q, [f, d] = this.p.bend(h, [q[o], q[o + 1], q[o + 2], q[o + 3]]), r = Math.hypot(f / (f > 0 ? 72 : 64), d / (d > 0 ? 18 : 31)); if (r <= 1) continue;
      const g = h ? 1 : -1, l = Math.hypot(q[o], q[o + 3]) || 1e-9, tx = q[o] / l, tw = q[o + 3] / l, a = Math.hypot(f, d) / r * Math.PI / 360, k = Math.sin(a) / Math.hypot(f, d), y = g * d * k, z = g * f * k, w = Math.cos(a); q[o] = tx * w; q[o + 3] = tw * w; q[o + 1] = tw * y - tx * z; q[o + 2] = tw * z + tx * y;
    }
  }
  show(dt, T) {
    this.p.dye(SET.WINTER ? this.wears !== undefined ? this.wears : outfit(this.p.name, SET.DAY) : null);
    const raw = Float64Array.from(this.q); if (this.raw && dt > 0) { let m = 1; for (let j = 0; j < 88; j += 4) { let g = 0; for (let c = 0; c < 4; c++) g += raw[j + c] * this.raw[j + c]; m = Math.min(m, Math.abs(g)); } if (m < Math.cos((38 * Math.max(1, dt * 60) * Math.PI) / 360) && this.prev) { this.hold = [Float64Array.from(this.prev), this.lt.slice()]; this.hk = 1; } }
    this.raw = raw; if (this.hk > 0) { this.sq.set(this.hold[0]); this.st = this.hold[1].slice(); this.over(sm(this.hk) * 0.98); this.hk -= dt / 0.11; }
    this.prev = Float64Array.from(this.q); this.lt = this.t.slice();
    this.wrists();
    const p = this.p, F = p.face; p.live = this.live; this.live = null; for (let i = 0; i < 88; i++) p.rot[i] = Math.round(this.q[i] * 32767); for (let c = 0; c < 3; c++) p.root[c] = this.t[c];
    this.blinkT -= dt; if (this.blinkT < -0.14) this.blinkT = 1.6 + 2.6 * Math.abs(Math.sin(T * 7.7)); F.blink = this.blinkT < 0 ? Math.sin((-this.blinkT / 0.14) * Math.PI) : 0; if (this.noBlink) F.blink = 0;
    F.m = this.mood; F.red = this.tone.red; F.fear = this.tone.fear; F.blush = this.tone.blush; F.eyeRed = this.tone.eyeRed; p.u.uTime.value = T; const nw = this.now, hd = nw && ((this.gear && GEAR.hands && GEAR.hands(p.name, nw.k, nw.t, nw.mir)) || (nw.hands && fingers(nw))), oc = p.curl; if (hd) p.curl = [hd[0] || oc[0], hd[1] || oc[1]]; p.pose(0); p.curl = oc; if (this.neck) this.neck.put(0); if (this.gear) this.gear.frame(dt, this.wind || 0); this.now = null;
  }
  liftFeet() { const G = this.group, c = Math.cos(G.rotation.z), s = Math.sin(G.rotation.z), P = this.p.W.p; let y = 0; for (const [j, r] of [[7, 0.03], [8, 0.03], [10, 0.018], [11, 0.018]]) y = Math.min(y, P[j][0] * s + P[j][1] * c - r); G.position.y += Math.max(0, -y); }
  feel(mood, dt, tone = {}, tc = 0.06) { const m = MOODS[mood]; for (let i = 0; i < m.length; i++) this.mood[i] = damp(this.mood[i], m[i], tc, dt); for (const k in this.tone) this.tone[k] = damp(this.tone[k], tone[k] || 0, 0.25, dt); }
  lowFoot() { const W = this.p.W; let y = 9; for (const j of [7, 8, 10, 11]) y = Math.min(y, W.p[j][1]); return y; }
  fists(l, r) { const c = this.p.curl; c[0][0] = c[0][1] = l; c[1][0] = c[1][1] = r; }
}
for (const g in CL) for (const [k, m] of Object.entries(CL[g])) CLIPS[g + '.' + k] = { ...m, R: un(m.rot, Int16Array), P: un(m.root, Float32Array), secs: (m.n - 1) / m.fps };
