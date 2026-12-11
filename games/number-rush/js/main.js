// Number Rush (سباق الأرقام) standing alone: a start screen, the setup dialog, the game, back to the start.
import { t, getLang, applyDocumentLang, onLangChange } from './i18n/i18n.js';
import { openRunnerSetup } from './challenges/runner-setup.js';
import { mountRunner } from './screens/runner.js';
import { bestWave, bestScore } from './challenges/runner-store.js';

const screen = document.getElementById('screen');
let current = null;

function showStart() {
  if (current?.destroy) current.destroy();
  current = null;
  const best = bestWave();
  screen.innerHTML = `
    <div class="rush-start">
      <h1 class="rush-title">${t('runner.title')}</h1>
      <p class="rush-sub">${t('runner.sub')}</p>
      <button type="button" class="btn btn--primary btn--big" data-play>${getLang() === 'ar' ? 'ابدأ اللعب' : 'Play'}</button>
      ${best > 1 ? `<p class="rush-best">${t('runner.best').replace('{n}', best)} · ${bestScore()}</p>` : ''}
    </div>`;
  screen.querySelector('[data-play]').addEventListener('click', async () => {
    const how = await openRunnerSetup();
    if (how) play(how);
  });
}

function play(how) {
  if (current?.destroy) current.destroy();
  current = mountRunner(screen, { onExit: showStart, start: how });
}

applyDocumentLang();
onLangChange(() => current || showStart());
showStart();
