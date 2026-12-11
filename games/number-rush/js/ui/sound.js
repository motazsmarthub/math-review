// Sounds for the standalone Number Rush. Every sound it has is made in code (challenges/runner-sound.js registers
// them with synthSound), so there are no files to fetch and nothing needs the internet.
const SYNTHS = {};
const buffers = {};
const lastPlayed = {};
const VOLUME = 0.35;
const REPEAT_MS = 40;
const MUTE_KEY = 'rush.mute';
let ctx = null;
let out = null;
let muted = false;
try {
  muted = localStorage.getItem(MUTE_KEY) === '1';
} catch {
  /* storage unavailable: sound stays on */
}

export const isMuted = () => muted;
export function setMuted(on) {
  muted = !!on;
  if (out) out.gain.value = muted ? 0 : VOLUME;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

function makeSynth(name, make) {
  if (buffers[name]) return;
  try {
    buffers[name] = make(ctx);
  } catch {
    /* this browser can't make it: that sound just stays quiet */
  }
}
function start() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  out = ctx.createGain();
  out.gain.value = muted ? 0 : VOLUME;
  out.connect(ctx.destination);
  for (const [name, make] of Object.entries(SYNTHS)) makeSynth(name, make);
}
function unlock() {
  start();
  if (ctx?.state === 'suspended') ctx.resume();
}
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', unlock, true);

/** A sound made in code: `make(ctx)` returns its AudioBuffer once audio starts. */
export function synthSound(name, make) {
  SYNTHS[name] = make;
  if (ctx) makeSynth(name, make);
}

/** Play a sound: { volume 0..1, rate, vary (random rate spread), gap ms (skip if played this recently) }. */
export function playSound(name, opts = {}) {
  start();
  if (!ctx || !out) return;
  const buf = buffers[name];
  if (!buf) return;
  const now = performance.now();
  const gap = opts.gap ?? REPEAT_MS;
  if (lastPlayed[name] && now - lastPlayed[name] < gap) return;
  lastPlayed[name] = now;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const rate = (opts.rate ?? 1) * (1 + (opts.vary ? (Math.random() * 2 - 1) * opts.vary : 0));
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.value = opts.volume ?? 1;
  src.connect(g);
  g.connect(out);
  src.start();
}
export const clipLength = (name) => buffers[name]?.duration || 0;
export function stopAllSounds() {}
