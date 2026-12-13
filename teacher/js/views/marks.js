// «الدرجات»: per class — totals, flags, quick entry of quiz and project marks, and the school print.
import { S, klass, pupilsOf, pupil, addEvents, setDeleted, live, saveSettings, pending } from '../store.js';
import { fill, h, sheet, toast, avatar, confirmBox } from '../ui.js';
import { SCHEME, COL, QUIZZES, compute, fmt, curHalf, ar, cwMax, totalMax, halfMax, quizMax, isProg, autoOn, recs } from '../model.js';
import { estimateOn, suggestClass, accept, dismiss, CONF } from '../estimate.js';
import { FLAGS } from './pupil.js';
import { state } from '../main.js';

export function viewMarks(arg) {
  const [cls, sub] = (arg || '').split('/');
  if (!cls) {
    return {
      title: 'الدرجات',
      el: h('div', { class: 'ccards' }, S.classes.map(c => h('a', { class: 'ccard g' + (c.grade || ''), href: '#/m/' + encodeURIComponent(c.id) }, h('span', { class: 'ctitle' }, c.title), h('span', { class: 'csub' }, 'الدرجات'))))
    };
  }
  const c = klass(cls);
  if (!c) return { title: 'الدرجات', el: h('p', { class: 'empty' }, 'هذا الصف غير موجود.'), back: '#/m' };
  if (sub === 'print') return printView(c);
  const st = state['m' + cls] = state['m' + cls] || { detail: false, entry: null };
  const el = h('div', { class: 'marks' });

  function draw() {
    const ps = pupilsOf(cls);
    const rows = ps.map(p => ({ p, m: compute(p.id) }));
    const under = rows.filter(r => r.m.flags.includes('under')).length;
    const missing = rows.filter(r => r.m.missing || r.m.quiz == null).length;
    fill(el, 
      h('div', { class: 'mtools' },
        h('button', { class: 'btn sm' + (st.detail ? ' on' : ''), onclick: () => { st.detail = !st.detail; draw(); } }, st.detail ? 'المختصر' : 'التفصيلي'),
        ...QUIZZES.map(q => h('button', { class: 'btn sm', onclick: () => entry('quiz', q.id) }, '📝 ' + (QUIZZES.length > 1 ? q.name : 'درجات القصير'))),
        h('button', { class: 'btn sm', onclick: () => entry('proj') }, '📐 ورقة مشروع للصف'),
        h('a', { class: 'btn sm', href: '#/m/' + encodeURIComponent(cls) + '/print' }, '🖨️ للطباعة'),
        h('button', { class: 'btn sm' + (autoOn() ? ' on' : ''), title: 'الدرجات التي يحسبها البرنامج من التسجيلات', onclick: async () => { S.settings.autoMarks = !autoOn(); await saveSettings(); toast(autoOn() ? 'درجات البرنامج تعمل' : 'أُوقفت درجات البرنامج: الخلايا الفارغة تملؤها أنت'); } }, autoOn() ? '⚙️ درجات البرنامج: تعمل' : '⚙️ درجات البرنامج: متوقّفة')),
      legend(),
      pending(cls).length ? h('a', { class: 'note warnrv', href: '#/review/' + encodeURIComponent(cls) }, `✔️ ${recs(pending(cls).length)} من الحصّة لم تراجعها بعد: لا تُحسب حتى تعتمدها. راجعها الآن ‹`) : null,
      h('p', { class: 'muted' }, `${ps.length} طالبًا · دون ${S.settings.pass} من ${ar(totalMax())}: ${under}` + (missing ? ` · ينقصهم شيء: ${missing}` : '')),
      st.entry ? entryPanel(ps) : null,
      estimateOn() ? helper() : null,
      h('div', { class: 'tblwrap' }, st.detail ? detailTable(rows) : shortTable(rows)));
  }

  // «المساعد»: suggestions for the missing marks, most certain first; the teacher decides each one
  function helper() {
    const all = suggestClass(cls);
    if (!all.length) return h('section', { class: 'card helper' }, h('h3', null, '💡 المساعد'), h('p', { class: 'muted' }, 'لا درجات ناقصة يقترح لها شيئًا.'));
    const shown = st.allSug ? all : all.slice(0, 6), sure = all.filter(s => s.conf === 'high');
    return h('section', { class: 'card helper' },
      h('div', { class: 'chead' }, h('h3', null, `💡 المساعد يقترح (${all.length})`),
        sure.length ? h('button', { class: 'btn sm', onclick: async () => {
          if (!await confirmBox('اقبل الاقتراحات الواثقة', `سيُسجَّل ${sure.length} تقديرًا واثقًا ، وكلّ واحد يبقى معلَّمًا أنّه تقدير ، ويمكن حذفه من ملفّ الطالب.`, { ok: 'اقبلها' })) return;
          const evs = await accept(sure); toast(`قُبل ${evs.length} تقديرًا`, { undo: async () => { for (const e of evs) await setDeleted(e); } });
        } }, `اقبل الواثقة (${sure.length})`) : null),
      h('p', { class: 'muted' }, 'تقدير لما لم تسجّله بعد ، من الأدلّة الموجودة. اقبله أو تجاهله.'),
      h('div', { class: 'sugs' }, shown.map(s => {
        const p = pupil(s.pid), col = COL[s.col];
        return h('div', { class: 'sug c-' + s.conf },
          h('div', { class: 'sgtop' }, avatar(p, 34),
            h('span', { class: 'sgname' }, p.short, h('small', null, `${col.name} · ${s.h === 1 ? 'ن١' : 'ن٢'}`)),
            h('span', { class: 'sgv' }, fmt(s.v), h('small', null, '/' + col.max)),
            h('span', { class: 'sgc' }, CONF[s.conf])),
          h('ul', { class: 'why' }, s.why.map(w => h('li', null, w))),
          h('div', { class: 'frow end' },
            h('button', { class: 'btn sm', onclick: async () => { await dismiss(s); toast('تُجوهل الاقتراح'); } }, 'لا'),
            h('button', { class: 'btn sm pri', onclick: async () => { const evs = await accept([s]); toast(`قُبل: ${p.short} ${fmt(s.v)}`, { undo: () => setDeleted(evs[0]) }); } }, 'اقبل')));
      })),
      all.length > shown.length ? h('div', { class: 'frow center' }, h('button', { class: 'btn sm', onclick: () => { st.allSug = true; draw(); } }, `اعرض الكلّ (${all.length})`)) : null);
  }

  const go = p => () => { location.hash = '#/p/' + encodeURIComponent(p.id); };
  function shortTable(rows) {
    return h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, ['م', 'الاسم', 'ن١', 'ن٢', '/' + ar(cwMax()), QUIZZES.length > 1 ? 'القصيرة' : 'القصير', '/' + ar(totalMax()), ''].map(t => h('th', null, t)))),
      h('tbody', null, rows.map(({ p, m }) => h('tr', { onclick: go(p), class: m.flags.includes('under') ? 'under' : '' },
        h('td', null, p.no), h('td', { class: 'nm' }, p.short), h('td', null, fmt(m.t1) + (m.m1 ? '*' : '')), h('td', null, fmt(m.t2) + (m.m2 ? '*' : '')),
        h('td', { class: 'b' }, fmt(m.t30)), h('td', null, fmt(m.quiz)), h('td', { class: 'b' }, fmt(m.t50)),
        h('td', { class: 'fl' }, m.flags.map(f => h('span', { title: FLAGS[f][1] }, FLAGS[f][0])))))));
  }
  function detailTable(rows) {
    const hdr = h('tr', null, h('th', { rowspan: 2 }, 'م'), h('th', { rowspan: 2 }, 'الاسم'), ...QUIZZES.map(q => h('th', { rowspan: 2 }, q.short || q.name)),
      h('th', { colspan: SCHEME.length + 1 }, 'الأسابيع ١–٦'), h('th', { colspan: SCHEME.length + 1 }, 'الأسابيع ٧–١٢'), h('th', { rowspan: 2 }, '/' + ar(cwMax())), h('th', { rowspan: 2 }, '/' + ar(totalMax())));
    const hdr2 = h('tr', null, [1, 2].map(() => [...SCHEME.map(c => h('th', { class: 'v' }, c.short, h('small', null, c.max))), h('th', { class: 'v' }, 'المجموع')]));
    return h('table', { class: 'tbl det' }, h('thead', null, hdr, hdr2),
      h('tbody', null, rows.map(({ p, m }) => h('tr', { onclick: go(p), class: m.flags.includes('under') ? 'under' : '' },
        h('td', null, p.no), h('td', { class: 'nm' }, p.short), ...QUIZZES.map(q => h('td', null, fmt(m.qs[q.id]))),
        [1, 2].map(hh => [...SCHEME.map(c => { const x = m.h[hh][c.id]; return h('td', { class: 's-' + x.src + (isProg(x.src) ? ' prog' : '') + (x.adj ? ' adj' : '') }, fmt(x.v)); }), h('td', { class: 'b' }, fmt(m['t' + hh]))]),
        h('td', { class: 'b' }, fmt(m.t30)), h('td', { class: 'b' }, fmt(m.t50))))));
  }

  // quick entry for the whole class: quiz marks, or one project sheet
  function entry(kind, qid) { st.entry = { kind, q: qid || (QUIZZES[0] && QUIZZES[0].id), vals: {}, late: {}, title: '', max: 8, half: curHalf() }; draw(); }
  function entryPanel(ps) {
    const en = st.entry, q = en.kind === 'quiz', QZ = QUIZZES.find(x => x.id === en.q) || QUIZZES[0];
    const lastQuiz = {}; for (const e of live()) if (e.k === 'quiz' && e.cls === cls && (e.q || QUIZZES[0].id) === QZ.id) lastQuiz[e.pid] = e.v;
    return h('section', { class: 'card entry' },
      h('div', { class: 'chead' }, h('h3', null, q ? `${QZ.name} (من ${ar(QZ.max)})` : 'ورقة مشروع للصف'),
        h('button', { class: 'x', onclick: () => { st.entry = null; draw(); } }, '✕')),
      q ? null : h('div', { class: 'frow' },
        h('input', { placeholder: 'اسم الورقة: مثل الوحدة الثانية', value: en.title, oninput: e => en.title = e.target.value }),
        h('label', { class: 'mini' }, 'من ', h('input', { type: 'number', class: 'num', value: en.max, oninput: e => en.max = Number(e.target.value) || 8 })),
        h('select', { onchange: e => en.half = Number(e.target.value) }, [1, 2].map(n => h('option', { value: n, selected: en.half === n }, n === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢')))),
      h('p', { class: 'muted' }, q ? 'اكتب الدرجة ثمّ انتقل إلى التالي. الفارغ لا يُحفظ.' : 'اكتب درجة من سلّم فقط ؛ من لم يسلّم اتركه فارغًا. علّم «متأخّر» إن تأخّر.'),
      h('div', { class: 'elist' }, ps.map(p => h('div', { class: 'erow' },
        avatar(p, 32), h('span', { class: 'nm' }, p.no + ' ' + p.short),
        q && lastQuiz[p.id] != null ? h('small', { class: 'muted' }, `(${lastQuiz[p.id]})`) : null,
        h('input', { type: 'number', class: 'num', inputmode: 'decimal', step: '0.5', min: 0, max: q ? QZ.max : en.max, value: en.vals[p.id] ?? '', oninput: e => { en.vals[p.id] = e.target.value; },
          onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); const all = [...el.querySelectorAll('.elist input.num')]; const i = all.indexOf(e.target); all[i + 1] && all[i + 1].focus(); } } }),
        q ? null : h('label', { class: 'mini' }, h('input', { type: 'checkbox', checked: !!en.late[p.id], onchange: e => en.late[p.id] = e.target.checked }), ' متأخّر')))),
      h('div', { class: 'frow end' }, h('button', { class: 'btn pri', onclick: () => saveEntry(ps) }, 'احفظ')));
  }
  async function saveEntry(ps) {
    const en = st.entry, q = en.kind === 'quiz', list = [], QZ = QUIZZES.find(x => x.id === en.q) || QUIZZES[0];
    for (const p of ps) {
      const raw = en.vals[p.id]; if (raw == null || raw === '') continue;
      const v = Number(raw); if (isNaN(v)) continue;
      const max = q ? Number(QZ.max) : en.max;
      if (v < 0 || v > max) { toast(`${p.short}: الدرجة بين ٠ و ${max}`, { kind: 'bad' }); return; }
      list.push(q ? { cls, pid: p.id, k: 'quiz', q: QZ.id, v } : { cls, pid: p.id, k: 'proj', v, max: en.max, half: en.half, late: en.late[p.id] ? 1 : 0, note: en.title });
    }
    if (!list.length) { toast('لم تُكتب أيّ درجة'); return; }
    const evs = await addEvents(list);
    st.entry = null;
    toast(`حُفظت ${evs.length} درجة`, { undo: async () => { for (const e of evs) await setDeleted(e); } });
  }

  draw();
  return { title: 'الدرجات', sub: c.title, back: '#/c/' + encodeURIComponent(cls), el, live: draw };
}

// the school's sheet: the same layout as the first term (detailed /30 and /50), one class per page
function printView(c) {
  const ps = pupilsOf(c.id), rows = ps.map(p => ({ p, m: compute(p.id) }));
  const s = S.settings;
  const head = (title) => h('div', { class: 'phd' }, h('h1', null, title), h('p', null, `${c.title}   ·   المعلّم: ${s.teacher || '…………'}   ·   ${s.term || ''}`));
  const sign = () => h('div', { class: 'psign' }, h('span', null, 'توقيع المعلّم: …………………'), h('span', null, 'توقيع رئيس القسم: …………………'));
  const det = h('div', { class: 'page land' }, head(`كشف درجات الأعمال – ${s.subject || ''}`),
    h('table', { class: 'ptbl' },
      h('thead', null,
        h('tr', null, h('th', { rowspan: 2 }, 'م'), h('th', { rowspan: 2 }, 'اسم الطالب'), ...QUIZZES.map(q => h('th', { rowspan: 2 }, (q.short || q.name) + ' ' + ar(q.max))),
          h('th', { colspan: SCHEME.length + 1 }, 'الأسابيع ١–٦ (' + ar(halfMax()) + ')'), h('th', { colspan: SCHEME.length + 1 }, 'الأسابيع ٧–١٢ (' + ar(halfMax()) + ')'), h('th', { rowspan: 2 }, 'المجموع ' + ar(cwMax())), h('th', { rowspan: 2 }, 'المجموع ' + ar(totalMax()))),
        h('tr', null, [1, 2].map(() => [...SCHEME.map(col => h('th', null, col.short, ' ', ar(col.max))), h('th', null, 'المجموع ' + ar(halfMax()))]))),
      h('tbody', null, rows.map(({ p, m }) => h('tr', null, h('td', null, p.no), h('td', { class: 'nm' }, p.name), ...QUIZZES.map(q => h('td', null, fmt(m.qs[q.id]))),
        [1, 2].map(hh => [...SCHEME.map(col => h('td', null, fmt(m.h[hh][col.id].v))), h('td', { class: 'b' }, fmt(m['t' + hh]))]),
        h('td', { class: 'b' }, fmt(m.t30)), h('td', { class: 'b' + (m.flags.includes('under') ? ' u' : '') }, fmt(m.t50)))))),
    sign());
  const fifty = h('div', { class: 'page' }, head(`كشف الدرجات من ${ar(totalMax())} – ${s.subject || ''}`),
    h('table', { class: 'ptbl p50' },
      h('thead', null, h('tr', null, ['م', 'اسم الطالب', (QUIZZES.length > 1 ? 'القصيرة ' : 'القصير ') + ar(quizMax()), 'الأعمال ' + ar(cwMax()), 'المجموع ' + ar(totalMax())].map(t => h('th', null, t)))),
      h('tbody', null, rows.map(({ p, m }) => h('tr', null, h('td', null, p.no), h('td', { class: 'nm' }, p.name), h('td', null, fmt(m.quiz)), h('td', null, fmt(m.t30)), h('td', { class: 'b' + (m.flags.includes('under') ? ' u' : '') }, fmt(m.t50)))))),
    sign());
  const missing = rows.filter(r => r.m.missing || r.m.quiz == null).length;
  const el = h('div', { class: 'print' },
    h('div', { class: 'noprint pbar' },
      h('a', { class: 'btn', href: '#/m/' + encodeURIComponent(c.id) }, '‹ رجوع'),
      missing ? h('span', { class: 'warn' }, `تنبيه: ${missing} طالبًا ينقصهم عمود أو درجة القصير (—)`) : h('span', { class: 'muted' }, 'جاهز للطباعة'),
      h('button', { class: 'btn pri', onclick: () => window.print() }, '🖨️ اطبع')),
    det, fifty);
  return { bare: true, el };
}

// which marks are the teacher's and which the app's (his rule, 13 Dec)
export function legend() {
  return h('p', { class: 'legend' },
    h('span', { class: 'lg' }, '٢'), ' منك (فحصك ، أوراقك ، ما أدخلته)   ',
    h('span', { class: 'lg prog' }, '٢'), ' من البرنامج (محسوبة من التسجيلات أو مقدَّرة)');
}
