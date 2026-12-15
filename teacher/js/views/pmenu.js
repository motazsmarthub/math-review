// The boy's menu: everything the teacher can record about one pupil, quick, with undo.
import { S, addEvent, addEvents, setDeleted, pupil, live } from '../store.js';
import { h, sheet, actions, ask, toast, avatar, vibrate } from '../ui.js';
import { curHalf, COL, ar, bookCols, bookFull, halves, today, dayOf } from '../model.js';

export const BEH_REASONS = ['كلام جانبي', 'إزعاج الزملاء', 'لم يلتزم بالتعليمات', 'استهزاء أو تنمّر', 'خروج من المكان', 'استعمال الهاتف', 'تأخّر عن الحصّة'];

export async function rec(p, f, msg) {
  const e = await addEvent(Object.assign({ cls: p.cls, pid: p.id }, f));
  vibrate();
  toast(msg, { undo: () => setDeleted(e) });
  return e;
}

export const plusOne = (p, note) => rec(p, { k: 'part', v: 1, note }, `+١ مشاركة: ${p.short}`);

// a record in a few words (for «تسجيلات اليوم» and the class's undo button)
export function evLabel(e) {
  const hw = v => v === 1 ? 'حلّه' : v === 0 ? 'لم يحلّه' : 'ناقص';
  switch (e.k) {
    case 'part': return '⭐ +١ مشاركة';
    case 'hots': return '💡 فكرة متميّزة';
    case 'beh': return '⚠️ سلوك' + (e.note ? ': ' + e.note : '');
    case 'forgot': return '🎒 نسي الكتاب أو الأدوات';
    case 'hw': return '📘 الواجب: ' + hw(e.v) + (e.note && e.note !== 'واجب' ? ' (' + e.note + ')' : '');
    case 'book': return '📗 الكتاب: ' + (COL[e.col] ? COL[e.col].short || COL[e.col].name : e.col) + ' ' + ar(e.v);
    case 'nobook': return '🚫 لم يُحضر الكتاب';
    case 'note': return '📝 ملاحظة: ' + (e.note || '');
    case 'parent': return '📞 وليّ الأمر: ' + (e.note || '');
    case 'quiz': return '📝 اختبار: ' + ar(e.v);
    case 'set': return '✏️ درجة ' + (COL[e.col] ? COL[e.col].short || COL[e.col].name : e.col) + ': ' + ar(e.v);
    default: return e.note || e.k;
  }
}
const hm = t => new Date(t).toLocaleTimeString('ar-KW-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
const todays = pid => { const d = today(); return live().filter(e => e.pid === pid && dayOf(e.t) === d); };

// «تسجيلات اليوم»: everything recorded for him today, each one can be removed (a mistaken +١ long after the toast is gone)
export function todayList(p) {
  const close = sheet(h('span', { class: 'phead' }, avatar(p, 40), h('span', null, 'تسجيلات اليوم: ' + p.short)), () => {
    const list = todays(p.id).slice().reverse();
    const box = h('div', { class: 'list' });
    const draw = () => {
      const left = list.filter(e => !e.del);
      box.replaceChildren(...(left.length ? left.map(e => h('div', { class: 'row' },
        h('span', { class: 'rmain' }, evLabel(e), h('small', null, hm(e.t) + (e.dev !== S.dev ? ' · من جهاز آخر' : ''))),
        h('button', { class: 'btn sm', 'aria-label': 'احذف', title: 'احذف', onclick: async () => { await setDeleted(e); draw(); toast('حُذف: ' + evLabel(e), { undo: async () => { await setDeleted(e, 0); draw(); } }); } }, '🗑️ احذف'))) : [h('p', { class: 'empty' }, 'لا شيء اليوم.')]));
    };
    draw();
    return h('div', null, box, h('p', { class: 'muted small' }, 'المحذوف يبقى في السجلّ مشطوبًا ، ولا يُحسب.'));
  });
  return close;
}

// the class's ↩ button: the last thing recorded in this class today ON THIS DEVICE (one tap, one group: «الباقون كاملون» is one)
export function lastGroup(cls) {
  const d = today();
  const mine = live().filter(e => e.cls === cls && e.dev === S.dev && dayOf(e.t) === d && !e.src);
  if (!mine.length) return null;
  const t = mine[mine.length - 1].t;
  return mine.filter(e => e.t === t);
}
export async function undoLast(cls) {
  const g = lastGroup(cls); if (!g) return;
  for (const e of g) await setDeleted(e);
  vibrate();
  const p = pupil(g[0].pid);
  const what = g.length > 1 && new Set(g.map(e => e.pid)).size > 1 ? `${evLabel(g[0]).split(':')[0]} لـ ${new Set(g.map(e => e.pid)).size} طلاب` : `${evLabel(g[0])}${p ? ' – ' + p.short : ''}`;
  toast('↩ أُلغي: ' + what, { undo: async () => { for (const e of g) await setDeleted(e, 0); }, undoLabel: 'أعده', ms: 6000 });
}

export function pupilMenu(pid) {
  const p = pupil(pid); if (!p) return;
  const tl = todays(p.id), nToday = tl.length, last = tl[tl.length - 1];
  sheet(h('span', { class: 'phead' }, avatar(p, 40), h('span', null, p.short)), close => actions([
    // (his ask, 15 Dec) many boys were tapped, then ONE of them misbehaves: hold his name → take back HIS last mark only
    last ? { icon: '↩', label: 'ألغِ آخر ما سُجّل له', sub: `${evLabel(last)} · ${hm(last.t)}`, cls: 'undo1', onClick: async () => {
      await setDeleted(last); vibrate();
      toast(`↩ أُلغي من ${p.short}: ${evLabel(last)}`, { undo: () => setDeleted(last, 0), undoLabel: 'أعده', ms: 6000 });
    } } : null,
    { icon: '⭐', label: '+١ مشاركة', onClick: () => plusOne(p) },
    nToday ? { icon: '🕘', label: `تسجيلات اليوم (${ar(nToday)})`, sub: 'راجعها ، واحذف ما سُجّل خطأً', onClick: () => todayList(p) } : null,
    { icon: '💡', label: 'فكرة متميّزة', sub: 'مهارات التفكير العليا', onClick: () => rec(p, { k: 'hots', v: 1 }, `💡 فكرة متميّزة: ${p.short}`) },
    { icon: '⚠️', label: 'ملاحظة سلوك', sub: 'تُنقص من السلوك ، ولا تظهر للطلاب', onClick: () => behaviour(p) },
    { icon: '🎒', label: 'نسي الكتاب أو الأدوات', onClick: () => rec(p, { k: 'forgot', v: 1 }, `🎒 نسي الكتاب: ${p.short}`) },
    { icon: '📘', label: 'الواجب', sub: 'حلّه / ناقص / لم يحلّه', onClick: () => homework(p) },
    { icon: '📝', label: 'ملاحظة خاصّة', sub: 'لك وحدك', onClick: () => note(p) },
    { icon: '📞', label: 'تواصل مع وليّ الأمر', sub: 'سجّل ما قيل وما اتُّفق عليه', onClick: () => parent(p) },
    { icon: '📄', label: 'ملفّ الطالب', sub: 'درجاته ، ولماذا ، وكلّ ما سُجّل له', onClick: () => { location.hash = '#/p/' + encodeURIComponent(p.id); } }
  ], close));
}

export async function behaviour(p) {
  const o = await ask(`ملاحظة سلوك: ${p.short}`, [
    { name: 'why', type: 'choice', label: 'السبب', options: BEH_REASONS.concat(['أخرى']) },
    { name: 'v', type: 'choice', label: 'كم تُنقص من السلوك؟', options: [{ v: '-0.5', label: 'نصف درجة' }, { v: '-1', label: 'درجة' }, { v: '0', label: 'لا شيء (تسجيل فقط)' }], value: String(-S.settings.behStep) },
    { name: 'note', type: 'text', label: 'تفاصيل (اختياري)' }
  ], { ok: 'سجّل' });
  if (!o) return;
  const txt = (o.why === 'أخرى' ? '' : o.why) + (o.note ? (o.why === 'أخرى' ? '' : ' – ') + o.note : '');
  return rec(p, { k: 'beh', v: Number(o.v), note: txt || 'ملاحظة' }, `⚠️ سُجّلت ملاحظة سلوك: ${p.short}`);
}

export async function homework(p) {
  const o = await ask(`الواجب: ${p.short}`, [
    { name: 'v', type: 'choice', label: 'الحالة', options: [{ v: '1', label: 'حلّه ✓' }, { v: '0.5', label: 'ناقص' }, { v: '0', label: 'لم يحلّه ✗' }] },
    { name: 'note', type: 'text', label: 'أيّ واجب؟ (اختياري)', ph: 'مثل: صفحة ٤٥' }
  ], { ok: 'سجّل' });
  if (!o) return;
  const v = Number(o.v);
  return rec(p, { k: 'hw', v, note: o.note }, `📘 الواجب: ${p.short} – ${v === 1 ? 'حلّه' : v === 0 ? 'لم يحلّه' : 'ناقص'}`);
}

export async function note(p) {
  const o = await ask(`ملاحظة خاصّة: ${p.short}`, [{ name: 'note', type: 'textarea', label: 'الملاحظة', ph: 'لا يراها أحد غيرك' }], { ok: 'احفظ' });
  if (!o || !o.note) return;
  return rec(p, { k: 'note', note: o.note }, `📝 حُفظت الملاحظة`);
}

export async function parent(p) {
  const o = await ask(`تواصل مع وليّ الأمر: ${p.short}`, [
    { name: 'how', type: 'choice', label: 'الطريقة', options: ['اتصال', 'زيارة للمدرسة', 'رسالة', 'اجتماع'] },
    { name: 'who', type: 'choice', label: 'من بدأ؟', options: ['وليّ الأمر', 'أنا', 'الإدارة'] },
    { name: 'about', type: 'text', label: 'الموضوع', required: true },
    { name: 'said', type: 'textarea', label: 'ما قيل وما اتُّفق عليه' },
    { name: 'follow', type: 'date', label: 'متابعة في (اختياري)' }
  ], { ok: 'سجّل' });
  if (!o) return;
  return rec(p, { k: 'parent', note: o.about, how: o.how, who: o.who, said: o.said, follow: o.follow || '' }, `📞 سُجّل التواصل`);
}

// a book check of one pupil for one half: full, or by part, or not handed
export function bookCheck(p, half = curHalf(), done) {
  const full = () => save(bookFull(), 'كامل');
  async function save(vals, label) {
    const list = Object.entries(vals).map(([col, v]) => ({ cls: p.cls, pid: p.id, k: 'book', col, v, half }));
    const evs = await addEvents(list);
    vibrate();
    toast(`📗 ${p.short}: ${label}`, { undo: async () => { for (const e of evs) await setDeleted(e); } });
    done && done();
  }
  sheet(h('span', { class: 'phead' }, avatar(p, 40), h('span', null, `كتاب ${p.short}`)), close => h('div', null,
    h('p', { class: 'muted' }, half === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢'),
    actions([
      { icon: '✅', label: 'كامل', sub: bookCols().map(id => COL[id].name + ' ' + ar(COL[id].max)).join(' ، '), onClick: full },
      { icon: '✏️', label: 'ناقص…', sub: 'اختر درجة كلّ جزء', onClick: () => partial() },
      { icon: '🚫', label: 'لم يُحضر الكتاب', sub: 'تبقى درجة النصف الآخر حتى يُحضره', onClick: async () => { const e = await addEvent({ cls: p.cls, pid: p.id, k: 'nobook', half }); toast(`🚫 ${p.short}: لم يُحضر الكتاب`, { undo: () => setDeleted(e) }); done && done(); } }
    ], close)));
  async function partial() {
    const o = await ask(`كتاب ${p.short}: ناقص`, [
      ...bookCols().map(id => ({ name: id, type: 'choice', label: COL[id].name + ' (من ' + ar(COL[id].max) + ')', options: halves(COL[id].max) })),
      { name: 'note', type: 'text', label: 'ما الناقص؟ (اختياري)', ph: 'مثل: الدرس ٣–٤ فارغ' }
    ], { ok: 'سجّل' });
    if (!o) return;
    const list = bookCols().map(col => ({ cls: p.cls, pid: p.id, k: 'book', col, v: Number(o[col]), half, note: o.note }));
    const evs = await addEvents(list);
    toast(`📗 ${p.short}: ناقص`, { undo: async () => { for (const e of evs) await setDeleted(e); } });
    done && done();
  }
}
