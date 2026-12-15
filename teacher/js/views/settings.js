// «الإعدادات»: teacher and school, the term, classes and their lists, photos, the scheme, the Google Sheet, backups.
import { S, saveSettings, saveClasses, savePupils, pupilsOf, putPhoto, exportAll, importAll, live } from '../store.js';
import { fill, h, sheet, toast, ask, confirmBox, avatar, shortName, download, actions } from '../ui.js';
import { SCHEME, QUIZZES, DEFAULT_COLS, ar, totalMax } from '../model.js';
import { syncNow, syncState, linkThisDevice, openForAnother } from '../sync.js';
import { driveSignIn, driveSignOut, driveState, preloadGoogle, signInMsg } from '../drive.js';
import { installRow, isInstalled } from '../install.js';

export function viewSettings(sub, opts = {}) {
  if (sub === 'scheme') return schemeView();
  if (sub === 'sync') return syncView();
  const el = h('div', { class: 'settings' });
  const s = S.settings;
  const inp = (key, label, type = 'text', extra = {}) => h('label', { class: 'fl' }, h('span', null, label, extra.hint && h('small', null, extra.hint)),
    h('input', Object.assign({ type, value: s[key] ?? '', onchange: async e => { s[key] = type === 'number' ? Number(e.target.value) : e.target.value.trim(); await saveSettings(); toast('حُفظ'); } }, extra.attrs || {})));

  function draw() {
    fill(el, 
      opts.first ? h('section', { class: 'card hello' },
        h('h2', null, 'أهلًا بك في مساعد المعلّم'),
        h('p', null, 'سجّل في الحصّة بلمسة: مشاركة ، سلوك ، كتاب ، واجب. والدرجات تُحسب وحدها ، ولكلّ درجة دليلها.'),
        h('p', { class: 'muted' }, 'ابدأ بإضافة صفوفك وأسماء طلابها ، ثمّ اضغط «ابدأ».'),
        driveState().on ? h('p', null, '☁️ داخل بحساب جوجل: ' + (S.settings.drive.email || '') + (driveState().busy ? ' · جارٍ إحضار صفوفك…' : ' · لا صفوف فيه بعد. أضفها هنا ، وتُحفظ فيه وحدها.'))
          : h('div', { class: 'hello-in' },
            h('p', null, h('b', null, 'تستعمل البرنامج على جهاز آخر؟'), ' ادخل بالحساب نفسه ، فتصل صفوفك وتسجيلاتك وحدها.'),
            h('button', { class: 'btn pri', onclick: async e => { e.target.disabled = true; try { const r = await driveSignIn(); toast(r.err ? 'دخلت ، لكنّ الإحضار لم يكتمل: ' + r.err : S.settings.setup ? 'وصلت صفوفك ✓' : 'دخلت ✓ لا صفوف في حسابك بعد: أضفها هنا', { kind: r.err ? 'bad' : '', ms: 6000 }); } catch (er) { toast(signInMsg(er), { kind: 'bad', ms: 7000 }); } e.target.disabled = false; } }, 'ادخل بحساب جوجل')),
        // a phone that has not installed it yet: one tap to put it on the home screen
        isInstalled() ? null : h('div', { class: 'list hello-inst' }, installRow())) : null,
      h('section', { class: 'card' }, h('h3', null, 'المعلّم والمدرسة'),
        inp('teacher', 'اسم المعلّم'), inp('school', 'المدرسة'), inp('subject', 'المادّة')),
      h('section', { class: 'card' }, h('h3', null, 'الفصل الدراسي'),
        inp('term', 'اسم الفصل', 'text', { hint: 'يظهر في رأس الكشف المطبوع' }),
        h('div', { class: 'frow wrap' },
          inp('termStart', 'بداية الفصل', 'date'),
          inp('halfDate', 'بداية الأسابيع ٧–١٢', 'date', { hint: 'قبله = النصف الأوّل' }),
          inp('marksDue', 'موعد تسليم الدرجات', 'date')),
        h('div', { class: 'frow wrap' },
          inp('pass', 'درجة النجاح من ' + ar(totalMax()), 'number', { attrs: { min: 0, step: 0.5 } }),
          h('a', { class: 'btn sm', href: '#/s/scheme' }, '🧮 الأعمدة والاختبارات القصيرة')),
        s.terms.length ? h('label', { class: 'fl' }, h('span', null, 'الفصل المعروض', h('small', null, 'الفصول السابقة محفوظة كما هي')),
          h('select', { onchange: e => switchTerm(e.target.value) }, [...s.terms, { id: s.termId, term: s.term }].map(t => h('option', { value: t.id, selected: t.id === s.termId }, t.term)))) : null,
        h('div', { class: 'frow end' }, h('button', { class: 'btn sm', onclick: newTerm }, '+ بدء فصل جديد'))),
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, 'الصفوف'), h('button', { class: 'btn sm pri', onclick: addClass }, '+ صف')),
        S.classes.length ? h('div', { class: 'list' }, S.classes.map(c => classRow(c))) : h('p', { class: 'empty' }, 'لا صفوف بعد.')),
      h('section', { class: 'card' }, h('h3', null, '✔️ درجات الحصّة'),
        h('label', { class: 'fl check' }, h('input', { type: 'checkbox', checked: s.review === true, onchange: async e => {
          const box = e.target;
          if (box.checked) {
            // turning it on: first say plainly what it does
            const ok = await confirmBox('مراجعة درجات الحصّة',
              'عند تفعيلها لا يُحسب ما تعطيه في الحصّة فورًا: +١ مشاركة ، والفكرة المتميّزة ، وملاحظة السلوك. ' +
              'بعد الحصّة يظهر لك في «ما ينتظرك» زرّ «راجع الحصّة»: تعلّم ما يُحسب ، وما لا تعلّمه يصير «للعرض فقط»: رآه الطلاب في الحصّة ، ولا يدخل الدرجات. ' +
              'تنفع حين تعطي درجات لتهدئة الصفّ أو لتشجيعه. ولا يُحسب شيء من الحصّة حتى تراجعها.', { ok: 'فعّلها' });
            if (!ok) { box.checked = false; return; }
            s.review = true; await saveSettings(); toast('فُعّلت: تنتظر درجات الحصّة مراجعتك قبل أن تُحسب', { ms: 5000 });
          } else { s.review = false; await saveSettings(); toast('أُوقفت: تُحسب درجات الحصّة فورًا (ومنها ما كان ينتظر)', { ms: 5000 }); }
        } }),
          h('span', null, 'راجعها بعد الحصّة قبل أن تُحسب', h('small', null, 'مغلقة إلى أن تفعّلها. +١ والفكرة المتميّزة والسلوك: تعلّم ما يُحسب ، والباقي «للعرض فقط» (رآه الطلاب ولا يدخل الدرجات).'))),
        h('p', { class: 'muted small' }, 'وضع خفيّ: اضغط مطوّلًا على «⭐ مشاركة» في الصف ، فتصير ☆: تظهر +١ كالعادة ولا تُحسب. اضغط مطوّلًا مرّة أخرى للرجوع.')),
      h('section', { class: 'card' }, h('h3', null, '💡 المساعد'),
        h('label', { class: 'fl check' }, h('input', { type: 'checkbox', checked: !!s.estimate, onchange: async e => { s.estimate = e.target.checked; await saveSettings(); toast(s.estimate ? 'المساعد يعمل: انظر صفحة الدرجات' : 'أُوقف المساعد'); } }),
          h('span', null, 'يقترح درجة لمن لا درجة له', h('small', null, 'من العمود نفسه في النصف الآخر ، ومن أقرب زملائه إليه ، ومن درجة القصير. أنت تقبل أو ترفض.')))),
      h('section', { class: 'card' }, h('h3', null, 'أخرى'),
        h('div', { class: 'list' },
          link('#/s/scheme', '🧮', 'توزيع الدرجات', 'الأعمدة وطريقة حساب كلّ عمود'),
          link('#/s/sync', '☁️', 'الحفظ في جوجل', driveState().on ? 'في حسابك ' + (s.drive.email || '') : s.sync.url ? 'في جدولك على جوجل' : 'على هذا الجهاز فقط: ادخل بحساب جوجل'),
          h('button', { class: 'row link', onclick: backup }, h('span', { class: 'rico' }, '💾'), h('span', { class: 'rmain' }, 'نسخة احتياطيّة', h('small', null, 'احفظ ملفًّا بكلّ التسجيلات ، أو استرجعه')), h('span', { class: 'chev' }, '‹')))),
      opts.first ? h('div', { class: 'frow end' }, h('button', { class: 'btn pri big', disabled: !S.classes.some(c => pupilsOf(c.id).length), onclick: async () => { s.setup = true; await saveSettings(); location.hash = '#/'; } }, 'ابدأ')) : null,
      h('p', { class: 'muted small' }, 'أسماء الطلاب ودرجاتهم وصورهم تبقى على هذا الجهاز وفي حسابك أنت على جوجل فقط.'));
  }
  const link = (href, ic, t, sub) => h('a', { class: 'row link', href }, h('span', { class: 'rico' }, ic), h('span', { class: 'rmain' }, t, sub && h('small', null, sub)), h('span', { class: 'chev' }, '‹'));

  function classRow(c) {
    const n = pupilsOf(c.id).length, ph = pupilsOf(c.id).filter(p => S.photos.has(p.id)).length;
    return h('div', { class: 'row' }, h('span', { class: 'rico' }, '👥'),
      h('span', { class: 'rmain' }, c.title, h('small', null, `${n} طالبًا${n ? ` · صور ${ph}` : ''}`)),
      h('span', { class: 'ractions' },
        h('button', { class: 'btn sm', onclick: () => rosterEditor(c) }, 'الأسماء'),
        n ? h('button', { class: 'btn sm', onclick: () => photos(c) }, 'الصور') : null,
        h('button', { class: 'btn sm', onclick: () => editClass(c) }, '✎')));
  }

  // a new term: the old one is kept (its records, dates and name) and can be shown again; nothing is deleted
  const TERM_KEYS = ['term', 'termStart', 'halfDate', 'marksDue'];
  async function newTerm() {
    const o = await ask('بدء فصل جديد', [
      { name: 'term', type: 'text', label: 'اسم الفصل', value: 'الفصل الدراسي الثاني ٢٠٢٦/٢٠٢٧', required: true },
      { name: 'termStart', type: 'date', label: 'بداية الفصل' },
      { name: 'halfDate', type: 'date', label: 'بداية الأسابيع ٧–١٢' },
      { name: 'marksDue', type: 'date', label: 'موعد تسليم الدرجات' }
    ], { ok: 'ابدأ الفصل' });
    if (!o) return;
    const old = { id: s.termId }; for (const k of TERM_KEYS) old[k] = s[k];
    s.terms = s.terms.filter(t => t.id !== s.termId).concat(old);
    s.termId = 't' + (Math.max(1, ...s.terms.map(t => Number(String(t.id).slice(1)) || 1)) + 1);
    for (const k of TERM_KEYS) s[k] = o[k] || '';
    await saveSettings(); toast(`بدأ ${s.term}. سجلّ الفصل السابق محفوظ.`, { ms: 5000 });
  }
  async function switchTerm(id) {
    if (id === s.termId) return;
    const cur = { id: s.termId }; for (const k of TERM_KEYS) cur[k] = s[k];
    const t = s.terms.find(x => x.id === id); if (!t) return;
    s.terms = s.terms.filter(x => x.id !== id).concat(cur);
    s.termId = id; for (const k of TERM_KEYS) s[k] = t[k] || '';
    await saveSettings(); toast(`المعروض الآن: ${s.term}`);
  }

  async function addClass() {
    const o = await ask('صف جديد', [
      { name: 'title', type: 'text', label: 'اسم الصف كما يُكتب', ph: 'ف 6ـ1', required: true },
      { name: 'grade', type: 'choice', label: 'الصف الدراسي', options: ['6', '7', '8', '9'].map(g => ({ v: g, label: 'الصف ' + { 6: 'السادس', 7: 'السابع', 8: 'الثامن', 9: 'التاسع' }[g] })) }
    ], { ok: 'أضف' });
    if (!o || !o.title) return;
    const id = o.title.replace(/[^\d]+/g, '-').replace(/^-|-$/g, '') || ('c' + (S.classes.length + 1));
    if (S.classes.some(c => c.id === id)) { toast('هذا الصف موجود'); return; }
    S.classes.push({ id, title: o.title, grade: o.grade });
    await saveClasses();
    rosterEditor(S.classes[S.classes.length - 1]);
  }
  async function editClass(c) {
    const o = await ask('تعديل الصف', [{ name: 'title', type: 'text', label: 'اسم الصف', value: c.title, required: true }], { ok: 'احفظ' });
    if (!o) return;
    c.title = o.title; await saveClasses();
  }

  function rosterEditor(c) {
    const cur = pupilsOf(c.id).map(p => p.name).join('\n');
    const ta = h('textarea', { rows: 14, class: 'roster', placeholder: 'اسم في كلّ سطر ، بترتيب الكشف.\nيمكن لصق القائمة من Excel أو من كشف المدرسة.' }, cur);
    const close = sheet(`أسماء ${c.title}`, h('div', null,
      h('p', { class: 'muted' }, 'اسم الطالب الكامل في كلّ سطر ، بالترتيب. الرقم في أوّل السطر (إن وُجد) يُؤخذ رقمًا للطالب.'),
      ta,
      h('div', { class: 'frow end' }, h('button', { class: 'btn pri', onclick: async () => { await saveRoster(c, ta.value); close(); } }, 'احفظ القائمة'))), { wide: true });
  }
  async function saveRoster(c, text) {
    const lines = text.split(/\r?\n/).map(l => l.replace(/[‎‏‪-‮⁦-⁩]/g, '').trim()).filter(Boolean);
    const old = S.pupils.filter(p => p.cls === c.id);
    const seen = new Set();
    let i = 0;
    for (const line of lines) {
      i++;
      const m = line.match(/^(\d+)\s*[-–.)\t:]*\s*(.+)$/);
      const no = m ? Number(m[1]) : i, name = (m ? m[2] : line).replace(/\s+/g, ' ').trim();
      if (!name) continue;
      const id = c.id + '#' + String(no).padStart(2, '0');
      seen.add(id);
      const p = S.pupils.find(x => x.id === id);
      if (p) { if (p.name !== name) { p.name = name; p.short = shortName(name); } delete p.gone; }
      else S.pupils.push({ id, cls: c.id, no, name, short: shortName(name) });
    }
    // a name that left the list keeps his records, but is hidden from the class
    let gone = 0;
    for (const p of old) if (!seen.has(p.id)) { p.gone = 1; gone++; }
    await savePupils();
    toast(`حُفظت ${seen.size} اسمًا${gone ? ` ، وأُخفي ${gone}` : ''}`);
  }

  function photos(c) {
    const ps = pupilsOf(c.id);
    const input = h('input', { type: 'file', accept: 'image/*', multiple: true, style: { display: 'none' }, onchange: async e => { await importPhotos(c, [...e.target.files]); close(); photos(c); } });
    const close = sheet(`صور ${c.title}`, h('div', null,
      h('p', { class: 'muted' }, 'اختر صور الطلاب. الصورة تُطابق الطالب برقمه في أوّل اسم الملف (مثل «05 - …») أو باسمه. الصور تبقى على هذا الجهاز فقط.'),
      h('div', { class: 'frow' }, h('button', { class: 'btn pri', onclick: () => input.click() }, '📷 اختر الصور'), input),
      h('div', { class: 'phgrid' }, ps.map(p => h('div', { class: 'phc' }, avatar(p, 54), h('small', null, p.no + ' ' + p.short))))), { wide: true });
  }
  async function importPhotos(c, files) {
    const ps = pupilsOf(c.id); let n = 0; const miss = [];
    for (const f of files) {
      const base = f.name.replace(/\.[^.]+$/, '');
      const m = base.match(/^\s*(\d+)/);
      let p = m ? ps.find(x => x.no === Number(m[1])) : null;
      if (!p) { const nm = base.replace(/^\s*\d+\s*[-–.]?\s*/, '').trim(); p = ps.find(x => x.name === nm) || ps.find(x => nm && x.name.includes(nm)) || ps.find(x => nm.includes(x.short)); }
      if (!p) { miss.push(f.name); continue; }
      await putPhoto(p.id, await thumb(f)); n++;
    }
    toast(`أُضيفت ${n} صورة${miss.length ? ` ، ولم تُطابق ${miss.length}` : ''}`, { ms: 6000 });
  }

  function backup() {
    const input = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' }, onchange: async e => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const o = JSON.parse(await f.text());
        const replace = await confirmBox('استرجاع النسخة', `في الملف ${o.events?.length || 0} تسجيلًا. هل تريد دمجه مع ما على هذا الجهاز؟ (لا يُحذف شيء)`, { ok: 'ادمج' });
        if (!replace) return;
        await importAll(o, 'merge'); toast('اُسترجعت النسخة');
      } catch (err) { toast('هذا الملف ليس نسخة من مساعد المعلّم', { kind: 'bad' }); }
    } });
    const close = sheet('نسخة احتياطيّة', h('div', null,
      h('p', { class: 'muted' }, `على هذا الجهاز ${live().length} تسجيلًا. احفظ نسخة في مكان آمن (لا تنشرها: فيها أسماء ودرجات).`),
      actions([
        { icon: '💾', label: 'احفظ نسخة', sub: 'من دون الصور', onClick: () => download(`muallim-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportAll(false))) },
        { icon: '🖼️', label: 'احفظ نسخة مع الصور', sub: 'ملفّ أكبر ، لنقلها إلى جهاز آخر', onClick: () => download(`muallim-photos-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportAll(true))) },
        { icon: '📂', label: 'استرجع من ملف', keep: true, onClick: () => input.click() }
      ], close), input));
  }

  draw();
  // the welcome page offers «ادخل بحساب جوجل»: Google's code must be ready BEFORE the tap (see drive.js)
  if (opts.first && !driveState().on) preloadGoogle().catch(() => { });
  return { title: opts.first ? 'مساعد المعلّم' : 'الإعدادات', back: opts.first ? null : '#/more', el, live: draw };
}

// a square, small JPEG of the face area (photos are portrait: keep the top part)
export function thumb(file, size = 160) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = img.height > img.width ? (img.height - s) * 0.18 : 0;
      const cv = document.createElement('canvas'); cv.width = cv.height = size;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size);
      g.drawImage(img, sx, sy, s, s, 0, 0, size, size);
      URL.revokeObjectURL(img.src); res(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}

function schemeView() {
  const s = S.settings;
  const el = h('div', { class: 'settings' });
  const num = (key, label, hint) => h('label', { class: 'fl' }, h('span', null, label, hint && h('small', null, hint)),
    h('input', { type: 'number', step: '0.25', min: 0, value: s[key], onchange: async e => { s[key] = Number(e.target.value) || 0; await saveSettings(); toast('حُفظ'); } }));
  const RULE = {
    part: 'مشاركات هذا النصف مقارنةً بالصف: من يبلغ مستوى أعلى الصف (٨٠٪) يأخذ الدرجة كاملة ، ومن لم يشارك ربعها.',
    tools: 'من فحص الكتاب.', hots: 'نصف الدرجة ، وكاملة إذا سُجّلت له «فكرة متميّزة».',
    class: 'من فحص الكتاب.', home: 'من فحص الكتاب ، والواجبات المسجّلة تظهر دليلًا.',
    proj: 'مجموع الأوراق ÷ مجموع درجاتها × درجة العمود ، مقرّبًا لأعلى إلى نصف. المتأخّرة تنقص. من لم يسلّم أقلّ من النصف ، ومن حاول النصف على الأقل.',
    beh: 'كاملة ، وتنقص كلّ ملاحظة سلوك بقدرها.', manual: 'تُدخل يدويًّا من «تعديل درجة» في ملفّ الطالب.'
  };
  // edit a copy, then save it all at once (the whole app follows)
  const cols = (s.cols && s.cols.length ? s.cols : DEFAULT_COLS).map(c => Object.assign({}, c));
  const qs = (s.quizzes && s.quizzes.length ? s.quizzes : QUIZZES).map(q => Object.assign({}, q));
  async function save(msg) {
    s.cols = cols; s.quizzes = qs; s.schemeAt = new Date().toISOString(); await saveSettings(); toast(msg || 'حُفظ التوزيع');
  }
  function draw() {
    const on = cols.filter(c => !c.off), half = on.reduce((a, c) => a + Number(c.max || 0), 0), qt = qs.reduce((a, q) => a + Number(q.max || 0), 0);
    fill(el,
      h('section', { class: 'card' },
        h('h3', null, `المجموع: الأعمال ${ar(half * 2)} (${ar(half)} لكلّ نصف) + القصيرة ${ar(qt)} = ${ar(half * 2 + qt)}`),
        h('p', { class: 'muted' }, 'التوزيع يتغيّر من سنة إلى أخرى: عدّل الأعمدة والاختبارات هنا ، والبرنامج كلّه يتبعها (الحساب ، الجداول ، الكشف المطبوع).')),
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, 'الاختبارات القصيرة'),
          h('button', { class: 'btn sm pri', onclick: () => { const n = qs.length + 1; qs.push({ id: 'q' + Date.now().toString(36), name: 'الاختبار القصير ' + ['', 'الأوّل', 'الثاني', 'الثالث', 'الرابع'][n] || ('الاختبار القصير ' + n), short: 'قصير ' + ar(n), max: 8 }); if (n === 2 && qs[0].name === 'الاختبار القصير') { qs[0].name = 'الاختبار القصير الأوّل'; qs[0].short = 'قصير ١'; } draw(); } }, '+ اختبار')),
        h('div', { class: 'list' }, qs.map((q, i) => h('div', { class: 'row edit' },
          h('input', { class: 'grow', value: q.name, oninput: e => { q.name = e.target.value; } }),
          h('label', { class: 'mini' }, 'من ', h('input', { type: 'number', class: 'num', min: 1, step: 0.5, value: q.max, oninput: e => { q.max = Number(e.target.value) || 0; } })),
          qs.length > 1 ? h('button', { class: 'btn sm', title: 'حذف', onclick: async () => { if (await confirmBox('حذف الاختبار', `«${q.name}»: درجاته المسجّلة تبقى في السجلّ ، لكنّها لا تُحسب.`, { ok: 'احذف', danger: true })) { qs.splice(i, 1); draw(); } } }, '✕') : null))),
        h('p', { class: 'muted small' }, 'مثل: اختبار واحد من ٢٠ ، أو اختباران كلّ واحد من ٨ ، أو من ٦.')),
      h('section', { class: 'card' },
        h('div', { class: 'chead' }, h('h3', null, 'أعمدة الأعمال (لكلّ نصف)'),
          h('button', { class: 'btn sm pri', onclick: () => { cols.push({ id: 'x' + Date.now().toString(36), name: 'عمود جديد', short: 'جديد', max: 1, kind: 'manual' }); draw(); } }, '+ عمود')),
        h('div', { class: 'list' }, cols.map((c, i) => h('div', { class: 'row edit' + (c.off ? ' off' : '') },
          h('label', { class: 'mini', title: 'يُحسب أم لا' }, h('input', { type: 'checkbox', checked: !c.off, onchange: e => { c.off = !e.target.checked; draw(); } })),
          h('span', { class: 'grow' },
            h('input', { value: c.name, oninput: e => { c.name = e.target.value; } }),
            h('small', { class: 'muted' }, (c.judge ? 'تقدير المعلّم · ' : 'دليل · ') + (RULE[c.id] || RULE.manual))),
          h('label', { class: 'mini' }, 'اختصاره ', h('input', { class: 'sh', value: c.short || '', oninput: e => { c.short = e.target.value; } })),
          h('label', { class: 'mini' }, 'من ', h('input', { type: 'number', class: 'num', min: 0, step: 0.5, value: c.max, oninput: e => { c.max = Number(e.target.value) || 0; } })),
          /^x/.test(c.id) ? h('button', { class: 'btn sm', onclick: () => { cols.splice(i, 1); draw(); } }, '✕') : null))),
        h('p', { class: 'muted small' }, 'إطفاء عمود يخرجه من الحساب والجداول (ولا يُحذف شيء من السجلّ). العمود الجديد يُدخل يدويًّا.')),
      h('div', { class: 'frow end' },
        h('button', { class: 'btn', onclick: async () => { if (await confirmBox('الرجوع إلى توزيع المدرسة', 'الأعمدة السبعة (١٥ لكلّ نصف) واختبار قصير واحد من ٢٠.', { ok: 'نعم' })) { s.cols = null; s.quizzes = null; s.schemeAt = new Date().toISOString(); await saveSettings(); location.reload(); } } }, 'الأصل'),
        h('button', { class: 'btn pri', onclick: () => save() }, 'احفظ التوزيع')),
      h('section', { class: 'card' }, h('h3', null, 'قواعد'),
        num('behStep', 'ملاحظة السلوك تنقص', 'الأصل ٠.٥'),
        num('latePen', 'ورقة المشروع المتأخّرة تنقص', 'من درجة الورقة'),
        num('forgotStep', 'نسيان الكتاب ينقص من الأدوات', '٠ = يُسجَّل دليلًا فقط')));
  }
  draw();
  return { title: 'توزيع الدرجات', back: '#/s', el, live: () => { } };
}

// «الحفظ في جوجل»: the teacher's data in his OWN Google account, so the phone and the computer see the same classes.
// For everyone: «ادخل بحساب جوجل» (files the app makes in the teacher's Drive). Below it, the first way (the teacher's own
// Google Sheet program), kept for the teacher who already uses it.
function syncView() {
  const s = S.settings;
  const el = h('div', { class: 'settings' });
  let busyLink = false, busyIn = false;
  function draw() {
    const st = syncState(), dv = driveState();
    const when = t => t ? new Date(t).toLocaleTimeString('ar-KW-u-nu-latn', { hour: 'numeric', minute: '2-digit' }) : '';
    const linkBtn = async () => {
      busyLink = true; draw();
      try { const r = await linkThisDevice(); toast(r.err ? 'رُبط الجهاز ، لكن الإرسال لم يكتمل: ' + r.err : 'رُبط هذا الجهاز ✓ وكلّ شيء محفوظ في جدولك', { kind: r.err ? 'bad' : '', ms: 6000 }); }
      catch (e) { toast(String(e.message) === 'closed' ? 'الربط مغلق الآن: افتحه من جهاز مربوط («اربط جهازًا آخر») ثمّ حاول خلال ربع ساعة' : 'لم يتمّ الربط: ' + e.message, { kind: 'bad', ms: 7000 }); }
      busyLink = false; draw();
    };
    const signIn = async choose => {
      busyIn = true; draw();
      try { const r = await driveSignIn({ choose }); toast(r.err ? 'دخلت ، لكنّ الحفظ لم يكتمل: ' + r.err : 'دخلت ✓ كلّ شيء محفوظ في حسابك على جوجل', { kind: r.err ? 'bad' : '', ms: 6000 }); }
      catch (e) { toast(signInMsg(e), { kind: 'bad', ms: 7000 }); }
      busyIn = false; draw();
    };
    const sheetCard = h('section', { class: 'card' }, h('h3', null, 'جدول جوجل الخاصّ بك'),
      !st.sheet ? h('div', null,
        h('p', null, 'هذا الجهاز غير مربوط بجدول.'),
        h('div', { class: 'frow' }, h('button', { class: 'btn', disabled: busyLink || !s.sync.url, onclick: linkBtn }, busyLink ? 'جارٍ…' : '🔗 اربط هذا الجهاز بالجدول')),
        h('p', { class: 'muted small' }, 'يعمل إذا كان الربط مفتوحًا: افتحه من جهاز مربوط («اربط جهازًا آخر») ، ثمّ اضغط هنا خلال ربع ساعة.'))
        : h('div', null,
          h('p', null, st.err && !dv.on ? '⚠️ ' + st.err : 'مربوط ✓'),
          h('div', { class: 'frow wrap' },
            h('button', { class: 'btn', onclick: async () => { try { await openForAnother(); shareLink(); } catch (e) { toast('لم يُفتح: ' + e.message, { kind: 'bad' }); } } }, '📱 اربط جهازًا آخر بالجدول'))),
      h('label', { class: 'fl' }, h('span', null, 'عنوان برنامج الجدول'), h('input', { value: s.sync.url, dir: 'ltr', onchange: async e => { s.sync.url = e.target.value.trim(); s.sync.seq = 0; await saveSettings(); } })));
    fill(el,
      h('section', { class: 'card' }, h('h3', null, '☁️ حسابك على جوجل'),
        !dv.on ? h('div', null,
          h('p', null, 'احفظ صفوفك وتسجيلاتك وصور طلابك في حسابك أنت على جوجل: تراها على هاتفك وحاسوبك معًا ، ولا تضيع إذا ضاع الجهاز.'),
          h('div', { class: 'frow' }, h('button', { class: 'btn pri big', disabled: busyIn, onclick: () => signIn() }, busyIn ? 'جارٍ…' : 'ادخل بحساب جوجل')),
          h('p', { class: 'muted small' }, 'تُحفظ في مجلّد «مساعد المعلّم» في Google Drive الخاصّ بك. البرنامج يرى ملفّاته هو فقط ، ولا يراها أحد غيرك. ', h('a', { href: 'privacy.html', target: '_blank', rel: 'noopener' }, 'الخصوصية')))
          : h('div', null,
            h('p', null, 'داخل بحساب ', h('b', { dir: 'ltr' }, dv.email || '…')),
            h('p', null, dv.needTap ? (dv.pending ? `⏳ ${dv.pending} تسجيلًا ينتظر. مفتاح جوجل ينتهي كلّ ساعة: اضغط ليتّصل مرّة أخرى.` : 'مفتاح جوجل ينتهي كلّ ساعة: اضغط ليتّصل مرّة أخرى.')
              : dv.err ? '⚠️ ' + dv.err : dv.pending ? `${dv.pending} تسجيلًا ينتظر الحفظ` : `كلّ شيء محفوظ ✓ ${dv.ok ? 'آخر حفظ ' + when(dv.ok) : ''}`),
            h('div', { class: 'frow wrap' },
              dv.needTap ? h('button', { class: 'btn pri', disabled: busyIn, onclick: () => signIn() }, busyIn ? 'جارٍ…' : '☁️ اتّصل واحفظ')
                : h('button', { class: 'btn pri', disabled: st.busy, onclick: async () => { const r = await syncNow(); toast(r.err ? 'لم يُحفظ: ' + r.err : 'تمّ ✓ كلّ شيء محفوظ', { kind: r.err ? 'bad' : '' }); } }, st.busy ? 'جارٍ…' : 'احفظ واستقبل الآن'),
              h('button', { class: 'btn', onclick: shareApp }, '📱 الجهاز الآخر')),
            h('details', { class: 'muted' }, h('summary', null, 'خيارات'),
              h('div', { class: 'frow wrap' },
                h('button', { class: 'btn sm', onclick: () => signIn(true) }, 'حساب آخر'),
                h('button', { class: 'btn sm', onclick: async () => { if (await confirmBox('إيقاف الحفظ في جوجل', 'يبقى كلّ شيء على هذا الجهاز وفي حسابك كما هو ، لكن لن يُحفظ فيه ما تسجّله بعد الآن على هذا الجهاز.', { ok: 'أوقف' })) { await driveSignOut(); toast('أُوقف الحفظ في جوجل على هذا الجهاز'); } } }, 'أوقف الحفظ على هذا الجهاز'))))),
      st.sheet ? sheetCard : h('details', { class: 'card muted' }, h('summary', null, 'طريقة أخرى: جدول جوجل الخاصّ بك'), sheetCard));
  }
  draw();
  if (!driveState().on) preloadGoogle().catch(() => { });
  return { title: 'الحفظ في جوجل', back: '#/s', el, live: draw };
}

// the other device: it needs only the app's address (no secret): there the teacher presses the same button
function shareApp() {
  const base = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'https://motazsmarthub.github.io/math-review/teacher/' : location.origin + location.pathname;
  sheet('الجهاز الآخر', h('div', null,
    h('p', null, 'افتح البرنامج على الجهاز الآخر (هاتفك أو حاسوبك) ، واضغط هناك «ادخل بحساب جوجل» بالحساب نفسه. تصل صفوفك وتسجيلاتك وحدها.'),
    h('p', { class: 'linkbox', dir: 'ltr' }, base),
    h('div', { class: 'frow wrap' },
      navigator.share ? h('button', { class: 'btn pri', onclick: () => navigator.share({ title: 'مساعد المعلّم', url: base }).catch(() => { }) }, '📤 أرسله إلى نفسك') : null,
      h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(base); toast('نُسخ الرابط'); } catch (e) { toast('انسخه يدويًّا'); } } }, '📋 انسخ'))));
}

// the link for another device: the app's own address + the sheet's id; opening it there links that device (within 15 minutes)
function shareLink() {
  const id = (S.settings.sync.url.match(/\/s\/([^/]+)\/exec/) || [])[1] || '';
  // from the PC's local test copy, give the ONLINE address (a phone cannot open «localhost»)
  const base = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 'https://motazsmarthub.github.io/math-review/teacher/' : location.origin + location.pathname;
  const link = base + '#/link/' + id;
  const close = sheet('اربط جهازًا آخر', h('div', null,
    h('p', null, 'الربط مفتوح ربع ساعة. افتح هذا الرابط على الجهاز الآخر (هاتفك مثلًا) ، فيُربط وحده:'),
    h('p', { class: 'linkbox', dir: 'ltr' }, link),
    h('div', { class: 'frow wrap' },
      navigator.share ? h('button', { class: 'btn pri', onclick: () => navigator.share({ title: 'مساعد المعلّم', url: link }).catch(() => { }) }, '📤 أرسله إلى نفسك') : null,
      h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(link); toast('نُسخ الرابط'); } catch (e) { toast('انسخه يدويًّا'); } } }, '📋 انسخ')),
    h('p', { class: 'muted small' }, 'لا ترسله لأحد غيرك: من يفتحه خلال ربع ساعة يُربط بجدولك.')));
}
