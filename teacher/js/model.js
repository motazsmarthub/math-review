// The marks: his school's scheme, and how every number is built from records (with the reasons kept, so each mark has evidence).
import { S, live, pupil, pupilsOf } from './store.js';

export const SCHEME = [
  { id: 'part', name: 'التفاعل والمشاركة', short: 'تفاعل', max: 2, judge: true },
  { id: 'tools', name: 'الأدوات', short: 'أدوات', max: 1 },
  { id: 'hots', name: 'مهارات التفكير العليا', short: 'تفكير', max: 1, judge: true },
  { id: 'class', name: 'الواجبات الصفية', short: 'صفّي', max: 2 },
  { id: 'home', name: 'الواجبات اللاصفية', short: 'لاصفّي', max: 2 },
  { id: 'proj', name: 'المشروع', short: 'مشروع', max: 4 },
  { id: 'beh', name: 'السلوك', short: 'سلوك', max: 3, judge: true }
];
export const COL = Object.fromEntries(SCHEME.map(c => [c.id, c]));
export const BOOK_COLS = ['tools', 'class', 'home'];

export function defaultSettings() {
  return {
    teacher: '', school: '', subject: 'الرياضيات',
    termId: 't1', term: 'الفصل الدراسي الأول ٢٠٢٦/٢٠٢٧', terms: [],
    termStart: '', halfDate: '', marksDue: '',
    quizMax: 20, pass: 25, behStep: 0.5, latePen: 1, forgotStep: 0,
    sync: { url: '', key: '' },
    tvStars: false, sound: false, setup: false
  };
}

// ---------- small helpers ----------
export const r05 = x => Math.round(x * 2) / 2;                 // nearest half
export const r05up = x => Math.ceil(x * 2 - 1e-9) / 2;         // up to a half
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const today = () => new Date().toISOString().slice(0, 10);
export function dayOf(t) { const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
export function halfOf(t) {
  const hd = S.settings.halfDate;
  if (!hd) return 1;
  return dayOf(t) < hd ? 1 : 2;
}
export const curHalf = () => halfOf(new Date().toISOString());
export const evHalf = e => e.half || halfOf(e.t);

// ---------- class-wide reference numbers (cached per change) ----------
let cache = null, cacheN = -1;
function stats() {
  const sig = S.events.length * 1000 + (S._v || 0);
  if (cache && cacheN === sig) return cache;
  const c = { partN: {}, hotsN: {}, has: {} };   // partN[cls][half][pid]
  for (const e of live()) {
    const h = evHalf(e), key = e.cls + '|' + h;
    (c.has[key] = c.has[key] || {})[e.k] = true;
    if (e.k === 'part') { const m = (c.partN[key] = c.partN[key] || {}); m[e.pid] = (m[e.pid] || 0) + (e.v || 1); }
    if (e.k === 'hots') { const m = (c.hotsN[key] = c.hotsN[key] || {}); m[e.pid] = (m[e.pid] || 0) + 1; }
  }
  c.ref = {};
  for (const key in c.partN) {
    const vals = Object.values(c.partN[key]).sort((a, b) => a - b);
    const cls = key.split('|')[0], n = pupilsOf(cls).length || vals.length;
    // the boy at the 80th percentile of the WHOLE class (silent boys count as 0) gets the full mark; never fewer than 3
    const all = vals.concat(Array(Math.max(0, n - vals.length)).fill(0)).sort((a, b) => a - b);
    c.ref[key] = Math.max(3, all[Math.floor(0.8 * (all.length - 1))] || 0);
  }
  cache = c; cacheN = sig;
  return c;
}
export function bumpCache() { S._v = (S._v || 0) + 1; }

// ---------- one pupil ----------
// returns { h: {1:{col:{v, src, why[], flag}}, 2:{…}}, t1, t2, t30, quiz, t50, flags[] }
export function compute(pid) {
  const p = pupil(pid); if (!p) return null;
  const st = stats();
  const evs = live().filter(e => e.pid === pid);
  const out = { h: { 1: {}, 2: {} }, flags: [] };
  for (const h of [1, 2]) {
    const key = p.cls + '|' + h, has = st.has[key] || {}, R = out.h[h];
    const inH = evs.filter(e => evHalf(e) === h);
    // participation
    {
      const n = (st.partN[key] || {})[pid] || 0, ref = st.ref[key] || 3;
      if (has.part) R.part = { v: clamp(r05(0.5 + 1.5 * Math.min(1, n / ref)), 0.5, 2), src: 'auto', why: [`${n} مشاركة في هذا النصف ، والمرجع ${ref} (طالب في أعلى الصف)`] };
      else R.part = { v: null, src: 'none', why: ['لم تُسجَّل مشاركات في هذا النصف'] };
    }
    // HOTS
    {
      const n = (st.hotsN[key] || {})[pid] || 0;
      if (has.part || has.hots) R.hots = { v: n > 0 ? 1 : 0.5, src: 'auto', why: [n > 0 ? `${n} فكرة متميّزة` : 'لا فكرة متميّزة مسجّلة بعد'] };
      else R.hots = { v: null, src: 'none', why: ['لم يُسجَّل شيء في هذا النصف'] };
    }
    // book columns: the latest check of this half; else the other half's (flagged)
    for (const col of BOOK_COLS) {
      const mine = inH.filter(e => e.k === 'book' && e.col === col);
      if (mine.length) {
        const e = mine[mine.length - 1];
        R[col] = { v: e.v, src: 'book', why: [`فحص الكتاب ${fmtDay(e.t)}: ${e.v} من ${COL[col].max}${e.note ? ' – ' + e.note : ''}`], evs: [e.id] };
      } else {
        const other = evs.filter(e => e.k === 'book' && e.col === col && evHalf(e) !== h);
        if (other.length) { const e = other[other.length - 1]; R[col] = { v: e.v, src: 'carry', why: [`لم يُفحص في هذا النصف ؛ أُخذت درجة النصف الآخر (${fmtDay(e.t)})`], flag: 'unchecked', evs: [e.id] }; }
        else R[col] = { v: null, src: 'none', why: ['لم يُفحص الكتاب بعد'], flag: 'unchecked' };
      }
    }
    // forgetting the book/tools (evidence; takes off only if the teacher turned it on)
    {
      const f = inH.filter(e => e.k === 'forgot');
      if (f.length) {
        R.tools.why.push(`نسي الكتاب أو الأدوات ${f.length} مرّة`);
        if (S.settings.forgotStep > 0 && R.tools.v != null) R.tools.v = clamp(R.tools.v - f.length * S.settings.forgotStep, 0, 1);
      }
    }
    // homework records (evidence for «لاصفّي»)
    {
      const hw = inH.filter(e => e.k === 'hw');
      if (hw.length) { const miss = hw.filter(e => e.v === 0).length, part = hw.filter(e => e.v > 0 && e.v < 1).length; R.home.why.push(`الواجبات المسجّلة: ${hw.length} ، لم يحلّ ${miss}${part ? ' ، ناقص ' + part : ''}`); }
    }
    // project sheets
    {
      const sh = inH.filter(e => e.k === 'proj');
      if (sh.length) {
        let pts = 0, mx = 0; const why = [];
        for (const e of sh) { const late = e.late ? S.settings.latePen : 0; pts += Math.max(0, e.v - late); mx += e.max || 8; why.push(`${e.note || 'ورقة'}: ${e.v} من ${e.max || 8}${late ? ` (متأخّرة −${late})` : ''}`); }
        R.proj = { v: Math.max(2, Math.min(4, r05up(4 * pts / mx))), src: 'proj', why };
      } else if (has.proj) R.proj = { v: 1.5, src: 'missing', why: ['لم يسلّم المشروع'], flag: 'noproj' };
      else R.proj = { v: null, src: 'none', why: ['لا مشروع مسجّل في هذا النصف'] };
    }
    // behaviour
    {
      const b = inH.filter(e => e.k === 'beh');
      const sum = b.reduce((s, e) => s + (e.v || 0), 0);
      // full behaviour only for a half the class was actually followed in (any record); otherwise nothing is known yet
      if (b.length || Object.keys(has).length) R.beh = { v: clamp(3 + sum, 0.5, 3), src: b.length ? 'auto' : 'default', why: b.length ? b.map(e => `${fmtDay(e.t)}: ${e.v > 0 ? '+' : ''}${e.v} ${e.note || ''}`) : ['لا ملاحظات سلوك في هذا النصف'] };
      else R.beh = { v: null, src: 'none', why: ['لم يُسجَّل شيء للصف في هذا النصف'] };
    }
    // the teacher's judgment changes, then fixed values
    for (const e of inH.filter(e => e.k === 'adj')) {
      const c = R[e.col]; if (!c) continue;
      c.v = clamp((c.v == null ? 0 : c.v) + e.v, 0, COL[e.col].max); c.adj = (c.adj || 0) + e.v;
      c.why.push(`تعديل المعلّم ${e.v > 0 ? '+' : ''}${e.v}${e.note ? ' – ' + e.note : ''} (${fmtDay(e.t)})`);
    }
    for (const col of SCHEME.map(c => c.id)) {
      const sets = inH.filter(e => e.k === 'set' && e.col === col);
      if (sets.length) { const e = sets[sets.length - 1]; R[col] = { v: e.v, src: e.est ? 'est' : 'set', why: [`${e.est ? 'تقدير المساعد ، قبلته' : 'درجة ثابتة'}: ${e.v}${e.note ? ' – ' + e.note : ''} (${fmtDay(e.t)})`], evs: [e.id] }; }
    }
    let t = 0, miss = 0;
    for (const c of SCHEME) { const x = R[c.id]; if (x.v == null) miss++; else t += x.v; }
    out['t' + h] = t; out['m' + h] = miss;
  }
  out.t30 = out.t1 + out.t2;
  const q = evs.filter(e => e.k === 'quiz');
  out.quiz = q.length ? q[q.length - 1].v : null;
  out.t50 = out.quiz == null ? null : out.quiz + out.t30;
  out.missing = out.m1 + out.m2;
  if (out.t50 != null && out.t50 < S.settings.pass) out.flags.push('under');
  if (SCHEME.some(c => out.h[1][c.id].flag === 'unchecked' || out.h[2][c.id].flag === 'unchecked')) out.flags.push('unchecked');
  if (out.h[1].proj.flag || out.h[2].proj.flag) out.flags.push('noproj');
  if ([1, 2].some(hh => SCHEME.some(c => out.h[hh][c.id].src === 'est'))) out.flags.push('est');
  if (out.quiz != null && !out.missing) { const b = band(out.quiz); if (out.t30 > b[1]) out.flags.push('high'); else if (out.t30 < b[0]) out.flags.push('low'); }
  return out;
}

// his expectation from the quiz (3 Dec): 20 → 30, 18+ → 27–29, 14+ → 25–28, 10+ → 23–26, below → 21–24 (scaled to the quiz maximum)
export function band(q) {
  const x = q * 20 / (S.settings.quizMax || 20);
  if (x >= 20) return [30, 30]; if (x >= 18) return [27, 29]; if (x >= 14) return [25, 28]; if (x >= 10) return [23, 26]; return [21, 24];
}

// ---------- the class ----------
export function lastSeen(pid, kinds = ['part', 'hots']) {
  for (let i = S.events.length - 1; i >= 0; i--) { const e = S.events[i]; if (!e.del && e.pid === pid && kinds.includes(e.k)) return e.t; }
  return null;
}
export function countToday(pid, k = 'part') { const d = today(); return live().filter(e => e.pid === pid && e.k === k && dayOf(e.t) === d).length; }
export function daysSince(t) { if (!t) return Infinity; return Math.floor((Date.now() - new Date(t).getTime()) / 86400000); }

const AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export function fmtDay(t) { const d = new Date(t); return `${d.getDate()} ${AR_M[d.getMonth()]}`; }
export function fmtTime(t) { const d = new Date(t); return d.toLocaleTimeString('ar-KW-u-nu-latn', { hour: 'numeric', minute: '2-digit' }); }
export const fmt = n => n == null ? '—' : String(Math.round(n * 100) / 100);
export const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
