// What Number Snake keeps on this device, and the handshakes with the review program (see DESIGN.md section 11).
// Own keys start with «snake.»; the counters the program reads for badges are plain numbers named «snakeXxx».
import { W, ar, fill } from './words.js';

// Where the browser gives no storage (private mode, the single-file copy opened inside an app), everything is
// kept in memory for this visit, so skins, maps and counters still work until the page closes.
const mem = {};
function rawGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return key in mem ? mem[key] : null;
  }
}
function rawSet(key, text) {
  try {
    localStorage.setItem(key, text);
  } catch {
    mem[key] = text;
  }
}
function load(key) {
  try {
    return JSON.parse(rawGet(key));
  } catch {
    return null;
  }
}
function store(key, value) {
  rawSet(key, JSON.stringify(value));
}
const num = (key) => Number(load(key)) || 0;

// ---- Test switches: the address line (?event=, ?map=, ?mockquiz=1 …) is read ONLY on a local page ----
// On the pupils' site it is ignored, so nobody opens a locked map or an easy stand-in question by typing an address.
// The single-file copy (check/make-onefile.py) sets window.__SNAKE_ONE = { test, mock }: its switches come from
// «test» (changed by its try-it panel) and its question is the stand-in page kept in «mock».
const ONE = typeof window !== 'undefined' && window.__SNAKE_ONE ? window.__SNAKE_ONE : null;
// (local = this computer, a file opened from the disk, or a home network address used to try it on a phone)
const LOCAL_HOST = /^(|localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/;
export const isLocal = () => LOCAL_HOST.test(location.hostname);
export function testParams() {
  if (ONE) return new URLSearchParams(ONE.test || '');
  return new URLSearchParams(isLocal() ? location.search : '');
}
/** The single-file copy's stand-in question page (its whole text), or null in the real game. */
export const quizDoc = () => (ONE && ONE.mock ? ONE.mock : null);

// ---- PLAY TIME (handshake B) and the teacher's switch (handshake C): shared with the program, no prefix ----
export const PLAY_FULL = 30 * 60 * 1000;
export function getPlayBank() {
  const raw = rawGet('playBank');
  const v = Number(raw);
  if (raw != null && Number.isFinite(v)) return Math.max(0, Math.min(PLAY_FULL, v));
  // never set yet (a first visit): ten minutes to start with, once (the same as Number Rush)
  store('playBank', 10 * 60 * 1000);
  return 10 * 60 * 1000;
}
export const setPlayBank = (ms) => store('playBank', Math.max(0, Math.round(ms)));
/**
 * Is this the teacher's device? The program keeps its teacher sign-in under «tkey» (with its own prefix: «g6r-» for
 * both grades; «g7r-» looked at too in case grade 7 ever gets its own). Only whether it is there is read, never what
 * it is. (His note, 16 Dec: «إذا علم أنني معلم فلا تجعله يحد وقتي»: the Titans did not open for him without play time.)
 */
export function isTeacher() {
  for (const k of ['g6r-tkey', 'g7r-tkey']) {
    const v = load(k);
    if (typeof v === 'string' && v.length > 0) return true;
  }
  return false;
}
export function isUnlimited() {
  // (the single-file copy has no program beside it to earn play time in)
  if (ONE) return true;
  // (the teacher plays without limit in every case, whatever the program's «♾️» switch says)
  return rawGet('playUnlimited') === '1' || isTeacher();
}

// ---- The program the pupil last used, and one question from it (handshake A) ----
export function grade() {
  const forced = testParams().get('grade');
  if (forced === '6' || forced === '7') return forced;
  return rawGet('lastGrade') === '7' ? '7' : '6';
}
export const programUrl = () => `../../g${grade()}/`;

// ---- ⚑ A report from inside a question (js/report.js): the ONLY thing the game sends off the device ----
// The teacher's Google sheet, through the same Apps Script web app the review program sends its reports to (its
// REG_URL in review/grade6/index.html: keep the two the same). One row per report, named «⚑ بلاغ عن خطأ», the whole
// report in its «mode» column; no pupil name. Sent exactly as the program sends: POST, text/plain, no-cors (so the
// answer cannot be read: the fetch resolving is taken as «arrived», as the program does).
export const REG_URL = 'https://script.google.com/macros/s/AKfycbw4Zo-r3Riyq_q4yFOxU5tM5n2ryf3xuu0O4VLpG21-nFdSi1GvTa-ugAft3iNk40g/exec';
// (a local page and the single-file copy never send: nothing a developer tries reaches the teacher's sheet)
export const reportDry = () => !!ONE || isLocal() || location.protocol === 'file:';
export function postReports(rows) {
  if (reportDry()) {
    // (for the checks: what would have gone)
    (window.__snakeReports = window.__snakeReports || []).push(...rows);
    return Promise.resolve();
  }
  const ac = new AbortController();
  const to = setTimeout(() => ac.abort(), 25000);
  return fetch(REG_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(rows), signal: ac.signal }).finally(() => clearTimeout(to));
}
// A report that could not go is kept (at most 20) and sent by itself later (reportsFlush: when the game opens and
// when the device comes back online).
export const reportDrafts = () => load('snake.repDrafts') || [];
export const keepReport = (row) => store('snake.repDrafts', [...reportDrafts(), row].slice(-20));
export function reportsFlush(onSent) {
  const d = reportDrafts();
  if (!d.length || navigator.onLine === false) return;
  postReports(d).then(() => {
    store('snake.repDrafts', reportDrafts().slice(d.length));
    if (onSent) onSent();
  }, () => {});
}
export function quizUrl() {
  // (for tests only, on a local page: ?mockquiz=1 uses a tiny stand-in page instead of the real program)
  if (testParams().has('mockquiz')) return 'check/mock-quiz.html';
  return `../../g${grade()}/#quiz`;
}

// ---- The pupil's weak lessons, from the review program's own counts (same site; both grades keep «g6r-stats») ----
// which lesson of the program each number-rain rule belongs to
const RULE_LESSON = { mul: 'u3-lcm', fac: 'u3-gcf', prime: 'u3-prime', div: 'u3-div', bigHalf: 'u3-order', less: 'g7-int-ord' };
/**
 * How weak each number-rain rule's lesson is for this pupil: 0 (strong) … 1 (weak), 0.5 when the program has no
 * count for it yet. The same sum the program's «#quiz» uses: wrong or helped answers out of all answers.
 */
export function weakLessons() {
  const st = load('g6r-stats');
  const out = {};
  for (const [rule, lesson] of Object.entries(RULE_LESSON)) {
    const n = Number(st && st[`n_${lesson}`]) || 0;
    const wrong = Number(st && st[`w_${lesson}`]) || 0;
    out[rule] = n ? Math.min(1, wrong / n + (n < 3 ? 0.2 : 0)) : 0.5;
  }
  return out;
}

// ---- Abilities: earned only by right answers, kept between rounds, at most three of each ----
export const ABILITIES = ['magnet', 'turbo', 'shield', 'freeze', 'double'];
export const ABILITY_MAX = 3;
export function getAbilities() {
  const a = load('snake.abilities');
  // a new player starts with one magnet and one speed, to learn them
  const base = a && typeof a === 'object' ? a : { magnet: 1, turbo: 1 };
  const out = {};
  for (const k of ABILITIES) out[k] = Math.max(0, Math.min(ABILITY_MAX, Number(base[k]) || 0));
  return out;
}
export const setAbilities = (a) => store('snake.abilities', a);

// ---- Boss powers (DESIGN §22): a map's boss beaten opens its power's exam; five questions, four right wins it ----
export const POWER_OF = { desert: 'whirl', oasis: 'spiral', beach: 'wave', night: 'stars', snow: 'frost' };
export const POWER_EXAM_N = 5;
export const POWER_EXAM_PASS = 4;
export function getPowers() {
  const p = load('snake.powers');
  return p && typeof p === 'object' ? p : {};
}
// (test switch, on a local page only: ?powers=1 gives every power, to try them)
export const hasPower = (k) => testParams().has('powers') || !!getPowers()[k];
export function winPower(k) {
  const p = getPowers();
  p[k] = true;
  store('snake.powers', p);
  if (!rawGet('snake.power')) store('snake.power', k);
}
/** The power he takes into a round: the one he chose, or else the first he won (null: none yet). */
export function chosenPower() {
  const c = load('snake.power');
  if (c && hasPower(c)) return c;
  return Object.values(POWER_OF).find(hasPower) || null;
}
export const choosePower = (k) => store('snake.power', k);

// ---- Counters (all time) ----
// snakeRounds, snakeKills, snakeBestLength, snakeRightAnswers, snakeKing, snakeSkins, snakeMaps are read by the
// program for badges. The others are the game's own.
export function stats() {
  return {
    rounds: num('snakeRounds'),
    kills: num('snakeKills'),
    best: num('snakeBestLength'),
    rights: num('snakeRightAnswers'),
    king: num('snakeKing'),
    used: num('snake.used'),
    rainRight: num('snake.rainRight'),
    duelBites: num('snake.duelBites'),
    days: (load('snake.days') || []).length,
    // the finer skins' own counts: second chances taken, bounties won, and the maps whose boss was beaten
    revives: num('snake.revives'),
    bounties: num('snake.bounties'),
    boss: bossWins(),
    // how many bosses were beaten on each map, one after another (the first is the map's own; the next are made)
    bossN: bossCounts(),
  };
}
function bossCounts() {
  const o = load('snake.bossN');
  const out = o && typeof o === 'object' && !Array.isArray(o) ? { ...o } : {};
  // (a win from before the counts were kept is one boss beaten)
  for (const m of bossWins()) out[m] = Math.max(1, Number(out[m]) || 0);
  return out;
}
/** How many bosses of this map the pupil has beaten: the number of the boss that comes next. */
export const bossCount = (map) => Number(bossCounts()[map]) || 0;
function bossWins() {
  const a = load('snake.boss');
  return Array.isArray(a) ? a : [];
}
/** The boss of this map was beaten (its skin opens). */
export function noteBoss(map, n = 0) {
  const counts = bossCounts();
  counts[map] = Math.max(Number(counts[map]) || 0, n + 1);
  store('snake.bossN', counts);
  store('snake.boss', [...new Set([...bossWins(), map])]);
}
const COUNTER_KEYS = {
  rounds: 'snakeRounds',
  kills: 'snakeKills',
  rights: 'snakeRightAnswers',
  king: 'snakeKing',
  used: 'snake.used',
  rainRight: 'snake.rainRight',
  duelBites: 'snake.duelBites',
  revives: 'snake.revives',
  bounties: 'snake.bounties',
};
export function count(name, by = 1) {
  const key = COUNTER_KEYS[name];
  if (key) store(key, num(key) + by);
}
/** The Titans mode's own records (CFG.TITAN_OWN_BEST): the highest rank reached (0 to 5) and the longest length. */
export function titansBest() {
  return { rank: num('snake.titansRank'), long: num('snake.titansLong') };
}
/** Note one Titans round; true when its rank is higher than any before. */
export function noteTitans(rank, length) {
  const old = titansBest();
  if (length > old.long) store('snake.titansLong', Math.round(length));
  if (rank > old.rank) {
    store('snake.titansRank', rank);
    return old.long > 0 || rank > 0;
  }
  return false;
}
// ---- the Giants mode's own record (CFG.GIANTS): the longest length; true when it is a new best ----
export const giantsBest = () => num('snake.giantsLong');
export function noteGiants(length) {
  const old = giantsBest();
  if (length <= old) return false;
  store('snake.giantsLong', Math.round(length));
  return true;
}
export function noteBest(length) {
  if (length > num('snakeBestLength')) store('snakeBestLength', Math.round(length));
}
/** Today is a day the pupil played (for «play on 5 different days»). */
export function noteDay() {
  const d = new Date();
  const day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const days = load('snake.days') || [];
  if (!days.includes(day)) store('snake.days', [...days, day].slice(-400));
}

// ---- Skins and maps: all shown from day one, each with the condition that opens it ----
// need(s) returns [have, target]; open when have >= target.
export const SKINS = [
  { id: 'sand', cond: () => W.cond.start, need: () => [1, 1] },
  { id: 'striped', cond: () => fill(W.cond.length, { n: ar(100) }), need: (s) => [s.best, 100] },
  { id: 'spotted', cond: () => fill(W.cond.kills, { n: ar(5) }), need: (s) => [s.kills, 5] },
  { id: 'coral', cond: () => fill(W.cond.rounds, { n: ar(5) }), need: (s) => [s.rounds, 5] },
  { id: 'emerald', cond: () => fill(W.cond.length, { n: ar(300) }), need: (s) => [s.best, 300] },
  { id: 'ice', cond: () => fill(W.cond.used, { n: ar(10) }), need: (s) => [s.used, 10] },
  { id: 'fire', cond: () => W.cond.king, need: (s) => [s.king, 1] },
  { id: 'bolt', cond: () => fill(W.cond.killsMany, { n: ar(25) }), need: (s) => [s.kills, 25] },
  { id: 'rainbow', cond: () => fill(W.cond.length, { n: ar(600) }), need: (s) => [s.best, 600] },
  { id: 'gold', cond: () => fill(W.cond.rights, { n: ar(25) }), need: (s) => [s.rights, 25], maths: true },
  { id: 'diamond', cond: () => fill(W.cond.rights, { n: ar(60) }), need: (s) => [s.rights, 60], maths: true },
  { id: 'galaxy', cond: () => fill(W.cond.events, { n: ar(30) }), need: (s) => [s.rainRight, 30], maths: true },
  // ---- the finer twelve (13 Dec). Five are the prizes of the five bosses: only a boss wears one until it is won.
  { id: 'hornedviper', boss: 'desert', cond: () => fill(W.cond.boss, { map: W.map.desert }), need: (s) => [s.boss.includes('desert') ? 1 : 0, 1], fine: true },
  { id: 'cobra', boss: 'oasis', cond: () => fill(W.cond.boss, { map: W.map.oasis }), need: (s) => [s.boss.includes('oasis') ? 1 : 0, 1], fine: true },
  { id: 'seasnake', boss: 'beach', cond: () => fill(W.cond.boss, { map: W.map.beach }), need: (s) => [s.boss.includes('beach') ? 1 : 0, 1], fine: true },
  { id: 'demon', boss: 'night', cond: () => fill(W.cond.boss, { map: W.map.night }), need: (s) => [s.boss.includes('night') ? 1 : 0, 1], fine: true },
  { id: 'icedragon', boss: 'snow', cond: () => fill(W.cond.boss, { map: W.map.snow }), need: (s) => [s.boss.includes('snow') ? 1 : 0, 1], fine: true },
  { id: 'krait', cond: () => fill(W.cond.killsMany, { n: ar(50) }), need: (s) => [s.kills, 50], fine: true },
  { id: 'lava', cond: () => fill(W.cond.kingMany, { n: ar(5) }), need: (s) => [s.king, 5], fine: true },
  { id: 'phoenix', cond: () => fill(W.cond.revives, { n: ar(3) }), need: (s) => [s.revives, 3], fine: true, maths: true },
  { id: 'neon', cond: () => fill(W.cond.bounties, { n: ar(3) }), need: (s) => [s.bounties, 3], fine: true },
  { id: 'peacock', cond: () => fill(W.cond.days, { n: ar(10) }), need: (s) => [s.days, 10], fine: true },
  { id: 'crystal', cond: () => fill(W.cond.rights, { n: ar(100) }), need: (s) => [s.rights, 100], fine: true, maths: true },
  { id: 'dragon', cond: () => fill(W.cond.length, { n: ar(900) }), need: (s) => [s.best, 900], fine: true },
];
export const MAPS = [
  { id: 'desert', cond: () => W.cond.start, need: () => [1, 1] },
  { id: 'oasis', cond: () => fill(W.cond.rights, { n: ar(10) }), need: (s) => [s.rights, 10] },
  {
    id: 'beach',
    cond: () => fill(W.cond.roundsRights, { a: ar(10), b: ar(25) }),
    // (two conditions: the progress shown is the weaker of the two, as a share of 100)
    need: (s) => [Math.round(Math.min(s.rounds / 10, s.rights / 25, 1) * 100), 100],
    percent: true,
  },
  { id: 'night', cond: () => fill(W.cond.days, { n: ar(5) }), need: (s) => [s.days, 5] },
  { id: 'snow', cond: () => fill(W.cond.rights, { n: ar(60) }), need: (s) => [s.rights, 60] },
];
// ---- The made bosses' skins (boss number 1, 2, 3 … of a map: see bossLook in skins.js) ----
const bossSkinRow = (map, n) => ({
  id: `boss-${map}-${n}`,
  boss: map,
  bossN: n,
  made: true,
  fine: true,
  cond: () => fill(W.cond.bossNext, { map: W.map[map], n: ar(n + 1) }),
  need: (s) => [Math.min(n + 1, Number(s.bossN[map]) || 0), n + 1],
});
/**
 * Every skin the shelf shows: the written ones, then for each map the made bosses' skins the pupil has won, and
 * the ONE that comes next (locked, so there is always a next one to want). Before a map's first boss is beaten
 * its row shows nothing more.
 */
export function allSkins(s = stats()) {
  const out = [...SKINS];
  for (const m of MAPS) {
    const won = Number(s.bossN[m.id]) || 0;
    for (let n = 1; n <= won; n++) out.push(bossSkinRow(m.id, n));
  }
  return out;
}
/** A skin's row by its id (written or made). */
export function skinRow(id) {
  const m = /^boss-([a-z]+)-(\d+)$/.exec(id || '');
  return m ? bossSkinRow(m[1], Number(m[2])) : SKINS.find((x) => x.id === id);
}
/** A skin's name: its own word, or for a made boss «زعيم {map} {n}». */
export function skinName(id) {
  if (W.skin[id]) return W.skin[id];
  const m = /^boss-([a-z]+)-(\d+)$/.exec(id || '');
  return m ? fill(W.bossMade, { map: W.map[m[1]], n: ar(Number(m[2]) + 1) }) : id;
}

const earned = (item, s) => {
  const [have, target] = item.need(s);
  return have >= target;
};
// (test switch, on a local page only: ?open=1 opens every skin and map, to look at them)
export const isOpen = (item, s = stats()) => testParams().has('open') || earned(item, s);
export const openIds = (list, s = stats()) => list.filter((x) => isOpen(x, s)).map((x) => x.id);

/** The chosen skin / map (falls back to the first one if the saved one is not open). */
export function chosen(kind) {
  const list = kind === 'map' ? MAPS : SKINS;
  const id = load(`snake.${kind}`);
  const item = kind === 'map' ? list.find((x) => x.id === id) : skinRow(id);
  return item && isOpen(item) ? id : list[0].id;
}
export const choose = (kind, id) => store(`snake.${kind}`, id);

/** After a round: write how many skins and maps are open (for the program's badges). */
export function noteOpenCounts() {
  const s = stats();
  store('snakeSkins', allSkins(s).filter((x) => earned(x, s)).length);
  store('snakeMaps', MAPS.filter((x) => earned(x, s)).length);
}

// ---- Small things ----
export const isMuted = () => load('snake.mute') === true;
export const setMuted = (m) => store('snake.mute', !!m);
export const hintsSeen = () => load('snake.hints') === true;
export const setHintsSeen = () => store('snake.hints', true);
/** How many golden dhub events the pupil has seen (its catching hint shows the first CFG.DHUB_HINT times). */
export const dhubSeen = () => num('snake.dhubSeen');
export const noteDhubSeen = () => store('snake.dhubSeen', dhubSeen() + 1);
/** The film of what an ability does is shown once for each ability. */
const filmsSeen = () => {
  const a = load('snake.abFilms');
  return Array.isArray(a) ? a : [];
};
export const abilityFilmSeen = (kind) => filmsSeen().includes(kind);
export const setAbilityFilmSeen = (kind) => store('snake.abFilms', [...new Set([...filmsSeen(), kind])]);
