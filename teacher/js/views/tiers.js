// «لوحات الترتيب»: the teacher places every boy of a class in rows (S, A, B …) on three boards:
// السلوك, المشاركة, المستوى الحقيقي, like his board of the first term. Phone first: tap a boy, then tap his row (or a boy
// to stand before him). Until the teacher moves anyone, the board shows the PROGRAM's suggestion (from the records),
// drawn dotted like the program's marks. Saved as a record (kind «tier», last one wins), so it reaches his other
// devices. It never changes a mark by itself: it only helps him decide, and orders the classes best → weakest.
import { S, pupilsOf, live, addEvent, klass } from '../store.js';
import { fill, h, toast, avatar } from '../ui.js';
import { ar, curHalf, evHalf, QUIZZES } from '../model.js';
import { matchNames } from '../match.js';

export const BOARDS = {
  par: { t: 'المشاركة', hint: 'من يشارك أكثر في الأعلى.', best: 'top',
    rows: [['S', 'الأفضل مشاركة', '#7fdf9f'], ['A', 'يشارك كثيرًا', '#b5e67a'], ['B', 'متوسّط', '#ffd86b'], ['C', 'قليل المشاركة', '#ffb877'], ['D', 'نادر المشاركة', '#ff9a7a'], ['E', 'لا يشارك', '#ff8080']] },
  beh: { t: 'السلوك', hint: 'كما في لوحتك: الأكثر إزعاجًا في الأعلى ، والأهدأ في الأسفل.', best: 'bottom',
    rows: [['S', 'الأكثر إزعاجًا', '#ff8080'], ['A', 'مزعج كثيرًا', '#ffb877'], ['B', 'أحيانًا', '#ffd86b'], ['C', 'قليلًا', '#b5e67a'], ['D', 'هادئ تمامًا', '#86e3e3']] },
  lvl: { t: 'المستوى الحقيقي', hint: 'من هو قويّ فعلًا في الرياضيات ، بغضّ النظر عن درجة القصير.', best: 'top',
    rows: [['S', 'متميّز', '#7fdf9f'], ['A', 'قويّ', '#b5e67a'], ['B', 'متوسّط', '#ffd86b'], ['C', 'ضعيف', '#ffb877'], ['D', 'ضعيف جدًّا', '#ff8080']] }
};
const LETTERS = b => BOARDS[b].rows.map(r => r[0]);

// the saved order of one class on one board (the last record), or null
export function savedTier(cls, board) {
  let last = null;
  for (const e of live()) if (e.k === 'tier' && e.tc === cls && e.board === board) last = e;
  return last;
}

// the program's suggestion, from this term's records
function suggest(cls, board) {
  const ps = pupilsOf(cls), L = LETTERS(board), out = Object.fromEntries(L.map(l => [l, []]));
  const evs = live().filter(e => e.cls === cls);
  if (board === 'par') {
    const n = Object.fromEntries(ps.map(p => [p.id, 0]));
    for (const e of evs) if ((e.k === 'part' || e.k === 'hots') && n[e.pid] != null) n[e.pid] += e.k === 'hots' ? 2 : (e.v || 1);
    const order = ps.slice().sort((a, b) => n[b.id] - n[a.id]);
    if (!order.some(p => n[p.id] > 0)) return null;
    const cut = [0.1, 0.3, 0.6, 0.8, 0.93];                         // S 10% · A 20% · B 30% · C 20% · D 13% · E the rest
    order.forEach((p, i) => { const k = cut.findIndex(c => i < Math.ceil(c * order.length)); out[n[p.id] === 0 ? 'E' : L[k < 0 ? 5 : k]].push(p.id); });
    return out;
  }
  if (board === 'beh') {
    const n = Object.fromEntries(ps.map(p => [p.id, 0]));
    for (const e of evs) if (e.k === 'beh' && n[e.pid] != null) n[e.pid] += Math.abs(e.v || 0) + 0.5;
    if (!ps.some(p => n[p.id] > 0)) return null;
    for (const p of ps.slice().sort((a, b) => n[b.id] - n[a.id])) out[n[p.id] >= 4 ? 'S' : n[p.id] >= 2.5 ? 'A' : n[p.id] >= 1.5 ? 'B' : n[p.id] > 0 ? 'C' : 'D'].push(p.id);
    return out;
  }
  // level: the latest short quiz, as a share of its maximum
  const q = {};
  for (const e of evs) if (e.k === 'quiz' && e.v != null) { const Q = QUIZZES.find(x => x.id === (e.q || QUIZZES[0].id)) || QUIZZES[0]; q[e.pid] = e.v / (Q.max || 20); }
  if (!Object.keys(q).length) return null;
  for (const p of ps.slice().sort((a, b) => (q[b.id] ?? -1) - (q[a.id] ?? -1))) if (q[p.id] != null) out[q[p.id] >= 0.9 ? 'S' : q[p.id] >= 0.75 ? 'A' : q[p.id] >= 0.55 ? 'B' : q[p.id] >= 0.35 ? 'C' : 'D'].push(p.id);
  return out;
}

// what the board shows: the saved order (+ boys added since, unplaced), else the suggestion
function current(cls, board) {
  const ps = pupilsOf(cls), ids = new Set(ps.map(p => p.id)), L = LETTERS(board);
  const sv = savedTier(cls, board);
  const base = sv ? sv.order : suggest(cls, board);
  const o = Object.fromEntries(L.map(l => [l, ((base && base[l]) || []).filter(id => ids.has(id))]));
  const placed = new Set(L.flatMap(l => o[l]));
  o._ = ps.filter(p => !placed.has(p.id)).map(p => p.id);
  // eq = boys at exactly the same level as the boy before them in their row (they share his number)
  return { o, eq: new Set(((sv && sv.eq) || []).filter(id => ids.has(id))), mine: !!sv, at: sv && sv.t, none: !base };
}

// every placed boy's number on the board, from the top: 1, 2, 2, 4 … (a tie shares the number, like «الثاني مكرّر»)
export function ranks(board, w) {
  const out = new Map(); let pos = 0;
  for (const l of LETTERS(board)) {
    let prev = null;
    for (const id of w.o[l]) {
      pos++;
      const tied = prev && w.eq.has(id);
      out.set(id, { n: tied ? out.get(prev).n : pos, tied: !!tied });
      prev = id;
    }
  }
  return out;
}

// 0 (weakest) … 1 (best) for one boy on one board, from his row
function value(board, letter) {
  const L = LETTERS(board), i = L.indexOf(letter); if (i < 0) return null;
  const v = 1 - i / (L.length - 1);
  return BOARDS[board].best === 'top' ? v : 1 - v;
}
// the classes from best to weakest on one board (only the boys placed)
export function classOrder(board) {
  return S.classes.map(c => {
    const { o, mine } = current(c.id, board); let s = 0, n = 0;
    for (const l of LETTERS(board)) for (const id of o[l]) { s += value(board, l); n++; }
    return { c, avg: n ? s / n : null, n, mine };
  }).filter(x => x.avg != null).sort((a, b) => b.avg - a.avg);
}

export function viewTiers(arg) {
  const [cls0, board0] = String(arg || '').split('/');
  const st = { cls: cls0 && klass(cls0) ? cls0 : (S.classes[0] && S.classes[0].id), board: BOARDS[board0] ? board0 : 'par', sel: null, work: null, timer: 0, saved: 0 };
  const el = h('div', { class: 'tiers' });

  // a few moves in a row are saved as one record, 1.5 s after the last move (or at once when leaving the board)
  let pend = null;
  function load() { flush(); const c = current(st.cls, st.board); st.work = c; st.sel = null; }
  async function flush() {
    clearTimeout(st.timer); if (!pend) return;
    const { cls, board, work } = pend; pend = null;
    const order = {}; for (const l of LETTERS(board)) order[l] = work.o[l].slice();
    await addEvent({ k: 'tier', tc: cls, board, order, eq: [...work.eq] });
    work.mine = true; st.saved = Date.now(); draw();
  }
  function persist() {
    pend = { cls: st.cls, board: st.board, work: st.work };
    clearTimeout(st.timer);
    st.timer = setTimeout(flush, 1500);
  }
  const rowOf = id => Object.keys(st.work.o).find(k => st.work.o[k].includes(id));
  function move(id, toRow, beforeId) {
    const o = st.work.o, eq = st.work.eq, from = rowOf(id);
    // a boy who was «equal» to the one leaving would become equal to someone else: his tie is undone
    if (from) { const r = o[from], next = r[r.indexOf(id) + 1]; if (next) eq.delete(next); }
    eq.delete(id);
    for (const k in o) o[k] = o[k].filter(x => x !== id);
    const row = o[toRow], i = beforeId ? row.indexOf(beforeId) : -1;
    if (i >= 0) { eq.delete(beforeId); row.splice(i, 0, id); } else row.push(id);
    st.sel = null; persist(); draw();
  }
  function toggleTie(id) {
    const eq = st.work.eq; if (eq.has(id)) eq.delete(id); else eq.add(id);
    st.sel = null; persist(); draw();
  }

  function chip(id, rk) {
    const p = pupilsOf(st.cls).find(x => x.id === id); if (!p) return null;
    const r = rk && rk.get(id);
    return h('button', { class: 'tchip' + (st.sel === id ? ' sel' : '') + (st.work.mine ? '' : ' prog') + (r && r.tied ? ' tied' : ''), 'data-id': id, title: p.name + (r ? ' · رقم ' + ar(r.n) + (r.tied ? ' مكرّر' : '') : ''),
      onpointerdown: e => dragStart(e, id), onclick: e => e.stopPropagation() },
      r ? h('b', { class: 'trank' }, (r.tied ? '=' : '') + ar(r.n)) : null,
      avatar(p, 40), h('span', null, p.nick || p.short));
  }
  // a tap: select him (or place the selected boy before him)
  function tap(id) { if (st.sel && st.sel !== id) move(st.sel, rowOf(id), id); else { st.sel = st.sel === id ? null : id; draw(); } }

  // press and drag, like his board of the first term: a picture follows the finger / mouse, a line shows where he lands
  // (in a row: before the boy the pointer is on, the right half of a boy = before him, Arabic order). A press without
  // moving is a tap. Near the top or bottom of the screen the page scrolls by itself.
  function dragStart(e, id) {
    if (e.button) return;
    e.preventDefault();
    const src = e.currentTarget, x0 = e.clientX, y0 = e.clientY;
    let ghost = null, line = null, last = e, timer = 0;
    const clear = () => document.querySelectorAll('.tzone.over').forEach(z => z.classList.remove('over'));
    const where = ev => {
      if (ghost) ghost.style.display = 'none';
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      if (ghost) ghost.style.display = '';
      const row = under && under.closest('.trow'), z = row && el.contains(row) ? row.querySelector('.tzone') : null;
      if (!z) return null;
      let before = null;
      for (const c of z.querySelectorAll('.tchip')) {
        if (c === src) continue;
        const r = c.getBoundingClientRect();
        if (ev.clientY < r.bottom && (ev.clientY < r.top || ev.clientX > r.left + r.width / 2)) { before = c; break; }
      }
      return { z, before };
    };
    const onMove = ev => {
      last = ev;
      if (!ghost) {
        if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        ghost = src.cloneNode(true); ghost.classList.add('ghost'); ghost.classList.remove('sel'); document.body.append(ghost);
        line = h('span', { class: 'tline' }); src.classList.add('dragging');
        if (st.sel) { st.sel = null; }
        timer = setInterval(() => { const y = last.clientY; if (y < 80) scrollBy(0, -16); else if (y > innerHeight - 100) scrollBy(0, 16); }, 30);
      }
      ev.preventDefault();
      ghost.style.left = (ev.clientX - 33) + 'px'; ghost.style.top = (ev.clientY - 44) + 'px';
      const t = where(ev); clear();
      if (t) { t.z.classList.add('over'); t.z.insertBefore(line, t.before); } else line.remove();
    };
    const onUp = ev => {
      removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp);
      clearInterval(timer);
      if (!ghost) { if (ev.type === 'pointerup') tap(id); return; }
      const t = ev.type === 'pointerup' ? where(ev) : null;
      ghost.remove(); line.remove(); src.classList.remove('dragging'); clear();
      // dropped where he already was: nothing changes, nothing is saved
      let nx = src.nextElementSibling; while (nx && !nx.classList.contains('tchip')) nx = nx.nextElementSibling;
      const same = t && t.z.contains(src) && (t.before ? t.before === nx : !nx);
      if (t && !same) move(id, t.z.dataset.row, t.before ? t.before.dataset.id : null); else draw();
    };
    addEventListener('pointermove', onMove, { passive: false }); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp);
  }

  // the bar of the boy just tapped: where to put him, and «at the same level as the boy before him»
  function selBar() {
    const id = st.sel; if (!id) return null;
    const p = pupilsOf(st.cls).find(x => x.id === id), row = rowOf(id);
    const r = row && row !== '_' ? st.work.o[row] : null, i = r ? r.indexOf(id) : -1;
    const prev = i > 0 ? pupilsOf(st.cls).find(x => x.id === r[i - 1]) : null, tied = st.work.eq.has(id);
    return h('div', { class: 'tsel' },
      h('span', null, h('b', null, p ? p.nick || p.short : ''), ': اضغط صفًّا لتنقله إليه ، أو طالبًا ليقف قبله.'),
      prev ? h('button', { class: 'btn sm' + (tied ? ' on' : ''), onclick: e => { e.stopPropagation(); toggleTie(id); } }, tied ? `≠ ليس في مستوى ${prev.nick || prev.short}` : `= في مستوى ${prev.nick || prev.short} نفسه`) : null,
      h('button', { class: 'btn sm', onclick: e => { e.stopPropagation(); st.sel = null; draw(); } }, 'إلغاء'));
  }

  function draw() {
    if (!st.cls) { fill(el, h('p', { class: 'empty' }, 'أضف صفًّا أوّلًا من الإعدادات.')); return; }
    const B = BOARDS[st.board], w = st.work, rk = ranks(st.board, w);
    const rowEl = (l, label, color) => h('div', { class: 'trow' + (st.sel ? ' target' : ''), onclick: () => { if (st.sel) move(st.sel, l); } },
      h('div', { class: 'tlab', style: { background: color } }, h('b', null, l), h('small', null, label)),
      h('div', { class: 'tzone', 'data-row': l }, w.o[l].map(id => chip(id, rk))));
    fill(el,
      h('div', { class: 'seg' }, Object.keys(BOARDS).map(b => h('button', { class: st.board === b ? 'on' : '', onclick: () => { st.board = b; load(); draw(); } }, BOARDS[b].t))),
      S.classes.length > 1 ? h('div', { class: 'seg sm' }, S.classes.map(c => h('button', { class: st.cls === c.id ? 'on' : '', onclick: () => { st.cls = c.id; load(); draw(); } }, c.title))) : null,
      h('p', { class: 'tip' }, B.hint, ' اسحب الطالب إلى مكانه (أو اضغطه ثمّ اضغط مكانه). الرقم = مكانه من الأعلى ، و«=» مكرّر: في مستوى من قبله تمامًا.'),
      selBar(),
      w.none && !w.mine ? h('p', { class: 'note' }, 'لا تسجيلات تكفي لاقتراح ترتيب بعد: رتّبهم أنت من «لم يُرتَّب» في الأسفل.')
        : !w.mine ? h('p', { class: 'note prog' }, '🤖 هذا اقتراح البرنامج من التسجيلات (المنقّط). حرّك من تراه في غير مكانه ، فيصير ترتيبك ويُحفظ.')
          : h('p', { class: 'note' }, '✓ ترتيبك' + (st.saved ? ' · حُفظ' : w.at ? ' · ' + new Date(w.at).toLocaleDateString('ar-KW-u-nu-latn', { day: 'numeric', month: 'short' }) : '')),
      h('div', { class: 'tboard' }, B.rows.map(([l, label, color]) => rowEl(l, label, color))),
      w.o._.length ? h('div', { class: 'trow unplaced' + (st.sel ? ' target' : ''), onclick: () => { if (st.sel) move(st.sel, '_'); } },
        h('div', { class: 'tlab' }, h('b', null, '؟'), h('small', null, 'لم يُرتَّب')), h('div', { class: 'tzone', 'data-row': '_' }, w.o._.map(id => chip(id)))) : null,
      orderCard(),
      firstTermCard());
  }

  // the classes, best → weakest, on this board
  function orderCard() {
    const list = classOrder(st.board);
    if (list.length < 2) return null;
    return h('section', { class: 'card' }, h('h3', null, 'ترتيب الصفوف: ' + BOARDS[st.board].t),
      h('div', { class: 'list' }, list.map((x, i) => h('div', { class: 'row' },
        h('span', { class: 'rico' }, ar(i + 1)),
        h('span', { class: 'rmain' }, x.c.title, h('small', null, `${ar(x.n)} طالبًا مرتّبًا${x.mine ? '' : ' · اقتراح البرنامج'}`)),
        h('span', { class: 'tbar' }, h('i', { style: { width: Math.round(x.avg * 100) + '%' } }))))),
      h('p', { class: 'muted small' }, 'من مكان كلّ طالب في صفّه: الأعلى = الأفضل ' + (BOARDS[st.board].best === 'bottom' ? '(في السلوك: الأهدأ).' : '.')));
  }

  // on the teacher's own computer: his board of the first term (data\tier_compare.csv) can fill all boards in one go
  let firstTerm = null;
  function firstTermCard() {
    if (!firstTerm) return null;
    return h('section', { class: 'card muted' }, h('h3', null, 'ترتيبك في الفصل الأوّل'),
      h('p', null, `وُجد على هذا الحاسوب (${ar(firstTerm.length)} طالبًا). خذه بدل الاقتراح في الصفوف والألواح الثلاثة ، وعدّل عليه.`),
      h('button', { class: 'btn', onclick: takeFirstTerm }, 'خذ ترتيب الفصل الأوّل'));
  }
  async function takeFirstTerm() {
    let n = 0, miss = 0;
    for (const c of S.classes) {
      const rows = firstTerm.filter(r => r.C === c.id); if (!rows.length) continue;
      const m = matchNames(rows.map(r => r.Name), c.id);
      for (const b of Object.keys(BOARDS)) {
        const L = LETTERS(b), order = Object.fromEntries(L.map(l => [l, []])), pos = {};
        rows.forEach((r, i) => { const v = String(r[b] || ''), l = v[0], k = Number(v.slice(1)) || 99; if (!m[i].pid || !L.includes(l)) return; order[l].push(m[i].pid); pos[m[i].pid] = k; });
        for (const l of L) order[l].sort((a, z) => pos[a] - pos[z]);
        if (L.some(l => order[l].length)) { await addEvent({ k: 'tier', tc: c.id, board: b, order, note: 'من ترتيب الفصل الأوّل' }); n++; }
      }
      miss += m.filter(x => !x.pid).length;
    }
    firstTerm = null; load(); draw();
    toast(`أُخذ ترتيب الفصل الأوّل: ${ar(n)} ${n >= 3 && n <= 10 ? 'لوحات' : 'لوحة'}${miss ? ` · ${ar(miss)} اسمًا لم يُعرف` : ''}`, { ms: 6000 });
  }
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !S.classes.some(c => Object.keys(BOARDS).some(b => savedTier(c.id, b)))) {
    fetch('../data/tier_compare.csv').then(r => r.ok ? r.text() : '').then(t => {
      const lines = t.replace(/^﻿/, '').trim().split(/\r?\n/); if (lines.length < 2) return;
      const head = lines[0].split(',').map(x => x.replace(/"/g, ''));
      firstTerm = lines.slice(1).map(l => { const v = l.split(',').map(x => x.replace(/"/g, '')); return Object.fromEntries(head.map((k, i) => [k, v[i]])); })
        .filter(r => S.classes.some(c => c.id === r.C));
      if (firstTerm.length) draw(); else firstTerm = null;
    }).catch(() => { });
  }

  load(); draw();
  return { title: 'لوحات الترتيب', back: '#/more', el, live: draw, dispose: () => { flush(); } };
}
