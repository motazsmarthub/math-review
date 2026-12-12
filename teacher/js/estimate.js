// «المساعد»: when a mark is missing, it suggests one from what is already known — like a teacher who thinks
// "what would he most likely have?". Only a suggestion: the teacher accepts it or not, and an accepted one stays marked as an estimate.
// Sources, in order of trust: 1) the same column in the other half, 2) the classmates most like him (quiz + his other columns),
// 3) what his quiz mark usually means (his rule of 3 Dec). Every suggestion says why.
import { S, pupilsOf, pupil, addEvents } from './store.js';
import { SCHEME, COL, compute, band, r05, clamp, fmt, quizMax, cwMax, ar } from './model.js';

const EVID = { tools: 1, class: 1, home: 1, proj: 1 };

export const estimateOn = () => !!S.settings.estimate;
const dkey = (pid, h, col) => pid + '|' + h + '|' + col;
export const dismissed = (pid, h, col) => !!(S.settings.dism || {})[dkey(pid, h, col)];

// all suggestions for one pupil (cells that have no mark)
export function suggestFor(pid, cache) {
  const p = pupil(pid); if (!p) return [];
  const m = (cache && cache[pid]) || compute(pid);
  const out = [];
  for (const h of [1, 2]) for (const col of SCHEME) {
    const x = m.h[h][col.id];
    if (x.v != null) continue;
    const s = suggestCell(p, m, h, col, cache);
    if (s) out.push(s);
  }
  return out;
}

function suggestCell(p, m, h, col, cache) {
  const why = [];
  let a = null, b = null, c = null;
  // 1) same column, other half
  const o = m.h[h === 1 ? 2 : 1][col.id];
  if (o.v != null && o.src !== 'carry') { a = o.v; why.push(`في ${h === 1 ? 'الأسابيع ٧–١٢' : 'الأسابيع ١–٦'} أخذ ${fmt(o.v)} في العمود نفسه`); }
  // 2) the closest classmates
  const mates = [];
  for (const q of pupilsOf(p.cls)) {
    if (q.id === p.id) continue;
    const mq = (cache && cache[q.id]) || compute(q.id);
    const v = mq.h[h][col.id].v; if (v == null) continue;
    let d = 0, n = 0;
    if (m.quiz != null && mq.quiz != null) { d += 2 * Math.abs(m.quiz - mq.quiz) / (quizMax() || 20); n += 2; }
    for (const hh of [1, 2]) for (const c2 of SCHEME) {
      if (hh === h && c2.id === col.id) continue;
      const v1 = m.h[hh][c2.id].v, v2 = mq.h[hh][c2.id].v;
      if (v1 == null || v2 == null) continue;
      d += Math.abs(v1 - v2) / c2.max; n++;
    }
    if (n >= 2) mates.push({ q, v, d: d / n });
  }
  mates.sort((x, y) => x.d - y.d);
  const near = mates.slice(0, 5);
  if (near.length >= 3) {
    let sw = 0, s = 0; for (const t of near) { const w = 1 / (0.05 + t.d); sw += w; s += w * t.v; }
    b = s / sw;
    why.push(`أقرب زملائه إليه (${near.slice(0, 3).map(t => t.q.short).join('، ')}) أخذوا نحو ${fmt(r05(b))}`);
  }
  // 3) what his quiz usually means
  if (m.quiz != null) {
    const bd = band(m.quiz), mid = (bd[0] + bd[1]) / 2;
    c = col.max * mid / (cwMax() || 30);
    why.push(`درجته في القصير ${fmt(m.quiz)} ، والمتوقّع معها ${bd[0] === bd[1] ? bd[0] : bd[0] + '–' + bd[1]} من ${ar(cwMax())}`);
  }
  if (a == null && b == null && c == null) return null;
  let v, conf;
  if (a != null) { v = a; conf = (b == null || Math.abs(a - b) <= 0.5) ? 'high' : 'mid'; }
  else if (b != null) { v = b; conf = (c != null && Math.abs(b - c) <= 0.5) ? 'high' : 'mid'; }
  else { v = c; conf = 'low'; }
  const lo = col.id === 'part' || col.id === 'beh' ? 0.5 : 0;
  v = clamp(r05(v), lo, col.max);
  if (EVID[col.id]) why.push(col.id === 'proj' ? 'عمود دليل: الأفضل ورقة المشروع نفسها ؛ هذا تقدير مؤقّت' : 'عمود دليل: الأفضل أن تفحص الكتاب ؛ هذا تقدير مؤقّت');
  return { pid: p.id, cls: p.cls, h, col: col.id, v, conf, why, evid: !!EVID[col.id] };
}

// the whole class, most certain first
export function suggestClass(cls) {
  const cache = {}; for (const q of pupilsOf(cls)) cache[q.id] = compute(q.id);
  const all = [];
  for (const q of pupilsOf(cls)) for (const s of suggestFor(q.id, cache)) if (!dismissed(s.pid, s.h, s.col)) all.push(s);
  const rank = { high: 0, mid: 1, low: 2 };
  return all.sort((x, y) => rank[x.conf] - rank[y.conf] || x.pid.localeCompare(y.pid));
}

export const CONF = { high: 'واثق', mid: 'متوسّط', low: 'ضعيف' };

export async function accept(list) {
  const evs = list.map(s => ({ cls: s.cls, pid: s.pid, k: 'set', col: s.col, half: s.h, v: s.v, est: 1, note: 'تقدير المساعد (قبلته): ' + s.why[0] }));
  return addEvents(evs);
}
export async function dismiss(s) {
  const { saveSettings } = await import('./store.js');
  S.settings.dism = S.settings.dism || {}; S.settings.dism[dkey(s.pid, s.h, s.col)] = 1;
  await saveSettings();
}
