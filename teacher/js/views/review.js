// «مراجعة الحصّة»: after the lesson, in private, the teacher sees the lesson's marks (+١, فكرة متميّزة, سلوك) boy by boy.
// Ticked = it counts. Unticked = «للعرض فقط»: the class saw it, the marks never will. Nothing counts before this OK.
// Taps made in the hidden mode (long press on «مشاركة») arrive here already unticked.
import { S, pending, pupilsOf, klass, updateEvents } from '../store.js';
import { fill, h, toast, avatar } from '../ui.js';
import { ar, dayOf, today, recs } from '../model.js';
import { evLabel } from './pmenu.js';

const hm = t => new Date(t).toLocaleTimeString('ar-KW-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
const dayName = t => dayOf(t) === today() ? 'اليوم' : new Date(t).toLocaleDateString('ar-KW-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'short' });

export function viewReview(cls) {
  const el = h('div', { class: 'review' });
  const keep = new Map();                      // event id -> true (counts) / false (for show only)
  function draw() {
    const classes = S.classes.filter(c => pending(c.id).length);
    if (!cls || !klass(cls) || !pending(cls).length) cls = classes[0] && classes[0].id;
    if (!cls) { fill(el, h('div', { class: 'card hello' }, h('h2', null, 'لا شيء ينتظر ✓'), h('p', null, 'كلّ درجات الحصص راجعتها.'), h('a', { class: 'btn', href: '#/' }, 'الرئيسية'))); return; }
    const evs = pending(cls);
    for (const e of evs) if (!keep.has(e.id)) keep.set(e.id, !e.show);
    const byP = new Map(); for (const e of evs) { if (!byP.has(e.pid)) byP.set(e.pid, []); byP.get(e.pid).push(e); }
    const ps = pupilsOf(cls).filter(p => byP.has(p.id));
    const yes = evs.filter(e => keep.get(e.id)).length, no = evs.length - yes;
    const days = [...new Set(evs.map(e => dayName(e.t)))];
    fill(el,
      classes.length > 1 ? h('div', { class: 'seg sm' }, classes.map(c => h('button', { class: c.id === cls ? 'on' : '', onclick: () => { cls = c.id; draw(); } }, `${c.title} (${ar(pending(c.id).length)})`))) : null,
      h('p', { class: 'tip' }, `${klass(cls).title} · ${days.join(' ، ')} · ${recs(evs.length)}. المُعلَّم ✓ يُحسب ، وغير المُعلَّم «للعرض فقط»: رآه الطلاب ولا يدخل الدرجات.`),
      h('div', { class: 'frow wrap' },
        h('button', { class: 'btn sm', onclick: () => { for (const e of evs) keep.set(e.id, true); draw(); } }, 'علّم الكلّ'),
        h('button', { class: 'btn sm', onclick: () => { for (const e of evs) keep.set(e.id, false); draw(); } }, 'ألغِ الكلّ')),
      h('div', { class: 'list rv' }, ps.map(p => boyRow(p, byP.get(p.id)))),
      h('div', { class: 'rvsave' },
        h('button', { class: 'btn pri big', onclick: save }, `اعتمد: ${ar(yes)} يُحسب${no ? ` ، و${ar(no)} للعرض فقط` : ''}`)));
    function boyRow(p, list) {
      const chip = e => h('button', { class: 'rvc' + (keep.get(e.id) ? ' on' : ''), title: hm(e.t), onclick: () => { keep.set(e.id, !keep.get(e.id)); draw(); } },
        keep.get(e.id) ? '✓ ' : '', evLabel(e), h('small', null, ' ' + hm(e.t)));
      return h('div', { class: 'row rvp' },
        h('span', { class: 'rico' }, avatar(p, 40)),
        h('span', { class: 'rmain' }, p.nick || p.short, h('span', { class: 'rvchips' }, list.map(chip))));
    }
    async function save() {
      const title = klass(cls).title;
      const list = evs.map(e => { e.pend = 0; e.show = keep.get(e.id) ? 0 : 1; return e; });   // 0, not deleted: other devices merge fields
      await updateEvents(list);
      toast(`اعتُمدت حصّة ${title}: ${ar(yes)} يُحسب${no ? ` ، ${ar(no)} للعرض فقط` : ''}`, { ms: 5000 });
      keep.clear(); cls = null; draw();
    }
  }
  draw();
  return { title: 'مراجعة الحصّة', back: '#/', el, live: draw };
}
