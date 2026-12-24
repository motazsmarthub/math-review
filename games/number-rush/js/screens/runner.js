// "Number Rush" (game challenge): the screen. The road, the team, monsters, gates and barrels on
// a canvas, steering by dragging or the keys, pausing, the abilities, effects and sounds. The setup
// (which operations, how fast, a new race or the last one) is a dialog on the main menu
// (../challenges/runner-setup.js); the rules are in runner-logic.js, the sums in math-expr.js, the
// pictures in runner-art.js, the sounds in runner-sound.js, what's kept in runner-store.js.
import { t, getLang, onLangChange } from '../i18n/i18n.js';
import { icon } from '../ui/icons.js';
import { playSound, playOnBeat, isMuted, setMuted } from '../ui/sound.js';
import { track } from '../stats.js';
import { lookUp, rankOf, onFoot, crowd } from '../challenges/runner-logic.js';
import { createRun, step, progress, comboOf, teamRadius, teamTop, formation, muzzleOf, halfWidth, simplifyGates, monsterKind, speedOf, MONSTERS, GUNS, PACES, TEAM_Y_SHARE, HOVER, DOUBLE_S, SPRINT_X, WIND_S, BOSS_WEAK_SPOTS, TNT_R, GOLD_X, ORBIT_R, STRIKE_R, throwBarrel, raiseShield, escapeBoss, canEscape, throwSnow, RUSH_X, SHIELD_S } from '../challenges/runner-logic.js';
import { drawSum, applyGate, countText } from '../challenges/math-expr.js';
import { makeArt, tint, TIER_COLOURS, UNIT, RUNNER, HELD, WEAPON, WEAPON_GLOW, MONSTER, BARREL, DECOR, SHOWCASE, MONSTER_LOOKS, KIND_LOOKS, BOSS_LOOKS } from '../challenges/runner-art.js';
import { keyBinds, keyName } from '../ui/prefs.js';
import { GUN_SOUNDS, GUN_NOTES } from '../challenges/runner-sound.js';
import { getSave, setSave, newSave, bestScore, getBarrels, setBarrels, BARRELS_MAX, getShields, setShields, countUse, getPlayBank, setPlayBank, PLAY_FULL, programUrl, getGold, setGold, GOLD_MAX, isUnlimited, countStat, getSnow, setSnow } from '../challenges/runner-store.js';
import { startDemo } from '../challenges/runner-demo.js';
import { askQuestion } from '../hooks.js';

const ROAD_MAX = 440; // the road's width at most, in CSS pixels
const POWER_LANE = 64; // on a narrow screen (a phone), the abilities' buttons get this strip beside the road, off it
const NARROW = 600;
const DPR_MAX = 2;
const DECOR_STEP = 70; // a roadside thing every this many pixels of road, on each side
const BITS_MAX = 320;
const FRAME_MS = 1000 / 120; // at most 120 frames a second (faster screens gain nothing from more)

// The abilities: the wave each is earned at (one every five waves), and its key (1 to 5 unless
// changed in the settings). Each can be used again a minute after it was last used (each on its
// own clock).
const POWERS = [
  { id: 'slow', wave: 5, bind: 'rushSlow' },
  { id: 'simplify', wave: 10, bind: 'rushSimplify' },
  { id: 'warp', wave: 15, bind: 'rushWarp' },
  { id: 'peek', wave: 20, bind: 'rushPeek' },
  { id: 'double', wave: 25, bind: 'rushDouble' },
];
const SLOW_S = 6;
const SLOW_RATE = 0.35;
const PEEK_S = 5;
const WARP_BACK_S = 5;
const WARP_ANIM_S = 1.1; // the rewind plays back this long
const COOLDOWN_S = 60;
const SNAP_S = 0.1; // how often the run is remembered (for the rewind)
const BELL_S = 180; // a bell rings every three minutes of play (a turn's length, for the teacher passing the phone on)
const SPRINT_DRAG = 36; // dragging this far up (px) hurries the team; back below half of it, it stops

const POWER_ICONS = {
  slow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5M12 2.5V5"/></svg>',
  simplify: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l11-11M14 4l1 2.5L17.5 7.5 15 8.5 14 11l-1-2.5L10.5 7.5 13 6.5z"/><path d="M19 13l.6 1.4L21 15l-1.4.6L19 17l-.6-1.4L17 15l1.4-.6z"/></svg>',
  warp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 6l-6 6 6 6M19 6l-6 6 6 6"/></svg>',
  peek: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  double: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z"/></svg>',
};
// A shield (the shield button).
const SHIELD_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 4.5 5.5v6c0 4.6 3.1 8.4 7.5 10 4.4-1.6 7.5-5.4 7.5-10v-6z" fill="#4fc3f7" stroke="#0d47a1" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 5.2v14.2" stroke="#e3f6ff" stroke-width="1.6" opacity=".8"/></svg>';
// An exploding barrel (the throw button).
const BARREL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="3" fill="#e8402f" stroke="#7a1f14" stroke-width="1.6"/><path d="M5 8.5h14M5 16.5h14" stroke="#7a1f14" stroke-width="1.4"/><path d="M12 9.6c1.9 1.6 2.4 2.9 1.6 4.3-.5.9-2.7.9-3.2 0-.6-1 .1-1.9.8-2.4-.1.9.3 1.3.8 1.4.2-1.1.2-2.1 0-3.3z" fill="#ffd23f"/></svg>';
const keyOf = (p) => keyName(keyBinds()[p.bind] || '');
// How rare each weapon is (by GUNS order): the first is what everyone starts with.
// After the first round of weapons, each round has its own name and colour (golden, crystal, cosmic).
const RARITY = [null, 'rare', 'rare', 'epic', 'epic', 'legendary', 'legendary', 'mythic', 'mythic', 'mythic', 'mythic'];
const TIER_RARITY = [null, 'golden', 'crystal', 'cosmic'];
const rarityOf = (g) => (GUNS[g].tier ? TIER_RARITY[GUNS[g].tier] : RARITY[GUNS[g].base]) || 'rare';
const RARITY_COLOUR = {
  rare: ['#4fc3f7', '#1e88e5'],
  epic: ['#c77dff', '#8e44ad'],
  legendary: ['#ff6b5a', '#e0301e'],
  mythic: ['#ff7ae0', '#c2189b'],
  golden: ['#ffd54a', '#c98a00'],
  crystal: ['#7ff3ff', '#138fb0'],
  cosmic: ['#d38bff', '#6a1fd0'],
};
// How many frames a second each kind of unit's pictures turn over (walking, rotors, wings...).
const UNIT_FPS = [12, 12, 12, 10, 40, 8, 6, 18, 8, 16, 12, 12, 12, 12, 12, 12, 12, 6, 12, 30, 10, 12, 12, 6, 12, 10];
const HAS_LETTERS = /[\u0621-\u064A]/; // (Arabic words in a number, as in "١٢ مليون", are written right to left)
const PAUSE_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>';
const CLOCK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

const BIG = [39, 36, 33, 30, 27, 24, 21, 18, 15, 12, 9, 6]; // powers of ten with names (a million and up)
/** A number as the language writes it (Arabic-Indic digits in Arabic); from a million up, short: 12.3 million. */
function num(n) {
  const ar = getLang() === 'ar';
  if (!(Math.abs(n) >= 1e6)) return countText(n, ar);
  const e = BIG.find((k) => Math.abs(n) >= 10 ** k);
  const v = n / 10 ** e;
  const text = v >= 100 ? String(Math.floor(v)) : String(Math.floor(v * 10) / 10);
  return t(`runner.big.e${e}`).replace('{n}', ar ? text.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫') : text);
}
/** Seconds as a clock shows them: 3:07, or 1:03:07 past an hour (Arabic-Indic digits in Arabic). */
function clockText(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  const s = seconds % 60;
  const two = (n) => String(n).padStart(2, '0');
  const text = h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
  return getLang() === 'ar' ? text.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : text;
}
/** A small whole-number hash, for placing the roadside things the same way every time. */
const hash = (n) => {
  let h = (n * 374761393) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** The speaker, with waves or crossed out. */
export const soundIcon = (off) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>${off ? '<path d="m16 9.5 5 5m0-5-5 5"/>' : '<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>'}</svg>`;
const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

/**
 * The game. `start`: { mode: 'new' } for a new race with the choices just made, or
 * { mode: 'continue' } to carry on the last one (its own settings).
 */
export function mountRunner(container, { onExit, start }) {
  container.innerHTML = `
    <div class="chal-game">
      <canvas class="chal-canvas"></canvas>
      <div class="chal-hud">
        <button type="button" class="chal-exit" data-chal-pause>${PAUSE_ICON}</button>
        <div class="chal-level" data-chal-level></div>
        <div class="chal-bar"><span data-chal-bar></span><b class="chal-bar-boss" aria-hidden="true"></b></div>
      </div>
      <div class="chal-stats">
        <div class="chal-score" data-chal-score><b data-chal-points></b><i data-chal-combo hidden></i></div>
        <div class="chal-time" data-chal-time>${CLOCK_ICON}<b data-chal-clock></b></div>
        <div class="chal-cup" data-chal-cup><i></i></div>
      </div>
      <div class="chal-boss" data-chal-boss hidden><b data-chal-bossname></b><span><em data-chal-bossghost></em><i data-chal-bossfill></i></span><s data-chal-bossarmour hidden></s></div>
      <div class="chal-powers" data-chal-powers></div>
      <button type="button" class="chal-escape" data-chal-escape hidden></button>

      <div class="chal-banner" data-chal-banner hidden><strong data-chal-bannertitle></strong><span data-chal-bannertext></span></div>
      <div class="chal-over" data-chal-over hidden>
        <div class="chal-card">
          <div class="chal-card-badge" data-chal-badge></div>
          <h2 class="chal-card-title" data-chal-title></h2>
          <p class="chal-card-text" data-chal-text></p>
          <canvas class="chal-demo" data-chal-demo hidden></canvas>
          <p class="chal-card-best" data-chal-best></p>
          <div class="chal-card-actions">
            <button type="button" class="btn btn--primary btn--big" data-chal-go></button>
            <button type="button" class="btn btn--ghost" data-chal-leave></button>
          </div>
          <button type="button" class="chal-sound" data-chal-sound hidden></button>
        </div>
      </div>
    </div>`;

  const el = (k) => container.querySelector(`[data-chal-${k}]`);
  const canvas = container.querySelector('.chal-canvas');
  const ctx = canvas.getContext('2d');
  const over = el('over');
  const touch = matchMedia('(pointer: coarse)').matches;
  const font = getComputedStyle(document.body).fontFamily;
  const ar = () => getLang() === 'ar';

  const game = container.querySelector('.chal-game');
  let save = getSave(); // the race in progress (kept at the start of each wave)
  let run = null;
  let shown = null; // which card is up: 'pause' | 'lost' | 'power' (a new ability, shown off)
  let shownPower = null; // which ability the 'power' card is showing
  let stopDemo = null;
  let demosShown = new Set(); // abilities already shown off this run
  let W = 0;
  let H = 0;
  let rtl = false; // (the page's direction: which side the abilities' buttons are on)
  let dpr = 1;
  let art = null;
  let patterns = null;
  let vignette = null;
  let raf = 0;
  let last = 0;
  let scroll = 0;
  let clock = 0;
  let shake = 0;
  let flash = 0; // a white flash over everything (the boss going down)
  let muzzle = 0;
  let hurtGlow = 0;
  let shownPeople = 0; // the number over the team, counting towards the real one
  let cooldown = {}; // seconds until each ability can be used again
  let newRecord = false; // the race just lost beat the best score
  let slowLeft = 0;
  let peekLeft = 0;
  let warp = null; // { left, frames, to } while time runs back
  let snaps = []; // the run as it was, a few times a second (for the time warp)
  let snapIn = 0;
  let played = 0; // seconds of play since the game was opened (paused and cards not counted)
  let bellAt = BELL_S;
  let clockShown = -1;
  let sprintKey = false; // hurrying: W or the up arrow held ...
  let sprintDrag = false; // ... or a finger dragged up
  let banner = null; // { left }
  const floats = []; // words floating up
  const bits = []; // burst pieces
  const rings = []; // shock rings
  const bolts = []; // lightning jumping between monsters
  // Hits that are felt (Motaz, 12 Dec: «I keep shooting and I don't feel like I'm killing anything»): what was
  // hit flashes white, squashes and is knocked back, its health bar drains (a pale part trailing behind), a
  // number pops off it; a monster shot down bursts (a white pop, pieces, a splat left on the road, a punchy
  // sound, pitched up in a streak), and a heavy blow holds the game still for an instant.
  const nums = []; // damage numbers
  const pops = []; // a monster's last white flash as it bursts
  const decals = []; // splats on the road (they go by with it)
  let hitStop = 0; // seconds the game holds still (a heavy blow)
  let hitStopAt = -9;
  let scrolled = 0; // how far the road moved this frame (the splats move with it)
  let bossGhost = 1; // the boss bar's trailing part
  let cheer = 0; // seconds of the team jumping for joy (a right gate)
  const fallen = []; // team members lost, falling away
  let barrels = getBarrels(); // exploding barrels to throw (kept on the device)
  let shields = getShields(); // shields to raise (the same)
  let gold = getGold(); // golden barrels (from barrel bosses)
  let snow = getSnow(); // snowballs (freeze what they hit)
  let bankStart = 0; // the play time when this race began (for the half / quarter warnings)
  let warned = new Set();
  let bank = getPlayBank(); // play time left (ms), drained while racing (handshake B)
  let bankSaveIn = 1;
  let bankUsed = 0; // (ms raced since the last save)
  /** Take what he raced out of the play time AS IT IS NOW: he may have earned more in the program's tab while this one was
   *  paused (24 Dec: the number kept here was written over it, and what he had earned was gone). */
  function saveBank() {
    if (bankUsed > 0) setPlayBank(getPlayBank() - bankUsed);
    bankUsed = 0;
    bank = getPlayBank();
  }
  const taught = new Set(); // short lessons already shown while playing (the pounce, the weak spot)

  // ---- size --------------------------------------------------------------------------------
  function resize() {
    rtl = getComputedStyle(game).direction === 'rtl';
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    const next = Math.min(DPR_MAX, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * next);
    canvas.height = Math.round(H * next);
    if (!art || next !== dpr) {
      dpr = next;
      art = makeArt(dpr);
      patterns = { grass: ctx.createPattern(art.grass, 'repeat'), road: ctx.createPattern(art.road, 'repeat') };
    }
    vignette = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(20,30,10,0.28)');
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  // The road: in the middle; on a phone with abilities, moved over beside their buttons, so they never
  // cover it (the buttons are on the right in English, on the left in Arabic).
  const lane = () => (W < NARROW && run ? POWER_LANE : 0); // (the barrel button is always there)
  const roadW = () => Math.min(ROAD_MAX, W - (lane() ? lane() + 22 : 40));
  const roadX = () => (lane() && rtl ? lane() : 0) + (W - lane() - roadW()) / 2;
  const sx = (x) => roadX() + x * roadW();
  const teamY = () => H * TEAM_Y_SHARE;

  // ---- the cards: paused, and the team lost ---------------------------------------------------
  function card(kind, power = shownPower) {
    shown = kind;
    over.hidden = false;
    over.dataset.kind = kind;
    // Paused: the road dims and blurs, so the gates' sums can't be worked out meanwhile.
    game.classList.toggle('is-paused', kind === 'pause');
    stopDemo?.();
    stopDemo = null;
    el('demo').hidden = kind !== 'power';
    el('leave').hidden = kind === 'power';
    el('sound').hidden = true;
    if (kind === 'power') {
      // A new ability: what it does, how to use it, and a little show of it playing.
      shownPower = power;
      const p = POWERS.find((x) => x.id === power);
      el('badge').innerHTML = POWER_ICONS[power];
      el('title').textContent = t('runner.newPower').replace('{name}', t(`runner.power.${power}.name`));
      el('text').textContent = touch ? t(`runner.power.${power}.text`) : `${t(`runner.power.${power}.text`)} (${t('runner.keyN').replace('{k}', keyOf(p))})`;
      el('best').hidden = true;
      el('go').textContent = t('runner.gotIt');
      stopDemo = startDemo(el('demo'), power, { ar: ar(), font, art });
      return;
    }
    if (kind === 'cup') {
      // His play time is over and the wave is won: the race waits here (it is saved) until he has earned more. (24 Dec: a pupil who
      // never lost could race on for ever on an empty cup.)
      el('badge').innerHTML = '<i class="chal-cup" style="--level:0"><i></i></i>';
      el('title').textContent = t('runner.cup.lastTitle');
      el('text').textContent = t('runner.cup.empty');
      el('best').hidden = true;
      el('go').textContent = t('runner.cup.toProgram');
      el('leave').textContent = t('runner.exit');
      el('sound').hidden = true;
      return;
    }
    const lost = kind === 'lost';
    el('sound').hidden = lost;
    paintSound();
    el('badge').innerHTML = lost ? icon('heart') : PAUSE_ICON;
    el('title').textContent = t(lost ? 'runner.lost' : 'runner.paused');
    el('text').textContent = lost ? t('runner.lostText').replace('{n}', num(run?.wave || 1)).replace('{r}', num(run?.right || 0)).replace('{g}', num(run?.gates || 0)) : t('runner.pausedText');
    // The score, and the best this device has seen (a new best is said so).
    const score = run?.score || 0;
    el('best').textContent = `${t('runner.scoreN').replace('{n}', num(score))} · ${newRecord ? t('runner.newRecord') : t('runner.bestScore').replace('{n}', num(bestScore()))}`;
    el('best').hidden = !lost;
    el('go').textContent = lost ? t('runner.retry').replace('{n}', num(save?.wave || 1)) : t('runner.resume');
    if (lost && bank <= 0 && !isUnlimited()) {
      el('go').textContent = t('runner.cup.toProgram');
      el('text').textContent = t('runner.cup.empty');
    }
    el('leave').textContent = t('runner.exit');
  }
  function hideCard() {
    stopDemo?.();
    stopDemo = null;
    over.hidden = true;
    shown = null;
    game.classList.remove('is-paused');
    last = 0;
  }
  const pause = () => run && !shown && !warp && run.state === 'play' && card('pause');
  const resume = () => shown === 'pause' && hideCard();

  /** A run: a new race (`fresh`, with the choices just made) or the last one from its last wave. */
  function begin(fresh) {
    bank = getPlayBank();
    bankStart = bank;
    warned = new Set();
    el('cup').style.setProperty('--level', String(bank / PLAY_FULL));
    // (The teacher's switch: the cup stays full, marked ♾️.)
    el('cup').classList.toggle('is-unlimited', isUnlimited());
    if (isUnlimited()) el('cup').style.setProperty('--level', '1');
    if (fresh || !save) save = newSave();
    hideCard();
    run = createRun({ groups: save.groups, pace: PACES[save.pace] || PACES.medium, wave: save.wave, people: Math.min(999, save.people), gun: save.gun, score: save.score || 0, power: save.power || 0, stars: save.stars || 0, seed: (Date.now() % 1e6) + 1 });
    barrels = getBarrels();
    shields = getShields();
    gold = getGold();
    snow = getSnow();
    shownPeople = run.people;
    cooldown = {};
    slowLeft = peekLeft = 0;
    warp = null;
    snaps = [];
    demosShown = new Set();
    floats.length = bits.length = rings.length = bolts.length = nums.length = pops.length = decals.length = fallen.length = 0;
    hitStop = 0;
    bossGhost = 1;
    renderPowers();
    showBanner(t('runner.waveN').replace('{n}', num(run.wave)), t(touch ? 'runner.hintTouch' : 'runner.hintKeys'), 3.2);
    track('challenge-runner', { wave: run.wave, groups: save.groups.join('+'), pace: save.pace });
  }
  el('go').addEventListener('click', () => {
    // (Lost with an empty cup: off to the program to fill it.)
    saveBank(); // (he may have earned play time in the program's tab while this card was up)
    if ((shown === 'lost' || shown === 'cup') && bank <= 0 && !isUnlimited()) return (location.href = programUrl());
    return shown === 'pause' || shown === 'power' || shown === 'cup' ? hideCard() : begin(false);
  });
  el('leave').addEventListener('click', () => onExit());
  function paintSound() {
    el('sound').innerHTML = `${soundIcon(isMuted())}<span>${t(isMuted() ? 'runner.soundOff' : 'runner.soundOn')}</span>`;
    el('sound').setAttribute('aria-pressed', String(!isMuted()));
  }
  el('sound').addEventListener('click', () => {
    setMuted(!isMuted());
    paintSound();
  });
  el('pause').addEventListener('click', () => (shown === 'pause' ? resume() : pause()));

  // ---- the abilities -----------------------------------------------------------------------
  const earned = () => POWERS.filter((p) => (save?.maxWave || 1) >= p.wave);
  function renderPowers() {
    const list = run ? earned() : [];
    // First the barrel: thrown up the road, it blows up the monsters there (earned by solving problems).
    const throwBtn = run ? `<button type="button" class="chal-power chal-power--throw" data-chal-throw title="${t('runner.throwText')}">${BARREL_ICON}<span>${t('runner.throwName')}</span>${touch ? '' : '<kbd>B</kbd>'}<em class="chal-throw-n">${num(barrels)}</em></button>` : '';
    const shieldBtn = run ? `<button type="button" class="chal-power chal-power--shield" data-chal-shield title="${t('runner.shieldText')}">${SHIELD_ICON}<span>${t('runner.shieldName')}</span>${touch ? '' : '<kbd>V</kbd>'}<em class="chal-throw-n">${num(shields)}</em></button>` : '';
    const goldBtn = run && gold > 0 ? `<button type="button" class="chal-power chal-power--gold" data-chal-gold title="${t('runner.goldText')}">${BARREL_ICON}<span>${t('runner.goldName')}</span>${touch ? '' : '<kbd>G</kbd>'}<em class="chal-throw-n">${num(gold)}</em></button>` : '';
    const snowBtn = run ? `<button type="button" class="chal-power chal-power--snow" data-chal-snow title="${t('runner.snowText')}"><i class="chal-snow-ico"></i><span>${t('runner.snowName')}</span>${touch ? '' : '<kbd>F</kbd>'}<em class="chal-throw-n">${num(snow)}</em></button>` : '';
    el('powers').innerHTML = throwBtn + goldBtn + shieldBtn + snowBtn + list
      .map(
        (p) => `<button type="button" class="chal-power chal-power--${p.id}" data-chal-power="${p.id}" title="${t(`runner.power.${p.id}.text`)}">
          ${POWER_ICONS[p.id]}<span>${t(`runner.power.${p.id}.name`)}</span>${touch ? '' : `<kbd>${keyOf(p)}</kbd>`}<em class="chal-power-cd" hidden></em></button>`,
      )
      .join('');
    showCooldowns();
  }
  /** Each button's wait: a dark sweep over it and the seconds left, until it's ready again. */
  function showCooldowns() {
    for (const b of el('powers').querySelectorAll('[data-chal-power]')) {
      const left = cooldown[b.dataset.chalPower] || 0;
      const cd = b.querySelector('.chal-power-cd');
      b.disabled = left > 0;
      b.classList.toggle('is-cooling', left > 0);
      cd.hidden = left <= 0;
      if (left > 0) {
        cd.textContent = num(Math.ceil(left));
        cd.style.setProperty('--cd', `${(left / COOLDOWN_S) * 360}deg`);
      }
    }
  }
  el('powers').addEventListener('click', (e) => {
    if (e.target.closest('[data-chal-throw]')) return throwNow();
    if (e.target.closest('[data-chal-shield]')) return shieldNow();
    if (e.target.closest('[data-chal-gold]')) return throwGold();
    if (e.target.closest('[data-chal-snow]')) return snowNow();
    const b = e.target.closest('[data-chal-power]');
    if (b) usePower(b.dataset.chalPower);
  });
  /** Throws a barrel, if there is one (none: says how to earn them). */
  function throwNow() {
    if (!run || shown || run.state !== 'play' || warp) return;
    if (barrels <= 0) return showBanner(t('runner.noBarrels'), t('runner.noBarrelsText'), 2.6);
    if (!throwBarrel(run, H)) return;
    barrels -= 1;
    setBarrels(barrels);
    countUse('barrel');
    renderPowers();
  }
  /** Throws a golden barrel (won from a barrel boss): a wider blast. */
  function throwGold() {
    if (!run || shown || run.state !== 'play' || warp || gold <= 0) return;
    if (!throwBarrel(run, H, true)) return;
    gold -= 1;
    setGold(gold);
    countUse('barrel');
    renderPowers();
  }
  /** Throws a snowball at the boss or the nearest monster: it freezes them a while. */
  function snowNow() {
    if (!run || shown || run.state !== 'play' || warp) return;
    if (snow <= 0) return showBanner(t('runner.noSnow'), t('runner.noBarrelsText'), 2.6);
    if (!throwSnow(run, H)) return;
    snow -= 1;
    setSnow(snow);
    renderPowers();
  }
  /** Escapes a dazed barrel boss (no golden barrel; the race goes on). */
  function escapeNow() {
    if (run && !shown && !warp && escapeBoss(run)) el('escape').hidden = true;
  }
  el('escape').addEventListener('click', escapeNow);
  // (Motaz, 15 Dec: no dodge button: the finger or the keys move the team out of the way; the warnings say when.)
  /** Raises a shield, if there is one (and none is up already). */
  function shieldNow() {
    if (!run || shown || run.state !== 'play' || warp || run.shield > 0) return;
    if (shields <= 0) return showBanner(t('runner.noShields'), t('runner.noBarrelsText'), 2.6);
    if (!raiseShield(run)) return;
    shields -= 1;
    setShields(shields);
    countUse('shield');
    renderPowers();
  }
  function usePower(id) {
    if (!run || shown || run.state !== 'play' || warp || cooldown[id] > 0 || !earned().some((p) => p.id === id)) return;
    if (id === 'simplify') {
      if (!simplifyGates(run)) return showBanner(t('runner.power.simplify.name'), t('runner.nothingToSimplify'), 1.6);
      playSound('rush-magic', { volume: 0.6 });
      for (const g of run.things) if (g.kind === 'gate' && !g.used) sparkle(sx(g.x), g.y, ['#ffe066', '#fff', '#b388ff']);
    } else if (id === 'slow') {
      slowLeft = SLOW_S;
      playSound('rush-slow', { volume: 0.6 });
    } else if (id === 'peek') {
      peekLeft = PEEK_S;
      playSound('rush-peek', { volume: 0.6 });
    } else if (id === 'double') {
      // Double damage: kept in the run, so the time warp takes it back with everything else.
      run.boost = DOUBLE_S;
      playSound('rush-double', { volume: 0.7 });
      rings.push({ x: sx(run.x), y: teamY(), life: 0.5, max: 0.5, colour: '#ffb347', size: 120 });
      burst(sx(run.x), teamY(), ['#ffd23f', '#ff8a4c', '#e74c3c', '#fff'], 30, 300, 4);
      shake = Math.max(shake, 6);
    } else if (id === 'warp') {
      // Back five seconds: the remembered moments are played backwards, quickly, then the race
      // carries on from the first of them.
      const now = clock;
      const from = snaps.findIndex((s) => now - s.at <= WARP_BACK_S + 0.05);
      if (from < 0) return;
      warp = { left: WARP_ANIM_S, frames: snaps.slice(from).reverse(), to: snaps[from] };
      playSound('rush-warp', { volume: 0.7 });
    }
    cooldown[id] = COOLDOWN_S;
    showCooldowns();
  }

  // ---- steering ----------------------------------------------------------------------------
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!run) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: run.target };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!run || !drag || drag.id !== e.pointerId) return;
    run.target = drag.from + ((e.clientX - drag.x) / roadW()) * 1.3; // (the rules keep half the squad on screen)
    // Up the screen hurries the team, for as long as the finger stays up there.
    const up = drag.y - e.clientY;
    if (up > SPRINT_DRAG) sprintDrag = true;
    else if (up < SPRINT_DRAG / 2) sprintDrag = false;
  });
  const endDrag = (e) => drag?.id === e.pointerId && ((drag = null), (sprintDrag = false));
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  const held = new Set();
  function keys(e, down) {
    const k = e.code;
    if (down && k === 'Escape') return shown === 'pause' ? resume() : shown === 'power' ? hideCard() : pause();

    if (down && (k === 'Enter' || k === 'Space') && shown) {
      e.preventDefault();
      return el('go').click();
    }
    if (down && !shown) {
      const binds = keyBinds();
      if (k === 'KeyB') return throwNow();
      if (k === 'KeyV') return shieldNow();
      if (k === 'KeyG') return throwGold();
      if (k === 'KeyF') return snowNow();
      if (k === 'KeyR') return escapeNow();
      const p = POWERS.find((x) => binds[x.bind] === k);
      if (p) return usePower(p.id);
    }
    if (k === 'KeyW' || k === 'ArrowUp') {
      e.preventDefault();
      sprintKey = down;
      return;
    }
    const dir = k === 'ArrowLeft' || k === 'KeyA' ? -1 : k === 'ArrowRight' || k === 'KeyD' ? 1 : 0;
    if (!dir) return;
    e.preventDefault();
    if (down) held.add(dir);
    else held.delete(dir);
    if (run) run.steer = (held.has(1) ? 1 : 0) - (held.has(-1) ? 1 : 0);
  }
  // A phone's back button pauses (and again, carries on): a step of history is kept for it while
  // the game is open. Leaving is from the pause card.
  if (!history.state?.mgRunner) history.pushState({ mgRunner: true }, '');
  const onPop = () => {
    if (window.__leaving) return; // (he pressed «رجوع إلى البرنامج»: let the page go: ../back-button.js)
    history.pushState({ mgRunner: true }, '');
    if (shown === 'pause') resume();
    else if (shown === 'power') hideCard();
    else pause();
  };
  window.addEventListener('popstate', onPop);
  // Switching away (another tab, another app) pauses too.
  const onHidden = () => document.visibilityState === 'hidden' && pause();
  document.addEventListener('visibilitychange', onHidden);
  const keyDown = (e) => keys(e, true);
  const keyUp = (e) => keys(e, false);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  // (a key let go in another window is never heard here: the squad kept sliding: 24 Dec)
  const onBlur = () => {
    held.clear();
    sprintKey = false;
    if (run) run.steer = 0;
  };
  window.addEventListener('blur', onBlur);

  // ---- effects -----------------------------------------------------------------------------
  function burst(x, y, colours, n = 14, speed = 220, size = 4, gravity = 0) {
    for (let i = 0; i < n && bits.length < BITS_MAX; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, max: 0.9, colour: colours[i % colours.length], r: size * (0.6 + Math.random() * 0.8), g: gravity, sq: Math.random() < 0.3 });
    }
  }
  const sparkle = (x, y, colours) => burst(x, y, colours, 12, 120, 3);
  const float = (text, x, y, colour, size = 26, life = 1.1) => floats.push({ text, x, y, life, max: life, colour, size });
  /** The game holds still an instant (a heavy blow lands). Small holds don't come one on another. */
  function freeze(s) {
    if (s < 0.06 && clock - hitStopAt < 0.14) return;
    hitStop = Math.max(hitStop, s);
    hitStopAt = clock;
  }
  const thingById = (id) => run?.things.find((th) => th.id === id);
  /** A monster's picture (first frame) and drawn size, from its kind and look. */
  const monsterSprite = (type, look) => ({ spr: type === 'blob' || !art.kinds[type] ? art.blob[(look || 0) % art.blob.length][0] : art.kinds[type][0], size: (monsterKind(type).size * MONSTER.w) / 58 });
  /**
   * A number popping off what was hit: hits on the same thing in quick succession add up in one number (so
   * a fast gun shows a growing number, not a cloud of small ones); a shot in the middle gets its own, bigger
   * and yellow.
   */
  function damageNumber(n) {
    if (!(n.dmg > 0)) return;
    if (!n.crit) {
      const open = nums.find((d) => d.id === n.id && !d.crit && clock - d.born < 0.35 && d.age < 0.16);
      if (open) {
        open.value += n.dmg;
        open.focus = Math.max(open.focus, n.focus || 0);
        open.age = Math.min(open.age, 0.06);
        return;
      }
    }
    if (nums.length > 40) nums.shift();
    const above = n.what === 'boss' ? 118 : n.what === 'barrel' ? 70 : 46;
    nums.push({ id: n.id, value: n.dmg, crit: n.crit, focus: n.focus || 0, x: sx(n.x) + (Math.random() - 0.5) * 18, y: n.ty - above + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 50, age: 0, born: clock, life: n.crit ? 0.75 : 0.6 });
  }
  /** A splat left on the road where a monster burst: a blot and a few drops around it. */
  function splat(x, y, colour, r = 16) {
    if (decals.length > 28) decals.shift();
    const drops = Array.from({ length: 7 }, () => ({ a: Math.random() * Math.PI * 2, d: r * (0.7 + Math.random() * 0.9), r: r * (0.14 + Math.random() * 0.2) }));
    decals.push({ x, y, colour, r, drops, life: 2.6, max: 2.6 });
  }
  const WHITES = new WeakMap();
  /** A picture as a plain white shape (for the flash when it's hit), made once and kept. */
  function whiteOf(spr) {
    let out = WHITES.get(spr);
    if (out) return out;
    out = document.createElement('canvas');
    out.width = spr.width;
    out.height = spr.height;
    const g = out.getContext('2d');
    g.drawImage(spr, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff';
    g.fillRect(0, 0, out.width, out.height);
    WHITES.set(spr, out);
    return out;
  }
  function showBanner(title, text = '', seconds = 2.2) {
    el('bannertitle').textContent = title;
    el('bannertext').textContent = text;
    el('bannertext').hidden = !text;
    const b = el('banner');
    b.hidden = false;
    b.classList.remove('is-in');
    void b.offsetWidth;
    b.classList.add('is-in');
    banner = { left: seconds };
  }
  // A boss's name: its own (the first eight characters by look; the animals by kind).
  const bossName = (b) => (!b ? '' : b.art === 'sprite' ? t(`runner.boss.${b.look % BOSS_LOOKS.length}`) : t(`runner.bossArt.${b.art || 'lizard'}`));
  const HINT_ARTS = ['jerboa', 'turtle', 'hedgehog', 'scorpion', 'crab', 'dragon', 'phoenix'];
  const lookOf = (type, look) => (type && type !== 'blob' ? KIND_LOOKS[type] : MONSTER_LOOKS[look] || MONSTER_LOOKS[0]);

  function news() {
    for (const n of run.news) {
      const x = sx(n.x ?? 0.5);
      if (n.kind === 'fire') {
        muzzle = 0.06;
        const fast = GUNS[n.gun].every < 0.15;
        // Musical: each volley is a note of the chord of the moment, on the next sixteenth (the gun's own voice),
        // over a softer crack of the gun itself; a fast gun plays a quick arpeggio, a slow one a few strong notes.
        const [voice, octave] = GUN_NOTES[GUNS[n.gun].base];
        playOnBeat(voice, { note: 'arp', octave, volume: fast ? 0.2 : 0.28, key: 'gun' });
        playOnBeat(GUN_SOUNDS[GUNS[n.gun].base], { volume: fast ? 0.08 : 0.13, key: 'gunDrum' });
      } else if (n.kind === 'hit') {
        // The thing squashes and its bar starts to drain (see drawMonster, hpBar); a number pops off it.
        const th = thingById(n.id);
        if (th) {
          th.pop = 1;
          th.hitAt = clock;
          if (n.crit && n.what === 'boss') th.weakHit = 0.14;
        }
        damageNumber(n);
        if (!n.quiet) {
          // Where the shot landed: a white spark and a few bits in the weapon's colour (more for a shot in the middle).
          const colour = TIER_COLOURS[GUNS[n.gun].tier] || WEAPON_GLOW[GUNS[n.gun].base] || '#fff';
          rings.push({ x: sx(n.x), y: n.y, life: 0.09, max: 0.09, colour: n.crit ? '#ffe14d' : '#ffffff', size: n.crit ? 20 : 11 });
          for (let i = 0; i < (n.crit ? 5 : 2) && bits.length < BITS_MAX; i++) {
            bits.push({ x: sx(n.x), y: n.y, vx: (Math.random() - 0.5) * 220, vy: 30 + Math.random() * 140, life: 0.22, max: 0.22, colour: n.crit ? (i % 2 ? '#fff' : '#ffe14d') : colour, r: n.crit ? 2.8 : 2.2 });
          }
          // (On the beat too: a soft tick for a hit, a high bell in the chord for a shot in the middle.)
          playOnBeat('rush-hit', { volume: 0.14, key: 'hit' });
          if (n.crit) playOnBeat('rush-n-bell', { note: 6, octave: 1, volume: 0.22, key: 'crit' });
        }
      } else if (n.kind === 'splash') {
        // A rocket's blast, a meteor's (bigger), or plasma's purple burst.
        const meteor = GUNS[n.gun]?.id === 'meteor';
        const rocket = meteor || GUNS[n.gun]?.id === 'rocket';
        rings.push({ x: sx(n.x), y: n.y, life: 0.3, max: 0.3, colour: rocket ? '#ffb347' : '#d68cff', size: meteor ? 95 : rocket ? 70 : 50 });
        burst(sx(n.x), n.y, rocket ? ['#ffd23f', '#ff8a4c', '#e74c3c', '#555'] : ['#e8b8ff', '#d68cff', '#fff'], meteor ? 18 : rocket ? 14 : 8, meteor ? 300 : rocket ? 240 : 150, rocket ? 5 : 3.5);
        if (rocket) {
          shake = Math.max(shake, 4);
          playSound('rush-boom', { volume: 0.28, rate: 1.4, vary: 0.1, gap: 90 });
        }
      } else if (n.kind === 'zap') {
        bolts.push({ x0: sx(n.x0), y0: n.y0, x1: sx(n.x1), y1: n.y1, life: 0.16 });
      } else if (n.kind === 'pop') {
        if (n.what === 'tnt') {
          // (Its blast is the "boom" news.)
        } else if (n.what === 'barrel') {
          burst(x, n.y, ['#c4813f', '#8a5a2b', '#5e3a17', '#4b4f58'], 20, 280, 5, 300);
          rings.push({ x, y: n.y, life: 0.4, max: 0.4, colour: '#ffe066', size: 70 });
          playSound('rush-crate', { volume: 0.6 });
          shake = Math.max(shake, 6);
          freeze(0.06);
        } else if (n.what === 'boss') {
          const look = BOSS_LOOKS[(n.look ?? 0) % BOSS_LOOKS.length];
          burst(x, n.y, [look.fill, look.light, '#ffd23f', '#fff'], 60, 420, 7);
          burst(x, n.y, ['#ff6b6b', '#ffd93d', '#6bcB77', '#4d96ff', '#c77dff'], 50, 520, 4, 260);
          rings.push({ x, y: n.y, life: 0.7, max: 0.7, colour: '#fff', size: 160 });
          shake = 18;
          flash = 0.5;
          freeze(0.2);
          playSound('rush-boom', { volume: 0.8 });
        } else {
          // A monster shot down: a white pop of its shape, its pieces flying (some falling), a splat on the
          // road, a shake; the bigger ones hold the game still a moment. In a streak, the sound climbs.
          const look = lookOf(n.type, n.look);
          const golem = n.type === 'golem';
          const { spr, size } = monsterSprite(n.type, n.look);
          pops.push({ spr, x, y: n.y, size, life: 0.2, max: 0.2 });
          const colours = golem ? ['#8d939b', '#5d636b', '#c9cfd6'] : [look.fill, look.light, look.dark];
          burst(x, n.y, colours, n.big ? 20 : 13, n.big ? 300 : 250, n.big ? 6 : 5, 520);
          burst(x, n.y, [look.light, '#ffffff'], n.big ? 12 : 8, 360, 2.6);
          rings.push({ x, y: n.y, life: 0.16, max: 0.16, colour: '#ffffff', size: 34 });
          rings.push({ x, y: n.y, life: 0.34, max: 0.34, colour: look.light, size: n.big ? 80 : 58 });
          splat(x, n.y + size * 0.28, golem ? '#6f757c' : look.dark, n.big ? 22 : 16);
          shake = Math.max(shake, n.big ? 8 : 3.5);
          freeze(n.big ? 0.075 : 0.035);
          const streak = Math.max(1, n.streak || 1);
          // A punchy splat, and a bell climbing the chord with each one in a streak.
          playOnBeat('rush-kill', { volume: n.big ? 0.62 : 0.48, rate: n.big ? 0.72 : 1, key: 'kill' });
          playOnBeat('rush-n-bell', { note: 4 + Math.min(7, streak - 1), volume: 0.3, key: 'killNote' });
          if (n.big) playSound('rush-boom', { volume: 0.3, rate: 1.35, gap: 90 });
          if (n.crit) sparkle(x, n.y, ['#ffe14d', '#fff', '#ffb020']);
          // Shot down one after another: "×2", "×3" ... (more points each).
          if (streak >= 2) float('×' + num(streak), x, n.y - size * 0.7, streak >= 5 ? '#ff9a3c' : '#ffe066', 18 + 2 * Math.min(6, streak), 0.8);
        }
      } else if (n.kind === 'prize') {
        const name = t(`runner.gun.${GUNS[n.gun].id}`) + (GUNS[n.gun].tier ? ` · ${t(`runner.rarity.${rarityOf(n.gun)}`)}` : '');
        float(t('runner.gotGun').replace('{name}', name), x, n.y - 20, RARITY_COLOUR[rarityOf(n.gun)][0], 24, 1.6);
        sparkle(sx(run.x), teamY(), ['#ffe066', '#fff', '#7ff0ff']);
        playSound('rush-power', { volume: 0.6 });
      } else if (n.kind === 'gate') {
        // Right or not, said plainly: the better gate earns a cheer, the other a buzz (whether the
        // sum added or took away).
        if (!(n.capped && n.change === 0)) float((n.change >= 0 ? '+' : '−') + num(Math.abs(n.change)), sx(run.x), teamY() - 80, n.good ? '#8dffa8' : '#ff8f8f', 34, 1.3);
        float(t(n.good ? 'runner.bestPick' : 'runner.betterOther'), W / 2, teamY() - 130, n.good ? '#8dffa8' : '#ffb3b3', 22, 1.6);
        if (n.good) cheer = 0.7;
        if (n.good) burst(sx(run.x), teamY(), ['#8dffa8', '#fff', '#4fc3f7', '#ffe066'], 26, 240, 3.5);
        else {
          hurtGlow = 0.5;
          shake = Math.max(shake, 5);
        }
        playSound('rush-whoosh', { volume: 0.25 });
        playSound(n.good ? 'rush-good' : 'rush-bad', { volume: 0.75 });
      } else if ((n.kind === 'hurt' || n.kind === 'bite') && !n.lost) {
        if (n.kind === 'hurt') burst(x, n.y, [lookOf(n.type, n.look).fill, '#fff'], 10, 180, 4);
      } else if (n.kind === 'hurt' || n.kind === 'bite') {
        // A monster landing on the team: what it took, said big (the bigger the bite, the bigger it shows).
        const share = n.share ?? n.lost / Math.max(1, run.people + n.lost);
        // (Some of the team fall away, spinning and fading.)
        const rk = rankOf(run.people + n.lost, lookUp(run));
        for (let i = 0; i < Math.min(3, n.lost) && fallen.length < 12; i++) fallen.push({ rank: rk.base, tier: rk.tier, x: sx(run.x) + (Math.random() - 0.5) * 60, y: teamY() - 10, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 60, rot: 0, vr: (Math.random() - 0.5) * 8, life: 0.9, max: 0.9 });
        const heavy = Math.min(1, share / 0.15);
        float('−' + num(n.lost), sx(run.x) + (Math.random() - 0.5) * 30, teamY() - 70, '#ff6b6b', 28 + 14 * heavy, 1.2);
        if (n.kind === 'hurt') {
          burst(x, n.y, [lookOf(n.type, n.look).fill, '#fff', '#ff6b6b'], 14, 220, 4.5);
          rings.push({ x: sx(run.x), y: teamY() - 10, life: 0.3, max: 0.3, colour: '#ff4d4d', size: 50 + 40 * heavy });
        }
        hurtGlow = 0.45 + 0.3 * heavy;
        shake = Math.max(shake, (n.kind === 'bite' ? 9 : 6) + 6 * heavy);
        if (heavy > 0.5) freeze(0.05);
        playSound('rush-bite', { volume: 0.5 + 0.2 * heavy, rate: n.kind === 'bite' ? 0.7 : 0.85, gap: 60 });
        if (n.kind === 'bite') playOnBeat('rush-n-bass', { note: 'root', octave: -1, volume: 0.5, key: 'punch' });
        if (n.mine) {
          burst(sx(n.x), teamY() - 10, ['#fff3b0', '#ff8a1f', '#3d3840'], 24, 320, 5);
          playSound('rush-boom', { volume: 0.5, rate: 1.4, gap: 60 });
        }
      } else if (n.kind === 'boss') {
        if (n.special) showBanner(t('runner.bossSpecialTitle'), t('runner.bossSpecialText'), 3);
        else showBanner(t('runner.bossComing'), bossName(run.boss), 2);
        playSound('rush-roar', { volume: 0.55 });
      } else if (n.kind === 'roar') {
        playSound('rush-roar', { volume: 0.45, rate: 1.15 });
        // The first time a boss of each kind stands: how to beat it.
        const bo = run.boss;
        const hintKey = bo && (HINT_ARTS.includes(bo.art) ? bo.art : bo.type === 'orbit' ? 'orbit' : null);
        if (bo?.armour > 0 && !taught.has('armour')) {
          taught.add('armour');
          taught.add('weak');
          showBanner(t('runner.armourTitle'), t('runner.armourText'), 3.2);
        } else if (hintKey && !taught.has(hintKey)) {
          taught.add(hintKey);
          taught.add('weak');
          showBanner(bossName(bo), t(`runner.bossHint.${hintKey}`), 3);
        }
        // The first boss to stand: its weak spot, said once.
        if (!taught.has('weak')) {
          taught.add('weak');
          showBanner(t('runner.weakTitle'), t('runner.weakText'), 2.6);
        }
      } else if (n.kind === 'wind') {
        // A monster crouching to pounce: a short warning (and, the first time, what it means).
        playOnBeat('rush-n-blip', { note: 2, octave: 1, volume: 0.22, key: 'warn' });
        if (!taught.has('pounce') && run.wave <= 3) {
          taught.add('pounce');
          showBanner(t('runner.pounceTitle'), t('runner.pounceText'), 2.6);
        }
      } else if (n.kind === 'boom') {
        // An exploding barrel: a fireball as wide as its reach, smoke, a scorch on the road, a big shake.
        rings.push({ x, y: n.y, life: 0.12, max: 0.12, colour: '#ffffff', size: 40 });
        rings.push({ x, y: n.y, life: 0.45, max: 0.45, colour: n.gold ? '#ffd23f' : '#ff8a1f', size: TNT_R * (n.gold ? GOLD_X : 1) });
        if (n.gold) burst(x, n.y, ['#fff6b0', '#ffd23f', '#ffb020'], 30, 520, 5);
        burst(x, n.y, ['#fff3b0', '#ffd23f', '#ff8a1f', '#e8402f'], 34, 420, 6);
        burst(x, n.y, ['#5b5560', '#3d3840', '#8a8490'], 14, 160, 8, -60);
        burst(x, n.y, ['#c0392b', '#7a1f14'], 10, 300, 4, 520);
        splat(x, n.y + 10, '#2b2420', 26);
        shake = Math.max(shake, 11);
        flash = Math.max(flash, 0.12);
        freeze(0.08);
        playSound('rush-boom', { volume: 0.7, gap: 60 });
        playOnBeat('rush-n-bass', { note: 'root', octave: -1, volume: 0.45, key: 'boom' });
      } else if (n.kind === 'throw') {
        playSound('rush-whoosh', { volume: 0.4, rate: 1.3 });
      } else if (n.kind === 'reward') {
        // A boss beaten: one more barrel to throw.
        barrels = Math.min(BARRELS_MAX, barrels + n.barrels);
        setBarrels(barrels);
        renderPowers();
        float(t('runner.gotBarrel'), sx(run.x), teamY() - 150, '#ffb347', 24, 1.8);
      } else if (n.kind === 'overflow') {
        // The team is full: the rest of the gate fills the power instead.
        float(t('runner.overflow'), sx(run.x), teamY() - 115, '#ffd23f', 22, 1.4);
        sparkle(sx(run.x), teamY(), ['#ffd23f', '#fff', '#ffb020']);
      } else if (n.kind === 'powerUp') {
        showBanner(t('runner.powerUp'), t('runner.powerLevel').replace('{n}', num(n.power)), 2.2);
        rings.push({ x: sx(run.x), y: teamY(), life: 0.6, max: 0.6, colour: '#ffd23f', size: 140 });
        burst(sx(run.x), teamY(), ['#ffd23f', '#fff', '#ff8a1f'], 30, 320, 4);
        playSound('rush-power', { volume: 0.6 });
      } else if (n.kind === 'bossAim') {
        float('!', x, n.y - 120, '#c77dff', 40, 0.5);
      } else if (n.kind === 'orb') {
        if (n.fire && run.boss) run.boss.fireT = 0.55; // (the dragon's breath: flames from its mouth)
        playOnBeat('rush-n-wobble', { note: 2, octave: -1, volume: 0.3, key: 'orb' });
      } else if (n.kind === 'reborn') {
        // The phoenix rises again from its ashes.
        showBanner(t('runner.rebornTitle'), t('runner.rebornText'), 2.4);
        rings.push({ x: sx(n.x), y: n.y - 40, life: 0.8, max: 0.8, colour: '#ffb020', size: 220 });
        burst(sx(n.x), n.y - 40, ['#ffe066', '#ff7a1a', '#e0301e', '#fff'], 48, 420, 5);
        if (run.boss) run.boss.risen = 1.2;
        playSound('rush-power', { volume: 0.55, rate: 0.8 });
      } else if (n.kind === 'bossStage') {
        // The end of a stage: the boss breaks off, guarded, and shows its new attack (the last stage: fiercer).
        if (n.fierce) showBanner(t('runner.fierceTitle'), t('runner.fierceText').replace('{attack}', t(`runner.attack.${n.attack}`)), 3.4);
        else showBanner(t('runner.attackTitle').replace('{attack}', t(`runner.attack.${n.attack}`)), t(`runner.attackHint.${n.attack}`), 3.2);
        float(t('runner.stageShort').replace('{n}', num(n.stage + 1)).replace('{of}', num(n.of)), sx(n.x), n.y - 150, '#ffb3a7', 30, 1.2);
        rings.push({ x: sx(n.x), y: n.y - 30, life: 0.6, max: 0.6, colour: '#ff6b6b', size: 200 });
        shake = Math.max(shake, 12);
        freeze(0.15);
        playSound('rush-roar', { volume: 0.5, rate: 0.9 });
      } else if (n.kind === 'attack') {
        playOnBeat('rush-warn', { volume: 0.35, key: 'attack' });
      } else if (n.kind === 'hazard') {
        // A stage attack lands: dust, rocks or sparks where it struck.
        const by = teamY() - 10;
        const at = n.attack === 'meteors' ? n.spots.map((s) => sx(s)) : n.attack === 'quake' ? n.lanes.map((l) => roadX() + roadW() * (l + 0.5) / 4) : [sx(n.x)];
        for (const x2 of at) burst(x2, by, n.attack === 'quake' ? ['#a07a4a', '#6a4a2a', '#ff7a3a'] : n.attack === 'meteors' ? ['#7a6a5a', '#ff9a3a', '#ffd23f'] : ['#d0d4dc', '#ff5a5a', '#fff'], 18, 260, 4);
        shake = Math.max(shake, n.hit ? 10 : 5);
        playSound('rush-boom', { volume: 0.4, rate: n.attack === 'quake' ? 0.7 : 1.1, gap: 80 });
      } else if (n.kind === 'guardDown') {
        rings.push({ x: sx(n.x), y: n.y - 30, life: 0.45, max: 0.45, colour: '#fff', size: 160 });
      } else if (n.kind === 'ping') {
        // A shot off a shell or a shield: a little spark, a tick.
        if (bits.length < BITS_MAX) bits.push({ x: sx(n.x), y: n.y, vx: (Math.random() - 0.5) * 200, vy: 60 + Math.random() * 80, life: 0.18, max: 0.18, colour: '#e8f4ff', r: 2.4 });
        playOnBeat('rush-hit', { volume: 0.12, rate: 1.8, key: 'ping' });
      } else if (n.kind === 'shellOpen') {
        float('!', x, n.y - 40, '#ffe14d', 34, 0.6);
        playOnBeat('rush-n-blip', { note: 4, volume: 0.25, key: 'shell' });
      } else if (n.kind === 'freeze') {
        // A snowball lands: an icy burst and ring.
        burst(x, n.y, ['#ffffff', '#cdefff', '#7fdcff'], 30, 300, 4);
        rings.push({ x, y: n.y, life: 0.5, max: 0.5, colour: '#bfeeff', size: 130 });
        playOnBeat('rush-n-bell', { note: 7, volume: 0.3, key: 'freeze' });
      } else if (n.kind === 'midWon') {
        burst(x, n.y, ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff'], 40, 380, 5, 200);
        shake = Math.max(shake, 12);
        freeze(0.15);
        playSound('rush-boom', { volume: 0.6 });
      } else if (n.kind === 'daze') {
        // A barrel boss is dazed: escape now, or fight on for its golden barrel.
        showBanner(t('runner.dazeTitle'), t('runner.dazeText'), 3.2);
        playOnBeat('rush-n-bell', { note: 4, volume: 0.3, key: 'daze' });
      } else if (n.kind === 'escaped') {
        if (n.special) countStat('rushEscapes'); // (the badge counts a barrel boss's choice)
        float(t('runner.escaped'), W / 2, teamY() - 140, '#8dffa8', 30, 1.6);
        burst(x, n.y, ['#d9c7a0', '#bfa77a', '#fff'], 30, 260, 6);
        playSound('rush-whoosh', { volume: 0.5 });
      } else if (n.kind === 'goldBarrel') {
        countStat('rushBraveWins');
        gold = Math.min(GOLD_MAX, gold + 1);
        setGold(gold);
        renderPowers();
        showBanner(t('runner.gotGoldTitle'), t('runner.goldText'), 2.6);
        burst(x, n.y, ['#ffd23f', '#fff', '#ffb020'], 40, 380, 5);
      } else if (n.kind === 'summon') {
        rings.push({ x, y: n.y + 20, life: 0.4, max: 0.4, colour: '#c77dff', size: 90 });
        playOnBeat('rush-n-wobble', { note: 0, volume: 0.3, key: 'summon' });
      } else if (n.kind === 'shield') {
        rings.push({ x: sx(run.x), y: teamY() - 20, life: 0.5, max: 0.5, colour: '#7fdcff', size: 110 });
        playSound('rush-power', { volume: 0.5, rate: 1.3 });
      } else if (n.kind === 'blocked') {
        // The shield took the blow.
        float(t('runner.blocked'), sx(run.x) + (Math.random() - 0.5) * 40, teamY() - 95, '#7fdcff', 22, 0.8);
        sparkle(sx(run.x), teamY() - 30, ['#7fdcff', '#fff', '#4fc3f7']);
        playOnBeat('rush-n-bell', { note: 5, volume: 0.25, key: 'blocked' });
      } else if (n.kind === 'trio') {
        showBanner(t('runner.trioTitle'), t('runner.trioText'), 2.4);
      } else if (n.kind === 'rush') {
        showBanner(t('runner.rushTitle'), t('runner.rushText'), 2.2);
        playSound('rush-whoosh', { volume: 0.5, rate: 0.8 });
      } else if (n.kind === 'swarm') {
        showBanner(t('runner.swarmTitle'), t(barrels > 0 ? 'runner.swarmText' : 'runner.swarmTextNone'), 2.4);
      } else if (n.kind === 'promoted') {
        // The team climbs the ladder of pictures (past the last, a new piece of armour): a moment to see it.
        if (n.kit > 0) showBanner(t('runner.kitTitle'), t('runner.kitText').replace('{piece}', t(`runner.kit.${n.kit}`)), 2.6);
        else showBanner(t('runner.promoted'), t('runner.promotedText').replace('{unit}', t(`runner.unit.${n.rank}`)), 2.6);
        rings.push({ x: sx(run.x), y: teamY() - 20, life: 0.7, max: 0.7, colour: '#ffe14d', size: 160 });
        burst(sx(run.x), teamY() - 20, ['#ffe14d', '#fff', '#4fc3f7'], 36, 360, 4);
        playOnBeat('rush-n-bell', { note: 8, volume: 0.35, key: 'promoted' });
      } else if (n.kind === 'armourBroken') {
        // The armour smashed: steel shards everywhere, a clang.
        burst(x, n.y - 20, ['#e6eef8', '#8a9bb8', '#4a5a78', '#ffffff'], 36, 420, 5, 400);
        rings.push({ x, y: n.y - 20, life: 0.4, max: 0.4, colour: '#cfe0ff', size: 120 });
        float(t('runner.armourBroken'), x, n.y - 140, '#cfe0ff', 30, 1.4);
        shake = Math.max(shake, 10);
        freeze(0.12);
        playSound('rush-crate', { volume: 0.7, rate: 1.4 });
      } else if (n.kind === 'strikeWarn') {
        playOnBeat('rush-n-blip', { note: 2, octave: 1, volume: 0.25, key: 'strikeWarn' });
        if (!taught.has('strike')) {
          taught.add('strike');
          showBanner(t('runner.strikeTitle'), t('runner.strikeText'), 3);
        }
      } else if (n.kind === 'strike') {
        // The blow lands, each animal its own way: the jerboa stomps, the lizard whips its tail, the turtle slams its
        // shell, the hedgehog bursts its spikes.
        const bx = sx(n.x);
        const by = teamY() - 10;
        if (run.boss) run.boss.slam = 1;
        if (n.type === 'tail') {
          burst(bx, by, ['#d9b98a', '#b08a5a', '#fff'], 26, 300, 6, 300);
          rings.push({ x: bx, y: by, life: 0.45, max: 0.45, colour: '#e8c89a', size: 110 });
        } else if (n.type === 'shell') {
          rings.push({ x: bx, y: by, life: 0.5, max: 0.5, colour: '#ff8a1f', size: 130 });
          rings.push({ x: bx, y: by, life: 0.3, max: 0.3, colour: '#fff', size: 70 });
          burst(bx, by, ['#ffb347', '#ffd23f', '#fff'], 18, 340, 4);
        } else if (n.type === 'orbit') {
          for (let i = 0; i < 18 && bits.length < BITS_MAX; i++) {
            const a = (i / 18) * Math.PI * 2;
            bits.push({ x: bx, y: by, vx: Math.cos(a) * 380, vy: Math.sin(a) * 230, life: 0.45, max: 0.45, colour: i % 2 ? '#4a3527' : '#ffd27a', r: 3.5, sq: true });
          }
          rings.push({ x: bx, y: by, life: 0.35, max: 0.35, colour: '#ffd27a', size: 100 });
        } else {
          for (let i = 0; i < 3; i++) rings.push({ x: bx + (i - 1) * 30, y: by - i * 6, life: 0.25 + i * 0.05, max: 0.3 + i * 0.05, colour: '#fff3a0', size: 60 + i * 25 });
          burst(bx, by, ['#b9a24a', '#fff3a0'], 16, 320, 4);
        }
        shake = Math.max(shake, n.hit ? 12 : 6);
        playSound('rush-boom', { volume: n.hit ? 0.6 : 0.35, rate: n.type === 'tail' ? 1.2 : 0.9, gap: 60 });
      } else if (n.kind === 'perfect') {
        // A perfect dodge: slow motion, gold, the boss stunned (stars) and double hits for a moment.
        freeze(0.35);
        flash = Math.max(flash, 0.25);
        float(t('runner.perfect'), W / 2, teamY() - 160, '#ffe14d', 34, 1.4);
        showBanner(t('runner.perfect'), t('runner.perfectText'), 2.2);
        burst(sx(run.x), teamY(), ['#ffe14d', '#fff', '#ffb020'], 30, 360, 4);
        playOnBeat('rush-n-bell', { note: 8, volume: 0.4, key: 'perfect' });
      } else if (n.kind === 'dodged') {
        float(t('runner.dodged'), sx(run.x), teamY() - 110, '#8dffa8', 24, 0.9);
      } else if (n.kind === 'dash') {
        burst(sx(n.x), teamY() + 10, ['#d9c7a0', '#fff'], 12, 220, 4);
        for (let i = 1; i <= 3; i++) rings.push({ x: sx(n.x) - n.dir * i * 14, y: teamY(), life: 0.12 * i, max: 0.12 * i, colour: 'rgba(255,255,255,0.8)', size: 24 });
        playSound('rush-whoosh', { volume: 0.45, rate: 1.7, gap: 80 });
      } else if (n.kind === 'teleport') {
        // A later boss vanishes in a puff and is somewhere else.
        for (const px of [n.x0, n.x1]) {
          burst(sx(px), n.y - 30, ['#c77dff', '#fff', '#6a1fd0'], 24, 300, 4);
          rings.push({ x: sx(px), y: n.y - 30, life: 0.35, max: 0.35, colour: '#d68cff', size: 90 });
        }
        playOnBeat('rush-n-zap', { note: 3, volume: 0.35, key: 'teleport' });
      } else if (n.kind === 'bossWind') {
        // The boss rears up to punch: a warning on the beat.
        float('!', x, n.y - 120, '#ff4d4d', 40, 0.5);
        playOnBeat('rush-n-bass', { note: 2, volume: 0.32, key: 'bossWind' });
      } else if (n.kind === 'charge') {
        burst(x, n.y + 18, ['#d9c7a0', '#bfa77a', '#fff'], 7, 130, 3);
        playSound('rush-whoosh', { volume: 0.12, rate: 1.6, gap: 120 });
      }
      else if (n.kind === 'bonus') {
        // A tenth more for beating the boss.
        float(t('runner.bossBonus').replace('{n}', num(n.n)), sx(run.x), teamY() - 100, '#8dffa8', 30, 2);
        sparkle(sx(run.x), teamY(), ['#8dffa8', '#fff', '#ffe066']);
      } else if (n.kind === 'wave') {
        playSound('rush-wave', { volume: 0.6 });
        burst(W / 2, H * 0.35, ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#c77dff'], 40, 380, 4, 200);
      } else if (n.kind === 'waveStart') {
        // A checkpoint: carrying on later starts here.
        save = { ...save, wave: n.wave, people: n.people, gun: n.gun, score: n.score, power: run.power || 0, stars: run.stars || 0, maxWave: Math.max(save.maxWave || 1, n.wave), best: Math.max(save.best || 1, n.wave), bestScore: Math.max(save.bestScore || 0, n.score) };
        setSave(save);
        if (bank <= 0 && !isUnlimited() && n.wave > 1) {
          card('cup');
          continue;
        }
        const power = POWERS.find((p) => p.wave === n.wave);
        const fresh = MONSTERS.find((m) => m.from === n.wave);
        if (power) {
          // A new ability: the game waits while a card shows it off (once a run each).
          renderPowers();
          playSound('rush-power', { volume: 0.6 });
          if (!demosShown.has(power.id)) {
            demosShown.add(power.id);
            card('power', power.id);
          } else showBanner(t('runner.newPower').replace('{name}', t(`runner.power.${power.id}.name`)), t(`runner.power.${power.id}.text`), 3.2);
        } else if (fresh) showBanner(t('runner.waveN').replace('{n}', num(n.wave)), t('runner.newMonster').replace('{name}', t(`runner.monster.${fresh.id}`)), 2.6);
        else showBanner(t('runner.waveN').replace('{n}', num(n.wave)), t('runner.waveCleared'), 2);
      } else if (n.kind === 'lost') {
        // (Fell to a golden-barrel boss after choosing to stay past its daze: counted for the program's badge.)
        if (run.boss?.special && run.boss.dazedOnce) countStat('rushBraveFalls');
        playSound('rush-lose', { volume: 0.6 });
        newRecord = run.score > (save.bestScore || 0);
        save = { ...save, best: Math.max(save.best || 1, run.wave), bestScore: Math.max(save.bestScore || 0, run.score) };
        setSave(save);
        // MATHS HOOK (school-apps): the place where a maths question can be asked (js/hooks.js askQuestion).
        // Today it answers null and the lost card shows as before; later its answer can give a reward here.
        Promise.resolve(askQuestion({ reason: 'lost', wave: run.wave, score: run.score })).then(() => {
          setTimeout(() => run?.state === 'lost' && card('lost'), 1100);
        });
      }
    }
    run.news.length = 0;
  }

  // ---- drawing -----------------------------------------------------------------------------
  function box(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) return ctx.roundRect(x, y, w, h, r);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Bold, outlined writing. */
  function label(text, x, y, size, colour = '#fff', outline = 'rgba(30, 22, 40, 0.85)', dir = 'ltr') {
    ctx.direction = dir;
    ctx.font = `800 ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, size * 0.2);
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
  }

  /** A little rounded tag with a number, e.g. a monster's health. */
  function tag(text, x, y, size, back) {
    ctx.direction = HAS_LETTERS.test(text) ? 'rtl' : 'ltr';
    ctx.font = `800 ${size}px ${font}`;
    const w = Math.max(size * 1.6, ctx.measureText(text).width + size * 0.9);
    ctx.fillStyle = back;
    box(x - w / 2, y - size * 0.72, w, size * 1.44, size * 0.72);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + size * 0.04);
  }

  function drawGround() {
    const rx = roadX();
    const rw = roadW();
    const off = scroll % 64;
    ctx.save();
    ctx.translate(0, off);
    ctx.fillStyle = patterns.grass;
    ctx.fillRect(0, -64, W, H + 128);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = (scroll % 160) - 160; y < H; y += 160) ctx.fillRect(0, y, W, 80);
    const sideW = rx - 10;
    if (sideW > 26) {
      const first = Math.floor(-scroll / DECOR_STEP) - 1;
      for (let i = first; i < first + H / DECOR_STEP + 3; i++) {
        for (const side of [0, 1]) {
          const h = hash(i * 2 + side);
          if (h < 0.35) continue;
          const kind = h < 0.55 ? 2 : h < 0.75 ? 1 : h < 0.92 ? 0 : 3;
          const s = kind === 0 ? 1.25 : 1;
          const span = Math.max(0, sideW - DECOR.w * s * 0.5);
          const x = side ? rx + rw + 10 + DECOR.w * s * 0.35 + hash(i * 7 + side) * span : rx - 10 - DECOR.w * s * 0.35 - hash(i * 7 + side) * span;
          ctx.drawImage(art.decor[kind], x - (DECOR.w * s) / 2, i * DECOR_STEP + scroll - (DECOR.h * s) / 2, DECOR.w * s, DECOR.h * s);
        }
      }
    }
    ctx.fillStyle = 'rgba(60, 40, 10, 0.22)';
    ctx.fillRect(rx - 12, 0, rw + 24, H);
    ctx.save();
    ctx.translate(0, off);
    ctx.fillStyle = patterns.road;
    ctx.fillRect(rx, -64, rw, H + 128);
    ctx.restore();
    const edge = ctx.createLinearGradient(rx, 0, rx + rw, 0);
    edge.addColorStop(0, 'rgba(120, 80, 30, 0.22)');
    edge.addColorStop(0.08, 'rgba(120, 80, 30, 0)');
    edge.addColorStop(0.92, 'rgba(120, 80, 30, 0)');
    edge.addColorStop(1, 'rgba(120, 80, 30, 0.22)');
    ctx.fillStyle = edge;
    ctx.fillRect(rx, 0, rw, H);
    for (let y = (scroll % 48) - 48; y < H; y += 48) {
      for (const x0 of [rx - 10, rx + rw]) {
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(x0, y, 10, 24);
        ctx.fillStyle = '#fbf3e6';
        ctx.fillRect(x0, y + 24, 10, 24);
      }
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let y = (scroll % 90) - 90; y < H; y += 90) {
      box(rx + rw / 2 - 3.5, y, 7, 44, 3.5);
      ctx.fill();
    }
  }

  // Gates all look alike: what they do is in the sum, not the colour.
  function drawGates(row) {
    const rw = roadW();
    const rx = roadX();
    const y = row[0].y;
    const picked = row.some((g) => g.picked);
    const fade = picked ? Math.max(0, 1 - (y - teamY()) / 240) : 1;
    const hh = 34;
    ctx.globalAlpha = fade;
    for (const g of row) {
      const hw = halfWidth(g, rw);
      const x = sx(g.x);
      const glass = ctx.createLinearGradient(0, y - hh, 0, y + hh);
      // (A gift row: both gates good, golden and glowing: a reward, not a choice.)
      glass.addColorStop(0, g.gift ? 'rgba(255, 220, 90, 0.9)' : 'rgba(120, 190, 255, 0.78)');
      glass.addColorStop(1, g.gift ? 'rgba(230, 150, 20, 0.9)' : 'rgba(70, 120, 220, 0.78)');
      if (g.gift && !picked) {
        ctx.save();
        ctx.shadowColor = '#ffd23f';
        ctx.shadowBlur = 24 + 10 * Math.sin(clock * 6);
        ctx.fillStyle = 'rgba(255, 210, 60, 0.35)';
        box(x - hw - 4, y - hh - 4, hw * 2 + 8, hh * 2 + 8, 14);
        ctx.fill();
        ctx.restore();
        label(t('runner.gift'), x, y - hh - 16, 20, '#fff3b0', 'rgba(120, 70, 0, 0.85)');
      }
      // After the team goes through: green for the better gate, red for the worse.
      ctx.fillStyle = g.verdict === 'best' || g.better ? 'rgba(80, 210, 120, 0.85)' : g.verdict === 'worse' ? 'rgba(235, 80, 80, 0.85)' : glass;
      box(x - hw, y - hh, hw * 2, hh * 2, 12);
      ctx.fill();
      ctx.save();
      box(x - hw, y - hh, hw * 2, hh * 2, 12);
      ctx.clip();
      const shineX = x - hw + (((clock * 150 + g.side * 90) % (hw * 2 + 140)) - 70);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(shineX, y - hh);
      ctx.lineTo(shineX + 26, y - hh);
      ctx.lineTo(shineX - 8, y + hh);
      ctx.lineTo(shineX - 34, y + hh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 3;
      box(x - hw, y - hh, hw * 2, hh * 2, 12);
      ctx.stroke();
      // A question row: the gate shows an answer (the question is over the row); otherwise its sum.
      if (g.answer != null) label(num(g.answer), x, y + 1, 34, '#fff', '#1d2a5a');
      else drawSum(ctx, g.lead, g.expr, x, y + 1, hw * 2 - 18, ar(), { size: 26, fill: '#fff', stroke: '#1d2a5a', font });
      // Peek: what this gate would make of the team.
      if (peekLeft > 0 && !g.used) {
        const after = applyGate(run.people, g);
        const text = (ar() ? '← ' : '→ ') + num(after);
        tag(text, x, y + hh + 14, 14, 'rgba(160, 110, 10, 0.95)');
      }
      // Taken the worse way: the better gate shows what it would have made of the team.
      if (g.better) tag((ar() ? '← ' : '→ ') + num(g.wouldBe), x, y + hh + 14, 15, 'rgba(30, 140, 70, 0.95)');
    }
    // The question over a question row: a quick sum to work out, one of the gates holds its answer.
    const quiz = row[0].quiz;
    if (quiz) {
      const text = `${num(quiz.a)} ${quiz.op} ${num(quiz.b)} = ؟`;
      ctx.direction = ar() ? 'rtl' : 'ltr';
      ctx.font = `800 26px ${font}`;
      const qw = ctx.measureText(text).width + 34;
      ctx.fillStyle = 'rgba(247, 230, 194, 0.96)';
      box(rx + rw / 2 - qw / 2, y - hh - 58, qw, 42, 14);
      ctx.fill();
      ctx.strokeStyle = '#6b3f1f';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#3b2412';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, rx + rw / 2, y - hh - 36);
    }
    for (const px of [rx - 4, rx + rw / 2, rx + rw + 4]) {
      const post = ctx.createLinearGradient(px - 7, 0, px + 7, 0);
      post.addColorStop(0, '#b08a3a');
      post.addColorStop(0.5, '#ffe9a8');
      post.addColorStop(1, '#8a6a2a');
      ctx.fillStyle = post;
      box(px - 7, y - hh - 10, 14, hh * 2 + 20, 6);
      ctx.fill();
      ctx.fillStyle = '#6b4f1c';
      box(px - 9, y - hh - 14, 18, 9, 4);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** A picture, flashing white when hit (`flash`: the seconds of flash left, from 0.1 down). */
  function lit(spr, x, y, w, h, flash) {
    ctx.drawImage(spr, x, y, w, h);
    if (flash > 0) {
      ctx.globalAlpha = Math.min(0.9, Math.pow(flash / 0.1, 0.7) * 0.9);
      ctx.drawImage(whiteOf(spr), x, y, w, h);
      ctx.globalAlpha = 1;
    }
  }

  /**
   * Health, as a pill with the number on it: full, it's the plain coloured pill it always was; hit, the
   * colour drains from it (from the side the language reads from), a pale part trailing a moment behind,
   * so every hit shows.
   */
  function hpBar(th, x, y, size, colour, dt) {
    const frac = Math.max(0, Math.min(1, th.hp / th.max));
    if (th.ghost == null || th.ghost < frac) th.ghost = frac;
    if (clock - (th.hitAt ?? -9) > 0.22) th.ghost = Math.max(frac, th.ghost - dt * 1.6);
    const text = num(Math.ceil(Math.max(0, th.hp)));
    ctx.direction = HAS_LETTERS.test(text) ? 'rtl' : 'ltr';
    ctx.font = `800 ${size}px ${font}`;
    const w = Math.max(size * 2.8, ctx.measureText(text).width + size * 1.1);
    const h = size * 1.44;
    const left = x - w / 2;
    const top = y - h * 0.5;
    const from = (k) => (ar() ? left + w * (1 - k) : left); // (Arabic: full on the right, draining to the right)
    ctx.save();
    box(left, top, w, h, h / 2);
    ctx.fillStyle = 'rgba(40, 18, 24, 0.82)';
    ctx.fill();
    ctx.clip();
    if (th.ghost > frac) {
      ctx.fillStyle = 'rgba(255, 240, 190, 0.95)';
      ctx.fillRect(from(th.ghost), top, w * th.ghost, h);
    }
    ctx.fillStyle = colour;
    ctx.fillRect(from(frac), top, w * frac, h);
    ctx.restore();
    // (Under fire that keeps hitting it, the rim glows warmer: the hits are growing stronger.)
    const heat = th.focusFrom != null && clock - (th.hitAt ?? -9) < 0.3 ? Math.min(1, ((run?.time || 0) - th.focusFrom) / 1.2) : 0;
    ctx.strokeStyle = heat > 0.4 ? `rgba(255, ${Math.round(230 - 90 * heat)}, 60, 0.95)` : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = heat > 0.4 ? 2.2 : 1.5;
    box(left, top, w, h, h / 2);
    ctx.stroke();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(40, 10, 16, 0.55)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(text, x, y + size * 0.04);
    ctx.fillStyle = '#fff';
    ctx.fillText(text, x, y + size * 0.04);
  }

  // A barrel is an event: big (twice its picture's size), a beam of light out of it, and the
  // weapon inside floating over it, as big as the barrel, turning like a model.
  const BARREL_SCALE = 2;
  function drawBarrel(b, dt) {
    const x = sx(b.x);
    const wob = b.flash > 0 ? Math.sin(clock * 90) * 3 : 0;
    const gun = Math.min(GUNS.length - 1, run.gun + 1);
    const rarity = rarityOf(gun);
    const [light, deep] = RARITY_COLOUR[rarity];
    const bw = BARREL.w * BARREL_SCALE;
    const bh = BARREL.h * BARREL_SCALE;
    const top = b.y - bh / 2;
    const beam = ctx.createLinearGradient(0, top - 130, 0, top + 20);
    beam.addColorStop(0, `${light}00`);
    beam.addColorStop(1, `${light}90`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 32, top + 18);
    ctx.lineTo(x + 32, top + 18);
    ctx.lineTo(x + 62, top - 130);
    ctx.lineTo(x - 62, top - 130);
    ctx.closePath();
    ctx.fill();
    lit(art.barrel, x - bw / 2 + wob, top, bw, bh, b.flash * 0.6);
    const cy = top - 46 + Math.sin(clock * 3) * 4;
    const glow = ctx.createRadialGradient(x, cy, 6, x, cy, 74);
    glow.addColorStop(0, `${light}bb`);
    glow.addColorStop(0.6, `${light}33`);
    glow.addColorStop(1, `${light}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(x - 76, cy - 76, 152, 152);
    const angle = clock * 2.2;
    const turn = Math.cos(angle);
    const side = Math.sin(angle);
    const w = bw;
    const h = (bw * SHOWCASE.h) / SHOWCASE.w;
    const kind = art.showcase[GUNS[gun].base];
    const colour = TIER_COLOURS[GUNS[gun].tier];
    const look = { lit: tint(kind.lit, colour), dark: tint(kind.dark, colour) };
    const face = turn >= 0 ? look.lit : look.dark;
    for (let k = 5; k >= 0; k--) {
      ctx.save();
      ctx.translate(x + side * k * 1.4, cy);
      ctx.scale(Math.max(0.04, Math.abs(turn)) * (turn < 0 ? -1 : 1), 1);
      ctx.drawImage(k ? look.dark : face, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const a = clock * 2 + (i * Math.PI) / 3;
      ctx.fillStyle = i % 2 ? '#ffffff' : light;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 58, cy + Math.sin(a) * 20, 2.2 + Math.sin(clock * 6 + i) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const text = `${t(`runner.rarity.${rarity}`)} · ${t(`runner.gun.${GUNS[gun].id}`)}`;
    ctx.direction = ar() ? 'rtl' : 'ltr';
    ctx.font = `800 15px ${font}`;
    const tw = ctx.measureText(text).width + 22;
    ctx.fillStyle = deep;
    box(x - tw / 2, cy - h / 2 - 34, tw, 26, 13);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, cy - h / 2 - 20.5);
    hpBar(b, x, b.y + 16, 17, 'rgba(150, 90, 35, 0.98)', dt);
  }

  /**
   * An exploding barrel: red, a flame on its front, its reach shown as a faint dashed ring on the road (the
   * monsters inside it go up with it). It flashes white when hit.
   */
  function drawTnt(b) {
    const x = sx(b.x);
    // Thrown: it flies in an arc (turning over, its shadow on the road under it); the ring shows where it lands.
    const k = b.thrown ? Math.min(1, b.fly / b.flyS) : 1;
    const lift = Math.sin(Math.PI * k) * 90;
    const grow = 1 + 0.3 * Math.sin(Math.PI * k);
    const bw = BARREL.w * 1.15 * grow;
    const bh = BARREL.h * 1.15 * grow;
    const ringY = b.thrown ? b.to : b.y;
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -clock * 20;
    ctx.strokeStyle = `rgba(255, 70, 40, ${0.45 + 0.15 * Math.sin(clock * 6)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const reach = TNT_R * (b.gold ? GOLD_X : 1);
    ctx.ellipse(x, ringY, reach * (0.6 + 0.4 * k), reach * 0.8 * (0.6 + 0.4 * k), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(30, 20, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, b.y + 12, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const spr = tint(art.barrel, b.gold ? '#ffc21a' : '#e8402f');
    ctx.save();
    ctx.translate(x, b.y - lift);
    ctx.rotate(k * Math.PI * 3);
    ctx.translate(-x, -(b.y - lift));
    const top = b.y - lift - bh * 0.55;
    lit(spr, x - bw / 2, top, bw, bh, b.flash);
    // The flame on it.
    const fy = top + bh * 0.52;
    const s = 1 + 0.08 * Math.sin(clock * 14);
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#7a1f14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, fy - 13 * s);
    ctx.quadraticCurveTo(x + 10 * s, fy - 2, x + 6 * s, fy + 7);
    ctx.quadraticCurveTo(x, fy + 11, x - 6 * s, fy + 7);
    ctx.quadraticCurveTo(x - 10 * s, fy - 2, x, fy - 13 * s);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ff8a1f';
    ctx.beginPath();
    ctx.ellipse(x, fy + 3, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /** The boss's orbs: glowing purple balls with a tail, flying at where the team was. */
  /** A snowball in flight: white, a blue shade, a little trail, rising in an arc to its target. */
  function drawSnow(b) {
    const k = Math.min(1, b.fly / b.flyS);
    const x = sx(b.x);
    const y = b.y - Math.sin(Math.PI * k) * 70;
    ctx.fillStyle = 'rgba(30, 20, 10, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x, b.y + 10, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 240, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(x, y + 14, 9, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 13);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#9fd8f5');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a9fd0';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /** Mines on the road (a mine run): dark, spiked, a red light blinking. */
  function drawMines() {
    for (const m of run.things) {
      if (m.kind !== 'mine') continue;
      const x = sx(m.x);
      ctx.fillStyle = 'rgba(30, 20, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, m.y + 12, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b2730';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.moveTo(x + Math.cos(a) * 12, m.y + Math.sin(a) * 12);
        ctx.lineTo(x + Math.cos(a) * 19, m.y + Math.sin(a) * 19);
      }
      ctx.stroke();
      const body = ctx.createRadialGradient(x - 4, m.y - 4, 2, x, m.y, 15);
      body.addColorStop(0, '#6b6575');
      body.addColorStop(1, '#24212a');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(x, m.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = Math.sin(clock * 12 + m.id) > 0 ? '#ff3030' : '#7a1010';
      ctx.beginPath();
      ctx.arc(x, m.y - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** The bosses' stage attacks, each with its warning: the wall and its gap, the meteors' circles, the quake's lanes, the homing shot. */
  function drawHazards() {
    const rw = roadW();
    const rx = roadX();
    const ty = teamY();
    for (const h of run.hazards || []) {
      if (h.kind === 'wall') {
        // A wall of spikes across the road, a gap in it (lit green, an arrow over it).
        const y = h.y;
        const g0 = sx(h.gap - h.half);
        const g1 = sx(h.gap + h.half);
        for (const [a, b] of [
          [rx, g0],
          [g1, rx + rw],
        ]) {
          if (b - a < 2) continue;
          const g = ctx.createLinearGradient(0, y - 14, 0, y + 14);
          g.addColorStop(0, '#5a5f6b');
          g.addColorStop(1, '#2b2f38');
          ctx.fillStyle = g;
          box(a, y - 10, b - a, 20, 4);
          ctx.fill();
          ctx.fillStyle = '#c9ced8';
          ctx.strokeStyle = '#2b2f38';
          ctx.lineWidth = 1.2;
          for (let x2 = a + 6; x2 < b - 4; x2 += 14) {
            ctx.beginPath();
            ctx.moveTo(x2 - 6, y + 8);
            ctx.lineTo(x2, y + 26);
            ctx.lineTo(x2 + 6, y + 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
        if (!h.done) {
          ctx.fillStyle = `rgba(90, 255, 140, ${0.18 + 0.1 * Math.sin(clock * 12)})`;
          ctx.fillRect(g0, y - 10, g1 - g0, ty - y + 20);
          label('⬇', (g0 + g1) / 2, y - 26, 26, '#5aff8c', 'rgba(0, 60, 20, 0.8)');
        }
      } else if (h.kind === 'meteors') {
        // Red circles where rocks will land, a rock falling over each.
        const k = 1 - h.t / h.max;
        for (const s of h.spots) {
          const x = sx(s);
          ctx.fillStyle = `rgba(255, 60, 30, ${0.14 + 0.3 * k})`;
          ctx.strokeStyle = `rgba(255, 80, 40, ${0.6 + 0.4 * Math.sin(clock * 20)})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(x, ty - 10, 46, 46 * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          const ry = ty - 10 - (1 - k) * 420;
          ctx.fillStyle = '#6a5a4a';
          ctx.strokeStyle = '#2a2018';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, ry, 9 + 9 * k, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(255, 140, 40, 0.5)';
          ctx.beginPath();
          ctx.arc(x, ry - 10, 8 + 6 * k, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        }
      } else if (h.kind === 'quake') {
        // Two lanes of the road shaking and cracking red; the quiet ones faintly green.
        const k = 1 - h.t / h.max;
        for (let l = 0; l < 4; l++) {
          const x0 = rx + (rw * l) / 4;
          const bad = h.lanes.includes(l);
          ctx.fillStyle = bad ? `rgba(255, 70, 30, ${0.12 + 0.3 * k + 0.08 * Math.sin(clock * 30)})` : 'rgba(90, 255, 140, 0.08)';
          ctx.fillRect(x0 + 2, ty - 120, rw / 4 - 4, 170);
          if (bad) {
            ctx.strokeStyle = `rgba(90, 30, 10, ${0.5 + 0.5 * k})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            let cx2 = x0 + rw / 8;
            ctx.moveTo(cx2, ty - 110);
            for (let y = ty - 110; y < ty + 40; y += 16) {
              cx2 += Math.sin(y * 0.37 + l) * 10 * k;
              ctx.lineTo(cx2, y);
            }
            ctx.stroke();
          }
        }
      } else if (h.kind === 'homing') {
        // A spiked shot: pale while it follows the team, red once it locks on (a reticle on the team), then it dives.
        const x = sx(h.x);
        const locked = h.lock <= 0;
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(x, h.y, 2, x, h.y, 22);
        g.addColorStop(0, locked ? 'rgba(255, 220, 200, 1)' : 'rgba(230, 220, 255, 1)');
        g.addColorStop(0.5, locked ? 'rgba(255, 60, 40, 0.8)' : 'rgba(170, 110, 255, 0.7)');
        g.addColorStop(1, 'rgba(120, 40, 220, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, h.y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = locked ? '#ff3a2a' : '#c9b0ff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + clock * 4;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * 8, h.y + Math.sin(a) * 8);
          ctx.lineTo(x + Math.cos(a) * 15, h.y + Math.sin(a) * 15);
          ctx.stroke();
        }
        if (!locked) {
          const tx = sx(run.x);
          ctx.strokeStyle = `rgba(255, 80, 60, ${0.5 + 0.4 * Math.sin(clock * 18)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx, ty - 20, 30, 0, Math.PI * 2);
          ctx.moveTo(tx - 40, ty - 20);
          ctx.lineTo(tx - 20, ty - 20);
          ctx.moveTo(tx + 20, ty - 20);
          ctx.lineTo(tx + 40, ty - 20);
          ctx.stroke();
        }
      }
    }
  }

  function drawOrbs() {
    for (const o of run.orbs || []) {
      const x = sx(o.x);
      if (o.fire) {
        // The dragon's fireball: a blazing ball with a tail of flame behind it.
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 3; i >= 1; i--) {
          ctx.fillStyle = `rgba(255, ${90 + i * 30}, 20, ${0.25 / i})`;
          ctx.beginPath();
          ctx.arc(x - sx(o.vx * 0.03 * i) + sx(0), o.y - i * 12, 16 - i * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        const g = ctx.createRadialGradient(x, o.y, 2, x, o.y, 24);
        g.addColorStop(0, 'rgba(255, 250, 210, 1)');
        g.addColorStop(0.4, 'rgba(255, 150, 40, 0.85)');
        g.addColorStop(1, 'rgba(230, 50, 20, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, o.y, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        continue;
      }
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, o.y, 2, x, o.y, 22);
      g.addColorStop(0, 'rgba(255, 230, 255, 0.95)');
      g.addColorStop(0.4, 'rgba(200, 90, 255, 0.7)');
      g.addColorStop(1, 'rgba(140, 40, 220, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, o.y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200, 120, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(x - sx(o.vx * 0.05) + sx(0), o.y - 14, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, o.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMonster(m, dt) {
    const k = monsterKind(m.type);
    const size = (k.size * MONSTER.w) / 58;
    const frame = Math.floor(clock * (m.type === 'bat' || m.type === 'phoenix' ? 10 : m.type === 'dragon' ? 5 : 6) + m.phase * 3) % 2;
    const spr = m.type === 'blob' ? art.blob[m.look % art.blob.length][frame] : art.kinds[m.type][frame];
    let x = sx(m.x);
    const bob = m.type === 'ghost' || m.type === 'bat' || m.type === 'phoenix' || m.type === 'dragon' ? Math.sin(clock * 4 + m.phase) * 4 : 0;
    // Hit: it squashes for an instant (wider, lower, on its feet).
    m.pop = Math.max(0, (m.pop || 0) - dt * 9);
    let kx = 1 + 0.16 * m.pop;
    let ky = 1 - 0.14 * m.pop;
    if (m.mode === 'wind') {
      // Crouching to pounce: lower and wider, trembling, a red glow under it and a "!" over it.
      const c = 1 - Math.max(0, m.windIn ?? 0) / WIND_S;
      kx *= 1 + 0.12 * c;
      ky *= 1 - 0.16 * c;
      x += Math.sin(clock * 70) * 1.8 * c;
    } else if (m.mode === 'charge') {
      kx *= 0.86;
      ky *= 1.18;
    }
    if (m.mode) {
      const glow = ctx.createRadialGradient(x, m.y + size * 0.36, 2, x, m.y + size * 0.36, size * 0.6);
      glow.addColorStop(0, `rgba(255, 40, 40, ${0.45 + 0.2 * Math.sin(clock * 20)})`);
      glow.addColorStop(1, 'rgba(255, 40, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(x, m.y + size * 0.36, size * 0.6, size * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const w = size * kx;
    const h = size * ky;
    const top = m.y + size * 0.45 - h + bob;
    if (m.mode === 'charge') {
      // Leaping: a blur of it behind.
      for (let i = 2; i >= 1; i--) {
        ctx.globalAlpha = 0.18 / i;
        ctx.drawImage(spr, x - w / 2, top - i * 16, w, h);
      }
      ctx.globalAlpha = 1;
    }
    if (m.type === 'ghost') ctx.globalAlpha = 0.85 + Math.sin(clock * 3 + m.phase) * 0.1;
    lit(spr, x - w / 2, top, w, h, m.flash);
    ctx.globalAlpha = 1;
    if (m.mode === 'wind') {
      const s = 1 + 0.15 * Math.sin(clock * 24);
      ctx.fillStyle = '#ff3030';
      ctx.beginPath();
      ctx.arc(x, top - 30, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      label('!', x, top - 29, 17 * s, '#fff', 'rgba(120, 0, 0, 0.6)');
    }
    if (m.chill > 0) {
      // Frozen (the freeze ray): a coat of frost.
      ctx.fillStyle = 'rgba(170, 225, 255, 0.4)';
      ctx.beginPath();
      ctx.ellipse(x, m.y - size * 0.05 + bob, size * 0.38, size * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    hpBar(m, x, m.y - size * 0.55 + bob, 13, 'rgba(214, 58, 58, 0.95)', dt);
  }

  /**
   * The tail boss's tail: it rises from behind the body in a curve and swings; the ball at its tip is the target
   * (glowing, a ring round it; white for an instant when hit).
   */
  // ---- the bosses as animals (Motaz, 12 Dec): animals the children know, made monstrous: a glowing aura, glowing
  // eyes, horns and spikes. Each keeps its kind's way to be beaten (see runner-logic.js BOSS KINDS).
  /** A pulsing glow behind a boss, in its wave's colour. */
  function aura(x, cy, r, colour) {
    const g = ctx.createRadialGradient(x, cy, r * 0.2, x, cy, r);
    g.addColorStop(0, `${colour}66`);
    g.addColorStop(1, `${colour}00`);
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(clock * 4);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  /** A glowing monster eye: a halo, a bright iris, a dark slit. */
  function glowEye(x, y, r, colour) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.2);
    g.addColorStop(0, `${colour}cc`);
    g.addColorStop(1, `${colour}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.75, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a0d0d';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.18, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /** Hit: the animal flashes white for an instant (over its body). */
  function flashOver(b, x, cy, rx, ry) {
    if (!(b.flash > 0)) return;
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.55, b.flash * 5)})`;
    ctx.beginPath();
    ctx.ellipse(x, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const outline = (w = 3.5, colour = '#2b1a10') => {
    ctx.lineWidth = w;
    ctx.strokeStyle = colour;
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  /**
   * «الضبّ العملاق» (the usual boss): a giant spiny-tailed dhub lizard seen from above, its head towards the team,
   * horns on its head, spikes down its back and a spiked tail swinging behind; its weak spot hops on its back.
   */
  function drawLizard(b, x, top, size, look) {
    const cy = top + size * 0.5;
    const sway = Math.sin(clock * 3) * 0.25;
    aura(x, cy, size * 0.7, look.light);
    const skin = '#b9a24a';
    const dark = '#5e4f1c';
    // The tail: segments up the road behind it, swinging, each with a spike.
    let tx = x;
    let ty = cy - size * 0.28;
    for (let i = 0; i < 7; i++) {
      const r = size * (0.11 - i * 0.012);
      tx += Math.sin(sway + i * 0.5) * size * 0.05;
      ty -= r * 1.5;
      ctx.fillStyle = i % 2 ? skin : '#a48f3c';
      ctx.beginPath();
      ctx.arc(tx, ty, r, 0, Math.PI * 2);
      ctx.fill();
      outline(2.5, dark);
      ctx.fillStyle = look.light;
      ctx.beginPath();
      ctx.moveTo(tx - r * 0.5, ty);
      ctx.lineTo(tx, ty - r * 1.3);
      ctx.lineTo(tx + r * 0.5, ty);
      ctx.fill();
    }
    // Legs, splayed, with claws.
    for (const [sx2, sy2] of [[-1, -0.12], [1, -0.12], [-1, 0.2], [1, 0.2]]) {
      const lx = x + sx2 * size * 0.3;
      const ly = cy + sy2 * size + Math.sin(clock * 6 + sx2 * sy2 * 10) * 3;
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse((x + lx) / 2, ly, size * 0.16, size * 0.05, sx2 * sy2 * 0.6, 0, Math.PI * 2);
      ctx.fill();
      outline(2.5, dark);
      ctx.strokeStyle = '#f5ecd0';
      ctx.lineWidth = 2;
      for (const c of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + sx2 * 8, ly + c * 6);
        ctx.stroke();
      }
    }
    // The body, its back spotted, spikes down the middle.
    const g = ctx.createRadialGradient(x - size * 0.06, cy - size * 0.08, 4, x, cy, size * 0.36);
    g.addColorStop(0, '#e3cf7a');
    g.addColorStop(1, skin);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, cy, size * 0.24, size * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(3.5, dark);
    ctx.fillStyle = 'rgba(94, 79, 28, 0.35)';
    for (const [dx, dy] of [[-0.1, -0.12], [0.1, -0.05], [-0.08, 0.1], [0.12, 0.14], [0, 0.02]]) {
      ctx.beginPath();
      ctx.arc(x + dx * size, cy + dy * size, size * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      const sy = cy - size * 0.22 + i * size * 0.1;
      ctx.fillStyle = look.light;
      ctx.beginPath();
      ctx.moveTo(x - 6, sy + 6);
      ctx.lineTo(x, sy - 8);
      ctx.lineTo(x + 6, sy + 6);
      ctx.fill();
      outline(1.5, dark);
    }
    // The head, toward the team: wide, horned, glowing eyes, a long mouth.
    const hy = cy + size * 0.36;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.17, hy - size * 0.08);
    ctx.quadraticCurveTo(x - size * 0.2, hy + size * 0.12, x, hy + size * 0.16);
    ctx.quadraticCurveTo(x + size * 0.2, hy + size * 0.12, x + size * 0.17, hy - size * 0.08);
    ctx.closePath();
    ctx.fill();
    outline(3.5, dark);
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#f2e6c4';
      ctx.beginPath();
      ctx.moveTo(x + s * size * 0.12, hy - size * 0.06);
      ctx.quadraticCurveTo(x + s * size * 0.26, hy - size * 0.12, x + s * size * 0.27, hy - size * 0.24);
      ctx.quadraticCurveTo(x + s * size * 0.2, hy - size * 0.1, x + s * size * 0.06, hy - size * 0.04);
      ctx.fill();
      outline(2, dark);
      glowEye(x + s * size * 0.08, hy + size * 0.01, size * 0.035, '#ff4a2a');
    }
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.09, hy + size * 0.1);
    ctx.quadraticCurveTo(x, hy + size * 0.13, x + size * 0.09, hy + size * 0.1);
    ctx.stroke();
    flashOver(b, x, cy + size * 0.05, size * 0.26, size * 0.42);
  }

  /**
   * «الجربوع العملاق» (the tail boss): a giant jerboa sitting up on its long hind legs, huge ears, glowing eyes,
   * and its long, long tail with a glowing tuft at the tip: the target.
   */
  function drawJerboa(b, x, top, size, look) {
    const cy = top + size * 0.55;
    aura(x, cy, size * 0.7, look.light);
    const fur = { fill: '#e2b878', dark: '#8a5a2a' };
    drawTail(b, x, top, size, fur);
    const hop = Math.abs(Math.sin(clock * 4)) * 4;
    // Hind legs: big thighs and long feet.
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#d9a965';
      ctx.beginPath();
      ctx.ellipse(x + s * size * 0.2, cy + size * 0.14, size * 0.13, size * 0.17, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      outline(3, fur.dark);
      ctx.fillStyle = '#c99550';
      ctx.beginPath();
      ctx.ellipse(x + s * size * 0.24, cy + size * 0.36, size * 0.05, size * 0.12, s * 0.15, 0, Math.PI * 2);
      ctx.fill();
      outline(2.5, fur.dark);
    }
    // The body, its pale belly.
    ctx.fillStyle = fur.fill;
    ctx.beginPath();
    ctx.ellipse(x, cy - hop, size * 0.22, size * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(3.5, fur.dark);
    ctx.fillStyle = '#f7e6c4';
    ctx.beginPath();
    ctx.ellipse(x, cy + size * 0.05 - hop, size * 0.13, size * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Little front paws, with claws.
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#d9a965';
      ctx.beginPath();
      ctx.ellipse(x + s * size * 0.08, cy - size * 0.05 - hop, size * 0.035, size * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      outline(2, fur.dark);
    }
    // The head: round, huge ears (pink inside, lit at the edge), glowing eyes, whiskers, two teeth.
    const hy = cy - size * 0.3 - hop;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(x + s * size * 0.11, hy - size * 0.2);
      ctx.rotate(s * 0.35 + Math.sin(clock * 3 + s) * 0.06);
      ctx.fillStyle = fur.fill;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.075, size * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      outline(3, fur.dark);
      ctx.fillStyle = '#f2a0a8';
      ctx.beginPath();
      ctx.ellipse(0, size * 0.01, size * 0.045, size * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = look.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.075, size * 0.19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = fur.fill;
    ctx.beginPath();
    ctx.arc(x, hy, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
    outline(3.5, fur.dark);
    for (const s of [-1, 1]) glowEye(x + s * size * 0.065, hy - size * 0.01, size * 0.04, '#ff3d2e');
    ctx.fillStyle = '#5b2a1a';
    ctx.beginPath();
    ctx.arc(x, hy + size * 0.07, size * 0.022, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - size * 0.022, hy + size * 0.095, size * 0.02, size * 0.035);
    ctx.fillRect(x + size * 0.002, hy + size * 0.095, size * 0.02, size * 0.035);
    ctx.strokeStyle = 'rgba(60, 30, 10, 0.6)';
    ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) {
      for (const dy of [-4, 2]) {
        ctx.beginPath();
        ctx.moveTo(x + s * size * 0.04, hy + size * 0.07);
        ctx.lineTo(x + s * size * 0.17, hy + size * 0.07 + dy);
        ctx.stroke();
      }
    }
    flashOver(b, x, cy - size * 0.1, size * 0.24, size * 0.4);
  }

  /**
   * «القنفذ الحارس» (the shield keeper): a giant hedgehog, a round ball of glowing-tipped spikes, a pointed snout and
   * glowing eyes; its three shields circle it (drawShields).
   */
  function drawHedgehog(b, x, top, size, look) {
    const cy = top + size * 0.55;
    const r = size * 0.32;
    aura(x, cy, size * 0.72, look.light);
    // Spikes all round (but the face): dark, their tips lit.
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * 0.95 + (i / 25) * Math.PI * 1.1 + Math.sin(clock * 2 + i) * 0.02;
      const len = r * (1.35 + 0.08 * Math.sin(i * 2.1));
      const bx = x + Math.cos(a) * r * 0.75;
      const by = cy + Math.sin(a) * r * 0.75;
      const tx = x + Math.cos(a) * len;
      const ty = cy + Math.sin(a) * len;
      const nx = -Math.sin(a) * 7;
      const ny = Math.cos(a) * 7;
      ctx.fillStyle = '#4a3527';
      ctx.beginPath();
      ctx.moveTo(bx + nx, by + ny);
      ctx.lineTo(tx, ty);
      ctx.lineTo(bx - nx, by - ny);
      ctx.fill();
      ctx.fillStyle = look.light;
      ctx.beginPath();
      ctx.arc(tx, ty, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The body and its face (pale, towards the team).
    ctx.fillStyle = '#7a5a40';
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    outline(3.5, '#2e1f14');
    ctx.fillStyle = '#e9d2b0';
    ctx.beginPath();
    ctx.ellipse(x, cy + r * 0.3, r * 0.7, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Its snout and nose, glowing eyes, little feet.
    ctx.fillStyle = '#e9d2b0';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.22, cy + r * 0.45);
    ctx.quadraticCurveTo(x, cy + r * 1.05, x + r * 0.22, cy + r * 0.45);
    ctx.fill();
    outline(2.5, '#7a5a40');
    ctx.fillStyle = '#1a0d0d';
    ctx.beginPath();
    ctx.arc(x, cy + r * 0.92, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
    for (const s of [-1, 1]) {
      glowEye(x + s * r * 0.32, cy + r * 0.28, r * 0.12, '#ff7a1a');
      ctx.fillStyle = '#5e4330';
      ctx.beginPath();
      ctx.ellipse(x + s * r * 0.55, cy + r * 0.95, r * 0.16, r * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    flashOver(b, x, cy, r * 1.1, r * 1.1);
  }

  /**
   * «العقرب العملاق» (a tail boss): a giant scorpion seen from above, its head and big pincers towards the team, eight
   * legs, its segmented tail curling up over its back; the glowing stinger at its tip is the target.
   */
  function drawScorpion(b, x, top, size, look) {
    const cy = top + size * 0.55;
    aura(x, cy, size * 0.72, look.light);
    const shell = '#3b2a1e';
    const plate = '#6b4a2a';
    // Legs, four a side, moving.
    ctx.strokeStyle = shell;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      for (const s of [-1, 1]) {
        const ly = cy - size * 0.12 + i * size * 0.09;
        const kx = x + s * size * (0.3 + 0.03 * Math.sin(clock * 8 + i * 1.3 + s));
        ctx.beginPath();
        ctx.moveTo(x + s * size * 0.1, ly);
        ctx.lineTo(kx, ly - size * 0.06);
        ctx.lineTo(kx + s * size * 0.06, ly + size * 0.05);
        ctx.stroke();
      }
    }
    // The body: plated segments, a head with glowing eyes.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? plate : '#7d5833';
      ctx.beginPath();
      ctx.ellipse(x, cy - size * 0.14 + i * size * 0.09, size * (0.15 - i * 0.008), size * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
      outline(2.5, shell);
    }
    const hy = cy + size * 0.24;
    ctx.fillStyle = plate;
    ctx.beginPath();
    ctx.ellipse(x, hy, size * 0.13, size * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(3, shell);
    for (const s of [-1, 1]) glowEye(x + s * size * 0.045, hy - size * 0.01, size * 0.022, '#7cff5a');
    // Pincers: arms out front, the claws opening and closing.
    for (const s of [-1, 1]) {
      const ax = x + s * size * 0.22;
      const ay = hy + size * 0.12;
      ctx.strokeStyle = plate;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(x + s * size * 0.08, hy);
      ctx.quadraticCurveTo(x + s * size * 0.26, hy - size * 0.02, ax, ay);
      ctx.stroke();
      const open = 0.35 + 0.2 * Math.sin(clock * 5 + s);
      for (const j of [-1, 1]) {
        ctx.fillStyle = '#8a5f35';
        ctx.beginPath();
        ctx.ellipse(ax + j * s * size * 0.03, ay + size * 0.06, size * 0.035, size * 0.075, j * open * s, 0, Math.PI * 2);
        ctx.fill();
        outline(2.5, shell);
      }
    }
    // The tail: from its back, up and over, segments shrinking to the stinger (the target).
    const tx = x + (b.aimDx || 0);
    const ty = top - 30 + Math.cos(clock * 3.4) * 6;
    const bx = x;
    const by = cy - size * 0.2;
    const cx2 = x + Math.sin(clock * 2) * 25;
    const cy2 = top - size * 0.35;
    let px = bx;
    let py = by;
    for (let i = 1; i <= 8; i++) {
      const k = i / 8;
      const qx = (1 - k) * (1 - k) * bx + 2 * (1 - k) * k * cx2 + k * k * tx;
      const qy = (1 - k) * (1 - k) * by + 2 * (1 - k) * k * cy2 + k * k * ty;
      ctx.fillStyle = i % 2 ? '#7d5833' : plate;
      ctx.beginPath();
      ctx.arc((px + qx) / 2, (py + qy) / 2, size * (0.06 - i * 0.004), 0, Math.PI * 2);
      ctx.fill();
      outline(2, shell);
      px = qx;
      py = qy;
    }
    const glow = ctx.createRadialGradient(tx, ty, 2, tx, ty, 30);
    glow.addColorStop(0, 'rgba(160, 255, 120, 0.9)');
    glow.addColorStop(1, 'rgba(80, 255, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, ty, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.weakHit > 0 ? '#ffffff' : '#c8ff9a';
    ctx.beginPath();
    ctx.moveTo(tx - 9, ty - 4);
    ctx.quadraticCurveTo(tx, ty + 22, tx + 9, ty - 4);
    ctx.quadraticCurveTo(tx, ty - 12, tx - 9, ty - 4);
    ctx.fill();
    outline(2.5, '#2b6a1a');
    ctx.strokeStyle = '#ff3b3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(tx, ty + 2, 22 + Math.sin(clock * 8) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    flashOver(b, x, cy, size * 0.22, size * 0.32);
  }

  /**
   * «السلطعون المدرّع» (a shell boss): a giant crab, its wide red shell, eyes on stalks, legs at its sides; its two
   * huge claws cover its face, and now and then open wide (its glowing face, a ring on it: hit it then).
   */
  function drawCrab(b, x, top, size, look, dt) {
    b.openK = (b.openK || 0) + ((b.open ? 1 : 0) - (b.openK || 0)) * Math.min(1, dt * 12);
    const k = b.openK;
    const cy = top + size * 0.5;
    aura(x, cy, size * 0.72, look.light);
    const red = '#d2452e';
    const dark = '#6e1c10';
    ctx.strokeStyle = dark;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        const ly = cy - size * 0.05 + i * size * 0.08;
        ctx.beginPath();
        ctx.moveTo(x + s * size * 0.25, ly);
        ctx.lineTo(x + s * size * (0.42 + 0.02 * Math.sin(clock * 7 + i)), ly - size * 0.08);
        ctx.lineTo(x + s * size * 0.48, ly + size * 0.06);
        ctx.stroke();
      }
    }
    const g = ctx.createLinearGradient(0, cy - size * 0.25, 0, cy + size * 0.2);
    g.addColorStop(0, '#ff8a6a');
    g.addColorStop(1, red);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, cy, size * 0.32, size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(3.5, dark);
    ctx.fillStyle = 'rgba(255, 240, 220, 0.5)';
    for (const dx of [-0.14, 0, 0.14]) {
      ctx.beginPath();
      ctx.arc(x + dx * size, cy - size * 0.08, size * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of [-1, 1]) {
      const ex = x + s * size * 0.09;
      ctx.strokeStyle = dark;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex, cy - size * 0.12);
      ctx.lineTo(ex + s * 4, cy - size * 0.3);
      ctx.stroke();
      glowEye(ex + s * 4, cy - size * 0.32, size * 0.035, '#ffcf1a');
    }
    // Its face (seen when the claws open): a glowing mouth, the target ring.
    const fy = cy + size * 0.16;
    if (k > 0.3) {
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.ellipse(x, fy, size * 0.08, size * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.weakHit > 0 ? '#fff' : '#ff3b3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, fy, size * 0.12 + Math.sin(clock * 10) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The claws: crossed in front of the face, or spread wide.
    for (const s of [-1, 1]) {
      const cxw = x + s * size * (0.07 + 0.28 * k);
      const cyw = fy + size * 0.06 - k * size * 0.04;
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.ellipse(cxw, cyw, size * 0.13, size * 0.09, s * (0.5 - 0.4 * k), 0, Math.PI * 2);
      ctx.fill();
      outline(3, dark);
      ctx.fillStyle = '#ff9a7a';
      ctx.beginPath();
      ctx.ellipse(cxw + s * size * 0.05, cyw + size * 0.07, size * 0.05, size * 0.04, s * 0.6, 0, Math.PI * 2);
      ctx.fill();
      outline(2, dark);
    }
    flashOver(b, x, cy, size * 0.34, size * 0.26);
  }

  /**
   * «الصقر الجارح»: a giant falcon facing the team, wings spread and beating, a hooked beak, glowing eyes, talons out;
   * its weak spot hops on its chest.
   */
  function drawFalcon(b, x, top, size, look) {
    const cy = top + size * 0.5;
    aura(x, cy, size * 0.75, look.light);
    const brown = '#7a5634';
    const dark = '#3a2716';
    const flap = Math.sin(clock * 6);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(x + s * size * 0.1, cy - size * 0.08);
      ctx.rotate(s * (0.1 + flap * 0.18));
      ctx.fillStyle = brown;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * size * 0.3, -size * 0.28, s * size * 0.55, -size * 0.12);
      for (let i = 0; i < 5; i++) ctx.lineTo(s * size * (0.52 - i * 0.08), -size * 0.02 + i * size * 0.035 + (i % 2) * size * 0.03);
      ctx.closePath();
      ctx.fill();
      outline(3, dark);
      ctx.strokeStyle = look.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s * size * 0.08, -size * 0.05);
      ctx.quadraticCurveTo(s * size * 0.3, -size * 0.22, s * size * 0.5, -size * 0.1);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = brown;
    ctx.beginPath();
    ctx.ellipse(x, cy, size * 0.17, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    outline(3.5, dark);
    ctx.fillStyle = '#f2e2c4';
    ctx.beginPath();
    ctx.ellipse(x, cy + size * 0.04, size * 0.11, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 39, 22, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x, cy - size * 0.04 + i * size * 0.06, size * 0.05, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    const hy = cy - size * 0.27;
    ctx.fillStyle = brown;
    ctx.beginPath();
    ctx.arc(x, hy, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    outline(3, dark);
    for (const s of [-1, 1]) glowEye(x + s * size * 0.05, hy - size * 0.01, size * 0.03, '#ffb400');
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.035, hy + size * 0.03);
    ctx.quadraticCurveTo(x, hy + size * 0.13, x + size * 0.035, hy + size * 0.03);
    ctx.closePath();
    ctx.fill();
    outline(2, dark);
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 4;
      for (const c of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + s * size * 0.06, cy + size * 0.22);
        ctx.lineTo(x + s * size * 0.06 + c * 6, cy + size * 0.3);
        ctx.stroke();
      }
    }
    flashOver(b, x, cy, size * 0.2, size * 0.3);
  }

  /** A boss in armour: steel plates over it, a gleam, rivets (shots only dent it; a barrel smashes it). */
  function drawArmour(b, x, top, size) {
    const cy = top + size * 0.52;
    const a = 0.5 + 0.5 * (b.armour / Math.max(1, b.armourMax));
    const g = ctx.createLinearGradient(x - size * 0.3, cy - size * 0.3, x + size * 0.3, cy + size * 0.3);
    g.addColorStop(0, `rgba(230, 240, 255, ${0.5 * a})`);
    g.addColorStop(0.5, `rgba(140, 160, 190, ${0.35 * a})`);
    g.addColorStop(1, `rgba(70, 85, 110, ${0.45 * a})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, cy, size * 0.36, size * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(40, 55, 80, ${0.8 * a})`;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = `rgba(40, 55, 80, ${0.8 * a})`;
    for (let i = 0; i < 8; i++) {
      const an = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.arc(x + Math.cos(an) * size * 0.31, cy + Math.sin(an) * size * 0.31, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const gx = x - size * 0.3 + ((clock * 120) % (size * 0.6));
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * a})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, cy - size * 0.3);
    ctx.lineTo(gx - size * 0.15, cy + size * 0.3);
    ctx.stroke();
  }

  function drawTail(b, x, top, size, look) {
    // (From its side, out and up in a curve, the tip high over its head.)
    const bx = x + size * 0.4;
    const by = top + size * 0.7;
    const tx = x + (b.aimDx || 0);
    const ty = top - 36 + Math.cos(clock * 3.4) * 6;
    const cx = x + size * 0.85 + Math.sin(clock * 2.3) * 30;
    const cy = top + size * 0.05;
    const at = (k) => ({ x: (1 - k) * (1 - k) * bx + 2 * (1 - k) * k * cx + k * k * tx, y: (1 - k) * (1 - k) * by + 2 * (1 - k) * k * cy + k * k * ty });
    // A jerboa's tail: thin as a line (an outline, then the fur colour), all the way to the tuft.
    ctx.lineCap = 'round';
    for (const [w, colour] of [[5.5, look.dark], [3, look.fill]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      for (let i = 1; i <= 16; i++) {
        const p = at(i / 16);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    // The tuft at its tip: a fluffy brush, dark with a white end, glowing faintly; the target (a ring round it).
    b.weakHit = Math.max(0, b.weakHit || 0);
    const r = 14 + (b.weakHit > 0 ? 3 : 0);
    const glow = ctx.createRadialGradient(tx, ty, 2, tx, ty, r * 2.4);
    glow.addColorStop(0, 'rgba(255, 240, 190, 0.7)');
    glow.addColorStop(1, 'rgba(255, 200, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tx, ty, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    const dir = Math.atan2(ty - at(0.9).y, tx - at(0.9).x);
    for (let i = 0; i < 16; i++) {
      const a = dir + (i / 15 - 0.5) * 2.4 + Math.sin(clock * 9 + i) * 0.08;
      const len = r * (0.8 + 0.35 * Math.sin(i * 1.7));
      ctx.strokeStyle = b.weakHit > 0 ? '#ffffff' : '#2a1a12';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tx - Math.cos(dir) * r * 0.4, ty - Math.sin(dir) * r * 0.4);
      ctx.lineTo(tx + Math.cos(a) * len, ty + Math.sin(a) * len);
      ctx.stroke();
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx + Math.cos(a) * len * 0.55, ty + Math.sin(a) * len * 0.55);
      ctx.lineTo(tx + Math.cos(a) * len, ty + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ff3b3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(tx, ty, r + 9 + Math.sin(clock * 8) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  /**
   * The shell boss: a turtle, its domed shell plated in its colours on four stubby legs; now and then its head
   * comes out (a target ring on it: hit it then), then it hides again.
   */
  function drawShell(b, x, top, size, look, dt) {
    b.openK = (b.openK || 0) + ((b.open ? 1 : 0) - (b.openK || 0)) * Math.min(1, dt * 12);
    const cy = top + size * 0.5;
    const rx = size * 0.5;
    const ry = size * 0.4;
    aura(x, cy, size * 0.72, look.light);
    ctx.fillStyle = look.dark;
    for (const [dx, dy] of [[-0.38, 0.18], [0.38, 0.18], [-0.26, 0.3], [0.26, 0.3]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * size, cy + dy * size, size * 0.09, size * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The head (out, or hidden under the front of the shell).
    const k = b.openK;
    if (k > 0.05) {
      const hy = cy + ry * 0.55 + size * 0.14 * k;
      const hr = size * 0.15 * (0.6 + 0.4 * k);
      ctx.fillStyle = look.fill;
      ctx.strokeStyle = look.dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, hy, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const s of [-1, 1]) glowEye(x + s * hr * 0.4, hy - hr * 0.1, hr * 0.22, '#ffcf1a');
      if (k > 0.6) {
        ctx.strokeStyle = b.weakHit > 0 ? '#fff' : '#ff3b3b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, hy, hr + 8 + Math.sin(clock * 10) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // The shell: a dome, its plates, a rim; a white flash when hit (a ping, while it hides).
    const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry * 0.5);
    g.addColorStop(0, look.light);
    g.addColorStop(0.55, look.fill);
    g.addColorStop(1, look.dark);
    ctx.fillStyle = g;
    ctx.strokeStyle = look.dark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, cy, rx, ry, 0, Math.PI, 0);
    ctx.quadraticCurveTo(x + rx, cy + ry * 0.45, x, cy + ry * 0.5);
    ctx.quadraticCurveTo(x - rx, cy + ry * 0.45, x - rx, cy);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2.5;
    const hex = (hx, hy, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        ctx[i ? 'lineTo' : 'moveTo'](hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.75);
      }
      ctx.closePath();
      ctx.stroke();
    };
    hex(x, cy - ry * 0.45, size * 0.13);
    for (const s of [-1, 1]) {
      hex(x + s * size * 0.24, cy - ry * 0.25, size * 0.1);
      hex(x + s * size * 0.14, cy - ry * 0.85, size * 0.08);
    }
    // (Monstrous: glowing crystal spikes along the top of its shell.)
    for (const [dx, h] of [[-0.24, 0.13], [-0.12, 0.17], [0, 0.2], [0.12, 0.17], [0.24, 0.13]]) {
      const px = x + dx * size;
      const py = cy - ry * Math.sqrt(Math.max(0, 1 - (dx * size / rx) ** 2)) + 4;
      ctx.fillStyle = look.light;
      ctx.beginPath();
      ctx.moveTo(px - 7, py);
      ctx.lineTo(px, py - h * size);
      ctx.lineTo(px + 7, py);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = look.dark;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = look.belly;
    ctx.strokeStyle = look.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, cy + ry * 0.12, rx * 0.98, ry * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (b.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.6, b.flash * 5)})`;
      ctx.beginPath();
      ctx.ellipse(x, cy, rx, ry, 0, Math.PI, 0);
      ctx.fill();
    }
    if (b.special) {
      ctx.fillStyle = look.crown;
      ctx.beginPath();
      ctx.moveTo(x - 26, cy - ry + 4);
      for (let i = 0; i <= 4; i++) ctx.lineTo(x - 26 + i * 13, cy - ry - (i % 2 ? 4 : 20));
      ctx.lineTo(x + 26, cy - ry + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  /** The orbit boss's three shields, going round it: those behind first (`front` false), then those in front. */
  /**
   * The dragon and the phoenix as bosses: the team's old creatures turned round, huge, eyes aglow. The dragon in
   * red, flames at its mouth as it breathes its fan of fire; the phoenix ablaze (more so as it rises again).
   */
  function drawFoe(b, x, top, size, dt) {
    const dragonish = b.art === 'dragon';
    const frames = art.foes[b.art];
    const f = frames[Math.floor(clock * (dragonish ? 5 : 8)) % frames.length];
    const spr = dragonish ? tint(f, '#c0303a') : f;
    const w = size * 1.3;
    const h = (w * spr.height) / spr.width;
    const cy = top + size * 0.5;
    b.risen = Math.max(0, (b.risen || 0) - dt);
    aura(x, cy, size * (0.8 + (b.reborn ? 0.12 : 0) + b.risen * 0.3), dragonish ? '#ff5a3c' : '#ffb020');
    lit(spr, x - w / 2, cy - h / 2, w, h, b.flash * 0.55);
    b.fireT = Math.max(0, (b.fireT || 0) - dt);
    if (dragonish && b.fireT > 0) {
      // Its breath: a cone of flame from its mouth, toward the team.
      const mx = x;
      const my = cy + h * 0.42;
      const k = b.fireT / 0.55;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(mx, my, 4, mx, my + 50 * k, 70);
      g.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
      g.addColorStop(0.4, 'rgba(255, 150, 40, 0.8)');
      g.addColorStop(1, 'rgba(255, 50, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(mx - 10, my);
      ctx.lineTo(mx - 60 * k, my + 90 * k);
      ctx.quadraticCurveTo(mx, my + 120 * k, mx + 60 * k, my + 90 * k);
      ctx.lineTo(mx + 10, my);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (!dragonish && b.reborn) {
      // Risen again: embers drifting up off it.
      for (let i = 0; i < 6; i++) {
        const p = (clock * 0.8 + i / 6) % 1;
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff7a1a';
        ctx.beginPath();
        ctx.arc(x + Math.sin(i * 2.3 + clock) * size * 0.35, cy + size * 0.3 - p * size * 0.8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawShields(b, x, size, front) {
    const cy = b.y - size * 0.15;
    for (let i = 0; i < 3; i++) {
      const a = (b.orbitA || 0) + (i * Math.PI * 2) / 3;
      if (Math.sin(a) > 0 !== front) continue;
      const px = x + Math.cos(a) * ORBIT_R;
      const py = cy + Math.sin(a) * 28;
      const s = front ? 1 : 0.8;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(s, s);
      if (b.art === 'phoenix') {
        // The phoenix's shields are burning feathers: a long feather of flame, flickering.
        ctx.rotate(a + Math.PI / 2);
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
        glow.addColorStop(0, 'rgba(255, 220, 120, 0.7)');
        glow.addColorStop(1, 'rgba(255, 90, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        const flick = Math.sin(clock * 18 + i) * 2;
        const g2 = ctx.createLinearGradient(0, -24, 0, 22);
        g2.addColorStop(0, '#fff3b0');
        g2.addColorStop(0.45, '#ffb020');
        g2.addColorStop(1, '#e0301e');
        ctx.fillStyle = g2;
        ctx.strokeStyle = '#8a1f0c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -24 - flick);
        ctx.quadraticCurveTo(14, -6, 5, 22);
        ctx.lineTo(0, 16);
        ctx.lineTo(-5, 22);
        ctx.quadraticCurveTo(-14, -6, 0, -24 - flick);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(138, 31, 12, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(0, 18);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      const g = ctx.createLinearGradient(-16, -20, 16, 20);
      g.addColorStop(0, '#f2f6fc');
      g.addColorStop(0.5, '#a9b8cf');
      g.addColorStop(1, '#5b6b85');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#2d3a52';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(16, -14);
      ctx.lineTo(14, 8);
      ctx.lineTo(0, 22);
      ctx.lineTo(-14, 8);
      ctx.lineTo(-16, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath();
      ctx.arc(0, -1, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBoss(b, dt) {
    b.weakHit = Math.max(0, (b.weakHit || 0) - dt * 0.5);
    const size = b.special ? 200 : 170; // (a barrel boss is bigger)
    const frame = Math.floor(clock * 3) % 2;
    const x = sx(b.x);
    const spr = art.bosses[b.look % art.bosses.length][frame];
    const stomp = b.stopped ? Math.abs(Math.sin(clock * 5)) * 4 : 0;
    // (Hit: it rocks back a little.)
    b.pop = Math.max(0, (b.pop || 0) - dt * 8);
    const recoil = 3 * b.pop;
    if (b.special) {
      // A barrel boss: a golden glow round it ...
      const glow = ctx.createRadialGradient(x, b.y - size * 0.15, 20, x, b.y - size * 0.15, size * 0.75);
      glow.addColorStop(0, `rgba(255, 210, 60, ${0.35 + 0.1 * Math.sin(clock * 5)})`);
      glow.addColorStop(1, 'rgba(255, 180, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - size, b.y - size * 1.1, size * 2, size * 1.6);
    }
    // Its kind decides its shape: the usual body; with a swinging tail; a turtle in its shell; or circled by shields.
    const look = BOSS_LOOKS[b.look % BOSS_LOOKS.length];
    // (Rearing up as a blow comes, then down hard: b.slam.)
    const rear = run.strike ? Math.sin((1 - run.strike.t / run.strike.max) * Math.PI * 0.5) * 22 : 0;
    b.slam = Math.max(0, (b.slam || 0) - dt * 4);
    const top = b.y - size * 0.62 - stomp - recoil - rear + b.slam * 26;
    if (b.type === 'orbit') drawShields(b, x, size, false);
    // (Its picture: the game's own first characters for the mid bosses, the animals for the final ones.)
    const kind = b.art || 'lizard';
    if (kind === 'sprite') lit(spr, x - size / 2, top, size, size, b.flash * 0.55);
    else if (kind === 'turtle') drawShell(b, x, top, size, look, dt);
    else if (kind === 'jerboa') drawJerboa(b, x, top, size, look);
    else if (kind === 'hedgehog') drawHedgehog(b, x, top, size, look);
    else if (kind === 'scorpion') drawScorpion(b, x, top, size, look);
    else if (kind === 'crab') drawCrab(b, x, top, size, look, dt);
    else if (kind === 'falcon') drawFalcon(b, x, top, size, look);
    else if (kind === 'dragon' || kind === 'phoenix') drawFoe(b, x, top, size, dt);
    else drawLizard(b, x, top, size, look);
    if (b.type === 'orbit') drawShields(b, x, size, true);
    if (b.armour > 0) drawArmour(b, x, top, size);
    if (b.guard) {
      // Guarded between stages (shots glance off): a red-gold bubble, pulsing.
      const p = 0.5 + 0.25 * Math.sin(clock * 10);
      ctx.strokeStyle = `rgba(255, 190, 90, ${p + 0.2})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, b.y - size * 0.15, size * 0.58, size * 0.53, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 110, 60, ${0.12 + 0.06 * p})`;
      ctx.fill();
    }
    if (!b.stopped && b.y > -80) {
      // Walking in, armoured (shots barely scratch it): a bubble round it, gleaming.
      ctx.strokeStyle = `rgba(220, 240, 255, ${0.55 + 0.2 * Math.sin(clock * 8)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, b.y - size * 0.15, size * 0.55, size * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(180, 220, 255, 0.12)';
      ctx.fill();
    }
    if (b.frozen > 0) {
      // Frozen by a snowball: a coat of ice over it.
      ctx.fillStyle = `rgba(170, 225, 255, ${0.35 + 0.1 * Math.sin(clock * 6)})`;
      ctx.beginPath();
      ctx.ellipse(x, b.y - size * 0.15, size * 0.45, size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.special) {
      // ... and its golden barrel on its head (what it gives when beaten).
      const bw = BARREL.w * 0.95;
      const bh = BARREL.h * 0.95;
      const by = b.y - size * 0.62 - stomp - recoil - bh * 0.62 + Math.sin(clock * 4) * 3;
      ctx.drawImage(tint(art.barrel, '#ffc21a'), x - bw / 2, by, bw, bh);
    }
    if (b.move === 'daze' || b.stun > 0) {
      // Dazed: stars going round over its head.
      for (let i = 0; i < 5; i++) {
        const a = clock * 4 + (i * Math.PI * 2) / 5;
        const sx2 = x + Math.cos(a) * size * 0.36;
        const sy2 = b.y - size * 0.72 + Math.sin(a) * 10;
        label('★', sx2, sy2, 22, '#ffe14d', 'rgba(120, 70, 0, 0.8)');
      }
    }
    if (b.stopped && (b.type === 'default' || b.type === 'orbit' || !b.type) && b.weak != null) {
      // Its weak spot: a glowing target that slides to its new place; shots in it hit much harder.
      const to = b.aimDx ?? BOSS_WEAK_SPOTS[b.weak];
      b.wx = b.wx == null ? to : b.wx + (to - b.wx) * Math.min(1, dt * 9);
      const wx = x + b.wx;
      const wy = b.y - 14 - stomp - recoil;
      b.weakHit = Math.max(0, (b.weakHit || 0) - dt);
      const pulse = 1 + 0.12 * Math.sin(clock * 8) + (b.weakHit > 0 ? 0.25 : 0);
      const glow = ctx.createRadialGradient(wx, wy, 2, wx, wy, 30 * pulse);
      glow.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
      glow.addColorStop(0.45, 'rgba(255, 215, 60, 0.55)');
      glow.addColorStop(1, 'rgba(255, 180, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(wx, wy, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = b.weakHit > 0 ? '#ffffff' : '#ff3b3b';
      ctx.beginPath();
      ctx.arc(wx, wy, 16 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        ctx.moveTo(wx + dx * 11 * pulse, wy + dy * 11 * pulse);
        ctx.lineTo(wx + dx * 22 * pulse, wy + dy * 22 * pulse);
      }
      ctx.stroke();
      ctx.fillStyle = '#ff3b3b';
      ctx.beginPath();
      ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // How each weapon's shots look (by GUNS order).
  const SHOT_STYLES = [
    { len: 12, w: 3, core: '#fffbe6', glow: 'rgba(255, 210, 90, 0.35)', trail: ['rgba(255, 230, 120, 0.9)', 'rgba(255, 140, 40, 0)'] },
    { len: 24, w: 3, core: '#fff1d6', glow: 'rgba(255, 150, 60, 0.35)', trail: ['rgba(255, 170, 70, 0.95)', 'rgba(255, 90, 20, 0)'] },
    { len: 8, w: 3.4, core: '#fffbe6', glow: 'rgba(255, 220, 120, 0.3)', trail: ['rgba(255, 230, 150, 0.8)', 'rgba(255, 160, 60, 0)'] },
    { len: 18, w: 2, core: '#fffbe6', glow: 'rgba(255, 220, 90, 0.25)', trail: ['rgba(255, 235, 140, 0.9)', 'rgba(255, 180, 40, 0)'] },
    { rocket: true },
    { len: 48, w: 4, core: '#e8feff', glow: 'rgba(80, 220, 255, 0.4)', trail: ['rgba(120, 240, 255, 0.95)', 'rgba(40, 160, 255, 0)'] },
    { len: 18, w: 10, core: '#fbe8ff', glow: 'rgba(200, 120, 255, 0.5)', trail: ['rgba(220, 150, 255, 0.85)', 'rgba(150, 60, 220, 0)'] },
    { bolt: true },
    { len: 14, w: 5, core: '#f4ffff', glow: 'rgba(150, 230, 255, 0.45)', trail: ['rgba(190, 240, 255, 0.9)', 'rgba(120, 200, 255, 0)'] },
    { len: 60, w: 3, core: '#ffffff', glow: 'rgba(214, 140, 255, 0.45)', trail: ['rgba(230, 180, 255, 0.95)', 'rgba(150, 60, 220, 0)'] },
    { meteor: true },
  ];
  /** A bolt of lightning from (0, 0) back along its way, flickering. */
  function drawBolt(seed) {
    ctx.strokeStyle = 'rgba(160, 245, 255, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 1; i <= 4; i++) ctx.lineTo((hash(seed + i) - 0.5) * 9, i * 7);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  /** A burning rock and its trail of fire. */
  function drawMeteor() {
    ctx.globalCompositeOperation = 'lighter';
    const fire = ctx.createLinearGradient(0, 0, 0, 34);
    fire.addColorStop(0, 'rgba(255, 200, 80, 0.95)');
    fire.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(7, 0);
    ctx.lineTo(Math.sin(clock * 40) * 2, 34);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    const rock = ctx.createRadialGradient(-2, -2, 1, 0, 0, 8);
    rock.addColorStop(0, '#fff0b0');
    rock.addColorStop(0.5, '#ff8a1a');
    rock.addColorStop(1, '#6a2408');
    ctx.fillStyle = rock;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawRocket(x, y) {
    // Flame and smoke behind, the rocket itself on top.
    ctx.globalCompositeOperation = 'lighter';
    const flame = ctx.createLinearGradient(0, y + 10, 0, y + 40);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(x - 4, y + 10);
    ctx.lineTo(x + 4, y + 10);
    ctx.lineTo(x + Math.sin(clock * 60) * 2, y + 38);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#e9eef3';
    box(x - 3.5, y - 4, 7, 15, 3);
    ctx.fill();
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.moveTo(x - 3.5, y - 3);
    ctx.lineTo(x, y - 10);
    ctx.lineTo(x + 3.5, y - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a6b3a';
    ctx.fillRect(x - 5.5, y + 7, 11, 3);
  }
  // Each era's own shots, until the team picks up a weapon (Motaz, 12 Dec: "cave people throw spears"). Drawn
  // pointing the way they fly, the head at 0 and the rest behind (+y). The machines fire what machines fire:
  // the soldiers' bullets, the helicopters' and jets' rockets, the robots' lasers, the starships' plasma.
  const NATIVE_STYLE = { 1: 1, 4: 4, 7: 4, 6: 5, 9: 6, 19: 3, 20: 1, 22: 5, 23: 6, 24: 9 };
  const THROWN = new Set([10, 11, 0, 12, 2, 14, 15, 16]); // (eras that throw or shoot by hand: no muzzle flash)
  /** A thing thrown spinning (a throwing stick, a star). */
  function spinning(draw) {
    ctx.rotate(clock * 22);
    draw();
  }
  function shaft(len, w, wood) {
    ctx.fillStyle = wood;
    ctx.strokeStyle = 'rgba(40, 25, 10, 0.8)';
    ctx.lineWidth = 1;
    box(-w / 2, 2, w, len, w / 2);
    ctx.fill();
    ctx.stroke();
  }
  function point(w, h, fill) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = 'rgba(30, 30, 30, 0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -h);
    ctx.lineTo(w, 2);
    ctx.lineTo(0, 4);
    ctx.lineTo(-w, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const NATIVE_SHOTS = {
    10: () => {
      shaft(26, 3.2, '#a8743c');
      point(4, 9, '#9c978e');
    },
    11: () => {
      shaft(22, 2, '#b88a54');
      point(2.6, 6, '#4a4a4a');
      for (const s of [-1, 1]) {
        ctx.fillStyle = s < 0 ? '#d9452f' : '#f4f0e4';
        ctx.beginPath();
        ctx.moveTo(0, 17);
        ctx.lineTo(s * 4, 25);
        ctx.lineTo(0, 22);
        ctx.closePath();
        ctx.fill();
      }
    },
    0: () => {
      ctx.fillStyle = 'rgba(190, 170, 140, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 9, 3, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8f8a80';
      ctx.strokeStyle = '#4a4640';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(-1.6, -1.6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    },
    12: () => {
      shaft(30, 2.4, '#b07a44');
      point(3, 8, '#e0a526');
    },
    2: () => {
      shaft(14, 3, '#7a5530');
      point(3.4, 6, '#6d7586');
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-3.5, 12, 7, 2.5);
    },
    13: () => {
      ctx.fillStyle = 'rgba(220, 220, 220, 0.45)';
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(Math.sin(i * 2.1) * 2, 6 + i * 5, 2 + i * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2a2a30';
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.arc(-1, -1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    },
    14: () =>
      spinning(() => {
        ctx.strokeStyle = 'rgba(40, 25, 10, 0.9)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-8, 4);
        ctx.quadraticCurveTo(0, -6, 8, 4);
        ctx.stroke();
        ctx.strokeStyle = '#c98a3a';
        ctx.lineWidth = 3;
        ctx.stroke();
      }),
    15: () => {
      shaft(22, 2, '#7a4f24');
      point(2.8, 6, '#e0a526');
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#fbfaf6';
        ctx.beginPath();
        ctx.moveTo(0, 17);
        ctx.lineTo(s * 4, 25);
        ctx.lineTo(0, 22);
        ctx.closePath();
        ctx.fill();
      }
    },
    16: () =>
      spinning(() => {
        ctx.fillStyle = '#d8dde6';
        ctx.strokeStyle = '#3a3f4b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const r = i % 2 ? 2 : 7;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3a3f4b';
        ctx.beginPath();
        ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }),
    17: () => {
      // A cannonball, a puff of smoke behind it.
      ctx.fillStyle = 'rgba(210, 210, 210, 0.45)';
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(Math.sin(i * 1.7) * 3, 8 + i * 7, 3 + i * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#1e2026';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(-2.4, -2.4, 2, 0, Math.PI * 2);
      ctx.fill();
    },
    18: () => NATIVE_SHOTS[13](),
    21: () => {
      // A bullet, the red aiming light streaking behind it.
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 0, 0, 34);
      g.addColorStop(0, 'rgba(255, 60, 60, 0.9)');
      g.addColorStop(1, 'rgba(255, 20, 20, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-1, 0, 2, 34);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#e0b040';
      ctx.strokeStyle = '#5a3d08';
      ctx.lineWidth = 0.8;
      box(-2, -4, 4, 8, 2);
      ctx.fill();
      ctx.stroke();
    },
    25: () => {
      // A ring of green light, pulsing.
      ctx.globalCompositeOperation = 'lighter';
      const p = 1 + 0.2 * Math.sin(clock * 30);
      ctx.strokeStyle = 'rgba(120, 255, 140, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 9 * p, 4 * p, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 255, 200, 0.5)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 10, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
    },
    3: () => {
      // The tank's shell: brass, with a flame behind it.
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 4, 0, 26);
      g.addColorStop(0, 'rgba(255, 200, 80, 0.9)');
      g.addColorStop(1, 'rgba(255, 80, 20, 0)');
      ctx.fillStyle = g;
      box(-3, 4, 6, 22, 3);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#d9a52a';
      ctx.strokeStyle = '#5a3d08';
      ctx.lineWidth = 1;
      box(-3.4, -5, 6.8, 11, 3.4);
      ctx.fill();
      ctx.stroke();
    },
  };

  function drawShots() {
    for (const s of run.shots) {
      const nat = s.nat ?? -1;
      const st = SHOT_STYLES[nat >= 0 && NATIVE_STYLE[nat] != null ? NATIVE_STYLE[nat] : GUNS[s.gun].base] || SHOT_STYLES[0];
      // Each shot drawn pointing the way it flies (the outer ones lean out).
      ctx.save();
      ctx.translate(sx(s.x), s.y);
      ctx.rotate(Math.atan2(s.vx, s.v));
      // (The middle shot is the aimed, strongest one: drawn bigger.)
      if (s.core) ctx.scale(1.4, 1.4);
      if (NATIVE_SHOTS[nat]) {
        NATIVE_SHOTS[nat]();
        ctx.restore();
        continue;
      }
      const round = nat >= 0 ? null : TIER_COLOURS[GUNS[s.gun].tier];
      if (round) {
        // A later round's weapon: its shots glow in that round's colour.
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = round;
        ctx.beginPath();
        ctx.arc(0, 4, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      if (st.bolt || st.meteor) {
        if (st.bolt) drawBolt(Math.floor(clock * 30) + Math.round(s.y0));
        else drawMeteor();
        ctx.restore();
        continue;
      }
      if (st.rocket) {
        if (s.big) {
          ctx.fillStyle = 'rgba(255, 90, 30, 0.4)';
          ctx.beginPath();
          ctx.arc(0, 4, 14, 0, Math.PI * 2);
          ctx.fill();
        }
        drawRocket(0, 0);
        ctx.restore();
        continue;
      }
      ctx.globalCompositeOperation = 'lighter';
      if (s.big) {
        // Double damage: each shot burns hot.
        ctx.fillStyle = 'rgba(255, 90, 30, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 3, st.w * 3.6 + 3, 0, Math.PI * 2);
        ctx.fill();
      }
      const trail = ctx.createLinearGradient(0, 0, 0, st.len * 1.6);
      trail.addColorStop(0, st.trail[0]);
      trail.addColorStop(1, st.trail[1]);
      ctx.fillStyle = trail;
      box(-st.w / 2, 0, st.w, st.len * 1.6, st.w / 2);
      ctx.fill();
      ctx.fillStyle = st.glow;
      ctx.beginPath();
      ctx.arc(0, 2, st.w * 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.core;
      ctx.beginPath();
      ctx.ellipse(0, st.w, st.w * 0.6, Math.max(st.w, st.len * 0.25), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** The team: one kind of unit (the rank its size has reached), a squad of one to nine, a little apart. */
  function drawTeam() {
    const cx = sx(run.x);
    const cy = teamY();
    const up = lookUp(run); // (its picture climbs with power and bosses beaten)
    const spots = crowd(run.people, roadW(), up); // (drawn as a crowd; what can hit it is still the squad's size)
    const rank = spots[0].rank;
    const z = spots[0].z;
    const u = { w: UNIT[rank].w * z, h: UNIT[rank].h * z };
    const round = TIER_COLOURS[spots[0].tier]; // (past the starship, the ladder again in another colour)
    const gun = GUNS[run.gun];
    const r = teamRadius(run.people, roadW(), up);
    const front = teamTop(run.people, roadW(), up);
    const lift = HOVER[rank];
    if (hurtGlow > 0) {
      ctx.fillStyle = `rgba(255, 60, 60, ${hurtGlow * 0.6})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r + 14, front + 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (run.boost > 0) {
      // Double damage: the team burns with it.
      const a = Math.min(1, run.boost) * (0.8 + 0.2 * Math.sin(clock * 14));
      const glow = ctx.createRadialGradient(cx, cy - lift * 0.5, 8, cx, cy - lift * 0.5, r + front + 30);
      glow.addColorStop(0, `rgba(255, 190, 60, ${0.55 * a})`);
      glow.addColorStop(0.6, `rgba(255, 90, 30, ${0.3 * a})`);
      glow.addColorStop(1, 'rgba(255, 60, 20, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(cx, cy - lift * 0.5, r + 34, front + lift * 0.5 + 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flying ranks: their shadows on the road under them.
    if (lift) {
      ctx.fillStyle = 'rgba(30, 20, 10, 0.2)';
      for (const s of spots) {
        ctx.beginPath();
        ctx.ellipse(cx + s.dx, cy + s.dy + u.h * 0.3, u.w * 0.32, u.w * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // A later round of the ladder: each unit stands in a glow of its colour.
    if (round) {
      const pulse = 0.75 + 0.25 * Math.sin(clock * 4);
      for (const s of spots) {
        const gx = cx + s.dx;
        const gy = cy + s.dy - lift - u.h * 0.12;
        const aura = ctx.createRadialGradient(gx, gy, 4, gx, gy, u.w * 0.62);
        aura.addColorStop(0, `${round}88`);
        aura.addColorStop(1, `${round}00`);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = aura;
        ctx.fillRect(gx - u.w * 0.62, gy - u.w * 0.62, u.w * 1.24, u.w * 1.24);
        ctx.globalAlpha = 1;
      }
    }
    // Back to front (the row furthest up the road first).
    const tip = muzzleOf(rank, z);
    for (const s of spots) {
      const x = cx + s.dx;
      const y = cy + s.dy;
      const left = x - u.w / 2;
      const top = y - u.h * 0.62;
      // (A right gate: they jump for joy a moment.)
      const jump = cheer > 0 ? Math.abs(Math.sin(clock * 14 + s.i * 1.1)) * 10 * Math.min(1, cheer / 0.3) : 0;
      const bob = (lift ? Math.sin(clock * 2.2 + s.i * 1.3) * 4 : 0) - jump;
      const frames = art.units[rank];
      const body = tint(frames[Math.floor(clock * UNIT_FPS[rank] + s.i * 1.7) % frames.length], round);
      const mid = { x, y: top - lift + bob + u.h * 0.5, w: u.w, h: u.h, i: s.i };
      if (s.kit) kitUnder(s.kit, mid);
      ctx.drawImage(body, left, top - lift + bob, u.w, u.h);
      if (s.kit) kitOver(s.kit, mid);
      if (s === spots[0]) {
        // The leader carries the team's flag: a pole, a waving pennant with a star. (On foot, in its free left hand,
        // the pennant flying outward: the weapon is in its right.)
        const d = onFoot(rank) ? -1 : 1;
        const fx = x + d * u.w * (onFoot(rank) ? 0.3 : 0.32);
        const fy = top - lift + bob + u.h * (onFoot(rank) ? 0.45 : 0.1);
        ctx.strokeStyle = '#5b3a1a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx, fy + 14);
        ctx.lineTo(fx, fy - 30);
        ctx.stroke();
        const wave = Math.sin(clock * 9) * 3;
        ctx.fillStyle = '#2559c4';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 30);
        ctx.quadraticCurveTo(fx + d * 12, fy - 28 + wave, fx + d * 24, fy - 23);
        ctx.quadraticCurveTo(fx + d * 12, fy - 18 - wave, fx, fy - 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        label('★', fx + d * 9, fy - 23, 9, '#ffd23f', 'rgba(0,0,0,0.3)');
      }
      if (onFoot(rank)) {
        // On foot: the team's weapon in its hand (in its own round's colour); its own era's, until it picks one up.
        const k = u.w / RUNNER.w;
        const held = run.native && art.native[rank] ? art.native[rank] : run.native && rank === 1 ? art.weapons[1] : tint(art.weapons[gun.base], TIER_COLOURS[gun.tier]);
        ctx.drawImage(held, left + HELD.x * k, top + HELD.y * k, WEAPON.w * HELD.scale * k, WEAPON.h * HELD.scale * k);
      }
      if (muzzle > 0 && !(run.native && THROWN.has(rank))) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = run.boost > 0 ? 'rgba(255, 120, 40, 0.95)' : rank === 5 || rank === 8 ? 'rgba(255, 140, 40, 0.9)' : TIER_COLOURS[gun.tier] || WEAPON_GLOW[gun.base];
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(x + tip.dx, y + tip.dy + bob, (rank === 5 ? 9 : onFoot(rank) ? 5 : 6) * (run.boost > 0 ? 1.5 : 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    // The shield: a bubble round the squad (flickering in its last second).
    if (run.shield > 0) {
      const a = run.shield < 1 ? (Math.sin(clock * 40) > 0 ? 0.9 : 0.3) : 1;
      const g = ctx.createRadialGradient(cx, cy - lift * 0.5 - 10, 10, cx, cy - lift * 0.5 - 10, r + front + 24);
      g.addColorStop(0, 'rgba(127, 220, 255, 0)');
      g.addColorStop(0.75, `rgba(127, 220, 255, ${0.18 * a})`);
      g.addColorStop(1, `rgba(200, 240, 255, ${0.55 * a})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy - lift * 0.5 - 10, r + 26, front + lift * 0.5 + 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(230, 250, 255, ${0.8 * a})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    // How many: a blue badge with a little person on it.
    const text = num(shownPeople);
    ctx.direction = HAS_LETTERS.test(text) ? 'rtl' : 'ltr';
    ctx.font = `800 20px ${font}`;
    const w = ctx.measureText(text).width + 44;
    const by = cy - front - lift - 30;
    ctx.fillStyle = 'rgba(15, 50, 110, 0.35)';
    box(cx - w / 2, by - 13, w, 30, 15);
    ctx.fill();
    const badge = ctx.createLinearGradient(0, by - 16, 0, by + 14);
    badge.addColorStop(0, '#4f9bff');
    badge.addColorStop(1, '#2559c4');
    ctx.fillStyle = badge;
    box(cx - w / 2, by - 16, w, 30, 15);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const px = cx - w / 2 + 16;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px, by - 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
    box(px - 6, by - 1, 12, 9, 4);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx + 9, by);
    if (run.boost > 0) tag('×' + num(2), cx + w / 2 + 20, by, 15, 'rgba(230, 80, 20, 0.95)');
    // Fire power earned past the cap: a gold tag on the other side.
    if (run.power > 0) tag(t('runner.powerTag').replace('{n}', num(run.power)), cx - w / 2 - 30, by, 14, 'rgba(200, 130, 0, 0.95)');
  }

  /** A boss blow coming: a red circle on the road where it will land, an outer ring closing in on it, a «!». */
  function drawStrike() {
    const k0 = run?.strike;
    if (!k0) return;
    const k = 1 - k0.t / k0.max;
    const x = sx(k0.x);
    const y = teamY() - 10;
    ctx.fillStyle = `rgba(255, 40, 40, ${0.12 + 0.28 * k})`;
    ctx.beginPath();
    ctx.ellipse(x, y, STRIKE_R, STRIKE_R * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 60, 60, 0.95)';
    ctx.lineWidth = 3;
    ctx.stroke();
    const rr = STRIKE_R * (1 + 0.9 * (1 - k));
    ctx.strokeStyle = `rgba(255, 230, 120, ${0.4 + 0.5 * k})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, rr, rr * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    label('!', x + STRIKE_R * 0.75, y - STRIKE_R * 0.3, 26 + 8 * k, '#fff', 'rgba(160, 0, 0, 0.9)');
  }

  // ARMOUR AND GEAR past the last era (Motaz, 12 Dec: "not just colouring the whole character"): a piece for each step,
  // kept: side plates, more guns, gold trim, escort drones, an energy shield, wings of light, a crown of stars, a
  // comet's tail, a hero's aura, a rainbow wake. Wings, tail, aura and wake go under the unit; the rest over it.
  function kitUnder(kit, m) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (kit >= 10) {
      for (const [i, c] of ['#ff5a5a', '#ffd23f', '#5aff7a', '#5ad1ff', '#b45aff'].entries()) {
        ctx.strokeStyle = c;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(m.x, m.y + m.h * 0.55, m.w * (0.36 + i * 0.05), Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (kit >= 9) {
      const p = 0.5 + 0.2 * Math.sin(clock * 5 + m.i);
      const g = ctx.createRadialGradient(m.x, m.y, m.w * 0.1, m.x, m.y, m.w * 0.75);
      g.addColorStop(0, `rgba(255, 220, 90, ${p * 0.5})`);
      g.addColorStop(1, 'rgba(255, 200, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.w * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    if (kit >= 8) {
      const g = ctx.createLinearGradient(0, m.y + m.h * 0.3, 0, m.y + m.h * 1.4);
      g.addColorStop(0, 'rgba(170, 230, 255, 0.7)');
      g.addColorStop(1, 'rgba(120, 160, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(m.x - m.w * 0.16, m.y + m.h * 0.3);
      ctx.quadraticCurveTo(m.x + Math.sin(clock * 7 + m.i) * 6, m.y + m.h * 1.1, m.x, m.y + m.h * 1.4);
      ctx.quadraticCurveTo(m.x - Math.sin(clock * 7 + m.i) * 6, m.y + m.h * 1.1, m.x + m.w * 0.16, m.y + m.h * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    if (kit >= 6) {
      const flap = Math.sin(clock * 6 + m.i) * 0.12;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(m.x + s * m.w * 0.18, m.y);
        ctx.rotate(s * (0.25 + flap));
        const g = ctx.createLinearGradient(0, 0, s * m.w * 0.7, 0);
        g.addColorStop(0, 'rgba(255, 250, 220, 0.75)');
        g.addColorStop(1, 'rgba(150, 220, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * m.w * 0.4, -m.h * 0.45, s * m.w * 0.72, -m.h * 0.3);
        ctx.quadraticCurveTo(s * m.w * 0.5, -m.h * 0.05, s * m.w * 0.62, m.h * 0.08);
        ctx.quadraticCurveTo(s * m.w * 0.3, m.h * 0.05, 0, m.h * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function kitOver(kit, m) {
    const plate = (x, y, w, h) => {
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#e8edf4');
      g.addColorStop(1, '#7c8799');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#2b3240';
      ctx.lineWidth = 1.5;
      box(x, y, w, h, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4a5466';
      for (const [a, b] of [
        [x + 2.5, y + 2.5],
        [x + w - 2.5, y + 2.5],
        [x + 2.5, y + h - 2.5],
        [x + w - 2.5, y + h - 2.5],
      ]) {
        ctx.beginPath();
        ctx.arc(a, b, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    if (kit >= 1) for (const s of [-1, 1]) plate(m.x + s * m.w * 0.3 - 5, m.y - m.h * 0.05, 10, m.h * 0.32);
    if (kit >= 2) {
      for (const s of [-1, 1]) {
        ctx.fillStyle = '#2b3240';
        box(m.x + s * m.w * 0.38 - 2.2, m.y - m.h * 0.42, 4.4, m.h * 0.42, 2);
        ctx.fill();
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.arc(m.x + s * m.w * 0.38, m.y - m.h * 0.42, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (kit >= 3) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2.4;
      for (const dy of [0.1, 0.22]) {
        ctx.beginPath();
        ctx.moveTo(m.x - m.w * 0.14, m.y + m.h * (dy - 0.06));
        ctx.lineTo(m.x, m.y + m.h * dy);
        ctx.lineTo(m.x + m.w * 0.14, m.y + m.h * (dy - 0.06));
        ctx.stroke();
      }
    }
    if (kit >= 4) {
      for (let k = 0; k < 2; k++) {
        const a = clock * 2.4 + m.i + k * Math.PI;
        const dx = m.x + Math.cos(a) * m.w * 0.62;
        const dy = m.y + Math.sin(a) * m.h * 0.3;
        ctx.fillStyle = '#c9d2de';
        ctx.strokeStyle = '#2b3240';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 6);
        ctx.lineTo(dx + 6, dy + 4);
        ctx.lineTo(dx - 6, dy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5ff4ff';
        ctx.beginPath();
        ctx.arc(dx, dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (kit >= 5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(120, 230, 255, ${0.35 + 0.15 * Math.sin(clock * 4 + m.i)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        ctx.lineTo(m.x + Math.cos(a) * m.w * 0.62, m.y + Math.sin(a) * m.h * 0.62);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (kit >= 7) label('★', m.x, m.y - m.h * 0.62 + Math.sin(clock * 3 + m.i) * 2, 18, '#ffd23f', 'rgba(120, 70, 0, 0.8)');
  }

  /** Team members lost: their picture falls away, spinning and fading. */
  function drawFallen(dt) {
    for (const f of fallen) {
      f.vy += 300 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
      f.life -= dt;
      const w = UNIT[f.rank].w * 0.8;
      const h = UNIT[f.rank].h * 0.8;
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.drawImage(tint(art.units[f.rank][0], TIER_COLOURS[f.tier]), -w / 2, -h / 2, w, h);
      ctx.restore();
    }
    for (let i = fallen.length - 1; i >= 0; i--) if (fallen[i].life <= 0) fallen.splice(i, 1);
  }

  /** The splats on the road: they go by with it and fade. */
  function drawDecals(dt) {
    for (const d of decals) {
      d.y += scrolled;
      d.life -= dt;
      ctx.globalAlpha = Math.max(0, Math.min(0.6, (d.life / d.max) * 1.4));
      ctx.fillStyle = d.colour;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.55, 0, 0, Math.PI * 2);
      for (const p of d.drops) {
        ctx.moveTo(d.x + Math.cos(p.a) * p.d + p.r, d.y + Math.sin(p.a) * p.d * 0.55);
        ctx.ellipse(d.x + Math.cos(p.a) * p.d, d.y + Math.sin(p.a) * p.d * 0.55, p.r, p.r * 0.6, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = decals.length - 1; i >= 0; i--) if (decals[i].life <= 0 || decals[i].y > H + 60) decals.splice(i, 1);
  }

  function drawEffects(dt) {
    // A monster's last instant: its shape flashes white and swells as it bursts.
    for (const p of pops) {
      const k = 1 - p.life / p.max;
      const s = p.size * (1 + 0.55 * k);
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.drawImage(whiteOf(p.spr), p.x - s / 2, p.y - s * 0.55, s, s);
      p.life -= dt;
    }
    ctx.globalAlpha = 1;
    for (let i = pops.length - 1; i >= 0; i--) if (pops[i].life <= 0) pops.splice(i, 1);
    for (const b of bolts) {
      ctx.strokeStyle = 'rgba(160, 245, 255, 0.95)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(b.x0, b.y0);
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        ctx.lineTo(b.x0 + (b.x1 - b.x0) * k + (Math.random() - 0.5) * 14, b.y0 + (b.y1 - b.y0) * k + (Math.random() - 0.5) * 14);
      }
      ctx.lineTo(b.x1, b.y1);
      ctx.stroke();
      b.life -= dt;
    }
    for (let i = bolts.length - 1; i >= 0; i--) if (bolts[i].life <= 0) bolts.splice(i, 1);
    for (const r of rings) {
      const k = 1 - r.life / r.max;
      ctx.strokeStyle = r.colour;
      ctx.globalAlpha = Math.max(0, (r.life / r.max) * 0.9);
      ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + k * r.size, 0, Math.PI * 2);
      ctx.stroke();
      r.life -= dt;
    }
    ctx.globalAlpha = 1;
    for (const b of bits) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += (b.g || 0) * dt;
      b.vx *= 1 - 2.6 * dt;
      b.vy *= 1 - 2.6 * dt;
      b.life -= dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, b.life / (b.max * 0.5)));
      ctx.fillStyle = b.colour;
      if (b.sq) ctx.fillRect(b.x - b.r, b.y - b.r * 0.6, b.r * 2, b.r * 1.2);
      else {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    // Damage: each number pops, rises quickly and fades; white, warmer as the fire on a monster keeps
    // landing, big and yellow for a shot in the middle.
    for (const d of nums) {
      d.age += dt;
      const k = Math.min(1, d.age / d.life);
      const pop = d.age < 0.07 ? 0.7 + (d.age / 0.07) * 0.65 : d.age < 0.15 ? 1.35 - ((d.age - 0.07) / 0.08) * 0.35 : 1;
      const rise = (d.crit ? 58 : 44) * (1 - (1 - k) * (1 - k));
      ctx.globalAlpha = k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4);
      const colour = d.crit ? '#ffe14d' : d.focus > 0.66 ? '#ffb347' : d.focus > 0.33 ? '#ffe2a8' : '#ffffff';
      label(num(Math.max(1, Math.round(d.value))), d.x + d.vx * d.age, d.y - rise, (d.crit ? 24 : 17) * pop, colour, d.crit ? 'rgba(130, 30, 0, 0.9)' : 'rgba(30, 22, 40, 0.9)');
    }
    ctx.globalAlpha = 1;
    for (let i = nums.length - 1; i >= 0; i--) if (nums[i].age >= nums[i].life) nums.splice(i, 1);
    for (const f of floats) {
      const age = f.max - f.life;
      const pop = age < 0.15 ? 0.6 + (age / 0.15) * 0.5 : age < 0.25 ? 1.1 - ((age - 0.15) / 0.1) * 0.1 : 1;
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 2));
      label(f.text, f.x, f.y, f.size * pop, f.colour, 'rgba(30, 22, 40, 0.85)', ar() ? 'rtl' : 'ltr');
      f.y -= 36 * dt;
      f.life -= dt;
    }
    ctx.globalAlpha = 1;
    for (const list of [rings, bits, floats]) {
      for (let i = list.length - 1; i >= 0; i--) if (list[i].life <= 0) list.splice(i, 1);
    }
  }

  /** The abilities' looks: slow-motion's cool tint, the time warp's rush of lines; and hurrying's streaks. */
  function drawOverlays() {
    if ((run?.sprint || run?.rushLeft > 0) && !run.boss?.stopped && !warp) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const x = (hash(i * 13) < 0.5 ? hash(i) * 0.22 : 0.78 + hash(i) * 0.22) * W;
        const y = ((hash(i + 40) * H + clock * 900) % (H + 120)) - 60;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 40 + hash(i + 7) * 40);
        ctx.stroke();
      }
    }
    if (slowLeft > 0) {
      const a = Math.min(1, slowLeft, SLOW_S - slowLeft + 0.2);
      ctx.fillStyle = `rgba(60, 140, 255, ${0.16 * a})`;
      ctx.fillRect(0, 0, W, H);
      const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      v.addColorStop(0, 'rgba(40, 90, 200, 0)');
      v.addColorStop(1, `rgba(40, 90, 200, ${0.35 * a})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    }
    if (warp) {
      const k = 1 - warp.left / WARP_ANIM_S;
      // A rewind sign in the middle, pulsing.
      const a = Math.sin(Math.PI * k);
      ctx.save();
      ctx.globalAlpha = 0.85 * a;
      ctx.fillStyle = '#ffffff';
      ctx.translate(W / 2, H * 0.42);
      ctx.scale(1 + 0.15 * Math.sin(clock * 20), 1 + 0.15 * Math.sin(clock * 20));
      for (const dx of [-26, 6]) {
        ctx.beginPath();
        ctx.moveTo(dx + 20, -22);
        ctx.lineTo(dx - 6, 0);
        ctx.lineTo(dx + 20, 22);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = `rgba(140, 90, 255, ${0.25 * Math.sin(Math.PI * k)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = `rgba(230, 210, 255, ${0.7 * Math.sin(Math.PI * k)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        const a = hash(i) * Math.PI * 2;
        const r0 = (hash(i + 99) * 0.4 + k * 0.6) * Math.max(W, H) * 0.6;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0);
        ctx.lineTo(W / 2 + Math.cos(a) * (r0 + 60), H / 2 + Math.sin(a) * (r0 + 60));
        ctx.stroke();
      }
    }
    if (run?.boost > 0) {
      // Double damage: the edges of the view glow hot.
      const a = Math.min(1, run.boost, (DOUBLE_S - run.boost) * 3 + 0.3);
      const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
      v.addColorStop(0, 'rgba(255, 90, 20, 0)');
      v.addColorStop(1, `rgba(255, 90, 20, ${0.3 * a})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    }
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!art) return;
    if (warp) {
      // Time running back: the view swirls in a little.
      const k = Math.sin(Math.PI * (1 - warp.left / WARP_ANIM_S));
      ctx.translate(W / 2, H / 2);
      ctx.rotate(k * 0.04);
      ctx.scale(1 + k * 0.06, 1 + k * 0.06);
      ctx.translate(-W / 2, -H / 2);
    }
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawGround();
    drawDecals(dt);
    drawStrike();
    if (run) {
      const rows = new Map();
      for (const th of run.things) if (th.kind === 'gate') rows.set(th.row, [...(rows.get(th.row) || []), th]);
      for (const row of rows.values()) drawGates(row);
      const rest = run.things.filter((th) => th.kind !== 'gate').sort((a, b) => a.y - b.y);
      for (const th of rest) if (th.kind === 'barrel') drawBarrel(th, dt);
      for (const th of rest) if (th.kind === 'tnt' && !th.thrown) drawTnt(th);
      drawShots();
      for (const th of rest) {
        if (th.kind === 'monster') drawMonster(th, dt);
        else if (th.kind === 'boss') drawBoss(th, dt);
      }
      for (const th of rest) if (th.kind === 'tnt' && th.thrown) drawTnt(th);
      for (const th of rest) if (th.kind === 'snow') drawSnow(th);
      drawMines();
      drawOrbs();
      drawHazards();
      drawTeam();
      drawFallen(dt);
    }
    drawEffects(dt);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    drawOverlays();
  }

  // ---- the loop ----------------------------------------------------------------------------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (last && now - last < FRAME_MS - 0.5) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    const real = Math.min(1, (now - (last || now)) / 1000); // (the clock counts real time, however slow the frames)
    last = now;
    clock += dt;
    shake = Math.max(0, shake - dt * 40);
    flash = Math.max(0, flash - dt * 1.4);
    muzzle = Math.max(0, muzzle - dt);
    hurtGlow = Math.max(0, hurtGlow - dt);
    cheer = Math.max(0, cheer - dt);
    if (banner && (banner.left -= dt) <= 0) {
      el('banner').hidden = true;
      banner = null;
    }
    const scrollWas = scroll;
    if (run && !warp && !shown && run.state === 'play' && hitStop > 0) {
      // A heavy blow: the game holds still for an instant (the bursts and numbers play on).
      hitStop = Math.max(0, hitStop - real);
    } else if (warp) {
      warp.left -= dt;
      // Rewinding: the remembered moments shown backwards, faster and faster, the road running back.
      const k = Math.min(1, 1 - warp.left / WARP_ANIM_S);
      const i = Math.min(warp.frames.length - 1, Math.floor(k * k * (3 - 2 * k) * warp.frames.length));
      const { target, steer } = run;
      run = warp.frames[i].run;
      run.target = target;
      run.steer = steer;
      scroll -= speedOf(run.wave, run.pace) * dt * (WARP_BACK_S / WARP_ANIM_S);
      if (warp.left <= 0) {
        // Back: the run as it was then carries on (steering stays as it is now).
        run = clone(warp.to.run);
        run.boss = run.things.find((th) => th.kind === 'boss') || null; // (one object again, however it was copied)
        run.target = target;
        run.steer = steer;
        run.news.length = 0;
        snaps = snaps.filter((s) => s.at <= warp.to.at);
        warp = null;
        flash = 0.35;
        sparkle(sx(run.x), teamY(), ['#e0d0ff', '#fff', '#8a6cff']);
      }
    } else if (run && !shown && run.state === 'play') {
      run.sprint = sprintKey || sprintDrag;
      // Play time drains while racing (handshake B); the race isn't stopped when it runs out: it is finished.
      if (!document.hidden && !isUnlimited()) {
        const had = bank;
        bank = Math.max(0, bank - real * 1000);
        bankUsed += real * 1000;
        if ((bankSaveIn -= real) <= 0 || (had > 0 && bank === 0)) {
          bankSaveIn = 1;
          saveBank();
          el('cup').style.setProperty('--level', String(bank / PLAY_FULL));
          el('cup').classList.toggle('is-empty', bank <= 0);
        }
        if (had > 0 && bank === 0) showBanner(t('runner.cup.lastTitle'), t('runner.cup.lastText'), 3.5);
        // Warnings on the way (Motaz): half of the play time gone, a quarter left, the last minute.
        if (bankStart >= 2 * 60000) {
          for (const [key, at] of [['half', bankStart / 2], ['quarter', bankStart / 4], ['minute', 60000]]) {
            if (!warned.has(key) && had > at && bank <= at && bank > 0) {
              warned.add(key);
              showBanner(t('runner.cup.label'), t(`runner.cup.${key}`), 3);
              el('cup').classList.remove('is-ringing');
              void el('cup').offsetWidth;
              el('cup').classList.add('is-ringing');
            }
          }
        }
      }
      // The time played, and a bell every three minutes of it.
      played += real;
      if (played >= bellAt) {
        bellAt += BELL_S;
        playSound('rush-bell', { volume: 0.9 });
        const tm = el('time');
        tm.classList.remove('is-ringing');
        void tm.offsetWidth;
        tm.classList.add('is-ringing');
      }
      const rate = slowLeft > 0 ? SLOW_RATE : 1;
      slowLeft = Math.max(0, slowLeft - dt);
      peekLeft = Math.max(0, peekLeft - dt);
      // How far the squad may go: its middle anywhere on the screen (so half of it always shows, to drag it back).
      run.xMin = -roadX() / roadW();
      run.xMax = (W - roadX()) / roadW();
      step(run, dt * rate, roadW(), H);
      let cooling = false;
      for (const id in cooldown) if (cooldown[id] > 0) (cooldown[id] = Math.max(0, cooldown[id] - dt)), (cooling = true);
      if (cooling) showCooldowns();
      scroll += speedOf(run.wave, run.pace) * (run.sprint ? SPRINT_X : 1) * (run.rushLeft > 0 ? RUSH_X : 1) * dt * rate * (run.boss?.stopped ? 0 : 1);
      // Where the run was, for the time warp (a few times a second, the last few seconds).
      if ((snapIn -= dt) <= 0) {
        snapIn = SNAP_S;
        const keep = { ...run, news: [] };
        snaps.push({ at: clock, run: clone(keep) });
        while (snaps.length && clock - snaps[0].at > WARP_BACK_S + 1) snaps.shift();
      }
    } else if (!run) scroll += 60 * dt;
    scrolled = scroll - scrollWas;
    if (run?.news.length) news();
    if (run) {
      const gap = run.people - shownPeople;
      shownPeople = Math.abs(gap) < 1 ? run.people : shownPeople + gap * Math.min(1, dt * 12);
    }
    // (For the page: the program's back button hides during real play, shows on cards and menus.)
    const mode = run && run.state === 'play' && !shown ? 'playing' : shown === 'pause' || shown === 'power' ? 'paused' : 'menu';
    if (document.body.dataset.rush !== mode) document.body.dataset.rush = mode;
    el('level').textContent = t('runner.waveN').replace('{n}', num(run?.wave || save?.wave || 1));
    if (Math.floor(played) !== clockShown) {
      clockShown = Math.floor(played);
      el('clock').textContent = clockText(clockShown);
    }
    if (run) {
      el('points').textContent = num(run.score);
      const combo = comboOf(run);
      el('combo').hidden = combo <= 1;
      if (combo > 1) el('combo').textContent = `×${ar() ? combo.toFixed(1).replace('.', ',').replace(/\d/g, (c) => '٠١٢٣٤٥٦٧٨٩'[c]) : combo.toFixed(1)}`;
    }
    el('bar').style.width = `${run ? progress(run) * 100 : 0}%`;
    const boss = run?.boss;
    el('boss').hidden = !boss || boss.y < -40;
    // (The escape button: while a barrel boss is dazed, or in any final boss's last, fiercest stage.)
    const mayRun = canEscape(boss) && !shown;
    if (el('escape').hidden === mayRun) {
      el('escape').hidden = !mayRun;
      el('escape').textContent = t('runner.escape');
    }
    if (boss) {
      // (Its bar drains at once; a pale part trails behind, then follows: every blow shows.)
      const frac = Math.max(0, boss.hp / boss.max);
      if (bossGhost < frac) bossGhost = frac;
      else if (clock - (boss.hitAt ?? -9) > 0.25) bossGhost = Math.max(frac, bossGhost - dt * 0.8);
      el('bossfill').style.width = `${frac * 100}%`;
      el('bossfill').parentElement.style.setProperty('--stages', boss.mid ? 2 : 3); // (its stages, marked on the bar)
      el('bossghost').style.width = `${bossGhost * 100}%`;
      el('bossname').textContent = bossName(boss);
      // (Its armour: a steel-blue strip over its bar while it lasts.)
      el('bossarmour').hidden = !(boss.armour > 0);
      if (boss.armour > 0) el('bossarmour').style.width = `${(boss.armour / boss.armourMax) * 100}%`;
    }
    // (Paused: the picture stands still under the card.)
    // The boss's own voice: a bass on the chord's root, every beat while it comes, every half beat while it fights.
    if (run?.boss && run.boss.y > -60 && !shown && run.state === 'play' && !warp) playOnBeat('rush-n-bass', { every: run.boss.stopped ? 0.25 : 0.5, note: 'root', octave: -1, volume: run.boss.stopped ? 0.26 : 0.3, key: 'bossVoice' });
    if (shown !== 'pause') draw(dt);
  }

  function texts() {
    rtl = getComputedStyle(game).direction === 'rtl';
    el('pause').setAttribute('aria-label', t('runner.paused'));
    el('pause').title = t('runner.paused');
    el('time').title = t('runner.timePlayed');
    clockShown = -1;
    if (shown) card(shown);
    renderPowers();
  }
  const offLang = onLangChange(texts);

  resize();
  texts();
  begin(start?.mode === 'new' || !getSave());
  raf = requestAnimationFrame(frame);

  return {
    immersive: true,
    title: () => t('runner.title'),
    // (for the checks: a look inside)
    peek: () => ({ run, bank, shown }),
    destroy() {
      cancelAnimationFrame(raf);
      saveBank();
      ro.disconnect();
      document.body.dataset.rush = 'menu';
      stopDemo?.();
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('popstate', onPop);
      if (history.state?.mgRunner) history.back();
      offLang();
    },
  };
}
