// The boy's menu: everything the teacher can record about one pupil, quick, with undo.
import { S, addEvent, addEvents, setDeleted, pupil } from '../store.js';
import { h, sheet, actions, ask, toast, avatar, vibrate } from '../ui.js';
import { curHalf } from '../model.js';

export const BEH_REASONS = ['كلام جانبي', 'إزعاج الزملاء', 'لم يلتزم بالتعليمات', 'استهزاء أو تنمّر', 'خروج من المكان', 'استعمال الهاتف', 'تأخّر عن الحصّة'];

export async function rec(p, f, msg) {
  const e = await addEvent(Object.assign({ cls: p.cls, pid: p.id }, f));
  vibrate();
  toast(msg, { undo: () => setDeleted(e) });
  return e;
}

export const plusOne = (p, note) => rec(p, { k: 'part', v: 1, note }, `+١ مشاركة: ${p.short}`);

export function pupilMenu(pid) {
  const p = pupil(pid); if (!p) return;
  sheet(h('span', { class: 'phead' }, avatar(p, 40), h('span', null, p.short)), close => actions([
    { icon: '⭐', label: '+١ مشاركة', onClick: () => plusOne(p) },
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
  const full = () => save({ tools: 1, class: 2, home: 2 }, 'كامل');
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
      { icon: '✅', label: 'كامل', sub: 'الأدوات ١ ، الصفّي ٢ ، اللاصفّي ٢', onClick: full },
      { icon: '✏️', label: 'ناقص…', sub: 'اختر درجة كلّ جزء', onClick: () => partial() },
      { icon: '🚫', label: 'لم يُحضر الكتاب', sub: 'تبقى درجة النصف الآخر حتى يُحضره', onClick: async () => { const e = await addEvent({ cls: p.cls, pid: p.id, k: 'nobook', half }); toast(`🚫 ${p.short}: لم يُحضر الكتاب`, { undo: () => setDeleted(e) }); done && done(); } }
    ], close)));
  async function partial() {
    const o = await ask(`كتاب ${p.short}: ناقص`, [
      { name: 'tools', type: 'choice', label: 'الأدوات (من ١)', options: ['1', '0.5', '0'] },
      { name: 'class', type: 'choice', label: 'الواجبات الصفّية (من ٢)', options: ['2', '1.5', '1', '0.5', '0'] },
      { name: 'home', type: 'choice', label: 'الواجبات اللاصفّية (من ٢)', options: ['2', '1.5', '1', '0.5', '0'] },
      { name: 'note', type: 'text', label: 'ما الناقص؟ (اختياري)', ph: 'مثل: الدرس ٣–٤ فارغ' }
    ], { ok: 'سجّل' });
    if (!o) return;
    const list = ['tools', 'class', 'home'].map(col => ({ cls: p.cls, pid: p.id, k: 'book', col, v: Number(o[col]), half, note: o.note }));
    const evs = await addEvents(list);
    toast(`📗 ${p.short}: ناقص`, { undo: async () => { for (const e of evs) await setDeleted(e); } });
    done && done();
  }
}
