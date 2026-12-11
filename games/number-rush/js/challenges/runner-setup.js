// "Number Rush": the setup, on the main menu before the game opens. Which operations go in the
// race (any of the three), how fast it runs, and either a new race or carrying on the last one
// (with the settings it started with: a race keeps its settings to the end).
import { t, getLang } from '../i18n/i18n.js';
import { icon } from '../ui/icons.js';
import { playSound } from '../ui/sound.js';
import { GROUP_IDS, PACE_IDS, getPrefs, setPrefs, getSave, canContinue, bestWave, bestScore } from './runner-store.js';
import './runner-sound.js';

const SIGNS = { add: '+ −', mul: '× ÷', pow: '√ x²' };
const SIGNS_AR = { add: '+ −', mul: '× ÷', pow: '√ ²س' };
const num = (n) => (getLang() === 'ar' ? Number(n).toLocaleString('ar-EG', { useGrouping: false }) : String(n));

/** Opens the setup. Resolves { mode: 'new' } or { mode: 'continue' }, or null if it was closed. */
export function openRunnerSetup() {
  return new Promise((resolve) => {
    const prefs = getPrefs();
    const save = getSave();
    const dlg = document.createElement('dialog');
    dlg.className = 'dialog chal-setup';
    const ar = getLang() === 'ar';

    function render() {
      const sameAsSave = canContinue(save);
      dlg.innerHTML = `
        <button type="button" class="chal-setup-close" data-setup="close" aria-label="${t('common.back')}">${icon('close')}</button>
        <div class="chal-setup-head"><span class="chal-setup-badge">${icon('trophy')}</span><h2>${t('runner.title')}</h2></div>
        <p class="chal-setup-label">${t('runner.pick')}</p>
        <div class="chal-picks">
          ${GROUP_IDS.map(
            (g) => `<button type="button" class="chal-pick${prefs.groups.includes(g) ? ' is-on' : ''}" data-setup-group="${g}" aria-pressed="${prefs.groups.includes(g)}">
              <b dir="ltr">${ar ? SIGNS_AR[g] : SIGNS[g]}</b><span>${t(`runner.group.${g}`)}</span><i>${icon('check')}</i></button>`,
          ).join('')}
        </div>
        <p class="chal-setup-label">${t('runner.paceLabel')}</p>
        <div class="chal-paces" role="radiogroup">
          ${PACE_IDS.map((p) => `<button type="button" class="chal-pace${prefs.pace === p ? ' is-on' : ''}" data-setup-pace="${p}" role="radio" aria-checked="${prefs.pace === p}">${t(`runner.pace.${p}`)}</button>`).join('')}
        </div>
        ${bestScore() > 0 ? `<p class="chal-card-best">${t('runner.bestScore').replace('{n}', num(bestScore()))} · ${t('runner.best').replace('{n}', num(bestWave()))}</p>` : ''}
        <div class="chal-setup-actions">
          <button type="button" class="btn btn--primary btn--big" data-setup="new" ${prefs.groups.length ? '' : 'disabled'}>${t('runner.newRace')}</button>
          ${
            sameAsSave
              ? `<button type="button" class="btn btn--ghost chal-setup-cont" data-setup="continue">
                  <strong>${t('runner.continueLast')}</strong>
                  <small>${t('runner.waveN').replace('{n}', num(save.wave))} · ${save.groups.map((g) => t(`runner.group.${g}`)).join(ar ? '، ' : ', ')} · ${t(`runner.pace.${save.pace}`)}</small>
                </button>`
              : ''
          }
        </div>`;
    }

    let done = false;
    function close(result) {
      if (done) return;
      done = true;
      dlg.close();
      dlg.remove();
      resolve(result);
    }
    dlg.addEventListener('click', (e) => {
      const group = e.target.closest('[data-setup-group]')?.dataset.setupGroup;
      const pace = e.target.closest('[data-setup-pace]')?.dataset.setupPace;
      const act = e.target.closest('[data-setup]')?.dataset.setup;
      if (group) {
        prefs.groups = prefs.groups.includes(group) ? prefs.groups.filter((g) => g !== group) : [...prefs.groups, group];
        setPrefs(prefs);
        playSound('rush-pop', { volume: 0.4 });
        render();
      } else if (pace) {
        prefs.pace = pace;
        setPrefs(prefs);
        playSound('rush-pop', { volume: 0.4 });
        render();
      } else if (act === 'new' && prefs.groups.length) close({ mode: 'new' });
      else if (act === 'continue') close({ mode: 'continue' });
      else if (act === 'close' || e.target === dlg) close(null);
    });
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      close(null);
    });
    render();
    document.body.appendChild(dlg);
    dlg.showModal();
  });
}
