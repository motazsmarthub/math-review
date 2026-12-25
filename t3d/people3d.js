import * as THREE from './three.js';
export const un = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export function track(k, t) {
  if (t <= k[0][0]) return k[0][1]; const n = k.length - 1; if (t >= k[n][0]) return k[n][1];
  let i = 0; while (t > k[i + 1][0]) i++;
  const u = sm((t - k[i][0]) / (k[i + 1][0] - k[i][0])), a = k[i][1], b = k[i + 1][1]; return typeof a === 'number' ? a + (b - a) * u : a.map((v, j) => v + (b[j] - v) * u);
}
const PAR = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 12, 13, 14, 16, 17, 18, 19], NB = 63, FN = ['Index', 'Middle', 'Pinky', 'Ring', 'Thumb'];
const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const qv = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const qc = q => [-q[0], -q[1], -q[2], q[3]], qa = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
function part(q, a, k) { let d = q[0] * a[0] + q[1] * a[1] + q[2] * a[2], w = q[3]; const l = Math.hypot(d, w) || 1; d /= l; w /= l; const tw = [a[0] * d, a[1] * d, a[2] * d, w], sw = qm(q, qc(tw)); if (w < 0) { w = -w; d = -d; } const an = 2 * Math.atan2(d, w) * k; return [sw, qa(a[0], a[1], a[2], an)]; }
export const inkU = { uInk: { value: 1.15 }, uPix: { value: 0.001 } };
let ramp = null;
function toonRamp() { if (ramp) return ramp; const n = 64, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, v = 0.10 + 0.52 * sm((x + 0.30) / 0.42) + 0.38 * sm((x - 0.05) / 0.95); d.fill(Math.round(v * 255), i * 4, i * 4 + 3); d[i * 4 + 3] = 255; } ramp = new THREE.DataTexture(d, n, 1); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; return ramp; }
const WARP = `uniform vec4 uF1; uniform vec4 uF2; uniform vec4 uF3; uniform vec4 uF4; uniform vec2 uSpec;      // uSpec: the glasses' own small slide on the nose (down, out), in metres
vec3 warpD(vec3 p, float hair){ float f = smoothstep(.02, .18, p.z) * (1. - smoothstep(.30, .42, abs(p.x))), k = (1. - smoothstep(uF1.x - .055, uF1.x + .005, p.y)) * (hair > .5 ? 1. : smoothstep(-.26, -.10, p.y)) * f, u = smoothstep(uF1.x - .02, uF1.x + .02, p.y) * (1. - smoothstep(uF1.x + .04, uF1.x + .13, p.y)) * f;
  vec2 a = vec2((abs(p.x) - .23) / .10, (p.y - uF1.x - .02 + uF1.y * .4) / .11), b = vec2((abs(p.x) - .20) / .09, (p.y - uF1.x - .115) / .06); float g = exp(-dot(a, a)) * smoothstep(0., .12, p.z), h = exp(-dot(b, b)) * smoothstep(0., .12, p.z);
  return vec3(sign(p.x) * .8 * uF1.w * g, -uF1.y * k + uF1.z * u + .022 * uF4.x * h, .24 * uF1.y * k + .6 * uF1.w * g + .026 * uF4.x * h); }
vec3 hijD(vec3 p){ float D = uF1.y + uF4.z, up = smoothstep(-.34, -.06, p.y), fx = 1. - smoothstep(mix(.10, .34, up), mix(.30, .66, up), abs(p.x)), fz = smoothstep(-.06, .14, p.z), k = (1. - smoothstep(uF1.x - .055, uF1.x + .03, p.y)) * smoothstep(-1.15, -.10, p.y) * fx * fz, side = smoothstep(.10, .24, abs(p.x)) * (1. - smoothstep(.34, .50, abs(p.x))) * smoothstep(-.22, .02, p.y) * (1. - smoothstep(.40, .62, p.y)) * smoothstep(-.02, .10, p.z);
  vec2 a = vec2((abs(p.x) - .25) / .13, (p.y - uF1.x - .02 + uF1.y * .4) / .16); float g = exp(-dot(a, a)) * smoothstep(0., .12, p.z);
  return vec3(sign(p.x) * (.9 * uF1.w * g + .040 * uF4.w * side), -D * k, (.44 - .14 * up) * D * k + .7 * uF1.w * g - .030 * uF4.w * side); }
`;
const sst = (a, b, x) => sm((x - a) / (b - a));
export function warp(U, x, y, z) { const [ym, D, L, C] = U.uF1.value.toArray(), S = U.uF4.value.x, f = sst(.02, .18, z) * (1 - sst(.30, .42, Math.abs(x))), k = (1 - sst(ym - .055, ym + .005, y)) * sst(-.26, -.10, y) * f, u = sst(ym - .02, ym + .02, y) * (1 - sst(ym + .04, ym + .13, y)) * f, zf = sst(0, .12, z), g = Math.exp(-(((Math.abs(x) - .23) / .10) ** 2) - ((y - ym - .02 + D * .4) / .11) ** 2) * zf, h = Math.exp(-(((Math.abs(x) - .20) / .09) ** 2) - ((y - ym - .115) / .06) ** 2) * zf; return [x + Math.sign(x) * .8 * C * g, y - D * k + L * u + .022 * S * h, z + .24 * D * k + .6 * C * g + .026 * S * h]; }
const HEADV = WARP + 'attribute float aPart; attribute vec3 aLoc; attribute float aAO; varying float vPart; varying vec3 vLoc; varying float vAO; varying vec3 vWar;\n', WARPV = '\n vec3 wLoc = aLoc; if (aLoc.x > -1.3 && (aPart < 1.5 || (aPart > 3.5 && aPart < 4.5) || (aPart > 6.5 && aPart < 7.5)) && uF4.y > 0.) { vec3 wd = aPart > 6.5 ? hijD(aLoc) : warpD(aLoc, step(3.5, aPart)); wLoc += wd; transformed += wd * uF4.y; } if (aPart > 7.5) { transformed.yz += uSpec; }';
const HEADF = `uniform vec4 uF2; uniform vec4 uF3; uniform float uSick; varying vec3 vWar; varying float vPart; varying vec3 vLoc; varying float vAO; uniform vec4 uTone; uniform vec3 uGL; uniform vec3 uGR; uniform vec4 uEye; uniform vec2 uCheek; uniform float uTime;
vec3 skinTone(vec3 c, vec3 L, float isHand){
  vec2 k = vec2((abs(L.x) - uCheek.x) / .125, (L.y - uCheek.y) / .085); float ch = exp(-dot(k, k)) * step(0., L.z), nz = exp(-pow(L.x / .07, 2.) - pow((L.y - uCheek.y - .03) / .06, 2.)) * step(.2, L.z), er = smoothstep(.36, .40, abs(L.x)) * (1. - smoothstep(.10, .16, abs(L.y - .385)));
  float b = uTone.x * (isHand > .5 ? 0. : clamp(ch * .95 + nz * .5 + er * .85 + .20, 0., 1.)); c = mix(c, vec3(.86, .17, .13), b * .78);
  float r = uTone.y * (isHand > .5 ? .25 : clamp(.70 + .30 * max(ch, max(nz, er)), 0., 1.)); c = mix(c, vec3(.74, .075, .045), r * .74); 
  float f = uTone.z; if (isHand < .5) { float g = smoothstep(.12, .66, L.y) * step(-.1, L.z); vec3 pale = mix(c, vec3(.62, .66, .60), .50); c = mix(c, pale, f); c = mix(c, c * vec3(.30, .36, .62), g * f * .93); }
  if (isHand < .5) c = mix(c, vec3(.36, .60, .16), uSick * .62 * smoothstep(-.12, .30, L.y));      // feeling sick
  return c; }
vec3 eyeball(vec3 L, out float hi){
  vec3 g = L.y > 5. ? uGR : uGL; vec3 p = normalize(vec3(L.x, L.y > 5. ? L.y - 10. : L.y, L.z)); float a = acos(clamp(dot(p, normalize(g)), -1., 1.)); vec3 up = normalize(vec3(0., 1., 0.) - g * g.y), rt = cross(up, g); vec2 q = vec2(dot(p, rt), dot(p, up));
  vec3 c = vec3(.93, .925, .90); c = mix(c, vec3(.92, .60, .54), uTone.w * smoothstep(.45, 1.1, length(p.xy)) * .8); float R = uEye.x, P = uEye.y;
  float iris = 1. - smoothstep(R - .035, R, a); vec3 ic = mix(vec3(.30, .155, .07), vec3(.10, .045, .022), smoothstep(P, R, a)); ic = mix(ic, vec3(.46, .26, .12), smoothstep(.1, -.4, q.y / R) * .55); ic *= 1. - .62 * uEye.z; c = mix(c, ic, iris); c = mix(c, vec3(.02, .015, .015), 1. - smoothstep(P - .03, P, a));
  c *= mix(1., .62, smoothstep(.10, .75, p.y)); hi = (1. - smoothstep(.10, .135, length(q - vec2(-.16, .19)))) + .55 * (1. - smoothstep(.045, .07, length(q - vec2(.15, -.17)))); return c; }
`;
const GOWNP = 'attribute float aDrape; uniform vec3 uLeg[6]; uniform vec3 uGown;\n';
const GOWNV = N => `#include <skinning_vertex>
  if (aDrape > .5 && uGown.z > .5) { float sz = uGown.x, lay = aDrape - 1.; vec3 gq = transformed, gc = ((skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * vec4(0., position.y, uGown.y, 1.)).xyz; vec2 gn = normalize(gq.xz - gc.xz + vec2(1e-5)); vec2 gs = gq.xz; float gw = 1., gl = 0.;
    for (int i = 0; i < 4; i++) { int o = i < 2 ? i * 3 : (i - 2) * 3; vec3 A = uLeg[o], B = uLeg[o + 1], D = uLeg[o + 2]; float dp = A.y - gq.y, r0 = .090, r1 = .080; if (i > 1) { B = D; r1 = .066; } else if (gq.y < B.y) { A = B; B = D; r0 = .080; r1 = .066; }   // 0, 1 = the bent leg; 2, 3 = straight from hip to ankle: cloth hangs across the hollow of the knee, it does not go into it
      float h = max(A.y - B.y, .03), t0 = (A.y - gq.y) / h, t = clamp(t0, 0., 1.); vec2 l = mix(A.xz, B.xz, t), sl = (A.xz - B.xz) / h * smoothstep(-.12, .12, t0) * (1. - smoothstep(.9, 1.15, t0)); float k = clamp(dot(sl, gn), -2.2, 2.2), r = (mix(r0, r1, t) * sqrt(1. + k * k) + .020) * sz + lay;
      float e = dot(l - gq.xz, gn) + r - .10 * sz * (1. - smoothstep(0., .26 * sz * uGown.z, dp)), w = exp(clamp(e * 38., -14., 24.)); gs += w * (l + r * gn); gl += w * k; gw += w; }
    gs /= gw; gl /= gw; gs -= gn * min(0., dot(gs - gq.xz, gn));   // never narrower than the hanging dress itself
    vec2 dl = gs - gq.xz; transformed.xz = gs; transformed.y += min(.09 * sz, dot(dl, dl) / (1.1 * sz));
    ${N ? 'vec3 gN = normalize(normalMatrix * vec3(gn.x, -gl, gn.y)); if (dot(gN, transformedNormal) < 0.) gN = -gN; transformedNormal = normalize(mix(normalize(transformedNormal), gN, .75 * (1. - 1. / gw)));' : ''} ${N === 2 ? 'vNormal = transformedNormal;' : ''} }`;
function gownMat(m, u, N) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, rd) => { was.call(m, s, rd); Object.assign(s.uniforms, u); s.vertexShader = GOWNP + s.vertexShader.replace('#include <skinning_vertex>', GOWNV(N)); }; m.customProgramCacheKey = () => 'gown' + N; return m; }
function skinMat(u) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = HEADV + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPart = aPart; vLoc = aLoc; vAO = aAO;' + WARPV + ' vWar = wLoc;');
    s.fragmentShader = HEADF + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float hi = 0.; int pt = int(vPart + .5);
      if (uF3.w > .5 && (pt == 1 || pt == 4) && vLoc.x > -1.3 && vWar.z > .08) { float v = (vWar.x - uF3.y) / uF2.y, a = 1. - v * v; if (a > 0.) { float md = uF2.x + uF3.x * (v * v - .45) + uF3.z * v, q = pow(a, .55); if (vWar.y < md + uF2.z * q && vWar.y > md - uF2.w * q) discard; } }
      if (pt == 2) diffuseColor.rgb = eyeball(vLoc, hi);
      else if (pt == 1) diffuseColor.rgb = skinTone(diffuseColor.rgb, vLoc, step(vLoc.x, -1.3));
      else if (pt == 3) diffuseColor.rgb = skinTone(diffuseColor.rgb, vec3(.17, .47, .3), 0.) * .97;
      else if (pt == 6) {   // the red and white ghutra: the pattern is woven on the cloth itself, so it turns with it
        vec2 w = vLoc.y > .80 ? vLoc.xz : vec2(atan(vLoc.x, vLoc.z + .05) * .46, vLoc.y); w /= .082; vec2 f = abs(fract(w) - .5), e = fwidth(w) + .02; vec2 l = 1. - smoothstep(vec2(.25) - e, vec2(.25) + e, f); float far = clamp((e.x + e.y) * .7, 0., 1.);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.40, .005, .012), mix(max(l.x, l.y) * (.80 + .20 * l.x * l.y), .60, far)); }
      diffuseColor.rgb *= mix(vec3(.50, .47, .56), vec3(1.), vAO);`)
      .replace('#include <opaque_fragment>', `float rm = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.2); if (pt != 2) outgoingLight += diffuseColor.rgb * vec3(.95, .97, 1.) * rm * .38 * smoothstep(-.35, .5, normal.y); outgoingLight = mix(outgoingLight, vec3(1.), clamp(hi, 0., 1.) * .95); if (pt == 5 || pt == 8) outgoingLight += vec3(.12) * pow(clamp(dot(reflect(-normalize(vViewPosition), normal), normalize(vec3(.2, .9, .35))), 0., 1.), 14.);
      #include <opaque_fragment>`);
  }; return m;
}
function inkMat(u) {
  const m = new THREE.MeshBasicMaterial({ color: 0x1d1412, side: THREE.BackSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, inkU, u); s.vertexShader = WARP + 'attribute float aPart; attribute vec3 aLoc; uniform float uInk; uniform float uPix;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + WARPV).replace('#include <project_vertex>', `#include <project_vertex>
    float kk = (aPart > 1.5 && aPart < 3.5) ? 0. : 1.; mvPosition.xyz += normalize(transformedNormal) * uInk * uPix * kk * max(.3, -mvPosition.z); mvPosition.z -= .007; gl_Position = projectionMatrix * mvPosition;`); }; return m;
}
export const MOODS = {
  calm:     [34, -30,   0,    0,    0,    0,   .085, 0,    .12,  0,  0,   .30],
  kind:     [36, -27,   3,   .012,  .012, -.004, .098, 0,   .60,  0,  .10, .31],
  effort:   [20, -20,  -7,  -.022,  .0, -.004, .095, .10, -.55,  1,  .2,  .28],
  strain:   [ 8,  -9, -10,  -.036, -.012, -.01, .115, .20, -.75, 1,  .3,  .26],
  shock:    [66, -56,   0,   .062,  .078, .05, .062, .95, -.10,  0,  0,   .20],
  pain:     [ 3,  -4, -12,  -.030, -.012, .0,  .115, .34, -.70,  1,  .2,  .28],
  dazed:    [18, -20,   7,   .022,  .010, -.01, .060, .20, -.20, 0,  .35, .34],
  shy:      [27, -20,  12,   .040,  .016, -.016, .070, .03, -.35, 0,  .55, .32],
  awkward:  [31, -15,  12,   .046,  .018, -.014, .105, .16,  .45, 1,  .4,  .30],
  cross:    [21, -20, -13,  -.040, -.012, .012, .075, 0,   -.70, 0,  0,   .26],
  rage:     [33, -26, -19,  -.060, -.016, .040, .125, .46, -.75, 1,  .15, .17],
  roar:     [40, -24, -20,  -.060, -.012, .046, .120, 1.0, -.45, .55, 0,  .16],
  realise:  [58, -46,   5,   .052,  .056, .025, .042, .30, -.20, 0,  0,   .22],
  scared:   [64, -50,  12,   .074,  .046, -.012, .118, .50, -.95, .8, 0,  .155],
  terror:   [68, -54,  12,   .080,  .056, -.004, .110, 1.0, -.60, .45, 0, .15],
  dizzy:    [15, -14,   4,   .010,  .010, 0,   .070, .24, -.25, 0, -.3,  .33],
  curious:  [48, -34,   2,   .030,  .040, .022, .045, .16, 0,    0,  0,   .30],
  laugh:    [28, -20,   2,   .030,  .030, .012, .120, .42,  .95, .8, 0,   .30],
  sad:      [22, -24,  13,   .034, -.004, -.014, .072, .04, -.80, 0,  .1, .30],
  frown:    [28, -26,  -8,  -.024, -.004, .010, .070, 0,   -.50, 0,  0,   .28],
};
const thobe = (c, c2, b = '#c9ccd2') => ({ robe: c, collar: c2, strip: c2, pocket: c2, button: b }), knit = (c, more = {}) => ({ shirt: c, hem: c, arms: c, 'sleeve hems': c, strip: c, buttons: c, pocket: c, ...more });
const NAVY = thobe('#27324c', '#2e3a56'), BROWN = thobe('#4b3d35', '#54463d'), GREY = thobe('#55575c', '#5f6166'), OLIVE = thobe('#5a5a48', '#646451'), CAMEL = thobe('#a08a6c', '#a99476'), STONE = thobe('#8d8a86', '#979490'), TEAL = thobe('#36504f', '#3f5a59'), PLUM = thobe('#51404a', '#5b4954');
export const WARDROBE = {
  main: [{ ...NAVY, vest: 1 }, { ...BROWN, vest: 1 }, { vest: 1 }, NAVY, BROWN, null], principal: [GREY],
  kuwaiti1: [OLIVE, null], kuwaiti2: [null, CAMEL], kuwaiti3: [TEAL, null], kuwaiti4: [null, STONE], kuwaiti5: [PLUM, OLIVE], kuwaiti: [null, STONE],
  teacher: [knit('#4c5a4a', { trousers: '#3b3a3c' }), null], resident2: [knit('#6a3f3c', { trousers: '#33363d' }), null], resident3: [knit('#3f4148', { trousers: '#59503f' })], resident5: [null], resident6: [knit('#4a4f3c'), null], nurse: [null],
  pupil0: [knit('#2f3647'), null], pupil1: [knit('#33363d'), null], pupil2: [null, knit('#5a2f35')], pupil3: [knit('#5a2f35'), knit('#2f3647')], pupil4: [null, knit('#3a4a3e')], pupil5: [knit('#33363d'), null],
};
export const LIVE = { main: [1.35, 1.15], principal: [.6, -.55], kuwaiti3: [.8, -.8], resident4: [.8, -.7], kuwaiti2: [.6, .5], guard: [.7, -.6], boy: [.8, .6] };
const h01 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, s01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, slow = x => { x = clamp(x, 0, 1); return x * x * x * (x * (6 * x - 15) + 10); };
export const alive = (t, seed, often = .75, much = .8) => {
  const L = 8.2 / often; let back = 0, up = 0, neck = 0; for (let i = Math.max(0, Math.floor(t / L) - 1), e = Math.floor(t / L); i <= e; i++) {
    const u = t - (i ? (i + .1 + .45 * h01(i, seed)) * L : 1.3 + 1.2 * h01(3, seed)), k = i ? h01(i * 7 + 1, seed) : 0, hold = .5 + .9 * h01(i * 3 + 2, seed); if (u < 0 || u > 7) continue;
    if (k < .64) { if (much < 0) { const sink = -.55 * slow(u / 2.6) * (1 - s01((u - 2.9) / .45)), rise = s01((u - 2.9) / .5) * (1 - slow((u - 3.5 - hold) / 2.6)); back += (sink + rise * .7) * -much; up += .5 * s01((u - 2.9) / .3) * (1 - s01((u - 3.3) / .8)); } else { back += much * (s01(u / .6) + .10 * Math.sin(Math.PI * clamp((u - .35) / .6, 0, 1))) * (1 - slow((u - .6 - hold) / 3.4)); up += .7 * s01(u / .4) * (1 - s01((u - .5) / .9)); } }
    else if (k < .84) { up += s01(u / 1.0) * (1 - s01((u - 1.15) / .55)); back += .45 * s01(u / 1.0) * (1 - slow((u - 1.2) / 1.6)) - .22 * s01((u - 1.5) / .5) * (1 - slow((u - 2.1) / 2.4)); }
    else neck += Math.sin(Math.PI * 2 * clamp(u / 1.9, 0, 1)) * s01(u / .3) * (1 - s01((u - 1.6) / .3));
  } return [back, up, neck];
};
export const outfit = (who, day = 0) => { const L = WARDROBE[who]; return L ? L[((day % L.length) + L.length) % L.length] : null; };
export const WINTER = GREY;
export class Person {
  static Take = class { constructor(k) { this.rot = un(k.rot, Int16Array); this.root = un(k.root, Float32Array); } };
  dye(map) {
    const a = this.mesh.geometry.attributes.color, C = new THREE.Color(); if (map === this.dyed) return; this.dyed = map;   if (!this.baked) this.baked = a.array.slice(); a.array.set(this.baked); let i0 = 0;
    const vest = !!(map && map.vest); this.vest = vest; if (this.B.names.some((q) => q[0] === 'vest')) this.wear(vest);
    for (const [n, k] of this.B.names) { if (n.startsWith('vest')) { i0 += k; continue; } if (map && map[n]) { C.set(map[n]); for (let i = i0; i < i0 + k; i++) { a.array[i * 3] = C.r; a.array[i * 3 + 1] = C.g; a.array[i * 3 + 2] = C.b; } } i0 += k; } a.needsUpdate = true;
  }
  makeFar(cell = 0.04) {
    const B = this.B, k = this.worn ? 1 : 0, F = B.far || (B.far = []); if (F[k]) return false; this.far(false); const g = this.mesh.geometry, P = g.attributes.position.array, I = g.index.array, C = un(B.col, Uint8Array), n = B.n, to = new Uint32Array(n), seen = new Map(), best = []; let i0 = 0, part = 0;
    for (const [, m] of B.names) { for (let i = i0; i < i0 + m; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = Math.floor(x / cell + 512), b = Math.floor(y / cell + 512), c = Math.floor(z / cell + 512), key = `${part},${a},${b},${c},${C[i * 3] >> 4},${C[i * 3 + 1] >> 4},${C[i * 3 + 2] >> 4}`, d = (x / cell + 512 - a - 0.5) ** 2 + (y / cell + 512 - b - 0.5) ** 2 + (z / cell + 512 - c - 0.5) ** 2; let q = seen.get(key); if (q === undefined) { q = best.length; seen.set(key, q); best.push([i, d]); } else if (d < best[q][1]) best[q] = [i, d]; to[i] = q; } i0 += m; part++; }
    const O = []; for (let i = 0; i < I.length; i += 3) { const a = to[I[i]], b = to[I[i + 1]], c = to[I[i + 2]]; if (a !== b && b !== c && a !== c) O.push(best[a][0], best[b][0], best[c][0]); } F[k] = new THREE.BufferAttribute(new Uint16Array(O), 1); return true;
  }
  far(on) { const g = this.mesh.geometry, F = this.B.far && this.B.far[this.worn ? 1 : 0]; if (!this.near) this.near = g.index; this.away = !!on; const ix = on && F ? F : this.near; if (g.index !== ix) g.setIndex(ix); }
  wear(on) {
    this.far(false); const ix = this.mesh.geometry.index; if (!this.idx0) this.idx0 = ix.array.slice(); if (this.worn === on) return; this.worn = on; const off = new Uint8Array(this.B.n); let i0 = 0; for (const [n, k] of this.B.names) { if (n.startsWith('vest') ? !on : on && (n === 'pen' || n === 'pocket')) off.fill(1, i0, i0 + k); i0 += k; }
    const un8 = on && this.B.under ? un(this.B.under, Uint8Array) : null, u = (v) => un8[v >> 3] >> (v & 7) & 1;
    const A = this.idx0, O = ix.array; for (let i = 0; i < A.length; i += 3) { const h = off[A[i]] || (un8 && u(A[i]) && u(A[i + 1]) && u(A[i + 2])); O[i] = h ? 0 : A[i]; O[i + 1] = h ? 0 : A[i + 1]; O[i + 2] = h ? 0 : A[i + 2]; } ix.needsUpdate = true;
  }
  constructor(name, B, take, opt = {}) {
    this.name = name; this.B = B; this.take = take; this.rot = un(take.rot, Int16Array); this.root = un(take.root, Float32Array); this.opt = opt;
    const n = B.n, g = new THREE.BufferGeometry(), f = (a, k) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] * k; return o; };
    const loc = f(un(B.loc, Int16Array), 1.5 / 32767), pt = un(B.part, Uint8Array), si = un(B.si, Uint8Array); for (let i = 0; i < n; i++) if (pt[i] === 2 && si[i * 4] === 58) loc[i * 3 + 1] += 10;
    { let i0 = 0; for (const [nm, k] of B.names) { if (nm === 'hijab') pt.fill(7, i0, i0 + k); if (nm === 'glasses') pt.fill(8, i0, i0 + k); i0 += k; } } const col = un(B.col, Uint8Array), c = new Float32Array(n * 3), C = new THREE.Color(); for (let i = 0; i < n; i++) { C.setRGB(col[i * 3] / 255, col[i * 3 + 1] / 255, col[i * 3 + 2] / 255, THREE.SRGBColorSpace); c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
    g.setAttribute('position', new THREE.BufferAttribute(f(un(B.pos, Int16Array), 1.5 / 32767), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(un(B.nrm, Int8Array)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aAO', new THREE.BufferAttribute(un(B.ao, Uint8Array), 1, true)); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(pt), 1)); g.setAttribute('aLoc', new THREE.BufferAttribute(loc, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(un(B.sw, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(un(B.idx, Uint16Array), 1));
    this.u = { uTone: { value: new THREE.Vector4() }, uGL: { value: new THREE.Vector3(0, 0, 1) }, uGR: { value: new THREE.Vector3(0, 0, 1) }, uEye: { value: new THREE.Vector4(.52, .3, 0, 0) }, uCheek: { value: new THREE.Vector2(.225, B.eyeAt[1] - .155) }, uTime: { value: 0 }, uSick: { value: 0 }, uF1: { value: new THREE.Vector4() }, uF2: { value: new THREE.Vector4() }, uF3: { value: new THREE.Vector4() }, uF4: { value: new THREE.Vector4() }, uSpec: { value: new THREE.Vector2() } };
    const bones = []; for (let i = 0; i < NB; i++) bones.push(new THREE.Bone()); const sk = this.sk = new THREE.Skeleton(bones); sk.computeBoneTexture(); sk.update = () => { sk.boneTexture.needsUpdate = true; };
    let isG = false; { let i0 = 0; const dr = new Float32Array(n), L = { skirt: 1, gown: 1.008, edge: 1.013, strip: 1.012, buttons: 1.015 }, P = g.attributes.position.array; let z = 0, zn = 0;
      if (B.names.some(q => q[0] === 'gown')) for (const [nm, k] of B.names) { if (L[nm]) for (let i = i0; i < i0 + k; i++) if (si[i * 4] === 0 && si[i * 4 + 1] === 1 && si[i * 4 + 2] === 2 && si[i * 4 + 3] === 3) { dr[i] = L[nm]; z += P[i * 3 + 2]; zn++; } i0 += k; }
      if (zn) { isG = true; g.setAttribute('aDrape', new THREE.BufferAttribute(dr, 1)); const V = () => new THREE.Vector3(); this.u.uLeg = { value: [V(), V(), V(), V(), V(), V()] }; this.u.uGown = { value: new THREE.Vector3(B.leg / .80, z / zn, B.names.some(q => q[0] === 'trousers') ? 1.3 : 1) }; } } this.isGown = isG;
    this.group = new THREE.Group(); const mk = m => { const k = new THREE.SkinnedMesh(g, m); k.bindMode = 'detached'; k.bind(sk, new THREE.Matrix4()); k.frustumCulled = false; k.matrixAutoUpdate = false; this.group.add(k); return k; };
    this.mesh = mk(skinMat(this.u)); if (B.names.some(q => q[0] === 'robe' || q[0] === 'gown')) this.mesh.material.side = THREE.DoubleSide;     this.mesh.castShadow = true; this.mesh.receiveShadow = true; if (opt.ink !== false) this.ink = mk(inkMat(this.u)); if (isG) { gownMat(this.mesh.material, this.u, 2); if (this.ink) gownMat(this.ink.material, this.u, 1); this.mesh.customDepthMaterial = gownMat(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), this.u, 0); }
    const r = this.rest = B.rest, bq = this.bq = [], bp = this.bp = [], down = 52 * Math.PI / 180;
    for (let j = 0; j < 22; j++) { const lq = j === 16 ? qa(0, 0, 1, -down) : j === 17 ? qa(0, 0, 1, down) : [0, 0, 0, 1], p = PAR[j]; bq.push(p < 0 ? lq : qm(bq[p], lq)); bp.push(p < 0 ? [0, 0, 0] : add(bp[p], qv(bq[p], r[j]))); }
    this.fr = []; for (const s of [1, -1]) for (let k = 0; k < 5; k++) for (let i = 0; i < 3; i++) { const o = B.fingers[k][i]; this.fr.push([o[0] * s, o[1], o[2]]); }
    for (let h = 0; h < 2; h++) for (let k = 0; k < 5; k++) for (let i = 0; i < 3; i++) { const id = 22 + h * 15 + k * 3 + i, p = i ? id - 1 : 20 + h; bq.push(bq[20 + h]); bp.push(add(bp[p], qv(bq[20 + h], this.fr[h * 15 + k * 3 + i]))); }
    this.W = { p: [], q: [] }; this.armAx = [16, 17].map(j => unit(qv(bq[j], r[j + 2]))); this.foreAx = [18, 19].map(j => unit(r[j + 2])); this.curl = [[.3, .3], [.3, .3]]; this.sh16 = [qa(0, 0, 1, down), qa(0, 0, 1, -down)];
    this.face = { m: MOODS.calm.slice(), blink: 0, blush: 0, red: 0, fear: 0, jaw: 0, gaze: null, eyeRed: 0, silly: 0, eye: [1, 1], wink: [0, 0], look: [0, 0], browA: 0, sq: 0, big: false }; this.makeFace(); this._m = new THREE.Matrix4(); this._h = new THREE.Matrix4(); this._t = new THREE.Matrix4(); this._e = new THREE.Euler(); this._k = new THREE.Vector3();
  }
  bend(h, v = this.lq[20 + h]) {
    const g = h ? 1 : -1, l = Math.hypot(v[0], v[3]) || 1e-9, tx = v[0] / l, tw = v[3] / l, y = tw * v[1] + tx * v[2], z = tw * v[2] - tx * v[1], w = l, s = Math.hypot(y, z), a = 2 * Math.atan2(s, w) * 180 / Math.PI, k = s > 1e-6 ? a / s : 0; let t = 2 * Math.atan2(tx, tw) * 180 / Math.PI; t = ((t + 540) % 360) - 180; return [g * z * k, g * y * k, t];
  }
  lives([bk, up, nk]) {
    if (Math.abs(bk) + Math.abs(up) + Math.abs(nk) < .003) return null; const D = Math.PI / 180, X = a => qa(1, 0, 0, a * D), f = { 3: -4 * bk, 6: -6 * bk, 9: -7 * bk - 2 * up, 12: 6 * bk, 15: 7 * bk + 1.5 * up };
    return (j, v) => { if (j in f) { v = qm(X(f[j]), v); return j >= 12 && nk ? qm(qa(0, 0, 1, nk * (j === 12 ? 7 : 9) * D), v) : v; } if (j === 13 || j === 14) { const s = j === 13 ? 1 : -1; return qm(qm(qa(0, 1, 0, s * 11 * bk * D), qa(0, 0, 1, s * 7 * up * D)), v); } if (j === 16 || j === 17) { const s = j === 16 ? 1 : -1; return qm(qm(X(this.tied ? 3 * bk : 11 * bk), qa(0, 0, 1, s * -5 * up * D)), v); } return v; };
  }
  pose(t) {
    const K = this.take, x = clamp(t * K.fps, 0, K.n - 1), a = Math.floor(x), b = Math.min(a + 1, K.n - 1), u = x - a, R = this.rot, W = this.W, r = this.rest, p = W.p, q = W.q; this.lq = this.lq || []; const Lv = this.live ? this.lives(this.live) : null;
    for (let j = 0; j < 22; j++) { const i = (a * 22 + j) * 4, k = (b * 22 + j) * 4; let v = [0, 0, 0, 0], l = 0; for (let c = 0; c < 4; c++) { v[c] = R[i + c] * (1 - u) + R[k + c] * u; l += v[c] * v[c]; } l = Math.sqrt(l) || 1; for (let c = 0; c < 4; c++) v[c] /= l; if (Lv) v = Lv(j, v); this.lq[j] = v; const P = PAR[j]; if (P < 0) { q[0] = v; p[0] = [0, 1, 2].map(c => this.root[a * 3 + c] * (1 - u) + this.root[b * 3 + c] * u); } else { q[j] = qm(q[P], v); p[j] = add(p[P], qv(q[P], r[j])); } }
    for (let h = 0; h < 2; h++) { const s = h ? -1 : 1, [c, th] = this.curl[h], te = this.bend(h)[0] / 70 * .15;     for (let k = 0; k < 5; k++) for (let i = 0; i < 3; i++) { const id = 22 + h * 15 + k * 3 + i, P = i ? id - 1 : 20 + h; let lq; if (k < 4) { let c1 = c.length ? c[k] : c; if (c1 > .12 && c1 < .7) c1 = Math.max(.08, c1 - te); const w = c1 * (1 + [-.10, 0, .16, .08][k]) + .02, an = [78, 98, 62][i] * w * Math.PI / 180, sp = i ? 0 : [.10, .02, -.16, -.07][k] * (1 - Math.min(1, c1 * 1.4)); lq = qm(qa(0, 1, 0, -s * sp), qa(0, 0, 1, -s * an)); } else { const an = [30, 34, 48][i] * th * Math.PI / 180; lq = qa(.80, -s * .10, -s * .59, an); } q[id] = qm(q[P], lq); p[id] = add(p[P], qv(q[P], this.fr[h * 15 + k * 3 + i])); } }
    this.write(); return this;
  }
  setBone(i, q, p, bq, bp, sx = 1, sy = 1) { const M = this.sk.boneMatrices, o = i * 16, w = qm(q, qc(bq)), [x, y, z, s] = w; let a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * s), c = 2 * (x * z - y * s), d = 2 * (x * y - z * s), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z + x * s), g = 2 * (x * z + y * s), h = 2 * (y * z - x * s), k = 1 - 2 * (x * x + y * y); if (sx !== 1 || sy !== 1) { a *= sx; b *= sx; c *= sx; d *= sy; e *= sy; f *= sy; g *= sx; h *= sx; k *= sx; } M[o] = a; M[o + 1] = b; M[o + 2] = c; M[o + 3] = 0; M[o + 4] = d; M[o + 5] = e; M[o + 6] = f; M[o + 7] = 0; M[o + 8] = g; M[o + 9] = h; M[o + 10] = k; M[o + 11] = 0; M[o + 12] = p[0] - (a * bp[0] + d * bp[1] + g * bp[2]); M[o + 13] = p[1] - (b * bp[0] + e * bp[1] + h * bp[2]); M[o + 14] = p[2] - (c * bp[0] + f * bp[1] + k * bp[2]); M[o + 15] = 1; }
  write() {
    const { p, q } = this.W, bq = this.bq, bp = this.bp, B = this.B, H = B.headH, id = [0, 0, 0, 1];
    if (this.isGown) [1, 4, 7, 2, 5, 8].forEach((j, i) => this.u.uLeg.value[i].set(...p[j])); const F = this.face, sy = 1 + F.sq, sx = 1 / Math.sqrt(sy); for (let j = 0; j < 52; j++) this.setBone(j, q[j], p[j], bq[j], bp[j], j === 15 ? sx : 1, j === 15 ? sy : 1);
    for (let h = 0; h < 2; h++) {
      const s = 16 + h, rel = qm(this.lq[s], this.sh16[h]), [sw, tw] = part(rel, this.armAx[h], .45); this.setBone(52 + h, qm(q[13 + h], qm(sw, tw)), p[s], id, bp[s]);
      const [, t2] = part(this.lq[20 + h], this.foreAx[h], .55); this.setBone(54 + h, qm(q[18 + h], t2), p[18 + h], bq[18 + h], bp[18 + h]);
    }
    const jq = qm(q[15], qa(1, 0, 0, F.jaw * .16)), piv = [0, .20 * H, -.02 * H], w0 = add(p[15], qv(q[15], [piv[0] * sx, piv[1] * sy, piv[2] * sx])); this.setBone(56, jq, w0, id, add(bp[15], piv), sx, sy);
    const M = this.sk.boneMatrices, [ex, ey, ez] = B.eyeAt, [rx, ry, rz] = B.eyeR; this._h.compose(this._k.set(...p[15]), new THREE.Quaternion(...q[15]), new THREE.Vector3(H * sx, H * sy, H * sx)); const m = F.m, bl = F.blink;
    const UP = [0, 1].map(h => lerp(lerp(m[0], -7, bl), 4, F.wink[h])), DN = [0, 1].map(h => lerp(lerp(m[1], -11, bl * .6), 3, F.wink[h]));
    for (let h = 0; h < 2; h++) { const s = h ? -1 : 1, up = UP[h], dn = DN[h], es = F.eye[h], base = this._t.copy(this._h).multiply(this._m.makeTranslation(s * ex, ey, ez)).multiply(this._m.makeRotationFromEuler(this._e.set(-.05, s * .30, s * m[2] * Math.PI / 180 * (h ? 1 : 1), 'YXZ'))).multiply(this._m.makeScale(rx * es, ry * es, rz * (1 + (es - 1) * 1.5))); base.toArray(M, (57 + h) * 16); const b0 = base.clone(); b0.multiply(this._m.makeRotationX(-up * Math.PI / 180)).toArray(M, (59 + h * 2) * 16); base.multiply(this._m.makeRotationX(-dn * Math.PI / 180)).toArray(M, (60 + h * 2) * 16); }
    let gy = 0, gp = 0, far = 1.6; if (F.gaze) { const e = add(p[15], qv(q[15], [0, ey * H, ez * H])), g = [F.gaze[0] - e[0], F.gaze[1] - e[1], F.gaze[2] - e[2]], d = unit(qv(qc(q[15]), g)); far = Math.hypot(...g); gy = clamp(Math.atan2(d[0], d[2]), -.42, .42); gp = clamp(Math.asin(clamp(d[1], -1, 1)), -.40, .36); }
    if (this._cam) { const l = this._k.copy(this._cam).applyMatrix4(this._m.copy(this.faceMesh.parent.matrixWorld).invert()), c = qv(qc(q[15]), [l.x - p[15][0], l.y - p[15][1], l.z - p[15][2]]), cy = Math.atan2(c[0], c[2]), s = Math.sign(cy), over = Math.abs(cy) - s * gy - .92; if (over > 0) gy += s * Math.max(0, Math.min(over, .06 - s * gy)) * clamp((2.2 - Math.abs(cy)) / .4, 0, 1); }
    gy += F.look[0]; gp += F.look[1];
    for (let h = 0; h < 2; h++) { const s = h ? -1 : 1, y = gy + s * .32 * F.silly - s * Math.min(.05, .6 * Math.atan(ex * H / Math.max(far, .5))), v = new THREE.Vector3(Math.sin(y) * Math.cos(gp), Math.sin(gp), Math.cos(y) * Math.cos(gp)).applyQuaternion(new THREE.Quaternion().setFromEuler(this._e.set(-.05, s * .30, s * m[2] * Math.PI / 180, 'YXZ')).invert()); (h ? this.u.uGR : this.u.uGL).value.copy(v); }
    this.u.uTone.value.set(F.blush, F.red, F.fear, F.eyeRed); this.u.uEye.value.set(lerp(.56, .50, B.brow), m[11] * lerp(1, .92, B.brow), B.dark || 0, 0); this.faceMesh.matrix.copy(this._h); this.faceMesh.matrixWorldNeedsUpdate = true; this.drawFace();
  }
  zAt(x, y) { const Z = this.B.zmap, i = clamp((x + .36) / .02, 0, 35.999), j = clamp((y + .06) / .02, 0, 41.999), a = Math.floor(i), b = Math.floor(j), u = i - a, v = j - b, g = (r, c) => Z[r * 37 + c]; return lerp(lerp(g(b, a), g(b, a + 1), u), lerp(g(b + 1, a), g(b + 1, a + 1), u), v); }
  makeFace() {
    const NU = 9, NV = 7, MX = 15, MY = 7, nB = 2 * NU * NV, nM = MX * MY, nT = MX * 2 * 2, nL = MX * 2 * 2, n = nB + nM + nT + nL, P = this.fp = new Float32Array(n * 3), C = new Float32Array(n * 3), idx = []; this.fn = { NU, NV, MX, MY, nB, nM, nT, nL };
    const col = (i, h) => { const c = new THREE.Color(h); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; };
    for (let s = 0; s < 2; s++) for (let i = 0; i < NU - 1; i++) for (let k = 0; k < NV; k++) { const a = s * NU * NV + i * NV + k, b = s * NU * NV + i * NV + (k + 1) % NV; idx.push(a, b, a + NV, b, b + NV, a + NV); }
    for (let i = 0; i < nB; i++) col(i, this.B.hair);
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const a = nB + j * MX + i; col(a, j === 0 || j === MY - 1 ? '#6b2a22' : j < MY / 2 ? '#3a0d0d' : j > MY - 3 ? '#b04a48' : '#5a1716'); if (j < MY - 1 && i < MX - 1) idx.push(a, a + MX, a + 1, a + 1, a + MX, a + MX + 1); }
    for (let r = 0; r < 2; r++) for (let j = 0; j < 2; j++) for (let i = 0; i < MX; i++) { const a = nB + nM + r * MX * 2 + j * MX + i; col(a, r ? '#e6e0d2' : '#f6f2e8'); if (!j && i < MX - 1) idx.push(a, a + MX, a + 1, a + 1, a + MX, a + MX + 1); }
    for (let r = 0; r < 2; r++) for (let j = 0; j < 2; j++) for (let i = 0; i < MX; i++) { const a = nB + nM + nT + r * MX * 2 + j * MX + i; col(a, r ? '#8f463a' : '#4a1f1a'); if (!j && i < MX - 1) idx.push(a, a + MX, a + 1, a + 1, a + MX, a + MX + 1); }
    const g = this.fg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx);
    const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp(), side: THREE.DoubleSide }); this.faceMesh = new THREE.Mesh(g, m); this.faceMesh.matrixAutoUpdate = false; this.faceMesh.frustumCulled = false; this.faceMesh.onBeforeRender = (r, sc, cam) => { (this._cam || (this._cam = new THREE.Vector3())).setFromMatrixPosition(cam.matrixWorld); }; this.group.add(this.faceMesh); this._last = '';
  }
  drawFace() {
    const F = this.face, key = F.m.map(v => v.toFixed(3)).join() + F.jaw.toFixed(2) + F.big + F.browA.toFixed(3) + F.eye.map(v => v.toFixed(2)); if (key === this._last) return; if (this.away && this._last && (this.skip = (this.skip || 0) + 1) % 5) return;        this._last = key;
    const { NU, NV, MX, MY, nB, nM, nT } = this.fn, P = this.fp, B = this.B, [ex, ey] = B.eyeAt, [rx, ry] = B.eyeR, m = F.m, old = B.brow; let o = 0; const put = (x, y, z) => { P[o++] = x; P[o++] = y; P[o++] = z; };
    const by = ey + ry + (old ? .040 : .050), th = (old ? .026 : .017) * (B.browK || 1);
    for (let s = 1; s >= -1; s -= 2) for (let i = 0; i < NU; i++) { const u = i / (NU - 1), x = lerp(ex - rx * 1.02, ex + rx * 1.18, u), y = by + s * F.browA + ry * .9 * (F.eye[s > 0 ? 0 : 1] - 1) + (u < .5 ? lerp(m[3], m[4], sm(u * 2)) : lerp(m[4], m[5], sm(u * 2 - 1))) + .020 * Math.sin(Math.PI * Math.min(1, u * 1.12)) - .012 * u, w = th * (i === 0 ? .55 : i === NU - 1 ? .12 : 1 - .45 * u), z = this.zAt(s * x, y); for (let k = 0; k < NV; k++) { const a = k / NV * 6.2832; put(s * x, y + Math.cos(a) * w, z + .004 + Math.sin(a) * .014 * (i === NU - 1 ? .3 : 1)); } }
    const y0 = ey - (old ? .292 : .262), W = m[6], O = m[7] * (old ? .115 : .125), c = m[8] * .045, X = m[10] * .012, top = [], bot = []; const S = F.jaw;
    for (let i = 0; i < MX; i++) { const v = i / (MX - 1) * 2 - 1, a = 1 - v * v, mid = y0 + c * (v * v - .45) + X * v, sq = Math.pow(a, .55); top.push(mid + O * .30 * sq + .001); bot.push(mid - O * .85 * sq - .001); }
    const xs = i => (i / (MX - 1) * 2 - 1) * W + X, zz = (x, y, e) => this.zAt(x, y) + e;
    for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { const x = xs(i), y = lerp(top[i], bot[i], j / (MY - 1)); put(x, y, zz(x, y, .0035)); }
    const T = m[9]; for (let r = 0; r < 2; r++) for (let j = 0; j < 2; j++) for (let i = 0; i < MX; i++) { const x = xs(i) * .97, g = top[i] - bot[i], k = clamp(T, 0, 1), full = T > .9 ? .5 : .32 * k; let y = r ? (T > .9 ? lerp(bot[i], bot[i] + g * .47, j ? 0 : 1) : bot[i]) : top[i] - (j ? g * full : 0); put(x, y, zz(x, y, T > 0 ? .0055 : -.02)); }
    for (let r = 0; r < 2; r++) for (let j = 0; j < 2; j++) for (let i = 0; i < MX; i++) { const v = Math.abs(i / (MX - 1) * 2 - 1), tp = 1 - .75 * v * v, x = xs(i) * 1.02; let y; if (!r) y = top[i] + (j ? -.001 : .0085 * tp); else y = bot[i] - (j ? .0105 * tp : -.001); put(x, y, zz(x, y, .0062)); }
    if (F.big) P.fill(0, nB * 3);       
    this.fg.attributes.position.needsUpdate = true; if (this.normed) return; this.normed = true; const N = this.fg.attributes.normal.array;        for (let i = 0; i < N.length / 3; i++) { const a = i % NV / NV * 6.2832, br = i < nB; N[i * 3] = 0; N[i * 3 + 1] = br ? Math.cos(a) : 0; N[i * 3 + 2] = br ? Math.sin(a) : 1; } this.fg.attributes.normal.needsUpdate = true;
  }
  headPoint(x, y, z) { const H = this.B.headH; return add(this.W.p[15], qv(this.W.q[15], [x * H, y * H, z * H])); }
  headDir(x, y, z) { return qv(this.W.q[15], [x, y, z]); }
}
