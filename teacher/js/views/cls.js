// The class: a grid of the boys. Modes: participation (a tap = +1), follow-up (a tap = his menu), book check, homework.
import { S, klass, pupilsOf, live, addEvents, setDeleted, pending } from '../store.js';
import { fill, h, sheet, toast, avatar, vibrate, confirmBox, actions } from '../ui.js';
import { curHalf, evHalf, lastSeen, daysSince, countToday, dayOf, today, bookCols, bookFull, colMax, ar } from '../model.js';
import { state } from '../main.js';
import { pupilMenu, plusOne, bookCheck, lastGroup, undoLast, evLabel } from './pmenu.js';
import { openSay } from '../voice.js';
import { seatGrid } from './seats.js';

const MODES = [
  { id: 'part', label: 'مشاركة', icon: '⭐', tip: 'اضغط على الطالب لتعطيه +١ ، واضغط مطوّلًا لقائمته.' },
  { id: 'menu', label: 'متابعة', icon: '📋', tip: 'اضغط على الطالب لتسجّل له أيّ شيء.' },
  { id: 'book', label: 'الكتاب', icon: '📗', tip: 'افحص الكتب: اضغط على الطالب ، ثمّ «الباقون كاملون» في النهاية.' },
  { id: 'hw', label: 'الواجب', icon: '📘', tip: 'كلّهم «حلّه» ؛ اضغط فقط على من لم يحلّ ، ثمّ احفظ.' }
];

const BOOKC = ['tools', 'class', 'home'];
// «quiet boy» warnings start only once the class has two weeks of participation records, and it is still being recorded
export function quietWatch(cls) {
  const ps = live().filter(e => e.cls === cls && (e.k === 'part' || e.k === 'hots'));
  return ps.length > 0 && daysSince(ps[0].t) >= 14 && daysSince(ps[ps.length - 1].t) < 14;
}

export function bookState(pid, half) {
  const evs = live().filter(e => e.pid === pid && (e.k === 'book' || e.k === 'nobook' || (e.k === 'set' && BOOKC.includes(e.col))) && evHalf(e) === half);
  if (!evs.length) return { s: 'none' };
  const last = evs[evs.length - 1];
  if (last.k === 'nobook') return { s: 'nobook', t: last.t };
  const v = {}; for (const e of evs) if (e.k !== 'nobook') v[e.col] = e.v;
  const full = bookCols().every(id => v[id] === colMax(id));
  return { s: full ? 'full' : 'part', v, t: last.t };
}

export function viewClass(cls) {
  const c = klass(cls);
  if (!c) return { title: 'الصف', el: h('p', { class: 'empty' }, 'هذا الصف غير موجود.'), back: '#/' };
  const st = state[cls] = state[cls] || { mode: 'part' };
  st.hw = st.hw || { title: '', marks: {} };
  st.half = st.half || curHalf();
  const el = h('div', { class: 'cls' });

  function draw() {
    const ps = pupilsOf(cls);
    const mode = MODES.find(m => m.id === st.mode);
    const recent = quietWatch(cls);
    let bar = null;
    if (st.mode === 'book') {
      const states = ps.map(p => bookState(p.id, st.half).s);
      const left = states.filter(s => s === 'none').length;
      bar = h('div', { class: 'mbar' },
        h('div', { class: 'seg sm' }, [1, 2].map(n => h('button', { class: st.half === n ? 'on' : '', onclick: () => { st.half = n; draw(); } }, n === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢'))),
        h('span', { class: 'mcount' }, left ? `لم يُفحص: ${left}` : 'فُحصت كلّها ✓'),
        left ? h('button', { class: 'btn sm', onclick: () => restFull(ps) }, 'الباقون كاملون') : null);
    }
    if (st.mode === 'hw') {
      const miss = ps.filter(p => (st.hw.marks[p.id] ?? 1) !== 1).length;
      bar = h('div', { class: 'mbar' },
        h('input', { class: 'hwt', placeholder: 'أيّ واجب؟ مثل: صفحة ٤٥', value: st.hw.title, oninput: e => { st.hw.title = e.target.value; } }),
        h('button', { class: 'btn pri sm', onclick: () => saveHW(ps) }, `احفظ (${miss ? 'لم يحلّ ' + miss : 'الكلّ حلّ'})`));
    }
    // the boys by number, or as they sit (for a class with a seating plan)
    const sg = seatGrid(cls), bySeat = sg && st.layout !== 'list';
    const np = pending(cls).length;
    // ↩ the last thing recorded here today on this device, whenever the teacher notices the mistake
    const lg = lastGroup(cls), lp = lg && pupilsOf(cls).find(p => p.id === lg[0].pid), many = lg ? new Set(lg.map(e => e.pid)).size : 0;
    const undoBtn = lg ? h('button', { class: 'btn sm undo', title: 'تراجع عن: ' + evLabel(lg[0]) + (lp && many < 2 ? ' – ' + lp.short : ''), onclick: () => undoLast(cls) },
      '↩ تراجع', h('small', null, many > 1 ? ` (${many})` : lp ? ' ' + (lp.nick || lp.short) : '')) : null;
    fill(el,
      h('div', { class: 'seg modes' }, MODES.map(m => modeBtn(m))),
      h('div', { class: 'lrow' },
        h('p', { class: 'tip' }, mode.tip),
        undoBtn,
        np ? h('a', { class: 'btn sm rvbtn', href: '#/review/' + encodeURIComponent(cls), title: 'علّم ما يُحسب ، والباقي للعرض فقط' }, '✔️ راجع الحصّة', h('small', null, ' ' + ar(np))) : null,
        sg ? h('div', { class: 'seg sm' },
          h('button', { class: bySeat ? '' : 'on', onclick: () => { st.layout = 'list'; draw(); } }, '🔢 بالأرقام'),
          h('button', { class: bySeat ? 'on' : '', onclick: () => { st.layout = 'seats'; draw(); } }, '🪑 كما يجلسون')) : null,
        h('a', { class: 'btn sm', href: '#/seats/' + encodeURIComponent(cls), title: 'مقاعد الصف' }, sg ? '✏️ المقاعد' : '🪑 مقاعد الصف')),
      bar,
      !ps.length ? h('div', { class: 'empty' }, 'لا أسماء في هذا الصف بعد. ', h('a', { href: '#/s' }, 'أضف القائمة من الإعدادات')) :
        bySeat ? h('div', null,
          h('div', { class: 'room' },
            sg.s.front === 'top' ? h('div', { class: 'board' }, 'السبّورة') : null,
            sg.rows.map(row => h('div', { class: 'drow', style: { gridTemplateColumns: `repeat(${sg.s.cols}, 1fr)` } },
              row.map(d => d.p ? tile(d.p, recent, true) : h('span', { class: 'desk vacant' })))),
            sg.s.front === 'bottom' ? h('div', { class: 'board' }, 'السبّورة') : null),
          sg.unseated.length ? h('div', null, h('p', { class: 'tip' }, `بلا مقعد (${sg.unseated.length})`), h('div', { class: 'grid' }, sg.unseated.map(p => tile(p, recent)))) : null)
        : h('div', { class: 'grid' }, ps.map(p => tile(p, recent))));
  }

  // the hidden mode: a LONG press on «مشاركة» → its star turns hollow ☆ and taps look the same but count nothing
  // (they reach «مراجعة الحصّة» unticked). Another long press brings the ⭐ back. Only this device, until the app closes.
  function modeBtn(m) {
    let t = 0, longed = false;
    const hollow = m.id === 'part' && S.showOnly;
    const b = h('button', { class: st.mode === m.id ? 'on' : '', title: hollow ? 'للعرض فقط' : '', onclick: () => { if (longed) return; st.mode = m.id; draw(); } },
      h('span', null, hollow ? '☆' : m.icon), ' ', m.label);
    if (m.id === 'part') {
      b.addEventListener('pointerdown', () => { longed = false; clearTimeout(t); t = setTimeout(() => {
        longed = true; S.showOnly = !S.showOnly; st.mode = 'part'; vibrate(30); draw();
        toast(S.showOnly ? '☆ للعرض فقط: ما تعطيه الآن لا يُحسب' : '⭐ عاد الحساب', { ms: 2500 });
      }, 650); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => clearTimeout(t)));
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    return b;
  }

  function tile(p, recent, small) {
    const t = h('button', { class: 'tile' + (small ? ' sm' : ''), 'data-pid': p.id }, h('span', { class: 'avw' }, avatar(p, small ? 38 : 58)), h('span', { class: 'nm' }, p.nick || p.short));
    if (st.mode === 'part' || st.mode === 'menu') {
      const n = countToday(p.id);
      if (n) t.append(h('span', { class: 'badge' }, '+' + n));
      if (recent && daysSince(lastSeen(p.id)) >= 14) { t.classList.add('quiet'); t.title = 'لم يشارك منذ أسبوعين أو أكثر'; t.append(h('span', { class: 'dot' })); }
    }
    if (st.mode === 'book') {
      const b = bookState(p.id, st.half);
      t.classList.add('b-' + b.s);
      t.append(h('span', { class: 'mark' }, { full: '✓', part: 'ناقص', nobook: 'لم يُحضره', none: '' }[b.s]));
    }
    if (st.mode === 'hw') {
      const v = st.hw.marks[p.id] ?? 1;
      t.classList.add(v === 1 ? 'h-done' : v === 0 ? 'h-no' : 'h-part');
      t.append(h('span', { class: 'mark' }, v === 1 ? '✓' : v === 0 ? '✗' : 'ناقص'));
    }
    // tap / long press
    let timer = 0, longed = false;
    t.addEventListener('pointerdown', () => { longed = false; clearTimeout(timer); timer = setTimeout(() => { longed = true; vibrate(20); pupilMenu(p.id); }, 520); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => t.addEventListener(ev, () => clearTimeout(timer)));
    t.addEventListener('contextmenu', e => e.preventDefault());
    t.addEventListener('click', () => {
      if (longed) return;
      if (st.mode === 'part') { plusOne(p); pop(t, '+١'); }
      else if (st.mode === 'menu') pupilMenu(p.id);
      else if (st.mode === 'book') bookCheck(p, st.half);
      else if (st.mode === 'hw') { const v = st.hw.marks[p.id] ?? 1; st.hw.marks[p.id] = v === 1 ? 0 : v === 0 ? 0.5 : 1; vibrate(); draw(); }
    });
    return t;
  }

  async function restFull(ps) {
    const rest = ps.filter(p => bookState(p.id, st.half).s === 'none');
    if (!rest.length) return;
    if (!await confirmBox('الباقون كاملون؟', `سيُسجَّل كتاب ${rest.length} طالبًا «كاملًا» في ${st.half === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢'}. تأكّد أنّك فحصت الناقصين أوّلًا.`, { ok: 'سجّل' })) return;
    const list = []; for (const p of rest) for (const [col, v] of Object.entries(bookFull())) list.push({ cls, pid: p.id, k: 'book', col, v, half: st.half, note: 'كامل (الباقون)' });
    const evs = await addEvents(list);
    toast(`📗 ${rest.length} كتابًا كاملًا`, { undo: async () => { for (const e of evs) await setDeleted(e); } });
  }

  async function saveHW(ps) {
    const ref = 'hw-' + Date.now().toString(36);
    const list = ps.map(p => ({ cls, pid: p.id, k: 'hw', v: st.hw.marks[p.id] ?? 1, note: st.hw.title || 'واجب', ref }));
    const evs = await addEvents(list);
    const miss = list.filter(e => e.v !== 1).length;
    st.hw = { title: '', marks: {} };
    toast(`📘 حُفظ الواجب: ${list.length - miss} حلّوه ، ${miss} لم يحلّوه أو ناقص`, { undo: async () => { for (const e of evs) await setDeleted(e); }, ms: 6000 });
  }

  function pop(t, txt) {
    const r = t.getBoundingClientRect();
    const f = h('span', { class: 'pop', style: { left: (r.left + r.width / 2) + 'px', top: (r.top + 10) + 'px' } }, txt);
    document.body.append(f); setTimeout(() => f.remove(), 900);
  }

  draw();
  return {
    title: c.title, sub: `${pupilsOf(cls).length} طالبًا`, back: '#/c',
    actions: [
      h('button', { class: 'ib', title: 'قل أو اكتب', 'aria-label': 'قل أو اكتب', onclick: () => openSay(cls) }, '🎤'),
      h('button', { class: 'ib', title: 'اختر طالبًا', 'aria-label': 'اختر طالبًا', onclick: () => randomPick(cls) }, '🎲'),
      h('a', { class: 'ib', href: '#/tv/' + encodeURIComponent(cls), title: 'عرض على التلفاز', 'aria-label': 'عرض على التلفاز' }, '📺'),
      h('a', { class: 'ib', href: '#/m/' + encodeURIComponent(cls), title: 'الدرجات', 'aria-label': 'الدرجات' }, '📊')],
    el, live: draw
  };
}

// the random pick favours the boys asked least in this half
export function randomPick(cls, onPick) {
  const ps = pupilsOf(cls); if (!ps.length) return;
  const h2 = curHalf();
  const n = Object.fromEntries(ps.map(p => [p.id, 0]));
  for (const e of live()) if (e.cls === cls && e.k === 'part' && evHalf(e) === h2 && n[e.pid] != null) n[e.pid]++;
  const min = Math.min(...Object.values(n));
  const pool = ps.filter(p => n[p.id] <= min + 1 && countToday(p.id) === 0);
  const pick = (pool.length ? pool : ps)[Math.floor(Math.random() * (pool.length || ps.length))];
  const close = sheet('اختيار طالب', h('div', { class: 'pick' },
    h('div', { class: 'pickav' }, avatar(pick, 120)),
    h('div', { class: 'pickname' }, pick.nick || pick.short),
    h('p', { class: 'muted' }, `من الأقلّ مشاركة في هذا النصف (${n[pick.id]} مشاركة)`),
    actions([
      { icon: '⭐', label: '+١ مشاركة', onClick: () => plusOne(pick) },
      { icon: '🎲', label: 'اختر غيره', onClick: () => randomPick(cls) }
    ], () => close())));
}
