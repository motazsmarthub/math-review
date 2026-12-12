// Sums for the game challenges: exact numbers (fractions kept as fractions, so 0.1 + 0.2 is
// never 0.30000000000000004), sums made to fit a level of difficulty and the kinds of operation
// the player picked, worked out step by step (for "simplify"), and drawn the way school books
// write them: in English left to right; in Arabic right to left, with Arabic-Indic digits, the
// root sign mirrored and a power's exponent at the top left.
//
// Every step of every sum stays a whole or simple number, zero or more: no subtraction goes below
// zero, no division leaves a remainder it shouldn't, every root is of a perfect square.

// ---- exact numbers ---------------------------------------------------------------------------
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A fraction n/d in lowest terms (d > 0). */
export function q(n, d = 1) {
  if (d < 0) (n = -n), (d = -d);
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}
const add = (a, b) => q(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a, b) => q(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a, b) => q(a.n * b.n, a.d * b.d);
const div = (a, b) => (b.n === 0 ? null : q(a.n * b.d, a.d * b.n));
export const isWhole = (v) => v.d === 1;
export const toNumber = (v) => v.n / v.d;
/** Can it be written with one decimal place (2.5, 0.3)? */
const oneDecimal = (v) => 10 % v.d === 0;

// ---- sums: a small tree ------------------------------------------------------------------------
// { t: 'num', v, dec }  a number (dec: written as a decimal, e.g. 2.5)
// { t: 'frac', v }      a fraction, written stacked
// { t: 'sqrt', r }      √r (r a perfect square)
// { t: 'pow', b, e }    b to the power e
// { t: 'bin', op, a, b } a op b, op one of + − × ÷
// { t: 'par', e }       (e)
const PREC = { '+': 1, '−': 1, '×': 2, '÷': 2 };

/** Its value, or null if any step breaks the rules (below zero, by zero, not a perfect square). */
export function evaluate(e) {
  switch (e.t) {
    case 'num':
    case 'frac':
      return e.v;
    case 'sqrt': {
      const s = Math.round(Math.sqrt(e.r));
      return s * s === e.r ? q(s) : null;
    }
    case 'pow':
      return q(e.b ** e.e);
    case 'par':
      return evaluate(e.e);
    case 'bin': {
      const a = evaluate(e.a);
      const b = evaluate(e.b);
      if (!a || !b) return null;
      const v = e.op === '+' ? add(a, b) : e.op === '−' ? sub(a, b) : e.op === '×' ? mul(a, b) : div(a, b);
      return v && v.n >= 0 ? v : null;
    }
  }
  return null;
}

/** Every value along the way (to check each step is a number this level allows). */
function steps(e, out = []) {
  if (e.t === 'bin') {
    steps(e.a, out);
    steps(e.b, out);
    out.push(evaluate(e));
  } else if (e.t === 'par') steps(e.e, out);
  return out;
}

/** A number for a value: whole, one decimal place, or a fraction. */
export function numberNode(v, preferDecimal = true) {
  if (isWhole(v)) return { t: 'num', v };
  if (preferDecimal && oneDecimal(v)) return { t: 'num', v, dec: true };
  return { t: 'frac', v };
}

const isAtom = (e) => e.t === 'num' || e.t === 'frac' || e.t === 'sqrt' || e.t === 'pow';
/** Is there anything left to work out? */
export const isCompound = (e) => !(e.t === 'num' || e.t === 'frac');

/**
 * One step of working it out, the way it's taught: the innermost brackets first; within them (or
 * with none) powers and roots, then × and ÷ left to right, then + and − left to right. Returns a
 * new tree (the same one if there's nothing left to do).
 */
export function simplifyStep(e) {
  const decimals = hasDecimal(e);
  // Brackets: the deepest one that still holds a sum.
  const deepest = findDeepestPar(e);
  if (deepest) {
    const inner = deepest.e;
    const next = isCompound(inner) ? stepFlat(inner, decimals) : inner;
    const done = !isCompound(next) ? next : { t: 'par', e: next };
    return replace(e, deepest, done.t === 'par' && !isCompound(done.e) ? done.e : done);
  }
  return stepFlat(e, decimals);
}
function hasDecimal(e) {
  if (e.t === 'num') return !!e.dec;
  if (e.t === 'bin') return hasDecimal(e.a) || hasDecimal(e.b);
  if (e.t === 'par') return hasDecimal(e.e);
  return false;
}
function findDeepestPar(e, depth = 0, best = { node: null, depth: -1 }) {
  if (e.t === 'par') {
    if (isCompound(e.e) && depth > best.depth) (best.node = e), (best.depth = depth);
    findDeepestPar(e.e, depth + 1, best);
  } else if (e.t === 'bin') {
    findDeepestPar(e.a, depth, best);
    findDeepestPar(e.b, depth, best);
  }
  return depth === 0 ? best.node : null;
}
function replace(e, target, by) {
  if (e === target) return by;
  if (e.t === 'bin') return { ...e, a: replace(e.a, target, by), b: replace(e.b, target, by) };
  if (e.t === 'par') return { ...e, e: replace(e.e, target, by) };
  return e;
}
/** One step with no brackets left to open: a power or root, else × ÷, else + −. */
function stepFlat(e, decimals) {
  const atoms = [];
  const walk = (n) => {
    if (n.t === 'sqrt' || n.t === 'pow') atoms.push(n);
    else if (n.t === 'bin') walk(n.a), walk(n.b);
  };
  walk(e);
  if (atoms.length) return replace(e, atoms[0], numberNode(evaluate(atoms[0]), decimals));
  for (const level of [2, 1]) {
    const found = firstOp(e, level);
    if (found) return replace(e, found, numberNode(evaluate(found), decimals));
  }
  return e;
}
/** The leftmost operation of this precedence whose two sides are plain numbers. */
function firstOp(e, level) {
  if (e.t !== 'bin') return null;
  const left = firstOp(e.a, level);
  if (left) return left;
  if (PREC[e.op] === level && !isCompound(e.a) && !isCompound(e.b)) return e;
  return firstOp(e.b, level);
}

// ---- making sums -------------------------------------------------------------------------------
/**
 * How hard a wave's sums are:
 *   0  one number                         (waves 1-19)
 *   1  two numbers, one operation          (20-39)
 *   2  three numbers, brackets, order      (40-59)
 *   3  as 2, with one-decimal numbers      (60-79)
 *   4  as 2, with fractions                (80 on)
 * Within each, the numbers grow slowly with the waves.
 */
export const stageOf = (wave) => (wave < 20 ? 0 : wave < 40 ? 1 : wave < 60 ? 2 : wave < 80 ? 3 : 4);

const SQUARES = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];

/** The groups the player ticked: 'add' (+ −), 'mul' (× ÷), 'pow' (√ and powers). */
function opsOf(groups) {
  const inner = [];
  if (groups.includes('add')) inner.push('+', '−');
  if (groups.includes('mul')) inner.push('×', '÷');
  return inner;
}

function atom(rand, stage, wave, groups) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  // Only roots and powers picked: every number is one.
  const kinds = groups.length === 1 && groups[0] === 'pow' ? [] : ['int'];
  if (groups.includes('pow')) kinds.push('sqrt', 'pow');
  if (stage === 3) kinds.push('dec', 'dec');
  if (stage >= 4) kinds.push('frac', 'frac');
  const kind = pick(kinds);
  const top = Math.min(30, 5 + Math.floor(wave / 3));
  if (kind === 'sqrt') return { t: 'sqrt', r: pick(SQUARES.slice(0, Math.min(SQUARES.length, 3 + Math.floor(wave / 10)))) };
  if (kind === 'pow') {
    // Squares first; cubes from wave 30.
    const e = wave >= 30 && rand() < 0.3 ? 3 : 2;
    const b = 2 + Math.floor(rand() * (e === 2 ? Math.min(9, 2 + Math.floor(wave / 10)) : 3));
    return { t: 'pow', b, e };
  }
  if (kind === 'dec') return { t: 'num', v: q(5 + Math.floor(rand() * 60), 10), dec: true };
  if (kind === 'frac') {
    // A real fraction: never one that's a whole number (no 4/2, no 3/3).
    const d = 2 + Math.floor(rand() * 7);
    let n = 1 + Math.floor(rand() * (d * 2 - 1));
    if (n % d === 0) n += 1;
    return { t: 'frac', v: q(n, d) };
  }
  return { t: 'num', v: q(1 + Math.floor(rand() * top)) };
}

/** Brackets where the order of operations needs them (and never more). */
function bin(op, a, b) {
  const wrap = (x, right) => (x.t === 'bin' && (PREC[x.op] < PREC[op] || (right && PREC[x.op] === PREC[op] && (op === '−' || op === '÷'))) ? { t: 'par', e: x } : x);
  return { t: 'bin', op, a: wrap(a, false), b: wrap(b, true) };
}

function operand(rand, stage, wave, groups) {
  const ops = opsOf(groups);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const a = () => atom(rand, stage, wave, groups);
  if (stage === 0 || !ops.length) return a();
  if (stage === 1) return bin(pick(ops), a(), a());
  // Three numbers: either brackets that change the order, or plain order of operations.
  const o1 = pick(ops);
  const o2 = pick(ops);
  if (rand() < 0.55) {
    const inner = bin(o1, a(), a());
    return rand() < 0.5 ? bin(o2, inner, a()) : bin(o2, a(), inner);
  }
  // No brackets: the tree follows the order of operations (× ÷ before + −, else left to right),
  // so what's written is what's worked out.
  return PREC[o2] > PREC[o1] ? bin(o1, a(), bin(o2, a(), a())) : bin(o2, bin(o1, a(), a()), a());
}

/** No step that does nothing: × 1, ÷ 1, + 0 (they teach nothing). */
function pointless(e) {
  if (e.t === 'par') return pointless(e.e);
  if (e.t !== 'bin') return false;
  const a = evaluate(e.a);
  const b = evaluate(e.b);
  if (!a || !b) return true;
  const one = (v) => v.n === v.d;
  if ((e.op === '×' && (one(a) || one(b))) || (e.op === '÷' && one(b))) return true;
  if ((e.op === '+' || e.op === '−') && (a.n === 0 || b.n === 0)) return true;
  return pointless(e.a) || pointless(e.b);
}

/** Does every step give a number this stage allows? */
function fits(e, stage) {
  if (pointless(e)) return false;
  for (const v of steps(e)) {
    if (!v) return false;
    if (stage < 3 && !isWhole(v)) return false;
    if (stage === 3 && !oneDecimal(v)) return false;
    if (stage >= 4 && v.d > 12) return false;
    if (toNumber(v) > 400) return false;
  }
  return !!evaluate(e);
}

/**
 * A gate: what it does to the team (`lead`: + − × ÷) and by how much (`expr`, a sum).
 * + and − take a whole amount; × a whole, decimal or fraction (it may shrink the team); ÷ a
 * whole number from 2.
 */
export function makeGate(rand, wave, groups) {
  const stage = stageOf(wave);
  const leads = [];
  if (groups.includes('add') || !groups.includes('mul')) leads.push('+', '+', '−', '−');
  if (groups.includes('mul')) leads.push('×', '×', '÷');
  const cap = 10 + wave * 4;
  for (let tries = 0; tries < 400; tries++) {
    const lead = leads[Math.floor(rand() * leads.length)];
    const expr = operand(rand, stage, wave, groups);
    if (!fits(expr, stage)) continue;
    const v = evaluate(expr);
    const n = toNumber(v);
    if ((lead === '+' || lead === '−') && (!isWhole(v) || n < 1 || n > cap)) continue;
    if (lead === '×' && (n < 0.5 || n > 4 || n === 1 || v.d > 6 || (isWhole(v) && n < 2))) continue;
    if (lead === '÷' && (!isWhole(v) || n < 2 || n > (wave < 20 ? 3 : 6))) continue;
    if (lead === '×' && wave < 20 && n > 3) continue;
    return { lead, expr, v };
  }
  // (Nothing fitted: a plain one.)
  return { lead: '+', expr: { t: 'num', v: q(5) }, v: q(5) };
}

/** What a gate makes of a team of `n`. */
export function applyGate(n, g) {
  const v = toNumber(evaluate(g.expr));
  if (g.lead === '+') return n + v;
  if (g.lead === '−') return Math.max(0, n - v);
  if (g.lead === '×') return Math.floor(n * v + 1e-9);
  return Math.floor(n / v + 1e-9);
}

// ---- drawing sums ------------------------------------------------------------------------------
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const digits = (s, ar) => (ar ? s.replace(/\d/g, (d) => AR_DIGITS[d]).replace('.', '٫') : s);
/** A number as text: whole or one decimal place. */
function numText(v, ar) {
  const s = isWhole(v) ? String(v.n) : (v.n / v.d).toFixed(1);
  return digits(s, ar);
}

/**
 * The pieces of a sum in reading order: text, a stacked fraction, a root or a power. The gate's
 * own operation leads.
 */
function pieces(e, out = []) {
  switch (e.t) {
    case 'num':
      out.push({ k: 'num', v: e.v });
      break;
    case 'frac':
      out.push({ k: 'frac', v: e.v });
      break;
    case 'sqrt':
      out.push({ k: 'sqrt', r: e.r });
      break;
    case 'pow':
      out.push({ k: 'pow', b: e.b, e: e.e });
      break;
    case 'par':
      out.push({ k: 'open' });
      pieces(e.e, out);
      out.push({ k: 'close' });
      break;
    case 'bin':
      pieces(e.a, out);
      out.push({ k: 'op', op: e.op });
      pieces(e.b, out);
      break;
  }
  return out;
}

/**
 * Draws a gate's sum centred at (x, y), fitting `maxW` (it shrinks to fit). `ar`: Arabic notation
 * (right to left). `style`: { size, fill, stroke, font }. Returns the width drawn.
 */
export function drawSum(ctx, lead, expr, x, y, maxW, ar, style) {
  const list = lead ? [{ k: 'op', op: lead, lead: true }, ...pieces(expr)] : pieces(expr); // (no lead: a sum on its own)
  let size = style.size;
  let w = measureAll(ctx, list, size, ar, style.font);
  if (w > maxW) {
    size = Math.max(10, Math.floor((size * maxW) / w));
    w = measureAll(ctx, list, size, ar, style.font);
  }
  const order = ar ? [...list].reverse() : list;
  let at = x - w / 2;
  for (const p of order) {
    const pw = measure(ctx, p, size, ar, style.font);
    paint(ctx, p, at, y, pw, size, ar, style);
    at += pw;
  }
  return w;
}

const GAP = 0.18; // space around operations, in font sizes
function measureAll(ctx, list, size, ar, font) {
  return list.reduce((w, p) => w + measure(ctx, p, size, ar, font), 0);
}
function textW(ctx, s, size, font) {
  ctx.font = `800 ${size}px ${font}`;
  return ctx.measureText(s).width;
}
function measure(ctx, p, size, ar, font) {
  switch (p.k) {
    case 'num':
      return textW(ctx, numText(p.v, ar), size, font) + size * 0.06;
    case 'op':
      return size * OP_W + size * GAP * (p.lead ? 1.2 : 2);
    case 'open':
    case 'close':
      return textW(ctx, '(', size, font) + size * 0.06;
    case 'frac': {
      const s = size * 0.62;
      return Math.max(textW(ctx, digits(String(p.v.n), ar), s, font), textW(ctx, digits(String(p.v.d), ar), s, font)) + size * 0.3;
    }
    case 'sqrt':
      return size * 0.62 + textW(ctx, digits(String(p.r), ar), size, font) + size * 0.12;
    case 'pow':
      return textW(ctx, digits(String(p.b), ar), size, font) + textW(ctx, digits(String(p.e), ar), size * 0.58, font) + size * 0.06;
  }
  return 0;
}

function write(ctx, s, x, y, size, style, align = 'center') {
  ctx.direction = 'ltr';
  ctx.font = `800 ${size}px ${style.font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(2.5, size * 0.2);
  ctx.strokeStyle = style.stroke;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = style.fill;
  ctx.fillText(s, x, y);
}

/** A line with an outline under it (the fraction bar, the root's bar). */
function line(ctx, pts, size, style) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, c] of [
    [Math.max(4, size * 0.2), style.stroke],
    [Math.max(2, size * 0.08), style.fill],
  ]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  }
}

/**
 * An operation sign, drawn rather than written so the four can't be mistaken for one another at
 * a glance (a font's + and ÷ look alike when small or moving fast): thick strokes, and ÷ with two
 * big dots set well apart from its bar.
 */
const OP_W = 0.78; // width of a sign, in font sizes
function drawOp(ctx, op, cx, cy, size, style) {
  const half = size * 0.3;
  const thick = Math.max(3, size * 0.15);
  const lines =
    op === '+' ? [[[cx - half, cy], [cx + half, cy]], [[cx, cy - half], [cx, cy + half]]]
    : op === '−' ? [[[cx - half, cy], [cx + half, cy]]]
    : op === '×' ? [[[cx - half * 0.78, cy - half * 0.78], [cx + half * 0.78, cy + half * 0.78]], [[cx + half * 0.78, cy - half * 0.78], [cx - half * 0.78, cy + half * 0.78]]]
    : [[[cx - half, cy], [cx + half, cy]]];
  const dots = op === '÷' ? [[cx, cy - half * 0.82], [cx, cy + half * 0.82]] : [];
  ctx.lineCap = 'round';
  for (const [width, colour] of [
    [thick + Math.max(3, size * 0.14), style.stroke],
    [thick, style.fill],
  ]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    for (const [[x0, y0], [x1, y1]] of lines) {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.fillStyle = colour;
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, width * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paint(ctx, p, x, y, w, size, ar, style) {
  const mid = x + w / 2;
  switch (p.k) {
    case 'num':
      return write(ctx, numText(p.v, ar), mid, y, size, style);
    case 'op':
      return drawOp(ctx, p.op, mid, y, size, style);
    case 'open':
    case 'close': {
      // Brackets face inwards: in Arabic the sum runs right to left, so they're mirrored.
      const opening = p.k === 'open' !== ar;
      return write(ctx, opening ? '(' : ')', mid, y - size * 0.04, size, style);
    }
    case 'frac': {
      const s = size * 0.62;
      write(ctx, digits(String(p.v.n), ar), mid, y - s * 0.62, s, style);
      write(ctx, digits(String(p.v.d), ar), mid, y + s * 0.66, s, style);
      return line(ctx, [
        [x + size * 0.1, y],
        [x + w - size * 0.1, y],
      ], size, style);
    }
    case 'sqrt': {
      // The root sign: a tick, a long stroke up, and a bar over the number. Mirrored in Arabic.
      const r = digits(String(p.r), ar);
      const tw = textW(ctx, r, size, style.font);
      const signW = size * 0.62;
      const top = y - size * 0.62;
      const base = y + size * 0.5;
      if (!ar) {
        const sx = x + size * 0.04;
        line(ctx, [
          [sx, y + size * 0.05],
          [sx + signW * 0.22, y - size * 0.02],
          [sx + signW * 0.5, base],
          [sx + signW, top],
          [sx + signW + tw + size * 0.08, top],
        ], size, style);
        return write(ctx, r, sx + signW + tw / 2 + size * 0.04, y + size * 0.04, size, style);
      }
      const ex = x + w - size * 0.04;
      line(ctx, [
        [ex, y + size * 0.05],
        [ex - signW * 0.22, y - size * 0.02],
        [ex - signW * 0.5, base],
        [ex - signW, top],
        [ex - signW - tw - size * 0.08, top],
      ], size, style);
      return write(ctx, r, ex - signW - tw / 2 - size * 0.04, y + size * 0.04, size, style);
    }
    case 'pow': {
      // The exponent sits up on the side the number is read from: right in English, left in Arabic.
      const b = digits(String(p.b), ar);
      const e = digits(String(p.e), ar);
      const bw = textW(ctx, b, size, style.font);
      const es = size * 0.58;
      const ew = textW(ctx, e, es, style.font);
      if (!ar) {
        write(ctx, b, x + bw / 2, y, size, style);
        return write(ctx, e, x + bw + ew / 2 + size * 0.04, y - size * 0.42, es, style);
      }
      write(ctx, e, x + ew / 2, y - size * 0.42, es, style);
      return write(ctx, b, x + ew + size * 0.04 + bw / 2, y, size, style);
    }
  }
}

/** A team count after a gate, as text in the language's digits. */
export const countText = (n, ar) => digits(String(Math.round(n)), ar);
