// Number Rush (سباق الأرقام) standing alone: a start screen, the setup dialog, the game, back to the start.
import { t, getLang, applyDocumentLang, onLangChange } from './i18n/i18n.js';
import { openRunnerSetup } from './challenges/runner-setup.js';
import { mountRunner, soundIcon } from './screens/runner.js';
import { isMuted, setMuted } from './ui/sound.js';
import { bestWave, bestScore } from './challenges/runner-store.js';
import { startAttract } from './challenges/runner-attract.js';
import { makeArt } from './challenges/runner-art.js';
import { countText } from './challenges/math-expr.js';
import { getBarrels, setBarrels, barrelsText, BARRELS_MAX, getShields, setShields, shieldsText, SHIELDS_MAX, getPlayBank, PLAY_FULL, minutesText, programUrl, quizUrl, isUnlimited, getSnow, setSnow, snowText, SNOW_MAX } from './challenges/runner-store.js';

const screen = document.getElementById('screen');
let current = null;

let stopAttract = null;
let art = null;

/**
 * The start screen: the game playing itself behind the title (silent: no sound until the player taps), the
 * name dropping in word by word, and a big glowing «ابدأ اللعب». (Nothing in the top-left corner: the program's
 * «رجوع» button goes there.)
 */
function showStart() {
  document.body.dataset.rush = 'menu'; // (the program's back button shows here)
  if (current?.destroy) current.destroy();
  current = null;
  stopAttract?.();
  const best = bestWave();
  const unlimited = isUnlimited(); // (the teacher's switch: play time not counted, handshake C)
  const bank = unlimited ? PLAY_FULL : getPlayBank(); // play time left (the cup)
  const ar = getLang() === 'ar';
  const words = t('runner.title').split(' ');
  screen.innerHTML = `
    <div class="rush-start">
      <canvas class="rush-attract" aria-hidden="true"></canvas>
      <div class="rush-shade" aria-hidden="true"></div>
      <button type="button" class="rush-sound" data-sound aria-pressed="${!isMuted()}" aria-label="${t(isMuted() ? 'runner.soundOff' : 'runner.soundOn')}">${soundIcon(isMuted())}</button>
      <div class="rush-start-in">
        <h1 class="rush-title">${words.map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ')}</h1>
        <p class="rush-sub">${t('runner.sub')}</p>
        <div class="rush-cup${bank <= 0 ? ' is-empty' : ''}" style="--level:${bank / PLAY_FULL}"><i class="rush-cup-glass"><b></b></i><span>${t('runner.cup.label')}: <strong>${unlimited ? `♾️ ${t('runner.cup.unlimited')}` : minutesText(bank, ar)}</strong></span></div>
        ${bank <= 0 ? `<p class="rush-refill">${t('runner.cup.empty')}</p><a class="rush-play" href="${programUrl()}">${t('runner.cup.toProgram')}</a>` : `<button type="button" class="rush-play" data-play>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>
          <span>${ar ? 'ابدأ اللعب' : 'Play'}</span>
        </button>`}
        <div class="rush-earn">
          <button type="button" class="rush-solve-open" data-earn="barrel"><i class="rush-barrel-ico"></i><span>${t('runner.earn.barrel')}</span><em>${barrelsText(getBarrels(), ar)}</em></button>
          <button type="button" class="rush-solve-open is-shield" data-earn="shield"><i class="rush-shield-ico"></i><span>${t('runner.earn.shield')}</span><em>${shieldsText(getShields(), ar)}</em></button>
          <button type="button" class="rush-solve-open is-snow" data-earn="snow"><i class="rush-snow-ico"></i><span>${t('runner.earn.snow')}</span><em>${snowText(getSnow(), ar)}</em></button>
        </div>
        ${best > 1 ? `<p class="rush-best">${t('runner.best').replace('{n}', countText(best, ar))} · ${countText(bestScore(), ar)}</p>` : ''}
      </div>
    </div>`;
  try {
    art ||= makeArt(Math.min(2, window.devicePixelRatio || 1));
    stopAttract = startAttract(screen.querySelector('.rush-attract'), { ar, font: getComputedStyle(document.body).fontFamily, art });
  } catch {
    stopAttract = null; // (no picture: the start screen still works)
  }
  screen.querySelector('[data-sound]').addEventListener('click', (e) => {
    const b = e.currentTarget;
    setMuted(!isMuted());
    b.innerHTML = soundIcon(isMuted());
    b.setAttribute('aria-pressed', String(!isMuted()));
    b.setAttribute('aria-label', t(isMuted() ? 'runner.soundOff' : 'runner.soundOn'));
  });
  // Earn a barrel or a shield: a test question from the program (handshake A).
  for (const b of screen.querySelectorAll('[data-earn]')) b.addEventListener('click', () => openQuiz(b.dataset.earn));
  screen.querySelector('[data-play]')?.addEventListener('click', async () => {
    const how = await openRunnerSetup();
    if (how) play(how);
  });
}

/** (../guest-limit.js) the guest's taste is over: the game really stops: no sound, no clock, no play time used. */
window.__gameStop = () => {
  stopAttract?.();
  stopAttract = null;
  if (current?.destroy) current.destroy();
  current = null;
};

function play(how) {
  stopAttract?.();
  stopAttract = null;
  if (current?.destroy) current.destroy();
  current = mountRunner(screen, { onExit: showStart, start: how });
  window.__rush = current; // (a door for the checks, like the snake's)
}

applyDocumentLang();
onLangChange(() => current || showStart());
showStart();

/**
 * A test question from the program (handshake A): the program's own page in a frame over the game, one question
 * in test mode with the pupil's own typing way, from his weakest lessons. It tells us when it is answered:
 * { type: 'nr-quiz', ok }. Right: the reward (a barrel or a shield); wrong: none. «رجوع» closes it any time.
 */
function openQuiz(kind) {
  const ar = getLang() === 'ar';
  const host = screen.querySelector('.rush-start');
  const box = document.createElement('div');
  box.className = 'rush-quiz';
  box.innerHTML = `<div class="rush-quiz-bar"><button type="button" data-close>${t('runner.earn.back')}</button><span>${t(kind === 'shield' ? 'runner.earn.forShield' : kind === 'snow' ? 'runner.earn.forSnow' : 'runner.earn.forBarrel')}</span></div><iframe src="${quizUrl()}" title="${t('runner.earn.title')}"></iframe><p class="rush-quiz-say" hidden></p>`;
  host.appendChild(box);
  const say = box.querySelector('.rush-quiz-say');
  function close() {
    window.removeEventListener('message', onMessage);
    box.remove();
    showStart();
  }
  function onMessage(e) {
    if (e.origin !== location.origin || e.data?.type !== 'nr-quiz') return;
    window.removeEventListener('message', onMessage);
    if (e.data.ok) {
      if (kind === 'shield') setShields(Math.min(SHIELDS_MAX, getShields() + 1));
      else if (kind === 'snow') setSnow(Math.min(SNOW_MAX, getSnow() + 1));
      else setBarrels(Math.min(BARRELS_MAX, getBarrels() + 1));
      say.textContent = t(kind === 'shield' ? 'runner.earn.gotShield' : kind === 'snow' ? 'runner.earn.gotSnow' : 'runner.earn.gotBarrel');
      say.dataset.kind = 'right';
    } else {
      say.textContent = t('runner.earn.wrong');
      say.dataset.kind = 'wrong';
    }
    say.hidden = false;
    setTimeout(close, 1800);
  }
  window.addEventListener('message', onMessage);
  box.querySelector('[data-close]').addEventListener('click', close);
  void ar;
}
