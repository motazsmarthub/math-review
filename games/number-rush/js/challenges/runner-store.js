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

// Exploding barrels the player throws in a race, earned only by answering the program's questions (handshake A, on
// the start screen); kept on this device, at most five (to be used, not hoarded). A new player starts with three.
const BARRELS_KEY = 'rush.barrels';
export const BARRELS_MAX = 5;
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

// Shields: the same, a new player starts with one.
const SHIELDS_KEY = 'rush.shields';
export const SHIELDS_MAX = 5;
export function getShields() {
  const v = load(SHIELDS_KEY);
  return Number.isFinite(v) ? Math.max(0, Math.min(SHIELDS_MAX, v)) : 1;
}
export const setShields = (n) => store(SHIELDS_KEY, Math.max(0, Math.min(SHIELDS_MAX, n)));
export function shieldsText(n, ar) {
  if (!ar) return n === 1 ? '1 shield' : `${n} shields`;
  const d = String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
  return n === 0 ? 'لا دروع' : n === 1 ? 'درع واحد' : n === 2 ? 'درعان' : `${d} دروع`;
}
/** How many barrels / shields were used, all time (for the program's achievements). */
export function countUse(kind) {
  const key = kind === 'shield' ? 'rushShieldsUsed' : 'rushBarrelsUsed';
  store(key, (Number(load(key)) || 0) + 1);
}

// PLAY TIME (handshake B with the program, same site, no prefix): `playBank` is the milliseconds of play the
// pupil has; studying in the program fills it (up to 30 minutes), playing a race drains it. Shown as a cup.
export const PLAY_FULL = 30 * 60 * 1000;
export function getPlayBank() {
  const v = Number(load('playBank'));
  if (Number.isFinite(v) && localStorage.getItem('playBank') != null) return Math.max(0, Math.min(PLAY_FULL, v));
  // (Never set yet, a first visit: ten minutes to start with, once.)
  store('playBank', 10 * 60 * 1000);
  return 10 * 60 * 1000;
}
export const setPlayBank = (ms) => store('playBank', Math.max(0, Math.round(ms)));
/** "12 minutes" in Arabic words (one, two, three to ten, eleven up), or English. */
export function minutesText(ms, ar) {
  const m = Math.floor(ms / 60000);
  if (!ar) return m < 1 ? 'less than a minute' : m === 1 ? '1 minute' : `${m} minutes`;
  const d = String(m).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
  return m < 1 ? 'أقل من دقيقة' : m === 1 ? 'دقيقة واحدة' : m === 2 ? 'دقيقتان' : m <= 10 ? `${d} دقائق` : `${d} دقيقة`;
}
/** The program the pupil last used (grade 6 or 7), and a test question from it (handshake A). */
const grade = () => {
  try {
    return localStorage.getItem('lastGrade') === '7' ? '7' : '6';
  } catch {
    return '6';
  }
};
export const programUrl = () => `../../g${grade()}/`;
export const quizUrl = () => `../../g${grade()}/#quiz`;

// Golden barrels: only from beating a barrel boss (a wider blast); at most three.
const GOLD_KEY = 'rush.goldBarrels';
export const GOLD_MAX = 3;
export function getGold() {
  const v = load(GOLD_KEY);
  return Number.isFinite(v) ? Math.max(0, Math.min(GOLD_MAX, v)) : 0;
}
export const setGold = (n) => store(GOLD_KEY, Math.max(0, Math.min(GOLD_MAX, n)));
/** The teacher's switch in the program («♾️ لعب بلا حدود», handshake C): play time is not counted while it is on. */
export function isUnlimited() {
  try {
    return localStorage.getItem('playUnlimited') === '1';
  } catch {
    return false;
  }
}
/**
 * The golden-barrel boss's choice, counted for the program's badges: rushBraveWins (stayed and beat it),
 * rushBraveFalls (stayed and the team fell to it), rushEscapes (escaped it).
 */
export function countStat(key) {
  store(key, (Number(load(key)) || 0) + 1);
}

// Snowballs: like shields, a new player starts with one.
const SNOW_KEY = 'rush.snowballs';
export const SNOW_MAX = 5;
export function getSnow() {
  const v = load(SNOW_KEY);
  return Number.isFinite(v) ? Math.max(0, Math.min(SNOW_MAX, v)) : 1;
}
export const setSnow = (n) => store(SNOW_KEY, Math.max(0, Math.min(SNOW_MAX, n)));
export function snowText(n, ar) {
  if (!ar) return n === 1 ? '1 snowball' : `${n} snowballs`;
  const d = String(n).replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]);
  return n === 0 ? 'لا كرات' : n === 1 ? 'كرة واحدة' : n === 2 ? 'كرتان' : `${d} كرات`;
}
