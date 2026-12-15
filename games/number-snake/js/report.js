// ⚑ «إبلاغ» inside every question the game shows (his note, 15 Dec: «everything must be reportable … including the
// games … inside a game solving the questions that give me superpowers I can't find the report button»).
// A button in the corner of the question's bar opens a small sheet: what kind of problem (optional, tap to choose), a
// comment (optional), and «send». The report says the game, the screen, the question, what the pupil wrote and the
// device, like the review program's own report, and goes to the teacher's sheet the same way (store.postReports).
// The question card waits while the sheet is open (afterReport), so a pupil who answered can still report.
import { W } from './words.js';
import * as store from './store.js';

let closeOpen = null;
let waiting = [];
const plain = (x) => String(x || '').replace(/\s+/g, ' ').trim();
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Run fn after ms, but never while a report sheet is open: then as soon as it closes. */
export function afterReport(fn, ms) {
  setTimeout(() => (closeOpen ? waiting.push(fn) : fn()), ms);
}

/**
 * The «⚑ إبلاغ» button for a question's bar. where() is asked when it is pressed, and gives what the report says:
 * { screen: 'oasis' | 'chest' | 'second' | 'runaway' | 'exam', title: the bar's words, frame: the question's iframe,
 *   n: 'the question 2 of 5' (exams), result: true / false once answered, skill, map, length }.
 * host = the question card: the sheet lies over it.
 */
export function reportButton(host, where) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sn-rep';
  b.textContent = W.rep.btn;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    openReport(host, where());
  });
  return b;
}

/**
 * The program's question page carries its own «⚑ إبلاغ» corner button (`.qrep`). Inside the game the game's own button
 * (in the bar, with the game's side of the story) takes its place, so a pupil never sees two.
 */
export function quietFrame(frame) {
  if (!frame) return;
  frame.addEventListener('load', () => {
    try {
      const d = frame.contentDocument;
      if (!d || !d.head) return;
      const st = d.createElement('style');
      st.textContent = '.qrep{display:none!important}';
      d.head.appendChild(st);
    } catch {
      // (not the same site: nothing to hide)
    }
  });
}

/**
 * The words of a part of the question page as one line: a power keeps its «^» (5^3, not «5 3»), a box he typed in
 * shows as [what he typed], and the page's other buttons are left out.
 */
function textOf(el) {
  const c = el.cloneNode(true);
  for (const s of c.querySelectorAll('sup')) s.textContent = '^' + s.textContent;
  for (const b of c.querySelectorAll('button')) {
    if (b.classList.contains('inb')) b.textContent = ` [${b.textContent.trim() || ' '}] `;
    else b.remove();
  }
  for (const b of c.querySelectorAll('div, p, li, br')) b.before(' ');
  return plain(c.textContent);
}

/** What the pupil sees in the question frame now: the lesson, the question, what he wrote, the message showing. */
function fromFrame(frame) {
  const out = { skill: '', q: '', wrote: '', msg: '' };
  try {
    const d = frame && frame.contentDocument;
    if (!d || !d.body) return out;
    // (the program shows its lesson in the address: «#s-u3-pow»)
    const m = /^#s-(.+)$/.exec(frame.contentWindow.location.hash || '');
    if (m) out.skill = decodeURIComponent(m[1]);
    const card = d.querySelector('.card');
    if (card) {
      // (the program's page: the question in its card, the steps below it with the boxes he typed in)
      out.q = [...card.querySelectorAll('.qtext, .qmath')].map(textOf).join(' ');
      out.wrote = [...d.querySelectorAll('li.st')].map(textOf).filter(Boolean).join(' | ');
      const msg = d.querySelector('main .msg, .msg');
      if (msg) out.msg = textOf(msg);
    } else {
      // (any other question page, e.g. the single-file copy's stand-in: its whole text)
      out.q = plain(d.body.innerText);
    }
  } catch {
    // (a frame of another site cannot be read: the report goes without it)
  }
  return out;
}

/** The device in a few words (the same words as the program's report). */
function devName() {
  const u = navigator.userAgent;
  let d = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(u) ? (/Mobile/.test(u) ? 'Android هاتف' : 'Android جهاز لوحي') : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'Chromebook' : /Mac/.test(u) ? 'Mac' : 'جهاز آخر';
  const m = u.match(/Android [\d.]+; ([^;)]+)\)/);
  if (m && m[1] !== 'K') d += ' ' + m[1].trim();
  const ios = u.match(/OS (\d+)_\d/);
  if (ios && /iPhone|iPad/.test(d)) d += ' iOS ' + ios[1];
  const b = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /EdgA?\//.test(u) ? 'Edge' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /FxiOS|Firefox/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : '';
  return `${d}${b ? ' · ' + b : ''} · ${screen.width}×${screen.height}`;
}

/** The lines that go with every report (no names, no marks), and the lesson. */
function infoOf(at) {
  const fr = fromFrame(at.frame);
  const game = ['game: number-snake', at.screen, at.n, at.map && `map ${at.map}`, at.length != null && `length ${Math.round(at.length)}`, at.result === true ? 'answered: right' : at.result === false ? 'answered: wrong' : 'not answered yet'];
  const lines = [
    `الصفحة: ${W.title} · ${at.title || ''}`,
    game.filter(Boolean).join(' · '),
    fr.skill || at.skill ? `السؤال: ${fr.skill || at.skill}` : '',
    fr.q ? `نص السؤال: ${fr.q.slice(0, 240)}` : '',
    fr.wrote ? `المكتوب: ${fr.wrote.slice(0, 300)}` : '',
    fr.msg ? `الرسالة الظاهرة: ${fr.msg.slice(0, 200)}` : '',
    `الجهاز: ${devName()}`,
    `الشاشة: ${innerWidth}×${innerHeight}`,
    `الوقت: ${new Date().toLocaleString('ar-KW')}`,
  ].filter(Boolean);
  return { lines, skill: fr.skill || at.skill || '' };
}

function openReport(host, at) {
  if (closeOpen) return;
  const { lines, skill } = infoOf(at);
  const ov = document.createElement('div');
  ov.className = 'sn-rep-ov';
  ov.innerHTML = `<div class="sn-rep-sheet" role="dialog" aria-label="${esc(W.rep.title)}">
      <h3>${W.rep.title}</h3>
      <p class="sn-rep-q">${W.rep.kind}</p>
      <div class="sn-rep-ch">${W.rep.choices.map(([k, t]) => `<button type="button" data-rc="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
      <p class="sn-rep-q">${W.rep.more}</p>
      <textarea rows="2" placeholder="${esc(W.rep.hint)}"></textarea>
      <details><summary>${W.rep.what}</summary><pre>${esc(lines.join('\n'))}</pre></details>
      <div class="sn-rep-btns"><button type="button" class="sn-main" data-send>${W.rep.send}</button><button type="button" data-x>${W.rep.close}</button></div>
    </div>`;
  host.appendChild(ov);
  const close = () => {
    ov.remove();
    closeOpen = null;
    const go = waiting;
    waiting = [];
    for (const fn of go) fn();
  };
  closeOpen = close;
  for (const b of ov.querySelectorAll('[data-rc]')) {
    b.addEventListener('click', () => {
      b.classList.toggle('is-on');
      b.setAttribute('aria-pressed', String(b.classList.contains('is-on')));
    });
  }
  ov.querySelector('[data-x]').addEventListener('click', close);
  ov.querySelector('[data-send]').addEventListener('click', () => {
    const chosen = [...ov.querySelectorAll('[data-rc].is-on')].map((b) => b.textContent.trim());
    const said = ov.querySelector('textarea').value.trim();
    // (the same text and the same row as the program's report: «⚑ بلاغ عن خطأ», the whole report in «mode»)
    const text = '⚑ بلاغ عن خطأ\n' + (chosen.length ? 'المشكلة: ' + chosen.join(' + ') + '\n' : '') + (said || '(بلا تعليق)') + '\n—\n' + lines.join('\n');
    const row = { t: new Date().toISOString(), name: '⚑ بلاغ عن خطأ', cls: '', grade: Number(store.grade()), skill, mode: text.slice(0, 1500) };
    close();
    send(row);
  });
}

/** Send one report, with a small notice; one that cannot go is kept and sent later by itself. */
function send(row) {
  note(W.rep.sending, 0);
  store.postReports([row]).then(
    () => note(W.rep.sent + (store.reportDry() ? ' (test copy: not sent)' : ''), 4000),
    () => {
      store.keepReport(row);
      note(W.rep.kept, 4000);
    },
  );
}

/** A small notice at the top of the screen, over everything; ms = 0 stays until the next one. */
function note(text, ms) {
  document.querySelector('.sn-rep-note')?.remove();
  const n = document.createElement('div');
  n.className = 'sn-rep-note';
  n.setAttribute('role', 'status');
  n.textContent = text;
  document.body.appendChild(n);
  if (ms) {
    setTimeout(() => {
      n.classList.add('is-out');
      setTimeout(() => n.remove(), 400);
    }, ms);
  }
}

/** Reports kept from before go by themselves: now (a few seconds after the game opens) and when the device is back online. */
export function flushReports() {
  const go = () => store.reportsFlush(() => note(W.rep.keptSent, 3000));
  setTimeout(go, 6000);
  window.addEventListener('online', go);
}
