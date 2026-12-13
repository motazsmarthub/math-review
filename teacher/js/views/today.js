// «اليوم»: the classes, and only what needs the teacher now — in small pieces, so work never stacks.
import { S, pupilsOf, live, pending } from '../store.js';
import { fill, h } from '../ui.js';
import { curHalf, evHalf, lastSeen, daysSince, dayOf, today, fmtDay, compute, recs } from '../model.js';
import { bookState, quietWatch } from './cls.js';
import { state } from '../main.js';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export function waiting() {
  const items = [];
  const half = curHalf(), d = today();
  // the lesson's marks waiting for his OK (first: they count only after it)
  for (const c of S.classes) { const n = pending(c.id).length; if (n) items.push({ ic: '✔️', t: `${c.title}: ${recs(n)} من الحصّة ${n === 1 ? 'ينتظر' : 'تنتظر'} مراجعتك`, sub: 'علّم ما يُحسب ، والباقي «للعرض فقط». لا يُحسب شيء قبل ذلك', href: '#/review/' + encodeURIComponent(c.id) }); }
  for (const c of S.classes) {
    const ps = pupilsOf(c.id); if (!ps.length) continue;
    const enc = encodeURIComponent(c.id);
    // quiet boys: the class has recent participation, he has none for 2 weeks
    if (quietWatch(c.id)) {
      const quiet = ps.filter(p => daysSince(lastSeen(p.id)) >= 14);
      if (quiet.length) items.push({ ic: '🔕', t: `${c.title}: ${quiet.length} لم يشاركوا منذ أسبوعين`, sub: quiet.slice(0, 4).map(p => p.nick || p.short).join('، ') + (quiet.length > 4 ? ' …' : ''), href: `#/c/${enc}`, go: () => { (state[c.id] = state[c.id] || {}).mode = 'part'; } });
    }
    // books not yet checked in this half — a few a day, not all at the end
    const unchecked = ps.filter(p => bookState(p.id, half).s === 'none');
    if (unchecked.length) {
      const doneToday = live().filter(e => e.cls === c.id && (e.k === 'book' || e.k === 'nobook') && dayOf(e.t) === d).length;
      const n = Math.min(unchecked.length, 6);
      items.push({ ic: '📗', t: `${c.title}: ${unchecked.length} كتابًا لم يُفحص في ${half === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢'}`, sub: doneToday ? 'بدأت اليوم ، أحسنت' : `افحص ${n} اليوم ، فلا تتراكم في آخر الفصل`, href: `#/c/${enc}`, go: () => { const s = (state[c.id] = state[c.id] || {}); s.mode = 'book'; s.half = half; } });
    }
    // marks due soon
    if (S.settings.marksDue) {
      const left = Math.ceil((new Date(S.settings.marksDue) - new Date(d)) / 86400000);
      if (left >= 0 && left <= 14) {
        const miss = ps.filter(p => { const m = compute(p.id); return m.missing || m.quiz == null; }).length;
        if (miss) items.push({ ic: '⏰', t: `${c.title}: تسليم الدرجات بعد ${left} يومًا`, sub: `${miss} طالبًا ينقصهم عمود أو أكثر`, href: `#/m/${enc}` });
      }
    }
  }
  // parent follow-ups due
  for (const e of live()) if (e.k === 'parent' && e.follow && e.follow <= d && !e.closed) {
    const p = S.pupils.find(x => x.id === e.pid);
    if (p) items.push({ ic: '📞', t: `متابعة مع وليّ أمر ${p.short}`, sub: `${e.note || ''} (${fmtDay(e.follow)})`, href: `#/p/${encodeURIComponent(p.id)}` });
  }
  // not linked to the Google Sheet yet
  const uns = S.events.filter(e => !e.sy).length;
  if (!S.settings.sync.url && !(S.settings.drive && S.settings.drive.on) && S.events.length) items.push({ ic: '☁️', t: 'التسجيلات على هذا الجهاز فقط', sub: `${uns} تسجيلًا. ادخل بحساب جوجل ليُحفظ كلّ شيء في حسابك`, href: '#/s/sync' });
  return items;
}

export function viewToday(opts = {}) {
  const el = h('div', { class: 'today' });
  function draw() {
    const now = new Date(), d = today();
    const cards = S.classes.map(c => {
      const n = pupilsOf(c.id).length;
      const rec = live().filter(e => e.cls === c.id && dayOf(e.t) === d).length;
      return h('a', { class: 'ccard g' + (c.grade || ''), href: '#/c/' + encodeURIComponent(c.id) },
        h('span', { class: 'ctitle' }, c.title),
        h('span', { class: 'csub' }, `${n} طالبًا${rec ? ' · ' + rec + ' تسجيلًا اليوم' : ''}`));
    });
    const w = opts.classesOnly ? [] : waiting();
    fill(el, 
      opts.classesOnly ? null : h('p', { class: 'date' }, `${DAYS[now.getDay()]} ${fmtDay(now)}`),
      h('div', { class: 'ccards' }, cards.length ? cards : h('a', { class: 'ccard add', href: '#/s' }, h('span', { class: 'ctitle' }, '+ أضف صفًّا'), h('span', { class: 'csub' }, 'من الإعدادات'))),
      opts.classesOnly ? null : h('section', { class: 'card' },
        h('h3', null, 'ما ينتظرك'),
        w.length ? h('div', { class: 'list' }, w.map(it => h('a', { class: 'row link', href: it.href, onclick: () => it.go && it.go() },
          h('span', { class: 'rico' }, it.ic), h('span', { class: 'rmain' }, it.t, it.sub && h('small', null, it.sub)), h('span', { class: 'chev' }, '‹'))))
          : h('p', { class: 'empty ok' }, 'لا شيء ينتظرك الآن ✓')));
  }
  draw();
  return { title: opts.classesOnly ? 'الصفوف' : 'مساعد المعلّم', sub: opts.classesOnly ? '' : (S.settings.teacher ? 'أ. ' + S.settings.teacher : ''), el, live: draw };
}
