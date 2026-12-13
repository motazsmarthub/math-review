// «📥 أدخل ملفًّا»: drop whatever you have — a Teams grades export, a Forms results file, any Excel or CSV list, or a folder of photos.
// The app works out the name column and the mark column, matches the names to your class (no AI), and shows everything for one check:
// sure matches are ticked, doubtful ones are marked to look at, unknown ones wait for you to choose. Then «اعتمد».
// Everything recorded from a file says so («من ملف: …»), so it never mixes with what you recorded yourself.
import { S, pupilsOf, pupil, addEvents, setDeleted, live, putPhoto } from '../store.js';
import { h, fill, toast, avatar } from '../ui.js';
import { QUIZZES, curHalf, ar, fmt, r05 } from '../model.js';
import { readTable, understandTable, toDate, num } from '../files.js';
import { matchNames, guessClass } from '../match.js';
import { thumb } from './settings.js';

const IMG = /\.(jpe?g|png|webp|gif|bmp|heic)$/i;
const CONFW = { sure: 'واثق', maybe: 'راجِعه', none: 'لم يُعرف' };

export function viewImport(arg) {
  const el = h('div', { class: 'importer' });
  const st = { cls: arg || (S.classes[0] && S.classes[0].id) || '', step: 'drop' };

  function drop() {
    const input = h('input', { type: 'file', multiple: true, style: { display: 'none' }, onchange: e => take([...e.target.files]) });
    const folder = h('input', { type: 'file', multiple: true, webkitdirectory: true, style: { display: 'none' }, onchange: e => take([...e.target.files]) });
    const zone = h('div', { class: 'dropzone', onclick: () => input.click() },
      h('div', { class: 'dz1' }, '📥'),
      h('div', { class: 'dz2' }, 'اسحب الملف هنا ، أو اضغط لتختاره'),
      h('div', { class: 'muted' }, 'درجات تيمز ، نتائج فورمز ، أيّ ملف Excel أو CSV فيه أسماء ودرجات ، أو صور الطلاب'));
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('over'); take([...e.dataTransfer.files]); });
    fill(el, zone, input, folder,
      h('div', { class: 'frow center wrap' },
        h('button', { class: 'btn', onclick: () => input.click() }, '📄 اختر ملفًّا'),
        h('button', { class: 'btn', onclick: () => folder.click() }, '🗂️ اختر مجلّد صور')),
      h('details', { class: 'card muted small' }, h('summary', null, 'من أين أحصل على الملف؟'),
        h('p', null, 'تيمز: الواجبات ← الدرجات ← «تصدير إلى Excel». فورمز: الاستجابات ← «فتح في Excel». أو أيّ كشف عندك فيه عمود للأسماء وعمود للدرجات.'),
        h('p', null, 'الصور: مجلّد فيه صورة لكلّ طالب ، واسم الصورة اسمه (الاسم الأوّل واسم العائلة يكفيان).')));
  }

  async function take(files) {
    if (!files.length) return;
    const imgs = files.filter(f => IMG.test(f.name));
    if (imgs.length && imgs.length >= files.length / 2) return photos(imgs);
    try {
      const t = await readTable(files[0]);
      const u = understandTable(t.rows);
      if (!u.body.length) throw new Error('empty');
      st.t = t; st.u = u; st.kind = 'hw'; st.q = QUIZZES[0] && QUIZZES[0].id; st.half = curHalf(); st.due = ''; st.title = (u.markCol != null && !/^(total points|إجمالي النقاط|points|score|grade|الدرجة|النقاط)$/i.test(String(u.head[u.markCol]).trim()) && String(u.head[u.markCol]).trim()) || t.name.replace(/\.[^.]+$/, '');
      st.max = u.max || 10;
      // the class: from a «class» column if there is one, else the one chosen
      const cc = u.cols.find(c => /الصف|الفصل|class|section/i.test(String(c.head)));
      if (cc) { const g = guessClass(u.body[0][cc.j] || ''); if (g) st.cls = g; }
      table();
    } catch (e) {
      toast(e.message === 'old-xls' ? 'هذا ملف Excel قديم (.xls). احفظه من Excel بصيغة .xlsx أو CSV ثمّ أعد المحاولة.' : 'لم أستطع قراءة هذا الملف. جرّب حفظه بصيغة Excel (.xlsx) أو CSV.', { kind: 'bad', ms: 7000 });
    }
  }

  // ---- a table of names and marks ----
  function rowsFromTable() {
    const u = st.u, rows = [];
    for (const r of u.body) {
      const name = u.lastCol != null ? `${r[u.nameCol] || ''} ${r[u.lastCol] || ''}`.trim() : String(r[u.nameCol] ?? '').trim();
      if (!name) continue;
      const mark = u.markCol != null ? num(r[u.markCol]) : null;
      const time = u.timeCol != null ? toDate(r[u.timeCol]) : null;
      rows.push({ name, mark, time });
    }
    // the same boy several times (Forms allows more than one try): keep his best, and remember the time of that try
    const by = {};
    for (const r of rows) { const k = r.name; if (!by[k] || (r.mark ?? -1) > (by[k].mark ?? -1)) by[k] = Object.assign({}, r, { tries: (by[k] ? by[k].tries : 0) + 1 }); else by[k].tries++; }
    return Object.values(by);
  }
  function table() {
    const u = st.u, rows = rowsFromTable();
    const m = matchNames(rows.map(r => r.name), st.cls || null);
    const ps = st.cls ? pupilsOf(st.cls) : S.pupils.filter(p => !p.gone);
    const items = rows.map((r, i) => ({ r, m: m[i], on: m[i].conf !== 'none', pid: m[i].pid }));
    const counts = { sure: m.filter(x => x.conf === 'sure').length, maybe: m.filter(x => x.conf === 'maybe').length, none: m.filter(x => x.conf === 'none').length };
    const colSel = (val, set, allowNone) => h('select', { onchange: e => { set(e.target.value === '' ? null : Number(e.target.value)); table(); } },
      allowNone ? h('option', { value: '' }, '—') : null, u.cols.map(c => h('option', { value: c.j, selected: c.j === val }, c.head)));
    const done = live().filter(e => e.file === st.t.name && e.k === st.kind).length;
    fill(el,
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, '📄 ' + st.t.name), h('button', { class: 'btn sm', onclick: drop }, 'ملف آخر')),
        h('p', { class: 'muted' }, `${ar(rows.length)} اسمًا في الملف.` + (done ? ` ⚠️ استُورد هذا الملف من قبل (${ar(done)} تسجيلًا) ؛ المكرّر لن يُسجَّل مرّتين.` : '')),
        h('div', { class: 'igrid' },
          h('label', { class: 'fl' }, h('span', null, 'الصف'), h('select', { onchange: e => { st.cls = e.target.value; table(); } },
            h('option', { value: '' }, 'كلّ الصفوف'), S.classes.map(c => h('option', { value: c.id, selected: c.id === st.cls }, c.title)))),
          h('label', { class: 'fl' }, h('span', null, 'عمود الاسم'), colSel(u.nameCol, v => u.nameCol = v)),
          h('label', { class: 'fl' }, h('span', null, 'عمود الدرجة'), colSel(u.markCol, v => u.markCol = v, true)),
          h('label', { class: 'fl' }, h('span', null, 'الدرجة من'), h('input', { type: 'number', class: 'num', min: 1, step: 0.5, value: st.max, onchange: e => { st.max = Number(e.target.value) || st.max; table(); } }))),
        h('fieldset', { class: 'fchoice' }, h('legend', null, 'ماذا يكون هذا الملف؟'),
          h('div', { class: 'chips' }, [['hw', 'واجب'], ['proj', 'ورقة مشروع'], ['quiz', 'اختبار قصير']].map(([v, l]) =>
            h('label', { class: 'chip' }, h('input', { type: 'radio', name: 'kind', checked: st.kind === v, onchange: () => { st.kind = v; table(); } }), h('span', null, l))))),
        st.kind === 'quiz' && QUIZZES.length > 1 ? h('label', { class: 'fl' }, h('span', null, 'أيّ اختبار؟'), h('select', { onchange: e => { st.q = e.target.value; } }, QUIZZES.map(q => h('option', { value: q.id, selected: q.id === st.q }, q.name)))) : null,
        st.kind === 'quiz' ? (() => { const Q = QUIZZES.find(q => q.id === st.q) || QUIZZES[0]; return Number(Q.max) !== Number(st.max) ? h('p', { class: 'warn' }, `الدرجات من ${ar(st.max)} ، والاختبار من ${ar(Q.max)}: ستُحوَّل (× ${fmt(Q.max / st.max)}).`) : null; })() : null,
        st.kind !== 'quiz' ? h('div', { class: 'igrid' },
          h('label', { class: 'fl' }, h('span', null, 'الاسم الذي يظهر في السجلّ'), h('input', { value: st.title, oninput: e => st.title = e.target.value })),
          st.kind === 'proj' ? h('label', { class: 'fl' }, h('span', null, 'النصف'), h('select', { onchange: e => st.half = Number(e.target.value) }, [1, 2].map(n => h('option', { value: n, selected: st.half === n }, n === 1 ? 'الأسابيع ١–٦' : 'الأسابيع ٧–١٢')))) : null,
          st.kind === 'proj' && u.timeCol != null ? h('label', { class: 'fl' }, h('span', null, 'آخر موعد (المتأخّر ينقص)'), h('input', { type: 'datetime-local', value: st.due, onchange: e => { st.due = e.target.value; table(); } })) : null) : null),
      h('section', { class: 'card' },
        h('div', { class: 'chead' },
          h('h3', null, `المطابقة: ${CONFW.sure} ${ar(counts.sure)} · ${CONFW.maybe} ${ar(counts.maybe)} · ${CONFW.none} ${ar(counts.none)}`),
          h('button', { class: 'btn pri', onclick: () => save(items) }, 'اعتمد المحدّد')),
        h('p', { class: 'muted small' }, 'الأخضر واثق. الأصفر راجعه. الرماديّ لم يُعرف: اختر له اسمًا أو اتركه. أزل العلامة عمّن لا تريده.'),
        h('div', { class: 'mlist' }, items.map(it => h('div', { class: 'mrow2 c-' + it.m.conf },
          h('input', { type: 'checkbox', checked: it.on, onchange: e => it.on = e.target.checked }),
          h('span', { class: 'src' }, it.r.name, it.r.tries > 1 ? h('small', null, ` (${ar(it.r.tries)} محاولات ، الأفضل)`) : null),
          h('span', { class: 'arrow' }, '←'),
          h('select', { onchange: e => { it.pid = e.target.value || null; it.on = !!it.pid; e.target.closest('.mrow2').querySelector('input').checked = it.on; } },
            h('option', { value: '' }, '— لا أحد —'),
            it.m.alts.length ? h('optgroup', { label: 'الأقرب' }, it.m.alts.map(a => h('option', { value: a.pid, selected: a.pid === it.pid }, pupil(a.pid).short + ' (' + pupil(a.pid).cls + ')'))) : null,
            h('optgroup', { label: 'كلّ الطلاب' }, ps.map(p => h('option', { value: p.id, selected: !it.m.alts.some(a => a.pid === it.pid) && p.id === it.pid }, p.no + ' ' + p.short)))),
          h('span', { class: 'mk' }, it.r.mark == null ? '—' : fmt(it.r.mark)))))));
  }

  async function save(items) {
    const Q = QUIZZES.find(q => q.id === st.q) || QUIZZES[0];
    const due = st.due ? new Date(st.due) : null;
    const already = new Set(live().filter(e => e.file === st.t.name && e.k === st.kind).map(e => e.pid));
    const list = [], seen = new Set();
    for (const it of items) {
      if (!it.on || !it.pid || seen.has(it.pid) || already.has(it.pid)) continue;
      seen.add(it.pid);
      const p = pupil(it.pid), mark = it.r.mark;
      const base = { cls: p.cls, pid: p.id, src: 'file', file: st.t.name };
      if (st.kind === 'hw') list.push(Object.assign(base, { k: 'hw', v: mark == null ? 1 : Math.max(0, Math.min(1, mark / st.max)), note: st.title }));
      if (st.kind === 'proj' && mark != null) list.push(Object.assign(base, { k: 'proj', v: mark, max: st.max, half: st.half, late: due && it.r.time && it.r.time > due ? 1 : 0, note: st.title }));
      if (st.kind === 'quiz' && mark != null) list.push(Object.assign(base, { k: 'quiz', q: Q.id, v: r05(mark * Number(Q.max) / st.max) }));
    }
    if (!list.length) { toast('لا شيء جديد لتسجيله'); return; }
    const evs = await addEvents(list);
    toast(`سُجّل ${ar(evs.length)} من الملف`, { undo: async () => { for (const e of evs) await setDeleted(e); }, ms: 8000 });
    drop();
  }

  // ---- a folder of photos ----
  async function photos(files) {
    const names = files.map(f => f.name.replace(/\.[^.]+$/, '').replace(/^\s*\d+\s*[-–._)]*\s*/, '').replace(/[_]+/g, ' '));
    const m = matchNames(names, st.cls || null);
    const items = files.map((f, i) => ({ f, m: m[i], pid: m[i].pid, on: m[i].conf !== 'none', url: URL.createObjectURL(f) }));
    const ps = st.cls ? pupilsOf(st.cls) : S.pupils.filter(p => !p.gone);
    const counts = { sure: m.filter(x => x.conf === 'sure').length, maybe: m.filter(x => x.conf === 'maybe').length, none: m.filter(x => x.conf === 'none').length };
    fill(el,
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, `🖼️ ${ar(files.length)} صورة`), h('button', { class: 'btn sm', onclick: drop }, 'رجوع')),
        h('label', { class: 'fl' }, h('span', null, 'الصف'), h('select', { onchange: e => { st.cls = e.target.value; photos(files); } },
          h('option', { value: '' }, 'كلّ الصفوف'), S.classes.map(c => h('option', { value: c.id, selected: c.id === st.cls }, c.title))))),
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, `${CONFW.sure} ${ar(counts.sure)} · ${CONFW.maybe} ${ar(counts.maybe)} · ${CONFW.none} ${ar(counts.none)}`),
          h('button', { class: 'btn pri', onclick: async () => {
            let n = 0; const seen = new Set();
            for (const it of items) { if (!it.on || !it.pid || seen.has(it.pid)) continue; seen.add(it.pid); await putPhoto(it.pid, await thumb(it.f)); n++; }
            toast(`أُضيفت ${ar(n)} صورة`); location.hash = '#/c/' + encodeURIComponent(st.cls || (S.classes[0] && S.classes[0].id) || '');
          } }, 'اعتمد المحدّد')),
        h('div', { class: 'mlist' }, items.map(it => h('div', { class: 'mrow2 c-' + it.m.conf },
          h('input', { type: 'checkbox', checked: it.on, onchange: e => it.on = e.target.checked }),
          h('img', { class: 'av', src: it.url, style: { width: '40px', height: '40px' } }),
          h('span', { class: 'src' }, it.f.name),
          h('span', { class: 'arrow' }, '←'),
          h('select', { onchange: e => { it.pid = e.target.value || null; it.on = !!it.pid; e.target.closest('.mrow2').querySelector('input').checked = it.on; } },
            h('option', { value: '' }, '— لا أحد —'),
            ps.map(p => h('option', { value: p.id, selected: p.id === it.pid }, p.no + ' ' + p.short))))))));
  }

  drop();
  return { title: 'أدخل ملفًّا', back: '#/more', el, live: () => { } };
}
