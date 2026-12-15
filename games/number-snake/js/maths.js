// The maths of the two number events (DESIGN.md section 5): the rules of the number rain and the cards of the
// number duel. Number sizes follow the book (handover/from-sessions/g6-book-number-ranges.md).
// No drawing here: a value is { v, kind: 'int' | 'dec' | 'frac', n, d, text }.
import { W, ar, arInt, arDec, fill } from './words.js';

// `html` is how the value is written inside a sentence: a fraction is always stacked with its bar (never «٢/٥»,
// which an Arabic reader could take either way round).
export const int = (x) => ({ v: x, kind: 'int', text: arInt(x), html: arInt(x) });
export const dec = (x) => ({ v: x, kind: 'dec', text: arDec(x), html: arDec(x) });
export const frac = (n, d) => ({ v: n / d, kind: 'frac', n, d, text: `${ar(n)}/${ar(d)}`, html: `<span class="sn-fr"><b>${ar(n)}</b><i>${ar(d)}</i></span>` });

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const isPrime = (x) => {
  if (x < 2) return false;
  for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
  return true;
};

/**
 * One rule for a number rain. Returns { title, make() }, where make() gives one fruit:
 * { val, ok, why } (why = the reason shown when a wrong fruit is eaten, with the fruit's own number).
 */
export function rainRule(grade, rng, last, weak = null) {
  // how often each rule comes when nothing is known about the pupil
  const base = grade === '7' ? { less: 3, div: 1, prime: 1, mul: 1 } : { mul: 2, fac: 1, prime: 1, div: 1, bigHalf: 1 };
  // A rule whose lesson is weak for this pupil comes more often (weak[rule] = 0 strong … 1 weak, 0.5 unknown;
  // with no `weak` at all every rule keeps its plain share). Never the same rule twice in a row.
  const weight = (k) => base[k] * (0.6 + 2 * (weak && Number.isFinite(weak[k]) ? weak[k] : 0.5));
  const kinds = Object.keys(base).filter((k) => k !== last);
  let roll = rng() * kinds.reduce((sum, k) => sum + weight(k), 0);
  let kind = kinds[kinds.length - 1];
  for (const k of kinds) {
    roll -= weight(k);
    if (roll < 0) {
      kind = k;
      break;
    }
  }

  const build = (title, rights, wrongs, why) => ({
    kind,
    title,
    make(wantRight) {
      const ok = wantRight ?? rng() < 0.5;
      const val = pick(rng, ok ? rights : wrongs);
      return { val, ok, why: ok ? '' : why(val) };
    },
  });

  if (kind === 'mul') {
    const n = pick(rng, range(2, 9));
    const rights = range(2, Math.floor(60 / n)).map((k) => int(n * k));
    // wrong ones are near misses first: one or two away from a multiple
    const wrongs = range(n + 1, 60)
      .filter((x) => x % n !== 0 && (x % n === 1 || x % n === n - 1 || x % n === 2))
      .map(int);
    return build(fill(W.rainMul, { n: ar(n) }), rights, wrongs, (val) => fill(W.whyMul, { x: val.html, n: ar(n) }));
  }
  if (kind === 'fac') {
    const N = pick(rng, [12, 18, 20, 24, 30, 36]);
    const rights = range(1, N).filter((x) => N % x === 0).map(int);
    const wrongs = range(2, N - 1).filter((x) => N % x !== 0).map(int);
    return build(fill(W.rainFac, { n: ar(N) }), rights, wrongs, (val) => fill(W.whyFac, { x: val.html, n: ar(N) }));
  }
  if (kind === 'prime') {
    const rights = range(2, 50).filter(isPrime).map(int);
    // wrong ones that look prime: 1 and the odd numbers that are not prime
    const wrongs = [1, 9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 4, 6, 8, 10, 12, 14].map(int);
    return build(W.rainPrime, rights, wrongs, (val) => fill(W.whyPrime, { x: val.html }));
  }
  if (kind === 'div') {
    const n = pick(rng, [2, 3, 4, 5, 6, 9, 10]);
    const all = range(12, 480);
    const rights = all.filter((x) => x % n === 0).map(int);
    const wrongs = all.filter((x) => x % n !== 0 && (x % n === 1 || x % n === n - 1 || n > 4)).map(int);
    return build(fill(W.rainDiv, { n: ar(n) }), rights, wrongs, (val) => fill(W.whyDiv, { x: val.html, n: ar(n) }));
  }
  if (kind === 'bigHalf') {
    const all = [];
    for (const d of [3, 4, 5, 6, 8, 10, 12]) for (let n = 1; n < d; n++) all.push(frac(n, d));
    const rights = all.filter((f) => f.v > 0.5);
    const wrongs = all.filter((f) => f.v <= 0.5);
    return build(W.rainBigHalf, rights, wrongs, (val) => fill(W.whyBigHalf, { x: val.html }));
  }
  // 'less' (grade 7): whole numbers smaller than a negative number; the trap is ⁻٣ against ⁻٥
  const n = pick(rng, range(-9, -2));
  const rights = range(-12, n - 1).map(int);
  const wrongs = [...range(n, -1), ...range(n, -1), ...range(0, 12)].map(int);
  return build(fill(W.rainLess, { n: arInt(n) }), rights, wrongs, (val) => fill(W.whyLess, { x: val.html, n: arInt(n) }));
}

/** All the values a duel card can show, by grade. */
function duelPool(grade) {
  if (grade === '7') return range(-12, 12).map(int);
  const pool = [];
  for (const d of [2, 3, 4, 5, 6, 8, 10, 12]) for (let n = 1; n < d; n++) pool.push(frac(n, d));
  for (const x of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.25, 0.75]) pool.push(dec(x));
  return pool;
}

/**
 * Cards for `count` snakes. The first card (the pupil's) sits near the middle, so there are both smaller and
 * bigger rivals. Values are mostly different; an equal pair (½ and ٢/٤) may happen now and then.
 */
export function dealCards(count, grade, rng) {
  const pool = duelPool(grade);
  const cards = [];
  const seen = new Set();
  let guard = 0;
  while (cards.length < count && guard++ < 500) {
    const c = pick(rng, pool);
    const key = c.v.toFixed(4);
    if (seen.has(key) && rng() > 0.12) continue;
    seen.add(key);
    cards.push(c);
  }
  const sorted = [...cards].sort((a, b) => a.v - b.v);
  const mine = sorted[Math.floor(sorted.length * (0.4 + rng() * 0.2))];
  // (only ONE copy of the pupil's card is taken out: the same value may be on the table twice)
  const rest = [...cards];
  rest.splice(rest.indexOf(mine), 1);
  return [mine, ...rest];
}

/** A new card for one snake, different from the one it has. */
export function newCard(grade, rng, old) {
  const pool = duelPool(grade).filter((c) => !old || Math.abs(c.v - old.v) > 1e-9);
  return pick(rng, pool);
}
