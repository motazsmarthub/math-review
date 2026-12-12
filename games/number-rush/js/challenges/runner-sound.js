// "Number Rush": its sound effects, made in code (no files to download): each weapon's shot, pops
// and explosions, gates, power-ups, the abilities and the boss.
import { synthSound } from '../ui/sound.js';

/** A clip `seconds` long, each sample from `f(t)` (t in seconds), kept within -1..1. */
function clip(ctx, seconds, f) {
  const rate = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.max(-1, Math.min(1, f(i / rate)));
  return buf;
}

// Steady noise (the same each time), and a gentle low-pass for it.
let seed = 1;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
function lowNoise(k) {
  let y = 0;
  return () => (y += (noise() - y) * k);
}
const env = (t, attack, decay) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));
/** A tone whose pitch moves from `f0` to `f1` over `len` seconds (phase kept smooth). */
function sweep(f0, f1, len, shape = Math.sin) {
  let phase = 0;
  let last = 0;
  return (t) => {
    const f = f0 + (f1 - f0) * Math.min(1, t / len);
    phase += 2 * Math.PI * f * (t - last);
    last = t;
    return shape(phase);
  };
}
const square = (p) => (Math.sin(p) >= 0 ? 0.6 : -0.6);
const saw = (p) => ((p / Math.PI) % 2) - 1;

const SOUNDS = {
  // Guns.
  'rush-pistol': (ctx) => {
    const thump = sweep(220, 90, 0.08);
    return clip(ctx, 0.12, (t) => (noise() * 0.5 + thump(t) * 0.6) * env(t, 0.002, 0.025));
  },
  'rush-rifle': (ctx) => {
    const n = lowNoise(0.5);
    const crack = sweep(900, 200, 0.05, square);
    return clip(ctx, 0.14, (t) => (n() * 0.7 + crack(t) * 0.35) * env(t, 0.001, 0.035));
  },
  'rush-minigun': (ctx) => {
    const n = lowNoise(0.7);
    return clip(ctx, 0.07, (t) => (n() * 0.8 + Math.sin(t * 2 * Math.PI * 140) * 0.4) * env(t, 0.001, 0.018));
  },
  'rush-shotgun': (ctx) => {
    const n = lowNoise(0.6);
    const thump = sweep(160, 60, 0.12);
    return clip(ctx, 0.3, (t) => (n() * 1.1 + thump(t) * 0.7) * env(t, 0.001, 0.07));
  },
  'rush-rocket': (ctx) => {
    const n = lowNoise(0.12);
    const hiss = lowNoise(0.6);
    return clip(ctx, 0.45, (t) => (n() * 0.9 * env(t, 0.003, 0.08) + hiss() * 0.35 * Math.sin(Math.PI * Math.min(1, t / 0.45))));
  },
  'rush-laser': (ctx) => {
    const tone = sweep(1800, 320, 0.16);
    const buzz = sweep(1802, 322, 0.16, square);
    return clip(ctx, 0.2, (t) => (tone(t) * 0.55 + buzz(t) * 0.2) * env(t, 0.003, 0.07));
  },
  'rush-plasma': (ctx) => {
    const tone = sweep(420, 110, 0.25);
    const n = lowNoise(0.15);
    return clip(ctx, 0.3, (t) => (tone(t) * (0.6 + 0.4 * Math.sin(t * 80)) * 0.6 + n() * 0.5) * env(t, 0.005, 0.09));
  },
  // Lightning: a crackling zap.
  'rush-tesla': (ctx) => {
    const tone = sweep(2400, 900, 0.12, square);
    return clip(ctx, 0.18, (t) => (noise() * (Math.sin(t * 900) > 0 ? 0.7 : 0.15) + tone(t) * 0.25) * env(t, 0.002, 0.05));
  },
  // Freeze ray: a glassy chime with a hiss of frost.
  'rush-freeze': (ctx) => {
    const n = lowNoise(0.5);
    return clip(ctx, 0.25, (t) => (Math.sin(2 * Math.PI * 2637 * t) * 0.3 + Math.sin(2 * Math.PI * 3951 * t) * 0.15 + n() * 0.25) * env(t, 0.003, 0.07));
  },
  // Railgun: a rising whine, then a sharp crack.
  'rush-railgun': (ctx) => {
    const whine = sweep(600, 3200, 0.12);
    return clip(ctx, 0.3, (t) => (t < 0.12 ? whine(t) * 0.25 * (t / 0.12) : noise() * 0.8 * env(t - 0.12, 0.001, 0.04) + whine(t) * 0.1 * env(t - 0.12, 0.001, 0.05)));
  },
  // Meteor launcher: a deep roaring whoosh.
  'rush-meteor': (ctx) => {
    const n = lowNoise(0.06);
    const tone = sweep(140, 60, 0.4, saw);
    return clip(ctx, 0.45, (t) => (n() * 1.2 + tone(t) * 0.3) * env(t, 0.02, 0.15));
  },
  // Hits and breaks.
  'rush-pop': (ctx) => {
    const blip = sweep(380, 1100, 0.07);
    return clip(ctx, 0.14, (t) => (blip(t) * 0.7 + noise() * 0.15) * env(t, 0.003, 0.04));
  },
  'rush-boom': (ctx) => {
    const n = lowNoise(0.08);
    const low = sweep(90, 35, 0.5);
    return clip(ctx, 0.9, (t) => (n() * 1.6 + low(t) * 0.7) * env(t, 0.004, 0.22));
  },
  // A shot landing: a short, soft knock (quiet: there are many).
  'rush-hit': (ctx) => {
    const knock = sweep(950, 260, 0.035);
    return clip(ctx, 0.06, (t) => (knock(t) * 0.7 + noise() * 0.25) * env(t, 0.001, 0.014));
  },
  // A shot in the middle (or the boss's weak spot): a bright metal "tink" over the knock.
  'rush-crit': (ctx) => {
    const knock = sweep(700, 220, 0.04);
    return clip(ctx, 0.16, (t) => (Math.sin(2 * Math.PI * 2489 * t) * 0.35 + Math.sin(2 * Math.PI * 3729 * t) * 0.18) * env(t, 0.001, 0.045) + knock(t) * 0.5 * env(t, 0.001, 0.02));
  },
  // A monster shot down: a punchy splat (a deep thump, a wet crunch and a bright pop on top).
  'rush-kill': (ctx) => {
    const thump = sweep(170, 42, 0.13);
    const pop = sweep(520, 1500, 0.05);
    const crunch = lowNoise(0.55);
    return clip(ctx, 0.3, (t) => thump(t) * 0.75 * env(t, 0.002, 0.07) + pop(t) * 0.4 * env(t, 0.002, 0.03) + crunch() * 0.55 * env(t, 0.001, 0.035));
  },
  // A monster crouching to pounce: a short rising warning.
  'rush-warn': (ctx) => {
    const a = sweep(330, 660, 0.12, square);
    return clip(ctx, 0.16, (t) => a(t) * 0.3 * env(t, 0.004, 0.05));
  },
  'rush-crate': (ctx) => {
    const n = lowNoise(0.35);
    const knock = sweep(260, 120, 0.1);
    return clip(ctx, 0.35, (t) => (n() * 0.9 * env(t, 0.002, 0.06) + knock(t) * 0.6 * env(t, 0.002, 0.08)));
  },
  // Gates: right (a bright little rise) and wrong (a falling buzz); the whoosh of going through.
  'rush-good': (ctx) =>
    clip(ctx, 0.5, (t) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const k = Math.min(3, Math.floor(t / 0.08));
      const tt = t - k * 0.08;
      return Math.sin(2 * Math.PI * notes[k] * t) * 0.45 * env(tt, 0.004, k === 3 ? 0.18 : 0.06);
    }),
  'rush-bad': (ctx) => {
    const a = sweep(392, 196, 0.4, square);
    return clip(ctx, 0.45, (t) => a(t) * 0.35 * env(t, 0.005, 0.18));
  },
  'rush-whoosh': (ctx) => {
    const n = lowNoise(0.06);
    return clip(ctx, 0.35, (t) => n() * 1.4 * Math.sin(Math.PI * Math.min(1, t / 0.35)));
  },
  // A power-up (a better gun, a helicopter).
  'rush-power': (ctx) => {
    const a = sweep(300, 1400, 0.45);
    const b = sweep(450, 2100, 0.45);
    return clip(ctx, 0.55, (t) => (a(t) * 0.4 + b(t) * 0.2) * env(t, 0.01, 0.25));
  },
  // Abilities.
  'rush-slow': (ctx) => {
    const a = sweep(900, 120, 0.9);
    const n = lowNoise(0.05);
    return clip(ctx, 1, (t) => (a(t) * 0.4 + n() * 0.6) * env(t, 0.02, 0.4));
  },
  'rush-warp': (ctx) => {
    const a = sweep(120, 1800, 0.7);
    return clip(ctx, 0.8, (t) => a(t) * (0.5 + 0.5 * Math.sin(t * 60)) * 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.8)));
  },
  'rush-peek': (ctx) =>
    clip(ctx, 0.6, (t) => {
      const k = Math.floor(t / 0.09);
      const f = [1568, 2093, 1760, 2349, 2637, 3136, 2793][k % 7];
      return Math.sin(2 * Math.PI * f * t) * 0.3 * env(t - k * 0.09, 0.002, 0.05);
    }),
  // Three minutes played: a clear bell, three strikes (ding, ding, dong), unlike anything else in the game.
  'rush-bell': (ctx) => {
    const strikes = [
      [0, 1318.5],
      [0.32, 1318.5],
      [0.64, 987.77],
    ];
    const partials = [
      [1, 0.42, 1.1],
      [2, 0.2, 0.6],
      [2.76, 0.16, 0.4],
      [5.4, 0.07, 0.18],
    ];
    return clip(ctx, 2.2, (t) =>
      strikes.reduce((s, [at, f]) => (t < at ? s : s + partials.reduce((p, [k, a, d]) => p + Math.sin(2 * Math.PI * f * k * (t - at)) * a * env(t - at, 0.002, d), 0)), 0),
    );
  },
  // Double damage: a deep charge rising, and a burst at the top.
  'rush-double': (ctx) => {
    const a = sweep(80, 420, 0.5, saw);
    const b = sweep(160, 840, 0.5);
    const n = lowNoise(0.2);
    return clip(ctx, 0.85, (t) => (t < 0.5 ? (a(t) * 0.35 + b(t) * 0.2) * (t / 0.5) : n() * 0.9 * env(t - 0.5, 0.005, 0.12) + b(t) * 0.25 * env(t - 0.5, 0.005, 0.2)));
  },
  'rush-magic': (ctx) =>
    clip(ctx, 0.9, (t) => [880, 1174.66, 1567.98].reduce((s, f, i) => s + Math.sin(2 * Math.PI * f * t) * 0.22 * env(t - i * 0.1, 0.003, 0.3) * (t >= i * 0.1 ? 1 : 0), 0)),
  // The boss: a roar, and a bite.
  'rush-roar': (ctx) => {
    const a = sweep(110, 70, 1.1, saw);
    const n = lowNoise(0.1);
    return clip(ctx, 1.2, (t) => (a(t) * 0.45 * (0.7 + 0.3 * Math.sin(t * 38)) + n() * 0.6) * env(t, 0.06, 0.45));
  },
  'rush-bite': (ctx) => {
    const a = sweep(160, 60, 0.12);
    return clip(ctx, 0.18, (t) => (a(t) * 0.8 + noise() * 0.3) * env(t, 0.003, 0.05));
  },
  // A wave won, and the race lost.
  'rush-wave': (ctx) =>
    clip(ctx, 1, (t) => {
      const notes = [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36]];
      return notes.reduce((s, [f, at]) => s + (t >= at ? square(2 * Math.PI * f * t) * 0.25 * env(t - at, 0.005, at === 0.36 ? 0.35 : 0.1) : 0), 0);
    }),
  'rush-lose': (ctx) =>
    clip(ctx, 1.1, (t) => {
      const notes = [[392, 0], [349.23, 0.22], [311.13, 0.44], [261.63, 0.66]];
      return notes.reduce((s, [f, at]) => s + (t >= at ? Math.sin(2 * Math.PI * f * t) * 0.35 * env(t - at, 0.01, 0.2) : 0), 0);
    }),
};

// ---- the instruments: each made at A (220 Hz) and played at the note of the moment (ui/sound.js playOnBeat).
const A = 220;
const tone = (f, shape = Math.sin) => (t) => shape(2 * Math.PI * f * t);
Object.assign(SOUNDS, {
  // A plucked note (the pistol and the rifle): bright at first, then round.
  'rush-n-pluck': (ctx) => {
    const sq = tone(A, square);
    const s2 = tone(A * 2);
    return clip(ctx, 0.3, (t) => (sq(t) * 0.45 * env(t, 0.002, 0.05) + Math.sin(2 * Math.PI * A * t) * 0.5 * env(t, 0.002, 0.14) + s2(t) * 0.15 * env(t, 0.002, 0.06)) * 0.9);
  },
  // A stab: root, fifth and octave at once, with a burst of noise (the shotgun).
  'rush-n-stab': (ctx) => {
    const n = lowNoise(0.5);
    return clip(ctx, 0.35, (t) => ([1, 1.5, 2].reduce((s, k) => s + saw((2 * Math.PI * A * k * t) % (2 * Math.PI)) * 0.18, 0) + n() * 0.35 * env(t, 0.001, 0.03)) * env(t, 0.003, 0.11));
  },
  // A short blip (the minigun: many, quick).
  'rush-n-blip': (ctx) => clip(ctx, 0.09, (t) => (Math.sin(2 * Math.PI * A * t) * 0.6 + square(2 * Math.PI * A * 2 * t) * 0.15) * env(t, 0.001, 0.03)),
  // A deep bass (rockets, meteors, and the boss's own voice).
  'rush-n-bass': (ctx) =>
    clip(ctx, 0.6, (t) => Math.tanh((Math.sin(2 * Math.PI * A * t) * 1.1 + saw((2 * Math.PI * A * t) % (2 * Math.PI)) * 0.45) * 1.4) * 0.55 * env(t, 0.006, 0.22)),
  // A laser zap that lands on its note (the laser, the railgun).
  'rush-n-zap': (ctx) => {
    const z = sweep(A * 3, A, 0.03);
    return clip(ctx, 0.22, (t) => (t < 0.03 ? z(t) : Math.sin(2 * Math.PI * A * t)) * 0.55 * env(t, 0.002, 0.08));
  },
  // A wobbling note (plasma).
  'rush-n-wobble': (ctx) => {
    let ph = 0;
    let last = 0;
    return clip(ctx, 0.3, (t) => {
      ph += 2 * Math.PI * A * (1 + 0.02 * Math.sin(t * 60)) * (t - last);
      last = t;
      return square(ph) * 0.4 * env(t, 0.004, 0.1);
    });
  },
  // A bell (lightning, ice, and a shot in a monster's middle).
  'rush-n-bell': (ctx) =>
    clip(ctx, 0.6, (t) => [[1, 0.4, 0.3], [2, 0.18, 0.18], [2.76, 0.12, 0.1], [5.4, 0.05, 0.05]].reduce((s, [k, a, d]) => s + Math.sin(2 * Math.PI * A * k * t) * a * env(t, 0.002, d), 0)),
});

for (const [name, make] of Object.entries(SOUNDS)) synthSound(name, make);

/** Each gun's voice, and how many octaves up or down it plays (by GUNS order). */
export const GUN_NOTES = [
  ['rush-n-pluck', 0],
  ['rush-n-pluck', 1],
  ['rush-n-stab', 0],
  ['rush-n-blip', 1],
  ['rush-n-bass', -1],
  ['rush-n-zap', 1],
  ['rush-n-wobble', 0],
  ['rush-n-bell', 1],
  ['rush-n-bell', 1],
  ['rush-n-zap', 0],
  ['rush-n-bass', -1],
];

/** Each gun's shot sound. */
export const GUN_SOUNDS = ['rush-pistol', 'rush-rifle', 'rush-shotgun', 'rush-minigun', 'rush-rocket', 'rush-laser', 'rush-plasma', 'rush-tesla', 'rush-freeze', 'rush-railgun', 'rush-meteor'];
