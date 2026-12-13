// Small UI kit: element builder, toast with undo, bottom sheet, dialog, avatar.
import { S } from './store.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}

const layer = () => $('#layer');

// ---- toast (one at a time), optional undo ----
let tEl = null, tTimer = 0;
export function toast(msg, { undo, undoLabel = 'تراجع', ms = 4200, kind = '' } = {}) {
  if (tEl) tEl.remove();
  clearTimeout(tTimer);
  tEl = h('div', { class: 'toast ' + kind, role: 'status' },
    h('span', { class: 'tmsg' }, msg),
    undo && h('button', { class: 'tundo', onclick: async () => { const el = tEl; tEl = null; el && el.remove(); await undo(); } }, undoLabel));
  layer().append(tEl);
  const el = tEl;
  tTimer = setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); if (tEl === el) tEl = null; }, ms);
}

// ---- bottom sheet (phone) / centred card (wide) ----
export function sheet(title, body, { sub, onClose, wide } = {}) {
  const close = () => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 180); document.removeEventListener('keydown', onKey); onClose && onClose(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const card = h('div', { class: 'sheet' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'shead' },
      h('div', { class: 'stitle' }, title, sub && h('div', { class: 'ssub' }, sub)),
      h('button', { class: 'x', 'aria-label': 'إغلاق', onclick: close }, '✕')),
    h('div', { class: 'sbody' }, typeof body === 'function' ? body(close) : body));
  const wrap = h('div', { class: 'scrim', onclick: e => { if (e.target === wrap) close(); } }, card);
  layer().append(wrap);
  document.addEventListener('keydown', onKey);
  requestAnimationFrame(() => wrap.classList.add('in'));
  return close;
}

// a list of big action buttons inside a sheet
export function actions(items, close) {
  return h('div', { class: 'acts' }, items.filter(Boolean).map(it =>
    h('button', { class: 'act ' + (it.cls || ''), onclick: async () => { if (it.keep !== true) close && close(); await it.onClick(); } },
      h('span', { class: 'aico' }, it.icon || ''),
      h('span', { class: 'alab' }, it.label, it.sub && h('small', null, it.sub)))));
}

// ---- dialog returning a promise ----
export function ask(title, fields, { ok = 'حفظ', danger } = {}) {
  return new Promise(res => {
    let done = false;
    const form = h('form', { class: 'form', onsubmit: e => { e.preventDefault(); done = true; const o = {}; for (const f of fields) { const el = form.elements[f.name]; o[f.name] = f.type === 'checkbox' ? el.checked : f.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim(); } close(); res(o); } },
      fields.map(f => fieldEl(f)),
      h('div', { class: 'frow end' }, h('button', { type: 'submit', class: 'btn ' + (danger ? 'danger' : 'pri') }, ok)));
    const close = sheet(title, form, { onClose: () => { if (!done) res(null); } });
    setTimeout(() => { const first = form.querySelector('input:not([type=hidden]),textarea,select'); first && first.focus({ preventScroll: true }); }, 60);
  });
}
export function fieldEl(f) {
  if (f.type === 'choice') {
    return h('fieldset', { class: 'fchoice' }, h('legend', null, f.label),
      h('div', { class: 'chips' }, f.options.map((o, i) => h('label', { class: 'chip' },
        h('input', { type: 'radio', name: f.name, value: o.v ?? o, checked: (f.value ?? f.options[0]?.v ?? f.options[0]) === (o.v ?? o) }),
        h('span', null, o.label ?? o)))));
  }
  if (f.type === 'textarea') return h('label', { class: 'fl' }, h('span', null, f.label), h('textarea', { name: f.name, rows: f.rows || 3, placeholder: f.ph || '' }, f.value || ''));
  if (f.type === 'checkbox') return h('label', { class: 'fl check' }, h('input', { type: 'checkbox', name: f.name, checked: !!f.value }), h('span', null, f.label));
  if (f.type === 'select') return h('label', { class: 'fl' }, h('span', null, f.label), h('select', { name: f.name }, f.options.map(o => h('option', { value: o.v ?? o, selected: (o.v ?? o) === f.value }, o.label ?? o))));
  return h('label', { class: 'fl' }, h('span', null, f.label, f.hint && h('small', null, f.hint)),
    h('input', { name: f.name, type: f.type || 'text', value: f.value ?? '', placeholder: f.ph || '', step: f.step || (f.type === 'number' ? 'any' : null), min: f.min, max: f.max, inputmode: f.type === 'number' ? 'decimal' : null, required: f.required }));
}

export function confirmBox(title, text, { ok = 'نعم', danger } = {}) {
  return new Promise(res => {
    let done = false;
    const close = sheet(title, h('div', null, h('p', { class: 'ptext' }, text),
      h('div', { class: 'frow end' },
        h('button', { class: 'btn', onclick: () => { done = true; close(); res(false); } }, 'لا'),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'pri'), onclick: () => { done = true; close(); res(true); } }, ok))),
      { onClose: () => { if (!done) res(false); } });
  });
}

// ---- avatar: photo or initials on a stable colour ----
const COLORS = ['#e0f2f1', '#e3f2fd', '#fff3e0', '#f3e5f5', '#e8f5e9', '#fce4ec', '#ede7f6', '#fffde7', '#e0f7fa', '#fbe9e7'];
const INK = ['#00695c', '#1565c0', '#e65100', '#6a1b9a', '#2e7d32', '#ad1457', '#4527a0', '#8d6e00', '#00838f', '#bf360c'];
export function avatar(p, size = 56) {
  const ph = S.photos.get(p.id);
  if (ph) return h('img', { class: 'av', src: ph, alt: '', style: { width: size + 'px', height: size + 'px' }, draggable: false });
  const i = [...p.id].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length;
  const w = (p.short || p.name || '').split(/\s+/).filter(Boolean);
  const ini = (w[0] || '؟').slice(0, 1) + (w[1] ? ' ' + w[1].replace(/^ال/, '').slice(0, 1) : '');
  return h('span', { class: 'av ini', style: { width: size + 'px', height: size + 'px', background: COLORS[i], color: INK[i], fontSize: Math.round(size * 0.34) + 'px' } }, ini);
}

export function shortName(full) {
  const w = String(full || '').trim().split(/\s+/);
  if (w.length <= 2) return w.join(' ');
  // first name + family name (last word); join «عبد ال…» pieces
  let first = w[0], i = 1;
  if ((first === 'عبد' || first === 'ابو' || first === 'أبو') && w[1]) { first += ' ' + w[1]; i = 2; }
  first = first.replace(/^عبد\s+(?=ال)/, 'عبد');
  return first + ' ' + w[w.length - 1];
}

export function fill(el, ...kids) { el.replaceChildren(...kids.flat(9).filter(k => k != null && k !== false)); return el; }

export function vibrate(ms = 12) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

export function download(name, text, type = 'application/json') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
