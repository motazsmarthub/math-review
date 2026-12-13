// Matching names without AI: «سالم الكندري» (a photo, a Teams file, a name a boy typed) → «سالم أحمد يوسف الكندري» (the class list).
// Arabic is written in many ways (أ/ا، ة/ه، ى/ي، «عبد الله»/«عبدالله»، tashkeel), so names are normalised first; then words are compared:
// the first name and the family name count most, the middle names add, and an extra word that is not in his name counts against.
// Each match says how sure it is; the teacher confirms everything at once and fixes only the doubtful ones.
import { pupilsOf, S } from './store.js';

export function normName(s) {
  return String(s || '')
    .replace(/[ً-ْٰـ]/g, '')            // tashkeel, tatweel
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[‌-‏‪-‮⁦-⁩]/g, '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[^؀-ۿa-zA-Z0-9\s]/g, ' ')
    .replace(/(^|\s)(عبد|ابو)\s+/g, '$1$2')                  // «عبد الله» = «عبدالله» (\b does not work with Arabic letters)
    .replace(/\s+/g, ' ').trim();
}
const words = s => normName(s).split(' ').filter(w => w && !['بن', 'ابن', 'بنت', 'ال'].includes(w));
const strip = w => w.length > 3 && w[0] === 'و' ? w.slice(1) : w;            // «وخالد»
const noAl = w => w.replace(/^ال/, '');
function lev(a, b) {                                                          // small typing slips
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function same(a, b) {
  a = strip(a); if (a === b) return 1;
  if (noAl(a) === noAl(b) && noAl(a).length >= 3) return 0.95;               // «الكندري» / «كندري»
  if (a.length >= 4 && b.length >= 4 && lev(a, b) <= 1) return 0.8;           // one letter off
  return 0;
}

// how well a written name fits one pupil (0–100)
export function score(written, p) {
  const Q = words(written); if (!Q.length) return 0;
  const F = words(p.name), N = p.nick ? words(p.nick) : null;
  if (N && N.length && Q.join(' ') === N.join(' ')) return 96;
  if (Q.join(' ') === F.join(' ')) return 100;
  const first = same(Q[0], F[0]), fam = Math.max(...Q.slice(1).map(q => same(q, F[F.length - 1])), 0);
  let s = 45 * first + 40 * fam;
  let used = new Set([0]), extra = 0, mid = 0;
  for (let i = 1; i < Q.length; i++) {
    let best = 0, at = -1;
    for (let j = 1; j < F.length; j++) { const v = same(Q[i], F[j]); if (v > best) { best = v; at = j; } }
    if (best) { if (at !== F.length - 1) mid += best; used.add(at); } else extra++;
  }
  s += Math.min(15, 8 * mid) - 18 * extra;
  if (Q.length === 1) s = first ? 55 : (same(Q[0], F[F.length - 1]) ? 50 : 0);   // a single word: never sure alone
  return Math.max(0, Math.min(99, Math.round(s)));
}

// match a list of written names to one class (or all classes); one pupil is never given to two names
// returns [{i, text, pid|null, score, conf: 'sure'|'maybe'|'none', alts:[{pid, score}]}]
export function matchNames(texts, cls) {
  const ps = cls ? pupilsOf(cls) : S.pupils.filter(p => !p.gone);
  const cand = texts.map((text, i) => {
    const sc = ps.map(p => ({ pid: p.id, score: score(text, p) })).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
    return { i, text, sc };
  });
  // greedy: the surest pairs first
  const pairs = [];
  for (const c of cand) for (const x of c.sc.slice(0, 6)) pairs.push({ c, x });
  pairs.sort((a, b) => b.x.score - a.x.score);
  const takenP = new Set(), out = cand.map(c => ({ i: c.i, text: c.text, pid: null, score: 0, conf: 'none', alts: c.sc.slice(0, 5) }));
  for (const { c, x } of pairs) {
    const o = out[c.i]; if (o.pid || takenP.has(x.pid)) continue;
    o.pid = x.pid; o.score = x.score; takenP.add(x.pid);
    const second = c.sc.find(y => y.pid !== x.pid);
    const margin = x.score - (second ? second.score : 0);
    o.conf = x.score >= 80 && margin >= 15 ? 'sure' : x.score >= 50 ? 'maybe' : 'none';
    if (o.conf === 'none') { o.pid = null; takenP.delete(x.pid); }
  }
  return out;
}

// which class does a written class name mean? «٦ / ١»، «6-1»، «ف 6ـ1»، «سادس 1» → '6-1'
export function guessClass(text) {
  const t = normName(text).replace(/سادس/, '6').replace(/سابع/, '7').replace(/ثامن/, '8').replace(/تاسع/, '9');
  const m = t.match(/(\d+)\D+(\d+)/); if (!m) return null;
  const id = m[1] + '-' + m[2];
  return S.classes.some(c => c.id === id) ? id : null;
}
