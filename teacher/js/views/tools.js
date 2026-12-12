// «وسائل المعلّم»: small class tools. The interactive board (a colleague's idea) has its place here, to be added later.
import { S } from '../store.js';
import { h } from '../ui.js';
import { randomPick } from './cls.js';

let tick = 0;
export function viewTools(sub) {
  if (sub === 'timer') return timerView();
  const el = h('div', { class: 'list tools' },
    h('div', { class: 'row' }, h('span', { class: 'rico' }, '🎲'), h('span', { class: 'rmain' }, 'اختيار طالب', h('small', null, 'يختار من الأقلّ مشاركة في هذا النصف')),
      h('span', { class: 'ractions' }, S.classes.map(c => h('button', { class: 'btn sm', onclick: () => randomPick(c.id) }, c.title)))),
    h('a', { class: 'row link', href: '#/tools/timer' }, h('span', { class: 'rico' }, '⏱️'), h('span', { class: 'rmain' }, 'مؤقّت', h('small', null, 'كبير ، يظهر على التلفاز')), h('span', { class: 'chev' }, '‹')),
    h('div', { class: 'row soon' }, h('span', { class: 'rico' }, '🖍️'), h('span', { class: 'rmain' }, 'السبّورة التفاعلية', h('small', null, 'فكرة من زميل ، مكانها محفوظ هنا. تُضاف لاحقًا.'))),
    h('div', { class: 'row soon' }, h('span', { class: 'rico' }, '🏅'), h('span', { class: 'rmain' }, 'شهادات الطلاب وأوسمتهم', h('small', null, 'من برنامج المراجعة ، تُعرض على التلفاز بعد الربط.'))));
  return { title: 'وسائل المعلّم', back: '#/more', el };
}

function timerView() {
  let left = 0, end = 0;
  const big = h('div', { class: 'tbig' }, '0:00');
  const show = () => { const s = Math.max(0, Math.ceil(left / 1000)); big.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; big.classList.toggle('done', end && s === 0); };
  const run = () => { clearInterval(tick); tick = setInterval(() => { left = end - Date.now(); show(); if (left <= 0) { clearInterval(tick); } }, 200); };
  const set = m => { end = Date.now() + m * 60000; left = m * 60000; show(); run(); };
  const el = h('div', { class: 'timer' }, big,
    h('div', { class: 'frow center wrap' }, [1, 2, 3, 5, 10, 15].map(m => h('button', { class: 'btn', onclick: () => set(m) }, `${m} د`)),
      h('button', { class: 'btn', onclick: () => { clearInterval(tick); end = 0; left = 0; show(); } }, 'إيقاف')));
  return { title: 'مؤقّت', back: '#/tools', el, dispose: () => clearInterval(tick) };
}
