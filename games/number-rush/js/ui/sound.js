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

// ---- music: the game's sounds on one beat and one chord at a time (Motaz, 12 Dec: "I want the shooting to be
// musical: everyone with his own noise, in musical terms"). Every sound played with playOnBeat starts on the
// next sixteenth note of one shared clock (120 beats a minute), and a pitched one takes its note from the chord
// of the moment: Am, F, C, G, a bar each, round and round. So the team's guns, the hits, the kills and the boss
// all play together, in tune, whatever happens. (The notes are made at A, 220 Hz, and played faster or slower.)
export const STEP = 0.125;
const CHORDS = [
  [0, 3, 7, 12], // A minor
  [-4, 0, 3, 8], // F
  [3, 7, 10, 15], // C
  [-2, 2, 5, 10], // G
];
const ARP = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0, 2, 1, 3]; // the arpeggio the guns walk, a step at a time
const lastSlot = {};
/**
 * Play on the beat: { every (seconds: a sixteenth by default, 0.5 a beat), note: 'arp' (the arpeggio's
 * note of that step) | 'root' (the chord's root) | a number (that chord tone: 0 the root, 1, 2, 3, then the
 * next octave up), octave, volume, key (one sound per slot per key) }.
 */
export function playOnBeat(name, opts = {}) {
  start();
  if (!ctx || !out) return;
  const buf = buffers[name];
  if (!buf) return;
  const every = opts.every || STEP;
  const slot = Math.ceil((ctx.currentTime + 0.012) / every);
  const key = opts.key || name;
  if (lastSlot[key] === slot) return;
  lastSlot[key] = slot;
  const when = slot * every;
  const step = Math.round(when / STEP);
  const chord = CHORDS[Math.floor(step / 16) % CHORDS.length];
  let semis = 0;
  if (opts.note === 'arp') semis = chord[ARP[step % 16]];
  else if (opts.note === 'root') semis = chord[0];
  else if (typeof opts.note === 'number') semis = chord[opts.note % 4] + 12 * Math.floor(opts.note / 4);
  semis += 12 * (opts.octave || 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = Math.pow(2, semis / 12) * (opts.rate ?? 1);
  const g = ctx.createGain();
  g.gain.value = opts.volume ?? 1;
  src.connect(g);
  g.connect(out);
  src.start(when);
}

/** (For checking: a sound's samples, made on a given (offline) audio context.) */
export const renderSynth = (name, offline) => SYNTHS[name]?.(offline);
export const synthNames = () => Object.keys(SYNTHS);
export function stopAllSounds() {}
