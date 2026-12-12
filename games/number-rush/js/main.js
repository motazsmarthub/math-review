// Number Rush (سباق الأرقام) standing alone: a start screen, the setup dialog, the game, back to the start.
import { t, getLang, applyDocumentLang, onLangChange } from './i18n/i18n.js';
import { openRunnerSetup } from './challenges/runner-setup.js';
import { mountRunner } from './screens/runner.js';
import { bestWave, bestScore } from './challenges/runner-store.js';
import { startAttract } from './challenges/runner-attract.js';
import { makeArt } from './challenges/runner-art.js';
import { countText } from './challenges/math-expr.js';
import { openSolve } from './screens/solve.js';
import { getBarrels, barrelsText } from './challenges/runner-store.js';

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
  if (current?.destroy) current.destroy();
  current = null;
  stopAttract?.();
  const best = bestWave();
  const ar = getLang() === 'ar';
  const words = t('runner.title').split(' ');
  screen.innerHTML = `
    <div class="rush-start">
      <canvas class="rush-attract" aria-hidden="true"></canvas>
      <div class="rush-shade" aria-hidden="true"></div>
      <div class="rush-start-in">
        <h1 class="rush-title">${words.map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ')}</h1>
        <p class="rush-sub">${t('runner.sub')}</p>
        <button type="button" class="rush-play" data-play>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>
          <span>${ar ? 'ابدأ اللعب' : 'Play'}</span>
        </button>
        <button type="button" class="rush-solve-open" data-solve><i class="rush-barrel-ico"></i><span>${t('runner.solve.open')}</span><em>${barrelsText(getBarrels(), ar)}</em></button>
        ${best > 1 ? `<p class="rush-best">${t('runner.best').replace('{n}', countText(best, ar))} · ${countText(bestScore(), ar)}</p>` : ''}
      </div>
    </div>`;
  try {
    art ||= makeArt(Math.min(2, window.devicePixelRatio || 1));
    stopAttract = startAttract(screen.querySelector('.rush-attract'), { ar, font: getComputedStyle(document.body).fontFamily, art });
  } catch {
    stopAttract = null; // (no picture: the start screen still works)
  }
  // Solve and win barrels (to throw in a race).
  screen.querySelector('[data-solve]').addEventListener('click', () => openSolve(screen.querySelector('.rush-start'), { onClose: showStart }));
  screen.querySelector('[data-play]').addEventListener('click', async () => {
    const how = await openRunnerSetup();
    if (how) play(how);
  });
}

function play(how) {
  stopAttract?.();
  stopAttract = null;
  if (current?.destroy) current.destroy();
  current = mountRunner(screen, { onExit: showStart, start: how });
}

applyDocumentLang();
onLangChange(() => current || showStart());
showStart();
