// The pupil's file: his marks per half with «why», quick records, and the whole history (evidence).
import { S, pupil, klass, live, addEvent, setDeleted, savePupils } from '../store.js';
import { fill, h, sheet, toast, avatar, ask, actions, confirmBox } from '../ui.js';
import { SCHEME, COL, QUIZZES, compute, fmt, fmtDay, fmtTime, dayOf, curHalf, band, ar, cwMax, totalMax, halfMax, quizMax, isProg } from '../model.js';
import { pupilMenu, plusOne, behaviour, note, parent, homework, bookCheck } from './pmenu.js';
import { legend } from './marks.js';
import { estimateOn, suggestFor, accept, CONF } from '../estimate.js';

const KIND = {
  part: ['⭐', 'مشاركة'], hots: ['💡', 'فكرة متميّزة'], beh: ['⚠️', 'سلوك'], forgot: ['🎒', 'نسي الكتاب أو الأدوات'],
  hw: ['📘', 'واجب'], book: ['📗', 'فحص الكتاب'], nobook: ['🚫', 'لم يُحضر الكتاب'], proj: ['📐', 'المشروع'], quiz: ['📝', 'الاختبار القصير'],
  note: ['🗒️', 'ملاحظة خاصّة'], parent: ['📞', 'تواصل مع وليّ الأمر'], adj: ['✋', 'تعديل المعلّم'], set: ['📌', 'درجة ثابتة'], tv: ['📺', 'تكريم على التلفاز']
};
export const FLAGS = {
  under: ['⛔', 'دون درجة النجاح'], unchecked: ['📗', 'كتاب لم يُفحص'], noproj: ['📐', 'لم يسلّم المشروع'],
  high: ['⬆️', 'أعلى من المتوقّع من القصير'], low: ['⬇️', 'أقلّ من المتوقّع من القصير'],
  est: ['💭', 'فيه درجة مقدَّرة']
};

export function describe(e) {
  const [ic, name] = KIND[e.k] || ['•', e.k];
  let txt = name;
  if (e.k === 'part' && e.note === 'tv') txt = 'مشاركة (أمام الصف)';
  if (e.k === 'beh') txt = `سلوك ${e.v ? (e.v > 0 ? '+' : '') + e.v : ''}: ${e.note || ''}`;
  if (e.k === 'hw') txt = `واجب${e.note ? ' «' + e.note + '»' : ''}: ${e.v === 1 ? 'حلّه' : e.v === 0 ? 'لم يحلّه' : 'ناقص'}`;
  if (e.k === 'book') txt = `فحص الكتاب – ${COL[e.col].name}: ${e.v} من ${COL[e.col].max} (${e.half === 1 ? 'ن١' : e.half === 2 ? 'ن٢' : ''})${e.note ? ' – ' + e.note : ''}`;
  if (e.k === 'nobook') txt = `لم يُحضر الكتاب (${e.half === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢'})`;
  if (e.k === 'proj') txt = `المشروع ${e.note ? '«' + e.note + '»' : ''}: ${e.v} من ${e.max || 8}${e.late ? ' (متأخّر)' : ''}`;
  if (e.k === 'quiz') { const Q = QUIZZES.find(q => q.id === (e.q || QUIZZES[0].id)) || { name: 'الاختبار القصير', max: '' }; txt = `${Q.name}: ${e.v}${Q.max ? ' من ' + ar(Q.max) : ''}`; }
  if (e.k === 'note') txt = e.note;
  if (e.k === 'parent') txt = `${e.how || 'تواصل'} (${e.who || ''}): ${e.note || ''}${e.said ? ' — ' + e.said : ''}${e.follow ? ' — متابعة ' + fmtDay(e.follow) : ''}`;
  if (e.k === 'adj') txt = `تعديل ${COL[e.col]?.name || ''} ${e.v > 0 ? '+' : ''}${e.v} (${e.half === 1 ? 'ن١' : 'ن٢'})${e.note ? ' – ' + e.note : ''}`;
  if (e.k === 'set') txt = `${COL[e.col]?.name || ''} = ${e.v} (${e.half === 1 ? 'ن١' : 'ن٢'})${e.note ? ' – ' + e.note : ''}`;
  if (e.src === 'file' && e.file) txt += ' — من ملف «' + e.file + '»';
  return [ic, txt];
}

export function viewPupil(pid) {
  const p = pupil(pid);
  if (!p) return { title: 'الطالب', el: h('p', { class: 'empty' }, 'لم أجد هذا الطالب.'), back: '#/c' };
  const c = klass(p.cls);
  const el = h('div', { class: 'pfile' });
  let showDel = false;

  function draw() {
    const m = compute(pid);
    const evs = S.events.filter(e => e.pid === pid && (showDel || !e.del)).slice().reverse();
    const days = {}; for (const e of evs) (days[dayOf(e.t)] = days[dayOf(e.t)] || []).push(e);
    fill(el, 
      h('section', { class: 'card phero' },
        h('button', { class: 'phav', onclick: () => pupilMenu(pid) }, avatar(p, 84)),
        h('div', { class: 'pinfo' },
          h('div', { class: 'pname' }, p.name),
          h('div', { class: 'muted' }, `${c ? c.title : p.cls} · رقم ${p.no}${p.nick ? ' · يُنادى «' + p.nick + '»' : ''}`),
          h('div', { class: 'qrow' },
            h('button', { class: 'btn sm', onclick: () => plusOne(p) }, '⭐ +١'),
            h('button', { class: 'btn sm', onclick: () => behaviour(p) }, '⚠️ سلوك'),
            h('button', { class: 'btn sm', onclick: () => pupilMenu(pid) }, '… المزيد')))),
      marksCard(m),
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, 'كلّ ما سُجّل له'),
          h('label', { class: 'mini' }, h('input', { type: 'checkbox', checked: showDel, onchange: e => { showDel = e.target.checked; draw(); } }), ' المحذوف أيضًا')),
        evs.length ? Object.keys(days).map(d => h('div', { class: 'day' },
          h('div', { class: 'dayh' }, fmtDay(d)),
          days[d].map(e => { const [ic, txt] = describe(e); return h('button', { class: 'ev' + (e.del ? ' del' : ''), onclick: () => evMenu(e) }, h('span', { class: 'eic' }, ic), h('span', { class: 'etx' }, txt, e.show ? h('small', { class: 'etag' }, ' · للعرض فقط') : e.pend ? h('small', { class: 'etag' }, ' · ينتظر مراجعة الحصّة') : null), h('span', { class: 'etm' }, fmtTime(e.t))); })))
          : h('p', { class: 'empty' }, 'لم يُسجَّل له شيء بعد.')),
      h('section', { class: 'card' }, h('h3', null, 'تعديلات'),
        actions([
          { icon: '✋', label: 'تعديل درجة', sub: 'السلوك والمشاركة والتفكير فقط تُعدَّل بتقديرك ؛ الكتاب والمشروع بالفحص', onClick: () => adjust(p) },
          { icon: '📝', label: 'درجة الاختبار القصير', sub: m.quiz == null ? 'لم تُدخل بعد' : `الآن ${fmt(m.quiz)} من ${ar(quizMax())}`, onClick: () => quiz(p) },
          { icon: '📐', label: 'ورقة مشروع', sub: 'الدرجة ، ومن كم ، وهل تأخّر', onClick: () => project(p) },
          { icon: '📗', label: 'فحص الكتاب', onClick: () => bookCheck(p) },
          { icon: '🏷️', label: 'الاسم الذي يُنادى به', sub: p.nick || 'لا يوجد', onClick: () => nick(p) }
        ])));
  }

  function marksCard(m) {
    const sugs = estimateOn() ? suggestFor(pid) : [];
    const sugOf = (hh, col) => sugs.find(s => s.h === hh && s.col === col);
    const cell = (hh, col) => {
      const x = m.h[hh][col.id];
      const sg = x.v == null ? sugOf(hh, col.id) : null;
      return h('button', { class: 'mc s-' + x.src + (isProg(x.src) ? ' prog' : '') + (x.flag ? ' fl' : '') + (x.adj ? ' adj' : '') + (sg ? ' sugg' : ''), onclick: () => why(col, hh, x, sg) }, x.v == null ? (sg ? '~' + fmt(sg.v) : '—') : fmt(x.v));
    };
    const b = m.quiz != null ? band(m.quiz) : null;
    return h('section', { class: 'card' },
      h('div', { class: 'chead' }, h('h3', null, 'الدرجات'), h('span', { class: 'muted' }, 'اضغط أيّ رقم لترى لماذا')),
      legend(),
      h('div', { class: 'mtable' },
        h('div', { class: 'mrow mh' }, h('span', null, ''), h('span', null, 'ن١'), h('span', null, 'ن٢')),
        SCHEME.map(col => h('div', { class: 'mrow' }, h('span', { class: 'mn' }, col.name, h('small', null, ` /${col.max}`)), cell(1, col), cell(2, col))),
        h('div', { class: 'mrow tot' }, h('span', null, 'المجموع /' + ar(halfMax())), h('b', null, fmt(m.t1)), h('b', null, fmt(m.t2)))),
      h('div', { class: 'tots' },
        tot('الأعمال /' + ar(cwMax()), fmt(m.t30)), tot((QUIZZES.length > 1 ? 'القصيرة /' : 'القصير /') + ar(quizMax()), fmt(m.quiz)), tot('المجموع /' + ar(totalMax()), fmt(m.t50), m.flags.includes('under') ? 'bad' : '')),
      m.missing ? h('p', { class: 'warn' }, `${m.missing} من الأعمدة بلا درجة بعد (—).`) : null,
      m.flags.length ? h('div', { class: 'flags' }, m.flags.map(f => h('span', { class: 'flag' }, FLAGS[f][0], ' ', FLAGS[f][1]))) : null,
      b ? h('p', { class: 'muted' }, `المتوقّع من القصير: ${b[0] === b[1] ? b[0] : b[0] + '–' + b[1]} من ${ar(cwMax())}`) : null);
  }
  const tot = (l, v, cls) => h('div', { class: 'tot ' + (cls || '') }, h('small', null, l), h('b', null, v));

  function why(col, hh, x, sg) {
    const SRC = { auto: 'محسوبة من التسجيلات', book: 'من فحص الكتاب', carry: 'من النصف الآخر', proj: 'من أوراق المشروع', missing: 'لم يسلّم', default: 'الأصل (لا ملاحظات)', set: 'درجة ثابتة', none: 'لا درجة بعد' };
    sheet(`${col.name} – ${hh === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢'}`, h('div', null,
      h('div', { class: 'bigv' }, x.v == null ? '—' : fmt(x.v), h('small', null, ` من ${col.max}`)),
      h('p', { class: 'muted' }, SRC[x.src] || ''),
      h('ul', { class: 'why' }, x.why.map(w => h('li', null, w))),
      sg ? h('div', { class: 'sug c-' + sg.conf }, h('div', { class: 'sgtop' }, h('span', { class: 'sgname' }, '💡 المساعد يقترح'), h('span', { class: 'sgv' }, fmt(sg.v), h('small', null, '/' + col.max)), h('span', { class: 'sgc' }, CONF[sg.conf])),
        h('ul', { class: 'why' }, sg.why.map(w => h('li', null, w))),
        h('div', { class: 'frow end' }, h('button', { class: 'btn sm pri', onclick: async e => { const evs = await accept([sg]); e.target.closest('.scrim')?.querySelector('.x')?.click(); toast('قُبل التقدير', { undo: () => setDeleted(evs[0]) }); } }, 'اقبل التقدير'))) : null,
      col.judge ? h('p', { class: 'muted' }, 'هذا عمود تقدير المعلّم: يمكنك تعديله من «تعديل درجة».') : h('p', { class: 'muted' }, 'هذا عمود دليل: يتغيّر بالفحص أو بورقة جديدة.')));
  }

  function evMenu(e) {
    const [ic, txt] = describe(e);
    sheet(h('span', null, ic, ' ', KIND[e.k]?.[1] || ''), close => h('div', null,
      h('p', { class: 'ptext' }, txt),
      h('p', { class: 'muted' }, `${fmtDay(e.t)} – ${fmtTime(e.t)}${e.del ? ' · محذوف' : ''}`),
      actions([e.del
        ? { icon: '↩️', label: 'استرجاع', onClick: () => setDeleted(e, 0) }
        : { icon: '🗑️', label: 'حذف', sub: 'يبقى في السجلّ محذوفًا ، ويمكن استرجاعه', cls: 'danger', onClick: async () => { await setDeleted(e); toast('حُذف', { undo: () => setDeleted(e, 0) }); } }], close)));
  }

  draw();
  return { title: p.short, sub: c ? c.title : '', back: '#/c/' + encodeURIComponent(p.cls), el, live: draw };
}

export async function adjust(p) {
  const o = await ask(`تعديل درجة: ${p.short}`, [
    { name: 'col', type: 'select', label: 'العمود', options: SCHEME.map(c => ({ v: c.id, label: c.name + (c.judge ? '' : ' (عمود دليل)') })), value: 'part' },
    { name: 'half', type: 'choice', label: 'النصف', options: [{ v: '1', label: 'الأسابيع ١–٦' }, { v: '2', label: 'الأسابيع ٧–١٢' }], value: String(curHalf()) },
    { name: 'how', type: 'choice', label: 'نوع التعديل', options: [{ v: 'adj', label: 'زيادة أو نقص' }, { v: 'set', label: 'درجة ثابتة' }] },
    { name: 'v', type: 'number', label: 'القيمة', hint: 'للزيادة أو النقص: ٠.٥ أو −٠.٥ … ؛ للدرجة الثابتة: الدرجة نفسها', step: '0.5', required: true },
    { name: 'note', type: 'text', label: 'السبب (يبقى لك وحدك)', required: true }
  ], { ok: 'سجّل' });
  if (!o || o.v == null) return;
  const col = COL[o.col];
  if (!col.judge && !await confirmBox('عمود دليل', `«${col.name}» يُبنى على الكتاب أو الأوراق ، وهي دليل يمكن الرجوع إليه. هل تريد تعديله يدويًّا؟`, { ok: 'نعم ، عدّله' })) return;
  if (o.how === 'set' && (o.v < 0 || o.v > col.max)) { toast(`الدرجة بين ٠ و ${col.max}`, { kind: 'bad' }); return; }
  const e = await addEvent({ cls: p.cls, pid: p.id, k: o.how, col: o.col, half: Number(o.half), v: o.v, note: o.note });
  toast('سُجّل التعديل', { undo: () => setDeleted(e) });
}

export async function quiz(p) {
  const fields = [];
  if (QUIZZES.length > 1) fields.push({ name: 'q', type: 'choice', label: 'أيّ اختبار؟', options: QUIZZES.map(q => ({ v: q.id, label: `${q.name} (من ${ar(q.max)})` })) });
  fields.push({ name: 'v', type: 'number', label: QUIZZES.length > 1 ? 'الدرجة' : `الدرجة من ${ar(QUIZZES[0].max)}`, step: '0.5', min: 0, required: true });
  const o = await ask(`الاختبار القصير: ${p.short}`, fields, { ok: 'احفظ' });
  if (!o || o.v == null) return;
  const Q = QUIZZES.find(q => q.id === o.q) || QUIZZES[0];
  if (o.v < 0 || o.v > Number(Q.max)) { toast(`الدرجة بين ٠ و ${ar(Q.max)}`, { kind: 'bad' }); return; }
  const e = await addEvent({ cls: p.cls, pid: p.id, k: 'quiz', q: Q.id, v: o.v });
  toast(`حُفظت درجة ${Q.name}`, { undo: () => setDeleted(e) });
}

export async function project(p) {
  const o = await ask(`ورقة مشروع: ${p.short}`, [
    { name: 'note', type: 'text', label: 'اسم الورقة', ph: 'مثل: الوحدة الثانية' },
    { name: 'v', type: 'number', label: 'الدرجة', step: '0.5', min: 0, required: true },
    { name: 'max', type: 'number', label: 'من', value: 8, min: 1 },
    { name: 'half', type: 'choice', label: 'النصف', options: [{ v: '1', label: 'الأسابيع ١–٦' }, { v: '2', label: 'الأسابيع ٧–١٢' }], value: String(curHalf()) },
    { name: 'late', type: 'checkbox', label: 'سُلّمت متأخّرة' }
  ], { ok: 'احفظ' });
  if (!o || o.v == null) return;
  const e = await addEvent({ cls: p.cls, pid: p.id, k: 'proj', v: o.v, max: o.max || 8, half: Number(o.half), late: o.late ? 1 : 0, note: o.note });
  toast('حُفظت ورقة المشروع', { undo: () => setDeleted(e) });
}

async function nick(p) {
  const o = await ask('الاسم الذي يُنادى به', [{ name: 'nick', type: 'text', label: 'يظهر في الصف وعلى التلفاز بدل الاسم المختصر', value: p.nick || '', ph: p.short }], { ok: 'احفظ' });
  if (!o) return;
  p.nick = o.nick; await savePupils();
}
