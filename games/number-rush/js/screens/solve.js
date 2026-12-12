// "Number Rush": solve and win barrels (Motaz, 12 Dec: "if you solve problems, your reward is barrels in the
// game"). A sum from the game's own maths (the operations the player picked for a race), worked out in full;
// the answer typed like a calculator (left to right), checked as soon as it is right. Right: one more exploding
// barrel to throw in a race (up to nine). Wrong: try again; after two tries the answer is shown and another sum
// comes (no barrel). Silent.
import { t, getLang } from '../i18n/i18n.js';
import { q, makeGate, applyGate, isCompound, drawSum, countText } from '../challenges/math-expr.js';
import { getPrefs, bestWave, getBarrels, setBarrels, BARRELS_MAX, barrelsText } from '../challenges/runner-store.js';

const digitsAr = (s) => s.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

/**
 * A sum as the game asks it: a team of so many goes through a gate; how many come out? (The team's count, the
 * gate's operation and its sum, in brackets when it has more than one step.) A whole answer from 1 to 999.
 */
function newSum() {
  const { groups } = getPrefs();
  const top = Math.min(40, bestWave() + 6);
  for (let i = 0; i < 400; i++) {
    const wave = 2 + Math.floor(Math.random() * top);
    const gate = makeGate(Math.random, wave, groups);
    const team = 6 + Math.floor(Math.random() * (wave < 10 ? 60 : 200));
    const answer = applyGate(team, gate);
    if (!Number.isInteger(answer) || answer < 1 || answer > 999 || answer === team) continue;
    const b = isCompound(gate.expr) ? { t: 'par', e: gate.expr } : gate.expr;
    return { expr: { t: 'bin', op: gate.lead, a: { t: 'num', v: q(team) }, b }, answer };
  }
  return null;
}

/** Opens the panel over `host`; `onClose` when the player goes back. */
export function openSolve(host, { onClose }) {
  const ar = getLang() === 'ar';
  const num = (n) => countText(n, ar);
  const panel = document.createElement('div');
  panel.className = 'rush-solve';
  panel.innerHTML = `
    <div class="rush-solve-card" role="dialog" aria-modal="true">
      <div class="rush-solve-top">
        <button type="button" class="rush-solve-back" data-back>${t('runner.solve.back')}</button>
        <span class="rush-solve-have" data-have></span>
      </div>
      <h2 class="rush-solve-title">${t('runner.solve.title')}</h2>
      <canvas class="rush-solve-sum" width="640" height="150"></canvas>
      <div class="rush-solve-answer"><span>=</span><b data-answer></b></div>
      <p class="rush-solve-say" data-say></p>
      <div class="rush-solve-keys" dir="ltr">
        ${[7, 8, 9, 4, 5, 6, 1, 2, 3].map((d) => `<button type="button" data-d="${d}">${ar ? digitsAr(String(d)) : d}</button>`).join('')}
        <button type="button" data-clear class="is-clear">${t('runner.solve.clear')}</button>
        <button type="button" data-d="0">${ar ? '٠' : 0}</button>
        <span></span>
      </div>
    </div>`;
  host.appendChild(panel);
  const q = (s) => panel.querySelector(s);
  const canvas = q('.rush-solve-sum');
  const font = getComputedStyle(document.body).fontFamily;
  let sum = null;
  let typed = '';
  let tries = 0;
  let busy = false;

  function showHave() {
    q('[data-have]').innerHTML = `<i class="rush-barrel-ico"></i>${t('runner.solve.have').replace('{n}', barrelsText(getBarrels(), ar))}`;
  }
  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 300;
    const h = canvas.clientHeight || 70;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawSum(ctx, '', sum.expr, w / 2, h / 2, w - 20, ar, { size: 40, fill: '#3b2412', stroke: '#fff7e6', font });
  }
  function next() {
    sum = newSum();
    typed = '';
    tries = 0;
    busy = false;
    say('');
    show();
    if (sum) draw();
  }
  function show() {
    q('[data-answer]').textContent = typed ? (ar ? digitsAr(typed) : typed) : '؟';
    q('[data-answer]').classList.toggle('is-empty', !typed);
  }
  function say(text, kind = '') {
    const s = q('[data-say]');
    s.textContent = text;
    s.dataset.kind = kind;
  }
  function check() {
    if (!sum || busy) return;
    const want = String(sum.answer);
    if (typed === want) {
      // Right: a barrel (unless there are nine already).
      busy = true;
      const have = getBarrels();
      if (have < BARRELS_MAX) {
        setBarrels(have + 1);
        say(t('runner.solve.right'), 'right');
        panel.classList.remove('is-won');
        void panel.offsetWidth;
        panel.classList.add('is-won');
      } else say(t('runner.solve.full'), 'right');
      showHave();
      setTimeout(next, 1300);
    } else if (typed.length >= want.length) {
      // As long as the answer and wrong: try again; the second time, the answer, and another sum.
      tries += 1;
      const card = q('.rush-solve-card');
      card.classList.remove('is-shake');
      void card.offsetWidth;
      card.classList.add('is-shake');
      if (tries >= 2) {
        busy = true;
        typed = want;
        show();
        say(t('runner.solve.show').replace('{n}', num(sum.answer)), 'show');
        setTimeout(next, 2600);
      } else {
        typed = '';
        show();
        say(t('runner.solve.wrong'), 'wrong');
      }
    }
  }
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-back]')) return close();
    const d = e.target.closest('[data-d]');
    if (d && !busy && typed.length < 3) {
      typed = typed === '0' ? d.dataset.d : typed + d.dataset.d;
      show();
      check();
    }
    if (e.target.closest('[data-clear]') && !busy) {
      typed = typed.slice(0, -1);
      show();
    }
  });
  const onKey = (e) => {
    if (/^Digit\d$|^Numpad\d$/.test(e.code)) panel.querySelector(`[data-d="${e.code.slice(-1)}"]`)?.click();
    else if (e.code === 'Backspace') q('[data-clear]').click();
    else if (e.code === 'Escape') close();
  };
  window.addEventListener('keydown', onKey);
  function close() {
    window.removeEventListener('keydown', onKey);
    panel.remove();
    onClose?.();
  }
  showHave();
  next();
  return close;
}
