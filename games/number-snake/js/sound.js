// Every sound is made in code (no files). Nothing sounds before the pupil's first tap, and nothing at all when
// the game is muted: a muted game never even opens the audio device (so tests stay silent).
import { isMuted } from './store.js';

let ac = null;
function audio() {
  if (isMuted()) return null;
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
    } catch {
      return null;
    }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
/** Call from the first tap: browsers only allow sound after a touch. */
export const unlock = () => void audio();

function tone(freq, at, len, { type = 'sine', vol = 0.12, to = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  const t0 = a.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + len);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + len + 0.03);
}

let streak = 0;
let lastEat = 0;
const SOUNDS = {
  // eating: each bite a little higher while they come quickly
  eat() {
    const now = performance.now();
    streak = now - lastEat < 450 ? Math.min(12, streak + 1) : 0;
    lastEat = now;
    tone(420 * Math.pow(1.06, streak), 0, 0.07, { vol: 0.06 });
  },
  big() {
    tone(520, 0, 0.09, { vol: 0.09 });
    tone(780, 0.06, 0.12, { vol: 0.09 });
  },
  right() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, { type: 'triangle', vol: 0.13 }));
  },
  wrong() {
    tone(220, 0, 0.2, { type: 'square', vol: 0.06, to: 170 });
    tone(165, 0.18, 0.28, { type: 'square', vol: 0.06, to: 120 });
  },
  fruitOk() {
    tone(660, 0, 0.1, { type: 'triangle', vol: 0.12 });
    tone(990, 0.07, 0.16, { type: 'triangle', vol: 0.12 });
  },
  fruitBad() {
    tone(180, 0, 0.3, { type: 'sawtooth', vol: 0.07, to: 110 });
  },
  die() {
    tone(400, 0, 0.5, { type: 'sawtooth', vol: 0.1, to: 70 });
  },
  kill() {
    tone(300, 0, 0.1, { type: 'square', vol: 0.07 });
    tone(450, 0.08, 0.1, { type: 'square', vol: 0.07 });
    tone(600, 0.16, 0.18, { type: 'square', vol: 0.07 });
  },
  bite() {
    tone(140, 0, 0.12, { type: 'square', vol: 0.1, to: 90 });
    tone(700, 0.05, 0.14, { type: 'triangle', vol: 0.1 });
  },
  bitten() {
    tone(260, 0, 0.25, { type: 'sawtooth', vol: 0.08, to: 130 });
  },
  event() {
    [392, 523, 659].forEach((f, i) => tone(f, i * 0.12, 0.26, { type: 'triangle', vol: 0.12 }));
  },
  ability() {
    tone(300, 0, 0.3, { type: 'sine', vol: 0.11, to: 1200 });
  },
  tick() {
    tone(880, 0, 0.08, { vol: 0.08 });
  },
  king() {
    [523, 523, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, { type: 'triangle', vol: 0.12 }));
  },
  storm() {
    tone(90, 0, 1.2, { type: 'sawtooth', vol: 0.07, to: 60 });
  },
  // a right answer: three rising swells of sound, one for each time the snake swells (CFG.GROW_FX)
  grow() {
    [0, 1, 2].forEach((i) => {
      tone(330 * Math.pow(1.26, i), i * 0.17, 0.16, { type: 'triangle', vol: 0.12, to: 520 * Math.pow(1.26, i) });
      tone(660 * Math.pow(1.26, i), i * 0.17 + 0.05, 0.12, { type: 'sine', vol: 0.06 });
    });
    tone(1310, 0.52, 0.3, { type: 'triangle', vol: 0.1 });
  },
  // a giant near: a low rumble under the ground (Titans)
  rumble() {
    tone(62, 0, 0.7, { type: 'sawtooth', vol: 0.05, to: 44 });
    tone(90, 0.05, 0.5, { type: 'triangle', vol: 0.07, to: 55 });
  },
  // he reached the next rank (Titans): the growth swell, then a bright chord
  rank() {
    SOUNDS.grow();
    [523, 659, 784].forEach((f) => tone(f, 0.7, 0.45, { type: 'triangle', vol: 0.07 }));
  },
  tap() {
    tone(600, 0, 0.05, { vol: 0.05 });
  },
};

export function play(name) {
  const f = SOUNDS[name];
  if (f) f();
}
