// "Number Rush": what's kept on this device. The player's choices for a new race (which
// operations, how fast) and the race in progress (its own choices, kept with it: carrying on
// always goes on with the settings it started with), plus the furthest wave ever reached.
import { PACES, START_PEOPLE } from './runner-logic.js';

const PREFS_KEY = 'mg.runner.prefs'; // { groups, pace } for the next new race
const SAVE_KEY = 'mg.runner'; // { groups, pace, wave, people, gun, maxWave, best }
export const GROUP_IDS = ['add', 'mul', 'pow'];
export const PACE_IDS = Object.keys(PACES); // slow, medium, fast

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: kept for this visit only */
  }
}

/** The choices for a new race (the last ones made, or adding and subtracting at medium speed). */
export function getPrefs() {
  const p = load(PREFS_KEY) || {};
  const groups = Array.isArray(p.groups) ? p.groups.filter((g) => GROUP_IDS.includes(g)) : [];
  return { groups: groups.length ? groups : ['add'], pace: PACE_IDS.includes(p.pace) ? p.pace : 'medium' };
}
export const setPrefs = (prefs) => store(PREFS_KEY, prefs);

/** The race in progress, if there is one to carry on (a race that has got past its first wave). */
export function getSave() {
  const s = load(SAVE_KEY);
  if (!s || !Array.isArray(s.groups) || !s.groups.length) return null;
  return { ...s, pace: PACE_IDS.includes(s.pace) ? s.pace : 'medium' };
}
export const setSave = (save) => store(SAVE_KEY, save);
export const canContinue = (save = getSave()) => !!save && save.wave > 1;
/** The furthest wave ever reached on this device, and the best score. */
export const bestWave = () => getSave()?.best || 1;
export const bestScore = () => getSave()?.bestScore || 0;

/** A new race from the current choices (the furthest wave is kept). */
export function newSave() {
  const { groups, pace } = getPrefs();
  const save = { groups, pace, wave: 1, people: START_PEOPLE, gun: 0, score: 0, maxWave: 1, best: bestWave(), bestScore: bestScore() };
  setSave(save);
  return save;
}

// Exploding barrels the player has to throw in a race (earned by solving problems on the start screen, and one
// for each boss beaten); kept on this device. A new player starts with three, to try.
const BARRELS_KEY = 'rush.barrels';
export const BARRELS_MAX = 9;
export function getBarrels() {
  const v = load(BARRELS_KEY);
  return Number.isFinite(v) ? Math.max(0, Math.min(BARRELS_MAX, v)) : 3;
}
export const setBarrels = (n) => store(BARRELS_KEY, Math.max(0, Math.min(BARRELS_MAX, n)));
/** "three barrels" in Arabic words (one, two, three to ten), or English. */
export function barrelsText(n, ar) {
  if (!ar) return n === 1 ? '1 barrel' : `${n} barrels`;
  const d = String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
  return n === 0 ? 'لا براميل' : n === 1 ? 'برميل واحد' : n === 2 ? 'برميلان' : `${d} براميل`;
}
