// «مقاعد الصف» (optional, his idea 12 Dec): for teachers whose boys keep their seats, the class is drawn as it sits —
// rows of desks, the board at the front — so the teacher remembers who sits where and taps the boy where he sees him.
// Phone-friendly: tap a boy, then tap a desk (no dragging needed). Moving onto a taken desk swaps the two.
import { S, klass, pupilsOf, saveClasses } from '../store.js';
import { h, fill, avatar, toast, confirmBox, vibrate } from '../ui.js';

export const seatsOf = cls => { const c = klass(cls); return c && c.seats && c.seats.rows ? c.seats : null; };
export const seatKey = (r, c) => r + ',' + c;

// the desks in reading order for the class screen: [{r, c, p|null}]; the board side decides which row is drawn first
export function seatGrid(cls) {
  const s = seatsOf(cls); if (!s) return null;
  const byKey = {}; for (const p of pupilsOf(cls)) { const k = s.map[p.id]; if (k) byKey[k] = p; }
  const rows = [];
  for (let r = 0; r < s.rows; r++) { const row = []; for (let c = 0; c < s.cols; c++) row.push({ r, c, p: byKey[seatKey(r, c)] || null }); rows.push(row); }
  if (s.front === 'bottom') rows.reverse();
  return { s, rows, unseated: pupilsOf(cls).filter(p => !s.map[p.id]) };
}

export function viewSeats(cls) {
  const c = klass(cls);
  if (!c) return { title: 'المقاعد', el: h('p', { class: 'empty' }, 'هذا الصف غير موجود.'), back: '#/' };
  // work on a copy; «احفظ» writes it
  const seats = c.seats && c.seats.rows ? JSON.parse(JSON.stringify(c.seats)) : { rows: 5, cols: 6, front: 'top', map: {} };
  let picked = null;           // a pupil id waiting for a desk
  const el = h('div', { class: 'seats' });

  function who(key) { for (const id in seats.map) if (seats.map[id] === key) return id; return null; }
  function place(pid, key) {
    const other = who(key), from = seats.map[pid];
    if (other && other !== pid) { if (from) seats.map[other] = from; else delete seats.map[other]; }
    seats.map[pid] = key; vibrate();
  }

  function draw() {
    const ps = pupilsOf(cls), byId = Object.fromEntries(ps.map(p => [p.id, p]));
    // desks outside a smaller grid lose their boy
    for (const id in seats.map) { const [r, k] = seats.map[id].split(',').map(Number); if (r >= seats.rows || k >= seats.cols || !byId[id]) delete seats.map[id]; }
    const unseated = ps.filter(p => !seats.map[p.id]);
    const rows = [];
    for (let r = 0; r < seats.rows; r++) {
      const row = [];
      for (let k = 0; k < seats.cols; k++) {
        const key = seatKey(r, k), id = who(key), p = id ? byId[id] : null;
        row.push(h('button', { class: 'desk' + (p ? ' full' : '') + (picked && picked === id ? ' picked' : ''), onclick: () => {
          if (picked) { place(picked, key); picked = null; draw(); return; }
          if (p) { picked = p.id; draw(); }
        } }, p ? [avatar(p, 34), h('span', { class: 'dn' }, p.nick || p.short)] : h('span', { class: 'dn empty' }, '')));
      }
      rows.push(h('div', { class: 'drow', style: { gridTemplateColumns: `repeat(${seats.cols}, 1fr)` } }, row));
    }
    if (seats.front === 'bottom') rows.reverse();
    const board = h('div', { class: 'board' }, 'السبّورة');
    fill(el,
      h('section', { class: 'card' },
        h('p', { class: 'muted' }, 'اضغط على الطالب ثمّ على مقعده. اضغط على طالب جالس لتنقله ؛ إن نقلته إلى مقعد مشغول تبادلا.'),
        h('div', { class: 'frow wrap' },
          h('label', { class: 'mini' }, 'الصفوف ', h('input', { type: 'number', class: 'num', min: 1, max: 12, value: seats.rows, onchange: e => { seats.rows = Math.max(1, Math.min(12, Number(e.target.value) || 1)); draw(); } })),
          h('label', { class: 'mini' }, 'المقاعد في الصف ', h('input', { type: 'number', class: 'num', min: 1, max: 12, value: seats.cols, onchange: e => { seats.cols = Math.max(1, Math.min(12, Number(e.target.value) || 1)); draw(); } })),
          h('div', { class: 'seg sm' }, [['top', 'السبّورة في الأعلى'], ['bottom', 'في الأسفل']].map(([v, l]) => h('button', { class: seats.front === v ? 'on' : '', onclick: () => { seats.front = v; draw(); } }, l))))),
      h('div', { class: 'room' }, seats.front === 'top' ? board : null, rows, seats.front === 'bottom' ? board : null),
      h('section', { class: 'card traycard' },
        h('div', { class: 'chead' }, h('h3', null, unseated.length ? `بلا مقعد (${unseated.length})` : 'كلّهم في مقاعدهم ✓'),
          h('span', { class: 'ractions' },
            h('button', { class: 'btn sm', onclick: () => { let i = 0; for (const p of ps) { if (seats.map[p.id]) continue; while (i < seats.rows * seats.cols && who(seatKey(Math.floor(i / seats.cols), i % seats.cols))) i++; if (i >= seats.rows * seats.cols) break; seats.map[p.id] = seatKey(Math.floor(i / seats.cols), i % seats.cols); } draw(); } }, 'أجلس الباقين بالترتيب'),
            picked ? h('button', { class: 'btn sm', onclick: () => { delete seats.map[picked]; picked = null; draw(); } }, 'أقِمه من مقعده') : null)),
        h('div', { class: 'tray' }, unseated.map(p => h('button', { class: 'tchip' + (picked === p.id ? ' picked' : ''), onclick: () => { picked = picked === p.id ? null : p.id; draw(); } }, avatar(p, 30), h('span', null, p.nick || p.short))))),
      h('div', { class: 'frow end' },
        c.seats ? h('button', { class: 'btn', onclick: async () => { if (!await confirmBox('إلغاء المقاعد', 'يعود الصف إلى الترتيب حسب الأرقام.', { ok: 'ألغِ', danger: true })) return; delete c.seats; await saveClasses(); location.hash = '#/c/' + encodeURIComponent(cls); } }, 'لا أريد المقاعد') : null,
        h('button', { class: 'btn pri', onclick: async () => { c.seats = JSON.parse(JSON.stringify(seats)); await saveClasses(); toast('حُفظت المقاعد'); location.hash = '#/c/' + encodeURIComponent(cls); } }, 'احفظ المقاعد')));
  }
  draw();
  return { title: 'مقاعد ' + c.title, back: '#/c/' + encodeURIComponent(cls), el, live: () => { } };
}
